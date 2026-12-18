-- LA FRAÎCHEUR DE LA SYNCHRONISATION DU CALENDRIER FLAIX (18/12/2026, audit
-- Codex, accord de Rémi). Le club voit, dans « Événements & configuration »,
-- quand Flaix a été lu pour la dernière fois et la dernière erreur.
-- Rien de destructif : trois colonnes facultatives, rien de réécrit.
ALTER TABLE "venues" ADD COLUMN "flaix_flux_lu_le" TIMESTAMP(3);
ALTER TABLE "venues" ADD COLUMN "flaix_flux_erreur" TEXT;
ALTER TABLE "venues" ADD COLUMN "flaix_flux_erreur_le" TIMESTAMP(3);
