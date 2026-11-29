-- LA LIGUE D'UN BLASON (29/11/2026).
--
-- Angers, Nice et Marseille existent en Ligue 1 ET en Ligue Magnus : le blason
-- se cherche dans la ligue de l'hôte. Colonne nullable : aucune ligne réécrite.
ALTER TABLE "blasons_clubs" ADD COLUMN "ligue" TEXT;
