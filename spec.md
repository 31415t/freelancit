# POF — Point of Freelancing

> Document de cadrage pour l'implémentation du MVP. Langue de l'interface : français. Noms de tables/colonnes/code : anglais.

## 1. Vision

POF est un outil centralisé de gestion d'activité freelance : projets en cours, revenus, dépenses, clients. L'idée est un « point de vente » orienté service.

- **Phase 1 (MVP)** : outil personnel, un seul utilisateur, mais schéma multi-utilisateurs dès le départ.
- **Phase 2** : ouverture à d'autres freelancers.
- **Phase 3** : couche publique (profils, offres, avis, mise en relation client ↔ freelancer).

**Principe directeur :** l'argent encaissé n'est _gagné_ qu'à la livraison du projet. Tant qu'un projet n'est pas livré, on « doit » le client. Cela pousse à respecter ses engagements.

## 2. Stack proposée

| Couche      | Choix                                                          |
| ----------- | -------------------------------------------------------------- |
| Front       | Next.js (App Router) + TypeScript + Tailwind                   |
| Back / DB   | Supabase (Postgres, Auth, RLS, pg_cron)                        |
| Hébergement | Vercel                                                         |
| Validation  | Zod (côté app) + contraintes SQL (côté DB)                     |
| Montants    | Lib décimale côté app (jamais de float), `numeric(14,2)` en DB |

## 3. Glossaire

- **Catégorie** : domaine d'activité (ex. Graphic design).
- **Modèle de projet** (_template_) : projet type réutilisable (ex. Logo : 5 jours, 100 $ min., livrables).
- **Projet-client** (_project_) : instance d'un projet lié à un client (ex. Logo pour Marc, 100 USD, 5 jours).
- **Projet personnel** : projet dont le client est l'utilisateur lui-même (aucun paiement, seulement dépenses et temps).
- **Encaissé** : argent réellement reçu (paiements − remboursements).
- **Gagné** : part de l'encaissé reconnue comme revenu (voir §6).

## 4. Modèle de données

Conventions : clés `uuid` (`gen_random_uuid()`), `user_id uuid not null` sur chaque table, `created_at` / `updated_at timestamptz`. Pas de suppression physique des clients et projets (`archived_at`). Clés étrangères `on delete restrict`. Dates métier en type `date`.

### 4.1 `profiles`

`id` (= `auth.users.id`), `display_name`, `base_currency` (char(3), défaut `USD`), `timezone` (défaut `America/Port-au-Prince`), `role` (`freelancer` | `client`, défaut `freelancer`).

### 4.2 `categories`

`id`, `user_id`, `name`, `is_default bool`. Contrainte : unique `(user_id, name)`.
Catégories semées à l'inscription (modifiables) : Graphic design, Développement web, Tutorat, Montage vidéo, Rédaction, Traduction, Comptabilité, Marketing digital, Photographie, Autre.

### 4.3 `clients`

