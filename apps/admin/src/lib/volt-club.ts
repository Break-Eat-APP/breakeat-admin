/**
 * VOLT CLUB, CÔTÉ CONSOLE (08/12/2026, ADR-0027) — ce qui se calcule sans
 * écran : les limites, les objectifs tapés (des euros deviennent des
 * centimes), la phrase d'une mission, et le contrôle de la saisie avant
 * l'envoi. Le serveur revérifie tout (`regles-volt-club.ts`) ; ici, on dit
 * l'erreur avant de la recevoir.
 *
 * Vocabulaire (Rémi, 08/12) : un DÉFI est fait de MISSIONS, faites dans
 * l'ordre ; le serveur les appelle « niveaux ».
 */

import type { CarteVolt, DefiVolt, RareteVolt } from '@/lib/api/admin-client';

export const MISSIONS_MAX = 5;
export const CARTES_PAR_DEFI_MAX = 6;
export const DEFIS_MAX = 20;
export const CARTES_MAX = 200;

export type Unite = 'commandes' | 'matchs' | 'euros';

/** Les briques, dans l'ordre du menu, avec la phrase que lit le client (miroir du serveur). */
export const BRIQUES: { brique: string; unite: Unite; phrase: (n: string) => string }[] = [
  { brique: 'COMMANDES_DANS_UN_MATCH', unite: 'commandes', phrase: (n) => `Commande ${n} fois pendant un même match` },
  { brique: 'MATCHS_AVEC_COMMANDE', unite: 'matchs', phrase: (n) => `Commande à ${n} ${n === '1' ? 'match' : 'matchs'} de la saison` },
  { brique: 'SERIE_DE_MATCHS', unite: 'matchs', phrase: (n) => (n === '1' ? 'Commande à 1 match' : `Commande à ${n} matchs d’affilée`) },
  { brique: 'COMMANDES_AVANT_COUP_ENVOI', unite: 'commandes', phrase: (n) => `Commande ${n} fois avant le coup d’envoi` },
  { brique: 'COMMANDES_PENDANT_MATCH', unite: 'commandes', phrase: (n) => `Commande ${n} fois pendant le match` },
  { brique: 'COMMANDES_SAISON', unite: 'commandes', phrase: (n) => `Commande ${n} fois dans la saison` },
  { brique: 'MONTANT_DANS_UN_MATCH', unite: 'euros', phrase: (n) => `Dépense ${n} € pendant un même match` },
  { brique: 'MONTANT_SAISON', unite: 'euros', phrase: (n) => `Dépense ${n} € dans la saison` },
];

export function uniteDe(brique: string): Unite {
  return BRIQUES.find((b) => b.brique === brique)?.unite ?? 'commandes';
}

export const RARETES: { rarete: RareteVolt; libelle: string; cadre: string }[] = [
  { rarete: 'COMMUNE', libelle: 'Commune', cadre: 'linear-gradient(135deg,#d9dee4,#9aa3ad,#e8ecf0)' },
  { rarete: 'RARE', libelle: 'Rare', cadre: 'linear-gradient(135deg,#ffe08a,#d39b00,#fff1bf)' },
  { rarete: 'LEGENDAIRE', libelle: 'Légendaire', cadre: 'linear-gradient(135deg,#ff7ad9,#7a8cff,#5ef0d2,#ffd36e)' },
];

export function rareteDe(r: string) {
  return RARETES.find((x) => x.rarete === r) ?? RARETES[0];
}

/**
 * L'objectif tapé → le seuil envoyé, ou null s'il est invalide. Des euros
 * (« 12,50 ») deviennent des centimes ; le reste est un nombre entier.
 * Bornes du serveur : 1 € à 10 000 € ; 1 à 1 000 commandes ou matchs.
 */
export function seuilDepuisSaisie(unite: Unite, texte: string): number | null {
  const t = texte.trim().replace(',', '.');
  if (!/^\d+(\.\d{1,2})?$/.test(t)) return null;
  if (unite === 'euros') {
    const c = Math.round(Number(t) * 100);
    return c >= 100 && c <= 1_000_000 ? c : null;
  }
  if (!/^\d+$/.test(t)) return null;
  const n = Number(t);
  return n >= 1 && n <= 1000 ? n : null;
}

/** Le seuil enregistré → ce qu'on montre dans le champ. */
export function saisieDepuisSeuil(unite: Unite, seuil: number): string {
  if (unite !== 'euros') return String(seuil);
  const e = seuil / 100;
  return Number.isInteger(e) ? String(e) : e.toFixed(2).replace('.', ',');
}

