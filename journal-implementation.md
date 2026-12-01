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
