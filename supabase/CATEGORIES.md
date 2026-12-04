# Catégories SneakLab

La migration `20261204012559_native_categories.sql` a été appliquée au projet Supabase `khkmenjrpldpcncckzdt` sur le compte Nico’s. L’import a enregistré les six catégories réelles dans `public.categories`, avec leur description existante, leur slug, leur ordre et un visuel du bucket privé `category-media`. Le projet a rendu six catégories visibles et six objets après l’initialisation.

## Import ou reprise

Renseigne `NUXT_SUPABASE_URL` et `NUXT_SUPABASE_SECRET_KEY` dans l’environnement d’exécution ou le fichier local `.env`. Pour ce projet, l’URL doit être `https://khkmenjrpldpcncckzdt.supabase.co`. La migration doit être appliquée avant l’import.

```powershell
npm run categories:import -- khkmenjrpldpcncckzdt --dry-run
npm run categories:import -- khkmenjrpldpcncckzdt --apply
```

L’aperçu indique les créations, réutilisations et conflits. L’import conserve les identifiants, les noms, descriptions, états, slugs, rangs et photos déjà renseignés. Il ajoute les photos manquantes et enregistre un identifiant de correspondance pour les produits de préproduction existants. Un second passage a retrouvé les six lignes sur place. Le script vérifie chaque photo gérée en la téléchargeant depuis Storage.

## Objets importés

Les fichiers sources se trouvent dans `public/images/street-objects/homepage/`. Les références ci-dessous sont relatives au bucket privé `category-media`.

| Slug | Source | Objet |
| --- | --- | --- |
| `baskets` | `category-sneakers.webp` | `5467f6b2-4ac9-87c9-b5de-82ce2206102d/b28baa20-ec57-89ea-bc9f-4e726211fa37-5a766ded449d7157fbea0c322c4cb0cf649e1687cb575bf7acdbb6ed53781838.webp` |
| `escarpins` | `category-heels.webp` | `89f84680-2e40-8a44-abc9-2d880be37a47/783b8f40-b2a3-827f-903d-3cdec17ff39d-228b41ac1917adb76956cc5edd555a83154bc6f0b9287387b8de90583afc8174.webp` |
| `t-shirts` | `category-tshirts.webp` | `207c510d-4f07-8440-a877-816b2afcadcc/e9d761e1-a6ba-811c-af4b-26b40bbf65de-7e83a75075185a70f330b4f19be00efc6ce17b22105a6d288aabdcbc9226a46f.webp` |
| `casquettes` | `category-caps.webp` | `1db531a0-e8e8-836a-ad6a-9300e42df554/7c77330b-f2a2-8909-94b4-370bf716b4b1-21beb5ecf0242293c5ae3617973007f6559ea8ad301a1e7f207e6263b054c868.webp` |
| `sacoches` | `category-bags.webp` | `79de7a70-f8b8-82f8-b86b-ab22fa28212c/23843b29-bef9-8467-bd0b-a220b4ec9e34-26774d6c81cd05d6a690e7a1c7ffcd2186271834884d98d74b35ebbf9f4f33b2.webp` |
| `portefeuilles` | `category-wallets.webp` | `c5507b04-f8b1-8b29-81f2-86a03ed033b9/24f03411-6315-89af-ab2a-40c8900c8edb-598fa0b945931490abdcca4c76428c7444dcbfbc15112bc9b031c4ce02dd46e2.webp` |

## Publication et accès

- Déploie l’application avec les mêmes variables Supabase côté serveur. La migration et l’import sont déjà réalisés sur le projet dédié.
- La boutique charge les catégories visibles au rendu serveur. La navigation interne et le retour sur un onglet rafraîchissent la liste. Une défaillance de lecture produit un état distinct d’une liste vide.
- Le serveur résout les photos par identifiant de catégorie et version. La route publique vérifie sa visibilité et sa référence courante. Les lectures et mutations de la régie nécessitent une session administrateur admise. Les mutations vérifient aussi l’origine.
- Masquer un rayon modifie sa visibilité et conserve les statuts des produits. La clé étrangère `products.category_id` protège toute catégorie contenant des produits, quel que soit leur statut.
- Les grandes photos sont réduites sur l’appareil avant leur envoi. Nitro reçoit jusqu’à 2 Mo par photo et réencode les fichiers sans recadrage. Un remplacement conserve l’ancienne photo jusqu’à la réussite de la mise à jour. Les anciennes références sont contrôlées avant suppression dans Storage.
- Le catalogue de produits publics conserve sa source de préproduction. `preview_key` relie ces produits à leurs catégories persistées sans dépendre du nom ou du slug modifiable. Le storefront garde les règles de non-indexation actuelles.

En cas d’interruption d’un import ou d’indisponibilité de Storage, relance d’abord l’aperçu. Pour identifier d’éventuels objets orphelins, sélectionne les fichiers créés depuis plus de 24 heures et sans référence dans `public.categories.illustration_path`. Vérifie les références une dernière fois avant toute suppression via l’API Storage.
