/**
 * LA FRAÎCHEUR DE LA SYNCHRONISATION FLAIX, DITE AU CLUB (18/12/2026, audit
 * Codex, accord de Rémi).
 *
 * Le serveur lit le calendrier Flaix chaque minute le jour d'un match, toutes
 * les 5 minutes sinon. Si Flaix ne répond plus, BreakEat garde le dernier état
 * connu (voulu : une panne de Flaix n'arrête rien) — mais le club doit le
 * savoir : ses horaires peuvent alors être anciens.
 *
 *  · `ok`      : lu il y a moins de `RETARD_MS` ;
 *  · `retard`  : rien de lu depuis plus longtemps (ou jamais) ;
 *  · `erreur`  : la dernière tentative a échoué (erreur plus récente que la
 *    dernière lecture réussie).
 */

/** Trois tours « calmes » de 5 minutes sans nouvelles : quelque chose cloche. */
export const RETARD_MS = 15 * 60_000;
/** Une erreur résolue reste mentionnée (en gris) pendant un jour. */
const ERREUR_RESOLUE_MS = 24 * 3600_000;

export interface FraicheurFlux {
  actif: boolean;
  luLe?: string | null;
  erreur?: string | null;
  erreurLe?: string | null;
}

export interface EtatFraicheur {
  ton: 'ok' | 'retard' | 'erreur';
  texte: string;
  /** Une erreur passée, déjà rattrapée, dite en petit. */
  note: string | null;
}

const heure = (d: Date) => d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

const jourEtHeure = (d: Date, maintenant: Date) =>
  d.toDateString() === maintenant.toDateString()
    ? `à ${heure(d)}`
    : `le ${d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })} à ${heure(d)}`;

export function ilYA(d: Date, maintenant: Date): string {
  const min = Math.max(0, Math.floor((maintenant.getTime() - d.getTime()) / 60_000));
  if (min < 1) return 'à l’instant';
  if (min < 60) return `il y a ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 48) return `il y a ${h} h`;
  return `il y a ${Math.floor(h / 24)} jours`;
}

/** `null` si la synchronisation est coupée : rien à dire. */
export function etatFraicheur(f: FraicheurFlux, maintenant: Date = new Date()): EtatFraicheur | null {
  if (!f.actif) return null;
  const lu = f.luLe ? new Date(f.luLe) : null;
  const err = f.erreurLe ? new Date(f.erreurLe) : null;
  const echecRecent = Boolean(f.erreur && err && (!lu || err.getTime() > lu.getTime()));

  if (echecRecent && err) {
    return {
      ton: 'erreur',
      texte: `Flaix n’a pas pu être lu ${jourEtHeure(err, maintenant)} : ${f.erreur}${
        lu ? ` Dernière lecture réussie ${ilYA(lu, maintenant)}.` : ''
      } Les horaires affichés sont ceux de la dernière lecture.`,
      note: null,
    };
  }
  if (!lu || maintenant.getTime() - lu.getTime() > RETARD_MS) {
    return {
      ton: 'retard',
      texte: lu
        ? `Pas de nouvelles de Flaix depuis ${ilYA(lu, maintenant).replace('il y a ', '')} : les horaires affichés peuvent être anciens.`
        : 'Flaix n’a pas encore été lu depuis l’activation.',
      note: null,
    };
  }
  const resolue =
    f.erreur && err && maintenant.getTime() - err.getTime() < ERREUR_RESOLUE_MS
      ? `Dernière erreur ${jourEtHeure(err, maintenant)} : ${f.erreur.replace(/\.$/, '')} — rattrapée depuis.`
      : null;
  return { ton: 'ok', texte: `Flaix lu ${ilYA(lu, maintenant)} (${heure(lu)}).`, note: resolue };
}
