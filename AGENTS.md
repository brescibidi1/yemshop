# YEM/SHOP — Produit commercial

- Concevoir chaque interface comme une interface finale de production, y compris lorsque le catalogue ou la configuration commerciale sont incomplets.
- Distinguer l’interface, les données réalistes de développement, la configuration commerciale et les prérequis de mise en production.
- Centraliser les données de développement pour permettre leur remplacement. Les autoriser dans les déploiements de pré-lancement non indexables pour les essais sur appareil. Bloquer leur envoi dans un parcours de commande réel.
- Documenter les informations manquantes dans la configuration ou la checklist de mise en production. Garder les pages clientes libres de mentions de démonstration, de diagnostics techniques et de textes de remplissage. Conserver les états fonctionnels et les informations commerciales vérifiées.

# Règles UI / DA obligatoires

- Avant d’écrire ou de modifier tout composant Vue dans `app/components/` ou `app/pages/`, lire impérativement `DESIGN.md` à la racine du projet.
- Appliquer la direction Urban Retail et les tokens sémantiques de `app/assets/css/street-objects.css` aux nouvelles interfaces. Placer les composants sous `.street-objects` pour isoler ces styles.
- Réutiliser les composants de `app/components/street/` quand ils répondent au besoin. Privilégier des grilles alignées pour le commerce et réserver les compositions asymétriques aux campagnes.
- Respecter les tokens historiques de `app/assets/css/main.css` pour les pages publiques qui n’ont pas encore été migrées.
- Maintenir les interactions accessibles au clavier et respecter `prefers-reduced-motion`. Le contenu essentiel doit être visible au repos si une animation ne se lance pas.

## Contraintes Techniques GSAP (Nuxt 4 SSR)

- Toujours importer et enregistrer les plugins GSAP (`ScrollTrigger`, etc.) côté client uniquement (via un plugin Nuxt `app/plugins/gsap.client.ts` ou dans `onMounted`).
- Toujours encapsuler les animations dans `gsap.context(() => { ... }, rootElementRef)` à l'intérieur de `onMounted()` et appeler `ctx.revert()` dans `onUnmounted()`.
- Privilégier `gsap.quickTo()` pour les animations liées au mouvement de la souris (curseur personnalisé, boutons magnétiques) afin de garantir 60 fps.
