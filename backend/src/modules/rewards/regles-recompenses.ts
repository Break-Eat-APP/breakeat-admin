import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from 'crypto';

/**
 * REWARDS, ÉTAPE 2 — LES RÈGLES PURES DES RÉCOMPENSES (06/12/2026, ADR-0021
 * point 4 bis). Sans base ni horloge implicite : tout se teste à plat.
 */

/** Une récompense demandée vit 15 minutes ; passé ce délai, ses Éclairs reviennent. */
export const DUREE_ACTIVATION_MS = 15 * 60_000;
/** Le QR code change toutes les 30 secondes : une capture d'écran ne sert pas longtemps. */
export const FENETRE_QR_MS = 30_000;
/**
 * Fenêtres passées acceptées : le temps de viser, d'ouvrir la page, et parfois
 * de se connecter (≈ 2 minutes). Jamais une fenêtre future.
 */
export const FENETRES_ACCEPTEES = 4;
/**
 * Le toucher qui décompte depuis la carte (16/12/2026) : la carte a été lue
 * fraîche (FENETRES_ACCEPTEES), le serveur du comptoir a pu attendre que le
 * client choisisse. Cinq minutes, pas plus : une capture ne sert pas.
 */
export const FENETRES_DEBIT_CARTE = 10;
/** Le QR « comptoir » montré dans la console autorise des téléphones 30 minutes. */
export const DUREE_APPAIRAGE_MS = 30 * 60_000;
export const NOM_COMPTOIR_MAX = 40;

/** Sans 0, O, 1, I ni L : un code dit ou tapé sans confusion. */
const ALPHABET_CODE = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const LONGUEUR_CODE = 6;

export const PALIERS_MAX = 12;
export const PRODUITS_PAR_PALIER_MAX = 6;

export function nouveauSecret(): string {
  return randomBytes(24).toString('base64url');
}

export function nouveauCodeCourt(): string {
  let code = '';
  for (let i = 0; i < LONGUEUR_CODE; i++) code += ALPHABET_CODE[randomInt(ALPHABET_CODE.length)];
  return code;
}

/** Un code tapé : majuscules, sans espace ni tiret. */
export function normaliserCode(saisie: string): string {
  return saisie.toUpperCase().replace(/[\s-]/g, '').slice(0, 12);
}

export function fenetreDe(instant: number): number {
  return Math.floor(instant / FENETRE_QR_MS);
}

function signature(secret: string, utilisationId: string, fenetre: number): string {
  return createHmac('sha256', secret).update(`${utilisationId}.${fenetre}`).digest('base64url').slice(0, 22);
}

/** Ce que porte le QR code à un instant donné. */
export function preuveQr(secret: string, utilisationId: string, instant: number): { fenetre: number; signature: string } {
  const fenetre = fenetreDe(instant);
  return { fenetre, signature: signature(secret, utilisationId, fenetre) };
}

/** L'adresse que l'appareil photo de l'opératrice ouvre. */
export function adresseQr(baseOperateur: string, utilisationId: string, preuve: { fenetre: number; signature: string }): string {
  const base = baseOperateur.replace(/\/+$/, '');
  return `${base}/r?u=${encodeURIComponent(utilisationId)}&t=${preuve.fenetre}&s=${encodeURIComponent(preuve.signature)}`;
}

/** Vrai si la preuve a été produite par ce secret dans une fenêtre récente. */
export function verifierPreuve(
  secret: string,
  utilisationId: string,
  fenetre: number,
  sig: string,
  instant: number,
  fenetres: number = FENETRES_ACCEPTEES,
): boolean {
  const actuelle = fenetreDe(instant);
  if (!Number.isInteger(fenetre) || fenetre > actuelle || fenetre < actuelle - fenetres) return false;
  const attendue = Buffer.from(signature(secret, utilisationId, fenetre));
  const recue = Buffer.from(sig);
  return attendue.length === recue.length && timingSafeEqual(attendue, recue);
}

/** Les Éclairs qu'un client peut encore utiliser : son solde moins ce qui est mis de côté. */
export function eclairsDisponibles(solde: number, misDeCote: number): number {
  return Math.max(0, solde - misDeCote);
}

/** Le prochain palier qu'il n'a pas encore les moyens de prendre, et ce qu'il lui manque. */
export function prochainPalier<T extends { eclairs: number }>(paliers: T[], disponible: number): { palier: T; manque: number } | null {
  const suivant = [...paliers].sort((a, b) => a.eclairs - b.eclairs).find((p) => p.eclairs > disponible);
  return suivant ? { palier: suivant, manque: suivant.eclairs - disponible } : null;
}

export interface PalierSaisi {
  eclairs: number;
  nom: string;
  couleur?: string | null;
  blasonUrl?: string | null;
  produits: { nom: string; imageUrl?: string | null }[];
}

/**
 * Les paliers tels que la console les envoie, vérifiés : seuils entiers et
 * distincts, noms non vides, au moins un produit par palier, adresses d'image
 * en https. Renvoie le message à montrer au club, ou null si tout va bien.
 */
