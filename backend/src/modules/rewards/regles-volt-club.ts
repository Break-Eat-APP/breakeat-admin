/**
 * VOLT CLUB — LES RÈGLES DES CARTES ET DES DÉFIS (08/12/2026, ADR-0027).
 *
 * Rémi : des cartes de joueurs, gagnées par des défis que CHAQUE CLUB compose,
 * fixées d'avance (pas de hasard), revendables contre des Éclairs. Tout ce qui
 * décide si un niveau est gagné est ici, en fonctions pures : testable sans
 * base, relu en un seul endroit. Cahier : `brain/rewards/VOLT_CLUB.md`.
 */

export const RARETES = ['COMMUNE', 'RARE', 'LEGENDAIRE'] as const;
export type Rarete = (typeof RARETES)[number];

/** Les briques qu'un club assemble : ce que les commandes Flaix remises permettent de mesurer. */
export const BRIQUES = {
  COMMANDES_DANS_UN_MATCH: { unite: 'commandes', libelle: (n: number) => `Commande ${n} fois pendant un même match` },
  // « 1 match » au singulier (vu à l'aperçu de l'app, 08/12) ; une série d'un seul match n'est qu'un match.
  MATCHS_AVEC_COMMANDE: { unite: 'matchs', libelle: (n: number) => `Commande à ${n} ${n > 1 ? 'matchs' : 'match'} de la saison` },
  SERIE_DE_MATCHS: {
    unite: 'matchs',
    libelle: (n: number) => (n > 1 ? `Commande à ${n} matchs d’affilée` : 'Commande à 1 match'),
  },
  COMMANDES_AVANT_COUP_ENVOI: { unite: 'commandes', libelle: (n: number) => `Commande ${n} fois avant le coup d’envoi` },
  COMMANDES_PENDANT_MATCH: { unite: 'commandes', libelle: (n: number) => `Commande ${n} fois pendant le match` },
  COMMANDES_SAISON: { unite: 'commandes', libelle: (n: number) => `Commande ${n} fois dans la saison` },
  MONTANT_DANS_UN_MATCH: { unite: 'euros', libelle: (n: number) => `Dépense ${euros(n)} pendant un même match` },
  MONTANT_SAISON: { unite: 'euros', libelle: (n: number) => `Dépense ${euros(n)} dans la saison` },
} as const;
export type Brique = keyof typeof BRIQUES;
export const NOMS_BRIQUES = Object.keys(BRIQUES) as Brique[];

/** Un seuil en euros est gardé en centimes. */
function euros(centimes: number): string {
  const e = centimes / 100;
  return `${Number.isInteger(e) ? e : e.toFixed(2).replace('.', ',')} €`;
}

/**
 * LES MISSIONS D'UN DÉFI (Rémi, 08/12/2026) : un défi est fait de 1 à 5
 * MISSIONS, faites dans l'ordre (le code les appelle « niveaux » ; le club et
 * le client lisent « mission »). Un défi gagné en entier donne au plus 6
 * cartes, toutes missions comprises ; une mission seule peut toutes les donner.
 */
export const NIVEAUX_MAX = 5;
export const CARTES_PAR_DEFI_MAX = 6;
export const CARTES_PAR_NIVEAU_MAX = CARTES_PAR_DEFI_MAX;
export const DEFIS_MAX = 20;
export const CARTES_MAX = 200;

/** Une commande qui compte (CREDITEE dans ce lieu et cette saison), avec son match s'il est connu. */
export interface CommandeVolt {
  passeeLe: Date;
  montantCentimes: number;
  /** Le match du lieu (`Event.id`) ; null : commande sans match reconnu. */
  matchId: string | null;
  debutMatch: Date | null;
  finMatch: Date | null;
}

/** Les matchs du lieu dans la saison, déjà commencés, du plus ancien au plus récent (pour les séries). */
export type MatchsDuLieu = ReadonlyArray<{ id: string }>;

function parMatch(commandes: ReadonlyArray<CommandeVolt>): Map<string, CommandeVolt[]> {
  const m = new Map<string, CommandeVolt[]>();
  for (const c of commandes) {
    if (!c.matchId) continue;
    const liste = m.get(c.matchId) ?? [];
    liste.push(c);
    m.set(c.matchId, liste);
  }
  return m;
}

