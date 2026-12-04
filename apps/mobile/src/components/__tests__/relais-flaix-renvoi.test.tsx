/**
 * LA COMMANDE FLAIX PASSÉE MÈNE À « MES COMMANDES » (demande de Rémi, 04/12/2026).
 *
 * Rendu réel du relais (la WebView remplacée par un élément simple) : on
 * simule ce que la page Flaix fait après le paiement et on regarde où l'app
 * emmène le client.
 */
import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';

const mockEtatApp = { courant: 'active' as string };
const mockNavigate = jest.fn();
const mockEmit = jest.fn();
const mockLireListe = jest.fn();
const mockSuivreDansLApp = jest.fn();

jest.mock('react-native', () => ({
  View: 'View',
  Text: 'Text',
  Pressable: 'Pressable',
  ActivityIndicator: 'ActivityIndicator',
  StyleSheet: { create: (s: unknown) => s },
  AppState: {
    get currentState() {
      return mockEtatApp.courant;
    },
    addEventListener: () => ({ remove: () => undefined }),
  },
  DeviceEventEmitter: { emit: (...a: unknown[]) => mockEmit(...a) },
}));
jest.mock('react-native-webview', () => ({ WebView: 'WebView' }));
jest.mock('@expo/vector-icons/Ionicons', () => 'Ionicons');
jest.mock('@lib/theme', () => ({ THEME: new Proxy({}, { get: () => '#000' }), FONT: new Proxy({}, { get: () => 'f' }) }), {
  virtual: true,
});
jest.mock('@lib/navigation-flaix', () => jest.requireActual('../../lib/navigation-flaix'), { virtual: true });
jest.mock('@lib/suivi-commande-flaix', () => jest.requireActual('../../lib/suivi-commande-flaix'), { virtual: true });
// Le signal relit tout de suite (au lieu d'attendre 3 s que la page se pose).
jest.mock(
  '@lib/signal-commande-flaix',
  () => ({
    creerSignalCommandeFlaix: (d: { lire: () => Promise<unknown> }) => ({
      planifier: () => void d.lire().catch(() => undefined),
      maintenant: () => d.lire().then(() => undefined, () => undefined),
    }),
  }),
  { virtual: true },
);
jest.mock(
  '@lib/api/mobile-api',
  () => ({ apiGetMesCommandesFlaix: () => mockLireListe(), apiSuivreCommandeFlaix: jest.fn(async () => ({})) }),
  { virtual: true },
);
jest.mock('@store/auth.store', () => ({ useAuthStore: { getState: () => ({ token: 'jeton' }) } }), { virtual: true });
jest.mock('@navigation/nav-ref', () => ({ navigateTo: (n: string) => mockNavigate(n) }), { virtual: true });
jest.mock(
  '@lib/live-activity-tracking',
  () => ({ suivreCommandeFlaixDansLApp: (j: string) => mockSuivreDansLApp(j) }),
  { virtual: true },
);
jest.mock('@lib/hooks/use-deep-links', () => ({ EVT_COMMANDES_A_RECHARGER: 'recharger' }), { virtual: true });

import { RelaisFlaix } from '../relais-flaix.native';

const PAGE = 'https://commande.flaix.bo.synertic.net/o/le-dome';
const commande = (jeton: string) => JSON.stringify({ type: 'flaix_commande', jeton });
const enCours = (id: string, passeeLe = new Date().toISOString()) => ({ id, enCours: true, passeeLe });

type Rendu = TestRenderer.ReactTestRenderer;
const vue = (r: Rendu) => r.root.findByType('WebView' as unknown as React.ElementType).props;
const message = async (r: Rendu, data: string) => {
  await act(async () => {
    vue(r).onMessage({ nativeEvent: { data } });
  });
};
const pagePosee = async (r: Rendu) => {
  await act(async () => {
    vue(r).onNavigationStateChange({ url: PAGE, loading: false });
  });
};

async function ouvrir(): Promise<Rendu> {
  let r!: Rendu;
  await act(async () => {
    r = TestRenderer.create(<RelaisFlaix url={PAGE} titre="Le Dôme" />);
  });
  return r;
}

beforeEach(() => {
  mockEtatApp.courant = 'active';
  mockNavigate.mockReset();
  mockEmit.mockReset();
  mockLireListe.mockReset();
  mockSuivreDansLApp.mockReset();
  mockSuivreDansLApp.mockResolvedValue({ issue: 'demarree', activityId: 'a' });
  // À l'ouverture : une ancienne commande, déjà connue.
  mockLireListe.mockResolvedValue({ commandes: [enCours('ancienne1', '2026-12-04T08:00:00Z')] });
});

