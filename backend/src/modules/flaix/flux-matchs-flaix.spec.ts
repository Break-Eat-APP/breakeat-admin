import { EventStatus } from '@prisma/client';
import {
  actionApercu,
  nomCourtDuLieu,
  cheminDuLien,
  deciderDisparus,
  deciderImport,
  ETIQUETTES_IDENTITE,
  lienAvecEtiquettes,
  lireFluxMatchs,
  type EvenementExistant,
  fermetureFlaix,
} from './flux-matchs-flaix';

/** Le flux lu, ou l'échec du test : pas d'assertion non nulle (lint). */
const lu = (reponse: unknown) => {
  const flux = lireFluxMatchs(reponse);
  if (!flux) throw new Error('flux illisible');
  return flux;
};

/** La réponse réelle du flux, lue le 24/11/2026 (lieu de test). */
const REPONSE = {
  version: 1,
  genereLe: '2026-11-24T17:13:33+01:00',
  fuseau: 'Europe/Paris',
  lieu: { id: 'guillaume-stadium', idInterne: 74, nom: 'Guillaume Stadium', ville: 'Lyon' },
  evenements: [
    {
      id: 'u2',
      idInterne: 108,
      nom: 'U2',
      type: 'concert',
      equipeDomicile: null,
      adversaire: null,
      artiste: 'U2',
      jour: '2026-11-25',
      debut: '2026-11-25T20:30:00+01:00',
      fin: '2026-11-25T23:00:00+01:00',
      finEstimee: false,
      statut: 'a_venir',
      affiche: {
        png: 'https://commande.flaix.bo.synertic.net/api/public/events/108/cover.png',
        svg: 'https://commande.flaix.bo.synertic.net/api/public/events/108/cover.svg',
        source: 'organisateur',
      },
      commande: {
        ouverte: false,
        ouvreLe: '2026-11-25T08:30:00+01:00',
        lien: 'https://commande.flaix.bo.synertic.net/o/u2',
        motif: null,
      },
      modifieLe: '2026-11-17T18:49:15+01:00',
    },
  ],
};

const MAINTENANT = new Date('2026-11-24T17:00:00+01:00');

function existant(p: Partial<EvenementExistant> = {}): EvenementExistant {
  return {
    id: 'ev-1',
    flaixEventId: null,
    name: 'U2',
    startAt: new Date('2026-11-25T20:30:00+01:00'),
    endAt: new Date('2026-11-25T23:00:00+01:00'),
    status: EventStatus.DRAFT,
    isPermanentContainer: false,
    flaixOrderUrl: null,
    opponentName: null,
    opponentLogoUrl: null,
    posterUrl: null,
    // Déjà alignée sur Flaix par défaut : chaque test ne bouge que ce qu'il vise.
    ordersOpenAt: new Date('2026-11-25T08:30:00+01:00'),
    flaixCommandeFermeeLe: null,
    ...p,
  };
}

describe('flux des matchs Flaix — lecture', () => {
  it('lit la réponse réelle', () => {
    const flux = lu(REPONSE);
    expect(flux.lieu).toBe('guillaume-stadium');
    expect(flux.evenements).toHaveLength(1);
    const e = flux.evenements[0];
    expect(e.cle).toBe('108');
    expect(e.nom).toBe('U2');
    expect(e.debut.toISOString()).toBe('2026-11-25T19:30:00.000Z');
    expect(e.fin.toISOString()).toBe('2026-11-25T22:00:00.000Z');
    expect(e.lien).toBe('https://commande.flaix.bo.synertic.net/o/u2');
    expect(e.affiche).toContain('/events/108/cover.png');
    expect(e.annule).toBe(false);
    expect(e.ouvreLe?.toISOString()).toBe('2026-11-25T07:30:00.000Z');
  });

  it('refuse une réponse sans liste', () => {
    expect(lireFluxMatchs({ lieu: {} })).toBeNull();
    expect(lireFluxMatchs(null)).toBeNull();
  });

  it('écarte un événement sans début, et un lien hors de Flaix', () => {
    const flux = lu({
      evenements: [
        { idInterne: 1, nom: 'Sans date' },
        { idInterne: 2, nom: 'Piège', debut: '2026-12-01T20:00:00+01:00', commande: { lien: 'https://pirate.fr/o/x' } },
      ],
    });
    expect(flux.evenements.map((e) => e.cle)).toEqual(['2']);
    expect(flux.evenements[0].lien).toBeNull();
    expect(flux.ecartes).toHaveLength(2);
  });

  it('donne 3 h à un événement sans fin', () => {
    const e = lu({ evenements: [{ idInterne: 3, nom: 'X', debut: '2026-12-01T20:00:00Z' }] }).evenements[0];
    expect(e.fin.toISOString()).toBe('2026-12-01T23:00:00.000Z');
  });

  it('reconnaît un statut annulé', () => {
    const e = lu({
      evenements: [{ idInterne: 4, nom: 'X', debut: '2026-12-01T20:00:00Z', statut: 'annule' }],
    }).evenements[0];
    expect(e.annule).toBe(true);
  });
});

