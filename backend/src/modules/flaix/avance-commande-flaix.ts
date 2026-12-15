/**
 * « TA COMMANDE EST PRÊTE, 8 MIN EN AVANCE » (Rémi, 15/12/2026).
 *
 * Quand l'opérateur Flaix dit « prête » AVANT l'heure de retrait que Flaix
 * avait annoncée au client, on le lui dit : c'est la buvette qu'on met en
 * avant (« La buvette a été plus rapide que prévu »). Maquette validée par
 * Rémi le 15/12/2026.
 *
 * Les règles (toutes ici, testées dans `avance-commande-flaix.spec.ts`) :
 *  - l'heure de référence est la PLUS PRUDENTE : la plus tôt entre l'heure
 *    promise à la commande (`retraitPrevu`, dans la liste Flaix) et la
 *    dernière heure que Flaix affichait AVANT « prête » (`pickup_str` du
 *    suivi). Une heure repoussée en cours de route ne gonfle jamais l'avance ;
 *  - l'heure « prête » est celle où NOTRE serveur voit le changement, donc un
 *    peu après le clic de l'opérateur : l'avance est sous-estimée, jamais
 *    exagérée (arrondie à la minute INFÉRIEURE) ;
 *  - en dessous de 3 minutes, rien ne change ; au-delà de 3 heures, c'est une
 *    heure incohérente (mauvais jour) : rien non plus ;
 *  - jamais un mot sur le retard ; pas d'heure annoncée = pas d'avance.
 *
 * L'opérateur Flaix dit toujours « prête » à la main (CLAUDE.md, règle 4) :
 * BreakEat ne fait que LIRE les heures que Flaix donne lui-même.
 */

/** En dessous, l'avance ne se dit pas : une minute n'est pas une nouvelle. */
export const SEUIL_AVANCE_MIN = 3;
/** Au-delà, l'heure de référence est incohérente (un autre jour) : on se tait. */
export const AVANCE_MAX_MIN = 180;

const FUSEAU = 'Europe/Paris';
const MINUTE = 60_000;

/** Les champs date et heure de Paris à cet instant. */
function champsParis(d: Date): { a: number; m: number; j: number; h: number; mi: number } {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: FUSEAU,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(d)
      .map((x) => [x.type, x.value]),
  );
  return { a: +p.year, m: +p.month, j: +p.day, h: +p.hour, mi: +p.minute };
}

/** L'instant qui s'écrit « a-m-j h:mi » à Paris (heure d'été comprise). */
function instantParis(a: number, m: number, j: number, h: number, mi: number): Date {
  const voulu = Date.UTC(a, m - 1, j, h, mi);
  let t = voulu;
  // Deux passes suffisent : le décalage de Paris est d'une ou deux heures.
  for (let i = 0; i < 2; i++) {
    const c = champsParis(new Date(t));
    t += voulu - Date.UTC(c.a, c.m - 1, c.j, c.h, c.mi);
  }
  return new Date(t);
}

/**
 * Une date complète donnée par Flaix (`retraitPrevu`). ISO avec fuseau : telle
 * quelle ; sans fuseau (« 2026-12-19 20:45:00 ») : heure de Paris. Sinon null.
 */
export function lireDateFlaix(v: string | null | undefined): Date | null {
  if (!v) return null;
  const t = v.trim();
  const m = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::\d{2}(?:\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?$/.exec(t);
  if (!m) return null;
  if (m[6]) {
    const d = new Date(t.replace(' ', 'T'));
    return Number.isNaN(d.getTime()) ? null : d;
  }
  return instantParis(+m[1], +m[2], +m[3], +m[4], +m[5]);
}

/**
 * L'heure affichée par Flaix (« 20:45 », sans date), posée sur le jour le plus
 * proche de `autour` — une commande de 23:50 prête à 00:05 reste juste.
 */
export function heureAfficheeVersDate(v: string | null | undefined, autour: Date): Date | null {
  if (!v) return null;
  const m = /^(\d{1,2})\s*[:hH]\s*(\d{2})$/.exec(v.trim());
  if (!m) return null;
  const h = +m[1];
  const mi = +m[2];
  if (h > 23 || mi > 59) return null;
  const c = champsParis(autour);
  let meilleure: Date | null = null;
  for (const decalage of [-1, 0, 1]) {
    // Midi à Paris ce jour-là, puis les champs de ce jour : sûr aux changements d'heure.
    const jour = champsParis(new Date(instantParis(c.a, c.m, c.j, 12, 0).getTime() + decalage * 86_400_000));
    const d = instantParis(jour.a, jour.m, jour.j, h, mi);
    if (!meilleure || Math.abs(d.getTime() - autour.getTime()) < Math.abs(meilleure.getTime() - autour.getTime())) {
      meilleure = d;
    }
  }
  return meilleure;
}

/**
 * L'avance, en minutes ENTIÈRES (arrondie en dessous), ou null : pas d'heure
 * de référence, moins de 3 minutes, en retard, ou incohérente.
 */
export function avanceEnMinutes(p: {
  retraitPrevu: Date | null;
  retraitAffiche: Date | null;
  preteLe: Date;
}): number | null {
  const refs = [p.retraitPrevu, p.retraitAffiche].filter((d): d is Date => d !== null);
  if (refs.length === 0) return null;
  const reference = Math.min(...refs.map((d) => d.getTime()));
  const minutes = Math.floor((reference - p.preteLe.getTime()) / MINUTE);
  return minutes >= SEUIL_AVANCE_MIN && minutes <= AVANCE_MAX_MIN ? minutes : null;
}

/** « 20:45 », heure de Paris — pour le journal et le ticket. */
export function heureParis(d: Date | null): string {
  if (!d) return '—';
  const c = champsParis(d);
  return `${String(c.h).padStart(2, '0')}:${String(c.mi).padStart(2, '0')}`;
}

/** Le texte de la notification « prête », avec son avance s'il y en a une. */
export function texteAnnoncePrete(p: {
  numero: string | null;
  pointDeRetrait: string | null;
  avanceMinutes: number | null;
}): { titre: string; corps: string } {
  const base =
    (p.numero ? `Commande n° ${p.numero} — à` : 'À') +
    (p.pointDeRetrait ? ` récupérer au point de retrait ${p.pointDeRetrait}.` : ' récupérer au point de retrait.');
  if (!p.avanceMinutes) return { titre: 'Ta commande est prête', corps: base };
  return {
    titre: `Ta commande est prête, ${p.avanceMinutes} min en avance ⚡`,
    corps: `La buvette a été plus rapide que prévu. ${base}`,
  };
}
