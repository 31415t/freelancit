# POF — Guide de développement frontend

> Document compagnon de `POF-spec.md`. Il fixe les règles de développement du frontend. Toute règle marquée **Interdit** ou **Obligatoire** est non négociable. En cas de doute : le plus simple, le plus accessible, le plus léger.

## 1. Principes

1. **Mobile d'abord** : on conçoit à 360 px, on étend ensuite.
2. **Simple avant malin** : pas d'abstraction sans besoin avéré (règle de trois).
3. **Le serveur décide** : le frontend n'est jamais une barrière de sécurité.
4. **Qualité dès le premier commit** : lint, types, tests et Lighthouse en CI dès le départ, pas « plus tard ».
5. **Peu de dépendances** : chaque paquet ajouté est une dette (taille, sécurité, mises à jour).

## 2. Stack et dépendances autorisées

| Besoin          | Choix                                                                                                                               |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| Framework       | Next.js (App Router), React, TypeScript strict                                                                                      |
| Style           | Tailwind CSS + variables CSS (design tokens)                                                                                        |
| Composants      | Primitives headless Radix (Dialog, Menu, Tabs…) stylées à la main. Si shadcn/ui est utilisé : retirer toutes les ombres et dégradés |
| Formulaires     | react-hook-form + Zod                                                                                                               |
| Montants        | `big.js` ou `decimal.js` (jamais de `number` pour l'argent)                                                                         |
| Dates / formats | `Intl` natif (dates, devises, nombres) ; `date-fns` seulement si nécessaire                                                         |
| Icônes          | `lucide-react` (une seule bibliothèque)                                                                                             |
| Tests           | Vitest, Testing Library, Playwright, axe-core                                                                                       |
| Qualité         | ESLint, Prettier, Husky + lint-staged                                                                                               |

Graphiques : SVG/CSS maison pour le MVP (barres, lignes simples). Sinon une bibliothèque légère, chargée en import dynamique. **Interdit** : ajouter une dépendance sans en justifier la taille et l'utilité dans la PR.

## 3. Architecture et couche de données (mock → Supabase)

### 3.1 Structure

```
src/
  app/                 routes, layouts, loading/error/not-found
  features/            un dossier par domaine : projects, clients, payments,
                       expenses, recurring, stats, today
    <feature>/
      components/      UI propre à la feature
      actions.ts       Server Actions (mutations)
      queries.ts       lecture (appelle le repository)
      schemas.ts       schémas Zod (source de vérité des types)
  domain/              logique métier pure (calculs financiers, règles de statut)
  data/
    repositories/      interfaces (contrats)
    mock/              implémentation mock + fixtures
    supabase/          implémentation Supabase (vide au départ, prête à remplir)
    index.ts           choisit l'implémentation selon l'environnement
  components/ui/       composants génériques (Button, Input, Badge, Sheet…)
  lib/                 utilitaires (format, env, erreurs)
```

Règle d'import : `features` → `domain`, `data`, `components/ui` ; `domain` n'importe **rien** d'externe (pas de React, pas de Supabase) ; `components/ui` n'importe aucune feature. Appliquer par ESLint (`no-restricted-imports`).

### 3.2 Pattern Repository

Toute lecture/écriture de données passe par une interface. Les composants et actions ne connaissent jamais Supabase.

```ts
// data/repositories/projects.ts
export interface ProjectsRepository {
  list(filter: ProjectFilter): Promise<Project[]>;
  get(id: string): Promise<Project | null>;
  create(input: NewProject): Promise<Project>;
  setStatus(id: string, status: ProjectStatus, on: string): Promise<void>;
}
```

```ts
// data/index.ts
export const db =
  process.env.NEXT_PUBLIC_DATA_SOURCE === "supabase"
    ? supabaseRepositories()
    : mockRepositories();
```

### 3.3 Règles du mock

- Mock **en mémoire côté serveur**, persisté dans un fichier JSON local en développement (survit au rechargement), réinitialisable par une commande `npm run mock:reset`.
- Les **fixtures** sont réalistes : mélange USD/HTG, projets dans tous les statuts, paiements, remboursements, rabais, dépenses, récurrences à confirmer, projet personnel, projet `recurring`.
- Le mock **applique les mêmes contraintes** que la base (unicité `work_logs`, `due_date >= start_date`, interdiction de paiement sur projet personnel…) pour éviter les mauvaises surprises à la bascule.
- Latence simulée (100–400 ms) et erreurs aléatoires activables par variable d'environnement, pour tester les états de chargement et d'échec.
- Authentification mockée derrière la même interface (`getCurrentUser()`), avec un utilisateur de démonstration.
- **La logique financière vit dans `domain/`** (fonctions pures : prix net, encaissé, gagné, dû, marge, selon `POF-spec.md` §6). Le mock s'en sert ; plus tard les vues SQL devront donner les mêmes résultats. Des tests de parité compareront les deux.

### 3.4 Bascule vers Supabase

1. Appliquer le schéma SQL, RLS et seeds.
2. Générer les types (`supabase gen types`) et les brancher aux mappers des repositories.
3. Implémenter `data/supabase/*` interface par interface, en rejouant la suite de tests des repositories contre les deux implémentations.
4. Passer `NEXT_PUBLIC_DATA_SOURCE=supabase`. Aucune modification des composants ne doit être nécessaire ; sinon, l'abstraction est à corriger.

### 3.5 Données côté UI

- Lecture : **Server Components** par défaut. Mutations : **Server Actions** + `revalidatePath`. Interface optimiste avec `useOptimistic` pour les actions fréquentes (cocher une journée, changer un statut).
- `'use client'` uniquement sur les feuilles interactives. Pas de bibliothèque de cache client tant qu'elle n'est pas indispensable.
- Les états de filtre/onglet vivent dans l'**URL** (query params) : retour arrière et partage fonctionnent.

## 4. Sécurité

**Obligatoire**

- Aucun secret côté client. Seules les variables `NEXT_PUBLIC_*` sont publiques ; la clé `service_role` n'est **jamais** utilisée dans le frontend ni dans une variable `NEXT_PUBLIC_*`.
- La vraie protection est la **RLS** en base. Le frontend ne fait qu'améliorer l'expérience.
- Vérifier l'authentification côté serveur (middleware + chaque Server Action / route). Ne jamais se fier à un `user_id` envoyé par le client : le déduire de la session.
- Valider toute entrée avec Zod **côté serveur**, même si elle a été validée côté client.
- Cookies de session `httpOnly`, `secure`, `sameSite=lax` (via `@supabase/ssr`).
- En-têtes de sécurité (config Next) : `Content-Security-Policy` stricte (sans `unsafe-inline` si possible, avec nonces), `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` minimale, `frame-ancestors 'none'`.
- Variables d'environnement validées au démarrage par un schéma Zod ; `.env.local` ignoré par Git ; `.env.example` versionné.
- Messages d'erreur génériques côté utilisateur ; détails techniques uniquement dans les logs serveur. Aucune donnée personnelle ou financière dans les logs.
- Dépendances : lockfile commité, `npm audit` en CI, mises à jour automatiques (Renovate ou Dependabot), versions vérifiées avant ajout.

**Interdit** : `dangerouslySetInnerHTML` (sauf contenu assaini, justifié), `eval`, secrets en dur, désactivation de règles ESLint de sécurité sans commentaire justifié, `any` sur des données externes.

## 5. Maintenabilité et dette technique

- TypeScript `strict` + `noUncheckedIndexedAccess`. **Interdit** : `any`, `@ts-ignore` (utiliser `@ts-expect-error` avec explication).
- Un composant = une responsabilité ; au-delà de ~150 lignes, découper. Pas de logique métier dans les composants : elle va dans `domain/`.
- Nommage : fichiers en `kebab-case`, composants en `PascalCase`, hooks `useX`, tables/colonnes en `snake_case`, UI en français, code en anglais.
- Pas de code commenté, pas de `console.log` committé. Tout `TODO` référence une issue.
- **Commits** conventionnels (`feat:`, `fix:`, `refactor:`…), petites PR. Hooks pre-commit : lint + format + typecheck sur fichiers modifiés.
- **CI obligatoire** : typecheck, lint, tests unitaires, build, tests e2e, Lighthouse CI, audit des dépendances. Une PR rouge ne se fusionne pas.
- **ADR** : une note de 5 lignes dans `docs/adr/` pour toute décision structurante.
- **Gestion de la dette** : chaque dette assumée est notée dans `docs/debt.md` (quoi, pourquoi, quand la rembourser). Règle du scout : on laisse le code plus propre qu'on l'a trouvé. Pas de copier-coller : à la troisième répétition, on factorise.

## 6. Tests

| Niveau        | Outil                    | Portée                                                             | Seuil                |
| ------------- | ------------------------ | ------------------------------------------------------------------ | -------------------- |
| Unitaire      | Vitest                   | `domain/` (calculs financiers, transitions de statut, récurrences) | 90 % minimum         |
| Composant     | Testing Library          | formulaires, états vide/chargement/erreur                          | composants à logique |
| Repository    | Vitest                   | même suite contre mock puis Supabase                               | tous les contrats    |
| E2E           | Playwright               | parcours critiques, en viewport mobile **et** desktop              | voir ci-dessous      |
| Accessibilité | axe-core dans Playwright | chaque page principale                                             | 0 violation          |

Parcours E2E critiques : créer un client, créer un projet depuis un modèle, valider sa journée, enregistrer un paiement, terminer un projet (le gagné change), annuler avec remboursement, confirmer une dépense récurrente.
Cas financiers à tester absolument : remboursement, rabais, projet annulé avec acompte conservé, devises mélangées, paiement après livraison, projet `recurring`.

## 7. Performance et Lighthouse

**Objectifs (profil mobile, réseau limité), mesurés en CI sur les pages clés**

| Catégorie        | Cible                 |
| ---------------- | --------------------- |
| Performance      | ≥ 95                  |
| Accessibilité    | 100                   |
| Bonnes pratiques | 100                   |
| SEO              | 100 (pages publiques) |

Web Vitals : LCP < 2,5 s, INP < 200 ms, CLS < 0,1. Budget JS : < 150 kB gzip au premier chargement d'une route.

**Règles**

- Server Components par défaut ; JS client minimal. Charger dynamiquement tout ce qui est lourd (graphiques, éditeurs).
- Polices auto-hébergées via `next/font` (une famille, 2 graisses maximum) ou pile système. `font-display: swap`.
- Images via `next/image` avec dimensions explicites ; pas d'image décorative.
- Skeletons aux dimensions exactes du contenu (pas de saut de mise en page). Listes longues : pagination ou virtualisation.
- **Réseau instable** (contexte Haïti) : interface optimiste, aucun spinner bloquant, nouvelle tentative claire en cas d'échec, manifeste PWA installable. Écriture hors ligne : hors MVP, mais ne pas l'empêcher.
- Lighthouse CI échoue sous les seuils : aucune régression tolérée.

## 8. SEO

- L'application connectée est en `noindex` (`robots` et en-tête). Seules les pages publiques sont indexées (accueil, connexion).
- Obligatoire sur pages publiques : `<html lang="fr">`, `title` et `description` uniques, balises Open Graph, `canonical`, `sitemap.xml`, `robots.txt`, un seul `h1`, HTML sémantique, URLs lisibles.
- Phase 3 (profils publics) : rendu serveur/ISR, données structurées schema.org (`Person`, `Service`), pages rapides sans JS inutile.

## 9. Accessibilité (WCAG 2.2 AA)

- Contraste texte ≥ 4,5:1 ; focus visible sur tout élément interactif ; navigation clavier complète.
- Cibles tactiles ≥ 44 × 44 px. Labels explicites sur tous les champs ; erreurs liées au champ (`aria-describedby`).
- ARIA seulement quand le HTML natif ne suffit pas. Boutons icône seule : `aria-label` obligatoire.
- Respect de `prefers-reduced-motion`. L'information ne passe jamais par la couleur seule.

## 10. Règles UI/UX

### 10.1 Style : plat et sobre

**Interdit** : dégradés, ombres (`box-shadow`, `drop-shadow`, `text-shadow`), emojis, glassmorphism, flou décoratif, illustrations décoratives, animations gratuites.
La hiérarchie se fait par bordures 1 px, différences de fond, espacement et typographie.

### 10.2 Design tokens (variables CSS)

- Couleurs : neutres (échelle de gris), **un** accent, quatre couleurs sémantiques (succès, alerte, danger, info). Tout passe par des variables ; le mode sombre doit pouvoir s'ajouter sans toucher aux composants.
- Espacement sur grille de 4 px. Rayon unique et petit (4 à 6 px). Une seule famille de police.
- Échelle typographique fixe (ex. 12 / 14 / 16 / 20 / 24 / 32). Champs de saisie à 16 px minimum (évite le zoom iOS).

### 10.3 Icônes

- Une seule bibliothèque (Lucide), SVG, taille 16 ou 20 px, trait homogène.
- Usage **parcimonieux** : navigation, actions courantes, statuts. Pas d'icône devant chaque titre, ligne ou champ.
- Un bouton garde son libellé texte. Icône seule uniquement si le sens est universel (fermer, recherche, menu), avec `aria-label`.

### 10.4 Données et contenu

- Montants : `Intl.NumberFormat` par devise, alignés à droite, `tabular-nums`, code de devise toujours visible, remboursements signalés par signe et libellé.
- Statuts : badges texte (Actif, En pause, Terminé, Annulé) ; la couleur renforce, ne remplace pas.
- Dates : format local ; échéances en relatif (« dans 3 jours », « en retard de 2 jours »).
- Textes en français, verbes d'action courts (« Enregistrer », « Ajouter un paiement »), ton constant, sans jargon.
- Chaque écran a ses états conçus : **vide** (une phrase + une action, sans illustration), **chargement** (skeleton), **erreur** (message clair + réessayer), **succès** (retour discret).

### 10.5 Formulaires

- Libellé au-dessus du champ, validation à la sortie du champ, erreur en texte sous le champ.
- Bons `type`, `inputmode` (`decimal` pour les montants), `autocomplete`.
- Valeurs par défaut intelligentes : date du jour, dernière devise et dernier taux utilisés, données du modèle.
- Une action principale par écran. Pour les actions destructrices : **annulation possible (toast « Annuler »)** plutôt que fenêtre de confirmation, sauf irréversible (suppression définitive).

## 11. Mobile d'abord

- Conception à 360 px. Points de rupture : 640 / 768 / 1024.
- **Navigation** : barre basse (4–5 entrées) sur mobile ; barre latérale sur desktop.
- Formulaires dans une feuille basse (bottom sheet) sur mobile, boîte de dialogue sur desktop. Actions principales dans la zone du pouce.
- Tableaux transformés en listes de lignes/cartes sur mobile. Aucune interaction dépendante du survol.
- `viewport-fit=cover`, marges de zones sûres (`env(safe-area-inset-*)`).
- Test sur un vrai téléphone Android d'entrée de gamme et en réseau 3G simulé avant chaque jalon.
- L'écran « Aujourd'hui » doit se manier d'une seule main.

## 12. Workflow sans friction

- Actions fréquentes en **2 touches ou moins** : cocher une journée, changer un statut, ajouter un paiement.
- Bouton d'ajout rapide global (« + ») : projet, paiement, dépense, client.
- Création de projet : choisir un modèle suffit à tout préremplir.
- Édition en ligne quand c'est possible ; pas d'enchaînement de fenêtres modales.
- Filtres et onglets dans l'URL ; position de défilement conservée.
- Desktop, à la manière de GitHub : raccourcis clavier discrets (`/` recherche, `c` créer, `g` puis `p` pour aller aux projets), listés dans une aide.
- Toute saisie en cours est préservée en cas d'erreur réseau.

## 13. Gestion des erreurs et observabilité

- `error.tsx`, `not-found.tsx`, `loading.tsx` pour chaque segment important ; limites d'erreur autour des zones indépendantes.
- Erreurs typées côté domaine (`ValidationError`, `NotFound`, `Forbidden`) traduites en messages français.
- Mesure des Web Vitals en production ; suivi d'erreurs (ex. Sentry) à ajouter dès la mise en ligne, sans données personnelles.

## 14. Définition de « terminé » (checklist par PR)

- [ ] Types stricts, aucun `any`, lint et format propres
- [ ] Tests ajoutés ou mis à jour (domaine obligatoire si calcul touché)
- [ ] Utilisable et lisible à 360 px, cibles tactiles ≥ 44 px
- [ ] Clavier, focus, labels, contraste vérifiés ; axe sans violation
- [ ] États vide, chargement, erreur traités
- [ ] Aucun dégradé, ombre ni emoji ; icônes limitées au nécessaire
- [ ] Entrées validées côté serveur ; aucun secret exposé
- [ ] Budget JS et seuils Lighthouse respectés
- [ ] Fonctionne avec le mock et respecte le contrat du repository
- [ ] Dette éventuelle consignée dans `docs/debt.md`
