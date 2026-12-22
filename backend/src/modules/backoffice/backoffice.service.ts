import {
  Injectable,
  BadRequestException,
  ConflictException,
  NotFoundException,
  Logger,
} from '@nestjs/common';
import { OrgStatus, GlobalRole } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { perimetreCa } from '../../common/helpers/perimetre-ca';
import { debutVentesFlaix, horsEssais, perimetreVentesFlaix, reperesDEssai } from '../flaix/ventes-flaix';
import { ExpoPushService } from '../notifications/expo-push.service';
import { PushTokensService } from '../notifications/push-tokens.service';
import { ScheduledPushService } from '../notifications/scheduled-push.service';
import { UserNotificationsService } from '../notifications/user-notifications.service';
import { tauxMoyenBps, type TrancheTva } from '../../common/helpers/tva';
import { ventilationCommandes } from '../../common/helpers/ventilation-commandes';
import { adresseTemoin, libererSlugInactif } from '../../common/helpers/liberation-archives';
import { completerLesBlasons } from '../blasons/bibliotheque';
import { contradictionSportLigue } from '../events/blasons';
import type { CreateBackofficeOrgDto } from './dto/create-backoffice-org.dto';
import type { UpdateBackofficeOrgDto } from './dto/update-backoffice-org.dto';
import type { SendNotificationDto } from './dto/send-notification.dto';
import type { ScheduleNotificationDto } from './dto/schedule-notification.dto';
import { lireHistoriqueFlaix, lireHistoriqueVentes } from './historique-ventes';
import { perimetreClientsReels } from './clients-reels';

/**
 * Cross-tenant KPI snapshot for the back-office overview.
 * All monetary values are integer cents. Le HT se deduit du taux de TVA fige
 * sur chaque ligne de commande -- 5,5 / 10 / 20 % selon le produit -- et non
 * d'un taux unique. Meme calcul que StatsService : les deux ecrans doivent
 * tomber sur le meme chiffre pour le meme perimetre.
 */
export interface GlobalKpis {
  revenue: {
    caTtcCents: number;
    caHtCents: number;
    /** Taux MOYEN collecte (0.13 = 13 %), pour affichage. Voir vatBreakdown. */
    vatRate: number;
    /** Le detail par taux, du plus bas au plus eleve. */
    vatBreakdown: TrancheTva[];
  };
  ordersCount: number;
  averageBasket: {
    htCents: number;
    ttcCents: number;
  };
  /**
   * LA PART FLAIX, déjà comprise dans le CA et les commandes ci-dessus
   * (08/12/2026, ADR-0026) : les commandes passées chez Flaix depuis l'app,
   * non annulées. `commandesSansHt` : celles dont Flaix n'a pas donné les taux
   * de TVA — leur TTC compte, leur HT manque au total HT.
   */
  flaix: {
    commandes: number;
    caTtcCents: number;
    caHtCents: number;
    commandesSansHt: number;
  };
  /** Total customer + admin accounts on the platform. */
  accountsCount: number;
  /** Les vrais clients actifs depuis la sortie sur les stores (`clients-reels.ts`). */
  clientsCount: number;
  organizationsCount: number;
}

/**
 * BackofficeService — cross-tenant supervision logic for SUPER_ADMIN only.
 *
 * Unlike OrganizationsService (org-scoped, membership-gated), every method here
 * is platform-wide. Access control is enforced upstream by RolesGuard +
 * @Roles(SUPER_ADMIN) on the controller, so the service assumes the caller is
 * already authorised and does not re-check membership.
 *
 * Revenue rule: an order counts toward CA only when paymentStatus = SUCCEEDED.
 * Order.totalCents is tax-inclusive (TTC); le HT se deduit du taux fige sur
 * chaque ligne -- voir `common/helpers/tva.ts`.
 */
@Injectable()
export class BackofficeService {
  private readonly logger = new Logger(BackofficeService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly expoPush: ExpoPushService,
    private readonly pushTokens: PushTokensService,
    private readonly scheduledPush: ScheduledPushService,
    private readonly userNotifications: UserNotificationsService,
  ) {}

  // ─── KPIs ─────────────────────────────────────────────────────

