import { PrismaService } from '../../database/prisma.service';
import type { BlasonConnu } from '../events/blasons';

/**
 * La bibliothèque des blasons, lue en base (29/11/2026). Une fonction et non un
 * service injecté : l'import Flaix et la création d'un événement la lisent sans
 * qu'on touche à leurs constructeurs (le banc d'essai d'intégration les
 * construit à la main).
 */
export async function lireBibliotheque(prisma: PrismaService): Promise<BlasonConnu[]> {
  return prisma.blasonClub.findMany({ select: { nom: true, alias: true, logoUrl: true, ligue: true } });
}
