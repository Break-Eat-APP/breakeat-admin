-- LA BIBLIOTHÈQUE DES BLASONS (29/11/2026).
--
-- Chaque club adverse, saisi une fois (nom, variantes, logo) ; les matchs
-- contre lui reçoivent son blason tout seul. Table neuve, sans clé étrangère :
-- aucune ligne existante n'est touchée. Clé en UUID (INC-2026-003).
CREATE TABLE "blasons_clubs" (
    "id"         UUID         NOT NULL,
    "nom"        TEXT         NOT NULL,
    "alias"      TEXT[]       NOT NULL DEFAULT ARRAY[]::TEXT[],
    "logo_url"   TEXT         NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "blasons_clubs_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "blasons_clubs_nom_key" ON "blasons_clubs"("nom");
