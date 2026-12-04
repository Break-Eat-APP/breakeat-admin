/**
 * LA LIVE ACTIVITY D'UNE COMMANDE FLAIX (24/11/2026).
 */
jest.mock(
  '@lib/navigation-flaix',
  () => ({
    estChezFlaix: (url: string) => /^https:\/\/([a-z0-9-]+\.)*(synertic\.net|flaixlabs\.com)\//.test(url),
  }),
  { virtual: true },
);

import {
  idActiviteFlaix,
  jetonDeLActivite,
  jetonDeLAdresse,
  estMessageFermer,
  INTERCEPTION_PAGE_FLAIX,
  commandePasseeDuMessage,
  jetonDesLiens,
  jetonDuMessage,
  nouvellesCommandes,
  suivreCommandeFlaix,
  type DepsSuivi,
} from '../suivi-commande-flaix';

const JETON = '362c748824d856997af7591ced54310b';
const ETAT = {
  status: 'CREATED',
  statusLabel: 'Commande envoyée',
  orderNumber: '1003',
  pickupPoint: 'Burger king',
  updatedAt: '2026-11-24T20:00:00Z',
};

function deps(p: Partial<DepsSuivi> = {}): DepsSuivi & { demarrer: jest.Mock; suivre: jest.Mock } {
  return {
    suivre: jest.fn().mockResolvedValue(ETAT),
    activitesEnCours: jest.fn().mockResolvedValue([]),
    demarrer: jest.fn().mockResolvedValue('act-1'),
    liveActivityPossible: jest.fn().mockResolvedValue(true),
    attendre: jest.fn().mockResolvedValue(undefined),
    ...p,
  } as never;
}

describe('jeton de commande Flaix', () => {
  it('se lit dans l’adresse de suivi Flaix, avec ou sans /api/public', () => {
    expect(jetonDeLAdresse(`https://commande.flaix.bo.synertic.net/api/public/orders/${JETON}`)).toBe(JETON);
    expect(jetonDeLAdresse(`https://commande.flaix.bo.synertic.net/orders/${JETON}?x=1`)).toBe(JETON);
  });

  it('ne se lit ni hors de Flaix, ni sur une page qui n’est pas une commande', () => {
    expect(jetonDeLAdresse(`https://pirate.fr/orders/${JETON}`)).toBeNull();
    expect(jetonDeLAdresse('https://commande.flaix.bo.synertic.net/o/u2')).toBeNull();
    expect(jetonDeLAdresse(null)).toBeNull();
  });

  it('fait l’aller-retour avec l’identifiant de la Live Activity', () => {
    expect(jetonDeLActivite(idActiviteFlaix(JETON))).toBe(JETON);
    expect(jetonDeLActivite('6f1c0c2e-uuid-breakeat')).toBeNull();
  });
});

describe('suivre une commande Flaix', () => {
  it('démarre la Live Activity avec l’état rendu par le serveur', async () => {
    const d = deps();
    expect(await suivreCommandeFlaix(JETON, d)).toEqual({ issue: 'demarree', activityId: 'act-1' });
    expect(d.demarrer).toHaveBeenCalledWith(
      `flaix-${JETON}`,
      expect.objectContaining({ status: 'CREATED', orderNumber: '1003', estimatedReadyAt: null }),
    );
  });

  it('réessaie tant que Flaix ne liste pas encore la commande', async () => {
    const d = deps({ suivre: jest.fn().mockRejectedValueOnce(new Error('404')).mockResolvedValue(ETAT) });
    expect(await suivreCommandeFlaix(JETON, d)).toEqual({ issue: 'demarree', activityId: 'act-1' });
    expect(d.suivre).toHaveBeenCalledTimes(2);
  });

  it('abandonne sans erreur après 4 essais', async () => {
    const d = deps({ suivre: jest.fn().mockRejectedValue(new Error('404')) });
    await expect(suivreCommandeFlaix(JETON, d)).resolves.toEqual({ issue: 'a_retenter' });
    expect(d.suivre).toHaveBeenCalledTimes(4);
    expect(d.demarrer).not.toHaveBeenCalled();
  });

  it('ne démarre pas une seconde activité pour la même commande', async () => {
    const d = deps({ activitesEnCours: jest.fn().mockResolvedValue([{ orderId: `flaix-${JETON}` }]) });
    expect(await suivreCommandeFlaix(JETON, d)).toEqual({ issue: 'existante' });
    expect(d.demarrer).not.toHaveBeenCalled();
  });

  it('sur Android, le serveur suit quand même la commande (notification), sans Live Activity', async () => {
    const d = deps({ liveActivityPossible: jest.fn().mockResolvedValue(false) });
    expect(await suivreCommandeFlaix(JETON, d)).toEqual({ issue: 'sans_live_activity' });
    expect(d.suivre).toHaveBeenCalledTimes(1);
    expect(d.demarrer).not.toHaveBeenCalled();
  });
});

describe('l’issue du suivi (audit Codex du 26/11/2026)', () => {
  it('un démarrage refusé par iOS est à retenter', async () => {
    const d = deps({ demarrer: jest.fn().mockResolvedValue(null) });
    expect(await suivreCommandeFlaix(JETON, d)).toEqual({ issue: 'a_retenter' });
  });

  it('une erreur au démarrage est à retenter', async () => {
    const d = deps({ demarrer: jest.fn().mockRejectedValue(new Error('ActivityKit')) });
    expect(await suivreCommandeFlaix(JETON, d)).toEqual({ issue: 'a_retenter' });
  });
});

