/**
 * La fiche d'un lieu gardée et préparée (01/12/2026) : l'écran du lieu
 * s'affiche sans attendre, une seule requête par lieu, images préchargées.
 */
import type { PublicVenue } from '../api/mobile-api';
import {
  DUREE_FICHE_MS,
  FICHES_MAX,
  MATCHS_PRECHARGES,
  chargerFiche,
  ficheGardee,
  garderFiche,
  imagesDeLaFiche,
  oublierLesFiches,
} from '../lieu-en-memoire';

function lieu(id: string, extra: Partial<PublicVenue> = {}): PublicVenue {
  return {
    id,
    name: `Lieu ${id}`,
    photoUrl: 'https://img/photo.webp',
    imageUrl: 'https://img/logo.png',
    saison: [
      { opponentLogoUrl: 'https://img/joue.png', posterUrl: 'https://img/vieille.jpg', passe: true },
      { opponentLogoUrl: 'https://img/a.png', posterUrl: 'https://img/affiche.jpg', passe: false },
      { opponentLogoUrl: 'https://img/a.png', posterUrl: 'https://img/autre.jpg', passe: false },
      { opponentLogoUrl: null, posterUrl: null, passe: false },
    ],
    ...extra,
  } as unknown as PublicVenue;
}

const A = 'compte-a';
const B = 'compte-b';

beforeEach(() => oublierLesFiches());

describe('lieu en mémoire', () => {
  it('rend la fiche gardée tant qu’elle est récente, puis l’oublie', () => {
    garderFiche(lieu('a'), A, 1_000);
    expect(ficheGardee('a', A, 1_000 + DUREE_FICHE_MS)?.id).toBe('a');
    expect(ficheGardee('a', A, 1_001 + DUREE_FICHE_MS)).toBeNull();
    expect(ficheGardee('a', A, 1_000)).toBeNull();
  });

  it('ne garde que les fiches les plus récentes', () => {
    for (let i = 0; i <= FICHES_MAX; i++) garderFiche(lieu(`l${i}`), A, 1_000);
    expect(ficheGardee('l0', A, 1_000)).toBeNull();
    expect(ficheGardee(`l${FICHES_MAX}`, A, 1_000)).not.toBeNull();
  });

  it('la première vue seulement : pas de match joué, l’affiche du prochain, chaque image une fois', () => {
    expect(imagesDeLaFiche(lieu('a'))).toEqual([
      'https://img/photo.webp',
      'https://img/logo.png',
      'https://img/affiche.jpg',
      'https://img/a.png',
    ]);
  });

  it(`borne les blasons aux ${MATCHS_PRECHARGES} prochains matchs`, () => {
    const saison = Array.from({ length: 30 }, (_, i) => ({ opponentLogoUrl: `https://img/${i}.png`, posterUrl: null, passe: false }));
    const urls = imagesDeLaFiche(lieu('b', { saison, photoUrl: null, imageUrl: null } as never));
    expect(urls).toHaveLength(MATCHS_PRECHARGES);
    expect(urls[0]).toBe('https://img/0.png');
  });

  it('une seule requête en vol par lieu, la fiche gardée, les images préchargées', async () => {
    let resoudre!: (l: PublicVenue) => void;
    const charger = jest.fn(() => new Promise<PublicVenue>((r) => (resoudre = r)));
    const precharger = jest.fn(() => Promise.reject(new Error('réseau')));
    const p1 = chargerFiche('a', undefined, A, charger, precharger);
    const p2 = chargerFiche('a', { lat: 1, lng: 2 }, A, charger, precharger);
    expect(charger).toHaveBeenCalledTimes(1);
    resoudre(lieu('a'));
    await expect(p1).resolves.toMatchObject({ id: 'a' });
    await expect(p2).resolves.toMatchObject({ id: 'a' });
    expect(precharger).toHaveBeenCalledTimes(4);
    expect(ficheGardee('a', A)).not.toBeNull();
    // La requête suivante repart (l'écran relit à chaque retour).
    await chargerFiche('a', undefined, A, () => Promise.resolve(lieu('a')), () => undefined);
    expect(charger).toHaveBeenCalledTimes(1);
  });

  it('une erreur remonte et ne garde rien', async () => {
    const charger = jest.fn(() => Promise.reject(new Error('hors ligne')));
    await expect(chargerFiche('b', undefined, A, charger, () => undefined)).rejects.toThrow('hors ligne');
    expect(ficheGardee('b', A)).toBeNull();
    // Pas de requête bloquée en vol : la suivante repart.
    await expect(chargerFiche('b', undefined, A, charger, () => undefined)).rejects.toThrow();
    expect(charger).toHaveBeenCalledTimes(2);
  });
});

describe('cloisonné par compte (audit Codex du 01/12/2026)', () => {
  it('la fiche du compte A n’est montrée ni au compte B ni sans compte', () => {
    garderFiche(lieu('a'), A);
    expect(ficheGardee('a', A)).not.toBeNull();
    expect(ficheGardee('a', B)).toBeNull();
    expect(ficheGardee('a', null)).toBeNull();
  });

  it('deux comptes ne partagent pas une lecture en vol', async () => {
    const charger = jest.fn(() => Promise.resolve(lieu('a')));
    await Promise.all([
      chargerFiche('a', undefined, A, charger, () => undefined),
      chargerFiche('a', undefined, B, charger, () => undefined),
    ]);
    expect(charger).toHaveBeenCalledTimes(2);
  });

  it('déconnecté : tout est oublié, et une lecture partie avant ne garde rien', async () => {
    garderFiche(lieu('x'), A);
    let resoudre!: (l: PublicVenue) => void;
    const p = chargerFiche('a', undefined, A, () => new Promise<PublicVenue>((r) => (resoudre = r)), () => undefined);
    oublierLesFiches();
    resoudre(lieu('a'));
    await p;
    expect(ficheGardee('x', A)).toBeNull();
    expect(ficheGardee('a', A)).toBeNull();
  });
});
