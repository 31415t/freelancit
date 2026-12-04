# Carte du projet POF

Guide d'orientation pour ajouter, modifier ou retirer une fonctionnalité sans
rompre les autres écrans. Cette carte décrit le code présent, pas toutes les
fonctionnalités prévues par le produit.

## 1. Architecture en bref

Le projet utilise Next.js App Router, React, TypeScript et Tailwind. Les écrans
sont en français; les noms du code et des données sont principalement en
anglais.

```text
Route Next.js (src/app)
  ├─ lit les paramètres de route et charge les données
  ├─ appelle les queries de la fonctionnalité
  └─ rend son composant d'écran (src/features/**/components)
        └─ les mutations passent par les Server Actions
             ├─ valident les entrées avec Zod
             ├─ appliquent les règles métier nécessaires
             └─ appellent les contrats de dépôt (src/data/repositories)
                   └─ implémentation active: dépôts mock (src/data/mock)
```

Les calculs et règles réutilisables se trouvent dans `src/domain`. Ils devraient
rester indépendants de React et des composants d'interface. Les pages sont
généralement des Server Components; les composants interactifs portent la
directive `"use client"`.

La séparation par queries n'est pas absolue : la route Aujourd'hui lit
actuellement plusieurs dépôts directement dans sa page. En cas de
standardisation, garder ce changement séparé d'une modification métier.

## 2. Fichiers transversaux

| Fichier ou dossier                                                                                                                        | Rôle et précautions                                                                                                                                               |
| ----------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`src/app/layout.tsx`](../src/app/layout.tsx)                                                                                             | Layout racine, langue, métadonnées et intégration du shell. Une modification touche toutes les routes.                                                            |
| [`src/components/app-shell.tsx`](../src/components/app-shell.tsx)                                                                         | Navigation de bureau et mobile, état de navigation active et accès aux écrans. Ajouter ou retirer une route visible demande souvent une modification ici.         |
| [`src/app/globals.css`](../src/app/globals.css)                                                                                           | Styles globaux et tokens visuels. Éviter d'y ajouter des règles propres à un seul écran.                                                                          |
| [`src/components/ui/`](../src/components/ui/)                                                                                             | Primitives d'interface partagées : `Button`, `Input`, `Badge`, `Sheet`, `Tabs`. Une modification peut affecter plusieurs formulaires et écrans.                   |
| [`src/data/index.ts`](../src/data/index.ts)                                                                                               | Sélectionne le fournisseur de données à partir de la configuration et exporte `db`.                                                                               |
| [`src/lib/env.ts`](../src/lib/env.ts) et [`.env.example`](../.env.example)                                                                | Validation et documentation des variables d'environnement, notamment la source de données et les options du mock.                                                 |
| [`src/data/repositories/contracts.ts`](../src/data/repositories/contracts.ts)                                                             | Interfaces des dépôts; c'est la frontière entre fonctionnalités et stockage.                                                                                      |
| [`src/data/repositories/types.ts`](../src/data/repositories/types.ts)                                                                     | Modèles partagés (`Project`, `Payment`, `Expense`, `WorkLog`, etc.) et unions de statuts/types.                                                                   |
| [`src/data/mock/repositories.ts`](../src/data/mock/repositories.ts)                                                                       | Implémentation courante des dépôts, règles d'écriture du mock et persistance JSON. Les invariants d'une mutation doivent être vérifiés ici aussi.                 |
| [`src/data/mock/fixtures.ts`](../src/data/mock/fixtures.ts)                                                                               | Jeu de données initial utilisé quand le mock n'a pas encore d'état sauvegardé.                                                                                    |
| [`src/data/supabase/index.ts`](../src/data/supabase/index.ts)                                                                             | Adaptateur Supabase provisoire : il lève actuellement une erreur; la sélection `supabase` n'est pas une implémentation opérationnelle.                            |
| [`supabase/migrations/20261204050000_initial_schema.sql`](../supabase/migrations/20261204050000_initial_schema.sql)                       | Première migration de schéma, provisioning Auth, contraintes métier et RLS. Elle est versionnée localement, mais n'a pas encore été appliquée au projet distant.  |
| [`src/domain/`](../src/domain/)                                                                                                           | Calculs métier réutilisables et fonctions pures. Plusieurs modules ont des tests unitaires voisins.                                                               |
| [`src/app/loading.tsx`](../src/app/loading.tsx), les `loading.tsx` de route et [`src/app/error.tsx`](../src/app/error.tsx)                | États de chargement et frontière d'erreur. Il existe aussi une frontière spécifique aux clients dans [`src/app/clients/error.tsx`](../src/app/clients/error.tsx). |
| [`spec.md`](../spec.md), [`docs/adr/001-architecture-repository.md`](./adr/001-architecture-repository.md) et [`docs/debt.md`](./debt.md) | Cadrage fonctionnel, décision d'architecture d'accès aux données et limites connues. À consulter avant de changer une règle structurante.                         |

