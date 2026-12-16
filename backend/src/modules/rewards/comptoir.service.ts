import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { RewardsService } from './rewards.service';
import { RecompensesService } from './recompenses.service';
import { saisonDe } from './regles-rewards';
import {
  DUREE_APPAIRAGE_MS,
  FENETRES_DEBIT_CARTE,
  adresseAppairage,
  codeMembreAffiche,
  codeMembreValide,
  empreinte,
  nomComptoir,
  normaliserCode,
  nouveauCodeCourt,
  nouveauJeton,
  nouveauSecret,
  prenomPourComptoir,
  prochainPalier,
  verifierPreuve,
} from './regles-recompenses';

const OPERATEUR_PAR_DEFAUT = 'https://breakeat-operator.vercel.app';
function baseOperateur(): string {
  return (process.env.OPERATOR_WEB_URL || OPERATEUR_PAR_DEFAUT).replace(/\/+$/, '');
}

/** On n'écrit « dernier usage » qu'une fois par minute : un service de match fait des centaines de scans. */
const USAGE_ECRIT_TOUTES_MS = 60_000;

const NON_AUTORISE = 'Ce téléphone n’est pas autorisé au comptoir : demande au club d’afficher le QR comptoir dans la console.';

/**
 * LE TÉLÉPHONE DU COMPTOIR (16/12/2026, décision de Rémi, ADR-0030).
 *
 * Les équipes des buvettes travaillent dans Flaix, sans compte BreakEat. Le
 * club montre un QR « comptoir » dans sa console (valable 30 minutes) ; un
 * téléphone qui le scanne reçoit un JETON, gardé dans son navigateur, qui
 * l'autorise pour CE LIEU seulement, et pour rien d'autre que les Éclairs :
 *
 *   • lire une carte VOLT, et décompter d'un toucher le produit que le client
 *     demande — seulement si la carte a été SCANNÉE (QR tournant, 30 s) :
 *     tapée à la main, elle ne fait que lire ;
 *   • lire, remettre ou refuser une récompense demandée dans l'app.
 *
 * La base ne garde que l'EMPREINTE du jeton et du QR comptoir. Le club peut
 * retirer un téléphone à tout moment : il ne peut alors plus rien.
 * C'est toujours la buvette qui décompte, jamais le client (le QR du client
 * ouvert sur un téléphone non autorisé ne montre aucun bouton).
 */
@Injectable()
export class ComptoirService {
  private readonly logger = new Logger(ComptoirService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly rewards: RewardsService,
    private readonly recompenses: RecompensesService,
  ) {}

  // ── La console du club ───────────────────────────────────────────────

  async comptoirsAdmin(organizationId: string, venueId: string, userId: string, maintenant: Date = new Date()) {
    await this.rewards.lieuDuClub(organizationId, venueId, userId);
    const [comptoirs, programme] = await Promise.all([
      this.prisma.rewardsComptoir.findMany({
        where: { venueId, retireLe: null },
        orderBy: { createdAt: 'asc' },
        select: { id: true, nom: true, createdAt: true, dernierUsageLe: true },
      }),
      this.prisma.rewardsProgramme.findUnique({ where: { venueId }, select: { appairageExpireLe: true } }),
    ]);
    const ouvert = programme?.appairageExpireLe && programme.appairageExpireLe > maintenant ? programme.appairageExpireLe : null;
    return {
      comptoirs: comptoirs.map((c) => ({
        id: c.id,
        nom: c.nom,
        autoriseLe: c.createdAt.toISOString(),
        dernierUsageLe: c.dernierUsageLe?.toISOString() ?? null,
      })),
      appairageExpireLe: ouvert?.toISOString() ?? null,
    };
  }

