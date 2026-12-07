/**
 * « METS À JOUR BREAKEAT » (07/12/2026, ADR-0025) : l'écran obligatoire n'a
 * pas de « Plus tard », mais laisse toujours ouvrir une commande en cours.
 */
import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';

jest.mock('@components/eclair', () => ({ Eclair: () => null }), { virtual: true });
jest.mock(
  '@lib/theme',
  () => ({
    THEME: { orange: '#FD4000', orangeDark: '#DA3702', ink: '#241f1d', inkSoft: '#6b6460' },
    HEAD: { bold: 'b', extrabold: 'xb' },
    FONT: { regular: 'r', semibold: 's' },
  }),
  { virtual: true },
);
jest.mock(
  '@lib/version-app',
  () => ({ lienMiseAJour: () => ({ app: 'itms-apps://x', web: 'https://x' }), nomDuStore: () => "l'App Store" }),
  { virtual: true },
);

import { Text } from 'react-native';
import { MiseAJourApp } from '../mise-a-jour-app';

jest.setTimeout(30_000);

const textes = (r: TestRenderer.ReactTestRenderer) =>
  r.root.findAllByType(Text).map((t) => [].concat(t.props.children).join(''));

const rendre = async (mode: 'obligatoire' | 'conseillee' | null, props: Partial<React.ComponentProps<typeof MiseAJourApp>> = {}) => {
  let r!: TestRenderer.ReactTestRenderer;
  await act(async () => {
    r = TestRenderer.create(
      <MiseAJourApp mode={mode} message="La nouvelle carte VOLT" onPlusTard={jest.fn()} onCommandeEnCours={jest.fn()} {...props} />,
    );
  });
  return r;
};

describe('MiseAJourApp', () => {
  it('obligatoire : pas de « Plus tard », mais « J’ai une commande en cours »', async () => {
    const surCommande = jest.fn();
    const r = await rendre('obligatoire', { onCommandeEnCours: surCommande });
    const t = textes(r);
    expect(t).toContain('Mets à jour BreakEat');
    expect(t).toContain('La nouvelle carte VOLT');
    expect(t).not.toContain('Plus tard');
    const lien = r.root.findAll((n) => n.props.accessibilityRole === 'button' && typeof n.props.onPress === 'function');
    await act(async () => lien[lien.length - 1].props.onPress());
    expect(surCommande).toHaveBeenCalled();
    await act(async () => r.unmount());
  });

  it('conseillée : « Plus tard »', async () => {
    const r = await rendre('conseillee');
    expect(textes(r)).toContain('Plus tard');
    await act(async () => r.unmount());
  });
});
