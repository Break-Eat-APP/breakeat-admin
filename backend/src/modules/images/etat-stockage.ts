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
  /** `null` tant que le contrôle n'a pas tourné. */
  ecriture: boolean | null;
  lecturePublique: boolean | null;
  detail: string | null;
  verifieLe: string | null;
}

let etat: EtatStockage = { configure: false, ecriture: null, lecturePublique: null, detail: null, verifieLe: null };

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
    etat = { configure: false, ecriture: null, lecturePublique: null, detail: null, verifieLe: maintenant.toISOString() };
    return etat;
  }
  const cle = `diagnostic/demarrage-${maintenant.toISOString().replace(/[:.]/g, '-')}.txt`;
  const contenu = `BreakEat ${maintenant.toISOString()}`;
  try {
    await depot.envoyer(cle, Buffer.from(contenu), 'text/plain');
  } catch (e: unknown) {
    etat = { configure: true, ecriture: false, lecturePublique: null, detail: `Écriture refusée — ${resume(e)}`, verifieLe: maintenant.toISOString() };
    return etat;
  }
  try {
    const r = await lire(`${adressePublique}/${cle}`);
    const lu = r.ok ? await r.text() : '';
    const ok = r.ok && lu === contenu;
    etat = {
      configure: true,
      ecriture: true,
      lecturePublique: ok,
      detail: ok ? null : `Lecture publique : réponse ${r.status}${r.ok ? ', contenu différent' : ''} (accès public du compartiment ouvert ? adresse publique juste ?)`,
      verifieLe: maintenant.toISOString(),
    };
  } catch (e: unknown) {
    etat = { configure: true, ecriture: true, lecturePublique: false, detail: `Lecture publique impossible — ${resume(e)}`, verifieLe: maintenant.toISOString() };
  }
  return etat;
}
