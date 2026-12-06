/**
 * REWARDS — LES ÉCLAIRS D'UN LIEU, EN BASE (05/12/2026, ADR-0021).
 *
 * Ce que seule une vraie base démontre : une commande ne crédite qu'une fois,
 * même balayée deux fois en même temps ; une remise défaite reprend ses
 * Éclairs, une remise refaite les rend ; un plan fermé, une remise d'avant
 * l'ouverture ou un lieu ambigu ne rapportent rien ; et seul un gérant du club
 * règle son plan.
 */
import { ForbiddenException } from '@nestjs/common';
import { RewardsService } from '../../src/modules/rewards/rewards.service';
import { SurveillanceCommandesFlaixService } from '../../src/modules/flaix/surveillance-commandes-flaix.service';
import type { CommandeFlaix } from '../../src/modules/flaix/commandes-client-flaix.service';
import { monterServices, unique, creerOrganisationComplete } from './banc';

const url = process.env.DATABASE_URL_TEST;
const decrire = url ? describe : describe.skip;

decrire('Rewards : les Éclairs (base réelle)', () => {
  const s = url ? monterServices(url) : (null as never);
  const rewards = url ? new RewardsService(s.prisma) : (null as never);
  let clientId: string;
  let adminId: string;

  const nouveauLieu = async (flaixVenueId: string) => {
    const { org, venue } = await creerOrganisationComplete(s.prisma, unique('rw'), adminId);
    await s.prisma.venue.update({ where: { id: venue.id }, data: { flaixVenueId, flaixEnabled: true } });
    return { org, venue };
  };

  const remise = async (lieuFlaix: string, totalTtcCentimes: number | null, remiseLe = new Date()) => {
    const jeton = unique('jeton').replace(/[^A-Za-z0-9_-]/g, '');
    await s.prisma.suiviCommandeFlaix.create({
      data: {
        jeton,
        userId: clientId,
        numero: '1004',
        passeeLe: remiseLe,
        etat: 'delivered',
        termine: true,
        remiseLe,
        lieuFlaix,
        totalTtcCentimes,
      },
    });
    return jeton;
  };

  const portefeuille = (venueId: string) =>
    s.prisma.rewardsPortefeuille.findFirst({ where: { userId: clientId, venueId }, include: { mouvements: true } });

  beforeAll(async () => {
    clientId = (
      await s.prisma.user.create({ data: { email: `${unique('client')}@test.fr`, passwordHash: 'x', displayName: 'Jo' } })
    ).id;
    adminId = (
      await s.prisma.user.create({ data: { email: `${unique('admin')}@test.fr`, passwordHash: 'x', displayName: 'Admin' } })
    ).id;
  });

  afterAll(async () => {
    await s.prisma.$disconnect();
  });

  it('crédite une commande remise une seule fois, même balayée deux fois en même temps', async () => {
    const lieuFlaix = unique('lf');
    const { org, venue } = await nouveauLieu(lieuFlaix);
    await rewards.reglerProgramme(org.id, venue.id, adminId, { ouvert: true, eclairsParEuro: 10 }, new Date(Date.now() - 60_000));
    const jeton = await remise(lieuFlaix, 1487);

    await Promise.all([rewards.balayer(), rewards.balayer()]);
    await rewards.balayer();

    const p = await portefeuille(venue.id);
    expect(p?.eclairs).toBe(148);
    expect(p?.mouvements.map((m) => [m.type, m.eclairs, m.soldeApres, m.numero])).toEqual([['GAIN', 148, 148, '1004']]);
    const credit = await s.prisma.rewardsCreditCommande.findUnique({ where: { jeton } });
    expect(credit).toMatchObject({ etat: 'CREDITEE', eclairs: 148 });

    // Ce que le client lit : son total, son historique, sans le jeton.
    const lu = await rewards.monLieu(clientId, venue.id);
    expect(lu.programme.ouvert).toBe(true);
    expect(lu.eclairs).toBe(148);
    expect(JSON.stringify(lu)).not.toContain(jeton);
    const mes = await rewards.mesLieux(clientId);
    expect(mes.lieux.find((l) => l.venueId === venue.id)?.eclairs).toBe(148);
  });

  it('rattrape une commande remise avant que Flaix ne donne son total, une seule fois (audit Codex)', async () => {
    const lieuFlaix = unique('lf');
    const { org, venue } = await nouveauLieu(lieuFlaix);
    await rewards.reglerProgramme(org.id, venue.id, adminId, { ouvert: true, eclairsParEuro: 10 }, new Date(Date.now() - 60_000));
    const jeton = await remise(lieuFlaix, null);
    await rewards.balayer();
    expect(await s.prisma.rewardsCreditCommande.findUnique({ where: { jeton } })).toMatchObject({
      etat: 'IGNOREE',
      raison: 'TOTAL_INCONNU',
    });
    expect(await portefeuille(venue.id)).toBeNull();

    // La liste du client, lue plus tard, complète le total.
    await s.prisma.suiviCommandeFlaix.update({ where: { jeton }, data: { totalTtcCentimes: 1487 } });
    await Promise.all([rewards.balayer(), rewards.balayer()]);
    await rewards.balayer();
    const p = await portefeuille(venue.id);
    expect(p?.eclairs).toBe(148);
    expect(p?.mouvements.map((m) => [m.type, m.eclairs])).toEqual([['GAIN', 148]]);
    expect(await s.prisma.rewardsCreditCommande.findUnique({ where: { jeton } })).toMatchObject({
      etat: 'CREDITEE',
      eclairs: 148,
    });

    // Un total arrivé mais trop petit : la raison devient définitive, plus relue.
    const petit = await remise(lieuFlaix, null);
    await rewards.balayer();
    await s.prisma.suiviCommandeFlaix.update({ where: { jeton: petit }, data: { totalTtcCentimes: 5 } });
    await rewards.balayer();
    expect(await s.prisma.rewardsCreditCommande.findUnique({ where: { jeton: petit } })).toMatchObject({
      etat: 'IGNOREE',
      raison: 'MONTANT_TROP_FAIBLE',
    });
  });

  it('reprend les Éclairs d’une remise défaite dans Flaix, et les rend quand elle est refaite', async () => {
    const lieuFlaix = unique('lf');
    const { org, venue } = await nouveauLieu(lieuFlaix);
    await rewards.reglerProgramme(org.id, venue.id, adminId, { ouvert: true }, new Date(Date.now() - 60_000));
    const jeton = await remise(lieuFlaix, 1200);
    await rewards.balayer();
    expect((await portefeuille(venue.id))?.eclairs).toBe(120);

    await s.prisma.suiviCommandeFlaix.update({ where: { jeton }, data: { remiseLe: null, termine: false } });
    await rewards.balayer();
    await rewards.balayer();
    expect((await portefeuille(venue.id))?.eclairs).toBe(0);
    expect((await s.prisma.rewardsCreditCommande.findUnique({ where: { jeton } }))?.etat).toBe('ANNULEE');

    await s.prisma.suiviCommandeFlaix.update({ where: { jeton }, data: { remiseLe: new Date(), termine: true } });
    await rewards.balayer();
    await rewards.balayer();
    const p = await portefeuille(venue.id);
    expect(p?.eclairs).toBe(120);
    expect(p?.mouvements.map((m) => m.type).sort()).toEqual(['ANNULATION', 'GAIN', 'GAIN']);
  });

  it('ne rapporte rien : plan fermé, remise d’avant l’ouverture, lieu ambigu', async () => {
    // Plan jamais ouvert.
    const lf1 = unique('lf');
    const ferme = await nouveauLieu(lf1);
    const j1 = await remise(lf1, 1500);

    // Remise AVANT l'ouverture du plan.
    const lf2 = unique('lf');
    const tard = await nouveauLieu(lf2);
    const j2 = await remise(lf2, 1500, new Date(Date.now() - 3_600_000));
    await rewards.reglerProgramme(tard.org.id, tard.venue.id, adminId, { ouvert: true });

    // Un même lieu Flaix posé sur deux de nos lieux : on ne devine pas.
    const lf3 = unique('lf');
    const a = await nouveauLieu(lf3);
    const b = await nouveauLieu(lf3);
    await rewards.reglerProgramme(a.org.id, a.venue.id, adminId, { ouvert: true }, new Date(Date.now() - 60_000));
    await rewards.reglerProgramme(b.org.id, b.venue.id, adminId, { ouvert: true }, new Date(Date.now() - 60_000));
    const j3 = await remise(lf3, 1500);

    await rewards.balayer();

    const raisons = await s.prisma.rewardsCreditCommande.findMany({
      where: { jeton: { in: [j1, j2, j3] } },
      select: { jeton: true, etat: true, raison: true },
    });
    const parJeton = Object.fromEntries(raisons.map((r) => [r.jeton, `${r.etat}:${r.raison}`]));
    expect(parJeton[j1]).toBe('IGNOREE:PROGRAMME_FERME');
    expect(parJeton[j2]).toBe('IGNOREE:AVANT_OUVERTURE');
    expect(parJeton[j3]).toBe('IGNOREE:LIEU_INCONNU');
    for (const v of [ferme.venue.id, tard.venue.id, a.venue.id, b.venue.id]) {
      expect((await portefeuille(v))?.eclairs ?? 0).toBe(0);
    }
  });

  it('seul un gérant du club règle son plan', async () => {
    const { org, venue } = await nouveauLieu(unique('lf'));
    const operateur = await s.prisma.user.create({
      data: { email: `${unique('op')}@test.fr`, passwordHash: 'x', displayName: 'Op' },
    });
    await s.prisma.organizationMember.create({
      data: { userId: operateur.id, organizationId: org.id, orgRole: 'OPERATOR' },
    });
    await expect(rewards.reglerProgramme(org.id, venue.id, operateur.id, { ouvert: true })).rejects.toBeInstanceOf(
      ForbiddenException,
    );
    // Le gérant d'un AUTRE club non plus.
    const autre = await nouveauLieu(unique('lf'));
    await expect(rewards.programmeAdmin(autre.org.id, venue.id, adminId)).rejects.toThrow('Lieu introuvable');
    await expect(rewards.reglerProgramme(org.id, venue.id, clientId, { ouvert: true })).rejects.toBeInstanceOf(
      ForbiddenException,
    );

    const regle = await rewards.reglerProgramme(org.id, venue.id, adminId, { nom: '  Les Éclairs du Dôme ', eclairsParEuro: 12, ouvert: true });
    expect(regle).toMatchObject({ nom: 'Les Éclairs du Dôme', eclairsParEuro: 12, ouvert: true });
    // Rouvrir ne déplace pas la date d'ouverture.
    const avant = regle.ouvertLe;
    const encore = await rewards.reglerProgramme(org.id, venue.id, adminId, { ouvert: true });
    expect(encore.ouvertLe).toBe(avant);
    const fermeLe = await rewards.reglerProgramme(org.id, venue.id, adminId, { ouvert: false });
    expect(fermeLe).toMatchObject({ ouvert: false, ouvertLe: null });
    expect((await rewards.programmePublic(venue.id)).ouvert).toBe(false);
  });

  it('la surveillance Flaix garde le total TTC de la commande, et complète un suivi qui ne l’avait pas', async () => {
    const surveillance = new SurveillanceCommandesFlaixService(s.prisma, {} as never);
    const id = unique('jeton').replace(/[^A-Za-z0-9_-]/g, '');
    const commande: CommandeFlaix = {
      id,
      numero: '1005',
      passeeLe: new Date().toISOString(),
      lieu: 'Dôme',
      ville: 'Marseille',
      evenement: 'Match',
      pointDeRetrait: 'Buvette J',
      retraitPrevu: null,
      retraitAffiche: null,
      lignes: [],
      totalTtc: 14.87,
      devise: 'EUR',
      etat: 'queued',
      etatLibelle: 'En attente',
      etatDetail: null,
      prete: false,
      enCours: true,
      lienSuivi: null,
      lienRecu: null,
    };
    await surveillance.surveiller(clientId, [commande]);
    expect((await s.prisma.suiviCommandeFlaix.findUnique({ where: { jeton: id } }))?.totalTtcCentimes).toBe(1487);

    await s.prisma.suiviCommandeFlaix.update({ where: { jeton: id }, data: { totalTtcCentimes: null } });
    await surveillance.surveiller(clientId, [{ ...commande, totalTtc: 9.5 }]);
    expect((await s.prisma.suiviCommandeFlaix.findUnique({ where: { jeton: id } }))?.totalTtcCentimes).toBe(950);
  });
});
