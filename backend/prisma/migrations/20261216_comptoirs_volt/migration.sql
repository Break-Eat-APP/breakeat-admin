-- VOLT (16/12/2026, demande de Rémi) : LE TÉLÉPHONE DU COMPTOIR.
-- Les équipes des buvettes travaillent dans Flaix, sans compte BreakEat. Un
-- téléphone est autorisé UNE fois par le club (QR « comptoir » montré dans la
-- console, valable 30 minutes) ; ensuite il valide les Éclairs d'un lieu en un
-- toucher, sans connexion. Le scan de la carte VOLT décompte directement : son
-- QR change toutes les 30 secondes (clé par client, comme les récompenses).
-- Rien de destructif : une table neuve, des colonnes facultatives.
-- Clés en UUID (CLAUDE.md § 5).

-- Le QR « comptoir » du lieu : seule son empreinte est gardée.
ALTER TABLE "rewards_programmes" ADD COLUMN "appairage_hash" TEXT;
ALTER TABLE "rewards_programmes" ADD COLUMN "appairage_expire_le" TIMESTAMP(3);

-- Les téléphones autorisés. Seule l'empreinte du jeton est gardée ; un
-- téléphone retiré garde sa ligne (les remises passées le citent).
CREATE TABLE "rewards_comptoirs" (
    "id"               UUID         NOT NULL,
    "venue_id"         UUID         NOT NULL,
    "nom"              TEXT         NOT NULL,
    "jeton_hash"       TEXT         NOT NULL,
    "created_at"       TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "dernier_usage_le" TIMESTAMP(3),
    "retire_le"        TIMESTAMP(3),
    CONSTRAINT "rewards_comptoirs_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "rewards_comptoirs_jeton_hash_key" ON "rewards_comptoirs"("jeton_hash");
CREATE INDEX "rewards_comptoirs_venue_id_idx" ON "rewards_comptoirs"("venue_id");
ALTER TABLE "rewards_comptoirs" ADD CONSTRAINT "rewards_comptoirs_venue_id_fkey"
  FOREIGN KEY ("venue_id") REFERENCES "venues"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Qui a remis : un compte (l'app opérateur) OU un téléphone du comptoir.
-- `cle_comptoir` : un double appui sur le même produit ne débite qu'une fois.
ALTER TABLE "rewards_utilisations" ADD COLUMN "remise_par_comptoir_id" UUID;
ALTER TABLE "rewards_utilisations" ADD COLUMN "cle_comptoir" TEXT;
CREATE UNIQUE INDEX "rewards_utilisations_cle_comptoir_key" ON "rewards_utilisations"("cle_comptoir");
ALTER TABLE "rewards_utilisations" ADD CONSTRAINT "rewards_utilisations_remise_par_comptoir_id_fkey"
  FOREIGN KEY ("remise_par_comptoir_id") REFERENCES "rewards_comptoirs"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- La clé du QR tournant de la carte VOLT, posée avec la première carte lue.
ALTER TABLE "users" ADD COLUMN "carte_secret" TEXT;
