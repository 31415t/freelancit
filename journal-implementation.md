# Journal d'implémentation

## 2026-12-01 — Étape 8 terminée

- Ajout du tableau de bord mensuel : projets en cours, échéances en retard/proches, encaissé, gagné, dépenses, marge, soldes à recevoir et dus au client, échéances récurrentes en attente.
- Déplacement du suivi quotidien vers `/aujourdhui` afin de conserver les deux vues.
- Ajout de l'édition des mouvements financiers et du recalcul de leur montant en devise de base.
- Sécurisation de l'annulation : validation des montants et du taux, remboursement éventuel et mise à jour atomique du dépôt mock.
- Contrôles : `npm run check` (60 tests), `npm run test:e2e` (10 tests) et `npm run build`.

## 2026-12-01 — Étape 9 terminée

- Remplacement du placeholder Stats par des rapports par projet, catégorie, client et mois.
- Calcul des marges, jours travaillés et marge par jour; consolidation des revenus et dépenses dans la devise de base.
- Exclusion des revenus des projets personnels et inclusion de leurs coûts; les charges générales sont incluses dans les totaux globaux et mensuels.
- Ajout du taux de change figé sur les acomptes conservés à l'annulation pour consolider correctement les statistiques multidevises.
- Contrôles : `npm run check` (63 tests), `npm run test:e2e` (12 tests) et `npm run build`.

## 2026-12-01 — Étape 10 terminée

- Ajout de trois téléchargements CSV distincts : projets, paiements et dépenses, accessibles depuis Finances.
- Inclusion des relations client/projet/catégorie et des montants/taux en devise de base; les dépenses générales sont exportées aussi.
- Sérialisation CSV avec échappement des champs et protection contre les formules de tableur.
- Contrôles : `npm run check` (68 tests), `npm run test:e2e` (14 tests) et `npm run build`.

## 2026-12-01 — Ajustement métier « Aujourd'hui »

- Les boutons « Avancement » et « Marquer comme terminé » sont provisoires; terminer ajoute aussi le projet au travail déclaré.
- « Valider la journée » enregistre ensemble les journaux sélectionnés et les fins de projet, puis affiche un mini-rapport limité aux comptes non nuls.
- La pause et l'annulation restent hors de cet écran pour préserver leurs workflows dédiés.

## 2026-12-01 — Ajustement des filtres de projets

- Les statuts sont des filtres multi-sélection; leurs effectifs tiennent compte de la recherche, du client et de la catégorie, mais pas des autres statuts sélectionnés.
- Les sélections sont conservées dans l'URL et restent synchronisées avec l'historique de navigation.
- Ajout du compteur de résultats paginé par cinq projets et du bouton de réinitialisation des filtres.

## 2026-12-04 — Complément frontend pré-backend

- Paramètres : édition du nom et du fuseau du profil mock; la devise de base est verrouillée dès qu'il existe des mouvements afin de préserver la signification des conversions historiques.
- Catalogues : édition, archivage réversible et restauration des clients, catégories et modèles; le client personnel reste protégé et une catégorie par défaut est maintenue.
- Finances : sections Paiements/Dépenses/Récurrences liées à l'URL; création, édition et suppression des dépenses, taux préremplis par devise, règles récurrentes modifiables et désactivables.
- Échéances : génération mock des occurrences arrivées, confirmation avec montant/taux modifiables ou ignorance sans mouvement; badge du nombre en attente dans la navigation.
- Projets : date de livraison modifiable, avertissement de solde, confirmation avant réouverture et activité fusionnant journées travaillées et changements de statut.
- Authentification email et création sécurisée de compte restent volontairement reportées au branchement backend; l'écran Paramètres indique explicitement les limites du compte de démonstration.
- Validation finale : `npm run check` (83 tests), `npm run test:e2e` (24 tests desktop et mobile) et `NEXT_DIST_DIR=.next-build npm run build` réussis.
- La suite navigateur affiche encore un avertissement Next.js pour les données dynamiques de `/stats` lues hors d'une frontière `Suspense`; il n'empêche ni les tests ni le build et reste consigné dans la dette technique.

## 2026-12-04 — Démarrage du backend Supabase

- Ajout de la migration initiale : tables du MVP, contraintes relationnelles inter-utilisateur, montants de base générés, provisioning du profil/catégories/client personnel à l'inscription, historique de statuts et politiques RLS.
- La migration a été appliquée et testée sur une base PostgreSQL temporaire : provisioning, isolation de deux utilisateurs, date d'historique et rejet d'un paiement sur projet personnel vérifiés.
- Aucun changement n'a été poussé au projet Supabase distant; `.env` reste ignoré par Git et ses valeurs n'ont pas été affichées.

## 2026-12-04 — Connexion du frontend à Supabase préparée

- Ajout des migrations de workflows financiers et des invariants des catégories/de la devise de base, avec fonctions SQL transactionnelles et vues de synthèse.
- Remplacement du stub par les repositories Supabase complets, mappings vérifiés, pagination par lots et appels aux RPC métier.
- Ajout des clients SSR, de la connexion/inscription email, du callback de confirmation, de la déconnexion et du préfiltrage des routes; RLS reste l'autorité d'accès aux données.
- Un test PostgreSQL temporaire a détecté puis vérifié le correctif empêchant les modifications directes des champs de workflow des catégories, même si le paramètre interne est activé.
- `npm run check` réussi : typecheck, lint, vérification Prettier et 88 tests.
- Le mode mock reste actif par défaut. Les migrations locales et l'intégration frontend ne sont pas encore poussées/testées contre le projet distant; le propriétaire du projet peut faire la revue et le push via la CLI.
