/**
 * LES NOTES DES COMMANDES FLAIX DANS « AVIS » (27/11/2026), sur une VRAIE base.
 *
 * Rémi notait ses commandes Flaix et ne voyait rien dans « Avis » : la page ne
 * lisait que les notes des commandes BreakEat. On prouve ici qu'une note Flaix
 * arrive dans SON club — par le match, à défaut par le lieu — et jamais dans
 * celui d'un autre, et que le jeton Flaix ne sort pas.
 */
import { StatsService } from '../../src/modules/stats/stats.service';
import { monterServices, unique, creerOrganisationComplete } from './banc';

const url = process.env.DATABASE_URL_TEST;
const decrire = url ? describe : describe.skip;

decrire('avis : les notes des commandes Flaix (base réelle)', () => {
  const s = url ? monterServices(url) : (null as never);
  const stats = url ? new StatsService(s.prisma) : (null as never);

  afterAll(async () => {
    await s.prisma.$disconnect();
  });

  const utilisateur = async () =>
    (
      await s.prisma.user.create({
        data: { email: `${unique('u')}@test.fr`, passwordHash: 'x', displayName: 'U' },
      })
    ).id;

  /** Un club Flaix : son lieu porte un nom court Flaix, son match un identifiant Flaix. */
  async function clubFlaix(adminId: string) {
    const o = await creerOrganisationComplete(s.prisma, unique('club'), adminId);
    const lieu = unique('lieu');
    const match = unique('match');
    await s.prisma.venue.update({ where: { id: o.venue.id }, data: { flaixEnabled: true, flaixVenueId: lieu } });
    await s.prisma.event.create({
      data: {
        organizationId: o.org.id,
        venueId: o.venue.id,
        name: 'Match',
        startAt: new Date(),
        endAt: new Date(Date.now() + 3 * 3600_000),
        flaixEventId: match,
      },
    });
    return { orgId: o.org.id, lieu, match, nomDuLieu: o.venue.name };
  }

  async function noter(
    userId: string,
    p: { stars: number; comment?: string; lieu?: string | null; match?: string | null; numero: string },
  ) {
    const jeton = unique('jeton').replace(/[^A-Za-z0-9_-]/g, '');
    await s.prisma.suiviCommandeFlaix.create({
      data: {
        jeton,
        userId,
        numero: p.numero,
        passeeLe: new Date(),
        etat: 'delivered',
        termine: true,
        lieuFlaix: p.lieu ?? null,
        evenementFlaix: p.match ?? null,
      },
    });
    await s.prisma.noteCommandeFlaix.create({
      data: {
        jeton,
        userId,
        stars: p.stars,
        comment: p.comment ?? null,
        numero: p.numero,
        pointDeRetrait: 'Burger king',
        lieuFlaix: p.lieu ?? null,
        evenementFlaix: p.match ?? null,
      },
    });
    return jeton;
  }

  it('une note Flaix arrive dans son club, par le match ou par le lieu, jamais chez un autre', async () => {
    const adminA = await utilisateur();
    const adminB = await utilisateur();
    const client = await utilisateur();
    const a = await clubFlaix(adminA);
    const b = await clubFlaix(adminB);

    const parMatch = await noter(client, { stars: 5, comment: 'Rapide !', match: a.match, lieu: a.lieu, numero: '1001' });
    await noter(client, { stars: 3, lieu: a.lieu, match: unique('inconnu'), numero: '1002' });
    // Le lieu de A, mais le match est celui de B : la note est à B.
    await noter(client, { stars: 1, comment: 'Froid', lieu: a.lieu, match: b.match, numero: '1003' });

    const avisA = await stats.getOrgRatings(a.orgId, adminA);
    expect(avisA.total).toBe(2);
    expect(avisA.moyenne).toBe(4);
    expect(avisA.repartition.find((r) => r.stars === 5)?.nombre).toBe(1);
    expect(avisA.repartition.find((r) => r.stars === 3)?.nombre).toBe(1);
    expect(avisA.notes.map((n) => n.commande).sort()).toEqual(['1001', '1002']);
    const premiere = avisA.notes.find((n) => n.commande === '1001');
    // Le LIEU et la buvette (Rémi, 04/12/2026).
    expect(premiere).toMatchObject({ stars: 5, comment: 'Rapide !', lieu: a.nomDuLieu, buvette: 'Burger king' });
    // Match inconnu : le lieu se lit par le lieu Flaix.
    expect(avisA.notes.find((n) => n.commande === '1002')).toMatchObject({ lieu: a.nomDuLieu });
    // Le jeton Flaix est un droit d'accès : il ne sort jamais.
    expect(JSON.stringify(avisA)).not.toContain(parMatch);

    const avisB = await stats.getOrgRatings(b.orgId, adminB);
    expect(avisB.total).toBe(1);
    expect(avisB.notes[0]).toMatchObject({ stars: 1, comment: 'Froid', commande: '1003' });
  });

  it('un repère Flaix porté par DEUX clubs ne range l’avis chez aucun (audit du 22/12/2026)', async () => {
    const adminA = await utilisateur();
    const adminB = await utilisateur();
    const client = await utilisateur();
    const a = await clubFlaix(adminA);
    const b = await clubFlaix(adminB);
    // Le même match Flaix importé chez A et chez B (lieux différents).
    const partage = unique('match-partage');
    for (const o of [a, b]) {
      const venue = await s.prisma.venue.findFirstOrThrow({ where: { organizationId: o.orgId } });
      await s.prisma.event.create({
        data: { organizationId: o.orgId, venueId: venue.id, name: 'Doublon', startAt: new Date(), endAt: new Date(Date.now() + 3600_000), flaixEventId: partage },
      });
    }
    await noter(client, { stars: 2, comment: 'Doublon match', match: partage, lieu: a.lieu, numero: '3001' });
    // Le même lieu Flaix chez A et chez B, sans match connu.
    const venueB = await s.prisma.venue.findFirstOrThrow({ where: { organizationId: b.orgId } });
    await s.prisma.venue.update({ where: { id: venueB.id }, data: { flaixVenueId: a.lieu } });
    await noter(client, { stars: 1, comment: 'Doublon lieu', lieu: a.lieu, numero: '3002' });

    for (const [o, admin] of [[a, adminA], [b, adminB]] as const) {
      const avis = await stats.getOrgRatings(o.orgId, admin);
      expect(avis.notes.map((n) => n.commande)).not.toContain('3001');
      expect(avis.notes.map((n) => n.commande)).not.toContain('3002');
      expect(avis.total).toBe(0);
    }
    const { notes } = await stats.getToutesLesNotes();
    for (const numero of ['3001', '3002']) {
      expect(notes.find((n) => n.commande === numero)).toMatchObject({ source: 'flaix', club: null });
    }
  });

  it('la moyenne compte TOUTES les notes Flaix du club, pas seulement la liste', async () => {
    const admin = await utilisateur();
    const client = await utilisateur();
    const a = await clubFlaix(admin);
    await noter(client, { stars: 5, match: a.match, numero: '4001' });
    await noter(client, { stars: 3, match: a.match, numero: '4002' });
    await noter(client, { stars: 1, lieu: a.lieu, numero: '4003' });

    const avis = await stats.getOrgRatings(a.orgId, admin, 1);
    expect(avis.notes).toHaveLength(1);
    expect(avis.total).toBe(3);
    expect(avis.moyenne).toBe(3);
    expect(avis.repartition.map((r) => r.nombre)).toEqual([1, 0, 1, 0, 1]);
  });

  it('un club sans lieu Flaix ne voit aucune note Flaix', async () => {
    const admin = await utilisateur();
    const o = await creerOrganisationComplete(s.prisma, unique('club'), admin);
    const avis = await stats.getOrgRatings(o.org.id, admin);
    expect(avis).toMatchObject({ total: 0, moyenne: null, notes: [] });
  });
});

