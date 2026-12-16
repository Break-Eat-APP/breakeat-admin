/**
 * REWARDS ÉTAPE 2 — DÉPENSER SES ÉCLAIRS, EN BASE (06/12/2026, ADR-0021 point 4 bis).
 *
 * Ce que seule une vraie base démontre : « Utiliser » met de côté sans
 * débiter, et une seule récompense à la fois (même avec deux appuis
 * simultanés) ; « Remettre » ne débite qu'une fois, même appuyé deux fois en
 * même temps ; un refus, une annulation ou une expiration rendent les
 * Éclairs ; seule une opératrice DU club remet ; seul un gérant règle les
 * paliers.
 */
import { BadRequestException, ConflictException, ForbiddenException } from '@nestjs/common';
import { RewardsService } from '../../src/modules/rewards/rewards.service';
import { RecompensesService } from '../../src/modules/rewards/recompenses.service';
import { saisonDe } from '../../src/modules/rewards/regles-rewards';
import { DUREE_ACTIVATION_MS, PALIERS_PROPOSES } from '../../src/modules/rewards/regles-recompenses';
import { monterServices, unique, creerOrganisationComplete } from './banc';

const url = process.env.DATABASE_URL_TEST;
const decrire = url ? describe : describe.skip;

decrire('Rewards : dépenser ses Éclairs aux paliers (base réelle)', () => {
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

  /** Un lieu ouvert, les paliers proposés, un client avec `eclairs` Éclairs, une opératrice du club. */
  const preparer = async (eclairs: number) => {
    const { org, venue } = await creerOrganisationComplete(s.prisma, unique('rp'), adminId);
    await rewards.reglerProgramme(org.id, venue.id, adminId, { ouvert: true });
    const reglage = await recompenses.reglerPaliers(org.id, venue.id, adminId, PALIERS_PROPOSES);
    const clientId = await utilisateur('client', 'Léa');
    const portefeuille = await s.prisma.rewardsPortefeuille.create({
      data: { userId: clientId, venueId: venue.id, saison: saisonDe(new Date()), eclairs },
    });
    const operatriceId = await utilisateur('op');
    await s.prisma.organizationMember.create({ data: { userId: operatriceId, organizationId: org.id, orgRole: 'OPERATOR' } });
    const produit = (seuil: number, i = 0) => reglage.paliers.find((p) => p.eclairs === seuil)!.produits[i];
    return { org, venue, clientId, operatriceId, portefeuille, produit };
  };

  const solde = async (id: string) => (await s.prisma.rewardsPortefeuille.findUniqueOrThrow({ where: { id } })).eclairs;

  beforeAll(async () => {
    adminId = await utilisateur('admin');
  });

  afterAll(async () => {
    await s.prisma.$disconnect();
  });

  it('« Utiliser » met de côté sans débiter ; « Remettre » débite une seule fois, même appuyé deux fois', async () => {
    const { venue, clientId, operatriceId, portefeuille, produit } = await preparer(560);
    const vue0 = await recompenses.vueLieu(clientId, venue.id);
    expect(vue0.paliers.map((p) => p.eclairs)).toEqual([200, 300, 400, 500, 1000]);
    expect(vue0).toMatchObject({ eclairs: 560, disponible: 560, enCours: null, prochain: { eclairs: 1000, manque: 440 } });

    const u = await recompenses.utiliser(clientId, venue.id, produit(300).id);
    expect(u).toMatchObject({ etat: 'ACTIVE', produitNom: 'Soda', eclairs: 300 });
    expect(u.qr).toMatch(/\/r\?u=[0-9a-f-]{36}&t=\d+&s=/);
    expect(u.codeCourt).toMatch(/^[A-Z2-9]{6}$/);
    expect(await solde(portefeuille.id)).toBe(560);
    const vue1 = await recompenses.vueLieu(clientId, venue.id);
    expect(vue1).toMatchObject({ eclairs: 560, misDeCote: 300, disponible: 260, prochain: { eclairs: 300, manque: 40 } });
    expect(JSON.stringify(vue1)).not.toContain('secret');

    // L'opératrice scanne : elle lit le prénom seul et le produit.
    const q = new URL(u.qr!);
    const lu = await recompenses.lire(operatriceId, { u: q.searchParams.get('u')!, t: Number(q.searchParams.get('t')), s: q.searchParams.get('s')! });
    expect(lu).toMatchObject({ etat: 'ACTIVE', client: 'Léa', produitNom: 'Soda', palierNom: 'Rafraîchissement' });
    // Une signature fausse est refusée.
    await expect(recompenses.lire(operatriceId, { u: u.id, t: Number(q.searchParams.get('t')), s: 'faux' })).rejects.toBeInstanceOf(BadRequestException);
    // Le code de secours mène à la même récompense.
    expect((await recompenses.lire(operatriceId, { code: u.codeCourt!.toLowerCase() })).id).toBe(u.id);

    const [a, b] = await Promise.allSettled([recompenses.remettre(operatriceId, u.id), recompenses.remettre(operatriceId, u.id)]);
    expect([a.status, b.status]).toEqual(['fulfilled', 'fulfilled']);
    expect(await solde(portefeuille.id)).toBe(260);
    const mouvements = await s.prisma.rewardsMouvement.findMany({ where: { portefeuilleId: portefeuille.id } });
    expect(mouvements.map((m) => [m.type, m.eclairs, m.soldeApres, m.motif])).toEqual([['DEPENSE', -300, 260, 'Soda']]);
    const remise = await s.prisma.rewardsUtilisation.findUniqueOrThrow({ where: { id: u.id } });
    expect(remise).toMatchObject({ etat: 'REMISE', remiseParId: operatriceId });

    // Le client voit « Remis », plus de QR code ; il ne peut plus annuler.
    expect(await recompenses.utilisationDuClient(clientId, u.id)).toMatchObject({ etat: 'REMISE', qr: null, codeCourt: null });
    await expect(recompenses.annuler(clientId, u.id)).rejects.toBeInstanceOf(ConflictException);
  });

  it('une seule récompense à la fois, même avec deux appuis simultanés ; pas assez d’Éclairs : refusé', async () => {
    const { venue, clientId, portefeuille, produit } = await preparer(1000);
    const r = await Promise.allSettled([
      recompenses.utiliser(clientId, venue.id, produit(200).id),
      recompenses.utiliser(clientId, venue.id, produit(400).id),
    ]);
    expect(r.filter((x) => x.status === 'fulfilled')).toHaveLength(1);
    expect((r.find((x) => x.status === 'rejected') as PromiseRejectedResult).reason).toBeInstanceOf(ConflictException);
    expect(await s.prisma.rewardsUtilisation.count({ where: { portefeuilleId: portefeuille.id, etat: 'ACTIVE' } })).toBe(1);

    const pauvre = await preparer(150);
    await expect(recompenses.utiliser(pauvre.clientId, pauvre.venue.id, pauvre.produit(200).id)).rejects.toThrow('Il te manque 50 Éclairs');
    // Un produit d'un autre lieu n'est pas proposé ici.
    await expect(recompenses.utiliser(clientId, pauvre.venue.id, produit(200).id)).rejects.toThrow('plus proposé');
  });

  it('refus, annulation et expiration rendent les Éclairs ; une récompense expirée ne se remet pas', async () => {
    const { venue, clientId, operatriceId, portefeuille, produit } = await preparer(500);

    const u1 = await recompenses.utiliser(clientId, venue.id, produit(500).id);
    expect(await recompenses.refuser(operatriceId, u1.id, 'Plus de bière')).toMatchObject({ etat: 'REFUSEE', motif: 'Plus de bière' });
    await expect(recompenses.remettre(operatriceId, u1.id)).rejects.toThrow('refusée');

    const u2 = await recompenses.utiliser(clientId, venue.id, produit(500).id);
    expect(await recompenses.annuler(clientId, u2.id)).toMatchObject({ etat: 'ANNULEE' });

    const u3 = await recompenses.utiliser(clientId, venue.id, produit(500).id);
    const plusTard = new Date(Date.now() + DUREE_ACTIVATION_MS + 1000);
    await expect(recompenses.remettre(operatriceId, u3.id, plusTard)).rejects.toThrow('expiré');
    expect((await s.prisma.rewardsUtilisation.findUniqueOrThrow({ where: { id: u3.id } })).etat).toBe('EXPIREE');

    const u4 = await recompenses.utiliser(clientId, venue.id, produit(500).id);
    expect(await recompenses.expirer(plusTard)).toBeGreaterThanOrEqual(1);
    expect((await s.prisma.rewardsUtilisation.findUniqueOrThrow({ where: { id: u4.id } })).etat).toBe('EXPIREE');

    expect(await solde(portefeuille.id)).toBe(500);
    expect(await s.prisma.rewardsMouvement.count({ where: { portefeuilleId: portefeuille.id } })).toBe(0);
    expect((await recompenses.vueLieu(clientId, venue.id)).disponible).toBe(500);
  });

  it('un solde baissé depuis « Utiliser » (commande annulée) : rien n’est débité', async () => {
    const { venue, clientId, operatriceId, portefeuille, produit } = await preparer(400);
    const u = await recompenses.utiliser(clientId, venue.id, produit(400).id);
    await s.prisma.rewardsPortefeuille.update({ where: { id: portefeuille.id }, data: { eclairs: 250 } });
    await expect(recompenses.remettre(operatriceId, u.id)).rejects.toThrow('plus assez');
    expect(await solde(portefeuille.id)).toBe(250);
    expect((await s.prisma.rewardsUtilisation.findUniqueOrThrow({ where: { id: u.id } })).etat).toBe('ACTIVE');
    expect(await recompenses.refuser(operatriceId, u.id, undefined)).toMatchObject({ etat: 'REFUSEE' });
  });

  it('une remise défaite dans Flaix APRÈS la dépense : la dette est gardée, dite au client, et rattrapée (audit Codex du 16/12)', async () => {
    const { venue, clientId, operatriceId, portefeuille, produit } = await preparer(0);
    const lieuFlaix = unique('lf');
    await s.prisma.venue.update({ where: { id: venue.id }, data: { flaixVenueId: lieuFlaix, flaixEnabled: true } });
    const suivre = async (totalTtcCentimes: number) => {
      const jeton = unique('jeton').replace(/[^A-Za-z0-9_-]/g, '');
      await s.prisma.suiviCommandeFlaix.create({
        data: { jeton, userId: clientId, numero: '2512', passeeLe: new Date(), etat: 'delivered', termine: true, remiseLe: new Date(), lieuFlaix, totalTtcCentimes },
      });
      return jeton;
    };

    // 25,99 € à 10 Éclairs par euro : 259 Éclairs, un seul crédit même balayé deux fois.
    const jeton = await suivre(2599);
    await Promise.all([rewards.balayer(), rewards.balayer()]);
    expect(await solde(portefeuille.id)).toBe(259);

    // Il dépense 200 Éclairs : l'opératrice remet.
    const u = await recompenses.utiliser(clientId, venue.id, produit(200).id);
    await recompenses.remettre(operatriceId, u.id);
    expect(await solde(portefeuille.id)).toBe(59);

    // La buvette défait la remise dans Flaix : les 259 Éclairs sont repris, le solde passe sous zéro.
    await s.prisma.suiviCommandeFlaix.update({ where: { jeton }, data: { remiseLe: null, termine: false } });
    await rewards.balayer();
    await rewards.balayer();
    expect(await solde(portefeuille.id)).toBe(-200);

    // Le client voit 0 disponible, la dette en clair, et « Plus que … » qui la compte.
    const vue = await recompenses.vueLieu(clientId, venue.id);
    expect(vue).toMatchObject({ eclairs: -200, aRattraper: 200, disponible: 0, prochain: { eclairs: 200, manque: 400 } });
    expect(vue.mouvements[0]).toMatchObject({ type: 'ANNULATION', eclairs: -259, motif: 'Remise annulée dans Flaix' });
    // Rien ne se dépense tant que la dette court.
    await expect(recompenses.utiliser(clientId, venue.id, produit(200).id)).rejects.toThrow();

    // Ses commandes suivantes la compensent d'abord.
    await suivre(1500);
    await rewards.balayer();
    expect(await solde(portefeuille.id)).toBe(-50);
    expect(await recompenses.vueLieu(clientId, venue.id)).toMatchObject({ aRattraper: 50, disponible: 0 });
    await suivre(1000);
    await rewards.balayer();
    expect(await recompenses.vueLieu(clientId, venue.id)).toMatchObject({ eclairs: 50, aRattraper: 0, disponible: 50 });
  });

  it('seule une opératrice DU club remet ; le client ne remet pas lui-même', async () => {
    const { venue, clientId, portefeuille, produit } = await preparer(300);
    const u = await recompenses.utiliser(clientId, venue.id, produit(200).id);
    const autre = await preparer(0);
    await expect(recompenses.remettre(autre.operatriceId, u.id)).rejects.toBeInstanceOf(ForbiddenException);
    await expect(recompenses.remettre(clientId, u.id)).rejects.toBeInstanceOf(ForbiddenException);
    await expect(recompenses.lire(autre.operatriceId, { u: u.id })).rejects.toBeInstanceOf(ForbiddenException);
    // Le code tapé n'est cherché que dans ses clubs à elle.
    await expect(recompenses.lire(autre.operatriceId, { code: u.codeCourt! })).rejects.toThrow('Aucune récompense');
    // Un autre client ne lit pas la récompense de Léa.
    await expect(recompenses.utilisationDuClient(autre.clientId, u.id)).rejects.toThrow('introuvable');
    expect(await solde(portefeuille.id)).toBe(300);
  });

  it('seul un gérant règle les paliers ; les paliers remplacés gardent les récompenses déjà demandées', async () => {
    const { org, venue, clientId, operatriceId, produit } = await preparer(300);
    await expect(recompenses.reglerPaliers(org.id, venue.id, operatriceId, PALIERS_PROPOSES)).rejects.toBeInstanceOf(ForbiddenException);
    await expect(
      recompenses.reglerPaliers(org.id, venue.id, adminId, [
        { eclairs: 200, nom: 'A', produits: [{ nom: 'Café' }] },
        { eclairs: 200, nom: 'B', produits: [{ nom: 'Eau' }] },
      ]),
    ).rejects.toThrow('Deux paliers à 200');

    const u = await recompenses.utiliser(clientId, venue.id, produit(300).id);
    const neuf = await recompenses.reglerPaliers(org.id, venue.id, adminId, [
      { eclairs: 250, nom: 'Boisson', couleur: '#112233', produits: [{ nom: 'Thé' }, { nom: 'Café', imageUrl: 'https://img.test/cafe.png' }] },
    ]);
    expect(neuf.paliers).toHaveLength(1);
    expect(neuf.paliers[0]).toMatchObject({ eclairs: 250, nom: 'Boisson', couleur: '#112233' });
    expect(neuf.paliers[0].produits.map((p) => p.nom)).toEqual(['Thé', 'Café']);
    // La récompense demandée avant garde son produit et son coût.
    expect(await recompenses.remettre(operatriceId, u.id)).toMatchObject({ etat: 'REMISE', produitNom: 'Soda', eclairs: 300 });
  });
});
