import { ArrayMaxSize, IsArray, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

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
}
