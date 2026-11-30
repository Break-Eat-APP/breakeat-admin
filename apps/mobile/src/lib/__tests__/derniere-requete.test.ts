import { creerDerniereRequete } from '../derniere-requete';

describe('creerDerniereRequete — seule la dernière recherche compte (30/11/2026)', () => {
  it('« ga » puis « gap » : la réponse de « ga », arrivée après, est ignorée', async () => {
    const requetes = creerDerniereRequete();
    const affichee: string[] = [];
    const chercher = async (terme: string, delaiMs: number) => {
      const r = requetes.lancer();
      await new Promise<void>((ok) => setTimeout(ok, delaiMs));
      if (r.estCourante()) affichee.push(terme);
    };
    await Promise.all([chercher('ga', 30), chercher('gap', 5)]);
    expect(affichee).toEqual(['gap']);
  });

  it('lancer une recherche annule la précédente', () => {
    const requetes = creerDerniereRequete();
    const a = requetes.lancer();
    const b = requetes.lancer();
    expect(a.signal.aborted).toBe(true);
    expect(a.estCourante()).toBe(false);
    expect(b.signal.aborted).toBe(false);
    expect(b.estCourante()).toBe(true);
  });

  it('l’écran quitté : la recherche en cours est annulée et ne s’affiche plus', () => {
    const requetes = creerDerniereRequete();
    const r = requetes.lancer();
    requetes.abandonner();
    expect(r.signal.aborted).toBe(true);
    expect(r.estCourante()).toBe(false);
  });
});
