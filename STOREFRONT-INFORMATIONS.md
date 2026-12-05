# SneakLab — Vérifications avant publication

## Statut des textes

Les CGV, la confidentialité et les mentions légales sont des versions de travail datées du 5 décembre 2026. Les routes publiques restent accessibles par lien et en `noindex`. La date et le statut sont définis dans `app/data/legal-documents.ts`. Les textes et les intitulés éditoriaux se trouvent dans le bloc `editorialLegal` du fichier `i18n/locales/fr.json`.

## Identité et conditions à valider

- Confirmer la raison sociale ou l’identité civile professionnelle de l’exploitant, son adresse d’établissement et son adresse postale pour les réclamations. Fournir les références d’immatriculation et l’identifiant fiscal lorsqu’ils sont applicables, ainsi que les coordonnées professionnelles requises. La configuration actuelle publie uniquement le **nom commercial**, le **pays**, l’**e-mail public** et le **numéro WhatsApp**, lorsqu’ils sont renseignés. Le lieu de retrait ne vaut pas adresse d’établissement. Les données d’un compte admin restent privées.
- Une extension minimale, si ces informations doivent être éditables dans la régie, consisterait à ajouter à `store_settings` l’identité légale, l’adresse professionnelle et les champs d’immatriculation applicables, avec une projection publique explicite. Valider le statut juridique et les pièces de la boutique avant de choisir les champs.
- Valider l’affichage des prix et des taxes, les règles applicables aux promotions, les modalités de paiement, les délais et frais de livraison et la procédure de rétractation, de retour et de remboursement. La configuration livraison/retrait et la politique commerciale de retours proviennent des réglages publics. La politique commerciale s’applique dans le respect des droits légaux.
- Le texte officiel consulté emploie **quinze jours ouvrables** au premier alinéa de l’article 348 et **quatorze jours ouvrables** dans les dispositions sur la notification et le renvoi. La loi 2020-35 ne modifie pas ces articles. Faire confirmer l’interprétation applicable à la boutique, le point de départ, la notification, les frais et les exceptions avant de publier un délai.

## Confirmation et archivage de la vente

Le site contrôle les articles, variantes, quantités, prix et mode de réception via `POST /api/catalog/quote`. Le total calculé couvre les articles. Aucun ordre, stock réservé, paiement ou accusé de réception commercial n’est créé par cet endpoint. Le navigateur construit un lien WhatsApp avec le message prérempli, et la boutique reçoit le message après l’envoi par le client.

Il faut mettre en place le parcours marchand après réception de la demande. Communiquer avant engagement la sélection exacte, le prix total et d’éventuels frais et taxes, le délai et le mode de réception, les modalités de paiement et les conditions applicables sur un support que le client peut conserver. Prévoir une acceptation explicite après possibilité de correction, la confirmation, le justificatif et leur conservation. Le Code du numérique traite notamment l’information précontractuelle aux articles 338 à 342, la conclusion et la confirmation aux articles 343 et 344 et la conservation des contrats électroniques à l’article 346, qui prévoit dix ans à compter de la livraison ou de la fourniture du service. Valider l’application et l’archivage réel avec la boutique, y compris l’accès du client à sa confirmation.

## Inventaire du stockage et des flux

| Usage | Détail constaté |
|---|---|
| Panier de la vitrine | `localStorage`, clé `yem-shop:cart:v1`. Identifiants des articles et variantes, tailles, couleurs, quantités. Pas d’expiration applicative. Sert à retrouver la sélection sur le même navigateur. |
| Formulaire de demande | État réactif de la page. Nom, téléphone, ville, quartier, précisions et note exclus du payload de vérification et du stockage du panier. Ces champs, la sélection et les prix sont inclus dans le paramètre du lien sortant WhatsApp. WhatsApp traite ce lien à l’ouverture. Le client décide ensuite de l’envoi au marchand. |
| Cookies de la régie | `yem-admin-session` et fragments de cookie gérés par Supabase SSR, pour les sessions de la régie. La validité effective de la session est contrôlée par Auth et l’admission admin. `yem-admin-flow` et `yem-admin-link` accompagnent les parcours d’accès, avec une durée maximale de 600 secondes. Ces cookies côté serveur sont HTTP-only, SameSite Lax et Secure en production. |
| Préférence de régie | `sneaklab-inventory-view` mémorise Bureau ou Showroom pendant un an. C’est une préférence de confort de la régie, distincte du panier et de l’authentification. |
| Suivi public | Aucun usage de `sessionStorage`, script de statistique, pixel publicitaire ni publication réseau embarquée repéré dans le code de la vitrine. Langue fixe, polices et icônes disponibles localement. Liens sociaux externes activés par le visiteur. Auditer à nouveau après tout changement d’hébergement, de script ou d’intégration. |
| Préférences | Fenêtre partagée informative. Aucune catégorie facultative active et aucun choix de consentement stocké. `/cookies#preferences` reste disponible en accès direct. |
| Ancien service d’inscription | Aucun formulaire public dans le dépôt. Le GET de `/api/newsletter` sur la vitrine hébergée signalait `enabled: true` le 5 décembre 2026. Le POST peut transmettre une adresse à `newsletter_subscriptions` dans Supabase. Vérifier s’il existe des adresses à traiter et déterminer leur finalité, leur conservation et la fermeture du canal si son usage n’est plus approuvé. |

## Hébergement, transferts et protection des données

- La vitrine `sneaklab.brescibidi.site` répond depuis Vercel. L’en-tête d’une requête observée le 5 décembre 2026 portait `lhr1::iad1` (Londres et Washington). Cela décrit la requête observée, sans inventorier les emplacements de tous les traitements et journaux. Le projet Supabase dédié était en `eu-west-1` (Irlande) dans la configuration du compte. Documenter le compte de messagerie, WhatsApp, les destinataires opérationnels et les lieux applicables aux données de l’exploitant.
- Identifier les durées effectives des journaux, de la messagerie, des éventuelles inscriptions historiques et des pièces commerciales. Organiser les demandes d’exercice des droits, l’accès à la confirmation et l’effacement selon les obligations applicables.
- Faire valider les bases et finalités, les garanties des prestataires et les formalités APDP applicables aux traitements et transferts internationaux, notamment au regard des articles 391 et suivants et des obligations d’information. Une région d’hébergement ou un DPA standard ne prouve pas que ces formalités sont accomplies.

## Sources consultées

- [Code du numérique, loi 2017-20](https://sgg.gouv.bj/upload/files/documentheque/0246712001524573416.pdf) et [édition consultable du ministère des Finances](https://finances.bj/wp-content/uploads/2019/11/code_du_numerique_du_benin_2018.pdf).
- [Loi modificative 2020-35](https://sgg.gouv.bj/doc/loi-2020-35/download) et [loi 2007-21 sur la protection du consommateur](https://sgg.gouv.bj/doc/loi-2007-21/download).
- [APDP Bénin](https://service.apdp.bj/), [informations sur les droits](https://archive.apdp.bj/proteger/) et [formalités](https://archive.apdp.bj/procedures/).
- [Régions Supabase](https://supabase.com/docs/guides/platform/regions), [régions Vercel](https://vercel.com/docs/regions), [identification et adresse de Vercel](https://vercel.com/legal/dpa) et [confidentialité WhatsApp](https://www.whatsapp.com/legal/privacy-policy).

## Catalogue avant ouverture

Utiliser le catalogue commercial validé. Le catalogue de développement reste réservé à la prévisualisation et le code empêche son envoi vers un parcours de commande réel.