describe('flux des matchs Flaix — liens', () => {
  it('complète un lien nu (topbar=0 et étiquettes), garde ce qui est déjà là (28/11/2026)', () => {
    expect(lienAvecEtiquettes('https://f.synertic.net/o/u2')).toBe(`https://f.synertic.net/o/u2?topbar=0&${ETIQUETTES_IDENTITE}`);
    const deja = 'https://f.synertic.net/o/u2?mail=[#mail]';
    expect(lienAvecEtiquettes(deja)).toBe(
      'https://f.synertic.net/o/u2?mail=[#mail]&topbar=0&firstname=[#firstname]&lastname=[#lastname]&phone=[#Votre portable]',
    );
  });

  it('compare les liens sans requête ni étiquettes', () => {
    expect(cheminDuLien('https://F.synertic.net/o/u2/?firstname=[#firstname]')).toBe('https://f.synertic.net/o/u2');
  });
});

describe('flux des matchs Flaix — décisions', () => {
  const flux = lu(REPONSE).evenements;

  it('crée un événement inconnu, avec lien étiqueté et affiche', () => {
    const [d] = deciderImport(flux, [], MAINTENANT);
    expect(d.type).toBe('creer');
    if (d.type !== 'creer') return;
    expect(d.data.flaixEventId).toBe('108');
    expect(d.data.flaixOrderUrl).toContain('mail=[#mail]');
    expect(d.data.posterUrl).toContain('cover.png');
    expect(d.data.ordersOpenAt?.toISOString()).toBe('2026-11-25T07:30:00.000Z');
  });

  it('suit l’heure d’ouverture de Flaix, y compris quand il la retire', () => {
    const base = { flaixEventId: '108', posterUrl: flux[0].affiche, flaixOrderUrl: flux[0].lien };
    const [d1] = deciderImport(flux, [existant({ ...base, ordersOpenAt: null })], MAINTENANT);
    expect(d1).toMatchObject({ type: 'modifier', data: { ordersOpenAt: flux[0].ouvreLe } });

    const sansHeure = lu({
      evenements: [{ ...REPONSE.evenements[0], commande: { ...REPONSE.evenements[0].commande, ouvreLe: null } }],
    }).evenements;
    const [d2] = deciderImport(sansHeure, [existant(base)], MAINTENANT);
    expect(d2).toMatchObject({ type: 'modifier', data: { ordersOpenAt: null } });
  });

  it('ne fait rien sur un événement déjà à jour (idempotent)', () => {
    const ev = existant({
      flaixEventId: '108',
      flaixOrderUrl: `https://commande.flaix.bo.synertic.net/o/u2?${ETIQUETTES_IDENTITE}`,
      posterUrl: flux[0].affiche,
    });
    expect(deciderImport(flux, [ev], MAINTENANT)).toEqual([{ type: 'ignorer', cle: '108', raison: 'à jour' }]);
  });

  it('suit un changement d’heure chez Flaix', () => {
    const ev = existant({ flaixEventId: '108', startAt: new Date('2026-11-25T19:00:00+01:00'), posterUrl: flux[0].affiche, flaixOrderUrl: flux[0].lien });
    const [d] = deciderImport(flux, [ev], MAINTENANT);
    expect(d).toMatchObject({ type: 'modifier', eventId: 'ev-1', data: { startAt: flux[0].debut } });
  });

  it('adopte un événement saisi à la main avec le même lien, et garde ses étiquettes', () => {
    const lienClub = 'https://commande.flaix.bo.synertic.net/o/u2?mail=[#mail]';
    const ev = existant({ startAt: new Date('2026-11-25T18:00:00+01:00'), flaixOrderUrl: lienClub, posterUrl: flux[0].affiche });
    const [d] = deciderImport(flux, [ev], MAINTENANT);
    expect(d.type).toBe('modifier');
    if (d.type !== 'modifier') return;
    expect(d.adopte).toBe(true);
    expect(d.data.flaixEventId).toBe('108');
    expect(d.data.flaixOrderUrl).toBeUndefined();
  });

  it('adopte par l’heure quand aucun lien ne correspond', () => {
    const ev = existant({ startAt: new Date('2026-11-25T21:00:00+01:00') });
    const [d] = deciderImport(flux, [ev], MAINTENANT);
    expect(d).toMatchObject({ type: 'modifier', adopte: true });
  });

  it('n’adopte pas quand deux événements sont possibles : il crée', () => {
    const a = existant({ id: 'a', startAt: new Date('2026-11-25T20:00:00+01:00') });
    const b = existant({ id: 'b', startAt: new Date('2026-11-25T21:00:00+01:00') });
    const [d] = deciderImport(flux, [a, b], MAINTENANT);
    expect(d.type).toBe('creer');
  });

  it('n’adopte ni un contenant permanent, ni un événement annulé', () => {
    const contenant = existant({ id: 'c', isPermanentContainer: true });
    const annule = existant({ id: 'x', status: EventStatus.CANCELLED });
    expect(deciderImport(flux, [contenant, annule], MAINTENANT)[0].type).toBe('creer');
  });

  it('annule chez nous un événement annulé chez Flaix', () => {
    const annule = lu({
      evenements: [{ ...REPONSE.evenements[0], statut: 'annule' }],
    }).evenements;
    const [d] = deciderImport(annule, [existant({ flaixEventId: '108' })], MAINTENANT);
    expect(d).toMatchObject({ type: 'modifier', data: { status: EventStatus.CANCELLED } });
  });

  it('ne crée ni un événement annulé, ni un événement passé', () => {
    const annule = lu({ evenements: [{ ...REPONSE.evenements[0], statut: 'annule' }] }).evenements;
    expect(deciderImport(annule, [], MAINTENANT)[0].type).toBe('ignorer');
    expect(deciderImport(flux, [], new Date('2026-12-01T00:00:00Z'))[0].type).toBe('ignorer');
  });

  it('ne touche plus un événement terminé chez nous', () => {
    const [d] = deciderImport(flux, [existant({ flaixEventId: '108', status: EventStatus.ENDED, name: 'Ancien' })], MAINTENANT);
    expect(d.type).toBe('ignorer');
  });

  it('garde l’adversaire du club quand Flaix n’en donne pas', () => {
    const ev = existant({ flaixEventId: '108', opponentName: 'Lens', posterUrl: flux[0].affiche, flaixOrderUrl: flux[0].lien });
    expect(deciderImport(flux, [ev], MAINTENANT)[0].type).toBe('ignorer');
  });
});

