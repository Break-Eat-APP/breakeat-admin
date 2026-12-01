import type { DepotFichiers } from './images.service';

/**
 * LE STOCKAGE D'IMAGES MARCHE-T-IL VRAIMENT ? (01/12/2026)
 *
 * « Branché » (les variables posées) ne prouve rien : une clé fausse, un
 * compartiment mal nommé, un accès public fermé — et le premier dépôt d'un
 * club échouerait. Au démarrage, le serveur ÉCRIT un petit fichier dans le
 * compartiment, puis le RELIT par l'adresse publique, comme un téléphone.
 * Le résultat se lit sur `/ready` (bloc `stockageImages`), de l'extérieur,
 * sans compte — jamais une clé : seulement « oui / non » et la nature d'une
 * erreur.
 *
 * Un fichier par démarrage (`diagnostic/demarrage-<date>.txt`, quelques
 * octets) : un nom fixe pourrait être resservi par le cache public.
 */
export interface EtatStockage {
  configure: boolean;
  /** Les NOMS des variables qui manquent (jamais une valeur). */
  variablesManquantes: string[];
  /** `null` tant que le contrôle n'a pas tourné. */
  ecriture: boolean | null;
  lecturePublique: boolean | null;
  detail: string | null;
  verifieLe: string | null;
}

/**
 * Les variables nécessaires au dépôt, et celles qui manquent — par leur NOM
 * seulement. `STORAGE_ENDPOINT` et `STORAGE_REGION` ont des valeurs par défaut
 * pour S3 ; R2 a besoin des deux (dit dans le guide).
 */
export function variablesManquantes(env: NodeJS.ProcessEnv = process.env): string[] {
  const manque: string[] = [];
  const present = (...noms: string[]) => noms.some((n) => (env[n] ?? '').trim() !== '');
  if (!present('STORAGE_ACCESS_KEY', 'STORAGE_ACCESS_KEY_ID')) manque.push('STORAGE_ACCESS_KEY');
  if (!present('STORAGE_SECRET_KEY', 'STORAGE_SECRET_ACCESS_KEY')) manque.push('STORAGE_SECRET_KEY');
  if (!present('STORAGE_BUCKET')) manque.push('STORAGE_BUCKET');
  if (!present('STORAGE_PUBLIC_URL')) manque.push('STORAGE_PUBLIC_URL');
  if (!present('STORAGE_ENDPOINT')) manque.push('STORAGE_ENDPOINT (nécessaire pour R2)');
  return manque;
}

let etat: EtatStockage = { configure: false, variablesManquantes: [], ecriture: null, lecturePublique: null, detail: null, verifieLe: null };

export function etatStockage(): EtatStockage {
  return etat;
}

/** Le message d'une erreur, court, sans rien de secret (les clés n'y figurent jamais). */
function resume(e: unknown): string {
  const nom = e instanceof Error ? e.name : 'Erreur';
  const message = e instanceof Error ? e.message : String(e);
  return `${nom} : ${message}`.slice(0, 200);
}

export async function diagnostiquerStockage(
  depot: DepotFichiers | null | undefined,
  adressePublique: string | undefined,
  lire: (url: string) => Promise<{ ok: boolean; status: number; text: () => Promise<string> }> = (url) =>
    fetch(url, { signal: AbortSignal.timeout(10_000) }),
  maintenant: Date = new Date(),
): Promise<EtatStockage> {
  if (!depot || !adressePublique) {
    etat = { configure: false, variablesManquantes: variablesManquantes(), ecriture: null, lecturePublique: null, detail: null, verifieLe: maintenant.toISOString() };
    return etat;
  }
  const cle = `diagnostic/demarrage-${maintenant.toISOString().replace(/[:.]/g, '-')}.txt`;
  const contenu = `BreakEat ${maintenant.toISOString()}`;
  try {
    await depot.envoyer(cle, Buffer.from(contenu), 'text/plain');
  } catch (e: unknown) {
    etat = { configure: true, variablesManquantes: variablesManquantes(), ecriture: false, lecturePublique: null, detail: `Écriture refusée — ${resume(e)}`, verifieLe: maintenant.toISOString() };
    return etat;
  }
  try {
    const r = await lire(`${adressePublique}/${cle}`);
    const lu = r.ok ? await r.text() : '';
    const ok = r.ok && lu === contenu;
    etat = {
      configure: true,
      variablesManquantes: variablesManquantes(),
      ecriture: true,
      lecturePublique: ok,
      detail: ok ? null : `Lecture publique : réponse ${r.status}${r.ok ? ', contenu différent' : ''} (accès public du compartiment ouvert ? adresse publique juste ?)`,
      verifieLe: maintenant.toISOString(),
    };
  } catch (e: unknown) {
    etat = { configure: true, variablesManquantes: variablesManquantes(), ecriture: true, lecturePublique: false, detail: `Lecture publique impossible — ${resume(e)}`, verifieLe: maintenant.toISOString() };
  }
  return etat;
}
