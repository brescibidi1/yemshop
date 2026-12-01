# YEM/SHOP — Informations à valider

Les six routes institutionnelles partagent une page Nuxt et portent une directive noindex jusqu’à validation éditoriale. Le texte visible se trouve dans la section institutional des traductions françaises.

## Informations commerciales

- Confirmer le numéro WhatsApp et les comptes Instagram et Snapchat de la boutique. Ils sont renseignés via NUXT_PUBLIC_WHATSAPP_NUMBER, NUXT_PUBLIC_INSTAGRAM_USERNAME et NUXT_PUBLIC_SNAPCHAT_USERNAME. Les boutons restent visibles et désactivés lorsque leurs destinations ne sont pas renseignées.
- Confirmer les modalités de commande et de paiement, les zones, coûts et délais de livraison, ainsi que les modalités de retours, échanges et remboursements.
- Confirmer si la newsletter doit être activée et préciser son fonctionnement public.

## Informations juridiques

- Fournir l’identité de l’exploitant, son adresse et ses coordonnées officielles, les références d’immatriculation applicables et l’identité de l’hébergeur.
- Fournir les textes approuvés des conditions de vente et des mentions légales.
- Fournir la politique de confidentialité validée, avec les données effectivement traitées, leurs finalités, les prestataires et destinataires, les durées de conservation et le contact pour les demandes.

## Cookies et stockage

Le code public actuel ne déclare aucun traceur facultatif, aucun cookie applicatif et aucun stockage local ou de session côté navigateur. I18n utilise une locale fixe et la détection de langue est désactivée. Le panier utilise l’état Nuxt en mémoire et disparaît au rechargement. La newsletter, lorsqu’elle est disponible, transmet l’adresse saisie à son API serveur. Les réseaux sociaux sont des liens sortants et leurs scripts ne sont pas intégrés.

L’action Préférences de cookies mène directement à l’état des préférences sur la page cookies. Aucun choix n’est à mémoriser dans la version actuelle. Réexaminer l’inventaire avec les éventuels services ajoutés par l’hébergement de production avant publication et à chaque introduction d’un traceur.

## Catalogue avant mise en production

Le jeu de huit références de développement est centralisé dans app/data/development-catalog.ts. Il alimente les pages uniquement en mode développement. L’envoi des lignes du panier vers WhatsApp est désactivé dans ce mode. Alimenter le storefront avec un catalogue validé avant l’ouverture de la boutique. La version de production affiche l’état vide tant que cette source commerciale reste à fournir.