`id`, `user_id`, `type` (`person` | `company`), `first_name`, `last_name`, `company_name`, `address`, `phone`, `email`, `is_self bool`, `archived_at`.
Contraintes : `person` ⇒ `last_name` non nul ; `company` ⇒ `company_name` non nul. Un seul `is_self = true` par utilisateur (créé à l'inscription, sert aux projets personnels).

### 4.4 `project_templates`

`id`, `user_id`, `name`, `category_id`, `delivery_days int`, `min_price numeric`, `currency`, `deliverables text[]`, `archived_at`.

### 4.5 `projects`

| Colonne                  | Type / règle                                                                        |
| ------------------------ | ----------------------------------------------------------------------------------- |
| `id`, `user_id`          |                                                                                     |
| `client_id`              | FK `clients`                                                                        |
| `category_id`            | FK `categories`                                                                     |
| `template_id`            | FK nullable (simple origine, aucune dépendance)                                     |
| `name`                   | text                                                                                |
| `status`                 | enum `active` \| `paused` \| `completed` \| `cancelled`                             |
| `billing_mode`           | enum `fixed` (défaut) \| `recurring` (ex. maintenance de site)                      |
| `start_date`, `due_date` | `due_date >= start_date` ; `due_date` nul autorisé en `recurring`                   |
| `completed_at`           | date ; non nul **si et seulement si** `status = completed`                          |
| `total_price`            | numeric ≥ 0 ; obligatoire en `fixed`, nul en `recurring`                            |
| `currency`               | char(3)                                                                             |
| `retained_amount`        | numeric ≥ 0, défaut 0 ; utilisé seulement si `cancelled` (acompte conservé)         |
| `retained_fx_rate`       | numeric(18,8), défaut 1 ; taux figé vers la devise de base pour le montant conservé |
| `deliverables`           | jsonb `[{label, done}]` (copié depuis le modèle, modifiable)                        |
| `archived_at`            |                                                                                     |

### 4.6 `work_logs` — journées travaillées

`id`, `user_id`, `project_id`, `work_date`, `note`. Contrainte : unique `(project_id, work_date)`.

### 4.7 `status_history` — historique des statuts

`id`, `user_id`, `project_id`, `from_status`, `to_status`, `changed_on date`. Alimenté par trigger sur `projects.status`.

### 4.8 `payments` — mouvements d'argent d'un projet

`id`, `user_id`, `project_id`, `kind` (`payment` | `refund` | `discount`), `amount numeric > 0`, `fx_rate numeric(18,8)` (vers la devise de base, 1 si identique), `amount_base` (colonne générée = `round(amount * fx_rate, 2)`), `occurred_on date`, `note`.

- La devise est celle du projet (pas de colonne propre). Si le client paie dans une autre devise, l'utilisateur saisit l'équivalent en devise du projet.
- `discount` réduit le prix dû, sans mouvement d'argent.

### 4.9 `expenses` — dépenses / charges

`id`, `user_id`, `project_id` (**nul = charge de toute l'activité**), `description`, `amount > 0`, `currency`, `fx_rate`, `amount_base` (générée), `incurred_on`, `recurring_rule_id` (nullable).

### 4.10 `recurring_rules` — récurrences (dépenses et revenus)

`id`, `user_id`, `kind` (`expense` | `income`), `project_id` (obligatoire pour `income`, qui doit viser un projet `recurring` ; facultatif pour `expense`), `description`, `amount`, `currency`, `cycle` (`weekly` | `monthly` | `quarterly` | `yearly`), `next_due_on date`, `end_on date null`, `is_active bool`.

### 4.11 `recurring_occurrences` — échéances à valider

`id`, `user_id`, `rule_id`, `due_on`, `status` (`pending` | `confirmed` | `skipped`), `confirmed_amount` (modifiable à la validation), `payment_id` / `expense_id` (nullable, remplis à la confirmation). Unique `(rule_id, due_on)`.
Fonctionnement : une fonction `generate_due_occurrences()` crée les `pending` dont la date est arrivée (appelée par pg_cron quotidien **et** au chargement de l'app, pour la robustesse) puis avance `next_due_on`. La **confirmation par l'utilisateur** crée la dépense (`expenses`) ou le paiement (`payments`, kind `payment`).

### 4.12 Index

- `projects (user_id, status)`, `projects (user_id, due_date)`, `projects (client_id)`, `projects (category_id)`
- `payments (project_id)`, `payments (user_id, occurred_on)`
- `expenses (user_id, incurred_on)`, `expenses (project_id)`
- `recurring_occurrences (user_id, status, due_on)`

### 4.13 Sécurité

RLS activée partout : `user_id = auth.uid()`. Triggers : `updated_at`, `status_history`, vérification qu'aucun `payments` n'est créé sur un projet dont le client est `is_self`. Les paiements et dépenses sont modifiables/supprimables au MVP.

## 5. Statuts d'un projet

`active` ⇄ `paused` ; `active`/`paused` → `completed` ou `cancelled` ; réouverture possible (avec confirmation) depuis `completed` ou `cancelled`.
Passer à `completed` renseigne `completed_at` (date du jour, modifiable) et avertit si un solde reste dû. Passer à `cancelled` demande : rembourser (crée un `refund`) ou conserver (`retained_amount`).

## 6. Règles financières (source de vérité)

Pour un projet `fixed` :

| Mesure                  | Formule                                                              |
| ----------------------- | -------------------------------------------------------------------- |
| Prix net                | `total_price − Σ discount`                                           |
| Encaissé                | `Σ payment − Σ refund`                                               |
| Solde à recevoir        | `max(prix net − encaissé, 0)` (hors projets annulés)                 |
| Gagné                   | `completed` → encaissé ; `cancelled` → `retained_amount` ; sinon 0   |
| Dû au client (à livrer) | `active`/`paused` → encaissé (argent reçu pour du travail non livré) |
| CA perdu                | `cancelled` → `prix net − retained_amount`                           |

**Date de reconnaissance du gagné** (pour les stats mensuelles) : pour chaque paiement/remboursement d'un projet terminé, `greatest(occurred_on, completed_at)`.

Projet `recurring` : chaque paiement confirmé est gagné **immédiatement** à sa date.

**Marge** (en devise de base) : `gagné_base − Σ dépenses_base du projet`. Marge globale : on retranche aussi les charges générales (`project_id` nul). Les projets personnels sont exclus du revenu mais leurs dépenses comptent comme coût.

**Multi-devises** : chaque projet a sa devise ; chaque montant stocké garde son `fx_rate` figé à la saisie (pré-rempli avec le dernier taux utilisé). Les agrégations globales utilisent `amount_base`. Implémenter ces calculs dans des **vues SQL** (`v_project_financials`, `v_monthly_summary`) et les tester unitairement.

## 7. Fonctionnalités du MVP

1. **Auth** (email) + création du profil, de la catégorie par défaut et du client `is_self`.
2. **CRUD** clients, catégories, modèles de projet (création, consultation, modification et archivage réversible).
3. **Création d'un projet-client** : depuis un modèle (préremplit nom, catégorie, `due_date = start_date + delivery_days`, prix = prix minimum, livrables) ou vierge ; devise au choix.
4. **Suivi quotidien (écran « Aujourd'hui »)** : liste des projets `active`, ordonnés par échéance (dates les plus proches d'abord, sans échéance ensuite) ; deux actions provisoires par projet (« Avancement » et « Marquer comme terminé »), cette dernière enregistrant aussi le travail du jour ; date initialisée à aujourd'hui dans le fuseau du profil et modifiable pour rattraper un oubli ; « Valider la journée » applique ensemble les sélections et affiche un mini-rapport des actions non nulles. La pause et l'annulation restent gérées depuis les autres écrans. Objectif : moins de 30 secondes.
5. **Paiements** : versement, remboursement, rabais sur un projet.
6. **Dépenses** : ponctuelles, récurrentes, liées à un projet ou à toute l'activité; modification et suppression des dépenses saisies.
7. **Récurrences** : règles de dépenses et de revenus, boîte de réception des échéances à confirmer ou ignorer (badge de notification dans l'app); les règles sont modifiables et désactivables.
8. **Tableau de bord** : projets en cours, échéances proches/en retard, encaissé du mois, gagné du mois, à recevoir, dû au client, dépenses du mois, marge du mois, échéances récurrentes en attente.
9. **Statistiques** par projet (marge, jours travaillés, marge par jour travaillé), par catégorie, par client, par mois.
10. **Export** CSV (projets, paiements, dépenses).

## 8. Interface et workflow

Inspiration GitHub : sobre, dense, orientée listes et badges de statut.

- **Barre latérale** : Tableau de bord · Aujourd'hui · Projets · Clients · Modèles · Finances (paiements, dépenses, récurrences) · Stats · Paramètres.
- **Liste des projets** façon _Issues_ : filtres multi-sélection par statut avec effectifs dépendant de la recherche, du client et de la catégorie, pagination de cinq projets, compteur de résultats et réinitialisation des filtres.
- **Page projet** façon _dépôt_ : en-tête (nom, client, badge de statut, échéance) + onglets Aperçu (finances, livrables) · Paiements · Dépenses · Activité (frise chronologique : journées travaillées et changements de statut).
- **Finances** : sous-navigation par URL entre Paiements, Dépenses et Récurrences.
- Langue : français ; format monétaire selon la devise ; dates selon le fuseau du profil.

### État du frontend avant le branchement backend

Le frontend courant utilise un compte, une catégorie par défaut et un client personnel fournis par les fixtures du mock. Les paramètres du profil sont modifiables dans ce mode de démonstration. Cela ne constitue pas une authentification : la connexion email, la création sécurisée de compte et les politiques RLS seront réalisées avec le backend et ne doivent pas être simulées comme une protection réelle.

## 9. Hors périmètre du MVP

Facturation PDF, multi-utilisateurs actif, profils publics, avis, marketplace, notifications email/push (prévoir l'architecture, in-app seulement), taux de change automatiques, pièces jointes, tâches/sous-tâches.

## 10. Évolution prévue (ne pas implémenter, ne pas bloquer)

- **v1.5** : rappels par email, rapport mensuel, facture simple, taux de change automatiques.
- **v2** : inscription ouverte, plans, onboarding.
- **v3** : tables `public_profiles` (champs publics/privés au choix), `offers` (projets publics), `deals` (« affaire » = projet-client validé par le freelancer et le client), `reviews` (avis liés à une affaire terminée). Un client voit les infos d'un freelancer public et inversement uniquement dans le cadre d'une affaire commune.

## 11. Critères d'acceptation du MVP

- Je saisis un projet, un client et un paiement en moins d'une minute chacun.
- Je valide ma journée de travail en moins de 30 secondes.
- Un remboursement diminue l'encaissé ; un projet annulé n'apparaît jamais dans le gagné (hors `retained_amount`).
- Un paiement sur un projet non terminé augmente « encaissé » et « dû au client », mais pas « gagné ».
- Les totaux mensuels sont corrects avec des projets en USD et en HTG mélangés.
- Un utilisateur ne peut jamais lire les données d'un autre (tests RLS).

## 12. Ordre d'implémentation suggéré

1. Schéma SQL, RLS, triggers, seed. 2. Auth + CRUD de base. 3. Projets + « Aujourd'hui ». 4. Paiements + vues financières. 5. Dépenses + récurrences. 6. Dashboard + stats. 7. Export + finitions.
