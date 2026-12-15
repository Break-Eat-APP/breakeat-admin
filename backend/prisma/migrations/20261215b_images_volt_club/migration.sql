-- Rewards (15/12/2026) : les images choisies par le club.
--  * le fond de la collection VOLT CLUB (au lieu du fond noir), par lieu ;
--  * l'image du bloc de chaque défi (les défis « en blocs d'image »).
-- Deux colonnes facultatives, rien à remplir pour l'existant.
ALTER TABLE "rewards_programmes" ADD COLUMN "fond_collection_url" TEXT;
ALTER TABLE "volt_defis" ADD COLUMN "image_url" TEXT;
