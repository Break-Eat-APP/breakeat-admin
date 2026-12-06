-- LE PROFIL DU CLIENT : AVATAR, GENRE, ANNÉE DE NAISSANCE (06/12/2026).
--
-- Demande de Rémi : un avatar au choix (images livrées avec l'app), et à la
-- première connexion, le genre et l'âge. Tout est FACULTATIF : colonnes
-- nulles, rien ne change pour les comptes existants. Effacées à la
-- suppression du compte (`auth.service.ts`, `supprimerMonCompte`).
--
-- avatar_id          : identifiant stable d'une image de l'app (`supporter`…).
-- genre              : FEMME, HOMME, AUTRE ou NON_DIT (préfère ne pas répondre).
-- annee_naissance    : l'année seulement ; plausible (1900 → 2100).
-- profil_complete_le : la feuille de bienvenue a été remplie ou passée.
CREATE TYPE "genre_client" AS ENUM ('FEMME', 'HOMME', 'AUTRE', 'NON_DIT');

ALTER TABLE "users" ADD COLUMN "avatar_id" TEXT;
ALTER TABLE "users" ADD COLUMN "genre" "genre_client";
ALTER TABLE "users" ADD COLUMN "annee_naissance" INTEGER;
ALTER TABLE "users" ADD COLUMN "profil_complete_le" TIMESTAMP(3);

ALTER TABLE "users" ADD CONSTRAINT "users_avatar_id_court" CHECK ("avatar_id" IS NULL OR char_length("avatar_id") BETWEEN 1 AND 40);
ALTER TABLE "users" ADD CONSTRAINT "users_annee_naissance_plausible" CHECK ("annee_naissance" IS NULL OR "annee_naissance" BETWEEN 1900 AND 2100);
