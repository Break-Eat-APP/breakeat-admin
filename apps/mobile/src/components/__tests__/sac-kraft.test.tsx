/**
 * LE SAC KRAFT DE « AUCUNE COMMANDE EN COURS » (Rémi, 04/12/2026) : un sac qui
 * flotte, sans rond derrière, caché au lecteur d'écran.
 */
import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';

jest.mock('react-native-svg', () => ({
  __esModule: true,
  default: 'Svg',
  Circle: 'Circle',
  Ellipse: 'Ellipse',
  G: 'G',
  Path: 'Path',
}));
jest.mock('@lib/theme', () => ({ THEME: { orange: '#FD4000' } }), { virtual: true });
jest.mock(
  '@components/pastille-suivi',
  () => ({ ECLAIR: { largeur: 467, hauteur: 778, trace: 'M0 0 L1 1 Z' } }),
  { virtual: true },
);

import { SacKraft } from '../sac-kraft';

// Le premier rendu charge React Native (Animated) : ~4 s sans cache, et plus de
// 5 s (la limite par défaut) quand la CI fait tourner toutes les suites à la fois.
jest.setTimeout(30_000);

const rendre = async () => {
  let r!: TestRenderer.ReactTestRenderer;
  await act(async () => {
    r = TestRenderer.create(<SacKraft />);
  });
  return r;
};

describe('SacKraft', () => {
  it('dessine le sac et l’éclair orange de la marque', async () => {
    const r = await rendre();
    const traces = r.root.findAllByType('Path' as unknown as React.ElementType);
    expect(traces.some((p) => p.props.fill === '#FD4000')).toBe(true);
    expect(traces.some((p) => p.props.fill === '#C8955C')).toBe(true);
    await act(async () => r.unmount());
  });

  it('aucun rond de couleur derrière le sac', async () => {
    const r = await rendre();
    const cadre = r.root.findAll((n) => typeof n.props.style === 'object' && n.props.style?.borderRadius != null);
    expect(cadre).toHaveLength(0);
    await act(async () => r.unmount());
  });

  it('caché au lecteur d’écran (le titre dit déjà tout)', async () => {
    const r = await rendre();
    expect(r.root.findAll((n) => n.props.accessibilityElementsHidden === true).length).toBeGreaterThan(0);
    await act(async () => r.unmount());
  });
});
