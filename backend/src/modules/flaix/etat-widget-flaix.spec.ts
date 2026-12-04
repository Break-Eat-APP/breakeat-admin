/**
 * LES MOTS DE LA LIVE ACTIVITY D'UNE COMMANDE FLAIX.
 *
 * « Commande envoyée » (04/12/2026) : « Commande reçue » se lisait « j'ai
 * reçu ma commande » (Rémi). Même mot que le ticket de l'app (« Envoyée »).
 */
import { libelleWidget, statutWidget, type StatutWidget } from './etat-widget-flaix';

describe('les mots de la Live Activity Flaix', () => {
  it('une commande en file chez Flaix : « Commande envoyée »', () => {
    expect(statutWidget('queued')).toBe('CREATED');
    expect(libelleWidget('CREATED')).toBe('Commande envoyée');
  });

  it('un état inconnu reste « Commande envoyée » (contrat Flaix, § 6)', () => {
    expect(libelleWidget(statutWidget('etat_jamais_vu'))).toBe('Commande envoyée');
  });

  it('aucun mot ne dit plus « reçue »', () => {
    const tous: StatutWidget[] = ['CREATED', 'PREPARING', 'READY', 'COLLECTED', 'CANCELLED'];
    for (const s of tous) expect(libelleWidget(s).toLowerCase()).not.toContain('reçue');
  });
});
