import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
  ValidateNested,
} from 'class-validator';

/** Un club adverse de la bibliothèque des blasons (29/11/2026). */
export class BlasonDto {
  @IsString()
  @MinLength(2)
  @MaxLength(60)
  nom!: string;

  /** Les autres façons d'écrire son nom (« Dragons de Rouen »). */
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @IsString({ each: true })
  @MaxLength(60, { each: true })
  alias?: string[];

  /** L'adresse du logo : mêmes règles qu'un blason saisi sur un match. */
  @IsString()
  @MaxLength(1000)
  logoUrl!: string;

  /** « Ligue 1 », « Ligue Magnus »… (facultatif). */
  @IsOptional()
  @IsString()
  @MaxLength(60)
  ligue?: string;
}

/**
 * L'IMPORT D'UNE LISTE (29/11/2026) : toute une ligue d'un coup. Un club déjà
 * présent (même nom) est MIS À JOUR, pas refusé : on peut recoller la liste.
 */
export class ImporterBlasonsDto {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(200)
  @ValidateNested({ each: true })
  @Type(() => BlasonDto)
  clubs!: BlasonDto[];
}

/** La modification : tout est facultatif. */
export class ModifierBlasonDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(60)
  nom?: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @IsString({ each: true })
  @MaxLength(60, { each: true })
  alias?: string[];

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  logoUrl?: string;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  ligue?: string;
}
