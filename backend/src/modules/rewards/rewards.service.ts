import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { Interval } from '@nestjs/schedule';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { MANAGE_ROLES, requireOrgAccess } from '../../common/helpers/require-org-access';
import { construireResolveurDeLieu, deciderCredit, saisonDe, type ProgrammeLu } from './regles-rewards';

/** Le balayage tourne chaque minute : l'Éclair arrive peu après la remise. */
const INTERVALLE_MS = 60_000;
/** Une remise plus vieille n'est plus regardée (le plan a pu s'ouvrir depuis). */
const FENETRE_REMISE_MS = 14 * 24 * 60 * 60_000;
/** Par tour, au plus : un retard se rattrape sur plusieurs minutes, sans bloquer. */
const LOT = 200;
const HISTORIQUE = 30;

export interface ReglageProgramme {
  nom?: string;
  eclairsParEuro?: number;
  ouvert?: boolean;
}

/**
 * REWARDS — LES ÉCLAIRS D'UN LIEU (05/12/2026, ADR-0021).
 *
 * Le gain n'est PAS écrit au moment où la surveillance Flaix voit la remise :
 * elle pose `remiseLe` à quatre endroits (suivi en direct, liste lue, reprise
 * d'un retour en arrière). Un balayage unique, chaque minute, regarde les
 * suivis remis et fait le reste — créditer, annuler, recréditer — avec des
 * écritures conditionnelles : rejoué deux fois, ou sur deux instances, il ne
 * crédite toujours qu'une fois (règle 3 de CLAUDE.md : promis, puis rattrapé).
 */
@Injectable()
export class RewardsService {
  private readonly logger = new Logger(RewardsService.name);
  private tourEnCours = false;

  constructor(private readonly prisma: PrismaService) {}

  // ── Le balayage ──────────────────────────────────────────────────────

