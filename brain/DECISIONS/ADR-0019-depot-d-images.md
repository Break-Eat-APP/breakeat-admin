# ADR-0019 — Les images se déposent dans un compartiment S3, préparées par la console

- **Date :** 30/11/2026
- **Statut :** ACCEPTÉE — en place dans le code ; **éteinte** tant que le
  compartiment n'est pas créé et ses variables posées sur Railway (Rémi)
- **Décidée par :** Rémi (« prépare ce chantier de dépôt d'images, ce sera
  mieux que des liens », 30/11), instruite par l'agent
- **Liée à :** BUG-2026-066 (un logo mis dans la photo du lieu), ADR-0008
  (la documentation vit dans `brain/`)

## Contexte
La photo du lieu et le logo du club se donnaient par une ADRESSE collée : des
miniatures Bing, des images d'autres sites. Elles peuvent disparaître, changer
ou être bloquées du jour au lendemain ; leur forme n'était pas maîtrisée (un
logo carré dans la photo du lieu était agrandi et coupé) ; leur poids non plus,
sur des téléphones au réseau saturé d'un stade.

## Décision
1. **Un compartiment compatible S3** : Cloudflare R2 conseillé (pas de frais
   de sortie quand des milliers de téléphones chargent les images), Amazon S3
   possible. Variables `STORAGE_*` dont `STORAGE_PUBLIC_URL` (l'adresse que
   chargent les téléphones). Client `@aws-sdk/client-s3`.
2. **La console prépare l'image AVANT l'envoi**, dans le navigateur : photo du
   lieu recadrée en largeur au format de la carte (16:10, un curseur choisit
   la partie gardée), 1 600 px, JPEG ; logo non recadré, 512 px, PNG
   (transparence gardée). Redessiner l'image ôte ses métadonnées (GPS compris).
3. **Le serveur n'ouvre jamais l'image avec une bibliothèque** : il lit la
   signature et la taille dans l'en-tête (`images/lire-image.ts`), vérifie la
   forme (photo en largeur, logo à peu près carré), la taille (5 Mo), les
   droits (gestionnaire du club ou super admin), puis range. Raison : `sharp`
   (libvips) a des failles connues, ignorées dans ce dépôt parce qu'il n'y
   reçoit aucun fichier venu de l'extérieur — cela doit rester vrai.
4. **Le nom du fichier est l'empreinte de son contenu**
   (`organisations/<club>/<usage>/<sha256>.<ext>`) : une adresse ne change
   jamais de contenu, les téléphones la gardent en cache un an ; la même image
   déposée deux fois ne fait qu'un fichier.
5. **L'adresse rendue remplit le champ habituel** (`Venue.photoUrl`,
   `Organization.logoUrl`) : **l'app ne change pas**, et une adresse collée
   reste acceptée.
6. **Sans compartiment configuré, le dépôt est éteint** (`GET
   /images/disponible` → `false`) : les boutons n'apparaissent pas, rien ne
   casse.

## Conséquences
- Rémi crée le compartiment et pose les variables (jamais dans le dépôt).
- Les images déjà données par adresse ne sont pas migrées : à redéposer au fil
  de l'eau.
- Pas de suppression des anciens fichiers d'un club (quelques centaines de Ko
  chacun) : à prévoir si le volume grossit.
- Les blasons des adversaires (bibliothèque) restent donnés par adresse
  (Wikipédia) : hors de ce chantier.
