import type { PrismaService } from '../../database/prisma.service';

/**
 * LES LIEUX D'ESSAI — UN RÉGLAGE PAR LIEU (22/12/2026, 1.7.184).
 *
 * Rien de ce qui se commande dans un lieu d'essai ne compte : ni par Flaix
 * (`flaix/ventes-flaix.ts`), ni par BreakEat (`perimetreCa`), quel que soit le
 * compte.
 *
 * Avant le 22/12, ces lieux étaient reconnus à leur NOM, écrit ici
 * (« Marie-Marvingt », « Le Mans FC », « Marcel-Michelin », Rémi le 14/12).
 * Deux défauts, relevés par Rémi : « Les Tigres de miami », un essai, n'y
 * était pas et comptait ; et retirer un nom le jour où le lieu passe en réel
 * aurait fait compter d'un coup toutes ses commandes de test.
 *
 * Désormais `Venue.lieuDEssai`, posé par le super admin dans le back-office,
 * et `Venue.essaiJusquAu` : renseignée, seules les commandes passées AVANT
 * cette date sont écartées — le lieu « passe en réel » ce jour-là sans que
 * ses tests reviennent dans les chiffres.
 */
export interface EssaiLieu {
  venueId: string;
  /** Les commandes passées avant cette date sont écartées ; null = toutes. */
  jusquAu: Date | null;
}

/** Une commande passée à `quand` dans ce lieu d'essai est-elle écartée ? */
export function estUnEssai(essai: Pick<EssaiLieu, 'jusquAu'>, quand: Date): boolean {
  return essai.jusquAu === null || quand.getTime() < essai.jusquAu.getTime();
}

/** Les lieux d'essai de la base, avec leur identifiant chez Flaix. */
export async function lireLieuxDEssai(
  prisma: PrismaService,
): Promise<(EssaiLieu & { flaixVenueId: string | null })[]> {
  const lieux = await prisma.venue.findMany({
    where: { lieuDEssai: true },
    select: { id: true, flaixVenueId: true, essaiJusquAu: true },
  });
  return (lieux ?? []).map((l) => ({ venueId: l.id, flaixVenueId: l.flaixVenueId, jusquAu: l.essaiJusquAu }));
}

/** Les seuls lieux et leur date, pour `perimetreCa`. */
export async function essaisDesLieux(prisma: PrismaService): Promise<EssaiLieu[]> {
  return (await lireLieuxDEssai(prisma)).map(({ venueId, jusquAu }) => ({ venueId, jusquAu }));
}
