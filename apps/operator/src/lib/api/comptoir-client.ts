/**
 * LE TÉLÉPHONE DU COMPTOIR (16/12/2026, ADR-0030) — sans compte.
 *
 * Le club montre un QR « comptoir » dans sa console ; ce téléphone le scanne
 * et reçoit un jeton, gardé ici dans le navigateur. Il voyage dans l'en-tête
 * `X-Comptoir`. Le serveur ne garde que son empreinte, et le club peut le
 * retirer : la page revient alors à « Ce téléphone n'est pas autorisé ».
 */

const LOCAL_PAR_DEFAUT = 'http://localhost:3000/api/v1';
const BASE = process.env.NEXT_PUBLIC_API_URL ?? LOCAL_PAR_DEFAUT;

const CLE_JETON = 'breakeat_comptoir';
const CLE_INFOS = 'breakeat_comptoir_infos';

/** Émis quand le serveur ne reconnaît plus ce téléphone (retiré par le club). */
export const COMPTOIR_RETIRE = 'breakeat:comptoir-retire';

export interface InfosComptoir {
  nom: string;
  lieu: string;
}

export function jetonComptoir(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(CLE_JETON);
}

export function infosComptoir(): InfosComptoir | null {
  if (typeof window === 'undefined') return null;
  try {
    const brut = localStorage.getItem(CLE_INFOS);
    return brut ? (JSON.parse(brut) as InfosComptoir) : null;
  } catch {
    return null;
  }
}

export function oublierComptoir(): void {
  localStorage.removeItem(CLE_JETON);
  localStorage.removeItem(CLE_INFOS);
}

/** Une clé par scan : un double appui (ou un réseau qui rejoue) ne débite qu'une fois. */
export function nouvelleCle(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
}

async function appel<T>(chemin: string, init: RequestInit = {}): Promise<T> {
  const jeton = jetonComptoir();
  const res = await fetch(`${BASE}${chemin}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...(jeton ? { 'X-Comptoir': jeton } : {}), ...(init.headers ?? {}) },
  });
  if (res.status === 401) {
    oublierComptoir();
    window.dispatchEvent(new Event(COMPTOIR_RETIRE));
  }
  if (!res.ok) throw new Error(`API ${chemin} → ${res.status}: ${await res.text()}`);
  return (await res.json()) as T;
}

/** Le QR « comptoir » scanné : ce téléphone est autorisé pour le lieu. */
export async function autoriserCeTelephone(code: string, nom: string): Promise<InfosComptoir> {
  const r = await appel<{ jeton: string; nom: string; lieu: string }>('/rewards/comptoir/appairer', {
    method: 'POST',
    body: JSON.stringify({ code, nom }),
  });
  localStorage.setItem(CLE_JETON, r.jeton);
  const infos = { nom: r.nom, lieu: r.lieu };
  localStorage.setItem(CLE_INFOS, JSON.stringify(infos));
  return infos;
}

export async function verifierComptoir(): Promise<InfosComptoir> {
  const infos = await appel<InfosComptoir>('/rewards/comptoir/moi');
  localStorage.setItem(CLE_INFOS, JSON.stringify(infos));
  return infos;
}

export interface CarteAuComptoir {
  client: string;
  code: string;
  lieu: string;
  programmeOuvert: boolean;
  eclairs: number;
  disponible: number;
  /** La carte a été scannée (QR frais) : un toucher décompte. Tapée : lecture seule. */
  peutDecompter: boolean;
  paliers: {
    eclairs: number;
    nom: string;
    couleur: string | null;
    accessible: boolean;
    produits: { id: string; nom: string; imageUrl: string | null }[];
  }[];
  prochain: { nom: string; manque: number } | null;
  enCours: { id: string; produitNom: string; eclairs: number; expireLe: string } | null;
}

export type ScanCarte = { code: string; t?: number; s?: string };

export function lireCarteAuComptoir(scan: ScanCarte): Promise<CarteAuComptoir> {
  return appel<CarteAuComptoir>('/rewards/comptoir/carte', { method: 'POST', body: JSON.stringify(scan) });
}

export interface Decompte {
  produitNom: string;
  eclairs: number;
  soldeApres: number;
  client: string;
  remiseLe: string | null;
}

export function decompter(scan: { code: string; t: number; s: string }, produitId: string, cle: string): Promise<Decompte> {
  return appel<Decompte>('/rewards/comptoir/carte/decompter', {
    method: 'POST',
    body: JSON.stringify({ ...scan, produitId, cle }),
  });
}

export interface RecompenseAuComptoir {
  id: string;
  etat: 'ACTIVE' | 'REMISE' | 'REFUSEE' | 'EXPIREE' | 'ANNULEE';
  produitNom: string;
  palierNom: string;
  eclairs: number;
  client: string;
  lieu: string;
  expireLe: string;
  remiseLe: string | null;
  motif: string | null;
}

export function lireRecompenseAuComptoir(saisie: { u: string; t: number; s: string } | { code: string }): Promise<RecompenseAuComptoir> {
  return appel<RecompenseAuComptoir>('/rewards/comptoir/recompense', { method: 'POST', body: JSON.stringify(saisie) });
}

export function remettreAuComptoir(id: string): Promise<RecompenseAuComptoir> {
  return appel<RecompenseAuComptoir>(`/rewards/comptoir/recompense/${id}/remettre`, { method: 'POST', body: '{}' });
}

export function refuserAuComptoir(id: string, motif?: string): Promise<RecompenseAuComptoir> {
  return appel<RecompenseAuComptoir>(`/rewards/comptoir/recompense/${id}/refuser`, {
    method: 'POST',
    body: JSON.stringify(motif?.trim() ? { motif: motif.trim() } : {}),
  });
}
