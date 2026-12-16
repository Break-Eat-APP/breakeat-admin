import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { Interval } from '@nestjs/schedule';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { requireOrgAccess } from '../../common/helpers/require-org-access';
import { GlobalRole, OrgRole } from '../../common/enums/role.enum';
import { RewardsService } from './rewards.service';
import { saisonDe } from './regles-rewards';
import {
  DUREE_ACTIVATION_MS,
  FENETRE_QR_MS,
  PALIERS_PROPOSES,
  adresseCarte,
  adresseQr,
  blasonsAAttribuer,
  codeMembreAffiche,
  codeMembreValide,
  erreurPaliers,
  fenetreDe,
  normaliserCode,
  nouveauCodeCourt,
  nouveauCodeMembre,
  nouveauSecret,
  preuveQr,
  prenomPourComptoir,
  prochainPalier,
  verifierPreuve,
  type PalierSaisi,
} from './regles-recompenses';

/** Qui peut remettre une récompense : les mêmes que pour une commande au comptoir. */
const COMPTOIR_ROLES: OrgRole[] = [OrgRole.ORG_ADMIN, OrgRole.MANAGER, OrgRole.OPERATOR];
const OPERATEUR_PAR_DEFAUT = 'https://breakeat-operator.vercel.app';

function baseOperateur(): string {
  return (process.env.OPERATOR_WEB_URL || OPERATEUR_PAR_DEFAUT).replace(/\/+$/, '');
}

type UtilisationLue = {
  id: string;
  venueId: string;
  produitNom: string;
  palierNom: string;
  eclairs: number;
  etat: string;
  secret: string;
  codeCourt: string;
  expireLe: Date;
  remiseLe: Date | null;
  motif: string | null;
};

const LIBELLE_ETAT: Record<string, string> = {
  REMISE: 'Cette récompense a déjà été remise.',
  REFUSEE: 'Cette récompense a été refusée : ses Éclairs sont rendus au client.',
  EXPIREE: 'Le QR code a expiré : les Éclairs sont rendus au client.',
  ANNULEE: 'Le client a annulé cette récompense.',
};

/**
 * REWARDS, ÉTAPE 2 — DÉPENSER SES ÉCLAIRS (06/12/2026, ADR-0021 point 4 bis).
 *
 * « Utiliser » ne débite rien : il MET DE CÔTÉ les Éclairs d'un palier pendant
 * 15 minutes (une seule récompense en cours par portefeuille, garantie par un
 * index unique partiel). Seule l'opératrice débite, en touchant « Remettre » :
 * passage ACTIVE → REMISE conditionnel, débit conditionnel du portefeuille et
 * mouvement DEPENSE (unique par récompense), dans une même transaction. Un
 * double appui, deux instances ou un rejeu ne débitent qu'une fois.
 */
@Injectable()
export class RecompensesService {
  private readonly logger = new Logger(RecompensesService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly rewards: RewardsService,
  ) {}

  // ── L'expiration ─────────────────────────────────────────────────────

  /** Chaque minute : une récompense non remise à temps rend ses Éclairs. */
  @Interval(60_000)
  async expirer(maintenant: Date = new Date()): Promise<number> {
    try {
      const r = await this.prisma.rewardsUtilisation.updateMany({
        where: { etat: 'ACTIVE', expireLe: { lte: maintenant } },
        data: { etat: 'EXPIREE' },
      });
      return r.count;
    } catch (e) {
      this.logger.error(`Expiration des récompenses en échec : ${e instanceof Error ? e.message : String(e)}`);
      return 0;
    }
  }

  // ── Ce que voit le client ────────────────────────────────────────────

  private async paliersOuverts(venueId: string) {
    const p = await this.prisma.rewardsProgramme.findUnique({
      where: { venueId },
      select: {
        ouvertLe: true,
        paliers: {
          orderBy: { eclairs: 'asc' },
          select: {
            id: true,
            eclairs: true,
            nom: true,
            couleur: true,
            blasonUrl: true,
            produits: { orderBy: { ordre: 'asc' }, select: { id: true, nom: true, imageUrl: true } },
          },
        },
      },
    });
    return p?.ouvertLe ? p.paliers : [];
  }

