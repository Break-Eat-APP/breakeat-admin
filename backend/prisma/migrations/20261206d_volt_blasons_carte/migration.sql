-- VOLT (06/12/2026, demande de Rémi) : les blasons des paliers et la carte
-- membre. Rien de destructif : deux colonnes facultatives et une table neuve.
-- Clés en UUID (CLAUDE.md § 5).

-- Le blason que le club dépose pour un palier.
ALTER TABLE "rewards_paliers" ADD COLUMN "blason_url" TEXT;
ALTER TABLE "rewards_paliers"
  ADD CONSTRAINT "rewards_paliers_blason_url" CHECK ("blason_url" IS NULL OR "blason_url" ~ '^https://');

-- La carte membre : un code par client, posé à la première lecture.
ALTER TABLE "users" ADD COLUMN "code_membre" TEXT;
CREATE UNIQUE INDEX "users_code_membre_key" ON "users"("code_membre");

-- Les blasons gagnés, gardés pour toujours.
CREATE TABLE "rewards_blasons" (
    "id"         UUID         NOT NULL,
    "user_id"    UUID         NOT NULL,
    "venue_id"   UUID         NOT NULL,
    "eclairs"    INTEGER      NOT NULL,
    "nom"        TEXT         NOT NULL,
    "couleur"    TEXT,
    "blason_url" TEXT,
    "saison"     TEXT         NOT NULL,
    "gagne_le"   TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "rewards_blasons_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "rewards_blasons_eclairs" CHECK ("eclairs" > 0)
);
CREATE UNIQUE INDEX "rewards_blasons_user_id_venue_id_eclairs_key" ON "rewards_blasons"("user_id", "venue_id", "eclairs");
CREATE INDEX "rewards_blasons_venue_id_idx" ON "rewards_blasons"("venue_id");
ALTER TABLE "rewards_blasons" ADD CONSTRAINT "rewards_blasons_user_id_fkey"
  FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "rewards_blasons" ADD CONSTRAINT "rewards_blasons_venue_id_fkey"
  FOREIGN KEY ("venue_id") REFERENCES "venues"("id") ON DELETE CASCADE ON UPDATE CASCADE;
