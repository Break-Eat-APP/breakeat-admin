import type { PrismaService } from '../../database/prisma.service';

/**
 * LES LIEUX D'ESSAI (Rémi, 14/12/2026) : « Stade Marie-Marvingt, Le Mans FC,
 * Stade Marcel-Michelin ». Rémi y a passé une cinquantaine de commandes de
 * test, depuis plusieurs comptes ; aucune n'est réelle. Rien de ce qui s'y
 * commande ne compte — ni par Flaix (`flaix/ventes-flaix.ts`), ni par BreakEat
 * (`perimetreCa`) —, quels que soient le compte et la date.
 *
 * Reconnus par leur NOM (en minuscules, sans accents, tirets lus comme des
 * espaces) : ce sont des noms de stades publics, et le dépôt n'a pas accès aux
 * identifiants de la production. Ajouter un lieu d'essai = ajouter ici un
 * morceau de son nom (et un mot de recherche à `MOTS_DE_RECHERCHE`).
 */
export const LIEUX_D_ESSAI = ['marie marvingt', 'le mans fc', 'marcel michelin'];

/** Un mot de chaque nom, pour une recherche large en base ; la règle exacte se fait ensuite ici. */
const MOTS_DE_RECHERCHE = ['marvingt', 'mans', 'michelin'];

function normaliser(nom: string): string {
  return nom
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[-‐‑–—'’]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function estLieuDEssai(nom: string): boolean {
  const n = normaliser(nom);
  return LIEUX_D_ESSAI.some((m) => n.includes(m));
}

/** Les lieux d'essai de la base : leur identifiant, et leur identifiant chez Flaix. */
export async function lireLieuxDEssai(
  prisma: PrismaService,
): Promise<{ id: string; flaixVenueId: string | null }[]> {
  const candidats = await prisma.venue.findMany({
    where: { OR: MOTS_DE_RECHERCHE.map((mot) => ({ name: { contains: mot, mode: 'insensitive' as const } })) },
    select: { id: true, name: true, flaixVenueId: true },
  });
  return (candidats ?? []).filter((l) => estLieuDEssai(l.name)).map(({ id, flaixVenueId }) => ({ id, flaixVenueId }));
}

/** Les seuls identifiants, pour `perimetreCa`. */
export async function idsLieuxDEssai(prisma: PrismaService): Promise<string[]> {
  return (await lireLieuxDEssai(prisma)).map((l) => l.id);
}
