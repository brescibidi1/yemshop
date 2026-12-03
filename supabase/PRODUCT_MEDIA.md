# Studio photo SneakLab

Le Studio photo écrit dans le bucket privé `product-media`. Les lignes de `public.product_images` sont la source de vérité pour le produit, le rang et la couverture. Les chemins historiques `/images/…` continuent à fonctionner. Les nouveaux objets suivent la forme `<produit UUID>/<image UUID>-<SHA-256>.webp`. Nitro calcule le chemin après validation et réencodage. Le navigateur ne reçoit ni clé privilégiée ni autorisation d’écriture Storage.

## Validation et sauvegarde

- Huit photos par galerie. Le navigateur accepte JPEG, PNG et WebP, jusqu’à 25 Mio par fichier d’origine et 40 mégapixels. L’orientation est appliquée au décodage et le ratio et la transparence sont conservés. Le premier encodage vise WebP à 85 %, sur 1 600 px maximum, sans agrandissement. Le navigateur peut réduire la qualité et la dimension pour respecter le plafond de 2 Mio. Si son encodeur WebP est indisponible, le PNG produit par Canvas est accepté sous le même plafond.
- Chaque requête transporte une image à la fois. Nitro borne la lecture à 2 Mio, reconnaît le contenu par sa signature et le décode avec Sharp. Sharp applique une limite de pixels et produit un WebP sans métadonnées. Le bucket applique aussi une limite de 2 Mio et le type `image/webp`.
- L’enregistrement crée d’abord le brouillon, puis envoie les fichiers un à un. PostgreSQL enregistre la galerie, son ordre et sa couverture dans une seule transaction après contrôle de l’existence des nouveaux objets. Le verrou et la version empêchent un autre éditeur d’écraser des modifications. Une réponse perdue peut être rejouée à l’identique. Si un envoi ou l’association échoue, le brouillon reste créé et les fichiers déjà envoyés sont réutilisés tant que la page reste ouverte.
- Les retraits sont confirmés puis appliqués à l’enregistrement. La transaction retire l’association et choisit la couverture demandée. En cas de retrait de la couverture, l’éditeur propose la première photo restante. Les fichiers retirés sont traités par la procédure de maintenance ci-dessous.
- Toute lecture protégée passe par l’admission administrateur. Les mutations vérifient aussi l’origine. Les nouveaux visuels s’affichent via une URL signée valable 60 secondes accordée à l’issue d’une lecture autorisée. Un lien signé transmis reste utilisable pendant cette durée. La boutique publique utilise encore ses données locales. Le catalogue public connecté devra appliquer l’état de publication et utiliser `is_primary` et `sort_order` pour servir ces nouvelles photos.

## Installation sur le projet dédié

1. Vérifier la liste des migrations et des buckets sur le projet SneakLab `khkmenjrpldpcncckzdt` du compte Nico’s. Vérifier qu’aucun bucket `product-media` préexistant ne requiert une migration de données. Tester la migration sur une instance Supabase de développement ou une branche isolée.
2. Depuis la racine du dépôt, vérifier le projet lié avec `supabase projects list` et `supabase migration list --linked`. Si nécessaire, lier explicitement le projet dédié avec `supabase link --project-ref khkmenjrpldpcncckzdt`. Exécuter `supabase db push --dry-run` puis `supabase db push` en vérifiant que seules les migrations attendues sont en attente.
3. Vérifier dans Storage que `product-media` est privé, limité à 2 Mio et à `image/webp`. La migration n’ajoute aucune politique d’accès client. Contrôler les politiques Storage éventuellement ajoutées hors dépôt et écarter toute politique générale qui couvrirait ce bucket. Vérifier que seul `service_role` peut exécuter `public.admin_save_product_gallery` parmi les rôles de l’API.
4. Déployer Nuxt en runtime Node.js avec Sharp installé depuis le lockfile. Réutiliser les variables serveur `NUXT_SUPABASE_URL`, `NUXT_SUPABASE_PUBLISHABLE_KEY`, `NUXT_SUPABASE_SECRET_KEY` et définir `NUXT_ADMIN_SITE_URL` sur l’origine HTTPS de la régie. Aucune variable publique supplémentaire n’est requise. Les envois unitaires de 2 Mio restent sous le plafond de 4,5 Mo des fonctions Edge et des environnements Vercel avec cette limite.
5. Sur un environnement de validation, utiliser une session admise et un brouillon de test. Vérifier l’envoi, la lecture après rechargement, l’ordre, le retrait et la récupération après échec. Vérifier le refus de lecture et de mutation depuis une session non admise. Les essais depuis un téléphone réel doivent inclure l’ouverture de la caméra et une photo orientée.

## Nettoyage manuel des objets orphelins

Planifier une fenêtre de maintenance sans écriture sur la galerie. Bloquer les accès d’édition et attendre la fin des requêtes en cours. Les objets en attente ne sont pas publiés et les éditeurs doivent terminer ou abandonner leurs sessions avant la maintenance.

Exécuter d’abord cette requête en lecture seule. La période de 48 heures est un délai de rétention pour les reprises récentes, en plus de la vérification des références.

```sql
select o.name, o.created_at
from storage.objects o
where o.bucket_id = 'product-media'
  and o.name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}-[0-9a-f]{64}\.webp$'
  and o.created_at < now() - interval '48 hours'
  and not exists (
    select 1 from public.product_images i where i.asset_path = o.name
  )
order by o.created_at, o.name
limit 50;
```

Vérifier une seconde fois les chemins retenus dans la même fenêtre de maintenance. Supprimer uniquement ces clés exactes via le tableau de bord Storage ou l’API Storage `remove`, puis relancer l’inventaire. La requête ne sélectionne ni les images référencées ni les autres buckets. En cas de doute sur une clé, la conserver. Ne pas effacer directement les métadonnées `storage.objects` par SQL. La planification du nettoyage reste une tâche d’exploitation tant qu’un mécanisme automatisé avec exclusion mutuelle n’est pas déployé.

