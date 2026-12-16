/**
 * LE TÉLÉPHONE DU COMPTOIR, EN BASE (16/12/2026, ADR-0030).
 *
 * Ce que seule une vraie base démontre : le QR « comptoir » de la console
 * autorise un téléphone 30 minutes, pas plus, et seulement pour SON lieu ;
 * le scan de la carte décompte d'un toucher — une fois, même appuyé deux fois
 * en même temps — mais une carte tapée ou un QR vieux de plus de 5 minutes ne
 * décompte rien ; un téléphone retiré ne peut plus rien ; les récompenses de
 * l'app se remettent aussi depuis ce téléphone.
 */
import { BadRequestException, ForbiddenException, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { RewardsService } from '../../src/modules/rewards/rewards.service';
import { RecompensesService } from '../../src/modules/rewards/recompenses.service';
import { ComptoirService } from '../../src/modules/rewards/comptoir.service';
import { saisonDe } from '../../src/modules/rewards/regles-rewards';
import { PALIERS_PROPOSES } from '../../src/modules/rewards/regles-recompenses';
import { monterServices, unique, creerOrganisationComplete } from './banc';

const url = process.env.DATABASE_URL_TEST;
const decrire = url ? describe : describe.skip;

decrire('VOLT : le téléphone du comptoir (base réelle)', () => {
  const s = url ? monterServices(url) : (null as never);
  const rewards = url ? new RewardsService(s.prisma) : (null as never);
  const recompenses = url ? new RecompensesService(s.prisma, rewards) : (null as never);
  const comptoir = url ? new ComptoirService(s.prisma, rewards, recompenses) : (null as never);
  let adminId: string;

  const utilisateur = async (prefixe: string, prenom?: string) =>
    (
      await s.prisma.user.create({
        data: { email: `${unique(prefixe)}@test.fr`, passwordHash: 'x', displayName: `${prenom ?? 'Jo'} Martin`, firstName: prenom ?? null },
      })
    ).id;

  /** Un lieu ouvert aux paliers proposés, un client avec `eclairs` Éclairs, un téléphone autorisé. */
  const preparer = async (eclairs: number) => {
    const { org, venue } = await creerOrganisationComplete(s.prisma, unique('cpt'), adminId);
    await rewards.reglerProgramme(org.id, venue.id, adminId, { ouvert: true });
    const reglage = await recompenses.reglerPaliers(org.id, venue.id, adminId, PALIERS_PROPOSES);
    const clientId = await utilisateur('client', 'Léo');
    const portefeuille = await s.prisma.rewardsPortefeuille.create({
      data: { userId: clientId, venueId: venue.id, saison: saisonDe(new Date()), eclairs },
    });
    const qr = await comptoir.ouvrirAppairage(org.id, venue.id, adminId);
    const code = new URL(qr.url).searchParams.get('c')!;
    const { jeton } = await comptoir.appairer(code, 'Buvette Nord');
    const produit = (seuil: number, i = 0) => reglage.paliers.find((p) => p.eclairs === seuil)!.produits[i];
    return { org, venue, clientId, portefeuille, jeton, code, produit };
  };

  /** Ce que l'appareil photo lit sur la carte du client. */
  const scan = async (clientId: string) => {
    const q = new URL((await recompenses.maCarte(clientId)).qr);
    return { code: q.searchParams.get('code')!, t: Number(q.searchParams.get('t')), s: q.searchParams.get('s')! };
  };

  const solde = async (id: string) => (await s.prisma.rewardsPortefeuille.findUniqueOrThrow({ where: { id } })).eclairs;
  const cle = () => unique('cle').replace(/[^\w-]/g, '').padEnd(16, 'x');

  beforeAll(async () => {
    adminId = await utilisateur('admin');
  });

  afterAll(async () => {
    await s.prisma.$disconnect();
  });

  it('le QR comptoir autorise un téléphone 30 minutes ; la base ne garde que des empreintes', async () => {
    const { org, venue, jeton, code } = await preparer(0);
    expect(await comptoir.moi(jeton)).toEqual({ nom: 'Buvette Nord', lieu: venue.name });

    const ligne = await s.prisma.rewardsComptoir.findFirstOrThrow({ where: { venueId: venue.id } });
    expect(ligne.jetonHash).not.toBe(jeton);
    const programme = await s.prisma.rewardsProgramme.findUniqueOrThrow({ where: { venueId: venue.id } });
    expect(programme.appairageHash).not.toBe(code);

    // Le même QR autorise un second téléphone tant qu'il vaut ; plus après 30 minutes.
    await comptoir.appairer(code, 'Buvette Sud');
    await expect(comptoir.appairer(code, 'Trop tard', new Date(Date.now() + 31 * 60_000))).rejects.toBeInstanceOf(ForbiddenException);
    await expect(comptoir.appairer('x'.repeat(43), 'Inventé')).rejects.toBeInstanceOf(ForbiddenException);
    await expect(comptoir.appairer(code, '   ')).rejects.toBeInstanceOf(BadRequestException);

    const liste = await comptoir.comptoirsAdmin(org.id, venue.id, adminId);
    expect(liste.comptoirs.map((c) => c.nom)).toEqual(['Buvette Nord', 'Buvette Sud']);
    expect(liste.appairageExpireLe).not.toBeNull();

    // Masqué dans la console : il ne vaut plus rien.
    expect((await comptoir.fermerAppairage(org.id, venue.id, adminId)).appairageExpireLe).toBeNull();
    await expect(comptoir.appairer(code, 'Après')).rejects.toBeInstanceOf(ForbiddenException);

    // Seul un gérant DU club règle ses téléphones.
    const curieux = await utilisateur('curieux');
    await expect(comptoir.ouvrirAppairage(org.id, venue.id, curieux)).rejects.toBeInstanceOf(ForbiddenException);
    await expect(comptoir.comptoirsAdmin(org.id, venue.id, curieux)).rejects.toBeInstanceOf(ForbiddenException);

    // Retiré : il ne peut plus rien.
    await comptoir.retirerComptoir(org.id, venue.id, adminId, ligne.id);
    await expect(comptoir.moi(jeton)).rejects.toBeInstanceOf(UnauthorizedException);
    await expect(comptoir.moi(undefined)).rejects.toBeInstanceOf(UnauthorizedException);
    expect((await comptoir.comptoirsAdmin(org.id, venue.id, adminId)).comptoirs.map((c) => c.nom)).toEqual(['Buvette Sud']);
  });

  it('la carte scannée décompte d’un toucher, une seule fois même appuyé deux fois ; tapée, elle se lit seulement', async () => {
    const { venue, clientId, portefeuille, jeton, produit } = await preparer(560);
    const carte = await scan(clientId);

    const lue = await comptoir.lireCarte(jeton, carte);
    expect(lue).toMatchObject({ client: 'Léo', lieu: venue.name, eclairs: 560, disponible: 560, peutDecompter: true, enCours: null });
    expect(lue.paliers.filter((p) => p.accessible).map((p) => p.eclairs)).toEqual([200, 300, 400, 500]);
    expect(JSON.stringify(lue)).not.toContain('secret');

    // Tapée à la main (ou QR sans preuve) : lecture seule.
    expect((await comptoir.lireCarte(jeton, { code: carte.code })).peutDecompter).toBe(false);
    await expect(
      comptoir.decompterCarte(jeton, { ...carte, s: 'faux', produitId: produit(300).id, cle: cle() }),
    ).rejects.toBeInstanceOf(BadRequestException);

    const k = cle();
    const [a, b] = await Promise.allSettled([
      comptoir.decompterCarte(jeton, { ...carte, produitId: produit(300).id, cle: k }),
      comptoir.decompterCarte(jeton, { ...carte, produitId: produit(300).id, cle: k }),
    ]);
    expect([a.status, b.status]).toEqual(['fulfilled', 'fulfilled']);
    expect((a as PromiseFulfilledResult<{ soldeApres: number }>).value).toMatchObject({ produitNom: 'Soda', eclairs: 300, soldeApres: 260, client: 'Léo' });
    expect(await solde(portefeuille.id)).toBe(260);
    const mouvements = await s.prisma.rewardsMouvement.findMany({ where: { portefeuilleId: portefeuille.id } });
    expect(mouvements.map((m) => [m.type, m.eclairs, m.soldeApres, m.motif])).toEqual([['DEPENSE', -300, 260, 'Soda']]);
    const remise = await s.prisma.rewardsUtilisation.findFirstOrThrow({ where: { portefeuilleId: portefeuille.id } });
    expect(remise).toMatchObject({ etat: 'REMISE', remiseParId: null });
    expect(remise.remiseParComptoirId).not.toBeNull();

    // Plus assez : refusé, rien de débité.
    await expect(comptoir.decompterCarte(jeton, { ...carte, produitId: produit(300).id, cle: cle() })).rejects.toThrow('Il manque 40 Éclairs');
    // Un QR de plus de 5 minutes ne décompte plus.
    await expect(
      comptoir.decompterCarte(jeton, { ...carte, produitId: produit(200).id, cle: cle() }, new Date(Date.now() + 6 * 60_000)),
    ).rejects.toThrow('expiré');
    expect(await solde(portefeuille.id)).toBe(260);
  });

  it('un téléphone ne vaut que pour son lieu ; ce qui est mis de côté dans l’app compte', async () => {
    const a = await preparer(500);
    const b = await preparer(0);
    const carte = await scan(a.clientId);

    // Le téléphone du lieu B voit le client avec 0 Éclair ici, et ne touche pas aux produits de A.
    expect(await comptoir.lireCarte(b.jeton, carte)).toMatchObject({ lieu: b.venue.name, eclairs: 0, disponible: 0 });
    await expect(comptoir.decompterCarte(b.jeton, { ...carte, produitId: a.produit(200).id, cle: cle() })).rejects.toBeInstanceOf(NotFoundException);

    // Le client a demandé une récompense dans l'app : ses 400 Éclairs sont de côté.
    const u = await recompenses.utiliser(a.clientId, a.venue.id, a.produit(400).id);
    expect(await comptoir.lireCarte(a.jeton, carte)).toMatchObject({ disponible: 100, enCours: { id: u.id, produitNom: u.produitNom } });
    await expect(comptoir.decompterCarte(a.jeton, { ...carte, produitId: a.produit(200).id, cle: cle() })).rejects.toThrow('Il manque 100 Éclairs');

    // Le téléphone de B ne lit ni ne remet la récompense de A.
    const q = new URL(u.qr!);
    const saisie = { u: u.id, t: Number(q.searchParams.get('t')), s: q.searchParams.get('s')! };
    await expect(comptoir.lireRecompense(b.jeton, saisie)).rejects.toBeInstanceOf(ForbiddenException);
    await expect(comptoir.remettreRecompense(b.jeton, u.id)).rejects.toBeInstanceOf(ForbiddenException);

    // Celui de A la lit (scannée ou tapée) et la remet : débitée une fois.
    expect(await comptoir.lireRecompense(a.jeton, saisie)).toMatchObject({ etat: 'ACTIVE', client: 'Léo' });
    expect((await comptoir.lireRecompense(a.jeton, { code: u.codeCourt! })).id).toBe(u.id);
    expect(await comptoir.remettreRecompense(a.jeton, u.id)).toMatchObject({ etat: 'REMISE' });
    expect(await solde(a.portefeuille.id)).toBe(100);
    const remise = await s.prisma.rewardsUtilisation.findUniqueOrThrow({ where: { id: u.id } });
    expect(remise.remiseParComptoirId).not.toBeNull();

    // Un refus rend les Éclairs.
    const v = await recompenses.utiliser(a.clientId, a.venue.id, a.produit(200).id).catch((e: unknown) => e);
    expect(v).toBeInstanceOf(BadRequestException); // 100 < 200 : rien à demander
  });

  it('refuser depuis le comptoir rend les Éclairs', async () => {
    const { venue, clientId, portefeuille, jeton, produit } = await preparer(300);
    const u = await recompenses.utiliser(clientId, venue.id, produit(200).id);
    expect(await comptoir.refuserRecompense(jeton, u.id, 'Plus de soda')).toMatchObject({ etat: 'REFUSEE', motif: 'Plus de soda' });
    expect(await solde(portefeuille.id)).toBe(300);
    expect((await recompenses.vueLieu(clientId, venue.id)).disponible).toBe(300);
  });
});
