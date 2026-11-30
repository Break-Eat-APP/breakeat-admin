/**
 * UN PLAFOND D'APPELS SIMULTANÉS (audit Codex du 30/11/2026, capacité).
 *
 * Chaque appel à Flaix avait son délai (5 s), mais rien ne bornait leur
 * NOMBRE : des milliers de clients ouvrant « Mes commandes » au coup de sifflet
 * lançaient autant de requêtes à la fois vers Flaix. Au-delà du plafond, un
 * appel attend son tour (file d'attente, premier arrivé premier servi).
 *
 * LA FILE EST BORNÉE (revue Codex du 30/11/2026, P1) : en longueur
 * (`fileMax`) et en durée (`attenteMaxMs`). Une demande qui ne trouve pas de
 * place, ou qui attend trop, est REFUSÉE tout de suite (`FileSaturee`) :
 * l'appelant répond « Flaix indisponible pour le moment » au lieu de garder
 * la requête en mémoire de longues minutes après que le client a abandonné.
 * Le délai total d'un appel vaut donc au plus attente + délai réseau.
 *
 * Par instance du serveur : à deux instances, le plafond vers Flaix double.
 * PUR (aucune dépendance), testé dans `limiteur.spec.ts`.
 */
export class FileSaturee extends Error {
  constructor(raison: 'pleine' | 'attente') {
    super(raison === 'pleine' ? 'File d’appels Flaix pleine' : 'Attente trop longue avant un appel Flaix');
    this.name = 'FileSaturee';
  }
}

interface Attente {
  servir: () => void;
  refuser: (e: Error) => void;
  minuteur: ReturnType<typeof setTimeout>;
}

export class Limiteur {
  private enCours = 0;
  private readonly file: Attente[] = [];
  private refusees = 0;

  constructor(
    readonly plafond: number,
    readonly fileMax = Number.POSITIVE_INFINITY,
    readonly attenteMaxMs = Number.POSITIVE_INFINITY,
  ) {
    if (!(plafond >= 1)) throw new Error('Le plafond doit valoir au moins 1');
  }

  /** Appels en cours, en attente, et refusés depuis le démarrage (pour le journal). */
  get etat(): { enCours: number; enAttente: number; refusees: number } {
    return { enCours: this.enCours, enAttente: this.file.length, refusees: this.refusees };
  }

  async executer<T>(tache: () => Promise<T>): Promise<T> {
    if (this.enCours >= this.plafond) {
      if (this.file.length >= this.fileMax) {
        this.refusees += 1;
        throw new FileSaturee('pleine');
      }
      await new Promise<void>((servir, refuser) => {
        const attente: Attente = {
          servir: () => {
            clearTimeout(attente.minuteur);
            servir();
          },
          refuser,
          minuteur: setTimeout(() => {
            // Trop attendu : retirée de la file, refusée.
            const i = this.file.indexOf(attente);
            if (i >= 0) this.file.splice(i, 1);
            this.refusees += 1;
            refuser(new FileSaturee('attente'));
          }, Math.min(this.attenteMaxMs, 2_147_000_000)),
        };
        this.file.push(attente);
      });
    } else {
      this.enCours += 1;
    }
    try {
      return await tache();
    } finally {
      const suivant = this.file.shift();
      // La place passe directement au suivant : `enCours` ne bouge pas.
      if (suivant) suivant.servir();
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
