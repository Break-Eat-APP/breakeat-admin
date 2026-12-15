-- « Ta commande est prête, 8 min en avance » (Rémi, 15/12/2026).
-- Quatre colonnes nullables sur le suivi d'une commande Flaix, aucune clé :
--  - retrait_prevu   : l'heure de retrait promise à la commande (liste Flaix) ;
--  - retrait_affiche : la dernière heure affichée par Flaix AVANT « prête » ;
--  - prete_le        : quand notre serveur a vu « prête » ;
--  - avance_minutes  : l'avance calculée à ce moment (null = rien à dire).
-- Purement additive : les lignes existantes gardent NULL, rien n'est réécrit.
ALTER TABLE "suivis_commandes_flaix"
  ADD COLUMN "retrait_prevu"   TIMESTAMP(3),
  ADD COLUMN "retrait_affiche" TIMESTAMP(3),
  ADD COLUMN "prete_le"        TIMESTAMP(3),
  ADD COLUMN "avance_minutes"  INTEGER;