### Accès aux données et persistance

- Les fonctionnalités doivent dépendre des contrats dans
  [`src/data/repositories/contracts.ts`](../src/data/repositories/contracts.ts),
  pas lire ou écrire directement le JSON.
- Le fournisseur par défaut est `mock`. L'état écrit par le mock est conservé
  dans `.data/pof-mock.json`; les fixtures ne sont donc pas nécessairement
  rechargées à chaque démarrage.
- `npm run mock:reset` réinitialise cet état local aux fixtures. Cette opération
  efface les données mock locales : ne l'exécuter que si elles peuvent être
  perdues.
- Avant d'ajouter un fournisseur de données, compléter son implémentation pour
  **tous** les contrats concernés. L'adaptateur Supabase actuel est un stub;
  la migration initiale constitue uniquement le socle SQL et ne branche pas
  l'application.

## 3. Écrans et modules qui les font vivre

### Tableau de bord — `/`

- Route et chargement : [`src/app/page.tsx`](../src/app/page.tsx),
  [`src/features/dashboard/queries.ts`](../src/features/dashboard/queries.ts).
- Présentation : [`src/features/dashboard/components/dashboard-overview.tsx`](../src/features/dashboard/components/dashboard-overview.tsx).
- Calculs : [`src/domain/dashboard.ts`](../src/domain/dashboard.ts),
  [`src/domain/earnings.ts`](../src/domain/earnings.ts),
  [`src/domain/project-financials.ts`](../src/domain/project-financials.ts) et
  [`src/domain/dates.ts`](../src/domain/dates.ts).
- Dépendances importantes : projets, paiements, dépenses, historique de statut,
  profil (devise et fuseau) et occurrences récurrentes en attente.

### Aujourd'hui — `/aujourdhui`

- Chargement des projets actifs, du profil et des journaux :
  [`src/app/aujourdhui/page.tsx`](../src/app/aujourdhui/page.tsx).
- Brouillons locaux, sélection de date, tri des échéances et validation :
  [`src/features/today/components/today-list.tsx`](../src/features/today/components/today-list.tsx).
- La mutation groupée est l'action `validateDailyProgress` dans
  [`src/features/projects/actions.ts`](../src/features/projects/actions.ts);
  son contrat est `DailyTrackingRepository` dans
  [`src/data/repositories/contracts.ts`](../src/data/repositories/contracts.ts).
- Calcul de date et tri :
  [`src/domain/dates.ts`](../src/domain/dates.ts) et
  [`src/domain/project-deadline.ts`](../src/domain/project-deadline.ts).
- Dépendances importantes : journaux de travail, projets actifs, transitions
  vers « terminé », tableau de bord et fiche projet. Une modification à la
  validation quotidienne peut donc avoir des effets hors de cet écran.

### Projets — `/projets` et `/projets/[id]`

- Routes : [`src/app/projets/page.tsx`](../src/app/projets/page.tsx) et
  [fiche détaillée](../src/app/projets/[id]/page.tsx).
- Liste, recherche, filtres, pagination et création :
  [`src/features/projects/components/project-list.tsx`](../src/features/projects/components/project-list.tsx).
- Fiche, onglets Aperçu/Paiements/Dépenses/Activité, statuts et annulation :
  [`src/features/projects/components/project-detail.tsx`](../src/features/projects/components/project-detail.tsx).
