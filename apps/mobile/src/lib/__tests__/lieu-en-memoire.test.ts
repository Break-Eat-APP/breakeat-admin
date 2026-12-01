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

beforeEach(() => oublierLesFiches());

describe('lieu en mémoire', () => {
  it('rend la fiche gardée tant qu’elle est récente, puis l’oublie', () => {
    garderFiche(lieu('a'), 1_000);
    expect(ficheGardee('a', 1_000 + DUREE_FICHE_MS)?.id).toBe('a');
    expect(ficheGardee('a', 1_001 + DUREE_FICHE_MS)).toBeNull();
    expect(ficheGardee('a', 1_000)).toBeNull();
  });

  it('ne garde que les fiches les plus récentes', () => {
    for (let i = 0; i <= FICHES_MAX; i++) garderFiche(lieu(`l${i}`), 1_000);
    expect(ficheGardee('l0', 1_000)).toBeNull();
    expect(ficheGardee(`l${FICHES_MAX}`, 1_000)).not.toBeNull();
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
    const p1 = chargerFiche('a', undefined, charger, precharger);
    const p2 = chargerFiche('a', { lat: 1, lng: 2 }, charger, precharger);
    expect(charger).toHaveBeenCalledTimes(1);
    resoudre(lieu('a'));
    await expect(p1).resolves.toMatchObject({ id: 'a' });
    await expect(p2).resolves.toMatchObject({ id: 'a' });
    expect(precharger).toHaveBeenCalledTimes(4);
    expect(ficheGardee('a')).not.toBeNull();
    // La requête suivante repart (l'écran relit à chaque retour).
    await chargerFiche('a', undefined, () => Promise.resolve(lieu('a')), () => undefined);
    expect(charger).toHaveBeenCalledTimes(1);
  });

  it('une erreur remonte et ne garde rien', async () => {
    const charger = jest.fn(() => Promise.reject(new Error('hors ligne')));
    await expect(chargerFiche('b', undefined, charger, () => undefined)).rejects.toThrow('hors ligne');
    expect(ficheGardee('b')).toBeNull();
    // Pas de requête bloquée en vol : la suivante repart.
    await expect(chargerFiche('b', undefined, charger, () => undefined)).rejects.toThrow();
    expect(charger).toHaveBeenCalledTimes(2);
  });
});
