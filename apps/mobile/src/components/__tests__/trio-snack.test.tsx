/**
 * LE TRIO DE « AUCUNE COMMANDE EN COURS » (Rémi, 07/12/2026) : burger, soda,
 * hot-dog au trait, à la place du sac kraft (doublon avec la barre du bas).
 */
import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';

jest.mock('react-native-svg', () => ({
  __esModule: true,
  default: 'Svg',
  Ellipse: 'Ellipse',
  G: 'G',
  Path: 'Path',
  Rect: 'Rect',
}));
jest.mock('@lib/theme', () => ({ THEME: { orange: '#FD4000', ink: '#241f1d' } }), { virtual: true });
jest.mock(
  '@components/pastille-suivi',
  () => ({ ECLAIR: { largeur: 467, hauteur: 778, trace: 'M0 0 L1 1 Z' } }),
  { virtual: true },
);

import { TrioSnack } from '../trio-snack';

jest.setTimeout(30_000);

const rendre = async () => {
  let r!: TestRenderer.ReactTestRenderer;
  await act(async () => {
    r = TestRenderer.create(<TrioSnack />);
  });
  return r;
};

describe('TrioSnack', () => {
  it('trois dessins : burger, soda, hot-dog', async () => {
    const r = await rendre();
    // Trois dessins + trois ombres au sol.
    expect(r.root.findAllByType('Svg' as unknown as React.ElementType)).toHaveLength(6);
    await act(async () => r.unmount());
  });

  it('au trait anthracite, avec les touches orange de la marque — plus de kraft', async () => {
    const r = await rendre();
    const formes = [
      ...r.root.findAllByType('Path' as unknown as React.ElementType),
      ...r.root.findAllByType('Rect' as unknown as React.ElementType),
    ];
    expect(formes.some((f) => f.props.stroke === '#241f1d')).toBe(true);
    expect(formes.some((f) => f.props.fill === '#FD4000' || f.props.stroke === '#FD4000')).toBe(true);
    expect(formes.some((f) => f.props.fill === '#C8955C')).toBe(false);
    await act(async () => r.unmount());
  });

  it('caché au lecteur d’écran (le titre dit déjà tout)', async () => {
    const r = await rendre();
    expect(r.root.findAll((n) => n.props.accessibilityElementsHidden === true).length).toBeGreaterThan(0);
    await act(async () => r.unmount());
  });
});