describe('flux des matchs Flaix — terminés dans Flaix (06/12/2026)', () => {
  // « PLK » au Dôme : commencé la veille, terminé dans Flaix, sorti du flux.
  const PENDANT = new Date('2026-11-25T21:30:00+01:00');
  const importe = (p: Partial<EvenementExistant> = {}) => existant({ flaixEventId: '108', ...p });

  it('ramène la fin à maintenant quand un événement commencé sort du flux', () => {
    expect(deciderDisparus([], [importe()], PENDANT)).toEqual([
      { type: 'modifier', cle: '108', eventId: 'ev-1', data: { endAt: PENDANT }, adopte: false },
    ]);
  });

  it('ne touche pas un événement toujours dans le flux', () => {
    expect(deciderDisparus(['108'], [importe()], PENDANT)).toEqual([]);
  });

  it('un événement mal rempli reste cité, avec tous ses identifiants (21/12/2026)', () => {
    const flux = lu({
      evenements: [
        { idInterne: 108, id: 'u2', nom: ' ', debut: '2026-11-25T20:30:00+01:00', fin: '2026-11-25T23:00:00+01:00' },
        { id: 'sans-debut', nom: 'Gap vs Rouen' },
        { nom: 'Sans identifiant' },
        null,
      ],
    });
    expect(flux.evenements).toEqual([]);
    expect(flux.malRemplis).toEqual([
      { cles: ['108', 'u2'], nom: null, fin: new Date('2026-11-25T23:00:00+01:00') },
      { cles: ['sans-debut'], nom: 'Gap vs Rouen', fin: null },
      { cles: [], nom: 'Sans identifiant', fin: null },
      { cles: [], nom: null, fin: null },
    ]);
  });

  it('ne touche pas un absent qui n’a pas commencé : annulé ou oublié, on ne sait pas', () => {
    expect(deciderDisparus([], [importe()], MAINTENANT)).toEqual([]);
  });

  it('ne touche ni un événement déjà fini, ni un terminé, un annulé, un saisi à la main ou un contenant', () => {
    const apres = new Date('2026-11-26T00:00:00+01:00');
    expect(deciderDisparus([], [importe()], apres)).toEqual([]);
    expect(
      deciderDisparus(
        [],
        [
          importe({ id: 'a', status: EventStatus.ENDED }),
          importe({ id: 'b', status: EventStatus.CANCELLED }),
          existant({ id: 'c', flaixEventId: null }),
          importe({ id: 'd', isPermanentContainer: true }),
        ],
        PENDANT,
      ),
    ).toEqual([]);
  });

  it('s’il revient dans le flux, la fin donnée par Flaix reprend', () => {
    const ferme = importe({ endAt: PENDANT, name: 'U2', posterUrl: flux0().affiche, flaixOrderUrl: flux0().lien });
    const [d] = deciderImport(lu(REPONSE).evenements, [ferme], PENDANT);
    expect(d).toMatchObject({ type: 'modifier', data: { endAt: new Date('2026-11-25T23:00:00+01:00') } });
  });

  function flux0() {
    return lu(REPONSE).evenements[0];
  }
});

