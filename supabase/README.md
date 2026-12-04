# Fondation Supabase R07.1

Projet dédié `yem-shop`, référence `khkmenjrpldpcncckzdt`, compte Nico’s. Le catalogue local reste la source de la boutique et garde sa protection contre les demandes WhatsApp réelles.

| Relation | Rôle |
|---|---|
| `categories` | Slug, illustration, en-tête commercial, ordre et visibilité des familles. |
| `products` | Identité stable, catégorie, référence, textes, publication, prix, stock et mise en avant. |
| `product_images` | Chemins de fichiers, texte alternatif, ordre, photo principale et présentation de galerie. |
| `product_options`, `product_option_values` | Définitions des options et choix propres à chaque produit. |
| `product_variants`, `product_variant_values` | Combinaisons commercialisées, références, prix, état, stock et image de variante. La seconde table sert aux jointures et aux clés étrangères, et se remplit automatiquement. |
| `product_specifications`, `product_highlights` | Caractéristiques libellé–valeur et points forts ordonnés. Les descriptions et conseils d’entretien sont des listes de texte simple sur le produit. |
| `store_settings` | Configuration unique, coordonnées, modes de réception et activation des commandes. Les contacts restent à renseigner. |
| `shop_private.admin_users` | Liste d’accès privée reliée aux identités Supabase Auth. Un compte admin devra correspondre à une entrée active vérifiée côté serveur. |

## Règles commerciales

- Une variante sélectionne exactement une valeur par option du produit. PostgreSQL normalise l’ordre des UUID et rejette la même combinaison dans un autre ordre. Un produit sans options peut avoir une variante de base avec une combinaison vide. Les options doivent être définies avant les variantes. Changer l’ensemble des options d’un produit existant exige de recréer ses variantes dans la même transaction, ce qui peut changer leur identifiant.
- Prix entiers en XOF. Si la variante fournit un prix de référence, son éventuelle remise s’applique sur cette base. Sinon, le produit fournit les deux montants. Le prix barré doit être strictement supérieur au prix remisé. Le prix produit indexé sert au tri de base, le futur catalogue devra préciser le tri pour les produits à variantes tarifaires.
- Pour une future lecture commerciale, une variante inactive, un produit indisponible, une variante indisponible ou un stock applicable à zéro bloque la sélection. Un stock produit renseigné constitue un plafond partagé, et un stock variante renseigné ajoute un plafond par combinaison. Avec un stock nul au sens SQL, aucun plafond n’est publié à ce niveau. L’état variante hérite de l’état produit quand il est absent. Un besoin de confirmation à l’un ou l’autre niveau reste à confirmer. Les achats passent par confirmation marchande et le panier ne décrémente aucun stock.
- Un produit publié peut rester indisponible. La future lecture publique devra combiner publication et visibilité de la catégorie. Les catégories utilisées et les produits avec variantes sont protégés contre la suppression directe. Privilégier la désactivation de la catégorie ou l’archivage du produit. La galerie retient au plus une image principale et peut prendre la première image ordonnée par défaut. Retirer une image libère sa référence sur les variantes.
- La boutique actuelle représente la taille et la couleur séparément. Le futur modèle de lecture devra conserver les combinaisons réelles, convertir les prix et badges pour l’interface, et utiliser l’UUID de la variante comme identité du panier. Les types générés décrivent le SQL. Un modèle public sélectionnera uniquement les champs utiles.

## Vérification et accès

Le fichier `seed.sql` cible une base Supabase locale jetable après les migrations. Il couvre les six familles, les options seules ou combinées, un produit sans options, une variante épuisée, une remise et la galerie. Tous ses produits restent en brouillon. Le scénario `tests/catalog_foundation.sql` peut suivre ce seed dans une transaction annulée.

RLS est activée sur les onze nouvelles tables. Les rôles anonymes et authentifiés n’ont aucun accès à ce stade. Les opérations serveur utilisent un rôle privilégié, et la table de jointure des variantes est maintenue uniquement par son déclencheur privé. Aucun compte administrateur n’est créé par la migration. Le schéma privé ne doit pas être exposé dans la Data API. Les politiques publiques, les permissions d’administration et celles de Storage relèvent de R07.2.

L’URL du projet est `https://khkmenjrpldpcncckzdt.supabase.co`. Les variables serveur existantes sont `NUXT_SUPABASE_URL` et `NUXT_SUPABASE_SECRET_KEY`. La clé reste dans la configuration du serveur. La migration antérieure de newsletter est indépendante du lot catalogue et doit être traitée séparément si ce projet reprend également la collecte des inscriptions.

## Looks de l'accueil

Le bandeau « Complète ton look » utilisait l'image `public/images/street-objects/homepage/campaign-complete-look.webp` et renvoyait vers les catégories. Cette image n'identifiait aucun produit par UUID. La migration ne reprend aucune association. Les suggestions du panier et des fiches produit gardent leur logique propre.

Versionner `migrations/20261204153547_native_looks.sql` dans le projet dédié SneakLab via le processus habituel de déploiement. La structure correspondante est déjà présente sur le projet hébergé, avec un historique de migrations qui ne contient pas encore cette version. Le script réutilise `looks` et les associations ordonnées `look_products` lorsqu’elles existent et installe la fonction transactionnelle `admin_write_look` sans recréer les données. Les mutations passent par la session admin et le contrôle d'origine existants. Les tables et la fonction sont réservées au serveur.

Créer une composition dans **Catalogue → Looks**, sélectionner et ordonner ses produits, puis l'afficher en boutique. Le mode `NUXT_PUBLIC_CATALOG_PREVIEW` n'affiche aucun look. En mode catalogue réel, l'accueil reprend les looks visibles dans l'ordre indiqué et utilise les prix, photos et règles de disponibilité du catalogue. Si une pièce devient inéligible, l'association reste enregistrée. Le look disparaît de l'accueil dès qu'il reste moins de deux pièces éligibles.

## Paramètres commerciaux

La régie (« Paramètres de la boutique ») réutilise la ligne unique `store_settings`. Aucune migration supplémentaire. Si la ligne manque, l'action d'initialisation crée uniquement la ligne par défaut et conserve toute configuration apparue entre-temps. Les mises à jour autorisées par groupe utilisent `updated_at` pour détecter les écritures concurrentes.

La source de la boutique est `/api/catalog/settings`. Les anciennes variables publiques de numéro WhatsApp, de réseaux et de réception ne sont plus lues. Saisir ces valeurs dans la régie après déploiement. La commande vérifie de nouveau le numéro, l'acceptation des demandes et le mode de réception lors de la validation du panier. L'ouverture de WhatsApp transmet une demande et la confirmation de vente se fait avec la marchande.

La livraison et le retrait gardent des consignes publiques distinctes. Les frais de livraison se confirment sur WhatsApp et ne font pas partie du total des articles. Les textes indépendants des CGV, des retours et de la confidentialité restent gérés dans les pages existantes.