  /**
   * L'écran Rewards d'un lieu : le plan, les paliers et leurs produits ; pour
   * un client connecté, son solde, ce qui est mis de côté, ce qui reste
   * disponible, la récompense en cours et le prochain palier.
   */
  async vueLieu(userId: string | null, venueId: string, maintenant: Date = new Date()) {
    const paliers = await this.paliersOuverts(venueId);
    if (!userId) {
      return {
        programme: await this.rewards.programmePublic(venueId),
        saison: null,
        eclairs: null,
        gagnesSaison: null,
        blasons: [] as { eclairs: number; nom: string; couleur: string | null; blasonUrl: string | null; gagneLe: string; nouveau: boolean }[],
        disponible: null,
        misDeCote: 0,
        enCours: null,
        prochain: null,
        paliers,
        mouvements: [],
      };
    }
    const base = await this.rewards.monLieu(userId, venueId, maintenant);
    const enCours = await this.prisma.rewardsUtilisation.findFirst({
      where: {
        etat: 'ACTIVE',
        expireLe: { gt: maintenant },
        portefeuille: { userId, venueId, saison: base.saison },
      },
    });
    const misDeCote = enCours?.eclairs ?? 0;
    const disponible = Math.max(0, base.eclairs - misDeCote);
    // « Plus que … » compte la dette d'une remise défaite (audit Codex du 16/12).
    const suivant = prochainPalier(paliers, base.eclairs - misDeCote);
    const { gagnesSaison, blasons } = await this.blasonsDuLieu(userId, venueId, base.saison, paliers);
    return {
      ...base,
      gagnesSaison,
      blasons,
      disponible,
      misDeCote,
      enCours: enCours ? this.vueClient(enCours, maintenant) : null,
      prochain: suivant ? { palierId: suivant.palier.id, nom: suivant.palier.nom, eclairs: suivant.palier.eclairs, manque: suivant.manque } : null,
      paliers,
    };
  }

  /**
   * LES BLASONS D'UN LIEU (06/12/2026, décision de Rémi : « en atteignant le
   * palier »). Les Éclairs GAGNÉS dans la saison (crédits, moins les remises
   * défaites) atteignent un palier : son blason est écrit, une fois, et gardé.
   * L'image montrée est celle du palier de même seuil s'il existe encore (le
   * club a pu la changer), sinon la copie.
   */
  private async blasonsDuLieu(
    userId: string,
    venueId: string,
    saison: string,
    paliers: { eclairs: number; nom: string; couleur: string | null; blasonUrl: string | null }[],
  ) {
    const credits = await this.prisma.rewardsCreditCommande.aggregate({
      _sum: { eclairs: true },
      where: { etat: 'CREDITEE', portefeuille: { userId, venueId, saison } },
    });
    const gagnesSaison = credits._sum.eclairs ?? 0;
    const deja = await this.prisma.rewardsBlason.findMany({ where: { userId, venueId }, select: { eclairs: true } });
    const nouveaux = blasonsAAttribuer(paliers, gagnesSaison, deja.map((b) => b.eclairs));
    if (nouveaux.length > 0) {
      await this.prisma.rewardsBlason.createMany({
        data: nouveaux.map((p) => ({
          userId,
          venueId,
          eclairs: p.eclairs,
          nom: p.nom,
          couleur: p.couleur,
          blasonUrl: p.blasonUrl,
          saison,
        })),
        skipDuplicates: true,
      });
      this.logger.log(`VOLT : ${nouveaux.length} blason(s) gagné(s) au lieu ${venueId}`);
    }
    const lus = await this.prisma.rewardsBlason.findMany({ where: { userId, venueId }, orderBy: { eclairs: 'asc' } });
    return {
      gagnesSaison,
      blasons: lus.map((b) => {
        const actuel = paliers.find((p) => p.eclairs === b.eclairs);
        return {
          eclairs: b.eclairs,
          nom: actuel?.nom ?? b.nom,
          couleur: actuel?.couleur ?? b.couleur,
          blasonUrl: actuel?.blasonUrl ?? b.blasonUrl,
          gagneLe: b.gagneLe.toISOString(),
          nouveau: nouveaux.some((n) => n.eclairs === b.eclairs),
        };
      }),
    };
  }

  // ── La carte membre VOLT ─────────────────────────────────────────────

