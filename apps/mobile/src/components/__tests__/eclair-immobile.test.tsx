/**
 * L'ÉCLAIR ET LE TRIO RESTENT IMMOBILES (Rémi, 07/12/2026 : « l'éclair doit
 * rester statique, il n'y a que le sac de commande qui bouge »).
 */
import React from 'react';
import { Animated } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';

jest.mock('react-native-svg', () => ({
  __esModule: true,
  default: 'Svg',
  Defs: 'Defs',
  Ellipse: 'Ellipse',
  G: 'G',
  LinearGradient: 'LinearGradient',
  Path: 'Path',
  Rect: 'Rect',
  Stop: 'Stop',
}));
jest.mock('@lib/theme', () => ({ THEME: { orange: '#FD4000', ink: '#241f1d' } }), { virtual: true });
jest.mock(
  '@components/pastille-suivi',
  () => ({ ECLAIR: { largeur: 467, hauteur: 778, trace: 'M0 0 L1 1 Z' } }),
  { virtual: true },
);

import { Eclair } from '../eclair';
import { TrioSnack } from '../trio-snack';

jest.setTimeout(30_000);

describe('éclair et trio immobiles', () => {
  it('aucune animation lancée', async () => {
    const boucle = jest.spyOn(Animated, 'loop');
    const minuterie = jest.spyOn(Animated, 'timing');
    let r!: TestRenderer.ReactTestRenderer;
    await act(async () => {
      r = TestRenderer.create(
        <>
          <Eclair taille={54} teinte="jaune" />
          <TrioSnack />
        </>,
      );
    });
    expect(boucle).not.toHaveBeenCalled();
    expect(minuterie).not.toHaveBeenCalled();
    await act(async () => r.unmount());
  });
});