  @Interval(INTERVALLE_MS)
  async tour(): Promise<void> {
    if (this.tourEnCours) return;
    this.tourEnCours = true;
    try {
      await this.balayer();
    } catch (e) {
      this.logger.error(`Balayage Rewards en échec : ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      this.tourEnCours = false;
    }
  }

  async balayer(
    maintenant: Date = new Date(),
  ): Promise<{ creditees: number; ignorees: number; annulees: number; recreditees: number; rattrapees: number }> {
    const bilan = { creditees: 0, ignorees: 0, annulees: 0, recreditees: 0, rattrapees: 0 };

    // 1. Les remises pas encore regardées.
    const nouvelles = await this.prisma.suiviCommandeFlaix.findMany({
      where: {
        remiseLe: { not: null, gt: new Date(maintenant.getTime() - FENETRE_REMISE_MS) },
        creditRewards: null,
      },
      select: {
        jeton: true,
        userId: true,
        numero: true,
        remiseLe: true,
        totalTtcCentimes: true,
        lieuFlaix: true,
        evenementFlaix: true,
      },
      orderBy: { remiseLe: 'asc' },
      take: LOT,
    });
    if (nouvelles.length > 0) {
      const resoudre = await this.resolveurPour(nouvelles);
      const programmes = await this.programmesPour(nouvelles.map((s) => resoudre(s)));
      for (const s of nouvelles) {
        const venueId = resoudre(s);
        const decision = deciderCredit({
          venueId,
          programme: venueId ? (programmes.get(venueId) ?? null) : null,
          totalTtcCentimes: s.totalTtcCentimes,
          remiseLe: s.remiseLe as Date,
        });
        if (decision.action === 'IGNORER') {
          const ok = await this.creerLigne(() =>
            this.prisma.rewardsCreditCommande.create({
              data: { jeton: s.jeton, etat: 'IGNOREE', raison: decision.raison },
            }),
          );
          if (ok) bilan.ignorees++;
          continue;
        }
        const ok = await this.creerLigne(() =>
          this.prisma.$transaction(async (tx) => {
            await this.crediter(tx, s, decision);
          }),
        );
        if (ok) {
          bilan.creditees++;
          // Le numéro, jamais le jeton (un droit d'accès).
          this.logger.log(`Rewards : +${decision.eclairs} Éclairs, commande Flaix n° ${s.numero}`);
        }
      }
    }

    // 2. Une remise défaite dans Flaix (« je la repasse en préparation ») :
    //    le gain est annulé, par une écriture inverse.
    const defaites = await this.prisma.rewardsCreditCommande.findMany({
      where: { etat: 'CREDITEE', suivi: { remiseLe: null } },
      select: { jeton: true, portefeuilleId: true, eclairs: true, suivi: { select: { numero: true } } },
      take: LOT,
    });
    for (const c of defaites) {
      if (await this.basculer(c, 'CREDITEE', 'ANNULEE', -c.eclairs, 'ANNULATION', 'Remise annulée dans Flaix')) {
        bilan.annulees++;
        this.logger.log(`Rewards : remise défaite, −${c.eclairs} Éclairs, commande Flaix n° ${c.suivi.numero}`);
      }
    }

    // 3. …puis refaite : le gain revient, une fois.
    const refaites = await this.prisma.rewardsCreditCommande.findMany({
      where: { etat: 'ANNULEE', suivi: { remiseLe: { not: null } } },
      select: { jeton: true, portefeuilleId: true, eclairs: true, suivi: { select: { numero: true } } },
      take: LOT,
    });
    for (const c of refaites) {
      if (await this.basculer(c, 'ANNULEE', 'CREDITEE', c.eclairs, 'GAIN', null)) bilan.recreditees++;
    }

    // 4. AUDIT CODEX DU 06/12/2026 (P1) : une commande remise AVANT que Flaix
    //    ne donne son total était ignorée POUR TOUJOURS. Le total arrive plus
    //    tard (lecture de la liste du client) : la ligne « total inconnu » est
    //    alors réexaminée, dans la même fenêtre de 14 jours.
    const rattrapables = await this.prisma.rewardsCreditCommande.findMany({
      where: {
        etat: 'IGNOREE',
        raison: 'TOTAL_INCONNU',
        suivi: {
          totalTtcCentimes: { gt: 0 },
          remiseLe: { not: null, gt: new Date(maintenant.getTime() - FENETRE_REMISE_MS) },
        },
      },
      select: {
        suivi: {
          select: {
            jeton: true,
            userId: true,
            numero: true,
            remiseLe: true,
            totalTtcCentimes: true,
            lieuFlaix: true,
            evenementFlaix: true,
          },
        },
      },
      take: LOT,
    });
    if (rattrapables.length > 0) {
      const suivis = rattrapables.map((r) => r.suivi);
      const resoudre = await this.resolveurPour(suivis);
      const programmes = await this.programmesPour(suivis.map((s) => resoudre(s)));
      for (const s of suivis) {
        const venueId = resoudre(s);
        const decision = deciderCredit({
          venueId,
          programme: venueId ? (programmes.get(venueId) ?? null) : null,
          totalTtcCentimes: s.totalTtcCentimes,
          remiseLe: s.remiseLe as Date,
        });
        const ok = await this.prisma.$transaction(async (tx) => {
          if (decision.action === 'IGNORER') {
            // Le total est là, la raison change (plan fermé, montant trop
            // faible…) : définitive cette fois, la ligne n'est plus relue.
            await tx.rewardsCreditCommande.updateMany({
              where: { jeton: s.jeton, etat: 'IGNOREE', raison: 'TOTAL_INCONNU' },
              data: { raison: decision.raison },
            });
            return false;
          }
          // Prise conditionnelle : deux tours (ou deux instances) ne
          // rattrapent qu'une fois — le second ne trouve plus la ligne.
          const prise = await tx.rewardsCreditCommande.deleteMany({
            where: { jeton: s.jeton, etat: 'IGNOREE', raison: 'TOTAL_INCONNU' },
          });
          if (prise.count !== 1) return false;
          await this.crediter(tx, s, decision);
          return true;
        });
        if (ok) {
          bilan.rattrapees++;
          this.logger.log(`Rewards : +${decision.action === 'CREDITER' ? decision.eclairs : 0} Éclairs rattrapés (total arrivé après la remise), commande Flaix n° ${s.numero}`);
        }
      }
    }

    return bilan;
  }

  /**
   * Le crédit d'une commande, DANS une transaction : portefeuille, ligne de la
   * commande, mouvement. La ligne de la commande porte la clé primaire : si une
   * autre instance l'a déjà écrite, toute la transaction tombe.
   */
  private async crediter(
    tx: Prisma.TransactionClient,
    s: { jeton: string; userId: string; numero: string; totalTtcCentimes: number | null },
    decision: { venueId: string; eclairs: number; saison: string },
  ): Promise<void> {
    const portefeuille = await tx.rewardsPortefeuille.upsert({
      where: { userId_venueId_saison: { userId: s.userId, venueId: decision.venueId, saison: decision.saison } },
      create: { userId: s.userId, venueId: decision.venueId, saison: decision.saison, eclairs: decision.eclairs },
      update: { eclairs: { increment: decision.eclairs } },
    });
    await tx.rewardsCreditCommande.create({
      data: { jeton: s.jeton, etat: 'CREDITEE', portefeuilleId: portefeuille.id, eclairs: decision.eclairs },
    });
    await tx.rewardsMouvement.create({
      data: {
        portefeuilleId: portefeuille.id,
        type: 'GAIN',
        eclairs: decision.eclairs,
        soldeApres: portefeuille.eclairs,
        numero: s.numero,
        montantTtcCentimes: s.totalTtcCentimes,
      },
    });
  }

  /** Passe une ligne d'un état à l'autre et bouge le portefeuille, une seule fois. */
  private async basculer(
    c: { jeton: string; portefeuilleId: string | null; eclairs: number; suivi: { numero: string } },
    de: string,
    vers: string,
    variation: number,
    type: 'GAIN' | 'ANNULATION',
    motif: string | null,
  ): Promise<boolean> {
    if (!c.portefeuilleId) return false;
    const portefeuilleId = c.portefeuilleId;
    return this.prisma.$transaction(async (tx) => {
      const pris = await tx.rewardsCreditCommande.updateMany({
        where: { jeton: c.jeton, etat: de },
        data: { etat: vers },
      });
      if (pris.count !== 1) return false;
      const p = await tx.rewardsPortefeuille.update({
        where: { id: portefeuilleId },
        data: { eclairs: { increment: variation } },
      });
      await tx.rewardsMouvement.create({
        data: { portefeuilleId, type, eclairs: variation, soldeApres: p.eclairs, numero: c.suivi.numero, motif },
      });
      return true;
    });
  }

  /** Une écriture qui peut avoir été faite par un autre tour : le doublon n'est pas une erreur. */
  private async creerLigne(ecrire: () => Promise<unknown>): Promise<boolean> {
    try {
      await ecrire();
      return true;
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') return false;
      throw e;
    }
  }

  private async resolveurPour(suivis: { evenementFlaix: string | null; lieuFlaix: string | null }[]) {
    const evenements = [...new Set(suivis.map((s) => s.evenementFlaix).filter((x): x is string => !!x))];
    const lieuxFlaix = [...new Set(suivis.map((s) => s.lieuFlaix).filter((x): x is string => !!x))];
    const [matchs, lieux] = await Promise.all([
      evenements.length
        ? this.prisma.event.findMany({
            where: { flaixEventId: { in: evenements } },
            select: { flaixEventId: true, venueId: true },
          })
        : Promise.resolve([]),
      lieuxFlaix.length
        ? this.prisma.venue.findMany({
            where: { flaixVenueId: { in: lieuxFlaix } },
            select: { flaixVenueId: true, id: true },
          })
        : Promise.resolve([]),
    ]);
    return construireResolveurDeLieu(matchs, lieux);
  }

  private async programmesPour(venueIds: (string | null)[]): Promise<Map<string, ProgrammeLu>> {
    const ids = [...new Set(venueIds.filter((x): x is string => !!x))];
    if (ids.length === 0) return new Map();
    const lus = await this.prisma.rewardsProgramme.findMany({
      where: { venueId: { in: ids } },
      select: { venueId: true, eclairsParEuro: true, ouvertLe: true },
    });
    return new Map(lus.map((p) => [p.venueId, p]));
  }

  // ── Ce que voit le client ────────────────────────────────────────────

  /** Le plan d'un lieu, pour tout le monde (visiteur compris). `ouvert: false` sans plan. */
  async programmePublic(venueId: string) {
    const p = await this.prisma.rewardsProgramme.findUnique({ where: { venueId } });
    if (!p || !p.ouvertLe) return { ouvert: false as const, nom: null, eclairsParEuro: null };
    return { ouvert: true as const, nom: p.nom, eclairsParEuro: p.eclairsParEuro };
  }

  /** Le plan d'un lieu ET les Éclairs du client connecté, pour la saison en cours. */
  async monLieu(userId: string, venueId: string, maintenant: Date = new Date()) {
    const programme = await this.programmePublic(venueId);
    const saison = saisonDe(maintenant);
    const portefeuille = await this.prisma.rewardsPortefeuille.findUnique({
      where: { userId_venueId_saison: { userId, venueId, saison } },
      include: { mouvements: { orderBy: { createdAt: 'desc' }, take: HISTORIQUE } },
    });
    const eclairs = portefeuille?.eclairs ?? 0;
    return {
      programme,
      saison,
      eclairs,
      // AUDIT CODEX DU 16/12/2026 : une remise défaite dans Flaix APRÈS que le
      // client a dépensé ses Éclairs laisse un solde négatif (dette gardée :
      // ses prochains Éclairs la compensent, ADR-0021 révisée). L'app le dit au
      // lieu d'afficher un 0 muet.
      aRattraper: Math.max(0, -eclairs),
      mouvements: (portefeuille?.mouvements ?? []).map((m) => ({
        id: m.id,
        type: m.type,
        eclairs: m.eclairs,
        numero: m.numero,
        montantTtcCentimes: m.montantTtcCentimes,
        motif: m.motif,
        createdAt: m.createdAt.toISOString(),
      })),
    };
  }

  /**
   * Les lieux où le client a des Éclairs cette saison (l'éclair à côté du
   * profil), et le nombre de plans ouverts : sans aucun, l'app ne montre rien.
   */
  async mesLieux(userId: string, maintenant: Date = new Date()) {
    const saison = saisonDe(maintenant);
    const [portefeuilles, programmesOuverts] = await Promise.all([
      this.prisma.rewardsPortefeuille.findMany({
        where: { userId, saison, eclairs: { gt: 0 } },
        orderBy: { eclairs: 'desc' },
        include: {
          venue: {
            select: {
              id: true,
              name: true,
              photoUrl: true,
              organization: { select: { logoUrl: true } },
              rewardsProgramme: { select: { nom: true, ouvertLe: true } },
            },
          },
        },
      }),
      this.prisma.rewardsProgramme.count({ where: { ouvertLe: { not: null } } }),
    ]);
    return {
      saison,
      programmesOuverts,
      lieux: portefeuilles.map((p) => ({
        venueId: p.venue.id,
        nom: p.venue.name,
        logoUrl: p.venue.organization?.logoUrl ?? null,
        photoUrl: p.venue.photoUrl ?? null,
        programme: p.venue.rewardsProgramme?.nom ?? 'Rewards',
        ouvert: !!p.venue.rewardsProgramme?.ouvertLe,
        eclairs: p.eclairs,
      })),
    };
  }

  // ── La console du club ───────────────────────────────────────────────

  /** Le lieu appartient au club, et l’utilisateur le gère (ORG_ADMIN, MANAGER ; super admin relu en base). */
  async lieuDuClub(organizationId: string, venueId: string, userId: string) {
    await requireOrgAccess(this.prisma, userId, organizationId, MANAGE_ROLES);
    const lieu = await this.prisma.venue.findFirst({ where: { id: venueId, organizationId }, select: { id: true } });
    if (!lieu) throw new NotFoundException('Lieu introuvable');
  }

  /** Le plan tel que la console le règle, et ce qu'il a déjà distribué cette saison. */
  async programmeAdmin(organizationId: string, venueId: string, userId: string, maintenant: Date = new Date()) {
    await this.lieuDuClub(organizationId, venueId, userId);
    const saison = saisonDe(maintenant);
    const [p, totaux] = await Promise.all([
      this.prisma.rewardsProgramme.findUnique({ where: { venueId } }),
      this.prisma.rewardsPortefeuille.aggregate({
        where: { venueId, saison },
        _count: { _all: true },
        _sum: { eclairs: true },
      }),
    ]);
    return {
      existe: !!p,
      nom: p?.nom ?? 'Rewards',
      eclairsParEuro: p?.eclairsParEuro ?? 10,
      ouvert: !!p?.ouvertLe,
      ouvertLe: p?.ouvertLe?.toISOString() ?? null,
      saison,
      clients: totaux._count._all,
      eclairsDistribues: totaux._sum.eclairs ?? 0,
    };
  }

  /**
   * Régler le plan. Ouvrir pose `ouvertLe` à maintenant (une seule fois : le
   * rouvrir ne le déplace pas, sauf s'il était fermé) ; fermer le remet à null,
   * et les commandes remises pendant la fermeture ne rapportent rien.
   */
  async reglerProgramme(
    organizationId: string,
    venueId: string,
    userId: string,
    reglage: ReglageProgramme,
    maintenant: Date = new Date(),
  ) {
    await this.lieuDuClub(organizationId, venueId, userId);
    const actuel = await this.prisma.rewardsProgramme.findUnique({ where: { venueId } });
    const ouvertLe =
      reglage.ouvert === undefined
        ? (actuel?.ouvertLe ?? null)
        : reglage.ouvert
          ? (actuel?.ouvertLe ?? maintenant)
          : null;
    await this.prisma.rewardsProgramme.upsert({
      where: { venueId },
      create: {
        venueId,
        ...(reglage.nom !== undefined && { nom: reglage.nom.trim() }),
        ...(reglage.eclairsParEuro !== undefined && { eclairsParEuro: reglage.eclairsParEuro }),
        ouvertLe,
      },
      update: {
        ...(reglage.nom !== undefined && { nom: reglage.nom.trim() }),
        ...(reglage.eclairsParEuro !== undefined && { eclairsParEuro: reglage.eclairsParEuro }),
        ouvertLe,
      },
    });
    this.logger.log(
      `Rewards : plan du lieu ${venueId} réglé (${ouvertLe ? 'ouvert' : 'fermé'}${
        reglage.eclairsParEuro !== undefined ? `, ${reglage.eclairsParEuro} Éclairs/€` : ''
      })`,
    );
    return this.programmeAdmin(organizationId, venueId, userId, maintenant);
  }
}