- Contrôles de fin/réouverture et chronologie :
  [`src/features/projects/components/project-lifecycle-controls.tsx`](../src/features/projects/components/project-lifecycle-controls.tsx) et [`src/features/projects/components/project-activity.tsx`](../src/features/projects/components/project-activity.tsx).
- Lectures : [`src/features/projects/queries.ts`](../src/features/projects/queries.ts).
- Écritures et règles d'entrée : [`src/features/projects/actions.ts`](../src/features/projects/actions.ts) et [`src/features/projects/schemas.ts`](../src/features/projects/schemas.ts).
- Règles liées : [`src/domain/project-status.ts`](../src/domain/project-status.ts),
  [`src/domain/project-cancellation.ts`](../src/domain/project-cancellation.ts),
  [`src/domain/project-financials.ts`](../src/domain/project-financials.ts).
- La création de projet consomme également les clients, catégories et modèles.
  Les statuts et paiements influencent le tableau de bord, les finances et les
  statistiques.

### Clients — `/clients`

- Route et lecture : [`src/app/clients/page.tsx`](../src/app/clients/page.tsx),
  [`src/features/clients/queries.ts`](../src/features/clients/queries.ts).
- Liste, recherche et formulaire : [`src/features/clients/components/client-list.tsx`](../src/features/clients/components/client-list.tsx).
- Création et validation : [`src/features/clients/actions.ts`](../src/features/clients/actions.ts) et [`src/features/clients/schemas.ts`](../src/features/clients/schemas.ts).
- Le client personnel (« soi-même ») est une notion utilisée par les règles
  financières et les statistiques; ne pas le traiter comme un client ordinaire
  sans vérifier ces calculs. La liste permet de créer, modifier, archiver et
  restaurer les clients; le client personnel ne peut pas être archivé.

### Modèles et catégories — `/modeles`

- Route : [`src/app/modeles/page.tsx`](../src/app/modeles/page.tsx).
- Modèles : [`src/features/templates/components/template-list.tsx`](../src/features/templates/components/template-list.tsx), [`queries.ts`](../src/features/templates/queries.ts), [`actions.ts`](../src/features/templates/actions.ts) et [`schemas.ts`](../src/features/templates/schemas.ts). Les modèles peuvent être modifiés, archivés et restaurés.
- Catégories : [`src/features/categories/components/category-list.tsx`](../src/features/categories/components/category-list.tsx), [`queries.ts`](../src/features/categories/queries.ts), [`actions.ts`](../src/features/categories/actions.ts) et [`schemas.ts`](../src/features/categories/schemas.ts). Une catégorie par défaut est conservée.
- Les modèles préremplissent le formulaire de création d'un projet.

### Finances — `/finances`

- Assemblage de l'écran : [`src/app/finances/page.tsx`](../src/app/finances/page.tsx).
- Liste et formulaires des mouvements : [`src/features/payments/components/movement-list.tsx`](../src/features/payments/components/movement-list.tsx), [`queries.ts`](../src/features/payments/queries.ts), [`actions.ts`](../src/features/payments/actions.ts) et [`schemas.ts`](../src/features/payments/schemas.ts).
- Sous-navigation des sections : [`src/features/finances/components/finance-workspace.tsx`](../src/features/finances/components/finance-workspace.tsx); les sections restent dans l'URL.
- Dépenses : [`src/features/expenses/components/expense-list.tsx`](../src/features/expenses/components/expense-list.tsx), `actions.ts` et `schemas.ts`; gestion ponctuelle liée à un projet ou générale.
- Récurrences : [`src/features/recurring/components/recurring-rule-list.tsx`](../src/features/recurring/components/recurring-rule-list.tsx) et [`src/features/recurring/components/occurrence-inbox.tsx`](../src/features/recurring/components/occurrence-inbox.tsx). La confirmation crée le mouvement avec un taux figé; l'ignorance ne crée pas de mouvement.
- Taux de change par défaut : [`src/domain/fx-rates.ts`](../src/domain/fx-rates.ts) et [`src/features/finances/queries.ts`](../src/features/finances/queries.ts); les taux sont recherchés par devise dans les paiements et dépenses, sans modifier l'historique.
- Exports depuis cet écran : [`src/features/exports/components/export-buttons.tsx`](../src/features/exports/components/export-buttons.tsx) et [`src/features/exports/queries.ts`](../src/features/exports/queries.ts).
- Format et contenu CSV : [`src/domain/exports.ts`](../src/domain/exports.ts) et [`src/domain/csv.ts`](../src/domain/csv.ts).
- Les mouvements (versements, remboursements, rabais) changent les calculs
  d'encaissement, de revenu reconnu, de soldes et de marge. Les règles se
  trouvent notamment dans
  [`src/domain/project-financials.ts`](../src/domain/project-financials.ts) et
  [`src/domain/earnings.ts`](../src/domain/earnings.ts).
