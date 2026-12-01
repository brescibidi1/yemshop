# YEM/SHOP — Street Objects

Street Objects est la direction de référence pour les prochains lots. YEM/SHOP est le nom provisoire d’une boutique béninoise. Les baskets sont son produit phare, aux côtés des escarpins, T-shirts, casquettes, sacoches et portefeuilles. Le catalogue public actuel contient cinq familles. Le portefeuille fait partie du périmètre commercial futur.

## Composition

### Modern Commerce — accueil et chrome partagé

La maquette approuvée fixe la hiérarchie de l’accueil. La navigation affiche les catégories directement sous une barre de recherche centrale. L’accueil enchaîne deux campagnes, les catégories compactes, la sélection commerciale, la campagne lifestyle et les trois étapes illustrées de commande.

Le fond est blanc (#FFFFFF), avec surfaces #F5F5F5 et #F9F9F9, texte #181818, texte secondaire #6B6B6B et bordures #EAEAEA. Le crème et le sable sont réservés aux campagnes. L’orange #E85D26 marque la navigation et les mises en avant. Les actions principales sont noires. Bricolage Grotesque et Onest conservent leurs rôles. Les styles de cet accueil et de son chrome sont isolés des autres pages.

- Le produit donne le point de départ de la composition. Privilégier un cadrage lisible, une photo fidèle, un nom, un prix et une action explicite.
- Les campagnes peuvent associer un cadrage asymétrique, des volumes et des plans décalés. Garder les filtres, les listes et les formulaires alignés.
- Employer le crème pour le fond, le blanc pour les surfaces de travail et le sable pour des aplats secondaires. Réserver l’orange signature à des interventions ponctuelles. Les actions principales utilisent le noir chaud.
- Éviter la monochromie excessive, le brutalisme, les titres systématiquement immenses ou en capitales, les piles de cartes arrondies, les ombres décoratives, les gradients répétés, le glassmorphism, les capsules en série et les interfaces de type SaaS.

## Niveaux d’expression

| Niveau | Application | Principes |
|---|---|---|
| Functional | Formulaires, filtres, listes et commande | Zones tactiles généreuses, alignements nets et états lisibles au clavier et au toucher. |
| Expressive | Catégories, sélections commerciales, états vides principaux | Photographie ou objet détouré, surfaces colorées et volumes simples. La profondeur vient de la composition et des superpositions. |
| Immersive | Héros, campagnes et mises en scène sculpturales | Visuels statiques expressifs, mise en scène et mouvement ciblé. Le produit et l’action restent lisibles. |

Les niveaux sont choisis selon la fonction du bloc. Les contrôles transactionnels restent Functional, y compris au sein d’une campagne Immersive.

## Couleurs et contrastes

| Primitif | Valeur | Usage principal |
|---|---|---|
| cream | #F4F0E8 | Fond de page |
| black | #231F20 | Texte et action principale |
| orange | #E85D26 | Accent ponctuel avec texte noir |
| burnt | #B83B12 | Lien accentué et focus |
| sand | #D8CBB8 | Surface secondaire |
| white | #FFFFFF | Surface et texte sur action sombre |
| stone | #756D65 | Contour interactif |
| soft-border | #E2DCD2 | Séparateurs décoratifs |

Les surfaces, textes, contours, actions, états désactivés et focus sont exprimés par des tokens sémantiques dans `app/assets/css/street-objects.css`. Utiliser ces rôles dans les composants. Pour le texte secondaire sur crème, le token utilise #716960 afin de maintenir le contraste. Les bordures douces marquent une séparation. Les champs et sélecteurs utilisent le contour pierre pour rester identifiables.

Le noir chaud atteint 14,34:1 sur crème et 16,30:1 sur blanc. L’orange signature reçoit du noir chaud (4,68:1). L’orange brûlé atteint 5,03:1 sur crème et 5,72:1 sur blanc. Les paires de feedback ont des couleurs de texte et des fonds distincts. Succès 7,34:1, erreur 6,74:1, avertissement 7,32:1 et information 7,51:1. Chaque état associe une icône et un libellé.

## Typographie

- **Bricolage Grotesque variable (200–800)** pour les titres, campagnes et expressions de l’identité. Utiliser le display pour les moments qui le justifient.
- **Onest variable (100–900)** pour le texte, les formulaires, les libellés et les prix. Les prix sont formatés en FCFA en fr-BJ. Les chiffres tabulaires permettent leur alignement.
- L’échelle expose Display, H1 à H4, corps large, corps, corps petit, légende et libellé. Les titres et le corps large sont fluides via `clamp()`. La hiérarchie HTML est indépendante de la taille visuelle.
- Les deux fichiers WOFF2 latins et leurs licences OFL sont hébergés dans `public/fonts/` et déclarés dans Nuxt Fonts.

## Espace, formes et responsive

L’échelle part de 4 px et propose 4, 8, 12, 16, 24, 32, 48, 64 et 96 px. Le conteneur de page est plafonné à 90 rem, celui de lecture à 48 rem. Les marges latérales vont de 1 à 4 rem et le rythme des sections de 3 à 6 rem. La grille commerciale aligne les cartes avec des colonnes adaptatives et des espacements communs.

Les rayons sont de 4 px pour les marques ponctuelles, 8 px pour les contrôles et 12 px pour certains visuels ou panneaux. Les bordures mesurent 1 px et le contour de focus 2 px. Les cibles d’action principales font au moins 44 px de haut. Les ombres sont réservées aux superpositions. Les niveaux de base sont le contenu, le contenu surélevé, les éléments collants et les popovers. Les modales et tiroirs utilisent la couche native supérieure du navigateur.

Sur petit écran, réduire les colonnes avant de réduire les cibles et conserver l’ordre de lecture. Les panneaux latéraux peuvent occuper toute la largeur. Vérifier le contenu long, les états, le clavier et les contrastes sur les surfaces réellement utilisées.

## Composants

Les composants fondamentaux sont dans `app/components/street/` et s’utilisent sous un ancêtre `.street-objects`.

| Famille | Composants et conventions |
|---|---|
| Actions | `StreetButton`, `StreetIconButton`, `StreetTextLink`. Boutons Primary, Secondary, Outline, Ghost, Accent et Destructive, hauteurs 44, 48 et 56 px. Prévoir désactivation et chargement. Tout bouton icône a un nom accessible. |
| Formulaires | `StreetTextInput`, `StreetSearchInput`, `StreetSelect`, `StreetCheckbox`, `StreetRadio`, `StreetQuantityStepper`. Les champs et boutons courants partagent une hauteur de 48 px. Les affixes visibles sont reliés au champ. Associer libellés et messages d’aide ou d’erreur. |
| Commerce | `StreetProductCard`, `StreetCategoryCard`, `StreetPriceDisplay`, `StreetProductBadge`, `StreetSizeSelector`, `StreetAvailabilityIndicator`. L’application fournit la disponibilité et les options. Le badge apporte une information ponctuelle. |
| Retours | `StreetEmptyState`, `StreetSkeleton`, `StreetInlineFeedback`. Expliquer l’état vide et proposer une action si elle existe. Un skeleton est décoratif. L’écran qui charge annonce son état. |
| Superpositions | `StreetDialog`, `StreetDrawer`. Le tiroir réutilise le dialogue natif. Privilégier les tâches brèves avec un titre et une fermeture explicite. Tester Échap, le confinement du focus et le retour au contrôle d’ouverture. |

Utiliser Nuxt Icon et Phosphor. Les tailles de référence sont 16 px pour les accents, 20 px pour les contrôles et 24 px pour les actions principales. Regular est le style courant. Bold souligne les commandes principales et les coches. Fill identifie certains états, Duotone accompagne les informations. Les logos sociaux viennent de Font Awesome 6 Brands par Dave Gandy, sous licence CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Les icônes décoratives sont masquées aux technologies d’assistance.

### États et variantes

- **Actions.** Utiliser Primary pour la confirmation principale, Secondary et Outline pour les actions secondaires, Ghost pour les interactions discrètes et Destructive pour une opération de retrait. Accent reçoit du texte noir chaud sur orange signature. Réserver cette combinaison aux actions qui méritent une mise en avant.
- **Select.** Un composant partagé rend une liste d’options dans un panneau ancré à la couche supérieure du navigateur. La variante filtrable ajoute un champ de recherche. Les options portent un libellé et peuvent recevoir une icône, une description ou un état désactivé. L’option active reçoit un repère, la sélection une coche. Flèches, Entrée et Échap permettent de parcourir, de confirmer et de fermer. Le panneau s’ouvre vers le haut si l’espace disponible le justifie.
- **Taille et quantité.** La taille sélectionnée reste cochée et la taille indisponible combine un état désactivé et un libellé barré. Une erreur de sélection est associée au groupe. Les deux actions du sélecteur de quantité se désactivent à leurs bornes respectives.
- **Carte produit.** Standard pour le catalogue, Compact pour les listes denses, Featured pour une sélection et Editorial pour une mise en scène. Les variantes partagent photo, nom, prix et action. L’image est affichée sans filtre. Badge et disponibilité restent facultatifs.
- **Carte catégorie.** Standard présente une vignette à côté des informations. Expressive associe un objet détouré à une surface et à un volume graphique. Le cadrage, la position et l’échelle sont paramétrables. Un mouvement léger au survol et au focus peut être activé.
- **État vide.** Compact pour une recherche ou un filtre. Illustrated pour les expériences commerciales principales. L’espace visuel peut accueillir une image transparente ou un visuel fourni par le consommateur. Utiliser des placeholders explicitement identifiés dans la vitrine tant que les assets ne sont pas livrés.

## Mouvement

Les valeurs sont centralisées dans `app/data/street-motion.ts`. Repères de durée en secondes, micro-interaction 0,16, transition standard 0,26, apparition 0,42, ouverture d’overlay 0,36 et fermeture 0,22. Utiliser `power2.out` pour une transition courte, `power3.out` pour une arrivée et `power2.in` pour une sortie autonome. Une fermeture d’overlay inverse la progression de l’ouverture sur une durée plus courte.

- Animer un changement d’état utile. Garder les interactions ordinaires sobres et éviter le mouvement sur chaque carte.
- L’apparition peut déplacer un élément de 16 px. Le contenu essentiel reste visible au repos sans JavaScript. Le parallaxe est réservé aux campagnes, sur une image dans un masque avec marge de recadrage. La vitrine le démontre sur un déplacement de ±14 px.
- Utiliser GSAP et ScrollTrigger côté client. Initialiser les contextes au montage et les rétablir au démontage. Respecter `prefers-reduced-motion` et rendre les overlays utilisables sans animation.

## Images et prévisualisation

Les futurs visuels sont des assets statiques fournis séparément. Les baskets flottantes, podiums, arches, packagings et sacs shopping sont destinés aux campagnes. Le catalogue utilise des photographies fidèles aux modèles proposés. La vitrine réutilise les photos existantes comme exemples. Le lot n’introduit aucun moteur 3D.

`npm run dev -- --port 3445` ouvre la vitrine sur `http://127.0.0.1:3445/__street-objects`. Le même espace permet la revue en largeur desktop et mobile. La route est enregistrée seulement en développement. Les styles Street Objects s’appliquent sous `.street-objects`. Les règles des pages publiques actuelles restent dans `main.css` jusqu’à leur migration.
