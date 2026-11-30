-- LE RATTRAPAGE DES LIVE ACTIVITIES FLAIX parcourt les activités actives
-- page après page, par identifiant (1.7.99). Revue Codex du 30/11/2026 : un
-- index dédié, pour que ce parcours reste court quand elles se comptent par
-- milliers. Table petite aujourd'hui : création ordinaire, sans verrou long.
CREATE INDEX "live_activities_flaix_status_id_idx" ON "live_activities_flaix"("status", "id");
