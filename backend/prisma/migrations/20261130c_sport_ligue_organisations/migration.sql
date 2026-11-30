-- LE SPORT ET LA LIGUE D'UN CLUB (30/11/2026, idée de Rémi) : « Football »,
-- « Ligue 1 », « Hockey sur glace », « Ligue Magnus »… Ils servent à choisir
-- le blason d'un adversaire au nom ambigu et à écarter ceux d'un autre sport.
--
-- Deux colonnes nullables, sans valeur par défaut ni clé étrangère : aucune
-- ligne réécrite.
ALTER TABLE "organizations" ADD COLUMN "sport" TEXT;
ALTER TABLE "organizations" ADD COLUMN "ligue" TEXT;
