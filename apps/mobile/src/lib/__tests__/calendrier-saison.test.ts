/**
 * LA MISE EN FORME DU CALENDRIER — ce qui ne se voit qu'un jour précis.
 *
 * Trois pièges vivent ici, et aucun ne se remarque en relisant l'écran :
 *
 *  · L'ANNÉE QUI DISPARAÎT. Une saison de rugby court sur deux années
 *    civiles. « janvier » seul, posé après le « novembre » d'avant, laisse
 *    croire au janvier passé — et le bug n'apparaît qu'au Nouvel An ;
 *  · LE DÉCOMPTE QUI MENT. Un match demain à 14 h, consulté ce soir à 22 h,
 *    est à seize heures : compté en tranches de 24 h, il dirait
 *    « aujourd'hui » ;
 *  · LE VOCABULAIRE. Ce qui ouvre, c'est LA COMMANDE. l’heure d’ouverture est le
 *    seul endroit qui met l'heure du lieu en mots — si elle se trompe, toutes
 *    les phrases de l'écran se trompent avec elle.
 */
import {
  aPartirDuMoisCourant,
  delaiAvantEvenement,
  doitMontrerLaSuite,
  MOIS_PAR_PAGE,
  enRangees,
  heureDuJour,
  initialesAdversaire,
  libelleAttente,
  libelleDateLongue,
  libelleJour,
  parMois,
} from '../calendrier-saison';
import type { EvenementDeSaison } from '../api/mobile-api';

/** Un match, à une date LOCALE donnée (le ruban se lit dans le fuseau du téléphone). */
const match = (id: string, local: string, over: Partial<EvenementDeSaison> = {}): EvenementDeSaison => {
  const d = new Date(local);
  return {
    id,
    name: `Match ${id}`,
    startAt: d.toISOString(),
    endAt: new Date(d.getTime() + 7_200_000).toISOString(),
    opponentName: null,
    opponentLogoUrl: null,
    posterUrl: null,
    passe: false,
    ouvert: false,
    ...over,
  };
};

describe('les mois du ruban', () => {
  const OCTOBRE_2026 = new Date(2026, 9, 31, 12, 0);

  it('groupe les matchs par mois, dans l’ordre reçu', () => {
    const mois = parMois(
      [
        match('a', '2026-10-03T14:30'),
        match('b', '2026-10-31T14:30'),
        match('c', '2026-11-14T21:05'),
      ],
      OCTOBRE_2026,
    );

    expect(mois.map((m) => m.libelle)).toEqual(['Octobre', 'Novembre']);
    expect(mois[0].matchs.map((m) => m.id)).toEqual(['a', 'b']);
    expect(mois[1].matchs.map((m) => m.id)).toEqual(['c']);
  });

  /**
   * LE PIÈGE DU NOUVEL AN. Sans l'année, « janvier » placé après « décembre »
   * se lit comme le janvier déjà passé — et le supporter croit le match joué.
   */
  it('AJOUTE l’année quand la saison change d’année civile', () => {
    const mois = parMois(
      [match('a', '2026-12-20T18:00'), match('b', '2027-01-10T16:00')],
      OCTOBRE_2026,
    );
    expect(mois.map((m) => m.libelle)).toEqual(['Décembre', 'Janvier 2027']);
  });

  it('ne répète pas l’année de l’année en cours', () => {
    expect(parMois([match('a', '2026-10-03T14:30')], OCTOBRE_2026)[0].libelle).toBe('Octobre');
  });

  /**
   * Deux matchs d'octobre séparés par un de novembre ne doivent pas fusionner
   * en un seul groupe : le ruban afficherait novembre sous l'étiquette
   * d'octobre. Le serveur range déjà les matchs, mais le groupement ne doit
   * pas le supposer sans le dire.
   */
  it('ouvre un nouveau groupe à chaque changement de mois', () => {
    const mois = parMois(
      [
        match('a', '2026-10-03T14:30'),
        match('b', '2026-11-14T21:05'),
        match('c', '2026-10-31T14:30'),
      ],
      OCTOBRE_2026,
    );
    expect(mois.map((m) => m.cle)).toEqual(['2026-10', '2026-11', '2026-10']);
  });

  it('ignore une date illisible au lieu de casser l’écran', () => {
    const mois = parMois(
      [{ ...match('a', '2026-10-03T14:30'), startAt: 'pas-une-date' }],
      OCTOBRE_2026,
    );
    expect(mois).toEqual([]);
  });

  it('une saison vide ne rend aucun mois', () => {
    expect(parMois([], OCTOBRE_2026)).toEqual([]);
  });
});

