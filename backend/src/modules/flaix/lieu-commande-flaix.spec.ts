/**
 * LE NOM DE NOTRE LIEU POUR UNE COMMANDE FLAIX (Rémi, 04/12/2026) :
 * « chez Le Dôme de Marseille » plutôt que « chez Buvette J ».
 */
import { construireNomsDesLieux, texteRelanceNote } from './lieu-commande-flaix';

describe('texteRelanceNote', () => {
  it('le lieu, pas la buvette', () => {
    expect(texteRelanceNote('1010', 'Le Dôme de Marseille', 'Buvette J')).toBe(
      'Commande n° 1010 chez Le Dôme de Marseille : dis-nous comment ça s’est passé.',
    );
  });
  it('lieu inconnu : la buvette, comme avant', () => {
    expect(texteRelanceNote('1010', null, 'Buvette J')).toBe(
      'Commande n° 1010 chez Buvette J : dis-nous comment ça s’est passé.',
    );
  });
  it('rien de connu : le numéro seul', () => {
    expect(texteRelanceNote('1010', null, null)).toBe('Commande n° 1010 : dis-nous comment ça s’est passé.');
  });
});

const match = (flaixEventId: string, nom: string) => ({ flaixEventId, venue: { name: nom } });
const lieu = (flaixVenueId: string, name: string) => ({ flaixVenueId, name });

describe('construireNomsDesLieux', () => {
  it('par le match importé', () => {
    const nom = construireNomsDesLieux([match('m-1', 'Le Dôme de Marseille')], []);
    expect(nom({ evenementFlaix: 'm-1', lieuFlaix: null })).toBe('Le Dôme de Marseille');
  });

  it('match inconnu : par le lieu Flaix', () => {
    const nom = construireNomsDesLieux([], [lieu('le-mans', 'Le Mans FC')]);
    expect(nom({ evenementFlaix: 'm-9', lieuFlaix: 'le-mans' })).toBe('Le Mans FC');
  });

  it('le match l’emporte sur le lieu', () => {
    const nom = construireNomsDesLieux([match('m-1', 'Le Dôme de Marseille')], [lieu('marseille', 'Les Spartiates de Marseille')]);
    expect(nom({ evenementFlaix: 'm-1', lieuFlaix: 'marseille' })).toBe('Le Dôme de Marseille');
  });

  it('deux noms pour un même repère : aucun (on ne choisit pas au hasard)', () => {
    const parLieu = construireNomsDesLieux([], [lieu('x', 'Lieu A'), lieu('x', 'Lieu B')]);
    expect(parLieu({ evenementFlaix: null, lieuFlaix: 'x' })).toBeNull();
    const parMatch = construireNomsDesLieux([match('m-1', 'Lieu A'), match('m-1', 'Lieu B')], [lieu('x', 'Lieu A')]);
    expect(parMatch({ evenementFlaix: 'm-1', lieuFlaix: 'x' })).toBeNull();
  });

  it('rien de connu : null', () => {
    const nom = construireNomsDesLieux([], []);
    expect(nom({ evenementFlaix: null, lieuFlaix: null })).toBeNull();
    expect(nom({ evenementFlaix: 'm-1', lieuFlaix: 'y' })).toBeNull();
  });
});
