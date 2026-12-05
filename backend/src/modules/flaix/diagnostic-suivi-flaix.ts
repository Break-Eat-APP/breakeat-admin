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
  commandes: readonly CommandeResumee[],
  brutes: number,
  maintenant: Date,
): string {
  return `${brutes} rendue(s) par Flaix, ${commandes.length} gardée(s) ; moins de 30 min : ${recentesDeLaListe(
    commandes,
    maintenant,
  )} ; lieux : ${lieuxDeLaListe(commandes)} ; premières : ${premieresDeLaListe(commandes)}`;
}

interface CommandeResumee {
  numero: string;
  lieu: string | null;
  passeeLe: string;
  evenement?: string | null;
  etatLibelle?: string | null;
  enCours?: boolean;
}

/**
 * LES TROIS PREMIÈRES TELLES QUE FLAIX LES ÉCRIT (05/12/2026). Compte Gmail de
 * Rémi : Flaix rend UNE commande, au lieu « Stade Marie-Marvingt », qui ne
 * compte pas parmi celles de moins de 30 min — alors que sa commande du Dôme a
 * 9 min. Une date mal écrite (fuseau, format) la ferait passer pour ancienne :
 * ni « en cours » dans « Mes commandes », ni repérée après le paiement. Ici, la
 * DATE BRUTE (pas une donnée personnelle), l'événement, l'état et « en cours ».
 */
export function premieresDeLaListe(commandes: readonly CommandeResumee[]): string {
  if (commandes.length === 0) return 'aucune';
  return commandes
    .slice(0, 3)
    .map(
      (c) =>
        `n° ${c.numero || '?'} « ${c.passeeLe} » ${c.etatLibelle ?? '?'}${c.enCours ? ', en cours' : ', PAS en cours'} (${
          c.lieu ?? 'lieu ?'
        } / ${c.evenement ?? 'événement ?'})`,
    )
    .join(' | ');
}
