# DESIGN.md — Direction Artistique Streetwear Radicale (Nuxt 4 + Tailwind v4)

## 1. Identité & Posture Visuelle

- **Concept :** Galerie brutaliste & lookbook éditorial underground. Pas un catalogue marchand classique.
- **Contraste des pièces :** Mettre en scène le choc entre le streetwear brut (baskets, casquettes, sacoches) et la sophistication tranchante (escarpins).
- **Interdictions strictes (Anti-clichés) :**
  - ZÉRO grille e-commerce uniforme à 4 colonnes avec cartes blanches et ombres portées (`shadow-md`).
  - ZÉRO bandeau "Hero" centré avec un bouton générique "Découvrir la collection".
  - ZÉRO couleur générique Tailwind (`bg-blue-500`, `text-gray-600`, etc.).

## 2. Système de Couleurs (Tokens CSS Tailwind v4 `@theme`)

- **Fond principal :** `#0A0A0B` (Noir profond mat) ou `#EAE8E3` (Béton brut / papier recyclé chaud) selon la section — alternance radicale pour casser le rythme.
- **Texte principal :** `#F4F3EF` sur fond sombre / `#0A0A0B` sur fond clair.
- **Accent unique (Signature) :** `#D9FF00` (Volt acide) ou `#FF2A00` (Orange industriel) — utilisé uniquement pour les prix, les badges de stock limité et l'action d'achat.
- **Bordures :** Traits nets `1px solid` (`rgba(255,255,255,0.18)` sur noir, `rgba(10,10,11,0.25)` sur béton) avec angles stricts (`rounded-none`).

## 3. Typographie & Échelle

- **Titres & Display :** Police condensée ultra-audacieuse (ex. *Syne*, *Anton*, *Archivo Black* ou *Space Grotesk* via `@nuxt/fonts`). Titres géants débordants en `clamp(3rem, 9vw, 9rem)`, interlignage serré (`leading-[0.88]`), capitales assumées.
- **Données techniques / Prix / Tailles :** Police monospace (*JetBrains Mono* ou *Space Mono*) pour donner un aspect "fiche technique / étiquette industrielle" (ex. `REF // 042-ESC`, `TAILLE: 42 EU`, `STOCK: 03`).

## 4. Architecture & Mises en Page (Layouts)

- **Asymétrie & Lookbook :** Utiliser des grilles CSS asymétriques (`grid-cols-12`) où les produits occupent des tailles variables (ex. un visuel grand format 7 colonnes face à deux pièces empilées sur 5 colonnes).
- **Superposition :** Faire chevaucher les titres ou les étiquettes de prix sur les visuels produits (`mix-blend-difference` sur certains textes).
- **Navigation :** Header minimaliste collant avec indicateur de panier en temps réel style terminal/ticker, sans menu déroulant lourd.
- **Fiches Produits :** Pas de galerie de miniatures classique. Privilégier un scroll éditorial vertical des photos haute résolution à gauche et un panneau d'achat fixe (`sticky`) façon ticket de caisse / spécification technique à droite.

## 5. Mouvement & Chorégraphie GSAP (Nuxt 4)

- **Bibliothèque unique :** Utiliser exclusivement `gsap` (avec `ScrollTrigger` et `Flip` si pertinent). Aucune animation CSS générique (`animate-bounce`, `animate-pulse`).
- **Signature de mouvement :** Courbes sèches et nerveuses (`power4.out` pour les entrées, `expo.inOut` pour les transitions de tiroirs/modales). Pas de rebond mou.
- **Chorégraphie d'entrée (Hero & Lookbook) :**
  - Révélation des titres géants par masque (`overflow-hidden` + translation `yPercent: 100` -> `0` avec `stagger: 0.06`).
  - Apparition décalée des blocs produits de la grille asymétrique au scroll (`ScrollTrigger` avec léger parallaxe vertical différencié selon les colonnes).
- **Micro-interactions Produits (Baskets, Escarpins, Sacoches...) :**
  - Au survol : changement de visuel sec + apparition animée d'un réticule technique (4 coins `1px`) et défilement d'un bandeau ticker en bas de carte.
  - Bouton d'ajout au panier : léger effet magnétique suivant le curseur (`gsap.quickTo`) et flash chromatique de la couleur d'accent au clic.
- **Tiroir Panier (Slide-over) :** Ouverture latérale orchestrée via `gsap.timeline()` (rideau de fond + glissement du panneau + apparition en cascade des articles).