decrire('back-office : tous les avis de la plateforme (base réelle)', () => {
  const s = url ? monterServices(url) : (null as never);
  const stats = url ? new StatsService(s.prisma) : (null as never);

  afterAll(async () => {
    await s.prisma.$disconnect();
  });

  it('rend chaque note Flaix avec SON club, la plus récente d’abord, sans jeton', async () => {
    const admin = (
      await s.prisma.user.create({ data: { email: `${unique('a')}@test.fr`, passwordHash: 'x', displayName: 'A' } })
    ).id;
    const client = (
      await s.prisma.user.create({ data: { email: `${unique('c')}@test.fr`, passwordHash: 'x', displayName: 'C' } })
    ).id;
    const o = await creerOrganisationComplete(s.prisma, unique('club'), admin);
    const match = unique('match');
    await s.prisma.event.create({
      data: {
        organizationId: o.org.id,
        venueId: o.venue.id,
        name: 'Match',
        startAt: new Date(),
        endAt: new Date(Date.now() + 3600_000),
        flaixEventId: match,
      },
    });
    const jeton = unique('jeton').replace(/[^A-Za-z0-9_-]/g, '');
    await s.prisma.suiviCommandeFlaix.create({
      data: { jeton, userId: client, numero: '2001', passeeLe: new Date(), evenementFlaix: match },
    });
    await s.prisma.noteCommandeFlaix.create({
      data: { jeton, userId: client, stars: 4, comment: 'Top', numero: '2001', pointDeRetrait: 'Bar', evenementFlaix: match },
    });

    const { notes } = await stats.getToutesLesNotes();
    const la = notes.find((n) => n.commande === '2001' && n.club?.id === o.org.id);
    expect(la).toMatchObject({
      source: 'flaix',
      stars: 4,
      comment: 'Top',
      lieu: o.venue.name,
      buvette: 'Bar',
      club: { nom: o.org.name },
    });
    expect(JSON.stringify(notes)).not.toContain(jeton);
    const dates = notes.map((n) => n.createdAt);
    expect([...dates].sort().reverse()).toEqual(dates);
  });
});
