/**
 * LE FIL DES ÉTAPES DU TICKET (proposition D, Rémi, 04/12/2026).
 */
import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';

jest.mock('@expo/vector-icons/Ionicons', () => 'Ionicons');
jest.mock(
  '@lib/theme',
  () => ({ THEME: { ink: '#241f1d', orange: '#FD4000', orangeDark: '#DA3702' }, HEAD: { bold: 'b' } }),
  { virtual: true },
);
jest.mock('@lib/suivi-commande', () => ({ JAUNE_TEXTE: '#CA8A04' }), { virtual: true });

import { SuiviEtapes, etatDeLaBarre, etatsDesEtapes, motDeLEtape, type PhaseSuivi } from '../suivi-etapes';

describe('les étapes', () => {
  it('envoyée : la 1re en cours, les deux autres à venir, aucune barre remplie', () => {
    expect(etatsDesEtapes('received')).toEqual(['en_cours', 'a_venir', 'a_venir']);
    expect([etatDeLaBarre(0, 'received'), etatDeLaBarre(1, 'received')]).toEqual(['vide', 'vide']);
  });

  it('en préparation : reçu fait, flamme en cours, la barre verte avance vers la coche', () => {
    expect(etatsDesEtapes('preparing')).toEqual(['faite', 'en_cours', 'a_venir']);
    expect([etatDeLaBarre(0, 'preparing'), etatDeLaBarre(1, 'preparing')]).toEqual(['pleine', 'en_marche']);
  });

  it('prête : tout est rempli, la coche est l’étape en cours', () => {
    expect(etatsDesEtapes('ready')).toEqual(['faite', 'faite', 'en_cours']);
    expect([etatDeLaBarre(0, 'ready'), etatDeLaBarre(1, 'ready')]).toEqual(['pleine', 'pleine']);
  });

  it('le mot de chaque étape — plus jamais « Reçue »', () => {
    expect(motDeLEtape('received').texte).toBe('Envoyée');
    expect(motDeLEtape('preparing').texte).toBe('En préparation');
    expect(motDeLEtape('ready').texte).toBe('Prête !');
  });
});

describe('le rendu', () => {
  const rendre = async (phase: PhaseSuivi) => {
    let r!: TestRenderer.ReactTestRenderer;
    await act(async () => {
      r = TestRenderer.create(<SuiviEtapes phase={phase} />);
    });
    return r;
  };

  it.each<[PhaseSuivi, string]>([
    ['received', 'Envoyée'],
    ['preparing', 'En préparation'],
    ['ready', 'Prête !'],
  ])('%s : trois icônes (reçu, flamme, coche) et le mot « %s »', async (phase, mot) => {
    const r = await rendre(phase);
    const icones = r.root.findAllByType('Ionicons' as unknown as React.ElementType).map((i) => i.props.name);
    expect(icones).toEqual(['receipt', 'flame', 'checkmark']);
    const textes = r.root.findAllByType('Text' as unknown as React.ElementType);
    expect(textes.some((t) => t.props.children === mot)).toBe(true);
    await act(async () => r.unmount());
  });

  it('le fil est caché au lecteur d’écran (le ticket dit déjà l’état)', async () => {
    const r = await rendre('preparing');
    const caches = r.root.findAll((n) => n.props.accessibilityElementsHidden === true);
    expect(caches.length).toBeGreaterThan(0);
    await act(async () => r.unmount());
  });
});
