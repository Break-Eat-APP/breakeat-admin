import { IsOptional, IsString, IsUrl, MinLength, MaxLength, Matches } from 'class-validator';
import { Transform } from 'class-transformer';

/**
 * Body for POST /api/v1/backoffice/organizations
 *
 * The SUPER_ADMIN provisions a new organisation shell from the back office.
 * Unlike the dashboard endpoint, NO membership is created for the caller — the
 * platform admin invites the real ORG_ADMIN afterwards via the org endpoints.
 */
export class CreateBackofficeOrgDto {
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(50)
  @Matches(/^[a-z0-9-]+$/, {
    message: 'Slug must contain only lowercase letters, numbers and hyphens',
  })
  slug!: string;

  /**
   * Le logo du club, dès la création (28/11/2026) : « tout en une fois ». Même
   * contrôle que la modification (`update-backoffice-org.dto.ts`).
   */
  @IsOptional()
  @Transform(({ value }) => (value === '' ? undefined : value))
  @IsUrl({}, { message: 'logoUrl doit être une URL valide (https://...)' })
  @MaxLength(1000)
  logoUrl?: string;

  /** Le sport du club (30/11/2026) : « Football », « Hockey sur glace »… Vide = effacé. */
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() || null : value))
  @IsString()
  @MaxLength(40)
  sport?: string | null;

  /** Sa ligue, son niveau (30/11/2026) : « Ligue 1 », « Ligue Magnus »… Vide = effacée. */
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() || null : value))
  @IsString()
  @MaxLength(60)
  ligue?: string | null;
}