describe('flux des matchs Flaix — heure de fin avancée dans Flaix (17/12/2026)', () => {
  // Le match devait finir à 23 h ; à 22 h 35, Flaix le finit à 22 h 30. Lu
  // avec `inclureTermines`, il reste dans le flux, statut « termine ».
  const A_22H35 = new Date('2026-11-25T22:35:00+01:00');
  const termine = () => {
    const brut = structuredClone(REPONSE);
    brut.evenements[0].fin = '2026-11-25T22:30:00+01:00';
    brut.evenements[0].statut = 'termine';
    return lu(brut).evenements;
  };

  it('reprend la nouvelle heure de fin, même déjà passée', () => {
    const f = termine()[0];
    const ev = existant({ flaixEventId: '108', posterUrl: f.affiche, flaixOrderUrl: f.lien });
    const [d] = deciderImport(termine(), [ev], A_22H35);
    expect(d).toMatchObject({ type: 'modifier', data: { endAt: new Date('2026-11-25T22:30:00+01:00') } });
  });

  it('un terminé inconnu n’est ni créé, ni adopté à la place d’un événement saisi à la main', () => {
    expect(deciderImport(termine(), [], A_22H35)).toEqual([{ type: 'ignorer', cle: '108', raison: 'déjà terminé' }]);
    expect(deciderImport(termine(), [existant()], A_22H35)).toEqual([
      { type: 'ignorer', cle: '108', raison: 'déjà terminé' },
    ]);
  });
});

describe('flux des matchs Flaix — le lien que le club colle (25/11/2026)', () => {
  it('reconnaît le nom court, la page événements et l’adresse du flux', () => {
    expect(nomCourtDuLieu('guillaume-stadium')).toBe('guillaume-stadium');
    expect(nomCourtDuLieu('https://commande.flaix.bo.synertic.net/l/guillaume-stadium')).toBe('guillaume-stadium');
    expect(nomCourtDuLieu(' https://flaix.bo.synertic.net/api/public/lieux/stade-velodrome/evenements ')).toBe(
      'stade-velodrome',
    );
  });

  it('refuse un lien hors de Flaix, en http, ou sans lieu', () => {
    expect(nomCourtDuLieu('https://pirate.fr/l/guillaume-stadium')).toBeNull();
    expect(nomCourtDuLieu('http://commande.flaix.bo.synertic.net/l/guillaume-stadium')).toBeNull();
    expect(nomCourtDuLieu('https://commande.flaix.bo.synertic.net/o/u2')).toBeNull();
    expect(nomCourtDuLieu('deux mots')).toBeNull();
    expect(nomCourtDuLieu('')).toBeNull();
  });

  it('traduit chaque décision pour l’écran d’aperçu', () => {
    const [creer] = deciderImport(lu(REPONSE).evenements, [], MAINTENANT);
    expect(actionApercu(creer)).toBe('creer');
    const [adopter] = deciderImport(lu(REPONSE).evenements, [existant({ startAt: new Date('2026-11-25T21:00:00+01:00') })], MAINTENANT);
    expect(actionApercu(adopter)).toBe('adopter');
  });
});