- Le badge de navigation est alimenté par les occurrences `pending`; la
  génération des échéances en mode mock se fait lors de leur lecture.

### Statistiques — `/stats`

- Route et agrégation des données : [`src/app/stats/page.tsx`](../src/app/stats/page.tsx) et [`src/features/statistics/queries.ts`](../src/features/statistics/queries.ts).
- Présentation : [`src/features/statistics/components/statistics-report.tsx`](../src/features/statistics/components/statistics-report.tsx).
- Calculs par projet, catégorie, client et mois :
  [`src/domain/statistics.ts`](../src/domain/statistics.ts), en réutilisant
  [`src/domain/earnings.ts`](../src/domain/earnings.ts) et les règles financières.
- Vérifier les effets sur les projets personnels, les charges générales, les
  remboursements et les taux de change avant d'ajuster un agrégat.

### Paramètres — `/parametres`

- [`src/app/parametres/page.tsx`](../src/app/parametres/page.tsx) affiche
  le formulaire [`src/features/settings/components/profile-settings.tsx`](../src/features/settings/components/profile-settings.tsx), validé par `schemas.ts` et enregistré via `actions.ts`.
- Le profil de démonstration permet de modifier le nom et le fuseau horaire. La
  devise de base est verrouillée après un mouvement afin d'éviter de présenter
  des `amount_base` historiques dans une devise erronée.
- L'authentification email n'est pas simulée : le mock n'est pas une barrière
  de sécurité; la connexion réelle et l'onboarding sécurisé attendent le backend.

## 4. Cartographie du domaine partagé

| Domaine                | Fichiers                                                                                                                                                                                                                                   | Écrans ou données potentiellement affectés                                                                                                |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Types et dépôts        | [`src/data/repositories/types.ts`](../src/data/repositories/types.ts), [`src/data/repositories/contracts.ts`](../src/data/repositories/contracts.ts)                                                                                       | Tous les consommateurs de données.                                                                                                        |
| Argent et conversions  | [`src/domain/money.ts`](../src/domain/money.ts), [`src/domain/project-financials.ts`](../src/domain/project-financials.ts), [`src/domain/earnings.ts`](../src/domain/earnings.ts), [`src/domain/fx-rates.ts`](../src/domain/fx-rates.ts)   | Projets, tableau de bord, finances, statistiques, exports. Utiliser l'arithmétique décimale; éviter les calculs monétaires avec `Number`. |
| Statuts et annulation  | [`src/domain/project-status.ts`](../src/domain/project-status.ts), [`src/domain/project-cancellation.ts`](../src/domain/project-cancellation.ts), [`src/features/projects/actions.ts`](../src/features/projects/actions.ts), dépôt projets | Fiche projet, Aujourd'hui, tableau de bord, montants conservés/remboursés, statistiques et exports.                                       |
| Calendrier             | [`src/domain/dates.ts`](../src/domain/dates.ts), [`src/domain/project-deadline.ts`](../src/domain/project-deadline.ts)                                                                                                                     | Aujourd'hui et tableau de bord; dates ISO et fuseau du profil sont importants.                                                            |
| Dépenses et marges     | [`src/domain/margins.ts`](../src/domain/margins.ts), [`src/domain/statistics.ts`](../src/domain/statistics.ts), [`src/domain/dashboard.ts`](../src/domain/dashboard.ts)                                                                    | Tableau de bord, statistiques, exports et fiches projets. Les dépenses générales ont `projectId: null`.                                   |
| Récurrences            | [`src/domain/recurrences.ts`](../src/domain/recurrences.ts), contrats et implémentation `recurring` du dépôt mock                                                                                                                          | Finance, badge de navigation, tableau de bord, mouvements confirmés et marges.                                                            |
| CSV                    | [`src/domain/csv.ts`](../src/domain/csv.ts), [`src/domain/exports.ts`](../src/domain/exports.ts)                                                                                                                                           | Exports des projets, paiements et dépenses. Garder l'échappement et la protection contre les formules de tableur.                         |
| Journaux et historique | Types `WorkLog`/`StatusHistory`, dépôts correspondants et `dailyTracking`                                                                                                                                                                  | Aujourd'hui, activité d'une fiche projet, reconnaissance des revenus et statistiques.                                                     |

