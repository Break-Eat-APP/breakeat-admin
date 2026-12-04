import type { PrismaService } from '../../database/prisma.service';

/**
 * LE NOM DE NOTRE LIEU POUR UNE COMMANDE FLAIX (04/12/2026).
 *
 * Rémi : « Commande n° 1010 chez Buvette J » ne parle pas au spectateur ;
 * « chez Le Dôme de Marseille », « chez Le Mans FC », si. Et un avis doit
 * dire le lieu ET le point de retrait.
 *
 * Une commande Flaix ne porte pas notre lieu : elle porte le match et le lieu
 * CHEZ FLAIX. On les rattache comme pour les avis (`stats.service.ts`) :
 *  1. par le match importé (`Event.flaixEventId`) — le plus sûr ;
 *  2. à défaut, par le lieu Flaix (`Venue.flaixVenueId`).
 * Si un repère mène à DEUX noms différents (un même lieu Flaix posé sur deux
 * de nos lieux), on ne choisit pas : `null`, et l'appelant se passe du nom.
 */
export interface ReperesFlaix {
  evenementFlaix: string | null;
  lieuFlaix: string | null;
}

type MatchLu = { flaixEventId: string | null; venue: { name: string } };
type LieuLu = { flaixVenueId: string | null; name: string };

/** Partie pure : à partir de ce que la base a rendu, le nom de chaque commande. */
export function construireNomsDesLieux(
  matchs: MatchLu[],
  lieux: LieuLu[],
): (r: ReperesFlaix) => string | null {
  const parMatch = new Map<string, Set<string>>();
  for (const m of matchs) {
    if (!m.flaixEventId) continue;
    parMatch.set(m.flaixEventId, (parMatch.get(m.flaixEventId) ?? new Set()).add(m.venue.name));
  }
  const parLieu = new Map<string, Set<string>>();
  for (const l of lieux) {
    if (!l.flaixVenueId) continue;
    parLieu.set(l.flaixVenueId, (parLieu.get(l.flaixVenueId) ?? new Set()).add(l.name));
  }
  const seul = (noms: Set<string> | undefined): string | null =>
    noms && noms.size === 1 ? [...noms][0] : null;

  return (r) => {
    const duMatch = r.evenementFlaix ? parMatch.get(r.evenementFlaix) : undefined;
    // Un match connu tranche, même ambigu : on ne retombe pas sur le lieu.
    if (duMatch) return seul(duMatch);
    return r.lieuFlaix ? seul(parLieu.get(r.lieuFlaix)) : null;
  };
}

/**
 * Le texte de « Note ta commande » : « Commande n° 1010 chez Le Dôme de
 * Marseille : dis-nous comment ça s'est passé. » Sans lieu connu, la buvette
 * (comme avant) ; sans rien, le numéro seul.
 */
export function texteRelanceNote(numero: string, lieu: string | null, pointDeRetrait: string | null): string {
  const chez = lieu ?? pointDeRetrait;
  return `Commande n° ${numero}` + (chez ? ` chez ${chez}` : '') + ' : dis-nous comment ça s’est passé.';
}

/** Lit en deux requêtes les noms de lieux de toutes les commandes données. */
export async function nomsDesLieuxFlaix(
  prisma: PrismaService,
  reperes: ReperesFlaix[],
): Promise<(r: ReperesFlaix) => string | null> {
  const idsMatchs = [...new Set(reperes.map((r) => r.evenementFlaix).filter((x): x is string => !!x))];
  const idsLieux = [...new Set(reperes.map((r) => r.lieuFlaix).filter((x): x is string => !!x))];
  const [matchs, lieux] = await Promise.all([
    idsMatchs.length
      ? prisma.event.findMany({
          where: { flaixEventId: { in: idsMatchs } },
          select: { flaixEventId: true, venue: { select: { name: true } } },
        })
      : Promise.resolve([] as MatchLu[]),
    idsLieux.length
      ? prisma.venue.findMany({
          where: { flaixVenueId: { in: idsLieux } },
          select: { flaixVenueId: true, name: true },
        })
      : Promise.resolve([] as LieuLu[]),
  ]);
  return construireNomsDesLieux(matchs, lieux);
}
