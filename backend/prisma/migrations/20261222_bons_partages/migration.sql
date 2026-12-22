-- LE BON ENVOYÉ À UN PROCHE (22/12/2026, 1.7.180).
--
-- Le client envoie un lien vers sa commande à celui qui va la chercher. Une
-- ligne par commande partagée : le code secret du lien, le numéro, le lieu, le
-- point de retrait et les articles, figés à l'envoi — jamais de nom, d'e-mail,
-- de téléphone ni de prix.
--
-- LES CLÉS VERS NOS TABLES SONT EN UUID (`users.id`, `orders.id`) : une clé TEXT
-- vers une colonne UUID a arrêté la production du 23 au 25/10 (INC-2026-003).
-- Le jeton Flaix est l'identifiant d'un système extérieur : TEXT, comme
-- `suivis_commandes_flaix.jeton` qu'il désigne.
--
-- Table neuve : aucune ligne existante n'est touchée.
CREATE TABLE "bons_partages" (
    "code"             TEXT         NOT NULL,
    "user_id"          UUID         NOT NULL,
    "order_id"         UUID,
    "jeton_flaix"      TEXT,
    "numero"           TEXT         NOT NULL,
    "lieu"             TEXT,
    "point_de_retrait" TEXT,
    "articles"         JSONB        NOT NULL DEFAULT '[]',
    "passee_le"        TIMESTAMP(3) NOT NULL,
    "created_at"       TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "bons_partages_pkey" PRIMARY KEY ("code"),
    -- Une commande BreakEat OU une commande Flaix, jamais les deux, jamais aucune.
    CONSTRAINT "bons_partages_une_commande" CHECK (("order_id" IS NULL) <> ("jeton_flaix" IS NULL))
);

CREATE UNIQUE INDEX "bons_partages_order_id_key" ON "bons_partages"("order_id");
CREATE UNIQUE INDEX "bons_partages_jeton_flaix_key" ON "bons_partages"("jeton_flaix");
CREATE INDEX "bons_partages_user_id_idx" ON "bons_partages"("user_id");

ALTER TABLE "bons_partages"
  ADD CONSTRAINT "bons_partages_user_id_fkey"
  FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "bons_partages"
  ADD CONSTRAINT "bons_partages_order_id_fkey"
  FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "bons_partages"
  ADD CONSTRAINT "bons_partages_jeton_flaix_fkey"
  FOREIGN KEY ("jeton_flaix") REFERENCES "suivis_commandes_flaix"("jeton") ON DELETE CASCADE ON UPDATE CASCADE;
