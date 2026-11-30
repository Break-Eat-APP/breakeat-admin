/**
 * LE SPORT ET LA LIGUE D'UN CLUB (30/11/2026, idée de Rémi) — les choix
 * proposés dans les consoles. Le serveur garde la même liste
 * (`backend/src/modules/events/blasons.ts`, `LIGUES_CONNUES`) : c'est elle qui
 * dit qu'une ligue est du football ou du hockey, pour choisir le bon blason
 * d'un adversaire. Une ligue hors liste reste permise (texte libre).
 */
export const SPORTS = ['Football', 'Hockey sur glace', 'Basket', 'Rugby', 'Handball', 'Volley'] as const;

export const LIGUES_PAR_SPORT: Record<string, readonly string[]> = {
  Football: ['Ligue 1', 'Ligue 2', 'National', 'Arkema Première Ligue'],
  'Hockey sur glace': ['Ligue Magnus'],
  Basket: ['Betclic Élite', 'Pro B'],
  Rugby: ['Top 14', 'Pro D2'],
  Handball: ['Starligue', 'Proligue'],
  Volley: ['Marmara SpikeLigue'],
};

/** Les ligues proposées : celles du sport choisi, sinon toutes. */
export function liguesProposees(sport: string): readonly string[] {
  return LIGUES_PAR_SPORT[sport] ?? Object.values(LIGUES_PAR_SPORT).flat();
}

/**
 * La ligue saisie est-elle une ligue CONNUE d'un autre sport ? (audit Codex du
 * 01/12/2026) — changer le sport la vide alors, et le serveur refuserait la
 * paire. Une ligue hors liste (texte libre) n'est jamais vidée.
 */
export function ligueDUnAutreSport(sport: string, ligue: string): boolean {
  const l = ligue.trim().toLowerCase();
  if (!sport || !l) return false;
  const sportDeLaLigue = Object.entries(LIGUES_PAR_SPORT).find(([, ligues]) =>
    ligues.some((x) => x.toLowerCase() === l),
  )?.[0];
  return !!sportDeLaLigue && sportDeLaLigue !== sport;
}
