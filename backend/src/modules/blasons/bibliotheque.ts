import type { Logger } from '@nestjs/common';
import { EventStatus } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { equipesDuNom, trouverBlason, type BlasonConnu } from '../events/blasons';

/**
 * La bibliothèque des blasons, lue en base (29/11/2026). Une fonction et non un
 * service injecté : l'import Flaix et la création d'un événement la lisent sans
 * qu'on touche à leurs constructeurs (le banc d'essai d'intégration les
 * construit à la main).
 */
export async function lireBibliotheque(prisma: PrismaService): Promise<BlasonConnu[]> {
  return prisma.blasonClub.findMany({ select: { nom: true, alias: true, logoUrl: true, ligue: true } });
}

/**
 * Pose le blason sur les matchs À VENIR qui n'en ont pas. L'adversaire est
 * celui du match, ou, à défaut, celui que lit son nom (« Gap vs Rouen »).
 * N'écrase JAMAIS un blason déjà posé. Rend le nombre de matchs complétés.
 *
 * Une fonction (30/11/2026), pour la même raison que `lireBibliotheque` :
 * l'enregistrement d'un blason ET celui du sport ou de la ligue d'un club
 * l'appellent. Ne lève jamais : une erreur est dite dans le journal.
 */
export async function completerLesBlasons(
  prisma: PrismaService,
  logger?: Pick<Logger, 'log' | 'error'>,
  maintenant: Date = new Date(),
): Promise<number> {
  try {
    const bibliotheque = await lireBibliotheque(prisma);
    if (bibliotheque.length === 0) return 0;
    const matchs = await prisma.event.findMany({
      where: {
        endAt: { gt: maintenant },
        isPermanentContainer: false,
        opponentLogoUrl: null,
        status: { notIn: [EventStatus.ENDED, EventStatus.CANCELLED] },
      },
      select: {
        id: true,
        name: true,
        opponentName: true,
        venue: { select: { name: true } },
        organization: { select: { name: true, sport: true, ligue: true } },
      },
    });
    let appliques = 0;
    for (const m of matchs) {
      const domicile = [m.venue?.name, m.organization?.name];
      const equipes = equipesDuNom(m.name, domicile);
      const adversaire = m.opponentName ?? equipes?.adversaire ?? null;
      // L'hôte d'abord (lu dans le nom), puis le club et le lieu ; la ligue et
      // le sport SAISIS pour le club passent avant (30/11/2026).
      const logo = trouverBlason(adversaire, bibliotheque, [equipes?.hote, m.organization?.name, m.venue?.name], {
        sport: m.organization?.sport,
        ligue: m.organization?.ligue,
      });
      if (!logo) continue;
      // CONDITIONNELLE (audit Codex du 01/12/2026) : un blason posé à la main
      // entre la lecture et l'écriture n'est jamais remplacé.
      const ecrit = await prisma.event.updateMany({
        where: { id: m.id, opponentLogoUrl: null },
        data: { opponentLogoUrl: logo, ...(m.opponentName ? {} : { opponentName: adversaire }) },
      });
      appliques += ecrit.count;
    }
    if (appliques > 0) logger?.log(`Blasons : ${appliques} match(s) complété(s)`);
    return appliques;
  } catch (e: unknown) {
    logger?.error(`Blasons : matchs non complétés (${String(e)})`);
    return 0;
  }
}
