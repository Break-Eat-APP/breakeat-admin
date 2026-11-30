import {
  IsBoolean,
  IsString,
  IsNotEmpty,
  IsUUID,
  IsDateString,
  IsOptional,
  IsObject,
  MinLength,
  MaxLength,
} from 'class-validator';
import { Transform } from 'class-transformer';

export class CreateEventDto {
  @IsUUID()
  venueId!: string;

  /**
   * Le nom est NETTOYÉ avant d'être validé : « Marseille vs Lens  » et le même
   * sans l'espace final seraient deux noms pour le même match, et « ␣␣ »
   * passerait la longueur minimale tout en n'affichant rien dans l'app.
   */
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty({ message: 'Donne un nom à l’événement.' })
  @MinLength(2, { message: 'Le nom de l’événement doit faire au moins 2 caractères.' })
  @MaxLength(150, { message: 'Le nom de l’événement ne peut pas dépasser 150 caractères.' })
  name!: string;

  @IsDateString()
  startAt!: string;

  @IsDateString()
  endAt!: string;

  /** Initial feature flags configuration — defaults to empty object. */
  @IsObject()
  @IsOptional()
  activeFeatureFlags?: Record<string, unknown>;

  /*
   * TOUT EN UNE FOIS (28/11/2026, demande de Rémi) : le lien de commande Flaix,
   * l'adversaire, son blason et l'affiche se donnent dès la création, au lieu
   * d'un second passage sur la fiche. Mêmes bornes et mêmes contrôles que la
   * fiche (`definir-liens-commande-flaix.dto.ts`, `EventsService.champsAffichage`).
   */
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  flaixOrderUrl?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  opponentName?: string;

  /** « Coupe de France », « Ligue Europa »… — lue dans le nom si absente (30/11/2026). */
  @IsOptional()
  @IsString()
  @MaxLength(200)
  competition?: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  opponentLogoUrl?: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  posterUrl?: string;

  /** « Click & Collect indisponible » pour cet événement (28/11/2026). */
  @IsOptional()
  @IsBoolean()
  clickCollectIndisponible?: boolean;
}
