/**
 * POURQUOI UN SUIVI EST REFUSÉ — ce que dit le journal (05/12/2026).
 *
 * Essai de Rémi au Dôme, paiement réel par Stripe : le lien est parti avec son
 * e-mail, Flaix rend 50 commandes sous la même adresse… mais pas celle que
 * l'app demande de suivre. Deux causes à départager :
 *  - la commande est dans la liste, sous un AUTRE jeton que celui que l'app a
 *    lu dans l'adresse après le paiement (retour de Stripe) → une commande de
 *    moins de 30 min y figure ;
 *  - Flaix ne la liste pas (pas encore, ou pas du tout) → aucune récente.
 *
 * Rien de secret : pour le jeton demandé, sa longueur et ses 3 premiers
 * caractères (un identifiant Stripe commence par « cs_ » ou « pi_ ») ; pour
 * les récentes, leur numéro, leur lieu et leur âge.
 */
const RECENTE_MS = 30 * 60_000;

export function formeDuJeton(jeton: string): string {
  return `${jeton.length} car., « ${jeton.slice(0, 3)}… »`;
}

/** Les commandes de moins de 30 min de la liste : « n° 1013 (Le Dôme, il y a 2 min) », ou « aucune ». */
export function recentesDeLaListe(
  commandes: readonly { numero: string; lieu: string | null; passeeLe: string }[],
  maintenant: Date,
): string {
  const recentes = commandes.filter((c) => {
    const age = maintenant.getTime() - new Date(c.passeeLe).getTime();
    return Number.isFinite(age) && age >= -5 * 60_000 && age < RECENTE_MS;
  });
  const liste = recentes.length
    ? recentes
        .slice(0, 5)
        .map((c) => {
          const minutes = Math.max(
            0,
            Math.round((maintenant.getTime() - new Date(c.passeeLe).getTime()) / 60_000),
          );
          return `n° ${c.numero || '?'} (${c.lieu ?? 'lieu ?'}, il y a ${minutes} min)`;
        })
        .join(', ')
    : 'aucune';
  return liste;
}

export function diagnosticSuiviRefuse(
  jeton: string,
  commandes: readonly { numero: string; lieu: string | null; passeeLe: string }[],
  maintenant: Date,
): string {
  const liste = recentesDeLaListe(commandes, maintenant);
  // Une date que Flaix écrirait autrement (« 5 déc. 12h34 ») ne se trie pas :
  // la commande tomberait n'importe où, peut-être au-delà des 50 gardées.
  const illisibles = commandes.filter((c) => Number.isNaN(new Date(c.passeeLe).getTime())).length;
  return `jeton demandé ${formeDuJeton(jeton)} ; commandes de moins de 30 min dans la liste : ${liste}${
    illisibles ? ` ; ${illisibles} à la date illisible` : ''
  } ; lieux de la liste : ${lieuxDeLaListe(commandes)}`;
}

/**
 * LES LIEUX PRÉSENTS DANS LA LISTE (05/12/2026). Aix remonte, le Dôme jamais :
 * si la clé d'API Flaix de BreakEat ne couvre pas le compte Flaix du Dôme,
 * aucune commande du Dôme n'apparaîtra ici, quel que soit le client.
 */
export function lieuxDeLaListe(commandes: readonly { lieu: string | null }[]): string {
  const parLieu = new Map<string, number>();
  for (const c of commandes) {
    const nom = c.lieu ?? 'lieu ?';
    parLieu.set(nom, (parLieu.get(nom) ?? 0) + 1);
  }
  if (parLieu.size === 0) return 'aucun';
  return [...parLieu]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([nom, n]) => `${nom} (${n})`)
    .join(', ');
}

/**
 * CE QUE « MES COMMANDES » A REÇU DE FLAIX (05/12/2026). Au Dôme, après un
 * paiement confirmé, l'app n'a même pas demandé le suivi : elle n'a pas trouvé
 * la commande. Cette ligne, écrite à chaque lecture FRAÎCHE chez Flaix (pas
 * depuis le cache de 5 s), dit ce que Flaix a rendu pour ce client.
 */
export function resumeDeLaListe(
  commandes: readonly { numero: string; lieu: string | null; passeeLe: string }[],
  brutes: number,
  maintenant: Date,
): string {
  return `${brutes} rendue(s) par Flaix, ${commandes.length} gardée(s) ; moins de 30 min : ${recentesDeLaListe(
    commandes,
    maintenant,
  )} ; lieux : ${lieuxDeLaListe(commandes)}`;
}
