-- VOLT CLUB (08/12/2026, ADR-0027, demande de Rémi) : des cartes de joueurs
-- par lieu et par saison, gagnées par des défis que le club compose, et
-- revendables contre des Éclairs. Rien de destructif : trois colonnes
-- facultatives (valeur 0) et quatre tables neuves. Clés en UUID (CLAUDE.md § 5).

-- La revente d'une carte, en Éclairs, par rareté (0 : pas de revente).
ALTER TABLE "rewards_programmes" ADD COLUMN "revente_commune" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "rewards_programmes" ADD COLUMN "revente_rare" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "rewards_programmes" ADD COLUMN "revente_legendaire" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "rewards_programmes" ADD CONSTRAINT "rewards_programmes_revente_positive"
  CHECK ("revente_commune" >= 0 AND "revente_rare" >= 0 AND "revente_legendaire" >= 0);

-- Revendre une carte crédite des Éclairs : un mouvement à part, que les
-- blasons ne comptent pas (ils lisent les seules commandes créditées).
ALTER TABLE "rewards_mouvements" DROP CONSTRAINT "rewards_mouvements_type";
ALTER TABLE "rewards_mouvements"
  ADD CONSTRAINT "rewards_mouvements_type" CHECK ("type" IN ('GAIN', 'ANNULATION', 'CORRECTION', 'DEPENSE', 'REVENTE_CARTE'));

-- Les défis d'un lieu, puis leurs niveaux.
CREATE TABLE "volt_defis" (
    "id"         UUID         NOT NULL,
    "venue_id"   UUID         NOT NULL,
    "saison"     TEXT         NOT NULL,
    "nom"        TEXT         NOT NULL,
    "ordre"      INTEGER      NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "volt_defis_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "volt_defis_venue_id_saison_idx" ON "volt_defis"("venue_id", "saison");
ALTER TABLE "volt_defis" ADD CONSTRAINT "volt_defis_venue_id_fkey"
  FOREIGN KEY ("venue_id") REFERENCES "venues"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "volt_defi_niveaux" (
    "id"      UUID    NOT NULL,
    "defi_id" UUID    NOT NULL,
    "rang"    INTEGER NOT NULL,
    "brique"  TEXT    NOT NULL,
    "seuil"   INTEGER NOT NULL,
    CONSTRAINT "volt_defi_niveaux_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "volt_defi_niveaux_rang" CHECK ("rang" BETWEEN 1 AND 3),
    CONSTRAINT "volt_defi_niveaux_seuil" CHECK ("seuil" > 0)
);
CREATE UNIQUE INDEX "volt_defi_niveaux_defi_id_rang_key" ON "volt_defi_niveaux"("defi_id", "rang");
ALTER TABLE "volt_defi_niveaux" ADD CONSTRAINT "volt_defi_niveaux_defi_id_fkey"
  FOREIGN KEY ("defi_id") REFERENCES "volt_defis"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Les cartes de la collection.
CREATE TABLE "volt_cartes" (
    "id"         UUID         NOT NULL,
    "venue_id"   UUID         NOT NULL,
    "saison"     TEXT         NOT NULL,
    "nom"        TEXT         NOT NULL,
    "numero"     INTEGER,
    "poste"      TEXT,
    "image_url"  TEXT,
    "rarete"     TEXT         NOT NULL DEFAULT 'COMMUNE',
    "ordre"      INTEGER      NOT NULL DEFAULT 0,
    "archivee"   BOOLEAN      NOT NULL DEFAULT false,
    "niveau_id"  UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "volt_cartes_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "volt_cartes_rarete" CHECK ("rarete" IN ('COMMUNE', 'RARE', 'LEGENDAIRE')),
    CONSTRAINT "volt_cartes_image_url" CHECK ("image_url" IS NULL OR "image_url" ~ '^https://')
);
CREATE INDEX "volt_cartes_venue_id_saison_idx" ON "volt_cartes"("venue_id", "saison");
CREATE INDEX "volt_cartes_niveau_id_idx" ON "volt_cartes"("niveau_id");
ALTER TABLE "volt_cartes" ADD CONSTRAINT "volt_cartes_venue_id_fkey"
  FOREIGN KEY ("venue_id") REFERENCES "venues"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "volt_cartes" ADD CONSTRAINT "volt_cartes_niveau_id_fkey"
  FOREIGN KEY ("niveau_id") REFERENCES "volt_defi_niveaux"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Les cartes gagnées, une fois pour toutes (revendue : la ligne reste).
CREATE TABLE "volt_cartes_gagnees" (
    "id"              UUID         NOT NULL,
    "user_id"         UUID         NOT NULL,
    "carte_id"        UUID         NOT NULL,
    "venue_id"        UUID         NOT NULL,
    "saison"          TEXT         NOT NULL,
    "gagnee_le"       TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revendue_le"     TIMESTAMP(3),
    "eclairs_revente" INTEGER,
    CONSTRAINT "volt_cartes_gagnees_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "volt_cartes_gagnees_user_id_carte_id_key" ON "volt_cartes_gagnees"("user_id", "carte_id");
CREATE INDEX "volt_cartes_gagnees_user_id_venue_id_idx" ON "volt_cartes_gagnees"("user_id", "venue_id");
ALTER TABLE "volt_cartes_gagnees" ADD CONSTRAINT "volt_cartes_gagnees_user_id_fkey"
  FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
-- Le club ne supprime pas une carte gagnée, il l'archive (le service y
-- veille) ; la cascade ne sert qu'à la suppression du club entier.
ALTER TABLE "volt_cartes_gagnees" ADD CONSTRAINT "volt_cartes_gagnees_carte_id_fkey"
  FOREIGN KEY ("carte_id") REFERENCES "volt_cartes"("id") ON DELETE CASCADE ON UPDATE CASCADE;
