import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { CARTES_PAR_NIVEAU_MAX, DEFIS_MAX, NIVEAUX_MAX, NOMS_BRIQUES, RARETES } from '../regles-volt-club';

/** Une carte de joueur, saisie par le club (VOLT CLUB, ADR-0027). */
export class CarteSaisieDto {
  @IsString()
  @MinLength(1)
  @MaxLength(60)
  nom!: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(999)
  numero?: number | null;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  poste?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  @Matches(/^https:\/\/\S+$/, { message: 'L’image d’une carte doit être une adresse https.' })
  imageUrl?: string | null;

  @IsIn(RARETES as unknown as string[])
  rarete!: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(10_000)
  ordre?: number;
}

/** Une mission d'un défi (« niveau » dans le code) : une brique, un objectif, les cartes qu'elle donne. */
export class NiveauSaisiDto {
  @IsIn(NOMS_BRIQUES as string[])
  brique!: string;

  @IsInt()
  @Min(1)
  @Max(1_000_000)
  seuil!: number;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(CARTES_PAR_NIVEAU_MAX)
  @IsUUID('all', { each: true })
  carteIds!: string[];
}

export class DefiSaisiDto {
  @IsString()
  @MinLength(1)
  @MaxLength(60)
  nom!: string;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(NIVEAUX_MAX)
  @ValidateNested({ each: true })
  @Type(() => NiveauSaisiDto)
  niveaux!: NiveauSaisiDto[];
}

/** Tous les défis de la saison, d'un coup : la console envoie la liste entière. */
export class ReglerDefisDto {
  @IsArray()
  @ArrayMaxSize(DEFIS_MAX)
  @ValidateNested({ each: true })
  @Type(() => DefiSaisiDto)
  defis!: DefiSaisiDto[];
}

/** Ce que le club rend, en Éclairs, pour une carte revendue (0 : il ne la reprend pas). */
export class ReglerReventeDto {
  @IsInt()
  @Min(0)
  @Max(100_000)
  commune!: number;

  @IsInt()
  @Min(0)
  @Max(100_000)
  rare!: number;

  @IsInt()
  @Min(0)
  @Max(100_000)
  legendaire!: number;
}
