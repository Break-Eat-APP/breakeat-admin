import {
  ONGLET_PAR_DEFAUT,
  commandesDeLOnglet,
  compteDeLOnglet,
  rangerLesCommandes,
} from '../onglets-commandes';

interface C {
  id: string;
  statut: 'en cours' | 'récupérée' | 'annulée';
  le: string;
}

const enCours = (c: C) => c.statut === 'en cours';
const date = (c: C) => c.le;

const commandes: C[] = [
  { id: 'recup-lundi', statut: 'récupérée', le: '2026-12-01T19:00:00+01:00' },
  { id: 'annulee-jeudi', statut: 'annulée', le: '2026-12-04T20:15:00+01:00' },
  { id: 'live-vendredi', statut: 'en cours', le: '2026-12-05T13:08:00+01:00' },
  { id: 'recup-jeudi', statut: 'récupérée', le: '2026-12-04T21:30:00+01:00' },
  { id: 'annulee-mardi', statut: 'annulée', le: '2026-12-02T18:00:00+01:00' },
];

describe('onglets de « Mes commandes » (30/11/2026)', () => {
  it('l’écran s’ouvre sur « En cours »', () => {
    expect(ONGLET_PAR_DEFAUT).toBe('encours');
  });

  it('« En cours » ne montre que les commandes en cours', () => {
    const r = rangerLesCommandes(commandes, enCours, date);
    expect(commandesDeLOnglet('encours', r).map((c) => c.id)).toEqual(['live-vendredi']);
  });

  it('« Récupérées » : un seul fil par date de commande, annulées comprises (Rémi, 05/12/2026)', () => {
    const r = rangerLesCommandes(commandes, enCours, date);
    expect(commandesDeLOnglet('recuperees', r).map((c) => c.id)).toEqual([
      'recup-jeudi',
      'annulee-jeudi',
      'annulee-mardi',
      'recup-lundi',
    ]);
  });

  it('une annulée plus récente passe devant les récupérées — elle n’est plus rangée en bas', () => {
    const r = rangerLesCommandes(
      [
        { id: 'recup', statut: 'récupérée', le: '2026-11-20T19:00:00+01:00' },
        { id: 'annulee', statut: 'annulée', le: '2026-12-05T11:26:00+01:00' },
      ] as C[],
      enCours,
      date,
    );
    expect(r.terminees.map((c) => c.id)).toEqual(['annulee', 'recup']);
  });

  it('une date illisible passe en dernier, sans casser le fil', () => {
    const r = rangerLesCommandes(
      [{ id: 'sans-date', statut: 'annulée', le: '' }, ...commandes] as C[],
      enCours,
      date,
    );
    expect(r.terminees.map((c) => c.id).at(-1)).toBe('sans-date');
  });

  it('le compte de chaque onglet est ce qu’on y trouve', () => {
    const r = rangerLesCommandes(commandes, enCours, date);
    expect(compteDeLOnglet('encours', r)).toBe(1);
    expect(compteDeLOnglet('recuperees', r)).toBe(4);
  });

  it('aucune commande ne disparaît : les deux onglets couvrent toute la liste', () => {
    const r = rangerLesCommandes(commandes, enCours, date);
    expect(r.enCours.length + r.terminees.length).toBe(commandes.length);
  });
});
