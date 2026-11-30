# Règles UI / DA obligatoires

- Avant d’écrire ou de modifier tout composant Vue dans `app/components/` ou `app/pages/`, lire impérativement `DESIGN.md` à la racine du projet.
- Respecter à la lettre les tokens `@theme` de Tailwind v4 définis dans `app/assets/css/main.css`.
- Ne jamais générer de composant générique de type SaaS ou de template Shopify standard.
- Pour chaque nouvelle page, proposer une composition asymétrique fidèle à l’esprit lookbook brutaliste défini dans `DESIGN.md`.

## Contraintes Techniques GSAP (Nuxt 4 SSR)

- Toujours importer et enregistrer les plugins GSAP (`ScrollTrigger`, etc.) côté client uniquement (via un plugin Nuxt `app/plugins/gsap.client.ts` ou dans `onMounted`).
- Toujours encapsuler les animations dans `gsap.context(() => { ... }, rootElementRef)` à l'intérieur de `onMounted()` et appeler `ctx.revert()` dans `onUnmounted()`.
- Privilégier `gsap.quickTo()` pour les animations liées au mouvement de la souris (curseur personnalisé, boutons magnétiques) afin de garantir 60 fps.