  /**
   * Les chiffres de la plateforme : CA HT/TTC, nombre de commandes, panier
   * moyen, comptes et clubs.
   *
   * Le périmètre financier est celui de `perimetreCa` — payé ET non annulé —
   * comme les statistiques du club, le fichier client et la fréquentation. Cet
   * écran agrégeait TOUTES les commandes payées, annulations comprises : le
   * même mois affichait deux chiffres d'affaires selon la page ouverte, et
   * l'écart grandissait avec le nombre d'annulations.
   */
  async getGlobalKpis(): Promise<GlobalKpis> {
    // Les lieux d'essai de Rémi (14/12) ne comptent jamais.
    const essais = await reperesDEssai(this.prisma);
    const caBreakEat = perimetreCa(
      {},
      [...essais.venueIds].map(([venueId, jusquAu]) => ({ venueId, jusquAu })),
    );
    const [agg, aggFlaix, accountsCount, clientsCount, organizationsCount] = await Promise.all([
      this.prisma.order.aggregate({
        where: caBreakEat,
        _sum: { totalCents: true },
        _count: { _all: true },
      }),
      // Les ventes Flaix (08/12/2026, Rémi : « ce sont la même société, pas de
      // différence de CA », ADR-0026) : une commande Flaix n'a pas d'`Order`,
      // son montant vit sur son suivi. `_count` d'une colonne = ses valeurs non nulles.
      // REMISES, depuis le 01/12/2026 (Rémi, 14/12 : « une seule date » avec
      // les écrans du club) — ou depuis `VENTES_FLAIX_DEPUIS` si elle est posée.
      this.prisma.suiviCommandeFlaix.aggregate({
        where: { ...perimetreVentesFlaix(debutVentesFlaix()), ...horsEssais(essais) },
        _sum: { totalTtcCentimes: true, totalHtCentimes: true },
        _count: { _all: true, totalTtcCentimes: true, totalHtCentimes: true },
      }),
      this.prisma.user.count(),
      // Les vrais clients (Rémi, 22/12) : ni personnel, ni admins, ni archivés,
      // inscrits ou ayant commandé depuis la sortie sur les stores.
      this.prisma.user.count({ where: perimetreClientsReels() }),
      this.prisma.organization.count(),
    ]);

    const caBaseTtcCents = agg._sum.totalCents ?? 0;
    const ventilation = await ventilationCommandes(this.prisma, caBreakEat, caBaseTtcCents);
    // Les ventes de l'ancienne plateforme s'ajoutent (variables Railway) :
    // le tableau dit le total depuis l'ouverture — voir `historique-ventes.ts`.
    // La ventilation par taux de TVA reste celle de la base seule.
    const historique = lireHistoriqueVentes();
    // Le chiffre officiel Flaix (variables Railway), arrêté à `VENTES_FLAIX_DEPUIS`,
    // plus les commandes suivies depuis.
    const officielFlaix = lireHistoriqueFlaix();
    const flaix = {
      commandes: officielFlaix.commandes + aggFlaix._count._all,
      caTtcCents: officielFlaix.caTtcCents + (aggFlaix._sum.totalTtcCentimes ?? 0),
      caHtCents: officielFlaix.caHtCents + (aggFlaix._sum.totalHtCentimes ?? 0),
      commandesSansHt: aggFlaix._count._all - aggFlaix._count.totalHtCentimes,
    };
    const caTtcCents = caBaseTtcCents + historique.caTtcCents + flaix.caTtcCents;
    const caHtCents = ventilation.htCents + historique.caHtCents + flaix.caHtCents;
    const commandesHorsFlaix = agg._count._all + historique.commandes;
    const ordersCount = commandesHorsFlaix + flaix.commandes;

    // Le panier moyen ne divise que par les commandes dont le montant est
    // connu : un suivi Flaix d'avant le 05/12 sans total le ferait baisser à tort.
    const avecTtc = commandesHorsFlaix + officielFlaix.commandes + aggFlaix._count.totalTtcCentimes;
    const avecHt = commandesHorsFlaix + officielFlaix.commandes + aggFlaix._count.totalHtCentimes;
    const avgBasketTtcCents = avecTtc > 0 ? Math.round(caTtcCents / avecTtc) : 0;
    const avgBasketHtCents = avecHt > 0 ? Math.round(caHtCents / avecHt) : 0;

    return {
      revenue: {
        caTtcCents,
        caHtCents,
        vatRate: tauxMoyenBps(ventilation) / 10_000,
        vatBreakdown: ventilation.tranches,
      },
      ordersCount,
      averageBasket: { htCents: avgBasketHtCents, ttcCents: avgBasketTtcCents },
      flaix,
      accountsCount,
      clientsCount,
      organizationsCount,
    };
  }

  // ─── Organisations (cross-tenant CRUD) ────────────────────────

