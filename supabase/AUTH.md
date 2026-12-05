# Accès à la régie SneakLab

## Préparer l’environnement

- Appliquer les migrations, dont `20261202130000_admin_auth_hardening.sql`, avant de déployer le code serveur. Les anciennes sessions doivent se reconnecter pour être admises par la nouvelle version.
- Configurer `NUXT_SUPABASE_URL`, `NUXT_SUPABASE_PUBLISHABLE_KEY`, `NUXT_SUPABASE_SECRET_KEY` et `NUXT_ADMIN_SITE_URL` côté serveur. Utiliser l’origine réelle de la régie, en HTTPS en production. La commande opérateur peut lire les mêmes variables depuis l’environnement ou le fichier local `.env`. Garder la clé secrète hors du navigateur et du contrôle de version.
- Dans le projet Supabase hébergé, garder le fournisseur e-mail et interdire l’inscription publique, y compris anonyme. Exiger au moins 12 caractères. La désactivation de la confirmation d’e-mail est configurée en local pour les inscriptions, déjà bloquées. En hébergé, elle ne conditionne pas cette procédure. Le script crée l’identité sans mot de passe et le code exige la preuve du lien pour activer l’autorisation. La confirmation Supabase à la création technique ne vaut pas activation SneakLab.
- Dans **URL Configuration**, définir la **Site URL** sur la même origine et autoriser exactement `/admin/callback` sur cette origine. Installer `templates/invite.html` et `templates/recovery.html` pour les envois Supabase. Ces modèles utilisent `SiteURL` et `TokenHash`. Si souhaité, installer `templates/password-changed.html` et activer la notification. Utiliser SneakLab dans les objets de tous les messages.
- Pour les envois réels, installer un SMTP personnalisé avec expéditeur validé, désactiver la réécriture des liens et vérifier les limites Auth pour l’envoi, le délai par destinataire et l’expiration des OTP. Les limites du fournisseur s’ajoutent au plafond SneakLab de 30 demandes par heure et au délai d’une minute par adresse. Le plafond partagé peut différer le traitement des demandes légitimes pendant un pic.

## Créer le premier compte et inviter la commerçante

Depuis la racine de la boutique, avec Node 22.9+ et les identifiants serveur du projet dédié, vérifier la cible et l’état de l’adresse.

```sh
npm run admin:invite -- --email adresse@example.com --expect-url https://khkmenjrpldpcncckzdt.supabase.co --dry-run
```

Si la console annonce une nouvelle invitation possible, exécuter la commande suivante depuis un terminal privé interactif.

```sh
npm run admin:invite -- --email adresse@example.com --expect-url https://khkmenjrpldpcncckzdt.supabase.co --show-link
```

1. Utiliser d’abord ta propre adresse si tu veux un compte opérateur. Le script crée une identité sans mot de passe, demande à Supabase un lien à usage unique et enregistre l’autorisation en attente et l’empreinte du lien dans PostgreSQL. Il affiche la destination uniquement après confirmation du statut et n’envoie aucun e-mail.
2. Ouvrir le lien dans le navigateur, vérifier le lien, renseigner le nom et le mot de passe, puis vérifier l’accès à `/admin`. Se déconnecter et se reconnecter via `/admin/connexion`.
3. Refaire la simulation puis l’invitation avec l’adresse confirmée de la commerçante. Remettre le lien en privé à la destinataire. Il permet d’activer le compte et reste valide au maximum une heure, ou moins si le jeton Supabase expire en premier. Ne pas le copier dans un journal ou un rapport. Le proxy et l’hébergeur doivent exclure la query du callback de leurs journaux d’accès.

Le script utilise un jeton Supabase `magiclink` lié à l’UUID et à une empreinte enregistrée par l’opérateur. Le type de callback `activation` est donc soumis à un contrôle supplémentaire avant `verifyOtp`. Ce chemin conserve les mêmes écrans et contrôles d’activation que le type `invite` du modèle Dashboard. Il permet aussi de générer une nouvelle preuve pour une identité déjà confirmée après consommation du premier lien. La commande refuse les comptes actifs, désactivés et les identités tierces non autorisées. Un opérateur dûment autorisé doit traiter ces cas séparément.

## Reprendre une activation

Le changement du mot de passe dans Supabase Auth et l’activation de l’autorisation PostgreSQL sont deux écritures indépendantes. Si la deuxième échoue, l’accès reste en attente. Retenter le formulaire dans la même session d’invitation vérifiée pendant les dix minutes. Le serveur accepte le mot de passe identique retourné par Supabase dans ce contexte uniquement et retente l’activation avec admission.

