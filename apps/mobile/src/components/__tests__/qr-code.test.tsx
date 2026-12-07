/**
 * LE QR CODE : noir sur blanc par défaut (récompense, « mode scan ») ; blanc
 * sans fond sur la carte VOLT (Rémi, 07/12/2026).
 */
import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';

jest.mock('react-native-svg', () => ({ __esModule: true, default: 'Svg', Path: 'Path', Rect: 'Rect' }));
jest.mock(
  '@lib/qr',
  () => ({ matriceQr: () => [[true, false], [false, true]], cheminQr: () => 'M0 0h1v1h-1z' }),
  { virtual: true },
);

import { QrCode } from '../qr-code';

const rendre = (el: React.ReactElement) => {
  let r!: TestRenderer.ReactTestRenderer;
  act(() => {
    r = TestRenderer.create(el);
  });
  return r;
};

describe('QrCode', () => {
  it('noir sur fond blanc par défaut', () => {
    const r = rendre(<QrCode valeur="x" taille={100} />);
    expect(r.root.findByType('Rect' as unknown as React.ElementType).props.fill).toBe('#fff');
    expect(r.root.findByType('Path' as unknown as React.ElementType).props.fill).toBe('#000');
  });

  it('blanc sans fond pour la carte VOLT', () => {
    const r = rendre(<QrCode valeur="x" taille={100} couleur="#fff" fond={null} />);
    expect(r.root.findAllByType('Rect' as unknown as React.ElementType)).toHaveLength(0);
    expect(r.root.findByType('Path' as unknown as React.ElementType).props.fill).toBe('#fff');
  });
});
