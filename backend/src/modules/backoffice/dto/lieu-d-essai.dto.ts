import { IsBoolean, IsDateString, IsOptional, ValidateIf } from 'class-validator';

/**
 * Le réglage « lieu d'essai » d'un lieu (22/12/2026, Rémi).
 *
 *  · `lieuDEssai: true`, sans date : rien de ce qui s'y commande ne compte ;
 *  · `lieuDEssai: true` + `essaiJusquAu` : le lieu est passé en réel à cette
 *    date — ses commandes d'avant restent dehors, les suivantes comptent ;
 *  · `lieuDEssai: false` : un vrai lieu depuis toujours — TOUTES ses commandes
 *    comptent, celles de test comprises (la date est alors effacée).
 */
export class LieuDEssaiDto {
  @IsBoolean()
  lieuDEssai!: boolean;

  @IsOptional()
  @ValidateIf((_, v) => v !== null)
  @IsDateString()
  essaiJusquAu?: string | null;
}
