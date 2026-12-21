/**
 * L'IMPORT DU FLUX DES MATCHS FLAIX, sur une VRAIE base (24/11/2026).
 *
 * À prouver : un match du flux crée un événement avec ses points de retrait ;
 * un deuxième passage ne double rien ; un événement saisi à la main est adopté ;
 * une annulation chez Flaix annule chez nous ; le mode « journal » n'écrit rien.
 */
import { EventStatus } from '@prisma/client';
import { ImportMatchsFlaixService } from '../../src/modules/flaix/import-matchs-flaix.service';
import { EventsService } from '../../src/modules/events/events.service';
import { monterServices, unique, creerOrganisationComplete } from './banc';

const url = process.env.DATABASE_URL_TEST;
const decrire = url ? describe : describe.skip;

const MAINTENANT = new Date('2026-11-24T17:00:00+01:00');

function flux(statut = 'a_venir', debut = '2026-11-25T20:30:00+01:00') {
  return {
    lieu: { id: 'stade-test' },
    evenements: [
      {
        id: 'u2',
        idInterne: 108,
        nom: 'U2',
        debut,
        fin: '2026-11-25T23:00:00+01:00',
        statut,
        affiche: { png: 'https://commande.flaix.bo.synertic.net/api/public/events/108/cover.png' },
        commande: { lien: 'https://commande.flaix.bo.synertic.net/o/u2' },
      },
    ],
  };
}