describe('après une commande Flaix, direction « Mes commandes »', () => {
  it('commande reconnue (message de la page) : « Mes commandes », puis l’écran se relit', async () => {
    const r = await ouvrir();
    await message(r, commande('jetonABC123'));
    expect(mockNavigate).toHaveBeenCalledWith('Commandes');
    expect(mockSuivreDansLApp).toHaveBeenCalledWith('jetonABC123');
    expect(mockEmit).toHaveBeenCalledWith('recharger');
  });

  it('une seule fois par ouverture de la page', async () => {
    const r = await ouvrir();
    await message(r, commande('jetonABC123'));
    await message(r, commande('jetonDEF456'));
    expect(mockNavigate).toHaveBeenCalledTimes(1);
  });

  it('commande reconnue dans la liste relue après le paiement', async () => {
    const r = await ouvrir();
    mockLireListe.mockResolvedValue({ commandes: [enCours('ancienne1', '2026-12-04T08:00:00Z'), enCours('nouvelle99')] });
    await pagePosee(r);
    expect(mockSuivreDansLApp).toHaveBeenCalledWith('nouvelle99');
    expect(mockNavigate).toHaveBeenCalledWith('Commandes');
  });

  it('liste de départ illisible : la commande est suivie, mais le client n’est PAS emmené', async () => {
    mockLireListe.mockRejectedValueOnce(new Error('réseau'));
    const r = await ouvrir();
    mockLireListe.mockResolvedValue({ commandes: [enCours('nouvelle99')] });
    await pagePosee(r);
    expect(mockSuivreDansLApp).toHaveBeenCalledWith('nouvelle99');
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it('app en arrière-plan : pas de navigation (la détection reviendra au retour)', async () => {
    const r = await ouvrir();
    mockEtatApp.courant = 'background';
    await message(r, commande('jetonABC123'));
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it('page déjà fermée : la relecture de filet n’emmène pas le client ailleurs', async () => {
    const r = await ouvrir();
    mockLireListe.mockResolvedValue({ commandes: [enCours('nouvelle99')] });
    await act(async () => {
      r.unmount();
    });
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it('« Fermer » mène à « Mes commandes » ; la commande reconnue ensuite n’y renvoie pas une 2e fois', async () => {
    const r = await ouvrir();
    await message(r, JSON.stringify({ type: 'flaix_fermer' }));
    await message(r, commande('jetonABC123'));
    expect(mockNavigate).toHaveBeenCalledTimes(1);
  });

  it('suivi impossible (commande pas encore listée) : pas de relecture inutile de l’écran', async () => {
    mockSuivreDansLApp.mockResolvedValue({ issue: 'a_retenter' });
    const r = await ouvrir();
    await message(r, commande('jetonABC123'));
    expect(mockNavigate).toHaveBeenCalledWith('Commandes');
    expect(mockEmit).not.toHaveBeenCalled();
  });
});

/**
 * LE REÇU FLAIX (essai de Rémi, 04/12/2026) : l'app restait sur le reçu, et
 * « Fermer » n'y faisait rien. La page dit maintenant elle-même que la
 * commande est passée (relayé par le script injecté).
 */
describe('le reçu Flaix et son bouton « Fermer »', () => {
  const JETON = '362c748824d856997af7591ced54310b';
  const recu = (liens: unknown[] = ['/o/plk/suivi', `/api/public/orders/${JETON}/receipt.pdf`]) =>
    JSON.stringify({ type: 'flaix_commande_passee', liens });
  const fermer = JSON.stringify({ type: 'flaix_fermer' });
  const avancer = async (ms: number) => {
    await act(async () => {
      jest.advanceTimersByTime(ms);
    });
  };

  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('reçu : suivi tout de suite, « Mes commandes » après le temps de lire le reçu', async () => {
    const r = await ouvrir();
    await message(r, recu());
    expect(mockSuivreDansLApp).toHaveBeenCalledWith(JETON);
    expect(mockNavigate).not.toHaveBeenCalled();
    await avancer(3_900);
    expect(mockNavigate).not.toHaveBeenCalled();
    await avancer(200);
    expect(mockNavigate).toHaveBeenCalledWith('Commandes');
    expect(mockNavigate).toHaveBeenCalledTimes(1);
  });

  it('reçu sans jeton dans les liens : la liste est relue, et « Mes commandes » s’ouvre quand même', async () => {
    const r = await ouvrir();
    const lecturesAvant = mockLireListe.mock.calls.length;
    await message(r, recu(['/o/plk/suivi']));
    expect(mockLireListe.mock.calls.length).toBeGreaterThan(lecturesAvant);
    await avancer(4_000);
    expect(mockNavigate).toHaveBeenCalledWith('Commandes');
  });

  it('« Fermer » sur le reçu : « Mes commandes » tout de suite, et une seule fois', async () => {
    const r = await ouvrir();
    await message(r, recu());
    await message(r, fermer);
    expect(mockNavigate).toHaveBeenCalledTimes(1);
    await avancer(10_000);
    expect(mockNavigate).toHaveBeenCalledTimes(1);
  });

  it('une deuxième commande sur la même page renvoie de nouveau', async () => {
    const r = await ouvrir();
    await message(r, recu());
    await message(r, fermer);
    await message(r, recu(['/o/plk/suivi', '/api/public/orders/autrejeton123/receipt.pdf']));
    await avancer(4_000);
    expect(mockNavigate).toHaveBeenCalledTimes(2);
  });

  it('page quittée avant la fin du délai : pas de renvoi', async () => {
    const r = await ouvrir();
    await message(r, recu());
    await act(async () => {
      r.unmount();
    });
    await avancer(10_000);
    expect(mockNavigate).not.toHaveBeenCalled();
  });
});