## 5. Parcours prudent pour changer une fonctionnalité

1. **Partir du parcours utilisateur** : trouver la route dans
   [`src/app/`](../src/app/) et le composant d'écran correspondant dans
   [`src/features/`](../src/features/).
2. **Tracer les dépendances** : lire la query, l'action et le schéma de la
   fonctionnalité, puis rechercher les consommateurs des données concernées.
   Un champ de projet peut aussi être consommé par le tableau de bord, les
   finances, les statistiques et les exports.
3. **Séparer les responsabilités** : garder l'affichage dans le composant, la
   validation d'entrée dans le schéma Zod, l'orchestration et l'invalidation
   dans la Server Action, et les règles réutilisables dans `src/domain/`.
4. **Préserver le contrat des données** : si une opération ou un champ change,
   mettre à jour le type, l'interface de dépôt, le mock, les fixtures ou la
   compatibilité des anciens fichiers sauvegardés, puis tous les consommateurs.
   Ne pas contourner les dépôts par une mutation depuis le composant.
5. **Tracer les effets de bord** : vérifier les appels `revalidatePath` et les
   écrans dépendants. Les actions projet et mouvement invalident plusieurs
   routes parce que ces données alimentent les rapports.
6. **Tester la règle et le parcours** : ajouter/modifier un test unitaire près
   de la logique métier, puis un test navigateur si le comportement visible ou
   le workflow change.
7. **Pour retirer une fonctionnalité**, vérifier d'abord ses liens dans
   `AppShell`, les routes, les actions, les contrats de dépôt, les rapports,
   exports et tests. Ne retirer un champ partagé qu'après avoir migré ou
   supprimé tous ses consommateurs.
8. **Mettre à jour la documentation** liée, notamment
   [`spec.md`](../spec.md), [`docs/debt.md`](./debt.md) ou cette carte si
   l'architecture ou les limites changent.

### Vérifications usuelles

```sh
npm run check       # typecheck, lint, format et tests unitaires
npm run test:e2e    # parcours navigateur (mobile et desktop)
npm run build       # compilation de production
```

Pour cibler un test unitaire, utiliser par exemple
`npx vitest run src/domain/project-financials.test.ts`. Les tests métier sont
principalement dans `src/domain/*.test.ts` et
[`src/data/mock/repositories.test.ts`](../src/data/mock/repositories.test.ts);
les parcours navigateur sont dans
[`tests/e2e/home.spec.ts`](../tests/e2e/home.spec.ts). La configuration de
Playwright est dans [`playwright.config.ts`](../playwright.config.ts).

## 6. État de la documentation et limites

- Le cadrage fonctionnel est dans [`spec.md`](../spec.md); le journal des
  réalisations est dans [`journal-implementation.md`](../journal-implementation.md).
- Les catégories, clients, modèles et projets sont actuellement centrés sur
  les parcours de liste/création; ne pas supposer que toutes les opérations
  CRUD (édition, archivage, suppression) sont déjà exposées.
- Le dépôt mock est la seule implémentation utilisable. Tout travail de
  persistance Supabase doit traiter l'authentification, les politiques et la
  cohérence des opérations au lieu de simplement changer la variable
  `NEXT_PUBLIC_DATA_SOURCE`.
- Les unions `ProjectStatus`, `BillingMode` et `PaymentKind` apparaissent dans
  les types des dépôts et dans les entrées financières du domaine. Les garder
  cohérentes tant qu'elles sont déclarées à deux endroits.