  /**
   * La carte du client : un code de 9 caractères, posé à la première lecture,
   * et l'adresse que l'appareil photo ouvre.
   *
   * 16/12/2026 (Rémi) : un TÉLÉPHONE DU COMPTOIR qui scanne la carte peut
   * décompter les Éclairs d'un toucher. Le QR porte donc une preuve qui change
   * toutes les 30 secondes (clé propre au client, `carteSecret`) : une capture
   * d'écran ou une carte prêtée ne sert pas. Le code tapé à la main, lui, ne
   * fait que lire.
   */
  async maCarte(userId: string, maintenant: Date = new Date()) {
    for (let essai = 0; essai < 5; essai++) {
      const u = await this.prisma.user.findUnique({ where: { id: userId }, select: { codeMembre: true, carteSecret: true } });
      if (!u) throw new NotFoundException('Compte introuvable');
      if (u.codeMembre && !u.carteSecret) {
        await this.prisma.user.updateMany({ where: { id: userId, carteSecret: null }, data: { carteSecret: nouveauSecret() } });
        continue;
      }
      if (u.codeMembre && u.carteSecret) {
        const preuve = preuveQr(u.carteSecret, u.codeMembre, maintenant.getTime());
        return {
          code: u.codeMembre,
          codeAffiche: codeMembreAffiche(u.codeMembre),
          qr: adresseCarte(baseOperateur(), u.codeMembre, preuve),
          /** Quand le QR change : l'app redemande la carte à ce moment-là. */
          qrChangeLe: new Date((fenetreDe(maintenant.getTime()) + 1) * FENETRE_QR_MS).toISOString(),
        };
      }
      try {
        await this.prisma.user.updateMany({ where: { id: userId, codeMembre: null }, data: { codeMembre: nouveauCodeMembre() } });
      } catch (e) {
        // Un code déjà pris (très rare) : on en tire un autre.
        if (!(e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002')) throw e;
      }
    }
    throw new ConflictException('Carte indisponible, réessaie.');
  }

  /**
   * L'opératrice scanne la carte d'un client : son prénom et, pour chaque lieu
   * de ses clubs où le programme est ouvert, son solde, ce qu'il peut prendre
   * et sa récompense en cours. Lecture seule : rien ne se dépense d'ici.
   */
  async lireCarte(operateurId: string, saisie: string, maintenant: Date = new Date()) {
    const code = codeMembreValide(saisie);
    if (!code) throw new BadRequestException('Carte VOLT illisible : scanne le QR code ou tape les 9 caractères.');
    const client = await this.prisma.user.findUnique({
      where: { codeMembre: code },
      select: { id: true, displayName: true, firstName: true, avatarId: true, isActive: true },
    });
    if (!client || !client.isActive) throw new NotFoundException('Aucune carte VOLT avec ce code.');
    const moi = await this.prisma.user.findUnique({ where: { id: operateurId }, select: { globalRole: true } });
    const superAdmin = moi?.globalRole === GlobalRole.SUPER_ADMIN;
    const organisations = superAdmin
      ? null
      : (
          await this.prisma.organizationMember.findMany({
            where: { userId: operateurId, orgRole: { in: COMPTOIR_ROLES } },
            select: { organizationId: true },
          })
        ).map((m) => m.organizationId);
    if (organisations && organisations.length === 0) throw new ForbiddenException('Réservé aux équipes des buvettes.');
    const saison = saisonDe(maintenant);
    const programmes = await this.prisma.rewardsProgramme.findMany({
      where: {
        ouvertLe: { not: null },
        ...(organisations && { venue: { organizationId: { in: organisations } } }),
      },
      select: {
        venueId: true,
        venue: { select: { name: true } },
        paliers: {
          orderBy: { eclairs: 'asc' },
          select: { eclairs: true, nom: true, produits: { orderBy: { ordre: 'asc' }, select: { nom: true } } },
        },
      },
      take: 20,
    });
    const lieux = [];
    for (const p of programmes) {
      const portefeuille = await this.prisma.rewardsPortefeuille.findUnique({
        where: { userId_venueId_saison: { userId: client.id, venueId: p.venueId, saison } },
        select: { eclairs: true },
      });
      const enCours = await this.prisma.rewardsUtilisation.findFirst({
        where: { etat: 'ACTIVE', expireLe: { gt: maintenant }, portefeuille: { userId: client.id, venueId: p.venueId, saison } },
        select: { id: true, produitNom: true, eclairs: true },
      });
      const solde = portefeuille?.eclairs ?? 0;
      const disponible = Math.max(0, solde - (enCours?.eclairs ?? 0));
      const suivant = prochainPalier(p.paliers, disponible);
      lieux.push({
        venueId: p.venueId,
        lieu: p.venue.name,
        eclairs: solde,
        disponible,
        accessibles: p.paliers
          .filter((pa) => pa.eclairs <= disponible)
          .map((pa) => ({ eclairs: pa.eclairs, nom: pa.nom, produits: pa.produits.map((pr) => pr.nom) })),
        prochain: suivant ? { nom: suivant.palier.nom, manque: suivant.manque } : null,
        enCours: enCours ? { id: enCours.id, produitNom: enCours.produitNom } : null,
      });
    }
    return {
      client: prenomPourComptoir(client.displayName, client.firstName),
      avatarId: client.avatarId,
      code: codeMembreAffiche(code),
      lieux,
    };
  }

  /** Ce que l'app montre d'une récompense : le QR code n'existe que tant qu'elle est en cours. */
  private vueClient(u: UtilisationLue, maintenant: Date) {
    const active = u.etat === 'ACTIVE' && u.expireLe > maintenant;
    const preuve = active ? preuveQr(u.secret, u.id, maintenant.getTime()) : null;
    return {
      id: u.id,
      venueId: u.venueId,
      etat: u.etat === 'ACTIVE' && !active ? 'EXPIREE' : u.etat,
      produitNom: u.produitNom,
      palierNom: u.palierNom,
      eclairs: u.eclairs,
      codeCourt: active ? u.codeCourt : null,
      qr: preuve ? adresseQr(baseOperateur(), u.id, preuve) : null,
      /** Quand le QR code change : l'app peut redemander à ce moment-là. */
      qrChangeLe: preuve ? new Date((fenetreDe(maintenant.getTime()) + 1) * FENETRE_QR_MS).toISOString() : null,
      expireLe: u.expireLe.toISOString(),
      remiseLe: u.remiseLe?.toISOString() ?? null,
    };
  }

  /** « Utiliser » : met de côté les Éclairs du palier du produit choisi. */
  async utiliser(userId: string, venueId: string, produitId: string, maintenant: Date = new Date()) {
    const produit = await this.prisma.rewardsProduit.findUnique({
      where: { id: produitId },
      select: {
        id: true,
        nom: true,
        palier: { select: { id: true, nom: true, eclairs: true, programme: { select: { venueId: true, ouvertLe: true } } } },
      },
    });
    if (!produit || produit.palier.programme.venueId !== venueId) {
      throw new NotFoundException('Ce produit n’est plus proposé : recharge la page.');
    }
    if (!produit.palier.programme.ouvertLe) throw new BadRequestException('Le programme de ce lieu est fermé.');
    const cout = produit.palier.eclairs;
    const saison = saisonDe(maintenant);

    try {
      const creee = await this.prisma.$transaction(async (tx) => {
        const portefeuille = await tx.rewardsPortefeuille.findUnique({
          where: { userId_venueId_saison: { userId, venueId, saison } },
          select: { id: true },
        });
        if (!portefeuille) throw new BadRequestException(`Il te manque ${cout} Éclairs pour ce palier.`);
        // Deux appuis simultanés : le second attend ici, puis voit le premier.
        const [verrou] = await tx.$queryRaw<{ eclairs: number }[]>`
          SELECT eclairs FROM rewards_portefeuilles WHERE id = ${portefeuille.id}::uuid FOR UPDATE`;
        await tx.rewardsUtilisation.updateMany({
          where: { portefeuilleId: portefeuille.id, etat: 'ACTIVE', expireLe: { lte: maintenant } },
          data: { etat: 'EXPIREE' },
        });
        const enCours = await tx.rewardsUtilisation.findFirst({
          where: { portefeuilleId: portefeuille.id, etat: 'ACTIVE' },
          select: { id: true },
        });
        if (enCours) throw new ConflictException('Tu as déjà une récompense en cours : montre-la à la buvette ou annule-la.');
        const solde = verrou?.eclairs ?? 0;
        if (solde < cout) throw new BadRequestException(`Il te manque ${cout - solde} Éclairs pour ce palier.`);
        const codeCourt = await this.codeLibre(tx, venueId, maintenant);
        return tx.rewardsUtilisation.create({
          data: {
            portefeuilleId: portefeuille.id,
            venueId,
            palierId: produit.palier.id,
            produitId: produit.id,
            produitNom: produit.nom,
            palierNom: produit.palier.nom,
            eclairs: cout,
            secret: nouveauSecret(),
            codeCourt,
            expireLe: new Date(maintenant.getTime() + DUREE_ACTIVATION_MS),
          },
        });
      });
      this.logger.log(`Rewards : récompense demandée (${creee.produitNom}, ${cout} Éclairs mis de côté), lieu ${venueId}`);
      return this.vueClient(creee, maintenant);
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
        throw new ConflictException('Tu as déjà une récompense en cours : montre-la à la buvette ou annule-la.');
      }
      throw e;
    }
  }

  /** Un code de secours que personne n'a en cours dans ce lieu. */
  private async codeLibre(tx: Prisma.TransactionClient, venueId: string, maintenant: Date): Promise<string> {
    for (let i = 0; i < 8; i++) {
      const code = nouveauCodeCourt();
      const pris = await tx.rewardsUtilisation.count({
        where: { venueId, codeCourt: code, etat: 'ACTIVE', expireLe: { gt: maintenant } },
      });
      if (pris === 0) return code;
    }
    return nouveauCodeCourt();
  }

  /** La récompense du client, avec un QR code frais (l'app la redemande toutes les quelques secondes). */
  async utilisationDuClient(userId: string, id: string, maintenant: Date = new Date()) {
    const u = await this.prisma.rewardsUtilisation.findFirst({ where: { id, portefeuille: { userId } } });
    if (!u) throw new NotFoundException('Récompense introuvable');
    if (u.etat === 'ACTIVE' && u.expireLe <= maintenant) {
      await this.prisma.rewardsUtilisation.updateMany({ where: { id, etat: 'ACTIVE' }, data: { etat: 'EXPIREE' } });
    }
    return this.vueClient(u, maintenant);
  }

  /** Le client renonce : ses Éclairs reviennent tout de suite. */
  async annuler(userId: string, id: string, maintenant: Date = new Date()) {
    const r = await this.prisma.rewardsUtilisation.updateMany({
      where: { id, etat: 'ACTIVE', portefeuille: { userId } },
      data: { etat: 'ANNULEE' },
    });
    const u = await this.prisma.rewardsUtilisation.findFirst({ where: { id, portefeuille: { userId } } });
    if (!u) throw new NotFoundException('Récompense introuvable');
    if (r.count === 0 && u.etat === 'REMISE') throw new ConflictException('Cette récompense a déjà été remise.');
    return this.vueClient(u, maintenant);
  }

  // ── Ce que fait l'opératrice ─────────────────────────────────────────

  async lirePourOperateur(id: string) {
    return this.prisma.rewardsUtilisation.findUnique({
      where: { id },
      include: {
        venue: { select: { name: true, organizationId: true } },
        portefeuille: { select: { user: { select: { displayName: true, firstName: true } } } },
      },
    });
  }

  vueOperateur(u: NonNullable<Awaited<ReturnType<RecompensesService['lirePourOperateur']>>>, maintenant: Date) {
    const expiree = u.etat === 'ACTIVE' && u.expireLe <= maintenant;
    return {
      id: u.id,
      etat: expiree ? 'EXPIREE' : u.etat,
      produitNom: u.produitNom,
      palierNom: u.palierNom,
      eclairs: u.eclairs,
      client: prenomPourComptoir(u.portefeuille.user.displayName, u.portefeuille.user.firstName),
      lieu: u.venue.name,
      expireLe: u.expireLe.toISOString(),
      remiseLe: u.remiseLe?.toISOString() ?? null,
      motif: u.motif,
    };
  }

  private async exigerComptoir(userId: string, organizationId: string) {
    await requireOrgAccess(this.prisma, userId, organizationId, COMPTOIR_ROLES);
  }

  /**
   * Ce que l'opératrice a scanné (u, t, s du QR code) ou tapé (le code de
   * secours, cherché seulement dans les clubs où elle est au comptoir).
   */
  async lire(userId: string, saisie: { u?: string; t?: number; s?: string; code?: string }, maintenant: Date = new Date()) {
    if (saisie.u) {
      const u = await this.lirePourOperateur(saisie.u);
      if (!u) throw new NotFoundException('Récompense introuvable');
      await this.exigerComptoir(userId, u.venue.organizationId);
      if (u.etat === 'ACTIVE') {
        const valide =
          typeof saisie.t === 'number' &&
          typeof saisie.s === 'string' &&
          verifierPreuve(u.secret, u.id, saisie.t, saisie.s, maintenant.getTime());
        if (!valide) {
          throw new BadRequestException('QR code périmé : demande au client de rouvrir sa récompense, puis scanne à nouveau.');
        }
      }
      return this.vueOperateur(u, maintenant);
    }
    const code = normaliserCode(saisie.code ?? '');
    if (code.length < 4) throw new BadRequestException('Scanne le QR code ou tape le code à 6 caractères.');
    const moi = await this.prisma.user.findUnique({ where: { id: userId }, select: { globalRole: true } });
    const superAdmin = moi?.globalRole === GlobalRole.SUPER_ADMIN;
    const organisations = superAdmin
      ? null
      : (
          await this.prisma.organizationMember.findMany({
            where: { userId, orgRole: { in: COMPTOIR_ROLES } },
            select: { organizationId: true },
          })
        ).map((m) => m.organizationId);
    const trouvees = await this.prisma.rewardsUtilisation.findMany({
      where: {
        codeCourt: code,
        etat: 'ACTIVE',
        expireLe: { gt: maintenant },
        ...(organisations && { venue: { organizationId: { in: organisations } } }),
      },
      select: { id: true },
      take: 2,
    });
    if (trouvees.length === 0) throw new NotFoundException('Aucune récompense en cours avec ce code.');
    if (trouvees.length > 1) throw new ConflictException('Deux récompenses ont ce code : scanne le QR code.');
    const u = await this.lirePourOperateur(trouvees[0].id);
    if (!u) throw new NotFoundException('Récompense introuvable');
    return this.vueOperateur(u, maintenant);
  }

  /** « Remettre » : le produit est donné, les Éclairs sont débités — une seule fois. */
  async remettre(userId: string, id: string, maintenant: Date = new Date()) {
    const lue = await this.lirePourOperateur(id);
    if (!lue) throw new NotFoundException('Récompense introuvable');
    await this.exigerComptoir(userId, lue.venue.organizationId);
    return this.remettreLue(lue, { remiseParId: userId }, maintenant);
  }

  /**
   * Le cœur de « Remettre », pour l'opératrice connectée comme pour le
   * téléphone du comptoir (16/12/2026) : les droits sont vérifiés AVANT.
   */
  async remettreLue(
    lue: NonNullable<Awaited<ReturnType<RecompensesService['lirePourOperateur']>>>,
    par: { remiseParId: string } | { remiseParComptoirId: string },
    maintenant: Date = new Date(),
  ) {
    const id = lue.id;
    const debitee = await this.prisma.$transaction(async (tx) => {
      const pris = await tx.rewardsUtilisation.updateMany({
        where: { id, etat: 'ACTIVE', expireLe: { gt: maintenant } },
        data: { etat: 'REMISE', remiseLe: maintenant, ...par },
      });
      if (pris.count !== 1) return false;
      const debit = await tx.rewardsPortefeuille.updateMany({
        where: { id: lue.portefeuilleId, eclairs: { gte: lue.eclairs } },
        data: { eclairs: { decrement: lue.eclairs } },
      });
      if (debit.count !== 1) {
        // Le solde a baissé depuis « Utiliser » (une commande annulée dans
        // Flaix) : rien n'est débité, la récompense reste à refuser.
        throw new ConflictException('Le client n’a plus assez d’Éclairs (une commande a été annulée depuis) : refuse la récompense.');
      }
      const p = await tx.rewardsPortefeuille.findUniqueOrThrow({ where: { id: lue.portefeuilleId }, select: { eclairs: true } });
      await tx.rewardsMouvement.create({
        data: {
          portefeuilleId: lue.portefeuilleId,
          type: 'DEPENSE',
          eclairs: -lue.eclairs,
          soldeApres: p.eclairs,
          motif: lue.produitNom,
          utilisationId: id,
        },
      });
      return true;
    });

    const apres = await this.lirePourOperateur(id);
    if (!apres) throw new NotFoundException('Récompense introuvable');
    if (debitee) {
      this.logger.log(`Rewards : récompense remise (${apres.produitNom}, −${apres.eclairs} Éclairs), lieu ${apres.venueId}`);
      return this.vueOperateur(apres, maintenant);
    }
    if (apres.etat === 'REMISE') return this.vueOperateur(apres, maintenant);
    if (apres.etat === 'ACTIVE') {
      await this.prisma.rewardsUtilisation.updateMany({ where: { id, etat: 'ACTIVE' }, data: { etat: 'EXPIREE' } });
      throw new ConflictException(LIBELLE_ETAT.EXPIREE);
    }
    throw new ConflictException(LIBELLE_ETAT[apres.etat] ?? 'Cette récompense n’est plus en cours.');
  }

  /** « Refuser » : rien n'est donné, les Éclairs reviennent au client. */
  async refuser(userId: string, id: string, motif: string | undefined, maintenant: Date = new Date()) {
    const lue = await this.lirePourOperateur(id);
    if (!lue) throw new NotFoundException('Récompense introuvable');
    await this.exigerComptoir(userId, lue.venue.organizationId);
    return this.refuserLue(id, { remiseParId: userId }, motif, maintenant);
  }

  /** Le cœur de « Refuser » (droits vérifiés AVANT), partagé avec le comptoir. */
  async refuserLue(
    id: string,
    par: { remiseParId: string } | { remiseParComptoirId: string },
    motif: string | undefined,
    maintenant: Date = new Date(),
  ) {
    const r = await this.prisma.rewardsUtilisation.updateMany({
      where: { id, etat: 'ACTIVE' },
      data: { etat: 'REFUSEE', motif: motif?.trim() || null, ...par },
    });
    const apres = await this.lirePourOperateur(id);
    if (!apres) throw new NotFoundException('Récompense introuvable');
    if (r.count === 0 && apres.etat !== 'REFUSEE') {
      throw new ConflictException(LIBELLE_ETAT[apres.etat] ?? 'Cette récompense n’est plus en cours.');
    }
    this.logger.log(`Rewards : récompense refusée (${apres.produitNom}), lieu ${apres.venueId}`);
    return this.vueOperateur(apres, maintenant);
  }

  // ── La console du club ───────────────────────────────────────────────

  async paliersAdmin(organizationId: string, venueId: string, userId: string) {
    await this.rewards.lieuDuClub(organizationId, venueId, userId);
    const p = await this.prisma.rewardsProgramme.findUnique({
      where: { venueId },
      select: {
        paliers: {
          orderBy: { eclairs: 'asc' },
          select: {
            id: true,
            eclairs: true,
            nom: true,
            couleur: true,
            blasonUrl: true,
            produits: { orderBy: { ordre: 'asc' }, select: { id: true, nom: true, imageUrl: true } },
          },
        },
      },
    });
    return { paliers: p?.paliers ?? [], proposes: PALIERS_PROPOSES };
  }

  /**
   * Tous les paliers d'un lieu d'un coup : ceux d'avant sont remplacés. Une
   * récompense déjà demandée garde son produit et son coût (recopiés).
   */
  async reglerPaliers(organizationId: string, venueId: string, userId: string, paliers: PalierSaisi[]) {
    await this.rewards.lieuDuClub(organizationId, venueId, userId);
    const erreur = erreurPaliers(paliers);
    if (erreur) throw new BadRequestException(erreur);
    const tries = [...paliers].sort((a, b) => a.eclairs - b.eclairs);
    await this.prisma.$transaction(async (tx) => {
      const programme = await tx.rewardsProgramme.upsert({
        where: { venueId },
        create: { venueId },
        update: {},
        select: { id: true },
      });
      await tx.rewardsPalier.deleteMany({ where: { programmeId: programme.id } });
      for (const [i, p] of tries.entries()) {
        await tx.rewardsPalier.create({
          data: {
            programmeId: programme.id,
            eclairs: p.eclairs,
            nom: p.nom.trim(),
            couleur: p.couleur || null,
            blasonUrl: p.blasonUrl || null,
            ordre: i,
            produits: {
              create: p.produits.map((pr, j) => ({ nom: pr.nom.trim(), imageUrl: pr.imageUrl || null, ordre: j })),
            },
          },
        });
      }
    });
    this.logger.log(`Rewards : ${tries.length} palier(s) réglé(s) pour le lieu ${venueId}`);
    return this.paliersAdmin(organizationId, venueId, userId);
  }
}
