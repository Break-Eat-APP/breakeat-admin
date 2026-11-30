import {
  ONGLET_PAR_DEFAUT,
  compteDeLOnglet,
  sectionsDeLOnglet,
  titreDesAutres,
} from '../onglets-commandes';

const r = { enCours: ['a', 'b'], recuperees: ['c'], autres: ['d'] };

describe('onglets de « Mes commandes » (30/11/2026)', () => {
  it('l’écran s’ouvre sur « En cours »', () => {
    expect(ONGLET_PAR_DEFAUT).toBe('encours');
  });

  it('« En cours » ne montre que les commandes en cours, sans titre', () => {
    expect(sectionsDeLOnglet('encours', r, 'Annulées')).toEqual([{ titre: null, data: ['a', 'b'] }]);
    expect(sectionsDeLOnglet('encours', { ...r, enCours: [] }, 'Annulées')).toEqual([]);
  });

  it('« Récupérées » : les récupérées, puis les annulées sous leur titre — rien ne disparaît', () => {
    expect(sectionsDeLOnglet('recuperees', r, 'Annulées')).toEqual([
      { titre: null, data: ['c'] },
      { titre: 'Annulées', data: ['d'] },
    ]);
    expect(sectionsDeLOnglet('recuperees', { ...r, recuperees: [] }, 'Annulées')).toEqual([
      { titre: 'Annulées', data: ['d'] },
    ]);
  });

  it('le compte de chaque onglet est ce qu’on y trouve', () => {
    expect(compteDeLOnglet('encours', r)).toBe(2);
    expect(compteDeLOnglet('recuperees', r)).toBe(2);
  });

  it('le titre dit exactement ce que sont les commandes non remises', () => {
    expect(titreDesAutres(['CANCELLED', 'cancelled'])).toBe('Annulées');
    expect(titreDesAutres(['CANCELLED', 'RECOVERED'])).toBe('Annulées ou restituées');
  });
});
