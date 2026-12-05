import { IsBoolean, IsInt, IsOptional, IsString, Max, MaxLength, Min, MinLength } from 'class-validator';

/** Le réglage du plan Rewards d'un lieu, depuis la console du club. */
export class ReglerProgrammeDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(40)
  nom?: string;

  /** Éclairs gagnés par euro TTC dépensé. La base borne aussi (1 à 1000). */
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(1000)
  eclairsParEuro?: number;

  @IsOptional()
  @IsBoolean()
  ouvert?: boolean;
}