/** La phrase d'une mission, telle que le client la lira (« … » si l'objectif est vide). */
export function phraseMission(brique: string, objectif: string): string {
  const b = BRIQUES.find((x) => x.brique === brique);
  if (!b) return brique;
  return b.phrase(objectif.trim() || '…');
}

/** Une mission telle qu'on la tape : l'objectif reste du texte tant qu'on écrit. */
export interface MissionSaisie {
  cle: number;
  brique: string;
  objectif: string;
  carteIds: string[];
}

export interface DefiSaisi {
  cle: number;
  nom: string;
  /** L'image du bloc du défi (15/12/2026) ; vide : un dégradé orange dans l'app. */
  imageUrl?: string;
  missions: MissionSaisie[];
}

let compteur = 0;
export const nouvelleCle = () => ++compteur;

export function versSaisie(d: DefiVolt): DefiSaisi {
  return {
    cle: nouvelleCle(),
    nom: d.nom,
    imageUrl: d.imageUrl ?? '',
    missions: d.niveaux.map((n) => ({
      cle: nouvelleCle(),
      brique: n.brique,
      objectif: saisieDepuisSeuil(uniteDe(n.brique), n.seuil),
      carteIds: [...n.carteIds],
    })),
  };
}

export function nouvelleMission(): MissionSaisie {
  return { cle: nouvelleCle(), brique: 'COMMANDES_DANS_UN_MATCH', objectif: '3', carteIds: [] };
}

export function nouveauDefi(): DefiSaisi {
  return { cle: nouvelleCle(), nom: '', missions: [nouvelleMission()] };
}

/** Les cartes d'un défi, toutes missions comprises. */
export function cartesDuDefi(d: DefiSaisi): number {
  return d.missions.reduce((t, m) => t + m.carteIds.length, 0);
}

/** Les cartes déjà données par une AUTRE mission (une carte ne se gagne que par une seule). */
export function cartesPrisesAilleurs(defis: DefiSaisi[], mission: number): Set<string> {
  const prises = new Set<string>();
  for (const d of defis) for (const m of d.missions) if (m.cle !== mission) m.carteIds.forEach((id) => prises.add(id));
  return prises;
}

/** Ce qui ne va pas avant l'envoi, ou null. `cartes` : les cartes NON archivées de la saison. */
export function erreurDefisSaisie(defis: DefiSaisi[], cartes: Pick<CarteVolt, 'id'>[]): string | null {
  if (defis.length > DEFIS_MAX) return `Au plus ${DEFIS_MAX} défis par saison.`;
  const connues = new Set(cartes.map((c) => c.id));
  const vues = new Set<string>();
  for (const d of defis) {
    const nom = d.nom.trim();
    if (!nom) return 'Chaque défi a besoin d’un nom.';
    if (nom.length > 60) return `« ${nom.slice(0, 20)}… » : 60 caractères au plus.`;
    const image = d.imageUrl?.trim();
    if (image && !/^https:\/\/\S+$/.test(image)) return `« ${nom} » : l’image doit être une adresse https.`;
    if (d.missions.length < 1 || d.missions.length > MISSIONS_MAX) {
      return `« ${nom} » : un défi a de 1 à ${MISSIONS_MAX} missions.`;
    }
    for (const [i, m] of d.missions.entries()) {
      if (seuilDepuisSaisie(uniteDe(m.brique), m.objectif) === null) {
        return uniteDe(m.brique) === 'euros'
          ? `« ${nom} », mission ${i + 1} : un montant de 1 € à 10 000 €.`
          : `« ${nom} », mission ${i + 1} : un objectif de 1 à 1 000.`;
      }
      if (m.carteIds.length === 0) return `« ${nom} », mission ${i + 1} : choisis au moins une carte.`;
      for (const id of m.carteIds) {
        if (!connues.has(id)) return `« ${nom} », mission ${i + 1} : une carte n’est plus dans la collection.`;
        if (vues.has(id)) return `« ${nom} » : une carte ne se gagne que par une seule mission.`;
        vues.add(id);
      }
    }
    if (cartesDuDefi(d) > CARTES_PAR_DEFI_MAX) return `« ${nom} » : au plus ${CARTES_PAR_DEFI_MAX} cartes par défi.`;
  }
  return null;
}

/** Les défis tapés → ce que l'API attend. À n'appeler qu'après `erreurDefisSaisie`. */
export function versEnvoi(defis: DefiSaisi[]): DefiVolt[] {
  return defis.map((d) => ({
    nom: d.nom.trim(),
    imageUrl: d.imageUrl?.trim() || null,
    niveaux: d.missions.map((m) => ({
      brique: m.brique,
      seuil: seuilDepuisSaisie(uniteDe(m.brique), m.objectif) as number,
      carteIds: m.carteIds,
    })),
  }));
}
