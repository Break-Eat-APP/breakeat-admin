-- REWARDS — LES ÉCLAIRS D'UN LIEU (05/12/2026, ADR-0021).
--
-- Les Éclairs se gagnent sur le total TTC d'une commande Flaix, quand
-- l'opérateur Flaix la marque « remise ». Un plan par lieu, un portefeuille
-- par client, par lieu et par saison, un journal immuable, et une ligne par
-- commande pour qu'elle ne crédite qu'une fois.
--
-- LES CLÉS VERS NOS TABLES SONT EN UUID (`users.id`, `venues.id`) : une clé
-- TEXT vers une colonne UUID a arrêté la production du 23 au 25/10
-- (INC-2026-003). Le jeton est un identifiant Flaix : TEXT, comme
-- `suivis_commandes_flaix.jeton`.
--
-- Une colonne nullable ajoutée, quatre tables neuves : aucune ligne existante
-- n'est réécrite. Aucun lieu n'a de plan à la naissance : rien ne change pour
-- les clients tant qu'un club n'ouvre pas le sien.

ALTER TABLE "suivis_commandes_flaix" ADD COLUMN "total_ttc_centimes" INTEGER;

CREATE TABLE "rewards_programmes" (
    "id"               UUID         NOT NULL,
    "venue_id"         UUID         NOT NULL,
    "nom"              TEXT         NOT NULL DEFAULT 'Rewards',
    "eclairs_par_euro" INTEGER      NOT NULL DEFAULT 10,
    "ouvert_le"        TIMESTAMP(3),
    "created_at"       TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at"       TIMESTAMP(3) NOT NULL,
    CONSTRAINT "rewards_programmes_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "rewards_programmes_bareme" CHECK ("eclairs_par_euro" BETWEEN 1 AND 1000),
    CONSTRAINT "rewards_programmes_nom" CHECK (char_length("nom") BETWEEN 1 AND 40)
);
CREATE UNIQUE INDEX "rewards_programmes_venue_id_key" ON "rewards_programmes"("venue_id");

CREATE TABLE "rewards_portefeuilles" (
    "id"         UUID         NOT NULL,
    "user_id"    UUID         NOT NULL,
    "venue_id"   UUID         NOT NULL,
    "saison"     TEXT         NOT NULL,
    "eclairs"    INTEGER      NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "rewards_portefeuilles_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "rewards_portefeuilles_user_id_venue_id_saison_key"
  ON "rewards_portefeuilles"("user_id", "venue_id", "saison");
CREATE INDEX "rewards_portefeuilles_venue_id_idx" ON "rewards_portefeuilles"("venue_id");

CREATE TABLE "rewards_mouvements" (
    "id"                   UUID         NOT NULL,
    "portefeuille_id"      UUID         NOT NULL,
    "type"                 TEXT         NOT NULL,
    "eclairs"              INTEGER      NOT NULL,
    "solde_apres"          INTEGER      NOT NULL,
    "numero"               TEXT,
    "montant_ttc_centimes" INTEGER,
    "motif"                TEXT,
    "created_at"           TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "rewards_mouvements_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "rewards_mouvements_type" CHECK ("type" IN ('GAIN', 'ANNULATION', 'CORRECTION'))
);
CREATE INDEX "rewards_mouvements_portefeuille_id_created_at_idx"
  ON "rewards_mouvements"("portefeuille_id", "created_at");

CREATE TABLE "rewards_credits_commandes" (
    "jeton"           TEXT         NOT NULL,
    "etat"            TEXT         NOT NULL,
    "raison"          TEXT,
    "portefeuille_id" UUID,
    "eclairs"         INTEGER      NOT NULL DEFAULT 0,
    "created_at"      TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at"      TIMESTAMP(3) NOT NULL,
    CONSTRAINT "rewards_credits_commandes_pkey" PRIMARY KEY ("jeton"),
    CONSTRAINT "rewards_credits_commandes_etat" CHECK ("etat" IN ('CREDITEE', 'ANNULEE', 'IGNOREE'))
);
CREATE INDEX "rewards_credits_commandes_etat_idx" ON "rewards_credits_commandes"("etat");
CREATE INDEX "rewards_credits_commandes_portefeuille_id_idx" ON "rewards_credits_commandes"("portefeuille_id");

ALTER TABLE "rewards_programmes"
  ADD CONSTRAINT "rewards_programmes_venue_id_fkey"
  FOREIGN KEY ("venue_id") REFERENCES "venues"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "rewards_portefeuilles"
  ADD CONSTRAINT "rewards_portefeuilles_user_id_fkey"
  FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "rewards_portefeuilles"
  ADD CONSTRAINT "rewards_portefeuilles_venue_id_fkey"
  FOREIGN KEY ("venue_id") REFERENCES "venues"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "rewards_mouvements"
  ADD CONSTRAINT "rewards_mouvements_portefeuille_id_fkey"
  FOREIGN KEY ("portefeuille_id") REFERENCES "rewards_portefeuilles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "rewards_credits_commandes"
  ADD CONSTRAINT "rewards_credits_commandes_jeton_fkey"
  FOREIGN KEY ("jeton") REFERENCES "suivis_commandes_flaix"("jeton") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "rewards_credits_commandes"
  ADD CONSTRAINT "rewards_credits_commandes_portefeuille_id_fkey"
  FOREIGN KEY ("portefeuille_id") REFERENCES "rewards_portefeuilles"("id") ON DELETE SET NULL ON UPDATE CASCADE;