  /** Lists every organisation with member / event / supplier / group counts. */
  async listOrganizations() {
    return this.prisma.organization.findMany({
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        name: true,
        slug: true,
        status: true,
        logoUrl: true,
        primaryColor: true,
        sport: true,
        ligue: true,
        createdAt: true,
        _count: {
          select: { members: true, events: true, suppliers: true, groups: true },
        },
      },
    });
  }

  /** Returns a single organisation with members + counts. 404 if unknown. */
  async getOrganization(id: string) {
    const org = await this.prisma.organization.findUnique({
      where: { id },
      include: {
        members: {
          include: {
            user: { select: { id: true, email: true, displayName: true, globalRole: true } },
          },
          orderBy: { createdAt: 'asc' },
        },
        _count: {
          select: { members: true, events: true, suppliers: true, groups: true },
        },
      },
    });
    if (!org) throw new NotFoundException('Organization not found');
    return org;
  }

  /**
   * Provisions a new organisation shell (no membership). The SUPER_ADMIN
   * invites the real ORG_ADMIN afterwards. Slug must be globally unique.
   */
  async createOrganization(dto: CreateBackofficeOrgDto) {
    // Une organisation suspendue ou archivée rend son slug ; une active le
    // garde, et le refus le dit en clair.
    // TOUT VÉRIFIER AVANT de libérer un slug archivé (audit Codex du 01/12/2026,
    // 2e passe) : une demande refusée ne doit rien avoir changé.
    const contradiction = contradictionSportLigue(dto.sport, dto.ligue);
    if (contradiction) throw new BadRequestException(contradiction);
    await libererSlugInactif(this.prisma, dto.slug);

    const org = await this.prisma.organization.create({
      data: {
        name: dto.name,
        slug: dto.slug,
        ...(dto.logoUrl ? { logoUrl: dto.logoUrl } : {}),
        ...(dto.sport ? { sport: dto.sport } : {}),
        ...(dto.ligue ? { ligue: dto.ligue } : {}),
      },
    });

    this.logger.log(`[backoffice] Organization created: ${org.id} (${org.slug})`);
    return org;
  }

  /**
   * Updates an organisation's profile and/or branding.
   * Only provided fields are written. A new slug must stay globally unique.
   */
  async updateOrganization(id: string, dto: UpdateBackofficeOrgDto) {
    const org = await this.prisma.organization.findUnique({ where: { id } });
    if (!org) throw new NotFoundException('Organization not found');

    // Le sport et la ligue, tels qu'ils seront APRÈS l'écriture — vérifiés AVANT
    // de libérer un slug archivé (audit Codex du 01/12/2026, 2e passe).
    const contradiction = contradictionSportLigue(
      dto.sport !== undefined ? dto.sport : org.sport,
      dto.ligue !== undefined ? dto.ligue : org.ligue,
    );
    if (contradiction) throw new BadRequestException(contradiction);
    if (dto.slug && dto.slug !== org.slug) {
      await libererSlugInactif(this.prisma, dto.slug);
    }

    const updated = await this.prisma.organization.update({
      where: { id },
      data: {
        ...(dto.name !== undefined && { name: dto.name }),
        ...(dto.slug !== undefined && { slug: dto.slug }),
        ...(dto.logoUrl !== undefined && { logoUrl: dto.logoUrl }),
        ...(dto.primaryColor !== undefined && { primaryColor: dto.primaryColor }),
        ...(dto.description !== undefined && { description: dto.description }),
        ...(dto.sport !== undefined && { sport: dto.sport }),
        ...(dto.ligue !== undefined && { ligue: dto.ligue }),
      },
    });
    // Le sport ou la ligue saisis : les matchs à venir sans blason en reçoivent un.
    if (dto.sport !== undefined || dto.ligue !== undefined) void completerLesBlasons(this.prisma, this.logger);

    this.logger.log(`[backoffice] Organization updated: ${id}`);
    return updated;
  }

  /**
   * Activates (ACTIVE) or deactivates (SUSPENDED) an organisation.
   * Deactivation is a soft lock — data is preserved, but the org is suspended.
   */
  async setOrganizationStatus(id: string, active: boolean) {
    const org = await this.prisma.organization.findUnique({ where: { id } });
    if (!org) throw new NotFoundException('Organization not found');

    const status = active ? OrgStatus.ACTIVE : OrgStatus.SUSPENDED;

    // Une organisation réactivée reprend son slug d'origine s'il est resté
    // libre. S'il a été repris par un club créé entre-temps, elle garde son
    // slug-témoin : la réactiver reste possible, et le slug se renomme ensuite.
    // Bloquer la réactivation pour un identifiant interne serait disproportionné.
    let slugRepris: { slug: string; archivedSlug: null } | undefined;
    if (active && org.archivedSlug) {
      const occupe = await this.prisma.organization.findUnique({
        where: { slug: org.archivedSlug },
        select: { id: true },
      });
      if (!occupe) slugRepris = { slug: org.archivedSlug, archivedSlug: null };
    }

    const updated = await this.prisma.organization.update({
      where: { id },
      data: { status, ...slugRepris },
    });

    this.logger.log(`[backoffice] Organization ${id} status → ${status}`);
    return updated;
  }

  // ─── Utilisateurs (cross-tenant read) ────────────────────────

  /** Liste tous les comptes inscrits avec leurs appartenances d'org. */
  async listUsers() {
    const comptes = await this.prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        email: true,
        archivedEmail: true,
        displayName: true,
        globalRole: true,
        isActive: true,
        createdAt: true,
        memberships: {
          select: {
            orgRole: true,
            organization: { select: { id: true, name: true, slug: true } },
          },
        },
      },
    });

    // Un compte libéré porte une adresse-témoin, illisible dans une liste :
    // on affiche l'adresse d'origine, et on signale qu'elle a été rendue — elle
    // apparaît alors aussi sur le compte neuf qui l'a reprise.
    return comptes.map(({ archivedEmail, ...c }) => ({
      ...c,
      email: archivedEmail ?? c.email,
      adresseLiberee: archivedEmail !== null,
    }));
  }

  /**
   * Archive ou réactive un compte.
   *
   * Archiver plutôt que supprimer : les commandes passées restent rattachées au
   * compte, donc le chiffre d'affaires reste juste. L'effet est immédiat — la
   * stratégie JWT relit `isActive` en base à chaque requête, un jeton déjà émis
   * cesse donc de fonctionner.
   *
   * Deux verrous, parce qu'un archivage mal placé ferme la plateforme sans retour
   * possible (les mots de passe sont hachés, il n'existe pas de « mot de passe
   * oublié » pour le back-office) :
   *  - on ne s'archive pas soi-même ;
   *  - on n'archive pas le dernier SUPER_ADMIN actif.
   */
  async setUserActive(id: string, active: boolean, callerId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: { id: true, email: true, archivedEmail: true, globalRole: true, isActive: true },
    });
    if (!user) throw new NotFoundException('Compte introuvable');

    // Réactiver un compte dont l'adresse a été libérée : il la reprend si
    // personne ne s'en est servi depuis. Sinon, la personne s'est réinscrite —
    // son compte actuel est le neuf, et deux comptes ne peuvent pas partager
    // une adresse.
    let adresseReprise: { email: string; archivedEmail: null } | undefined;
    if (active && user.archivedEmail && user.email === adresseTemoin(user.id)) {
      const occupe = await this.prisma.user.findUnique({
        where: { email: user.archivedEmail },
        select: { id: true },
      });
      if (occupe) {
        throw new ConflictException(
          `L'adresse ${user.archivedEmail} a servi à une nouvelle inscription après l'archivage : ` +
            'le compte actuel de cette personne est le nouveau. Réactiver l’ancien créerait deux comptes pour une même adresse.',
        );
      }
      adresseReprise = { email: user.archivedEmail, archivedEmail: null };
    }

    if (!active) {
      if (user.id === callerId) {
        throw new BadRequestException(
          'Vous ne pouvez pas archiver votre propre compte : vous perdriez l’accès au back-office.',
        );
      }
      if (user.globalRole === GlobalRole.SUPER_ADMIN) {
        const autresAdmins = await this.prisma.user.count({
          where: {
            globalRole: GlobalRole.SUPER_ADMIN,
            isActive: true,
            id: { not: user.id },
          },
        });
        if (autresAdmins === 0) {
          throw new BadRequestException(
            'C’est le dernier administrateur plateforme actif : l’archiver rendrait le back-office inaccessible.',
          );
        }
      }
    }

    const updated = await this.prisma.user.update({
      where: { id },
      data: { isActive: active, ...adresseReprise },
      select: { id: true, email: true, displayName: true, globalRole: true, isActive: true },
    });

    // Trace explicite : couper un accès doit rester visible dans les journaux.
    this.logger.warn(
      `[backoffice] Compte ${updated.email} ${active ? 'réactivé' : 'archivé'} par ${callerId}`,
    );
    return updated;
  }

  // ─── Groups (cross-tenant CRUD) ───────────────────────────────

  /**
   * Lists every group across all organisations, with their owning org and
   * member / event counts.
   */
  async listGroups() {
    return this.prisma.group.findMany({
      orderBy: [{ organization: { name: 'asc' } }, { name: 'asc' }],
      select: {
        id: true,
        name: true,
        description: true,
        emailDomain: true,
        createdAt: true,
        organization: { select: { id: true, name: true, slug: true } },
        _count: { select: { members: true, events: true } },
      },
    });
  }

  /** Crée un groupe dans l'organisation indiquée. */
  async createGroup(dto: { orgId: string; name: string; description?: string; emailDomain?: string }) {
    const org = await this.prisma.organization.findUnique({ where: { id: dto.orgId } });
    if (!org) throw new NotFoundException('Organisation introuvable.');

    const existing = await this.prisma.group.findFirst({
      where: { organizationId: dto.orgId, name: dto.name.trim() },
    });
    if (existing) throw new ConflictException(`Un groupe "${dto.name}" existe déjà dans cette organisation.`);

    const group = await this.prisma.group.create({
      data: {
        organizationId: dto.orgId,
        name: dto.name.trim(),
        description: dto.description?.trim() || null,
        emailDomain: dto.emailDomain?.trim().toLowerCase().replace(/^@/, '') || null,
      },
      include: { organization: { select: { id: true, name: true, slug: true } }, _count: { select: { members: true, events: true } } },
    });
    this.logger.log(`[backoffice] Group created: ${group.id} in org ${dto.orgId}`);
    return group;
  }

  /** Supprime définitivement un groupe (cascade sur groupMembers + eventGroups). */
  async deleteGroup(id: string) {
    const group = await this.prisma.group.findUnique({ where: { id } });
    if (!group) throw new NotFoundException('Groupe introuvable.');
    await this.prisma.group.delete({ where: { id } });
    this.logger.log(`[backoffice] Group deleted: ${id}`);
    return { deleted: true };
  }

  // ─── Notifications push (SUPER_ADMIN broadcast) ───────────────

  /**
   * Envoie une notification push immédiate à tous les utilisateurs de la
   * plateforme, ou aux CLIENTS d'un club si orgId est fourni.
   * Purge automatiquement les jetons rejetés par Expo (DeviceNotRegistered).
   *
   * LES CLIENTS DU CLUB, PAS SON ÉQUIPE (BUG-2026-038, tranché par Rémi le
   * 21/11/2026). « Envoyer au club » visait les membres de l'organisation —
   * gérants, opérateurs — alors que le même choix, PROGRAMMÉ, atteignait les
   * clients. Un bouton, deux publics. Le public est désormais celui d'une
   * campagne du club, calculé au même endroit (`ScheduledPushService`) : a
   * commandé OU suit un de ses lieux (ADR-0013). Un seul endroit décide qui
   * est « le club », sinon les deux chemins redivergeraient.
   */
  async sendNotification(dto: SendNotificationDto) {
    // Le public d'une campagne, calculé à UN SEUL endroit pour l'immédiat et
    // le programmé : les clients d'un club, ou tous les comptes actifs
    // (vérification Codex du 22/11/2026).
    const { tokens, userIds } = await this.scheduledPush.destinataires(dto.orgId ?? null, null);

    /*
     * ARCHIVÉ DANS LA CLOCHE, COMME UNE CAMPAGNE PROGRAMMÉE (BUG-2026-047,
     * tranché par Rémi le 22/11/2026 : « les deux boutons font la même
     * chose »). Avant l'envoi et sans dépendre de lui : un client qui a refusé
     * les notifications, ou qui a balayé le message, le retrouve sur sa cloche.
     */
    if (userIds.length > 0) {
      await this.userNotifications.archiver({
        userIds,
        organizationId: dto.orgId ?? null,
        title: dto.title,
        body: dto.body ?? '',
      });
    }

    if (tokens.length === 0) {
      this.logger.log('[backoffice] sendNotification: aucun jeton enregistré pour la cible');
      return { sent: 0, failed: 0, recipients: 0 };
    }

    const messages = tokens.map((token) => ({
      to: token,
      title: dto.title,
      body: dto.body ?? '',
      sound: 'default' as const,
      // Toucher la notification ouvre la cloche (audit Codex du 26/11/2026).
      data: { type: 'campagne' },
    }));

    const result = await this.expoPush.send(messages);

    if (result.invalidTokens.length > 0) {
      await this.pushTokens.purgeInvalid(result.invalidTokens);
    }

    this.logger.log(
      `[backoffice] Push envoyé — cible: ${dto.orgId ?? 'tous'}, tokens: ${tokens.length}, sent: ${result.sent}, failed: ${result.failed}`,
    );

    return { sent: result.sent, failed: result.failed, recipients: tokens.length };
  }

  // ─── Suppression organisation ─────────────────────────────────

  /** Supprime définitivement une organisation (cascade Prisma sur venues, events…). */
  /**
   * Supprime définitivement une organisation.
   *
   * Le bouton n'avait AUCUNE garde, là où la remise à zéro — bien moins
   * destructrice — exige qu'on recopie le nom. Et sa phrase mentait : les
   * commandes ne portent pas de clé étrangère vers l'organisation
   * (`Order.organizationId` est une colonne nue), elles SURVIVAIENT donc à sa
   * suppression. Orphelines, invisibles depuis le moindre écran, et toujours
   * comptées dans les totaux de la plateforme.
   *
   * Deux barrières, reprises de ce qui existait déjà ailleurs :
   *
   *  · RECOPIER LE NOM, comme la remise à zéro. Un bouton seul se clique sur
   *    la mauvaise ligne ; recopier oblige à regarder ce qu'on vise ;
   *  · REFUSER TANT QU'IL RESTE DES COMMANDES, comme la suppression d'un
   *    compte. On renvoie alors vers les deux gestes qui, eux, sont propres :
   *    la remise à zéro (qui efface les commandes pour de bon) ou la
   *    désactivation (qui ferme le club sans rien perdre).
   */
  async deleteOrganization(id: string, confirmation: string) {
    const org = await this.prisma.organization.findUnique({ where: { id } });
    if (!org) throw new NotFoundException('Organization not found');

    if (confirmation.trim() !== org.name) {
      throw new BadRequestException(
        `Confirmation incorrecte. Recopiez exactement le nom du club : « ${org.name} ».`,
      );
    }

    const commandes = await this.prisma.order.count({ where: { organizationId: id } });
    if (commandes > 0) {
      throw new BadRequestException(
        `« ${org.name} » porte ${commandes} commande${commandes > 1 ? 's' : ''}. ` +
          'Les supprimer avec le club les laisserait orphelines, hors de tout écran mais ' +
          'toujours comptées. Faites d’abord une remise à zéro des données — ou désactivez ' +
          'le club, ce qui le ferme sans rien perdre.',
      );
    }

    await this.prisma.organization.delete({ where: { id } });
    this.logger.warn(`[backoffice] Organisation « ${org.name} » (${id}) SUPPRIMÉE`);
    return { deleted: true };
  }

  // ─── Lieux d'essai (22/12/2026) ───────────────────────────────

  /** Le réglage « lieu d'essai » de chaque lieu du club. */
  async lieuxDEssaiDuClub(organizationId: string) {
    const lieux = await this.prisma.venue.findMany({
      where: { organizationId },
      select: { id: true, name: true, lieuDEssai: true, essaiJusquAu: true },
      orderBy: { createdAt: 'asc' },
    });
    return lieux.map((l) => ({
      venueId: l.id,
      nom: l.name,
      lieuDEssai: l.lieuDEssai,
      essaiJusquAu: l.essaiJusquAu?.toISOString() ?? null,
    }));
  }

  /**
   * Marque un lieu d'essai, le dit passé en réel à une date, ou le rend réel
   * depuis toujours. Tous les chiffres (CA, commandes, clients, fréquentation,
   * BreakEat comme Flaix) lisent ce réglage à chaque calcul : rien n'est
   * effacé, tout se défait.
   */
  async reglerLieuDEssai(venueId: string, dto: { lieuDEssai: boolean; essaiJusquAu?: string | null }) {
    const lieu = await this.prisma.venue.findUnique({ where: { id: venueId }, select: { id: true, name: true } });
    if (!lieu) throw new NotFoundException('Lieu introuvable.');
    const jusquAu = dto.lieuDEssai && dto.essaiJusquAu ? new Date(dto.essaiJusquAu) : null;
    const maj = await this.prisma.venue.update({
      where: { id: venueId },
      data: { lieuDEssai: dto.lieuDEssai, essaiJusquAu: jusquAu },
      select: { id: true, name: true, lieuDEssai: true, essaiJusquAu: true },
    });
    this.logger.warn(
      `[backoffice] Lieu « ${lieu.name} » (${venueId}) : ` +
        (!dto.lieuDEssai
          ? 'lieu réel — toutes ses commandes comptent'
          : jusquAu
            ? `passé en réel le ${jusquAu.toISOString()} — les commandes d'avant restent hors des chiffres`
            : 'lieu d’essai — aucune commande ne compte'),
    );
    return {
      venueId: maj.id,
      nom: maj.name,
      lieuDEssai: maj.lieuDEssai,
      essaiJusquAu: maj.essaiJusquAu?.toISOString() ?? null,
    };
  }

  // ─── Notifications programmées (SUPER_ADMIN cross-tenant) ─────

  /** Crée un push programmé. orgId absent = broadcast plateforme. */
  async scheduleNotification(dto: ScheduleNotificationDto) {
    const when = new Date(dto.scheduledAt);
    if (isNaN(when.getTime())) throw new BadRequestException('Date invalide.');
    if (when <= new Date()) throw new BadRequestException('La date doit être dans le futur.');
    if (dto.orgId) {
      const org = await this.prisma.organization.findUnique({ where: { id: dto.orgId } });
      if (!org) throw new NotFoundException('Organisation introuvable.');
    }
    const push = await this.prisma.scheduledPush.create({
      data: {
        ...(dto.orgId ? { organization: { connect: { id: dto.orgId } } } : {}),
        kind: 'PUSH',
        title: dto.title.trim(),
        body: dto.body?.trim() ?? '',
        scheduledAt: when,
      },
      include: { organization: { select: { id: true, name: true } } },
    });
    this.logger.log(`[backoffice] Notification programmée: ${push.id} à ${when.toISOString()}`);
    return push;
  }

  /** Liste tous les pushs programmés (toutes orgs confondues). */
  async listScheduledNotifications() {
    return this.prisma.scheduledPush.findMany({
      orderBy: { scheduledAt: 'asc' },
      include: { organization: { select: { id: true, name: true } } },
    });
  }

  /** Annule un push PENDING. */
  async cancelScheduledNotification(id: string) {
    const push = await this.prisma.scheduledPush.findUnique({ where: { id } });
    if (!push) throw new NotFoundException('Notification introuvable.');
    if (push.status !== 'PENDING') throw new BadRequestException('Seules les notifications en attente peuvent être annulées.');
    return this.prisma.scheduledPush.update({ where: { id }, data: { status: 'CANCELLED' } });
  }

  // ─── Private helpers ──────────────────────────────────────────

  /**
   * Supprime DÉFINITIVEMENT un compte de la base.
   *
   * Pendant de `setUserActive` : archiver coupe l'accès en gardant tout,
   * supprimer efface. Les deux doivent exister — sans suppression, un compte
   * créé par erreur ou un test encombre la liste pour toujours.
   *
   * Trois refus, dans cet ordre :
   *  - soi-même : on se fermerait la porte du back-office ;
   *  - le dernier SUPER_ADMIN actif : plus personne ne pourrait entrer ;
   *  - un compte qui porte des COMMANDES.
   *
   * Ce dernier point n'est pas une précaution de confort : `Order.user` n'a pas
   * de cascade, la base REFUSERAIT l'écriture. Mieux vaut une phrase claire
   * qu'une erreur de contrainte illisible — et surtout, effacer un client
   * effacerait son chiffre d'affaires de la comptabilité. L'archivage est la
   * bonne réponse dans ce cas.
   *
   * Le reste (paniers, jetons, fidélité, appartenances, groupes) cascade.
   */
  async deleteUser(id: string, callerId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: { id: true, email: true, globalRole: true },
    });
    if (!user) throw new NotFoundException('Compte introuvable');

    if (user.id === callerId) {
      throw new BadRequestException(
        'Vous ne pouvez pas supprimer votre propre compte : vous perdriez l’accès au back-office.',
      );
    }

    if (user.globalRole === GlobalRole.SUPER_ADMIN) {
      const autresAdmins = await this.prisma.user.count({
        where: { globalRole: GlobalRole.SUPER_ADMIN, isActive: true, id: { not: user.id } },
      });
      if (autresAdmins === 0) {
        throw new BadRequestException(
          'C’est le dernier administrateur plateforme actif : le supprimer rendrait le back-office inaccessible.',
        );
      }
    }

    const commandes = await this.prisma.order.count({ where: { userId: id } });
    if (commandes > 0) {
      throw new BadRequestException(
        `${user.email} porte ${commandes} commande${commandes > 1 ? 's' : ''} : ` +
          'le supprimer effacerait ce chiffre d’affaires de la comptabilité. ' +
          'Archivez le compte — l’accès est coupé, les données restent.',
      );
    }

    await this.prisma.user.delete({ where: { id } });

    this.logger.warn(`[backoffice] Compte ${user.email} SUPPRIMÉ définitivement par ${callerId}`);
    return { deleted: true, email: user.email };
  }

  /**
   * Remet à zéro les données d'EXPLOITATION d'une organisation.
   *
   * Efface : commandes (avec paiements, lignes, journal, mouvements de
   * fidélité, Live Activity), paniers, événements, buvettes (avec catégories,
   * produits, stocks), points de retrait, comptes de fidélité, notifications
   * programmées.
   *
   * CONSERVE, volontairement :
   *  - l'organisation et son identité visuelle ;
   *  - le LIEU, avec ses coordonnées GPS et ses mots-clés — les ressaisir coûte
   *    du temps, et c'est ce qui rend un lieu découvrable ;
   *  - les ACCÈS (membres), sans quoi plus personne ne pourrait se reconnecter
   *    pour reconfigurer ;
   *  - les groupes, qui portent des invitations extérieures.
   *
   * Le nom doit être recopié à l'identique — voir `ResetOrgDataDto`.
   *
   * Tout se joue dans UNE transaction : un échec à mi-parcours laisserait une
   * organisation à moitié vidée, état pire que celui de départ et bien plus
   * difficile à diagnostiquer.
   */
  // ─── Données de démonstration ────────────────────────────────

  /**
   * Les commandes de l'ancien passage en caisse de démonstration.
   *
   * Jusqu'au 31/08/2026, `demo-checkout` créait de VRAIES commandes, marquées
   * payées (`PAID`, paiement `SUCCEEDED`) sans qu'aucun centime ne bouge. Elles
   * ont un numéro `DEMO-…` et faussent tout ce qui les compte : chiffre
   * d'affaires et TVA de la comptabilité, « Mes commandes » des comptes de
   * test, postes opérateurs où elles attendent encore, créneaux qu'elles
   * occupent — et elles empêchent de supprimer un compte de test.
   */
  private static readonly PREFIXE_DEMO = 'DEMO-';
  static readonly PHRASE_PURGE_DEMO = 'PURGER LA DEMO';

  /** Ce qu'une purge effacerait — à montrer AVANT de la proposer. */
  async apercuDemo() {
    const commandes = await this.prisma.order.findMany({
      where: { publicOrderNumber: { startsWith: BackofficeService.PREFIXE_DEMO } },
      select: { organizationId: true, userId: true, totalCents: true, createdAt: true },
      orderBy: { createdAt: 'asc' },
    });

    const orgIds = [...new Set(commandes.map((c) => c.organizationId))];
    const orgs = await this.prisma.organization.findMany({
      where: { id: { in: orgIds } },
      select: { id: true, name: true },
    });
    const nomDe = new Map(orgs.map((o) => [o.id, o.name]));

    const parOrganisation = orgIds.map((id) => {
      const lot = commandes.filter((c) => c.organizationId === id);
      return {
        organizationId: id,
        // Une organisation supprimée depuis laisse des commandes orphelines.
        nom: nomDe.get(id) ?? '(organisation supprimée)',
        commandes: lot.length,
        montantCents: lot.reduce((t, c) => t + c.totalCents, 0),
      };
    });

    return {
      commandes: commandes.length,
      montantCents: commandes.reduce((t, c) => t + c.totalCents, 0),
      comptes: new Set(commandes.map((c) => c.userId)).size,
      plusAncienne: commandes[0]?.createdAt ?? null,
      plusRecente: commandes[commandes.length - 1]?.createdAt ?? null,
      parOrganisation,
      phraseConfirmation: BackofficeService.PHRASE_PURGE_DEMO,
    };
  }

  /**
   * Efface les commandes de démonstration, et tout ce qu'elles ont modifié.
   *
   * Supprimer la ligne ne suffit pas : trois traces lui survivraient.
   *  - les PAIEMENTS : leur lien est `SET NULL`, ils resteraient comptés sans
   *    commande ;
   *  - les MOUVEMENTS DE POINTS : sans clé étrangère, ils resteraient, et le
   *    solde du client aurait été débité ou crédité pour rien — on le rétablit ;
   *  - la CHARGE DES CRÉNEAUX : chaque commande y occupait une place.
   * Lignes, historique et Live Activity partent en cascade avec la commande.
   *
   * Une seule transaction : une purge à moitié faite laisserait des soldes
   * corrigés pour des commandes toujours présentes.
   */
  async purgerDemo(confirmation: string) {
    if (confirmation.trim() !== BackofficeService.PHRASE_PURGE_DEMO) {
      throw new BadRequestException(
        `Confirmation incorrecte. Recopiez exactement : « ${BackofficeService.PHRASE_PURGE_DEMO} ».`,
      );
    }

    const bilan = await this.prisma.$transaction(async (tx) => {
      const demo = await tx.order.findMany({
        where: { publicOrderNumber: { startsWith: BackofficeService.PREFIXE_DEMO } },
        select: { id: true, slotId: true },
      });
      const ids = demo.map((c) => c.id);
      if (ids.length === 0) {
        return { commandes: 0, paiements: 0, mouvementsPoints: 0, soldesCorriges: 0, creneaux: 0 };
      }

      // Les points : on annule l'effet de chaque mouvement sur le solde. Un
      // mouvement porte son signe (gain positif, dépense négative) ; l'annuler
      // revient à le soustraire. Le solde ne descend jamais sous zéro — des
      // points gagnés en démo ont pu être dépensés depuis sur une vraie commande.
      const mouvements = await tx.loyaltyTransaction.findMany({
        where: { orderId: { in: ids } },
        select: { accountId: true, points: true },
      });
      const parCompte = new Map<string, number>();
      for (const m of mouvements) {
        parCompte.set(m.accountId, (parCompte.get(m.accountId) ?? 0) + m.points);
      }
      for (const [accountId, effet] of parCompte) {
        const compte = await tx.loyaltyAccount.findUnique({
          where: { id: accountId },
          select: { balance: true },
        });
        if (!compte) continue;
        await tx.loyaltyAccount.update({
          where: { id: accountId },
          data: { balance: Math.max(0, compte.balance - effet) },
        });
      }
      await tx.loyaltyTransaction.deleteMany({ where: { orderId: { in: ids } } });

      // Les créneaux : une place rendue par commande, sans passer sous zéro.
      const parCreneau = new Map<string, number>();
      for (const c of demo) {
        if (c.slotId) parCreneau.set(c.slotId, (parCreneau.get(c.slotId) ?? 0) + 1);
      }
      for (const [slotId, places] of parCreneau) {
        const creneau = await tx.slot.findUnique({
          where: { id: slotId },
          select: { currentLoad: true },
        });
        if (!creneau) continue;
        await tx.slot.update({
          where: { id: slotId },
          data: { currentLoad: Math.max(0, creneau.currentLoad - places) },
        });
      }

      const paiements = (await tx.payment.deleteMany({ where: { orderId: { in: ids } } })).count;
      const commandes = (await tx.order.deleteMany({ where: { id: { in: ids } } })).count;

      return {
        commandes,
        paiements,
        mouvementsPoints: mouvements.length,
        soldesCorriges: parCompte.size,
        creneaux: parCreneau.size,
      };
    });

    this.logger.warn(
      `[backoffice] Purge démo : ${bilan.commandes} commande(s), ${bilan.paiements} paiement(s), ` +
        `${bilan.mouvementsPoints} mouvement(s) de points sur ${bilan.soldesCorriges} solde(s), ` +
        `${bilan.creneaux} créneau(x) libéré(s).`,
    );
    return bilan;
  }

  async resetOrgData(organizationId: string, confirmation: string) {
    const org = await this.prisma.organization.findUnique({
      where: { id: organizationId },
      select: { id: true, name: true },
    });
    if (!org) throw new NotFoundException('Organisation introuvable');

    if (confirmation.trim() !== org.name) {
      throw new BadRequestException(
        `Confirmation incorrecte. Recopiez exactement le nom de l'organisation : « ${org.name} ».`,
      );
    }

    const supprime = await this.prisma.$transaction(async (tx) => {
      // Ordre imposé par les clés étrangères : ce qui pointe vers autre chose
      // part en premier. Les cascades déclarées au schéma couvrent le reste
      // (lignes, paiements, journal, catégories, produits, stocks, créneaux).
      const commandes = (await tx.order.deleteMany({ where: { organizationId } })).count;
      // Les paniers ne portent pas d'organisation : ils cascadent depuis
      // l'événement et la buvette, tous deux effacés plus bas. Les viser
      // directement échouerait à la compilation — et serait redondant.
      const fidelite = (await tx.loyaltyAccount.deleteMany({ where: { organizationId } })).count;
      const notifications = (await tx.scheduledPush.deleteMany({ where: { organizationId } }))
        .count;
      const comptoirs = (await tx.pickupPoint.deleteMany({ where: { organizationId } })).count;
      const evenements = (await tx.event.deleteMany({ where: { organizationId } })).count;
      const buvettes = (await tx.supplier.deleteMany({ where: { organizationId } })).count;

      return { commandes, fidelite, notifications, comptoirs, evenements, buvettes };
    });

    this.logger.warn(
      `Remise à zéro de « ${org.name} » (${organizationId}) : ` +
        `${supprime.evenements} événement(s), ${supprime.buvettes} buvette(s), ` +
        `${supprime.comptoirs} comptoir(s), ${supprime.commandes} commande(s).`,
    );

    return { organization: org.name, supprime };
  }

}
