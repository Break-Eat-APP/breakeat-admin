import {
  ABSENCE_AVANT_RELANCE_MS,
  aMontrer,
  lienMiseAJour,
  PAUSE_COMMANDE_MS,
  RAPPEL_CONSEILLEE_MS,
  relanceAutorisee,
  type DecisionVersion,
} from '../version-app';

jest.mock('../fiche-store', () => ({ APP_STORE_ID: '123', PACKAGE_ANDROID: 'com.exemple' }));

const decision = (statut: DecisionVersion['statut'], conseillee: string | null = '1.1.6'): DecisionVersion => ({
  statut,
  versionMinimale: '1.1.4',
  versionConseillee: conseillee,
  message: null,
});
const T = 1_000_000_000_000;
const sansEtat = { pauseJusqua: null, conseilleeVue: null };

describe('version-app', () => {
  it('à jour, ou serveur muet : rien', () => {
    expect(aMontrer(null, sansEtat, T)).toBeNull();
    expect(aMontrer(decision('a_jour'), sansEtat, T)).toBeNull();
  });

  it('obligatoire : bloque, sauf pendant la pause « commande en cours »', () => {
    expect(aMontrer(decision('obligatoire'), sansEtat, T)).toBe('obligatoire');
    expect(aMontrer(decision('obligatoire'), { pauseJusqua: T + PAUSE_COMMANDE_MS, conseilleeVue: null }, T)).toBeNull();
    expect(aMontrer(decision('obligatoire'), { pauseJusqua: T - 1, conseilleeVue: null }, T)).toBe('obligatoire');
  });

  it('conseillée : proposée, puis pas avant 3 jours pour la même version', () => {
    expect(aMontrer(decision('conseillee'), sansEtat, T)).toBe('conseillee');
    const vue = { pauseJusqua: null, conseilleeVue: { version: '1.1.6', le: T } };
    expect(aMontrer(decision('conseillee'), vue, T + 1000)).toBeNull();
    expect(aMontrer(decision('conseillee'), vue, T + RAPPEL_CONSEILLEE_MS)).toBe('conseillee');
    // Une version conseillée PLUS RÉCENTE se propose tout de suite.
    expect(aMontrer(decision('conseillee', '1.1.7'), vue, T + 1000)).toBe('conseillee');
  });

  it('relance seulement si prête, après 10 minutes d’absence, hors commande et paiement', () => {
    const ok = { prete: true, absentDepuisMs: ABSENCE_AVANT_RELANCE_MS, ecran: 'Lieux' };
    expect(relanceAutorisee(ok)).toBe(true);
    expect(relanceAutorisee({ ...ok, prete: false })).toBe(false);
    expect(relanceAutorisee({ ...ok, absentDepuisMs: ABSENCE_AVANT_RELANCE_MS - 1 })).toBe(false);
    expect(relanceAutorisee({ ...ok, absentDepuisMs: null })).toBe(false);
    for (const ecran of ['Checkout', 'FlaixOrder', 'SuiviFlaix', 'OrderTracking', 'Recompense']) {
      expect(relanceAutorisee({ ...ok, ecran })).toBe(false);
    }
  });

  it('le lien du store, par plateforme ; rien sur le web', () => {
    expect(lienMiseAJour('ios')).toEqual({ app: 'itms-apps://apps.apple.com/app/id123', web: 'https://apps.apple.com/app/id123' });
    expect(lienMiseAJour('android')?.app).toBe('market://details?id=com.exemple');
    expect(lienMiseAJour('web')).toBeNull();
  });
});
