J'ai trouvé le problème principal. Il est dans ton next.config.ts.

Tu as :

experimental: {
  serverActions: {
    allowedOrigins: codespaceHost ? [codespaceHost] : [],
  },
},


et :

const codespaceHost = process.env.CODESPACE_NAME
  ? `${process.env.CODESPACE_NAME}-${process.env.PORT ?? "3000"}.${process.env.GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN ?? "app.github.dev"}`
  : undefined;


Le souci est que l'origine envoyée par le navigateur n'est pas forcément exactement la même chaîne que celle calculée ici.

Ton erreur :

x-forwarded-host:
redesigned-fishstick-g46ggj4rj7vrhpv54-3000.app.github.dev

origin:
localhost:3000


montre que Next refuse la Server Action avant même d'arriver dans authenticate().

Vérification immédiate

Ajoute temporairement un log dans next.config.ts :

console.log("codespaceHost =", codespaceHost);


Puis redémarre :

npm run dev


Tu verras la valeur réellement calculée.

Solution rapide pour confirmer le diagnostic

Remplace temporairement :

experimental: {
  serverActions: {
    allowedOrigins: codespaceHost ? [codespaceHost] : [],
  },
},


par :

experimental: {
  serverActions: {
    allowedOrigins: [
      "*.app.github.dev",
      "localhost:3000",
      "127.0.0.1:3000",
    ],
  },
},


ou même, pour un test temporaire :

experimental: {
  serverActions: {},
},


Redémarre ensuite complètement Next :

Ctrl+C
npm run dev

Deuxième problème

Tu as aussi :

connect-src 'self'


dans ta CSP :

Content-Security-Policy


Or ton frontend doit communiquer avec Supabase :

https://[project-ref].supabase.co


Avec :

connect-src 'self'


les requêtes vers Supabase risquent d'être bloquées.

Je modifierais en :

connect-src 'self' https://*.supabase.co


ou :

connect-src 'self' https://xjtkzmvkadauojvgiluz.supabase.co

Troisième problème (moins critique)

Ta page :

const params = await searchParams;


déclenche l'avertissement Next sur l'Instant Navigation.

Ajoute temporairement en haut du fichier :

export const instant = false;


pour faire disparaître cette erreur pendant le débogage.

Ce que je pense à 90 %

Ton échec d'inscription n'est pas lié à :

Supabase
RLS
tes migrations

Le blocage se produit avant l'appel à :

supabase.auth.signUp(...)


La preuve est :

Invalid Server Actions request


Cette erreur est typiquement générée par Next.js lorsqu'il rejette une Server Action à cause d'un problème d'origine (origin) ou de configuration allowedOrigins.

Je commencerais par corriger allowedOrigins, redémarrer Next, puis retenter la création du compte. C'est l'endroit le plus suspect dans le code que tu as montré.