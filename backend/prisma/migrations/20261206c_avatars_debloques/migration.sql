-- Avatars gagnés par exploits (06/12/2026, décision de Rémi).
-- Écrits une fois et gardés : une remise défaite dans Flaix ou des Éclairs
-- dépensés ne les retirent pas. Colonne ajoutée avec sa valeur par défaut :
-- aucune ligne existante à reprendre.
ALTER TABLE "users" ADD COLUMN "avatars_debloques" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
