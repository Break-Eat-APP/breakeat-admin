/**
 * VOLT CLUB — CARTES ET DÉFIS, EN BASE (08/12/2026, ADR-0027).
 *
 * À prouver : le club compose sa collection et ses défis (contrôlés : 5
 * missions et 6 cartes au plus par défi) ; le
 * client gagne les cartes des niveaux atteints, dans l'ordre, une fois, avec
 * ses seules commandes CRÉDITÉES ; une carte gagnée reste si le club change
 * ses défis ; la revente crédite des Éclairs une seule fois, sans toucher aux
 * blasons ; un autre club ne voit rien ; une carte gagnée s'archive au lieu
 * de disparaître ; supprimée en base (club supprimé), elle emporte ses
 * exemplaires gagnés.
 */
import { BadRequestException, ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { RewardsService } from '../../src/modules/rewards/rewards.service';
import { RecompensesService } from '../../src/modules/rewards/recompenses.service';
import { VoltClubService } from '../../src/modules/rewards/volt-club.service';
import { saisonDe } from '../../src/modules/rewards/regles-rewards';
import { monterServices, unique, creerOrganisationComplete } from './banc';

const url = process.env.DATABASE_URL_TEST;
const decrire = url ? describe : describe.skip;

const JOUR = 24 * 60 * 60_000;

decrire('VOLT CLUB : cartes et défis (base réelle)', () => {
  const s = url ? monterServices(url) : (null as never);
  const rewards = url ? new RewardsService(s.prisma) : (null as never);
  const recompenses = url ? new RecompensesService(s.prisma, rewards) : (null as never);
  const volt = url ? new VoltClubService(s.prisma, rewards) : (null as never);
  let adminId: string;

  const utilisateur = async (prefixe: string) =>
    (
      await s.prisma.user.create({
        data: { email: `${unique(prefixe)}@test.fr`, passwordHash: 'x', displayName: 'Jo Martin' },
      })
    ).id;

  /** Un lieu au plan ouvert, deux matchs passés (il y a 10 et 3 jours), six cartes. */
  const lieu = async () => {
    const { org, venue } = await creerOrganisationComplete(s.prisma, unique('vclub'), adminId);
    await rewards.reglerProgramme(org.id, venue.id, adminId, { ouvert: true });
    const match = async (ilYaJours: number) =>
      s.prisma.event.create({
        data: {
          organizationId: org.id,
          venueId: venue.id,
          name: `Match J-${ilYaJours}`,
          status: 'ENDED',
          startAt: new Date(Date.now() - ilYaJours * JOUR),
          endAt: new Date(Date.now() - ilYaJours * JOUR + 3 * 60 * 60_000),
          flaixEventId: unique('flx'),
        },
      });
    const m1 = await match(10);
    const m2 = await match(3);
    const cartes: string[] = [];
    for (const [i, rarete] of ['COMMUNE', 'COMMUNE', 'RARE', 'RARE', 'LEGENDAIRE', 'COMMUNE'].entries()) {
      const { id } = await volt.creerCarte(org.id, venue.id, adminId, {
        nom: `Joueur ${i + 1}`,
        numero: i + 1,
        poste: i === 0 ? 'Gardien' : null,
        imageUrl: `https://img.test/joueur-${i + 1}.png`,
        rarete,
      });
      cartes.push(id);
    }
    return { org, venue, m1, m2, cartes };
  };

  /** Une commande Flaix remise et créditée (ou annulée) dans un match, comme le balayage l'écrit. */
  const commander = async (
    clientId: string,
    venueId: string,
    match: { flaixEventId: string | null; startAt: Date },
    opts: { minutesApresDebut?: number; centimes?: number; etat?: 'CREDITEE' | 'ANNULEE' } = {},
  ) => {
    const saison = saisonDe(new Date());
    const p = await s.prisma.rewardsPortefeuille.upsert({
      where: { userId_venueId_saison: { userId: clientId, venueId, saison } },
      create: { userId: clientId, venueId, saison, eclairs: 50 },
      update: { eclairs: { increment: 50 } },
    });
    const jeton = unique('jeton').replace(/[^A-Za-z0-9_-]/g, '');
    const passeeLe = new Date(match.startAt.getTime() + (opts.minutesApresDebut ?? 30) * 60_000);
    await s.prisma.suiviCommandeFlaix.create({
      data: {
        jeton,
        userId: clientId,
        numero: '7',
        passeeLe,
        etat: 'delivered',
        termine: true,
        remiseLe: passeeLe,
        totalTtcCentimes: opts.centimes ?? 800,
        evenementFlaix: match.flaixEventId,
      },
    });
    await s.prisma.rewardsCreditCommande.create({
      data: { jeton, etat: opts.etat ?? 'CREDITEE', portefeuilleId: p.id, eclairs: 50 },
    });
  };

  beforeAll(async () => {
    adminId = await utilisateur('admin');
  });

  afterAll(async () => {
    await s.prisma.$disconnect();
  });

  it('le client gagne les cartes des niveaux atteints, dans l’ordre, une fois, et les garde', async () => {
    const { org, venue, m1, m2, cartes } = await lieu();
    const defis = [
      {
        nom: 'Le défi du gardien',
        niveaux: [
          { brique: 'COMMANDES_DANS_UN_MATCH', seuil: 3, carteIds: [cartes[0], cartes[1], cartes[2]] },
          { brique: 'MATCHS_AVEC_COMMANDE', seuil: 2, carteIds: [cartes[3], cartes[4]] },
        ],
      },
      { nom: 'Gros appétit', niveaux: [{ brique: 'MONTANT_SAISON', seuil: 10_000, carteIds: [cartes[5]] }] },
    ];
    const admin = await volt.reglerDefis(org.id, venue.id, adminId, defis);
    expect(admin.defis.map((d) => d.niveaux.map((n) => n.libelle))).toEqual([
      ['Commande 3 fois pendant un même match', 'Commande à 2 matchs de la saison'],
      ['Dépense 100 € dans la saison'],
    ]);

    const clientId = await utilisateur('client');
    // Trois commandes au match 1, une quatrième annulée (remise défaite) : elle ne compte pas.
    await commander(clientId, venue.id, m1, { minutesApresDebut: -20 });
    await commander(clientId, venue.id, m1);
    await commander(clientId, venue.id, m1, { minutesApresDebut: 60 });
    await commander(clientId, venue.id, m2, { etat: 'ANNULEE' });

    const vue = await volt.maCollection(clientId, venue.id);
    expect(vue.ouvert).toBe(true);
    expect(vue.defis[0]).toMatchObject({ gagnes: 1 });
    expect(vue.defis[0].niveaux.map((n) => [n.valeur, n.seuil, n.gagne])).toEqual([
      [3, 3, true],
      [1, 2, false],
    ]);
    expect(vue.defis[1].niveaux[0]).toMatchObject({ valeur: 2400, gagne: false });
    expect(vue.cartes.filter((c) => c.gagnee).map((c) => [c.id, c.nouvelle])).toEqual([
      [cartes[0], true],
      [cartes[1], true],
      [cartes[2], true],
    ]);

    // Relu : rien de neuf, rien en double.
    const relu = await volt.maCollection(clientId, venue.id);
    expect(relu.cartes.filter((c) => c.nouvelle)).toHaveLength(0);
    expect(await s.prisma.voltCarteGagnee.count({ where: { userId: clientId } })).toBe(3);

    // Il commande au match 2 : le niveau 2 tombe.
    await commander(clientId, venue.id, m2);
    const apres = await volt.maCollection(clientId, venue.id);
    expect(apres.defis[0].gagnes).toBe(2);
    expect(apres.cartes.filter((c) => c.nouvelle).map((c) => c.id)).toEqual([cartes[3], cartes[4]]);

    // AUDIT CODEX DU 16/12 : une commande du niveau 1 défaite dans Flaix après
    // coup. La mission retombe, mais une carte gagnée reste gagnée (comme un
    // blason, ADR-0023 et ADR-0027) : on ne reprend rien de l'album.
    const credits = await s.prisma.rewardsCreditCommande.findMany({
      where: { portefeuille: { userId: clientId, venueId: venue.id }, etat: 'CREDITEE', suivi: { evenementFlaix: m1.flaixEventId } },
      take: 1,
    });
    await s.prisma.rewardsCreditCommande.update({ where: { jeton: credits[0].jeton }, data: { etat: 'ANNULEE' } });
    const defaite = await volt.maCollection(clientId, venue.id);
    expect(defaite.defis[0].niveaux[0]).toMatchObject({ valeur: 2, gagne: false });
    expect(defaite.cartes.filter((c) => c.gagnee).map((c) => c.id)).toEqual([cartes[0], cartes[1], cartes[2], cartes[3], cartes[4]]);
    expect(await s.prisma.voltCarteGagnee.count({ where: { userId: clientId } })).toBe(5);
    await s.prisma.rewardsCreditCommande.update({ where: { jeton: credits[0].jeton }, data: { etat: 'CREDITEE' } });

    // Le club refait ses défis sans la carte 1 : le client la garde.
    await volt.reglerDefis(org.id, venue.id, adminId, [
      { nom: 'Nouveau défi', niveaux: [{ brique: 'COMMANDES_SAISON', seuil: 50, carteIds: [cartes[1]] }] },
    ]);
    const garde = await volt.maCollection(clientId, venue.id);
    expect(garde.cartes.filter((c) => c.gagnee)).toHaveLength(5);
  });

  it('la saisie du club est contrôlée, et un autre club ne voit ni ne touche rien', async () => {
    const { org, venue, cartes } = await lieu();
    const autre = await lieu();
    // Sept cartes dans un défi : refusé (6 au plus, décision de Rémi du 08/12).
    const { id: septieme } = await volt.creerCarte(org.id, venue.id, adminId, { nom: 'Joueur 7', rarete: 'COMMUNE' });
    await expect(
      volt.reglerDefis(org.id, venue.id, adminId, [
        {
          nom: 'Trop',
          niveaux: [
            { brique: 'COMMANDES_SAISON', seuil: 1, carteIds: cartes.slice(0, 3) },
            { brique: 'COMMANDES_SAISON', seuil: 2, carteIds: [...cartes.slice(3, 6), septieme] },
          ],
        },
      ]),
    ).rejects.toBeInstanceOf(BadRequestException);
    // Cinq missions, six cartes : accepté.
    const admin = await volt.reglerDefis(org.id, venue.id, adminId, [
      {
        nom: 'Le grand défi',
        niveaux: [1, 2, 3, 4, 5].map((seuil, i) => ({
          brique: 'COMMANDES_SAISON',
          seuil,
          carteIds: i === 0 ? cartes.slice(0, 2) : [cartes[i + 1]],
        })),
      },
    ]);
    expect(admin.defis[0].niveaux.map((n) => n.rang)).toEqual([1, 2, 3, 4, 5]);
    // Une carte d'un autre lieu : refusée.
    await expect(
      volt.reglerDefis(org.id, venue.id, adminId, [
        { nom: 'Volée', niveaux: [{ brique: 'COMMANDES_SAISON', seuil: 1, carteIds: [autre.cartes[0]] }] },
      ]),
    ).rejects.toBeInstanceOf(BadRequestException);

    // Le gérant d'un autre club : refusé partout.
    const intrus = await utilisateur('intrus');
    await s.prisma.organizationMember.create({ data: { userId: intrus, organizationId: autre.org.id, orgRole: 'ORG_ADMIN' } });
    await expect(volt.clubAdmin(org.id, venue.id, intrus)).rejects.toBeInstanceOf(ForbiddenException);
    await expect(volt.modifierCarte(autre.org.id, venue.id, intrus, cartes[0], { nom: 'X', rarete: 'RARE' })).rejects.toBeInstanceOf(
      NotFoundException,
    );
    await expect(volt.modifierCarte(autre.org.id, autre.venue.id, intrus, cartes[0], { nom: 'X', rarete: 'RARE' })).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect((await s.prisma.voltCarte.findUniqueOrThrow({ where: { id: cartes[0] } })).nom).toBe('Joueur 1');
  });

  it('les images du club (15/12/2026) : le fond de la collection et l’image de chaque défi', async () => {
    const { org, venue, cartes } = await lieu();
    const autre = await lieu();
    // Rien de posé : le client a un fond et des défis sans image (l'app garde le noir, le dégradé).
    await volt.reglerDefis(org.id, venue.id, adminId, [
      { nom: 'Sans image', niveaux: [{ brique: 'COMMANDES_SAISON', seuil: 1, carteIds: [cartes[0]] }] },
      {
        nom: 'Derby',
        imageUrl: 'https://images.exemple.fr/derby.jpg',
        niveaux: [{ brique: 'COMMANDES_SAISON', seuil: 2, carteIds: [cartes[1]] }],
      },
    ]);
    const clientId = await utilisateur('client');
    let vue = await volt.maCollection(clientId, venue.id);
    expect(vue.fondUrl).toBeNull();
    expect(vue.defis.map((d) => d.imageUrl)).toEqual([null, 'https://images.exemple.fr/derby.jpg']);

    // Le club pose son fond : le client et la console le lisent.
    expect(await volt.reglerFondCollection(org.id, venue.id, adminId, 'https://images.exemple.fr/stade.jpg')).toEqual({
      fondUrl: 'https://images.exemple.fr/stade.jpg',
    });
    vue = await volt.maCollection(clientId, venue.id);
    expect(vue.fondUrl).toBe('https://images.exemple.fr/stade.jpg');
    const admin = await volt.clubAdmin(org.id, venue.id, adminId);
    expect(admin.fondUrl).toBe('https://images.exemple.fr/stade.jpg');
    expect(admin.defis.map((d) => d.imageUrl)).toEqual([null, 'https://images.exemple.fr/derby.jpg']);
    // Un autre lieu n'en hérite pas.
    expect((await volt.maCollection(clientId, autre.venue.id)).fondUrl).toBeNull();

    // Une adresse non https : refusée, rien n'est remplacé.
    await expect(
      volt.reglerDefis(org.id, venue.id, adminId, [
        { nom: 'Piège', imageUrl: 'javascript:alert(1)', niveaux: [{ brique: 'COMMANDES_SAISON', seuil: 1, carteIds: [cartes[0]] }] },
      ]),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect((await volt.maCollection(clientId, venue.id)).defis).toHaveLength(2);

    // Le gérant d'un autre club ne touche pas au fond.
    const intrus = await utilisateur('intrus');
    await s.prisma.organizationMember.create({ data: { userId: intrus, organizationId: autre.org.id, orgRole: 'ORG_ADMIN' } });
    await expect(volt.reglerFondCollection(org.id, venue.id, intrus, 'https://pirate.exemple/x.jpg')).rejects.toBeInstanceOf(
      ForbiddenException,
    );
    await expect(volt.reglerFondCollection(autre.org.id, venue.id, intrus, 'https://pirate.exemple/x.jpg')).rejects.toThrow();

    // Le club le retire : retour au noir.
    await volt.reglerFondCollection(org.id, venue.id, adminId, null);
    expect((await volt.maCollection(clientId, venue.id)).fondUrl).toBeNull();
  });

  it('la revente crédite des Éclairs une seule fois, sans toucher aux blasons', async () => {
    const { org, venue, m1, cartes } = await lieu();
    await volt.reglerDefis(org.id, venue.id, adminId, [
      { nom: 'Premier pas', niveaux: [{ brique: 'COMMANDES_SAISON', seuil: 1, carteIds: [cartes[2]] }] },
    ]);
    const clientId = await utilisateur('client');
    await commander(clientId, venue.id, m1);
    await volt.maCollection(clientId, venue.id);

    // Le club ne reprend pas encore les cartes : refusé.
    await expect(volt.revendre(clientId, cartes[2])).rejects.toBeInstanceOf(BadRequestException);
    await volt.reglerRevente(org.id, venue.id, adminId, { commune: 10, rare: 40, legendaire: 150 });
    expect((await volt.maCollection(clientId, venue.id)).cartes.find((c) => c.id === cartes[2])?.valeurRevente).toBe(40);

    const avant = await recompenses.vueLieu(clientId, venue.id);
    const r = await volt.revendre(clientId, cartes[2]);
    expect(r).toEqual({ eclairs: 40, solde: 90 });
    await expect(volt.revendre(clientId, cartes[2])).rejects.toBeInstanceOf(ConflictException);
    const apres = await recompenses.vueLieu(clientId, venue.id);
    expect(apres.eclairs).toBe(90);
    expect(apres.gagnesSaison).toBe(avant.gagnesSaison);
    expect(apres.mouvements[0]).toMatchObject({ type: 'REVENTE_CARTE', eclairs: 40, motif: 'Joueur 3' });
    const vue = await volt.maCollection(clientId, venue.id);
    expect(vue.cartes.find((c) => c.id === cartes[2])).toMatchObject({ gagnee: false, revendue: true });

    // Une carte qu'il n'a pas : introuvable.
    await expect(volt.revendre(clientId, cartes[0])).rejects.toBeInstanceOf(NotFoundException);
  });

  it('une carte gagnée s’archive au lieu de disparaître ; la supprimer en base emporte ses exemplaires', async () => {
    const { org, venue, m1, cartes } = await lieu();
    await volt.reglerDefis(org.id, venue.id, adminId, [
      { nom: 'Premier pas', niveaux: [{ brique: 'COMMANDES_SAISON', seuil: 1, carteIds: [cartes[0]] }] },
    ]);
    const clientId = await utilisateur('client');
    await commander(clientId, venue.id, m1);
    await volt.maCollection(clientId, venue.id);

    expect(await volt.retirerCarte(org.id, venue.id, adminId, cartes[0])).toEqual({ archivee: true });
    expect(await volt.retirerCarte(org.id, venue.id, adminId, cartes[1])).toEqual({ archivee: false });
    // L'archivée reste dans son album, pas dans celui d'un autre.
    expect((await volt.maCollection(clientId, venue.id)).cartes.map((c) => c.id)).toContain(cartes[0]);
    const autreClient = await utilisateur('client2');
    expect((await volt.maCollection(autreClient, venue.id)).cartes.map((c) => c.id)).not.toContain(cartes[0]);

    // La suppression d'un club entier passe par la base : la carte emporte ses exemplaires gagnés.
    await s.prisma.voltCarte.delete({ where: { id: cartes[0] } });
    expect(await s.prisma.voltCarteGagnee.count({ where: { userId: clientId } })).toBe(0);
  });
});