describe('les dates écrites', () => {
  it('« sam 31 » sous le blason', () => {
    expect(libelleJour(new Date(2026, 9, 31, 14, 30).toISOString())).toBe('sam 31');
  });

  it('la ligne longue porte le jour, la date et l’heure', () => {
    expect(libelleDateLongue(new Date(2026, 10, 14, 21, 5).toISOString())).toBe(
      'samedi 14 novembre, 21 h 05',
    );
  });

  /** L'usage français : pas de « 21 h 00 » quand l'heure est pile. */
  it('l’heure pile s’écrit sans minutes', () => {
    expect(heureDuJour(new Date(2026, 9, 31, 21, 0))).toBe('21 h');
    expect(heureDuJour(new Date(2026, 9, 31, 14, 30))).toBe('14 h 30');
  });

  it('une date illisible rend une chaîne vide, pas « Invalid Date »', () => {
    expect(libelleJour('n’importe quoi')).toBe('');
    expect(libelleDateLongue('n’importe quoi')).toBe('');
  });
});

describe('le délai de l’en-tête (toujours en jours)', () => {
  const CE_SOIR = new Date(2026, 9, 30, 22, 0);

  it('« aujourd’hui », « demain », puis le nombre de jours', () => {
    expect(delaiAvantEvenement(new Date(2026, 9, 30, 14, 30).toISOString(), CE_SOIR)).toBe(
      "aujourd'hui",
    );
    expect(delaiAvantEvenement(new Date(2026, 9, 31, 14, 30).toISOString(), CE_SOIR)).toBe('demain');
    expect(delaiAvantEvenement(new Date(2026, 10, 5, 14, 30).toISOString(), CE_SOIR)).toBe(
      'dans 6 jours',
    );
  });

  it('compte aussi au-delà d’une semaine (contrairement aux tuiles)', () => {
    expect(delaiAvantEvenement(new Date(2026, 11, 20, 14, 30).toISOString(), CE_SOIR)).toBe(
      'dans 51 jours',
    );
  });

  it('se tait sur un événement passé ou une date illisible', () => {
    expect(delaiAvantEvenement(new Date(2026, 9, 3, 14, 30).toISOString(), CE_SOIR)).toBe('');
    expect(delaiAvantEvenement('pas-une-date', CE_SOIR)).toBe('');
  });
});

describe('le décompte', () => {
  const CE_SOIR = new Date(2026, 9, 30, 22, 0);

  /**
   * LE CAS QUI A MOTIVÉ LE CALCUL EN JOURS DE CALENDRIER : seize heures
   * d'écart, mais c'est bien « demain ».
   */
  it('un match demain matin, vu ce soir, est « demain »', () => {
    expect(libelleAttente(new Date(2026, 9, 31, 14, 30).toISOString(), CE_SOIR)).toBe('demain');
  });

  it('un match le jour même est « aujourd’hui », même passé de quelques heures', () => {
    expect(libelleAttente(new Date(2026, 9, 30, 14, 30).toISOString(), CE_SOIR)).toBe(
      "aujourd'hui",
    );
  });

  it('compte les jours en dessous d’une semaine', () => {
    expect(libelleAttente(new Date(2026, 10, 4, 14, 30).toISOString(), CE_SOIR)).toBe(
      'dans 5 jours',
    );
  });

  /**
   * « dans 87 jours » n'est pas une information, c'est du bruit. À cette
   * distance, la date écrite en clair sert mieux — donc rien à afficher.
   */
  it('se TAIT au-delà d’une semaine', () => {
    expect(libelleAttente(new Date(2026, 11, 20, 14, 30).toISOString(), CE_SOIR)).toBe('');
  });

  it('se tait sur un match passé', () => {
    expect(libelleAttente(new Date(2026, 9, 3, 14, 30).toISOString(), CE_SOIR)).toBe('');
  });

  it('se tait sur une date illisible', () => {
    expect(libelleAttente('pas-une-date', CE_SOIR)).toBe('');
  });
});

