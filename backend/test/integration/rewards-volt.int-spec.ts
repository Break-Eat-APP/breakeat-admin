/**
 * VOLT — BLASONS ET CARTE MEMBRE, EN BASE (06/12/2026, décisions de Rémi).
 *
 * À prouver : un blason se gagne en ATTEIGNANT un palier (Éclairs gagnés dans
 * la saison), une fois, et reste après une dépense ou un changement de
 * paliers ; la carte membre garde son code ; l'opératrice du club lit le
 * prénom et le solde, celle d'un autre club ne lit rien ; un code inconnu ou
 * mal formé est refusé.
 */
import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { RewardsService } from '../../src/modules/rewards/rewards.service';
import { RecompensesService } from '../../src/modules/rewards/recompenses.service';
import { saisonDe } from '../../src/modules/rewards/regles-rewards';
import { PALIERS_PROPOSES } from '../../src/modules/rewards/regles-recompenses';
import { monterServices, unique, creerOrganisationComplete } from './banc';

const url = process.env.DATABASE_URL_TEST;
const decrire = url ? describe : describe.skip;

decrire('VOLT : blasons et carte membre (base réelle)', () => {
  const s = url ? monterServices(url) : (null as never);
  const rewards = url ? new RewardsService(s.prisma) : (null as never);
  const recompenses = url ? new RecompensesService(s.prisma, rewards) : (null as never);
  let adminId: string;

  const utilisateur = async (prefixe: string, prenom?: string) =>
    (
      await s.prisma.user.create({
        data: { email: `${unique(prefixe)}@test.fr`, passwordHash: 'x', displayName: `${prenom ?? 'Jo'} Martin`, firstName: prenom ?? null },
      })
    ).id;

  /** Un lieu ouvert avec les paliers proposés (200…1000), un blason sur le palier 300. */
  const lieu = async () => {
    const { org, venue } = await creerOrganisationComplete(s.prisma, unique('volt'), adminId);
    await rewards.reglerProgramme(org.id, venue.id, adminId, { ouvert: true });
    await recompenses.reglerPaliers(
      org.id,
      venue.id,
      adminId,
      PALIERS_PROPOSES.map((p) => (p.eclairs === 300 ? { ...p, blasonUrl: 'https://img.test/blason-300.png' } : p)),
    );
    return { org, venue };
  };

  /** Un gain de `eclairs` Éclairs, comme le balayage l'écrit (crédit + solde). */
  const gagner = async (clientId: string, venueId: string, eclairs: number) => {
    const saison = saisonDe(new Date());
    const p = await s.prisma.rewardsPortefeuille.upsert({
      where: { userId_venueId_saison: { userId: clientId, venueId, saison } },
      create: { userId: clientId, venueId, saison, eclairs },
      update: { eclairs: { increment: eclairs } },
    });
    const jeton = unique('jeton').replace(/[^A-Za-z0-9_-]/g, '');
    await s.prisma.suiviCommandeFlaix.create({
      data: { jeton, userId: clientId, numero: '1', passeeLe: new Date(), etat: 'delivered', termine: true, remiseLe: new Date() },
    });
    await s.prisma.rewardsCreditCommande.create({ data: { jeton, etat: 'CREDITEE', portefeuilleId: p.id, eclairs } });
    return p;
  };

  beforeAll(async () => {
    adminId = await utilisateur('admin');
  });

  afterAll(async () => {
    await s.prisma.$disconnect();
  });

  it('gagne les blasons des paliers atteints, une fois, et les garde après une dépense et un changement de paliers', async () => {
    const { org, venue } = await lieu();
    const clientId = await utilisateur('client', 'Léa');
    const p = await gagner(clientId, venue.id, 350);

    const vue = await recompenses.vueLieu(clientId, venue.id);
    expect(vue.gagnesSaison).toBe(350);
    expect(vue.blasons.map((b) => [b.eclairs, b.nom, b.blasonUrl, b.nouveau])).toEqual([
      [200, 'Petite soif', null, true],
      [300, 'Rafraîchissement', 'https://img.test/blason-300.png', true],
    ]);
    // Relu : rien de neuf, rien en double.
    const relu = await recompenses.vueLieu(clientId, venue.id);
    expect(relu.blasons.map((b) => [b.eclairs, b.nouveau])).toEqual([
      [200, false],
      [300, false],
    ]);

    // Il dépense : ses blasons restent (ce sont les Éclairs GAGNÉS qui comptent).
    await s.prisma.rewardsPortefeuille.update({ where: { id: p.id }, data: { eclairs: 50 } });
    expect((await recompenses.vueLieu(clientId, venue.id)).blasons).toHaveLength(2);

    // Le club refait ses paliers sans le 200 : le blason gagné reste, avec sa copie.
    await recompenses.reglerPaliers(org.id, venue.id, adminId, PALIERS_PROPOSES.filter((x) => x.eclairs !== 200));
    const apres = await recompenses.vueLieu(clientId, venue.id);
    expect(apres.blasons.map((b) => [b.eclairs, b.nom])).toEqual([
      [200, 'Petite soif'],
      [300, 'Rafraîchissement'],
    ]);
    expect(await s.prisma.rewardsBlason.count({ where: { userId: clientId } })).toBe(2);
  });

  it('la carte garde son code ; l’opératrice du club lit le client, celle d’un autre club non', async () => {
    const { org, venue } = await lieu();
    const clientId = await utilisateur('client', 'Noé');
    await gagner(clientId, venue.id, 420);

    const carte = await recompenses.maCarte(clientId);
    expect(carte.code).toMatch(/^[A-HJ-KM-NP-Z2-9]{9}$/);
    expect(carte.codeAffiche).toBe(carte.code.match(/.{3}/g)!.join(' '));
    // Depuis le 16/12/2026 : le QR tourne (t, s) ; le code seul ne décompte rien.
    expect(carte.qr).toMatch(/\/c\?code=[A-Z2-9]{9}&t=\d+&s=[\w-]+$/);
    expect(carte.qrChangeLe).toBeTruthy();
    expect((await recompenses.maCarte(clientId)).code).toBe(carte.code);

    const operatriceId = await utilisateur('op');
    await s.prisma.organizationMember.create({ data: { userId: operatriceId, organizationId: org.id, orgRole: 'OPERATOR' } });
    const lu = await recompenses.lireCarte(operatriceId, carte.codeAffiche.toLowerCase());
    expect(lu.client).toBe('Noé');
    expect(lu.lieux).toHaveLength(1);
    expect(lu.lieux[0]).toMatchObject({
      venueId: venue.id,
      eclairs: 420,
      disponible: 420,
      prochain: { nom: 'Mi-temps', manque: 80 },
      enCours: null,
    });
    expect(lu.lieux[0].accessibles.map((a) => a.eclairs)).toEqual([200, 300, 400]);
    expect(JSON.stringify(lu)).not.toMatch(/@test\.fr/);

    // L'opératrice d'un autre club : aucun lieu à elle où ce client a une carte lisible.
    const autre = await lieu();
    const autreOp = await utilisateur('op2');
    await s.prisma.organizationMember.create({ data: { userId: autreOp, organizationId: autre.org.id, orgRole: 'OPERATOR' } });
    const luAutre = await recompenses.lireCarte(autreOp, carte.code);
    expect(luAutre.lieux.map((l) => l.venueId)).not.toContain(venue.id);

    // Un client sans club : refusé.
    const curieux = await utilisateur('curieux');
    await expect(recompenses.lireCarte(curieux, carte.code)).rejects.toBeInstanceOf(ForbiddenException);
    await expect(recompenses.lireCarte(operatriceId, 'ABC')).rejects.toBeInstanceOf(BadRequestException);
    await expect(recompenses.lireCarte(operatriceId, 'ZZZZZZZZZ')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('un compte supprimé libère sa carte', async () => {
    const clientId = await utilisateur('client');
    const carte = await recompenses.maCarte(clientId);
    await s.auth.supprimerMonCompte(clientId);
    const u = await s.prisma.user.findUniqueOrThrow({ where: { id: clientId } });
    expect(u.codeMembre).toBeNull();
    expect(carte.code).toHaveLength(9);
  });
});
