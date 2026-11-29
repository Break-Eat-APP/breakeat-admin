/**
 * LA BIBLIOTHÈQUE DES BLASONS (29/11/2026), sur une VRAIE base.
 *
 * Saisir un club une fois doit compléter TOUS ses matchs à venir — et rien
 * d'autre : ni un blason posé à la main, ni un match passé.
 */
import { BlasonsService } from '../../src/modules/blasons/blasons.service';
import { monterServices, unique, creerOrganisationComplete } from './banc';

const url = process.env.DATABASE_URL_TEST;
const decrire = url ? describe : describe.skip;

decrire('bibliothèque des blasons (base réelle)', () => {
  const s = url ? monterServices(url) : (null as never);
  const blasons = url ? new BlasonsService(s.prisma) : (null as never);

  afterAll(async () => {
    await s.prisma.$disconnect();
  });

  it('un club saisi une fois complète ses matchs à venir, sans toucher au reste', async () => {
    const admin = (
      await s.prisma.user.create({ data: { email: `${unique('a')}@test.fr`, passwordHash: 'x', displayName: 'A' } })
    ).id;
    const o = await creerOrganisationComplete(s.prisma, unique('club'), admin);
    await s.prisma.venue.update({ where: { id: o.venue.id }, data: { name: 'Les Rapaces de Gap' } });
    // Un nom propre à ce test : la base est partagée avec les autres suites.
    const adversaire = `Rouen ${unique('x')}`;
    const match = (nom: string, debut: Date, extra = {}) =>
      s.prisma.event.create({
        data: {
          organizationId: o.org.id,
          venueId: o.venue.id,
          name: nom,
          startAt: debut,
          endAt: new Date(debut.getTime() + 3 * 3600_000),
          ...extra,
        },
      });
    const demain = new Date(Date.now() + 86_400_000);
    const parNom = await match(`Gap vs ${adversaire}`, demain);
    const saisi = await match('Match amical', demain, { opponentName: adversaire });
    const aLaMain = await match(`Gap vs ${adversaire}`, demain, { opponentLogoUrl: 'https://club.example.com/le-sien.png' });
    const passe = await match(`Gap vs ${adversaire}`, new Date(Date.now() - 2 * 86_400_000));

    const { appliques } = await blasons.creer({ nom: adversaire, logoUrl: 'https://cdn.example.com/rouen.png' });
    expect(appliques).toBeGreaterThanOrEqual(2);

    const lire = (id: string) => s.prisma.event.findUniqueOrThrow({ where: { id } });
    expect(await lire(parNom.id)).toMatchObject({ opponentName: adversaire, opponentLogoUrl: 'https://cdn.example.com/rouen.png' });
    expect(await lire(saisi.id)).toMatchObject({ opponentLogoUrl: 'https://cdn.example.com/rouen.png' });
    expect((await lire(aLaMain.id)).opponentLogoUrl).toBe('https://club.example.com/le-sien.png');
    expect((await lire(passe.id)).opponentLogoUrl).toBeNull();
  });

  it('refuse un doublon et une adresse qui n’est pas une image', async () => {
    const nom = `Briançon ${unique('y')}`;
    await blasons.creer({ nom, logoUrl: 'https://cdn.example.com/b.png' });
    await expect(blasons.creer({ nom, logoUrl: 'https://cdn.example.com/b.png' })).rejects.toThrow(/déjà/);
    await expect(blasons.creer({ nom: `${nom} 2`, logoUrl: 'pas une adresse' })).rejects.toThrow();
  });
});

decrire('import d’une liste et ligues (base réelle)', () => {
  const s = url ? monterServices(url) : (null as never);
  const blasons = url ? new BlasonsService(s.prisma) : (null as never);

  afterAll(async () => {
    await s.prisma.$disconnect();
  });

  it('« Angers » prend le blason de la ligue de l’hôte, et recoller la liste met à jour', async () => {
    const id = unique('z');
    const ducs = `Ducs ${id}`;
    const sco = `SCO ${id}`;
    const gap = `Gap ${id}`;
    const lemans = `LeMans ${id}`;
    const angers = `Angers ${id}`;
    const clubs = [
      { ligue: 'Ligue Magnus', nom: ducs, alias: [angers], logoUrl: 'https://x.example.com/ducs.png' },
      { ligue: 'Ligue 1', nom: sco, alias: [angers], logoUrl: 'https://x.example.com/sco.png' },
      { ligue: 'Ligue Magnus', nom: gap, alias: [], logoUrl: 'https://x.example.com/gap.png' },
      { ligue: 'Ligue 1', nom: lemans, alias: [], logoUrl: 'https://x.example.com/lm.png' },
    ];

    const admin = (
      await s.prisma.user.create({ data: { email: `${unique('a')}@test.fr`, passwordHash: 'x', displayName: 'A' } })
    ).id;
    const o = await creerOrganisationComplete(s.prisma, unique('club'), admin);
    const demain = new Date(Date.now() + 86_400_000);
    const creer = (nom: string) =>
      s.prisma.event.create({
        data: {
          organizationId: o.org.id,
          venueId: o.venue.id,
          name: nom,
          startAt: demain,
          endAt: new Date(demain.getTime() + 3 * 3600_000),
        },
      });
    const hockey = await creer(`${gap} vs ${angers}`);
    const foot = await creer(`${lemans} vs ${angers}`);

    const r = await blasons.importer({ clubs });
    expect(r).toMatchObject({ crees: 4, modifies: 0, refus: [] });

    const lire = (eid: string) => s.prisma.event.findUniqueOrThrow({ where: { id: eid } });
    expect((await lire(hockey.id)).opponentLogoUrl).toBe('https://x.example.com/ducs.png');
    expect((await lire(foot.id)).opponentLogoUrl).toBe('https://x.example.com/sco.png');

    const encore = await blasons.importer({ clubs });
    expect(encore).toMatchObject({ crees: 0, modifies: 4 });
  });
});