/** Où en est le client sur une brique (la valeur à comparer au seuil). */
export function valeurBrique(brique: Brique, commandes: ReadonlyArray<CommandeVolt>, matchs: MatchsDuLieu): number {
  switch (brique) {
    case 'COMMANDES_SAISON':
      return commandes.length;
    case 'MONTANT_SAISON':
      return commandes.reduce((t, c) => t + Math.max(0, c.montantCentimes), 0);
    case 'COMMANDES_DANS_UN_MATCH':
      return Math.max(0, ...[...parMatch(commandes).values()].map((l) => l.length));
    case 'MONTANT_DANS_UN_MATCH':
      return Math.max(
        0,
        ...[...parMatch(commandes).values()].map((l) => l.reduce((t, c) => t + Math.max(0, c.montantCentimes), 0)),
      );
    case 'MATCHS_AVEC_COMMANDE':
      return parMatch(commandes).size;
    case 'COMMANDES_AVANT_COUP_ENVOI':
      return commandes.filter((c) => c.debutMatch && c.passeeLe.getTime() < c.debutMatch.getTime()).length;
    case 'COMMANDES_PENDANT_MATCH':
      return commandes.filter(
        (c) =>
          c.debutMatch &&
          c.finMatch &&
          c.passeeLe.getTime() >= c.debutMatch.getTime() &&
          c.passeeLe.getTime() <= c.finMatch.getTime(),
      ).length;
    case 'SERIE_DE_MATCHS': {
      const avec = new Set(parMatch(commandes).keys());
      let meilleure = 0;
      let courante = 0;
      for (const m of matchs) {
        courante = avec.has(m.id) ? courante + 1 : 0;
        meilleure = Math.max(meilleure, courante);
      }
      return meilleure;
    }
  }
}

export interface NiveauRegle {
  rang: number;
  brique: Brique;
  seuil: number;
}

/**
 * Les niveaux gagnés, DANS L'ORDRE : le niveau 2 ne se gagne qu'une fois le 1
 * gagné. Rend le nombre de niveaux gagnés (0 à 5) et la valeur de chacun.
 */
export function avancementDefi(
  niveaux: ReadonlyArray<NiveauRegle>,
  commandes: ReadonlyArray<CommandeVolt>,
  matchs: MatchsDuLieu,
): { gagnes: number; valeurs: number[] } {
  const tries = [...niveaux].sort((a, b) => a.rang - b.rang);
  const valeurs = tries.map((n) => valeurBrique(n.brique, commandes, matchs));
  let gagnes = 0;
  for (const [i, n] of tries.entries()) {
    if (valeurs[i] >= n.seuil) gagnes += 1;
    else break;
  }
  return { gagnes, valeurs };
}

// ── La saisie du club ────────────────────────────────────────────────

export interface NiveauSaisi {
  brique: string;
  seuil: number;
  carteIds: string[];
}
export interface DefiSaisi {
  nom: string;
  /** L'image du bloc du défi (15/12/2026), en https ; absente : un dégradé. */
  imageUrl?: string | null;
  niveaux: NiveauSaisi[];
}

/**
 * Ce qui ne va pas dans les défis d'un club, ou null. `cartesDuLieu` : les
 * cartes NON archivées de la collection de la saison.
 */
export function erreurDefis(defis: ReadonlyArray<DefiSaisi>, cartesDuLieu: ReadonlySet<string>): string | null {
  if (defis.length > DEFIS_MAX) return `Au plus ${DEFIS_MAX} défis par saison.`;
  const dejaDonnees = new Set<string>();
  for (const d of defis) {
    const nom = d.nom?.trim() ?? '';
    if (!nom) return 'Chaque défi a besoin d’un nom.';
    if (d.imageUrl && !/^https:\/\/\S+$/.test(d.imageUrl)) return `« ${nom} » : l’image doit être une adresse https.`;
    if (d.niveaux.length < 1 || d.niveaux.length > NIVEAUX_MAX) {
      return `« ${nom} » : un défi a de 1 à ${NIVEAUX_MAX} missions.`;
    }
    let total = 0;
    for (const [i, n] of d.niveaux.entries()) {
      if (!(n.brique in BRIQUES)) return `« ${nom} », mission ${i + 1} : défi inconnu.`;
      const unite = BRIQUES[n.brique as Brique].unite;
      const min = unite === 'euros' ? 100 : 1;
      const max = unite === 'euros' ? 1_000_000 : 1000;
      if (!Number.isInteger(n.seuil) || n.seuil < min || n.seuil > max) {
        return `« ${nom} », mission ${i + 1} : objectif hors limites.`;
      }
      if (n.carteIds.length < 1 || n.carteIds.length > CARTES_PAR_NIVEAU_MAX) {
        return `« ${nom} », mission ${i + 1} : de 1 à ${CARTES_PAR_NIVEAU_MAX} cartes par mission.`;
      }
      for (const id of n.carteIds) {
        if (!cartesDuLieu.has(id)) return `« ${nom} », mission ${i + 1} : une carte n’est pas dans la collection.`;
        if (dejaDonnees.has(id)) return `« ${nom} » : une carte ne se gagne que par une seule mission.`;
        dejaDonnees.add(id);
      }
      total += n.carteIds.length;
    }
    if (total > CARTES_PAR_DEFI_MAX) return `« ${nom} » : au plus ${CARTES_PAR_DEFI_MAX} cartes par défi.`;
  }
  return null;
}

/** La valeur de revente d'une carte, en Éclairs (0 : le club ne la reprend pas). */
export function valeurRevente(
  revente: { commune: number; rare: number; legendaire: number },
  rarete: string,
): number {
  if (rarete === 'LEGENDAIRE') return revente.legendaire;
  if (rarete === 'RARE') return revente.rare;
  return revente.commune;
}
