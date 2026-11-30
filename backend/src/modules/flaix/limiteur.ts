/**
 * UN PLAFOND D'APPELS SIMULTANÉS (audit Codex du 30/11/2026, capacité).
 *
 * Chaque appel à Flaix avait son délai (5 s), mais rien ne bornait leur
 * NOMBRE : des milliers de clients ouvrant « Mes commandes » au coup de sifflet
 * lançaient autant de requêtes à la fois vers Flaix. Au-delà du plafond, un
 * appel attend son tour (file d'attente, premier arrivé premier servi) au lieu
 * de partir.
 *
 * Par instance du serveur : à deux instances, le plafond vers Flaix double.
 * Fonction PURE (aucune dépendance), testée dans `limiteur.spec.ts`.
 */
export class Limiteur {
  private enCours = 0;
  private readonly file: (() => void)[] = [];

  constructor(readonly plafond: number) {
    if (!(plafond >= 1)) throw new Error('Le plafond doit valoir au moins 1');
  }

  /** Appels en cours et en attente, pour le journal. */
  get etat(): { enCours: number; enAttente: number } {
    return { enCours: this.enCours, enAttente: this.file.length };
  }

  async executer<T>(tache: () => Promise<T>): Promise<T> {
    if (this.enCours >= this.plafond) {
      await new Promise<void>((tour) => this.file.push(tour));
    } else {
      this.enCours += 1;
    }
    try {
      return await tache();
    } finally {
      const suivant = this.file.shift();
      // La place passe directement au suivant : `enCours` ne bouge pas.
      if (suivant) suivant();
      else this.enCours -= 1;
    }
  }
}

/**
 * Traite `elements` avec au plus `concurrence` tâches à la fois — une file,
 * pas des paquets : un appel lent ne fait plus attendre les neuf autres
 * places (les paquets de dix attendaient le plus lent de chaque paquet).
 */
export async function traiterEnParallele<T>(
  elements: readonly T[],
  concurrence: number,
  traiter: (element: T) => Promise<void>,
): Promise<void> {
  let suivant = 0;
  const ouvrier = async () => {
    while (suivant < elements.length) {
      const i = suivant;
      suivant += 1;
      await traiter(elements[i]);
    }
  };
  await Promise.all(Array.from({ length: Math.max(1, Math.min(concurrence, elements.length)) }, ouvrier));
}

/** Un entier lu dans l'environnement, borné ; la valeur par défaut sinon. */
export function entierEnv(nom: string, defaut: number, min: number, max: number): number {
  const brut = process.env[nom]?.trim();
  if (!brut) return defaut;
  const n = Number(brut);
  return Number.isInteger(n) && n >= min && n <= max ? n : defaut;
}
