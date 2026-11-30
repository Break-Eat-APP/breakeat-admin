import { Limiteur, entierEnv, traiterEnParallele } from './limiteur';

const attendre = (ms: number) => new Promise((r) => setTimeout(r, ms));

describe('Limiteur (audit Codex du 30/11/2026)', () => {
  it('ne laisse jamais passer plus que le plafond à la fois, et sert tout le monde', async () => {
    const l = new Limiteur(3);
    let simultanes = 0;
    let pic = 0;
    const resultats = await Promise.all(
      Array.from({ length: 20 }, (_, i) =>
        l.executer(async () => {
          simultanes += 1;
          pic = Math.max(pic, simultanes);
          await attendre(2);
          simultanes -= 1;
          return i;
        }),
      ),
    );
    expect(pic).toBe(3);
    expect(resultats).toEqual(Array.from({ length: 20 }, (_, i) => i));
    expect(l.etat).toEqual({ enCours: 0, enAttente: 0 });
  });

  it('une tâche en erreur libère sa place', async () => {
    const l = new Limiteur(1);
    await expect(l.executer(async () => Promise.reject(new Error('Flaix muet')))).rejects.toThrow('Flaix muet');
    await expect(l.executer(async () => 'suivant')).resolves.toBe('suivant');
    expect(l.etat).toEqual({ enCours: 0, enAttente: 0 });
  });

  it('refuse un plafond nul', () => {
    expect(() => new Limiteur(0)).toThrow();
  });
});

describe('traiterEnParallele', () => {
  it('traite tout, avec au plus N tâches à la fois', async () => {
    let simultanes = 0;
    let pic = 0;
    const vus: number[] = [];
    await traiterEnParallele([1, 2, 3, 4, 5, 6, 7], 3, async (n) => {
      simultanes += 1;
      pic = Math.max(pic, simultanes);
      await attendre(n % 3);
      vus.push(n);
      simultanes -= 1;
    });
    expect(pic).toBe(3);
    expect(vus.sort()).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it('une liste vide ne fait rien', async () => {
    const traiter = jest.fn();
    await traiterEnParallele([], 10, traiter);
    expect(traiter).not.toHaveBeenCalled();
  });
});

describe('entierEnv', () => {
  afterEach(() => {
    delete process.env.ESSAI_LIMITEUR;
  });

  it('lit un entier dans les bornes, sinon garde la valeur par défaut', () => {
    expect(entierEnv('ESSAI_LIMITEUR', 300, 10, 5000)).toBe(300);
    process.env.ESSAI_LIMITEUR = '600';
    expect(entierEnv('ESSAI_LIMITEUR', 300, 10, 5000)).toBe(600);
    process.env.ESSAI_LIMITEUR = '9999';
    expect(entierEnv('ESSAI_LIMITEUR', 300, 10, 5000)).toBe(300);
    process.env.ESSAI_LIMITEUR = 'beaucoup';
    expect(entierEnv('ESSAI_LIMITEUR', 300, 10, 5000)).toBe(300);
    process.env.ESSAI_LIMITEUR = '2.5';
    expect(entierEnv('ESSAI_LIMITEUR', 300, 10, 5000)).toBe(300);
  });
});