describe('les initiales du blason absent', () => {
  it('prend l’initiale de chaque mot, trois au plus', () => {
    expect(initialesAdversaire('Union Bordeaux Bègles', 'x')).toBe('UBB');
    expect(initialesAdversaire('Racing 92', 'x')).toBe('R9');
  });

  /** Sans adversaire saisi, le nom de l'événement prend le relais. */
  it('retombe sur le nom de l’événement', () => {
    expect(initialesAdversaire(null, 'ASM - Racing')).toBe('AR');
    expect(initialesAdversaire('   ', 'Stade Rochelais')).toBe('SR');
  });

  it('rend « ? » plutôt que rien quand il n’y a aucun nom', () => {
    expect(initialesAdversaire(null, '')).toBe('?');
  });
});

describe('les matchs d’un mois en rangées (01/12/2026)', () => {
  it('par deux, la dernière rangée pouvant être seule', () => {
    expect(enRangees(['Lyon', 'Angers', 'Nice'], 2)).toEqual([['Lyon', 'Angers'], ['Nice']]);
    expect(enRangees(['Lyon', 'Angers'], 2)).toEqual([['Lyon', 'Angers']]);
  });

  it('un mois vide n’a pas de rangée ; un pas absurde vaut 1', () => {
    expect(enRangees([], 2)).toEqual([]);
    expect(enRangees(['A', 'B'], 0)).toEqual([['A'], ['B']]);
  });
});

describe('le mois en cours et ce qui arrive (Rémi, 04/12/2026)', () => {
  const LE_4_DECEMBRE = new Date('2026-12-04T11:00');
  const ids = (l: EvenementDeSaison[]) => l.map((m) => m.id);

  it('les mois passés disparaissent, le mois en cours reste entier', () => {
    const saison = [
      match('disney', '2026-11-27T20:00', { passe: true }),
      match('orelsan-2', '2026-12-02T19:30', { passe: true }),
      match('orelsan-3', '2026-12-03T19:30', { passe: true }),
      match('suivant', '2026-12-06T20:00'),
      match('janvier', '2027-01-10T20:00'),
    ];
    expect(ids(aPartirDuMoisCourant(saison, LE_4_DECEMBRE))).toEqual(['orelsan-2', 'orelsan-3', 'suivant', 'janvier']);
  });

  it('un événement d’un mois passé encore ouvert à la commande reste', () => {
    const saison = [match('ouvert', '2026-11-30T20:00', { passe: true, ouvert: true })];
    expect(ids(aPartirDuMoisCourant(saison, LE_4_DECEMBRE))).toEqual(['ouvert']);
  });

  it('le 1er du mois à minuit compte dans le mois', () => {
    const saison = [match('minuit', '2026-12-01T00:00'), match('veille', '2026-11-30T23:59')];
    expect(ids(aPartirDuMoisCourant(saison, LE_4_DECEMBRE))).toEqual(['minuit']);
  });
});

/** Deux mois à l'ouverture, la suite au défilement (Rémi, 04/12/2026). */
describe('doitMontrerLaSuite', () => {
  it('deux mois par page', () => {
    expect(MOIS_PAR_PAGE).toBe(2);
  });

  it('près du bas : oui ; loin du bas : non', () => {
    expect(doitMontrerLaSuite({ hauteurVue: 800, decalage: 1300, hauteurContenu: 2400 })).toBe(true);
    expect(doitMontrerLaSuite({ hauteurVue: 800, decalage: 0, hauteurContenu: 2400 })).toBe(false);
  });

  it('écran pas rempli (pas de défilement possible) : oui', () => {
    expect(doitMontrerLaSuite({ hauteurVue: 800, decalage: 0, hauteurContenu: 600 })).toBe(true);
  });

  it('vue pas encore mesurée : non (pas de cascade au premier rendu)', () => {
    expect(doitMontrerLaSuite({ hauteurVue: 0, decalage: 0, hauteurContenu: 600 })).toBe(false);
  });
});