describe('reconnaître la commande sans jeton dans l’adresse (25/11/2026)', () => {
  it('lit le message de la page Flaix, et rien d’autre', () => {
    expect(jetonDuMessage(JSON.stringify({ type: 'flaix_commande', jeton: JETON }))).toBe(JETON);
    expect(jetonDuMessage(JSON.stringify({ type: 'autre', jeton: JETON }))).toBeNull();
    expect(jetonDuMessage(JSON.stringify({ type: 'flaix_commande', jeton: '../pirate' }))).toBeNull();
    expect(jetonDuMessage('pas du json')).toBeNull();
  });

  const OUVERTE = new Date('2026-11-25T18:14:30+01:00').getTime();
  const c = (id: string, passeeLe: string, enCours = true) => ({ id, passeeLe, enCours });

  it('repère la commande passée depuis l’ouverture (Flaix arrondit à la minute)', () => {
    const liste = [
      c('nouvelle', '2026-11-25T18:14:00+01:00'),
      c('ancienne', '2026-11-25T17:56:00+01:00'),
      c('deja-connue', '2026-11-25T18:15:00+01:00'),
      c('finie', '2026-11-25T18:16:00+01:00', false),
    ];
    expect(nouvellesCommandes(liste, new Set(['deja-connue']), OUVERTE)).toEqual(['nouvelle']);
  });
});

describe('« Fermer » dans la page Flaix (25/11/2026)', () => {
  it('reconnaît le message de fermeture, et seulement lui', () => {
    expect(estMessageFermer(JSON.stringify({ type: 'flaix_fermer' }))).toBe(true);
    expect(estMessageFermer(JSON.stringify({ type: 'flaix_commande', jeton: JETON }))).toBe(false);
    expect(estMessageFermer('fermer')).toBe(false);
    expect(estMessageFermer(null)).toBe(false);
  });
});

/**
 * LE REÇU ET « FERMER » DE LA PAGE FLAIX (essai de Rémi, 04/12/2026) : la page
 * envoie ses signaux à `window.parent`, c'est-à-dire à elle-même dans l'app.
 * Le script injecté les relaie. On l'exécute ici sur une fausse page.
 */
function fausssePage() {
  const envoyes: unknown[] = [];
  let ecouteur: ((e: { source: unknown; data: unknown }) => void) | null = null;
  const page: Record<string, unknown> = {
    ReactNativeWebView: { postMessage: (m: string) => envoyes.push(JSON.parse(m)) },
    addEventListener: (type: string, f: typeof ecouteur) => {
      if (type === 'message') ecouteur = f;
    },
    close: () => undefined,
  };
  new Function('window', INTERCEPTION_PAGE_FLAIX)(page);
  const recevoir = (data: unknown, source: unknown = page) => ecouteur?.({ source, data });
  return { page, envoyes, recevoir };
}

describe('les signaux de la page Flaix relayés à l’app (04/12/2026)', () => {
  const ORDER = {
    external_ref: 'A12',
    live_url: '/o/plk/suivi',
    receipt_url: `/api/public/orders/${JETON}/receipt.pdf`,
    receipt_email: 'client@exemple.fr',
  };

  it('reçu (« order_created ») : la commande passée est relayée avec ses liens, SANS l’e-mail', () => {
    const f = fausssePage();
    f.recevoir({ source: 'flaix', type: 'order_created', order: ORDER });
    expect(f.envoyes).toEqual([{ type: 'flaix_commande_passee', liens: [ORDER.live_url, ORDER.receipt_url] }]);
    expect(JSON.stringify(f.envoyes)).not.toContain('client@exemple.fr');
  });

  it('« Fermer » (« closed ») et window.close() : fermeture relayée', () => {
    const f = fausssePage();
    f.recevoir({ source: 'flaix', type: 'closed' });
    (f.page.close as () => void)();
    expect(f.envoyes).toEqual([{ type: 'flaix_fermer' }, { type: 'flaix_fermer' }]);
  });

  it('ignore les autres messages, et ceux d’un cadre glissé dans la page', () => {
    const f = fausssePage();
    f.recevoir({ source: 'flaix', type: 'ready' });
    f.recevoir({ type: 'order_created', order: ORDER });
    f.recevoir('texte');
    f.recevoir({ source: 'flaix', type: 'closed' }, { autreCadre: true });
    expect(f.envoyes).toEqual([]);
  });

  it('tire le jeton du lien de reçu ou de suivi', () => {
    expect(jetonDesLiens(['/o/plk/suivi', `/api/public/orders/${JETON}/receipt.pdf`])).toBe(JETON);
    expect(jetonDesLiens([`https://commande.flaix.bo.synertic.net/orders/${JETON}`, null])).toBe(JETON);
    expect(jetonDesLiens(['/o/plk', undefined])).toBeNull();
    expect(jetonDesLiens('pas une liste')).toBeNull();
  });

  it('lit le message relayé', () => {
    const liens = [null, `/api/public/orders/${JETON}/receipt.pdf`];
    expect(commandePasseeDuMessage(JSON.stringify({ type: 'flaix_commande_passee', liens }))).toEqual({ jeton: JETON });
    expect(commandePasseeDuMessage(JSON.stringify({ type: 'flaix_commande_passee', liens: [] }))).toEqual({ jeton: null });
    expect(commandePasseeDuMessage(JSON.stringify({ type: 'flaix_fermer' }))).toBeNull();
    expect(commandePasseeDuMessage('{')).toBeNull();
  });
});
