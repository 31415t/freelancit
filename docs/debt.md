# Dette technique

## 2026-12-01 - Étape 1 initialisée

- **Quoi** : CSP statique en attendant la nonce serveur de Supabase.
- **Pourquoi** : Next.js ajoute des scripts internes dont la nonce n'est pas encore configurée.
- **Quand** : étape d'authentification ou mise en production.

- **Quoi** : audit npm signale des vulnérabilités transitives de `@lhci/cli`.
- **Pourquoi** : les dépendances Lighthouse CI actuelles incluent des paquets anciennement maintenus.
- **Quand** : avant la mise en production, après vérification d'une version corrigée.

## 2026-12-01 - Étape 3 initialisée

- **Quoi** : persistance mock limitée à un fichier JSON sans verrouillage ni concurrence.
- **Pourquoi** : elle suffit au développement local mono-utilisateur du MVP.
- **Quand** : bascule vers Supabase à partir de l'étape suivante de cette couche données.

## 2026-12-01 - Étape 4 initialisée

- **Quoi** : la feuille mobile utilise un conteneur partagé plutôt qu'un sheet desktop dédié.
- **Pourquoi** : l'étape privilégie d'abord une navigation accessible et cohérente dans les deux points de rupture.
- **Quand** : améliorer le positionnement desktop lors de l'implémentation des feuilles de formulaires.

## 2026-12-01 - Étape 6 initialisée

- **Quoi** : l'annulation directe depuis la page projet ne demande pas encore l'acompte conservé ou le remboursement.
- **Pourquoi** : les mouvements financiers spécifiques sont prévus à l'étape 8.
- **État** : résolu à l'étape 8 ; l'annulation demande les montants conservé/remboursé et valide leur cohérence avec l'encaissement.

## 2026-12-01 - Étape 7 initialisée

- **Quoi** : la validation de journée ne conserve pas encore une note journalière.
- **Pourquoi** : le MVP demande seulement une case cochée et une date rattrapable.
- **Quand** : améliorer avec l'édition de notes si elle devient un besoin récurrent.

## 2026-12-01 - Étape 8 complétée

- **Tableau de bord** : indicateurs mensuels, échéances proches/en retard, soldes à recevoir et dus au client par devise, échéances récurrentes en attente.
- **Mouvements financiers** : édition disponible depuis la liste, avec recalcul des montants en devise de base.
- **Annulation** : acompte conservé et remboursement validés ensemble; l'opération du dépôt mock est atomique et le taux de change du remboursement est saisi.

## 2026-12-01 - Étape 9 complétée

- **État** : le taux du montant conservé est désormais saisi à l'annulation et figé dans `retained_fx_rate`; les statistiques n'ont plus à l'estimer.
