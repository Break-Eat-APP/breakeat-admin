/**
 * LE SPORT ET LA LIGUE D'UN CLUB (30/11/2026, idée de Rémi) — les choix
 * proposés dans les consoles. Le serveur garde la même liste
 * (`backend/src/modules/events/blasons.ts`, `LIGUES_CONNUES`) : c'est elle qui
 * dit qu'une ligue est du football ou du hockey, pour choisir le bon blason
 * d'un adversaire. Une ligue hors liste reste permise (texte libre).
 */
export const SPORTS = ['Football', 'Hockey sur glace', 'Basket', 'Rugby', 'Handball', 'Volley'] as const;

export const LIGUES_PAR_SPORT: Record<string, readonly string[]> = {
  Football: ['Ligue 1', 'Ligue 2', 'Ligue 3', 'National', 'Arkema Première Ligue'],
  'Hockey sur glace': ['Ligue Magnus', 'Division 1', 'Division 2'],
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

/** Le sport d'une ligue CONNUE, ou null (ligue libre ou vide). */
export function sportDeLaLigue(ligue: string | null | undefined): string | null {
  const l = (ligue ?? '').trim().toLowerCase();
  if (!l) return null;
  return (
    Object.entries(LIGUES_PAR_SPORT).find(([, ligues]) => ligues.some((x) => x.toLowerCase() === l))?.[0] ?? null
  );
}

/** Rangée de la bibliothèque des blasons hors de tout sport connu. */
export const AUTRES = 'Autres';
export const SANS_LIGUE = 'Sans ligue';

/**
 * LE CLASSEMENT DE LA BIBLIOTHÈQUE DES BLASONS (01/12/2026, Rémi : « filtrer
 * par type de sport et par niveau »). Pour chaque sport présent, ses ligues
 * dans l'ordre des niveaux (Ligue 1 avant Ligue 2…), puis les ligues libres
 * par ordre alphabétique. Les clubs sans ligue ou de ligue inconnue vont dans
 * « Autres ».
 */
export function classerParSport<T extends { ligue?: string | null }>(
  blasons: readonly T[],
): { sport: string; ligues: { ligue: string; nombre: number }[]; nombre: number }[] {
  const parSport = new Map<string, Map<string, number>>();
  for (const b of blasons) {
    const ligue = (b.ligue ?? '').trim();
    const sport = sportDeLaLigue(ligue) ?? AUTRES;
    // « ligue 1 » et « Ligue 1 » sont la même rangée, sous l'orthographe officielle.
    const officielle = sport === AUTRES ? null : LIGUES_PAR_SPORT[sport]?.find((x) => x.toLowerCase() === ligue.toLowerCase());
    const nom = officielle ?? (ligue || SANS_LIGUE);
    const ligues = parSport.get(sport) ?? new Map<string, number>();
    ligues.set(nom, (ligues.get(nom) ?? 0) + 1);
    parSport.set(sport, ligues);
  }
  const ordreSports = [...SPORTS, AUTRES] as readonly string[];
  return [...parSport.entries()]
    .sort(([a], [b]) => ordreSports.indexOf(a) - ordreSports.indexOf(b))
    .map(([sport, ligues]) => {
      const connues = LIGUES_PAR_SPORT[sport] ?? [];
      const rang = (l: string) => {
        const i = connues.findIndex((x) => x.toLowerCase() === l.toLowerCase());
        return i < 0 ? connues.length + (l === SANS_LIGUE ? 1 : 0) : i;
      };
      const liste = [...ligues.entries()]
        .map(([ligue, nombre]) => ({ ligue, nombre }))
        .sort((a, b) => rang(a.ligue) - rang(b.ligue) || a.ligue.localeCompare(b.ligue, 'fr'));
      return { sport, ligues: liste, nombre: liste.reduce((n, l) => n + l.nombre, 0) };
    });
}

/** Les blasons d'un sport (et d'une ligue) choisis ; une chaîne vide = tous. Recherche sur le nom et les variantes. */
export function filtrerBlasons<T extends { nom: string; alias?: string[]; ligue?: string | null }>(
  blasons: readonly T[],
  sport: string,
  ligue: string,
  recherche = '',
): T[] {
  const q = recherche.trim().toLowerCase();
  return blasons.filter((b) => {
    const l = (b.ligue ?? '').trim();
    if (sport && (sportDeLaLigue(l) ?? AUTRES) !== sport) return false;
    if (ligue && (l || SANS_LIGUE).toLowerCase() !== ligue.toLowerCase()) return false;
    if (q && ![b.nom, ...(b.alias ?? [])].some((n) => n.toLowerCase().includes(q))) return false;
    return true;
  });
}
