-- REWARDS, ÉTAPE 2 (06/12/2026, ADR-0021 point 4 bis) : les paliers d'un lieu,
-- leurs produits au choix, et les récompenses demandées à la buvette. Les
-- Éclairs se DÉPENSENT : « Utiliser » les met de côté (récompense ACTIVE),
-- « Remettre » (l'opératrice) les débite par un mouvement DEPENSE. Rien de
-- destructif : trois tables neuves, une colonne et une contrainte élargie.
-- Clés en UUID (CLAUDE.md § 5).

ALTER TABLE "rewards_mouvements" DROP CONSTRAINT "rewards_mouvements_type";
ALTER TABLE "rewards_mouvements"
  ADD CONSTRAINT "rewards_mouvements_type" CHECK ("type" IN ('GAIN', 'ANNULATION', 'CORRECTION', 'DEPENSE'));
ALTER TABLE "rewards_mouvements" ADD COLUMN "utilisation_id" UUID;
CREATE UNIQUE INDEX "rewards_mouvements_utilisation_id_key" ON "rewards_mouvements"("utilisation_id");

CREATE TABLE "rewards_paliers" (
    "id"           UUID         NOT NULL,
    "programme_id" UUID         NOT NULL,
    "eclairs"      INTEGER      NOT NULL,
    "nom"          TEXT         NOT NULL,
    "couleur"      TEXT,
    "ordre"        INTEGER      NOT NULL DEFAULT 0,
    "created_at"   TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "rewards_paliers_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "rewards_paliers_eclairs" CHECK ("eclairs" BETWEEN 1 AND 1000000),
    CONSTRAINT "rewards_paliers_nom" CHECK (char_length("nom") BETWEEN 1 AND 40),
    CONSTRAINT "rewards_paliers_couleur" CHECK ("couleur" IS NULL OR "couleur" ~ '^#[0-9A-Fa-f]{6}$')
);
CREATE UNIQUE INDEX "rewards_paliers_programme_id_eclairs_key" ON "rewards_paliers"("programme_id", "eclairs");

CREATE TABLE "rewards_produits" (
    "id"         UUID         NOT NULL,
    "palier_id"  UUID         NOT NULL,
    "nom"        TEXT         NOT NULL,
    "image_url"  TEXT,
    "ordre"      INTEGER      NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "rewards_produits_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "rewards_produits_nom" CHECK (char_length("nom") BETWEEN 1 AND 60)
);
CREATE INDEX "rewards_produits_palier_id_idx" ON "rewards_produits"("palier_id");

CREATE TABLE "rewards_utilisations" (
    "id"              UUID         NOT NULL,
    "portefeuille_id" UUID         NOT NULL,
    "venue_id"        UUID         NOT NULL,
    "palier_id"       UUID,
    "produit_id"      UUID,
    "produit_nom"     TEXT         NOT NULL,
    "palier_nom"      TEXT         NOT NULL,
    "eclairs"         INTEGER      NOT NULL,
    "etat"            TEXT         NOT NULL DEFAULT 'ACTIVE',
    "secret"          TEXT         NOT NULL,
    "code_court"      TEXT         NOT NULL,
    "expire_le"       TIMESTAMP(3) NOT NULL,
    "remise_le"       TIMESTAMP(3),
    "remise_par_id"   UUID,
    "motif"           TEXT,
    "created_at"      TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at"      TIMESTAMP(3) NOT NULL,
    CONSTRAINT "rewards_utilisations_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "rewards_utilisations_eclairs" CHECK ("eclairs" > 0),
    CONSTRAINT "rewards_utilisations_etat" CHECK ("etat" IN ('ACTIVE', 'REMISE', 'REFUSEE', 'EXPIREE', 'ANNULEE'))
);
CREATE INDEX "rewards_utilisations_portefeuille_id_etat_idx" ON "rewards_utilisations"("portefeuille_id", "etat");
CREATE INDEX "rewards_utilisations_venue_id_code_court_idx" ON "rewards_utilisations"("venue_id", "code_court");
-- Une seule récompense en cours par portefeuille : deux « Utiliser » simultanés
-- ne mettent pas deux fois les mêmes Éclairs de côté.
CREATE UNIQUE INDEX "rewards_utilisations_une_active" ON "rewards_utilisations"("portefeuille_id") WHERE "etat" = 'ACTIVE';

ALTER TABLE "rewards_paliers"
  ADD CONSTRAINT "rewards_paliers_programme_id_fkey"
  FOREIGN KEY ("programme_id") REFERENCES "rewards_programmes"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "rewards_produits"
  ADD CONSTRAINT "rewards_produits_palier_id_fkey"
  FOREIGN KEY ("palier_id") REFERENCES "rewards_paliers"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "rewards_utilisations"
  ADD CONSTRAINT "rewards_utilisations_portefeuille_id_fkey"
  FOREIGN KEY ("portefeuille_id") REFERENCES "rewards_portefeuilles"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "rewards_utilisations"
  ADD CONSTRAINT "rewards_utilisations_venue_id_fkey"
  FOREIGN KEY ("venue_id") REFERENCES "venues"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "rewards_utilisations"
  ADD CONSTRAINT "rewards_utilisations_palier_id_fkey"
  FOREIGN KEY ("palier_id") REFERENCES "rewards_paliers"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "rewards_utilisations"
  ADD CONSTRAINT "rewards_utilisations_produit_id_fkey"
  FOREIGN KEY ("produit_id") REFERENCES "rewards_produits"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "rewards_utilisations"
  ADD CONSTRAINT "rewards_utilisations_remise_par_id_fkey"
  FOREIGN KEY ("remise_par_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "rewards_mouvements"
  ADD CONSTRAINT "rewards_mouvements_utilisation_id_fkey"
  FOREIGN KEY ("utilisation_id") REFERENCES "rewards_utilisations"("id") ON DELETE SET NULL ON UPDATE CASCADE;