Si la session d’invitation a expiré, exécuter la simulation pour obtenir l’état et l’UUID. Vérifier l’identité du destinataire via un canal de confiance, puis réémettre le lien avec `--retry-user UUID` et `--show-link`. Cette reprise couvre aussi une identité créée par le script dont la ligne d’autorisation n’a pas été enregistrée. Transmettre uniquement le lien le plus récent. Si le statut est déjà actif, passer par la connexion ou la récupération normale.

## Contrôles de session

La régie admet explicitement une session Supabase après une connexion par mot de passe ou une activation validée. La vérification de récupération ne crée aucune admission. L’identifiant de session, l’UUID et l’autorisation active sont vérifiés avec la ligne Supabase dans `auth.sessions`. Les futurs endpoints administratifs protégés doivent utiliser `requireAdminSession`.

La réinitialisation coupe les admissions de la régie avant et après le changement de mot de passe, demande la révocation globale des sessions Supabase, puis nettoie les cookies locaux. L’écran signale l’échec de la révocation ou du deuxième contrôle d’invalidation. Les JWT déjà émis peuvent rester utilisables jusqu’à leur expiration pour d’autres API Supabase qui ne contrôlent pas l’admission ni l’existence de la session.

## Gérer son compte

- `/admin/compte` affiche le nom `display_name` et l’e-mail lus dans Supabase Auth. Seul le nom est modifiable depuis le profil. Le changement d’adresse reste hors interface tant que les confirmations ancien et nouveau e-mail, le callback et la livraison SMTP ne sont pas validés de bout en bout. L’adresse du compte et le contact public de la boutique sont indépendants.
- Appliquer `migrations/20261205070244_native_account_avatars.sql` avant de déployer le module. Elle crée le bucket privé `admin-avatars` et réserve ses objets au serveur. Garder le bucket privé, sans versionnage. Le serveur déduit la clé `<uuid>/avatar.webp` de la session admise. Les photos sont contrôlées puis réencodées en WebP, sans métadonnées. Le remplacement utilise la même clé et Storage gère l’ancien fichier. La lecture emprunte une route privée avec `Cache-Control: private, no-store` et requiert l’admission à chaque requête.
- Le changement du mot de passe vérifie le mot de passe actuel en ouvrant une session Supabase isolée et récente, sans cookie navigateur ni admission. Il utilise la politique de 12 caractères minimum, révoque les admissions de ce compte et demande la déconnexion globale à Supabase. Reconnecte-toi ensuite avec le nouveau mot de passe. Si l’une des deux révocations ne peut pas être confirmée, l’écran le signale explicitement.
- L’action « Déconnecter les autres sessions » appelle la révocation `others` de Supabase Auth. La suppression des lignes `auth.sessions` supprime aussi leurs admissions PostgreSQL par la clé étrangère. La session actuelle est conservée. La déconnexion habituelle appelle la révocation `local`, puis nettoie les cookies et les données privées de l’application.
- Avant la mise en ligne, vérifier ces opérations sur deux navigateurs avec un compte de test, dont le changement de mot de passe, la réutilisation refusée de l’ancienne session et l’accès privé à la photo. Le réglage Auth limitant chaque compte à une seule session simultanée doit rester désactivé pour permettre la preuve isolée du mot de passe actuel sans révoquer l’accès en cours avant la mutation.

## Vérifier

- Après `npm run build`, lancer `npm run test:admin:smoke`. Le test démarre le serveur compilé et un service Auth simulé sur des ports de boucle locale. Il couvre l’isolement des sessions, une panne partielle d’activation, la réinitialisation et les réponses neutres de récupération. Exécuter aussi `supabase/tests/admin_auth_hardening.sql` après les migrations sur une pile locale jetable pour vérifier les contrats PostgreSQL.

- En local, démarrer Supabase et Nuxt sur les origines configurées dans `config.toml`. Remplacer `--expect-url` par l’origine de l’API locale. Utiliser la boîte de capture de Supabase pour la récupération d’un compte de test. Le script opérateur fournit directement le lien d’activation.
- En environnement hébergé, faire le parcours complet avec une identité de test autorisée avant tout envoi à la commerçante. Vérifier le domaine reçu, la connexion, la récupération, la déconnexion, la réutilisation refusée d’un lien et la coupure des anciennes connexions.
- Les photos éditoriales sont dans `public/images`. Une variante graphique du logo pour les surfaces claires peut être renseignée avec `NUXT_PUBLIC_LIGHT_LOGO_URL`.
