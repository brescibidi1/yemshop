# YEM/SHOP — Urban Retail

La boutique YEM/SHOP s’appuie sur les planches Urban Retail approuvées. Le système distingue une surface claire par défaut et des surfaces sombres locales, dont le panier. Les composants sont appliqués aux pages existantes de la boutique.

## Identité

| Rôle | Valeur |
|---|---|
| Orange signature | #FF5A00 |
| Noir profond | #0C0C0D |
| Blanc chaud | #F7F4EE |
| Charbon | #2A2A2E |

Les rôles de surface, texte, bordure, focus, messages et états désactivés sont centralisés dans app/assets/css/street-objects.css. Les surfaces sombres reprennent ces rôles sous l’attribut data-retail-surface. Les actions orange emploient un texte noir. Les liens orange sur fond clair utilisent un orange plus foncé pour la lisibilité.

- Clash Display pour les titres et les compositions de marque. Version variable 200–700, WOFF2 officiel fourni par Fontshare et hébergé via Nuxt Fonts. Licence [ITF Free Font License](https://www.fontshare.com/licenses/itf-ffl).
- Graisses des titres Clash Display de 600 à 700, interlettrage naturel. Les titres de section, page et panneau utilisent 600. Les noms des cartes sont en Manrope 650 et les prix en Manrope 750.
- Manrope pour les textes, prix, formulaires et contrôles. Version latine variable 200–800, WOFF2 Google Fonts. Licence SIL OFL 1.1 fournie dans public/fonts/manrope-OFL.txt.
- Le logo fourni conserve son ratio 3:1, son lettrage clair et son trait orange. Le fichier fourni à lettrage clair s’utilise sur fond sombre. Pour les surfaces claires, fournir le même dessin avec lettrage noir profond et trait orange intact, sur fond transparent au ratio 3:1. Renseigner son chemin dans NUXT_PUBLIC_LIGHT_LOGO_URL. Le nom de la boutique est affiché en Manrope quand cette variante manque ou échoue au chargement. Les icônes fonctionnelles utilisent Phosphor via Nuxt Icon. Les logos sociaux sont issus de Font Awesome 6 Brands par Dave Gandy, sous CC BY 4.0.

## Contrôles

- Le primaire orange marque l’action principale. Les variantes neutre, sombre, ghost et textuelle couvrent les actions adjacentes. Les boutons iconographiques ont des cibles de 44 px ou plus et un anneau au clavier.
- La quantité utilise deux boutons circulaires indépendants et une valeur centrale tabulaire. Les bornes désactivent le contrôle concerné. La valeur s’anime brièvement au changement.
- Les pointures et tailles sont compactes. L’orange identifie l’option sélectionnée. Les couleurs associent une pastille à un libellé. Une option indisponible conserve son libellé et son état désactivé.
- Les champs, selects et contrôles binaires partagent les rôles de surface, contraste et focus. Le select reste un composant Vue accessible avec navigation au clavier. Les contrôles binaires gardent leurs éléments natifs.
- Les badges et états de disponibilité s’appuient sur les données fournies. Les états vides expliquent la situation et peuvent proposer une action adaptée.

## Mise en œuvre

Conserver les layouts, les routes, les campagnes, les données et les interactions commerciales de la boutique. Appliquer les fondations sur les parcours existants avant de modifier leurs compositions. Les composants de base restent dans app/components/street et s’utilisent sous .street-objects.

Les animations GSAP sont initialisées côté client, encapsulées dans un contexte et annulées au démontage. Les états et actions restent accessibles avec prefers-reduced-motion. Le focus ne dépend pas des animations. Vérifier les contrôles dans leur contexte réel au clavier, au pointeur et au toucher.
