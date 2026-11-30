import { CanActivate, ExecutionContext, HttpException, HttpStatus, Injectable } from '@nestjs/common';
import type { Request } from 'express';
import { PrismaService } from '../../database/prisma.service';
import { requireOrgAccess, MANAGE_ROLES } from '../../common/helpers/require-org-access';
import type { JwtPayload } from '../auth/strategies/jwt.strategy';

/** Dépôts au plus par compte et par fenêtre (par instance du serveur). */
export const DEPOTS_PAR_FENETRE = 30;
export const FENETRE_DEPOTS_MS = 10 * 60_000;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * LES DROITS AVANT LE FICHIER (audit Codex du 01/12/2026, P1).
 *
 * Le rôle était vérifié dans le service, donc APRÈS que l'intercepteur avait
 * lu les 5 Mo du fichier en mémoire : n'importe quel compte connecté pouvait
 * faire allouer ce tampon avant de recevoir son refus. Un garde s'exécute
 * AVANT les intercepteurs dans Nest : le fichier n'est lu que pour un
 * gestionnaire du club (ou le super admin, rôle relu en base).
 *
 * Et une limite PAR COMPTE (30 dépôts par 10 minutes) : la limite par IP est
 * volontairement très haute (tout un stade partage une adresse).
 */
@Injectable()
export class GestionnaireDuClubGuard implements CanActivate {
  private readonly depots = new Map<string, number[]>();

  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<Request & { user?: JwtPayload }>();
    const userId = req.user?.sub;
    const orgId = String(req.params?.orgId ?? '');
    if (!userId || !UUID.test(orgId)) return false;
    await requireOrgAccess(this.prisma, userId, orgId, MANAGE_ROLES);
    this.compter(userId, Date.now());
    return true;
  }

  /** Lève un 429 au-delà de la limite ; sinon, compte ce dépôt. */
  compter(userId: string, maintenant: number): void {
    const recents = (this.depots.get(userId) ?? []).filter((t) => maintenant - t < FENETRE_DEPOTS_MS);
    if (recents.length >= DEPOTS_PAR_FENETRE) {
      throw new HttpException('Trop de dépôts d’images : réessaie dans quelques minutes.', HttpStatus.TOO_MANY_REQUESTS);
    }
    recents.push(maintenant);
    if (this.depots.size > 10_000) this.depots.clear();
    this.depots.set(userId, recents);
  }
}
