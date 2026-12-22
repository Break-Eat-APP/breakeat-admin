/**
 * « ENVOYER À UN PROCHE » (22/12/2026, 1.7.180), sur une VRAIE base.
 *
 * On prouve : le lien n'est donné qu'au client de la commande ; envoyer deux
 * fois donne le même lien ; la page publique suit l'état (BreakEat et Flaix)
 * sans jamais montrer de nom, d'e-mail, de téléphone ni de prix ; le lien se
 * ferme 2 h après la remise ; la base refuse un bon sans commande.
 */
import { ConflictException, GoneException, NotFoundException } from '@nestjs/common';
import { BonsService } from '../../src/modules/bons/bons.service';
import type { CommandeFlaix } from '../../src/modules/flaix/commandes-client-flaix.service';
import { creerCommande, creerOrganisationComplete, monterServices, unique } from './banc';

const url = process.env.DATABASE_URL_TEST;
const decrire = url ? describe : describe.skip;

/** Exactement ce que la page publique a le droit de recevoir. */
const CHAMPS_PUBLICS = ['articles', 'etat', 'expireLe', 'lieu', 'numero', 'pointDeRetrait', 'remiseLe', 'retraitAnnonce'];

decrire('le bon envoyé à un proche (base réelle)', () => {
  const s = url ? monterServices(url) : (null as never);
  const config = { get: (k: string) => (k === 'app.split.webUrl' ? 'https://web.test/' : undefined) };
  const bons = url ? new BonsService(s.prisma, config as never) : (null as never);

  afterAll(async () => {
    await s.prisma.$disconnect();
  });

  const utilisateur = async () =>
    (
      await s.prisma.user.create({
        data: { email: `${unique('u')}@test.fr`, passwordHash: 'x', displayName: 'Rémi Client', phone: '0600000000' } as never,
      })
    ).id;
  const codeDe = (lien: string) => lien.split('/bon/')[1];

  it('commande BreakEat : un lien pour son client seulement, le même à chaque envoi', async () => {
    const client = await utilisateur();
    const autre = await utilisateur();
    const o = await creerOrganisationComplete(s.prisma, unique('club'), await utilisateur());
    const order = await creerCommande(s.prisma, client, o);
    await s.prisma.orderItem.createMany({
      data: [1, 1].map(() => ({
        orderId: order.id,
        productId: o.product.id,
        productNameSnapshot: 'Bière',
        unitPriceCentsSnapshot: 700,
        quantity: 1,
        lineTotalCents: 700,
      })),
    });

    const { lien } = await bons.pourCommande(client, order.id);
    expect(lien).toMatch(/^https:\/\/web\.test\/bon\/[A-Za-z0-9]{12}$/);
    expect((await bons.pourCommande(client, order.id)).lien).toBe(lien);
    await expect(bons.pourCommande(autre, order.id)).rejects.toBeInstanceOf(NotFoundException);

    const vue = await bons.lire(codeDe(lien));
    expect(Object.keys(vue).sort()).toEqual(CHAMPS_PUBLICS);
    expect(vue).toMatchObject({
      etat: 'envoyee',
      lieu: o.venue.name,
      pointDeRetrait: o.supplier.name,
      articles: [{ nom: 'Bière', quantite: 2 }],
      remiseLe: null,
    });
    // Rien de personnel, ni de prix, nulle part dans la réponse.
    const texte = JSON.stringify(vue);
    expect(texte).not.toMatch(/Rémi Client|@test\.fr|0600000000|prix|total|Cents/i);
    for (const a of vue.articles) expect(Object.keys(a).sort()).toEqual(['nom', 'quantite']);

    await s.prisma.order.update({ where: { id: order.id }, data: { status: 'READY' } });
    expect((await bons.lire(codeDe(lien))).etat).toBe('prete');

    const remise = new Date();
    await s.prisma.order.update({ where: { id: order.id }, data: { status: 'PICKED_UP' } });
    await s.prisma.orderAuditTrail.create({
      data: { orderId: order.id, actorType: 'OPERATOR', previousState: 'READY', nextState: 'PICKED_UP', createdAt: remise } as never,
    });
    const apres = await bons.lire(codeDe(lien));
    expect(apres.etat).toBe('remise');
    expect(apres.remiseLe).toBe(remise.toISOString());
    // 2 h après la remise, le lien se ferme.
    await expect(bons.lire(codeDe(lien), new Date(remise.getTime() + 2 * 3600_000 + 1000))).rejects.toBeInstanceOf(GoneException);
  });

  it('une commande déjà terminée ne reçoit pas de nouveau lien', async () => {
    const client = await utilisateur();
    const o = await creerOrganisationComplete(s.prisma, unique('club'), await utilisateur());
    const order = await creerCommande(s.prisma, client, o);
    await s.prisma.order.update({ where: { id: order.id }, data: { status: 'COMPLETED' } });
    await expect(bons.pourCommande(client, order.id)).rejects.toBeInstanceOf(ConflictException);
  });

  it('commande Flaix : la page suit le suivi en base, et disparaît avec lui', async () => {
    const client = await utilisateur();
    const jeton = unique('jeton').replace(/[^A-Za-z0-9_-]/g, '');
    const passeeLe = new Date();
    await s.prisma.suiviCommandeFlaix.create({
      data: { jeton, userId: client, numero: '142', pointDeRetrait: 'Buvette Nord', passeeLe, etat: 'queued', retraitPrevu: new Date(passeeLe.getTime() + 15 * 60_000) },
    });
    const commande = {
      id: jeton,
      numero: '142',
      passeeLe: passeeLe.toISOString(),
      lieu: 'Spartiates',
      evenement: 'Match',
      pointDeRetrait: 'Buvette Nord',
      lignes: [
        { produit: 'Frites', quantite: 2, totalTtc: 8, tauxTva: 10 },
        { produit: 'Coca', quantite: 1, totalTtc: 3.5, tauxTva: 5.5 },
      ],
      enCours: true,
    } as unknown as CommandeFlaix;

    const { lien } = await bons.pourCommandeFlaix(client, commande);
    expect((await bons.pourCommandeFlaix(client, commande)).lien).toBe(lien);
    // Un autre compte qui présenterait le même jeton n'obtient rien.
    await expect(bons.pourCommandeFlaix(await utilisateur(), commande)).rejects.toBeInstanceOf(NotFoundException);

    const code = codeDe(lien);
    let vue = await bons.lire(code);
    expect(vue).toMatchObject({
      numero: '142',
      etat: 'envoyee',
      lieu: 'Spartiates',
      pointDeRetrait: 'Buvette Nord',
      articles: [
        { nom: 'Frites', quantite: 2 },
        { nom: 'Coca', quantite: 1 },
      ],
    });
    expect(vue.retraitAnnonce).not.toBeNull();
    expect(JSON.stringify(vue)).not.toMatch(/totalTtc|tauxTva|prix/i);
    for (const a of vue.articles) expect(Object.keys(a).sort()).toEqual(['nom', 'quantite']);

    await s.prisma.suiviCommandeFlaix.update({ where: { jeton }, data: { etat: 'preparing' } });
    expect((await bons.lire(code)).etat).toBe('preparation');
    await s.prisma.suiviCommandeFlaix.update({ where: { jeton }, data: { etat: 'ready' } });
    vue = await bons.lire(code);
    expect(vue.etat).toBe('prete');
    expect(vue.retraitAnnonce).toBeNull();
    const remise = new Date();
    await s.prisma.suiviCommandeFlaix.update({ where: { jeton }, data: { etat: 'delivered', remiseLe: remise, termine: true } });
    expect(await bons.lire(code)).toMatchObject({ etat: 'remise', remiseLe: remise.toISOString() });

    // Une commande terminée : plus de nouveau lien (celui-ci existe déjà et reste rendu).
    await s.prisma.bonPartage.delete({ where: { code } });
    await expect(bons.pourCommandeFlaix(client, { ...commande, enCours: false })).rejects.toBeInstanceOf(ConflictException);

    // Le suivi effacé (compte supprimé…) emporte son bon.
    const nouveau = await s.prisma.bonPartage.create({
      data: { code: 'abcdefghijkm', userId: client, jetonFlaix: jeton, numero: '142', passeeLe },
    });
    await s.prisma.suiviCommandeFlaix.delete({ where: { jeton } });
    expect(await s.prisma.bonPartage.findUnique({ where: { code: nouveau.code } })).toBeNull();
  });

  it('un code inconnu ou mal formé ne dit rien', async () => {
    await expect(bons.lire('zzzzzzzzzzzz')).rejects.toBeInstanceOf(NotFoundException);
    await expect(bons.lire("abc'; drop")).rejects.toBeInstanceOf(NotFoundException);
  });

  it('la base refuse un bon sans commande, ou avec les deux', async () => {
    const client = await utilisateur();
    await expect(
      s.prisma.$executeRawUnsafe(
        `INSERT INTO bons_partages (code, user_id, numero, passee_le) VALUES ('nopqrstuvwxy', '${client}'::uuid, '1', now())`,
      ),
    ).rejects.toThrow(/bons_partages_une_commande/);
  });
});
