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

## 2026-12-04 - Frontend avant branchement backend

- **État** : le propriétaire confirme que les migrations ont été poussées et que la base distante est prête; le frontend utilise encore le mode mock par défaut.
- **Prochaine étape** : valider le flux Auth, les opérations métier et l'isolation RLS avec des comptes de test avant le basculement de l'environnement utilisé au quotidien.
- **Attention** : changer `NEXT_PUBLIC_DATA_SOURCE` ne migre pas les données du mock vers Supabase.

- **Quoi** : les scénarios RLS et métier PostgreSQL ont été validés sur une instance temporaire, mais ne sont pas encore automatisés dans la suite du dépôt.
- **Pourquoi** : il faut empêcher qu'une future modification de migration casse l'isolation utilisateur ou les workflows atomiques.
- **Quand** : ajouter des tests SQL reproductibles avant la mise en production.

- **État résolu** : les clients SSR, la connexion/inscription email et la déconnexion sont intégrés; le mode mock reste le défaut tant que le push distant n'est pas validé.

- **État résolu** : avant tout push, les migrations restreignent les écritures de catégories aux RPC, empêchent les nouveaux projets/modèles de référencer des catégories archivées et les nouveaux projets de référencer des clients archivés. Les suppressions physiques de clients, projets, modèles et règles récurrentes sont révoquées; les clients sont archivés.
- **Vérification** : ces règles et la modification de projets/modèles historiques après archivage ont été testées sur PostgreSQL temporaire avec Auth/RLS simulés. Le rapport d'audit n'a pas été modifié.

- **Contrainte métier** : la devise de base ne peut plus être modifiée après un paiement ou une dépense.
- **Pourquoi** : `amount_base` et les taux déjà figés se réfèrent à la devise de base au moment de la saisie; une conversion historique sûre exige une opération de rebasage explicite.
- **État** : garde implémenté dans Supabase et le mock.

- **Quoi** : le générateur d'échéances (mock et SQL) borne à 500 les occurrences générées par règle et par passage.
- **Pourquoi** : éviter une boucle et une transaction non bornées sur une règle ancienne; l'erreur est visible et la règle n'est pas avancée.
- **Quand** : conserver cette limite ou prévoir une reprise paginée si des règles dépassant ce seuil doivent être prises en charge.

- **Quoi** : Next.js signale que les données dynamiques de `/stats` sont lues hors d'une frontière `Suspense`.
- **Pourquoi** : l'écran reste fonctionnel, mais cette lecture bloque le rendu/navigation instantanés que permet le prerendering partiel.
- **Quand** : ajouter un fallback `Suspense` adapté à la page Statistiques.
