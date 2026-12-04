# Backend Supabase

## État actuel

- Le CLI a déjà lié ce dépôt au projet distant; la configuration est dans
  `supabase/config.jsonc`. Ne relance pas `supabase init`.
- Les fichiers `supabase/.temp/` sont des métadonnées locales du CLI et restent
  ignorés par Git et Prettier.
- Trois migrations locales couvrent le schéma/RLS, les workflows financiers
  transactionnels et les invariants des catégories et de la devise de base.
- Les clients SSR, la connexion/inscription email et tous les repositories du
  contrat sont implémentés.
- Le propriétaire confirme que les trois migrations ont été poussées et que la
  base distante est prête.
- Le mode mock reste la valeur par défaut. Le frontend n'a donc pas encore été
  validé de bout en bout contre le projet distant.

## Authentification email

- Dans Supabase Auth, configure l'URL du site et la liste des redirections
  autorisées avec l'origine de l'application et son chemin `/auth/callback`.
- Le flux prend en charge connexion, création de compte, confirmation email
  lorsqu'elle est activée, et déconnexion.
- Les accès aux écrans sont préfiltrés dans `src/proxy.ts`; les politiques RLS
  restent la protection des données. Ne désactive pas RLS pour corriger une
  erreur d'accès.
- Seules `NEXT_PUBLIC_SUPABASE_URL` et `NEXT_PUBLIC_SUPABASE_ANON_KEY` sont
  consommées par le frontend. Aucune clé `service_role` n'est requise.
- Dans Codespaces, Next.js autorise le host transféré du Codespace courant pour
  les Server Actions et les ressources de développement, ainsi que l'origine
  `localhost:<port>` du port courant si Codespaces la transmet. Après un
  changement de `next.config.ts`, redémarre `npm run dev` et recharge la page.

## Vérification locale

`npm run check` valide typecheck, lint, format et tests unitaires. Les migrations
ont aussi été appliquées à une instance PostgreSQL temporaire avec Auth/RLS
simulés. Les tests ont vérifié les permissions directes sur les catégories et
les suppressions, les RPC de catégories, le rejet des références archivées et
la modification de projets/modèles historiques après archivage. Cette validation
n'a pas modifié le projet distant.

## Étape suivante : valider le frontend sur Supabase

1. Vérifier l'URL du site et les URL de redirection autorisées dans Supabase
   Auth, notamment le chemin `/auth/callback` pour l'environnement de test.
2. Dans l'environnement local ou de staging, configurer
   `NEXT_PUBLIC_SUPABASE_URL` et `NEXT_PUBLIC_SUPABASE_ANON_KEY`, puis
   `NEXT_PUBLIC_DATA_SOURCE=supabase`. Ne pas exposer la clé `service_role`.
3. Créer un compte de test dédié, confirmer l'adresse si nécessaire, puis
   vérifier connexion, rechargement de session et déconnexion.
4. Tester les opérations principales et leur persistance après rechargement :
   catégories, clients, modèles, projets/changements de statut, suivi
   quotidien, mouvements financiers et échéances récurrentes.
5. Avec deux comptes de test distincts, vérifier qu'aucune donnée d'un compte
   n'est visible ni modifiable depuis l'autre.

Avant le test, `supabase migration list` peut confirmer l'état local/distant.
Ne relance pas `supabase db push` si les migrations sont déjà appliquées.

Le basculement de la source ne copie pas les données du mock vers Supabase. Si
des données mock doivent être conservées, prévoir et valider leur migration
séparément avant de basculer l'environnement utilisé au quotidien.

Le CLI peut demander le mot de passe de la base lors du lien ou du push. Le
project ref, le jeton d'accès CLI et le mot de passe de base restent locaux :
ne pas les envoyer dans le chat ni les committer.

Les paramètres frontend `NEXT_PUBLIC_SUPABASE_URL` et
`NEXT_PUBLIC_SUPABASE_ANON_KEY` sont publics. Ne jamais utiliser la clé
`service_role` dans le navigateur ou dans une variable `NEXT_PUBLIC_*`.