  /**
   * Un nouveau QR « comptoir » : l'ancien ne vaut plus rien. Le code n'est
   * rendu qu'ici, une fois ; la base n'en garde que l'empreinte.
   */
  async ouvrirAppairage(organizationId: string, venueId: string, userId: string, maintenant: Date = new Date()) {
    await this.rewards.lieuDuClub(organizationId, venueId, userId);
    const code = nouveauJeton();
    const expireLe = new Date(maintenant.getTime() + DUREE_APPAIRAGE_MS);
    await this.prisma.rewardsProgramme.upsert({
      where: { venueId },
      create: { venueId, appairageHash: empreinte(code), appairageExpireLe: expireLe },
      update: { appairageHash: empreinte(code), appairageExpireLe: expireLe },
    });
    this.logger.log(`VOLT : QR comptoir ouvert pour le lieu ${venueId} (30 min)`);
    return { url: adresseAppairage(baseOperateur(), code), expireLe: expireLe.toISOString() };
  }

  /** « Masquer le QR » : plus aucun téléphone ne peut s'en servir. */
  async fermerAppairage(organizationId: string, venueId: string, userId: string) {
    await this.rewards.lieuDuClub(organizationId, venueId, userId);
    await this.prisma.rewardsProgramme.updateMany({
      where: { venueId },
      data: { appairageHash: null, appairageExpireLe: null },
    });
    return this.comptoirsAdmin(organizationId, venueId, userId);
  }

  async retirerComptoir(organizationId: string, venueId: string, userId: string, comptoirId: string, maintenant: Date = new Date()) {
    await this.rewards.lieuDuClub(organizationId, venueId, userId);
    const r = await this.prisma.rewardsComptoir.updateMany({
      where: { id: comptoirId, venueId, retireLe: null },
      data: { retireLe: maintenant },
    });
    if (r.count === 0) throw new NotFoundException('Téléphone introuvable');
    this.logger.log(`VOLT : téléphone du comptoir retiré, lieu ${venueId}`);
    return this.comptoirsAdmin(organizationId, venueId, userId, maintenant);
  }

  // ── Le téléphone ─────────────────────────────────────────────────────

  /** Le téléphone a scanné le QR « comptoir » : il reçoit son jeton. */
  async appairer(code: string, nomSaisi: string, maintenant: Date = new Date()) {
    const nom = nomComptoir(nomSaisi);
    if (!nom) throw new BadRequestException('Donne un nom à ce téléphone, par exemple « Buvette Nord ».');
    const programme = await this.prisma.rewardsProgramme.findFirst({
      where: { appairageHash: empreinte(code) },
      select: { venueId: true, appairageExpireLe: true, venue: { select: { name: true } } },
    });
    if (!programme || !programme.appairageExpireLe || programme.appairageExpireLe <= maintenant) {
      throw new ForbiddenException('Ce QR comptoir n’est plus valable : demande au club d’en afficher un nouveau dans la console.');
    }
    const jeton = nouveauJeton();
    await this.prisma.rewardsComptoir.create({
      data: { venueId: programme.venueId, nom, jetonHash: empreinte(jeton), dernierUsageLe: maintenant },
    });
    this.logger.log(`VOLT : téléphone du comptoir autorisé, lieu ${programme.venueId}`);
    return { jeton, nom, lieu: programme.venue.name };
  }

  private async comptoirDuJeton(jeton: string | undefined, maintenant: Date) {
    if (!jeton || jeton.length < 20 || jeton.length > 100) throw new UnauthorizedException(NON_AUTORISE);
    const c = await this.prisma.rewardsComptoir.findUnique({
      where: { jetonHash: empreinte(jeton) },
      select: { id: true, nom: true, venueId: true, retireLe: true, dernierUsageLe: true, venue: { select: { name: true } } },
    });
    if (!c || c.retireLe) throw new UnauthorizedException(NON_AUTORISE);
    if (!c.dernierUsageLe || maintenant.getTime() - c.dernierUsageLe.getTime() > USAGE_ECRIT_TOUTES_MS) {
      await this.prisma.rewardsComptoir.update({ where: { id: c.id }, data: { dernierUsageLe: maintenant } });
    }
    return c;
  }

  async moi(jeton: string | undefined, maintenant: Date = new Date()) {
    const c = await this.comptoirDuJeton(jeton, maintenant);
    return { nom: c.nom, lieu: c.venue.name };
  }

