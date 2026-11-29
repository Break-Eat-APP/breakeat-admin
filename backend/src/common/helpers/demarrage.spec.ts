import { demarrerOuQuitter } from './demarrage';

describe('demarrerOuQuitter — un démarrage raté arrête le processus (29/11/2026)', () => {
  it('un démarrage réussi ne quitte pas', async () => {
    const quitter = jest.fn();
    const journal = jest.fn();
    await demarrerOuQuitter(async () => undefined, quitter, journal);
    expect(quitter).not.toHaveBeenCalled();
    expect(journal).not.toHaveBeenCalled();
  });

  it('une base injoignable au démarrage : on journalise et on sort en code 1', async () => {
    const quitter = jest.fn();
    const journal = jest.fn();
    const panne = new Error("Can't reach database server");
    await demarrerOuQuitter(
      async () => {
        throw panne;
      },
      quitter,
      journal,
    );
    expect(journal).toHaveBeenCalledWith(expect.stringContaining('Démarrage impossible'), panne);
    expect(quitter).toHaveBeenCalledWith(1);
  });
});
