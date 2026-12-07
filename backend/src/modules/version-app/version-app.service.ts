import { BadRequestException, Injectable } from '@nestjs/common';
import { FlagScope } from '@prisma/client';
import { AppSettingsService } from '../app-settings/app-settings.service';
import { CLE_REGLAGE, decisionVersion, lireReglage, validerReglage, type ReglageVersions } from './regles-version-app';

/** La décision se relit au plus toutes les 30 s : un stade qui ouvre l'app d'un coup ne fait pas une requête en base par téléphone. */
const DUREE_CACHE_MS = 30_000;

/**
 * Le réglage vit dans `app_settings` (clé `version_app`, portée GLOBALE) :
 * pas de table de plus, pas de migration. Le back-office (SUPER_ADMIN) le
 * règle ; l'app le lit sans être connectée.
 */
@Injectable()
export class VersionAppService {
  private cache: { reglage: ReglageVersions; jusqua: number } | null = null;

  constructor(private readonly reglages: AppSettingsService) {}

  /** `frais` : relu en base (le back-office veut voir ce qui est enregistré). */
  async reglage(maintenant = Date.now(), frais = false): Promise<ReglageVersions> {
    if (!frais && this.cache && this.cache.jusqua > maintenant) return this.cache.reglage;
    const reglage = lireReglage(await this.reglages.get(CLE_REGLAGE));
    this.cache = { reglage, jusqua: maintenant + DUREE_CACHE_MS };
    return reglage;
  }

  async decision(plateforme: unknown, version: unknown) {
    return decisionVersion(await this.reglage(), plateforme, version);
  }

  async regler(entree: unknown): Promise<ReglageVersions> {
    const v = validerReglage(entree);
    if (!v.ok) throw new BadRequestException(v.erreur);
    await this.reglages.set({ key: CLE_REGLAGE, scope: FlagScope.GLOBAL, value: v.reglage });
    this.cache = null;
    return v.reglage;
  }
}