describe('la commande fermée dans Flaix (28/11/2026)', () => {
  const ouvreLe = new Date('2026-11-25T08:30:00+01:00');
  const avant = new Date('2026-11-25T07:00:00+01:00');
  const apres = new Date('2026-11-25T12:00:00+01:00');

  it('« ouverte: false » AVANT l’ouverture ne ferme rien (c’est l’attente normale)', () => {
    expect(fermetureFlaix({ ouverte: false, ouvreLe }, null, avant)).toBeNull();
  });

  it('« ouverte: false » APRÈS l’ouverture ferme, et garde la première date de fermeture', () => {
    expect(fermetureFlaix({ ouverte: false, ouvreLe }, null, apres)).toEqual(apres);
    const deja = new Date('2026-11-25T11:00:00+01:00');
    expect(fermetureFlaix({ ouverte: false, ouvreLe }, deja, apres)).toEqual(deja);
  });

  it('« ouverte: true » rouvre ; un champ absent ne touche à rien', () => {
    expect(fermetureFlaix({ ouverte: true, ouvreLe }, apres, apres)).toBeNull();
    expect(fermetureFlaix({ ouverte: null, ouvreLe }, apres, apres)).toBeUndefined();
  });

  it('l’import écrit la fermeture, puis la réouverture', () => {
    const f = { ...lu(REPONSE).evenements[0], ouverte: false };
    const ev = existant({ flaixEventId: f.cle, flaixOrderUrl: 'https://commande.flaix.bo.synertic.net/o/u2?topbar=0' });
    const [d] = deciderImport([f], [ev], apres);
    expect(d).toMatchObject({ type: 'modifier', data: { flaixCommandeFermeeLe: apres } });

    const ferme = existant({ ...ev, flaixCommandeFermeeLe: apres });
    const [r] = deciderImport([{ ...f, ouverte: true }], [ferme], apres);
    expect(r).toMatchObject({ type: 'modifier', data: { flaixCommandeFermeeLe: null } });

    // Déjà fermée : on ne réécrit pas la date de fermeture.
    const [stable] = deciderImport([f], [ferme], apres);
    expect(stable.type === 'modifier' ? stable.data : {}).not.toHaveProperty('flaixCommandeFermeeLe');
  });
});


describe('les blasons automatiques à l’import (29/11/2026)', () => {
  const maintenant = new Date('2026-11-24T17:00:00+01:00');
  const options = {
    domicile: ['Les Rapaces de Gap'],
    blasonDe: (a: string) => (a === 'Rouen' ? 'https://cdn.example.com/rouen.png' : null),
  };
  const match = () => ({ ...lu(REPONSE).evenements[0], nom: 'Gap vs Rouen', adversaire: null });

  it('un match neuf reçoit l’adversaire lu dans le nom et son blason', () => {
    const [d] = deciderImport([match()], [], maintenant, options);
    expect(d).toMatchObject({
      type: 'creer',
      data: { opponentName: 'Rouen', opponentLogoUrl: 'https://cdn.example.com/rouen.png' },
    });
  });

  it('un match existant sans blason est complété ; un blason posé à la main reste', () => {
    const f = match();
    const sans = existant({ flaixEventId: f.cle, name: 'Gap vs Rouen' });
    const [d] = deciderImport([f], [sans], maintenant, options);
    expect(d.type === 'modifier' ? d.data : {}).toMatchObject({
      opponentName: 'Rouen',
      opponentLogoUrl: 'https://cdn.example.com/rouen.png',
    });

    const main = existant({ flaixEventId: f.cle, name: 'Gap vs Rouen', opponentName: 'Rouen', opponentLogoUrl: 'https://club/le-sien.png' });
    const [r] = deciderImport([f], [main], maintenant, options);
    expect(r.type === 'modifier' ? r.data : {}).not.toHaveProperty('opponentLogoUrl');
  });

  // LA COMPÉTITION (30/11/2026) : lue dans le nom Flaix, complétée, jamais écrasée.
  it('« Gap vs Rouen - Coupe de France » : compétition, adversaire et blason, tous trois', () => {
    const f = { ...match(), nom: 'Gap vs Rouen - Coupe de France' };
    const [d] = deciderImport([f], [], maintenant, options);
    expect(d).toMatchObject({
      type: 'creer',
      data: { competition: 'Coupe de France', opponentName: 'Rouen', opponentLogoUrl: 'https://cdn.example.com/rouen.png' },
    });

    const sans = existant({ flaixEventId: f.cle, name: f.nom, opponentName: 'Rouen', opponentLogoUrl: 'https://x/r.png' });
    const [c] = deciderImport([f], [sans], maintenant, options);
    expect(c.type === 'modifier' ? c.data : {}).toMatchObject({ competition: 'Coupe de France' });

    const saisie = existant({ ...sans, competition: 'Coupe de France 8e de finale' });
    const [r] = deciderImport([f], [saisie], maintenant, options);
    expect(r.type === 'modifier' ? r.data : {}).not.toHaveProperty('competition');
  });
});