  /**
   * La carte VOLT au comptoir : le prénom, le solde DANS CE LIEU, les paliers
   * et leurs produits. `peutDecompter` : la carte a été scannée (QR frais) ;
   * tapée à la main, elle se lit seulement.
   */
  async lireCarte(
    jeton: string | undefined,
    saisie: { code: string; t?: number; s?: string },
    maintenant: Date = new Date(),
  ) {
    const comptoir = await this.comptoirDuJeton(jeton, maintenant);
    const { client, code, peutDecompter } = await this.clientDeLaCarte(saisie, maintenant, undefined);
    const programme = await this.prisma.rewardsProgramme.findUnique({
      where: { venueId: comptoir.venueId },
      select: {
        ouvertLe: true,
        paliers: {
          orderBy: { eclairs: 'asc' },
          select: {
            eclairs: true,
            nom: true,
            couleur: true,
            produits: { orderBy: { ordre: 'asc' }, select: { id: true, nom: true, imageUrl: true } },
          },
        },
      },
    });
    const ouvert = !!programme?.ouvertLe;
    const saison = saisonDe(maintenant);
    const portefeuille = await this.prisma.rewardsPortefeuille.findUnique({
      where: { userId_venueId_saison: { userId: client.id, venueId: comptoir.venueId, saison } },
      select: { eclairs: true },
    });
    const enCours = await this.prisma.rewardsUtilisation.findFirst({
      where: { etat: 'ACTIVE', expireLe: { gt: maintenant }, portefeuille: { userId: client.id, venueId: comptoir.venueId, saison } },
      select: { id: true, produitNom: true, eclairs: true, expireLe: true },
    });
    const solde = portefeuille?.eclairs ?? 0;
    const disponible = Math.max(0, solde - (enCours?.eclairs ?? 0));
    const paliers = ouvert ? (programme?.paliers ?? []) : [];
    const suivant = prochainPalier(paliers, disponible);
    return {
      client: prenomPourComptoir(client.displayName, client.firstName),
      code: codeMembreAffiche(code),
      lieu: comptoir.venue.name,
      programmeOuvert: ouvert,
      eclairs: solde,
      disponible,
      peutDecompter: peutDecompter && ouvert,
      paliers: paliers.map((p) => ({
        eclairs: p.eclairs,
        nom: p.nom,
        couleur: p.couleur,
        accessible: p.eclairs <= disponible,
        produits: p.produits,
      })),
      prochain: suivant ? { nom: suivant.palier.nom, manque: suivant.manque } : null,
      enCours: enCours
        ? { id: enCours.id, produitNom: enCours.produitNom, eclairs: enCours.eclairs, expireLe: enCours.expireLe.toISOString() }
        : null,
    };
  }

  private async clientDeLaCarte(saisie: { code: string; t?: number; s?: string }, maintenant: Date, fenetres: number | undefined) {
    const code = codeMembreValide(saisie.code);
    if (!code) throw new BadRequestException('Carte VOLT illisible : scanne le QR code ou tape les 9 caractères.');
    const client = await this.prisma.user.findUnique({
      where: { codeMembre: code },
      select: { id: true, displayName: true, firstName: true, isActive: true, carteSecret: true },
    });
    if (!client || !client.isActive) throw new NotFoundException('Aucune carte VOLT avec ce code.');
    const peutDecompter =
      !!client.carteSecret &&
      typeof saisie.t === 'number' &&
      typeof saisie.s === 'string' &&
      verifierPreuve(client.carteSecret, code, saisie.t, saisie.s, maintenant.getTime(), fenetres);
    return { client, code, peutDecompter };
  }

