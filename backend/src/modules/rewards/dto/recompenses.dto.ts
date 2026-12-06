import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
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

/** Un produit au choix d'un palier. */
export class ProduitSaisiDto {
  @IsString()
  @MinLength(1)
  @MaxLength(60)
  nom!: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  @Matches(/^https:\/\/\S+$/, { message: 'L’image d’un produit doit être une adresse https.' })
  imageUrl?: string | null;
}

/** Un palier : un total d'Éclairs, un nom, une couleur, des produits au choix. */
export class PalierSaisiDto {
  @IsInt()
  @Min(1)
  @Max(1_000_000)
  eclairs!: number;

  @IsString()
  @MinLength(1)
  @MaxLength(40)
  nom!: string;

  @IsOptional()
  @IsString()
  @Matches(/^#[0-9A-Fa-f]{6}$/, { message: 'Une couleur s’écrit #RRGGBB.' })
  couleur?: string | null;

  /** Le blason du palier, déposé par le club (06/12/2026). */
  @IsOptional()
  @IsString()
  @MaxLength(500)
  @Matches(/^https:\/\/\S+$/, { message: 'L’image d’un blason doit être une adresse https.' })
  blasonUrl?: string | null;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(6)
  @ValidateNested({ each: true })
  @Type(() => ProduitSaisiDto)
  produits!: ProduitSaisiDto[];
}

/** Tous les paliers d'un lieu, d'un coup : la console envoie la liste entière. */
export class ReglerPaliersDto {
  @IsArray()
  @ArrayMaxSize(12)
  @ValidateNested({ each: true })
  @Type(() => PalierSaisiDto)
  paliers!: PalierSaisiDto[];
}

/** « Utiliser » : le produit choisi dans un palier. */
export class UtiliserDto {
  @IsUUID()
  produitId!: string;
}

/** Ce que l'opératrice a scanné (QR code) ou tapé (code de secours). */
export class LireRecompenseDto {
  @IsOptional()
  @IsUUID()
  u?: string;

  @IsOptional()
  @IsInt()
  t?: number;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  s?: string;

  @IsOptional()
  @IsString()
  @MaxLength(16)
  code?: string;
}

export class RefuserRecompenseDto {
  @IsOptional()
  @IsString()
  @MaxLength(200)
  motif?: string;
}