decrire('import du flux des matchs Flaix (base réelle)', () => {
  const s = url ? monterServices(url) : (null as never);
  const service = (mode: string) =>
    new ImportMatchsFlaixService(s.prisma, { get: (k: string) => (k === 'app.flaix.fluxImport' ? mode : undefined) } as never);

  let sa: string;
  beforeAll(async () => {
    sa = (
      await s.prisma.user.create({
        data: { email: `${unique('sa')}@test.fr`, passwordHash: 'x', displayName: 'SA', globalRole: 'SUPER_ADMIN' },
      })
    ).id;
  });
  afterAll(async () => {
    await s.prisma.$disconnect();
  });

  async function lieuFlaix() {
    const o = await creerOrganisationComplete(s.prisma, unique('club'), sa);
    await s.prisma.venue.update({ where: { id: o.venue.id }, data: { flaixEnabled: true, flaixVenueId: 'stade-test' } });
    return o;
  }

  const importes = (venueId: string) =>
    s.prisma.event.findMany({ where: { venueId, isPermanentContainer: false }, include: { eventSuppliers: true } });

  it('crée l’événement avec ses points de retrait, puis ne double rien', async () => {
    const o = await lieuFlaix();
    const imp = service('actif');

    const b1 = await imp.importerLieu(o.venue.id, o.org.id, 'stade-test', flux(), MAINTENANT);
    expect(b1).toMatchObject({ crees: 1, modifies: 0 });
    const [ev] = await importes(o.venue.id);
    expect(ev).toMatchObject({ name: 'U2', flaixEventId: '108', status: EventStatus.DRAFT });
    // Complété (28/11/2026) : topbar=0 puis les étiquettes d'identité.
    expect(ev.flaixOrderUrl).toContain('/o/u2?topbar=0&firstname=[#firstname]');
    expect(ev.posterUrl).toContain('cover.png');
    expect(ev.eventSuppliers).toHaveLength(1);

    const b2 = await imp.importerLieu(o.venue.id, o.org.id, 'stade-test', flux(), MAINTENANT);
    expect(b2).toMatchObject({ crees: 0, modifies: 0 });
    expect(await importes(o.venue.id)).toHaveLength(1);
  });

  it('adopte un événement saisi à la main au lieu de le doubler', async () => {
    const o = await lieuFlaix();
    const lienClub = 'https://commande.flaix.bo.synertic.net/o/u2?mail=[#mail]';
    const main = await s.prisma.event.create({
      data: {
        organizationId: o.org.id,
        venueId: o.venue.id,
        name: 'Concert U2',
        startAt: new Date('2026-11-25T19:30:00Z'),
        endAt: new Date('2026-11-25T22:00:00Z'),
        flaixOrderUrl: lienClub,
      },
    });

    const b = await service('actif').importerLieu(o.venue.id, o.org.id, 'stade-test', flux(), MAINTENANT);
    expect(b).toMatchObject({ crees: 0, modifies: 1 });
    const tous = await importes(o.venue.id);
    expect(tous).toHaveLength(1);
    expect(tous[0]).toMatchObject({ id: main.id, flaixEventId: '108', name: 'U2', flaixOrderUrl: lienClub });
  });

  it('suit un changement d’heure, puis une annulation', async () => {
    const o = await lieuFlaix();
    const imp = service('actif');
    await imp.importerLieu(o.venue.id, o.org.id, 'stade-test', flux(), MAINTENANT);

    await imp.importerLieu(o.venue.id, o.org.id, 'stade-test', flux('a_venir', '2026-11-25T21:00:00+01:00'), MAINTENANT);
    let [ev] = await importes(o.venue.id);
    expect(ev.startAt.toISOString()).toBe('2026-11-25T20:00:00.000Z');

    await imp.importerLieu(o.venue.id, o.org.id, 'stade-test', flux('annule'), MAINTENANT);
    [ev] = await importes(o.venue.id);
    expect(ev.status).toBe(EventStatus.CANCELLED);
  });

  describe('le calendrier Flaix réglé par le club (25/11/2026)', () => {
    let lecture: jest.SpyInstance;
    beforeEach(() => {
      lecture = jest.spyOn(global, 'fetch').mockImplementation(async () =>
        new Response(JSON.stringify(flux()), { status: 200, headers: { 'Content-Type': 'application/json' } }),
      );
    });
    afterEach(() => lecture.mockRestore());

    const LIEN = 'https://commande.flaix.bo.synertic.net/l/stade-test';

    it('l’aperçu montre ce qui serait créé, sans rien écrire', async () => {
      const o = await lieuFlaix();
      const a = await service('').apercu(sa, o.org.id, o.venue.id, LIEN, MAINTENANT);
      expect(a.lieu).toBe('stade-test');
      expect(a.evenements).toEqual([expect.objectContaining({ cle: '108', nom: 'U2', action: 'creer' })]);
      expect(await importes(o.venue.id)).toHaveLength(0);
    });

    it('l’activation garde le nom court et synchronise tout de suite', async () => {
      const o = await lieuFlaix();
      const r = await service('').regler(sa, o.org.id, o.venue.id, { lien: LIEN, actif: true }, MAINTENANT);
      expect(r).toMatchObject({ lieu: 'stade-test', actif: true, bilan: { crees: 1 } });
      const v = await s.prisma.venue.findUniqueOrThrow({ where: { id: o.venue.id } });
      expect(v).toMatchObject({ flaixVenueId: 'stade-test', flaixFluxActif: true });
      expect(await importes(o.venue.id)).toHaveLength(1);
    });

    it('refuse d’activer un lieu qui ne passe pas par Flaix, et un lien qui n’est pas Flaix', async () => {
      const o = await creerOrganisationComplete(s.prisma, unique('club'), sa);
      await expect(service('').regler(sa, o.org.id, o.venue.id, { lien: LIEN, actif: true })).rejects.toThrow(
        /ne passe pas par Flaix/,
      );
      await expect(service('').apercu(sa, o.org.id, o.venue.id, 'https://pirate.fr/l/x')).rejects.toThrow(
        /non reconnu/,
      );
    });

    it('le lieu d’un autre club est introuvable', async () => {
      const o = await lieuFlaix();
      const autreAdmin = (
        await s.prisma.user.create({
          data: { email: `${unique('admin')}@test.fr`, passwordHash: 'x', displayName: 'Autre club' },
        })
      ).id;
      const autre = await creerOrganisationComplete(s.prisma, unique('club'), autreAdmin);
      await expect(service('').reglage(autreAdmin, autre.org.id, o.venue.id)).rejects.toThrow(/introuvable/);
    });
  });

  it('verrouille le nom, les horaires et le lien d’un événement importé, pas sa visibilité', async () => {
    const o = await lieuFlaix();
    await service('actif').importerLieu(o.venue.id, o.org.id, 'stade-test', flux(), MAINTENANT);
    const [ev] = await importes(o.venue.id);
    const evenements = new EventsService(s.prisma);

    await expect(evenements.update(o.org.id, ev.id, sa, { name: 'Autre' })).rejects.toThrow(/calendrier Flaix/);
    await expect(
      evenements.definirLiensCommandeFlaix(o.org.id, sa, [{ eventId: ev.id, url: 'https://commande.flaix.bo.synertic.net/o/x' }]),
    ).rejects.toThrow(/calendrier Flaix/);
    await expect(evenements.update(o.org.id, ev.id, sa, { visibility: 'PRIVATE' as never })).resolves.toMatchObject({
      visibility: 'PRIVATE',
    });
  });

  it('ferme un événement commencé que Flaix a terminé (sorti du flux), même sur un 304 (06/12/2026)', async () => {
    const o = await lieuFlaix();
    await s.prisma.venue.update({ where: { id: o.venue.id }, data: { flaixFluxActif: true } });
    const imp = service('actif');
    await imp.importerLieu(o.venue.id, o.org.id, 'stade-test', flux(), MAINTENANT);
    const vide = { lieu: { id: 'stade-test' }, evenements: [] };

    // Sorti du flux AVANT son début : on n'y touche pas (annulé ou oublié ?).
    await imp.importerLieu(o.venue.id, o.org.id, 'stade-test', vide, MAINTENANT);
    let [ev] = await importes(o.venue.id);
    expect(ev.endAt.toISOString()).toBe('2026-11-25T22:00:00.000Z');

    // Puis il commence, et Flaix répond « inchangé » (304) : fermé quand même.
    const pendant = new Date('2026-11-25T21:30:00+01:00');
    const lecture = jest.spyOn(global, 'fetch').mockImplementation(async () => new Response(null, { status: 304 }));
    try {
      const bilans = await imp.importerTout(pendant);
      expect(bilans.find((b) => b.venueId === o.venue.id)).toMatchObject({ modifies: 1 });
    } finally {
      lecture.mockRestore();
    }
    [ev] = await importes(o.venue.id);
    expect(ev.endAt.getTime()).toBe(pendant.getTime());
    expect(ev.status).toBe(EventStatus.DRAFT);

    // Remis dans le flux par Flaix : la fin de Flaix reprend.
    await imp.importerLieu(o.venue.id, o.org.id, 'stade-test', flux(), pendant);
    [ev] = await importes(o.venue.id);
    expect(ev.endAt.toISOString()).toBe('2026-11-25T22:00:00.000Z');
  });

  it('reprend une heure de fin avancée dans Flaix à une heure déjà passée, et relit chaque minute le jour du match (17/12/2026)', async () => {
    const o = await lieuFlaix();
    await s.prisma.venue.update({ where: { id: o.venue.id }, data: { flaixFluxActif: true } });
    const imp = service('actif');
    await imp.importerLieu(o.venue.id, o.org.id, 'stade-test', flux(), MAINTENANT);

    // 22 h 35 : la fin était 23 h, Flaix l'a avancée à 22 h 30. Le flux lu avec
    // `inclureTermines` le garde, statut « termine ».
    const a22h35 = new Date('2026-11-25T22:35:00+01:00');
    const termine = flux('termine');
    termine.evenements[0].fin = '2026-11-25T22:30:00+01:00';
    const adresses: string[] = [];
    const lecture = jest.spyOn(global, 'fetch').mockImplementation(async (adresse) => {
      adresses.push(String(adresse));
      return new Response(JSON.stringify(termine), { status: 200, headers: { 'Content-Type': 'application/json' } });
    });
    try {
      await imp.importerTout(a22h35, (id) => id === o.venue.id);
    } finally {
      lecture.mockRestore();
    }
    expect(adresses).toEqual([expect.stringMatching(/\/stade-test\/evenements\?inclureTermines=1$/)]);
    const [ev] = await importes(o.venue.id);
    expect(ev.endAt.toISOString()).toBe('2026-11-25T21:30:00.000Z');

    // Le jour du match, le lieu est relu à chaque passage ; la veille au matin,
    // pas avant cinq minutes.
    const lireLeJourJ = await imp.lieuxALire(new Date('2026-11-25T21:00:00+01:00'));
    expect(lireLeJourJ(o.venue.id)).toBe(true);
    const calme = new Date('2026-11-20T10:00:00+01:00');
    const vide = jest.spyOn(global, 'fetch').mockImplementation(async () => new Response(null, { status: 304 }));
    try {
      await imp.importerTout(calme, (id) => id === o.venue.id);
    } finally {
      vide.mockRestore();
    }
    expect((await imp.lieuxALire(new Date(calme.getTime() + 60_000)))(o.venue.id)).toBe(false);
    expect((await imp.lieuxALire(new Date(calme.getTime() + 5 * 60_000)))(o.venue.id)).toBe(true);
  });

  it('note la dernière lecture réussie et la dernière erreur, montrées au club (18/12/2026)', async () => {
    const o = await lieuFlaix();
    await s.prisma.venue.update({ where: { id: o.venue.id }, data: { flaixFluxActif: true } });
    const imp = service('actif');
    const seul = (id: string) => id === o.venue.id;
    const lu = new Date('2026-11-24T17:00:00+01:00');
    const enPanne = new Date('2026-11-24T17:01:00+01:00');

    let lecture = jest.spyOn(global, 'fetch').mockImplementation(async () =>
      new Response(JSON.stringify(flux()), { status: 200, headers: { 'Content-Type': 'application/json' } }),
    );
    try {
      await imp.importerTout(lu, seul);
    } finally {
      lecture.mockRestore();
    }
    lecture = jest.spyOn(global, 'fetch').mockImplementation(async () => {
      throw new TypeError('fetch failed');
    });
    try {
      const [b] = await imp.importerTout(enPanne, seul);
      expect(b.erreur).toBe('Flaix est injoignable.');
    } finally {
      lecture.mockRestore();
    }

    const r = await imp.reglage(sa, o.org.id, o.venue.id);
    expect(r).toMatchObject({
      actif: true,
      luLe: lu.toISOString(),
      erreur: 'Flaix est injoignable.',
      erreurLe: enPanne.toISOString(),
    });
  });

  it('un événement non enregistré n’est pas dit « lu », et se rattrape au passage suivant (21/12/2026)', async () => {
    const o = await lieuFlaix();
    await s.prisma.venue.update({ where: { id: o.venue.id }, data: { flaixFluxActif: true } });
    const imp = service('actif');
    const seul = (id: string) => id === o.venue.id;
    const rate = new Date('2026-11-24T17:00:00+01:00');
    const repris = new Date('2026-11-24T17:01:00+01:00');
    // Comme Flaix : « inchangé » (304) si on lui présente l'ETag déjà donné.
    const lecture = jest.spyOn(global, 'fetch').mockImplementation(async (_u, init) =>
      (init?.headers as Record<string, string>)['If-None-Match'] === '"v1"'
        ? new Response(null, { status: 304 })
        : new Response(JSON.stringify(flux()), {
            status: 200,
            headers: { 'Content-Type': 'application/json', ETag: '"v1"' },
          }),
    );
    const ecriture = jest.spyOn(s.prisma, '$transaction').mockRejectedValueOnce(new Error('base occupée'));
    try {
      const [b1] = await imp.importerTout(rate, seul);
      expect(b1).toMatchObject({ crees: 0, erreur: '1 événement n’a pas pu être enregistré.' });
      expect(await imp.reglage(sa, o.org.id, o.venue.id)).toMatchObject({
        luLe: null,
        erreur: '1 événement n’a pas pu être enregistré.',
        erreurLe: rate.toISOString(),
      });

      const [b2] = await imp.importerTout(repris, seul);
      expect(b2).toMatchObject({ crees: 1 });
      expect(b2.erreur).toBeUndefined();
      expect((await imp.reglage(sa, o.org.id, o.venue.id)).luLe).toBe(repris.toISOString());
    } finally {
      ecriture.mockRestore();
      lecture.mockRestore();
    }
  });

  it('une réponse illisible n’est pas prise pour « inchangé » au passage suivant (21/12/2026)', async () => {
    const o = await lieuFlaix();
    await s.prisma.venue.update({ where: { id: o.venue.id }, data: { flaixFluxActif: true } });
    const imp = service('actif');
    const seul = (id: string) => id === o.venue.id;
    const lecture = jest.spyOn(global, 'fetch').mockImplementation(async (_u, init) =>
      (init?.headers as Record<string, string>)['If-None-Match']
        ? new Response(null, { status: 304 })
        : new Response('{}', { status: 200, headers: { 'Content-Type': 'application/json', ETag: '"v1"' } }),
    );
    try {
      for (const t of ['2026-11-24T17:00:00+01:00', '2026-11-24T17:01:00+01:00']) {
        const [b] = await imp.importerTout(new Date(t), seul);
        expect(b.erreur).toContain('illisible');
      }
      expect((await imp.reglage(sa, o.org.id, o.venue.id)).luLe).toBeNull();
    } finally {
      lecture.mockRestore();
    }
  });

  it('un match en cours mal rempli dans Flaix reste ouvert, et la console le dit jusqu’à correction (21/12/2026)', async () => {
    const o = await lieuFlaix();
    await s.prisma.venue.update({ where: { id: o.venue.id }, data: { flaixFluxActif: true } });
    const imp = service('actif');
    const seul = (id: string) => id === o.venue.id;
    await imp.importerLieu(o.venue.id, o.org.id, 'stade-test', flux(), MAINTENANT);

    const [match] = flux().evenements;
    const FIN = '2026-11-25T22:00:00.000Z';
    let recu: { evenements: unknown[] } = { evenements: [{ ...match, nom: '' }] };
    // Comme Flaix : « inchangé » (304) si on lui présente l'ETag déjà donné.
    const lecture = jest.spyOn(global, 'fetch').mockImplementation(async (_u, init) =>
      (init?.headers as Record<string, string>)['If-None-Match']
        ? new Response(null, { status: 304 })
        : new Response(JSON.stringify(recu), {
            status: 200,
            headers: { 'Content-Type': 'application/json', ETag: '"v1"' },
          }),
    );
    try {
      // Sans nom, sans début, puis sans aucun identifiant : jamais fermé.
      const cas = [{ ...match, nom: '' }, { ...match, debut: null }, { ...match, id: null, idInterne: null }];
      for (const [i, evenement] of cas.entries()) {
        recu = { evenements: [evenement] };
        const [b] = await imp.importerTout(new Date(`2026-11-25T21:3${i}:00+01:00`), seul);
        expect(b.erreur).toContain('1 événement est mal rempli dans Flaix');
        const [ev] = await importes(o.venue.id);
        expect(ev.endAt.toISOString()).toBe(FIN);
      }
      expect((await imp.reglage(sa, o.org.id, o.venue.id)).luLe).toBeNull();

      // Corrigé dans Flaix : tout redevient normal.
      recu = flux();
      const corrige = new Date('2026-11-25T21:35:00+01:00');
      const [b] = await imp.importerTout(corrige, seul);
      expect(b.erreur).toBeUndefined();
      expect((await imp.reglage(sa, o.org.id, o.venue.id)).luLe).toBe(corrige.toISOString());
    } finally {
      lecture.mockRestore();
    }

    // Vraiment sorti du flux : fermé, comme avant.
    const sorti = new Date('2026-11-25T21:40:00+01:00');
    await imp.importerLieu(o.venue.id, o.org.id, 'stade-test', { evenements: [] }, sorti);
    expect((await importes(o.venue.id))[0].endAt.getTime()).toBe(sorti.getTime());
  });

  it('un événement mal rempli mais déjà fini ne met pas la console au rouge (21/12/2026)', async () => {
    const o = await lieuFlaix();
    const [match] = flux().evenements;
    const apres = new Date('2026-11-26T10:00:00+01:00');
    const b = await service('actif').importerLieu(
      o.venue.id, o.org.id, 'stade-test', { evenements: [{ ...match, nom: '' }] }, apres,
    );
    expect(b.erreur).toBeUndefined();
  });

  it('en mode journal, lit sans rien écrire', async () => {
    const o = await lieuFlaix();
    const b = await service('journal').importerLieu(o.venue.id, o.org.id, 'stade-test', flux(), MAINTENANT);
    expect(b).toMatchObject({ crees: 0, modifies: 0 });
    expect(await importes(o.venue.id)).toHaveLength(0);
  });
});