  /**
   * UN TOUCHER : le produit est donné, ses Éclairs sont décomptés. La carte
   * doit avoir été scannée il y a moins de 5 minutes ; la clé tirée par la
   * page fait qu'un double appui (ou un réseau qui rejoue) ne débite qu'une
   * fois. Même transaction que « Remettre » : récompense écrite REMISE,
   * débit conditionnel du portefeuille, mouvement DEPENSE.
   */
  async decompterCarte(
    jeton: string | undefined,
    saisie: { code: string; t: number; s: string; produitId: string; cle: string },
    maintenant: Date = new Date(),
  ) {
    const comptoir = await this.comptoirDuJeton(jeton, maintenant);
    const deja = await this.dejaDecompte(saisie.cle, comptoir.id);
    if (deja) return deja;
    const { client, peutDecompter } = await this.clientDeLaCarte(saisie, maintenant, FENETRES_DEBIT_CARTE);
    if (!peutDecompter) throw new BadRequestException('Le QR de la carte a expiré : scanne-la à nouveau.');
    const produit = await this.prisma.rewardsProduit.findUnique({
      where: { id: saisie.produitId },
      select: {
        id: true,
        nom: true,
        palier: { select: { id: true, nom: true, eclairs: true, programme: { select: { venueId: true, ouvertLe: true } } } },
      },
    });
    if (!produit || produit.palier.programme.venueId !== comptoir.venueId) {
      throw new NotFoundException('Ce produit n’est plus proposé : scanne la carte à nouveau.');
    }
    if (!produit.palier.programme.ouvertLe) throw new BadRequestException('Le programme VOLT de ce lieu est fermé.');
    const cout = produit.palier.eclairs;
    const saison = saisonDe(maintenant);

    try {
      const resultat = await this.prisma.$transaction(async (tx) => {
        const portefeuille = await tx.rewardsPortefeuille.findUnique({
          where: { userId_venueId_saison: { userId: client.id, venueId: comptoir.venueId, saison } },
          select: { id: true },
        });
        if (!portefeuille) throw new BadRequestException(`Il manque ${cout} Éclairs pour ce produit.`);
        // Deux toucher simultanés (deux téléphones) : le second attend ici.
        const [verrou] = await tx.$queryRaw<{ eclairs: number }[]>`
          SELECT eclairs FROM rewards_portefeuilles WHERE id = ${portefeuille.id}::uuid FOR UPDATE`;
        // Le même toucher est passé pendant qu'on attendait le verrou : rien de plus.
        if (await tx.rewardsUtilisation.findUnique({ where: { cleComptoir: saisie.cle }, select: { id: true } })) return null;
        await tx.rewardsUtilisation.updateMany({
          where: { portefeuilleId: portefeuille.id, etat: 'ACTIVE', expireLe: { lte: maintenant } },
          data: { etat: 'EXPIREE' },
        });
        const enCours = await tx.rewardsUtilisation.findFirst({
          where: { portefeuilleId: portefeuille.id, etat: 'ACTIVE' },
          select: { eclairs: true },
        });
        const disponible = (verrou?.eclairs ?? 0) - (enCours?.eclairs ?? 0);
        if (disponible < cout) throw new BadRequestException(`Il manque ${cout - Math.max(0, disponible)} Éclairs pour ce produit.`);
        const u = await tx.rewardsUtilisation.create({
          data: {
            portefeuilleId: portefeuille.id,
            venueId: comptoir.venueId,
            palierId: produit.palier.id,
            produitId: produit.id,
            produitNom: produit.nom,
            palierNom: produit.palier.nom,
            eclairs: cout,
            etat: 'REMISE',
            secret: nouveauSecret(),
            codeCourt: nouveauCodeCourt(),
            expireLe: maintenant,
            remiseLe: maintenant,
            remiseParComptoirId: comptoir.id,
            cleComptoir: saisie.cle,
          },
        });
        const debit = await tx.rewardsPortefeuille.updateMany({
          where: { id: portefeuille.id, eclairs: { gte: cout } },
          data: { eclairs: { decrement: cout } },
        });
        if (debit.count !== 1) throw new ConflictException(`Il manque des Éclairs pour ce produit.`);
        const p = await tx.rewardsPortefeuille.findUniqueOrThrow({ where: { id: portefeuille.id }, select: { eclairs: true } });
        await tx.rewardsMouvement.create({
          data: {
            portefeuilleId: portefeuille.id,
            type: 'DEPENSE',
            eclairs: -cout,
            soldeApres: p.eclairs,
            motif: produit.nom,
            utilisationId: u.id,
          },
        });
        return { u, soldeApres: p.eclairs };
      });
      if (!resultat) {
        const retrouve = await this.dejaDecompte(saisie.cle, comptoir.id);
        if (retrouve) return retrouve;
        throw new ConflictException('Scanne la carte à nouveau.');
      }
      this.logger.log(`VOLT : décompté au comptoir (${produit.nom}, −${cout} Éclairs), lieu ${comptoir.venueId}`);
      return {
        produitNom: produit.nom,
        eclairs: cout,
        soldeApres: resultat.soldeApres,
        client: prenomPourComptoir(client.displayName, client.firstName),
        remiseLe: maintenant.toISOString(),
      };
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
        const retrouve = await this.dejaDecompte(saisie.cle, comptoir.id);
        if (retrouve) return retrouve;
      }
      throw e;
    }
  }

  /** Le même toucher, déjà passé : on rend ce qu'il a fait, sans débiter de nouveau. */
  private async dejaDecompte(cle: string, comptoirId: string) {
    const u = await this.prisma.rewardsUtilisation.findUnique({
      where: { cleComptoir: cle },
      select: {
        produitNom: true,
        eclairs: true,
        remiseLe: true,
        remiseParComptoirId: true,
        mouvement: { select: { soldeApres: true } },
        portefeuille: { select: { user: { select: { displayName: true, firstName: true } } } },
      },
    });
    if (!u) return null;
    if (u.remiseParComptoirId !== comptoirId) throw new ConflictException('Scanne la carte à nouveau.');
    return {
      produitNom: u.produitNom,
      eclairs: u.eclairs,
      soldeApres: u.mouvement?.soldeApres ?? 0,
      client: prenomPourComptoir(u.portefeuille.user.displayName, u.portefeuille.user.firstName),
      remiseLe: u.remiseLe?.toISOString() ?? null,
    };
  }

  // ── Les récompenses demandées dans l'app (« Utiliser ») ──────────────

  private async recompenseDuLieu(comptoir: { venueId: string }, id: string) {
    const lue = await this.recompenses.lirePourOperateur(id);
    if (!lue) throw new NotFoundException('Récompense introuvable');
    if (lue.venueId !== comptoir.venueId) throw new ForbiddenException('Cette récompense est pour un autre lieu.');
    return lue;
  }

  async lireRecompense(
    jeton: string | undefined,
    saisie: { u?: string; t?: number; s?: string; code?: string },
    maintenant: Date = new Date(),
  ) {
    const comptoir = await this.comptoirDuJeton(jeton, maintenant);
    if (saisie.u) {
      const lue = await this.recompenseDuLieu(comptoir, saisie.u);
      if (lue.etat === 'ACTIVE') {
        const valide =
          typeof saisie.t === 'number' &&
          typeof saisie.s === 'string' &&
          verifierPreuve(lue.secret, lue.id, saisie.t, saisie.s, maintenant.getTime());
        if (!valide) throw new BadRequestException('QR code périmé : demande au client de rouvrir sa récompense, puis scanne à nouveau.');
      }
      return this.recompenses.vueOperateur(lue, maintenant);
    }
    const code = normaliserCode(saisie.code ?? '');
    if (code.length < 4) throw new BadRequestException('Scanne le QR code ou tape le code à 6 caractères.');
    const trouvees = await this.prisma.rewardsUtilisation.findMany({
      where: { venueId: comptoir.venueId, codeCourt: code, etat: 'ACTIVE', expireLe: { gt: maintenant } },
      select: { id: true },
      take: 2,
    });
    if (trouvees.length === 0) throw new NotFoundException('Aucune récompense en cours avec ce code.');
    if (trouvees.length > 1) throw new ConflictException('Deux récompenses ont ce code : scanne le QR code.');
    return this.recompenses.vueOperateur(await this.recompenseDuLieu(comptoir, trouvees[0].id), maintenant);
  }

  async remettreRecompense(jeton: string | undefined, id: string, maintenant: Date = new Date()) {
    const comptoir = await this.comptoirDuJeton(jeton, maintenant);
    const lue = await this.recompenseDuLieu(comptoir, id);
    return this.recompenses.remettreLue(lue, { remiseParComptoirId: comptoir.id }, maintenant);
  }

  async refuserRecompense(jeton: string | undefined, id: string, motif: string | undefined, maintenant: Date = new Date()) {
    const comptoir = await this.comptoirDuJeton(jeton, maintenant);
    await this.recompenseDuLieu(comptoir, id);
    return this.recompenses.refuserLue(id, { remiseParComptoirId: comptoir.id }, motif, maintenant);
  }
}
