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
- **Quand** : étape 8, avant l'ouverture définitive du workflow d'annulation.

## 2026-12-01 - Étape 7 initialisée

- **Quoi** : la validation de journée ne conserve pas encore une note journalière.
- **Pourquoi** : le MVP demande seulement une case cochée et une date rattrapable.
- **Quand** : améliorer avec l'édition de notes si elle devient un besoin récurrent.

## 2026-12-01 - Étape 8 initialisée

- **Quoi** : l'interface ne permet pas encore la modification d'un mouvement existant.
- **Pourquoi** : la suppression est disponible immédiatement; l'édition complète est différée pour éviter un flux à deux étapes complexe.
- **Quand** : avec le retour final des formulaires financiers en mode édition.
