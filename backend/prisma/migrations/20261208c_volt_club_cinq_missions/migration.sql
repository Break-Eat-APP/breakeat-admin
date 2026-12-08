-- VOLT CLUB (08/12/2026, décision de Rémi) : un défi a de 1 à 5 MISSIONS
-- (au lieu de 3). Seule la contrainte du rang change ; aucune donnée touchée.
ALTER TABLE "volt_defi_niveaux" DROP CONSTRAINT "volt_defi_niveaux_rang";
ALTER TABLE "volt_defi_niveaux" ADD CONSTRAINT "volt_defi_niveaux_rang" CHECK ("rang" BETWEEN 1 AND 5);
