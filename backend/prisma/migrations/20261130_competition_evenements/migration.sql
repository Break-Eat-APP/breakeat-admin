-- LA COMPÉTITION D'UN MATCH (30/11/2026) : « Coupe de France », « Ligue
-- Europa »… affichée sous le nom de l'adversaire dans l'app.
--
-- Colonne nullable, sans valeur par défaut : aucune ligne réécrite, aucune
-- clé étrangère. Les matchs Flaix à venir sont complétés à l'import suivant
-- quand leur nom porte une compétition connue ; les autres, par le club.
ALTER TABLE "events" ADD COLUMN "competition" TEXT;