export function erreurPaliers(paliers: PalierSaisi[]): string | null {
  if (paliers.length > PALIERS_MAX) return `Au plus ${PALIERS_MAX} paliers.`;
  const seuils = new Set<number>();
  for (const p of paliers) {
    if (!Number.isInteger(p.eclairs) || p.eclairs < 1 || p.eclairs > 1_000_000) return 'Un palier vaut de 1 à 1 000 000 Éclairs.';
    if (seuils.has(p.eclairs)) return `Deux paliers à ${p.eclairs} Éclairs : un seuil par palier.`;
    seuils.add(p.eclairs);
    const nom = p.nom.trim();
    if (nom.length < 1 || nom.length > 40) return 'Le nom d’un palier fait de 1 à 40 caractères.';
    if (p.couleur && !/^#[0-9A-Fa-f]{6}$/.test(p.couleur)) return 'Une couleur s’écrit #RRGGBB.';
    if (p.blasonUrl && !/^https:\/\/[^\s]+$/.test(p.blasonUrl)) return 'L’image d’un blason doit être une adresse https.';
    if (p.produits.length < 1) return `Le palier « ${nom} » n’a aucun produit.`;
    if (p.produits.length > PRODUITS_PAR_PALIER_MAX) return `Au plus ${PRODUITS_PAR_PALIER_MAX} produits par palier.`;
    for (const pr of p.produits) {
      const n = pr.nom.trim();
      if (n.length < 1 || n.length > 60) return 'Le nom d’un produit fait de 1 à 60 caractères.';
      if (pr.imageUrl && !/^https:\/\/[^\s]+$/.test(pr.imageUrl)) return 'L’image d’un produit doit être une adresse https.';
    }
  }
  return null;
}

/** Le prénom seul : l'opératrice sait à qui elle remet, sans lire un nom complet. */
export function prenomPourComptoir(nomAffiche: string | null | undefined, prenom?: string | null): string {
  const p = (prenom ?? '').trim();
  if (p) return p;
  const premier = (nomAffiche ?? '').trim().split(/\s+/)[0] ?? '';
  return premier || 'Client';
}

/**
 * Les paliers que la console propose à un lieu qui n'en a pas encore (étude
 * Kingdom, 06/12/2026 : 10 Éclairs par euro, ≈ 10–12 % rendu au prix public).
 */
export const PALIERS_PROPOSES: PalierSaisi[] = [
  { eclairs: 200, nom: 'Petite soif', couleur: '#3B82F6', produits: [{ nom: 'Café' }, { nom: 'Eau' }] },
  { eclairs: 300, nom: 'Rafraîchissement', couleur: '#06B6D4', produits: [{ nom: 'Soda' }, { nom: 'Jus de fruits' }] },
  { eclairs: 400, nom: 'Petite faim', couleur: '#F59E0B', produits: [{ nom: 'Frites' }, { nom: 'Gaufre' }] },
  { eclairs: 500, nom: 'Mi-temps', couleur: '#EF4444', produits: [{ nom: 'Hot-dog' }, { nom: 'Bière' }] },
  { eclairs: 1000, nom: 'Festin', couleur: '#8B5CF6', produits: [{ nom: 'Menu' }] },
];

// ── VOLT : blasons et carte membre (06/12/2026) ──────────────────────────

/**
 * Les paliers dont le blason est gagné et pas encore écrit : ceux que les
 * Éclairs GAGNÉS dans la saison atteignent (dépenser ne retire rien).
 */
export function blasonsAAttribuer<T extends { eclairs: number }>(
  paliers: readonly T[],
  gagnesSaison: number,
  seuilsDejaGagnes: readonly number[],
): T[] {
  return paliers.filter((p) => p.eclairs <= gagnesSaison && !seuilsDejaGagnes.includes(p.eclairs));
}

/** La carte membre : 9 caractères sans 0, O, 1, I ni L. */
export const LONGUEUR_CODE_MEMBRE = 9;

export function nouveauCodeMembre(): string {
  let code = '';
  for (let i = 0; i < LONGUEUR_CODE_MEMBRE; i++) code += ALPHABET_CODE[randomInt(ALPHABET_CODE.length)];
  return code;
}

/** « JCWDZUT4N » → « JCW DZU T4N », comme on le lit au comptoir. */
export function codeMembreAffiche(code: string): string {
  return (code.match(/.{1,3}/g) ?? []).join(' ');
}

/** Un code membre tapé ou lu : 9 caractères de l'alphabet, sinon null. */
export function codeMembreValide(saisie: string): string | null {
  const code = normaliserCode(saisie);
  return code.length === LONGUEUR_CODE_MEMBRE && [...code].every((c) => ALPHABET_CODE.includes(c)) ? code : null;
}

/**
 * L'adresse que l'appareil photo ouvre en scannant la carte. Depuis le
 * 16/12/2026 elle porte une preuve qui change toutes les 30 secondes (t, s) :
 * c'est elle qui permet au téléphone du comptoir de décompter.
 */
export function adresseCarte(baseOperateur: string, code: string, preuve?: { fenetre: number; signature: string }): string {
  const base = `${baseOperateur.replace(/\/+$/, '')}/c?code=${encodeURIComponent(code)}`;
  return preuve ? `${base}&t=${preuve.fenetre}&s=${encodeURIComponent(preuve.signature)}` : base;
}

// ── Le téléphone du comptoir (16/12/2026) ──────────────────────────────

/** Un jeton (ou un code d'appairage) : 32 octets au hasard. */
export function nouveauJeton(): string {
  return randomBytes(32).toString('base64url');
}

/** Ce que la base garde d'un jeton : son empreinte, jamais le jeton. */
export function empreinte(jeton: string): string {
  return createHash('sha256').update(jeton).digest('hex');
}

/** L'adresse du QR « comptoir » que la console montre. */
export function adresseAppairage(baseOperateur: string, code: string): string {
  return `${baseOperateur.replace(/\/+$/, '')}/comptoir?c=${encodeURIComponent(code)}`;
}

/** Le nom d'un téléphone du comptoir (« Buvette Nord ») : 1 à 40 caractères. */
export function nomComptoir(saisie: unknown): string | null {
  if (typeof saisie !== 'string') return null;
  const nom = saisie.replace(/\s+/g, ' ').trim();
  return nom.length >= 1 && nom.length <= NOM_COMPTOIR_MAX ? nom : null;
}
