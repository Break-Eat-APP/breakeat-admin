import {
  BadRequestException,
  Injectable,
  ConflictException,
  NotFoundException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import * as argon2 from 'argon2';
import { PrismaService } from '../../database/prisma.service';
import { GlobalRole, OrgRole } from '../../common/enums/role.enum';
import type { CreateOrganizationDto } from './dto/create-organization.dto';
import type { UpdateOrgBrandingDto } from './dto/update-org-branding.dto';
import { completerLesBlasons } from '../blasons/bibliotheque';
import { contradictionSportLigue } from '../events/blasons';
import type { Organization, OrganizationMember } from '@prisma/client';
import { Prisma, StripeAccountStatus } from '@prisma/client';
import { StripeService } from '../payments/stripe.service';
import {
  ALL_ORG_ROLES,
  MANAGE_ROLES,
  requireOrgAccess,
} from '../../common/helpers/require-org-access';
import { libererSlugInactif } from '../../common/helpers/liberation-archives';

export type OrganizationWithMembers = Organization & {
  members: OrganizationMember[];
};

/** Member row enriched with user info + optional supplier info. */
export type MemberWithDetails = OrganizationMember & {
  user: { id: string; email: string; displayName: string; globalRole: string };
  supplier: { id: string; name: string; status: string } | null;
};

/**
 * Retour d'une invitation. `accountCreated` distingue le compte créé à la volée
 * (le mot de passe provisoire est actif, il faut le transmettre) du compte qui
 * existait déjà (le mot de passe fourni a été ignoré — l'annoncer serait faux).
 */
export type InviteResult =
  | (MemberWithDetails & { accountCreated: boolean; enAttente: false })
  | InvitationEnAttente;

/**
 * Ce que reçoit le club quand il invite un compte QUI EXISTE DÉJÀ : une
 * invitation, pas un membre. La personne l'accepte à sa prochaine connexion.
 */
export type InvitationEnAttente = {
  enAttente: true;
  accountCreated: false;
  invitationId: string;
  orgRole: OrgRole;
  expiresAt: Date;
  user: { id: string; email: string; displayName: string };
};

/** Une invitation reste valable quatorze jours. */
const VALIDITE_INVITATION_MS = 14 * 24 * 60 * 60 * 1000;

/**
 * Rôles qu'un responsable de club (ORG_ADMIN) peut distribuer lui-même.
 *
 * Il équipe son équipe de terrain — les opérateurs du dashboard commandes —
 * mais ne peut pas fabriquer d'autres responsables : donner les clés d'un club
 * reste une décision de la plateforme (SUPER_ADMIN). Sans cette borne, un accès
 * responsable se dupliquerait sans qu'on en garde la trace.
 */
const ROLES_DELEGABLES_PAR_ORG_ADMIN: readonly OrgRole[] = [OrgRole.OPERATOR];

/**
 * OrganizationsService owns all organisation persistence logic.
 *
 * Rules:
 * - When a user creates an org, they automatically become ORG_ADMIN
 * - Only ORG_ADMIN (or SUPER_ADMIN) can add/invite/remove members
 * - Slug must be globally unique
 * - OPERATOR members can be pinned to a specific supplier via supplierId
 */
@Injectable()
export class OrganizationsService {
  private readonly logger = new Logger(OrganizationsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly stripe: StripeService,
  ) {}

  // ─── Encaissement (Stripe Connect, au niveau du CLUB) ────────

  /**
   * Ouvre (ou reprend) l'inscription Stripe DU CLUB.
   *
   * Une seule inscription pour toutes ses buvettes : lui en demander une par
   * comptoir reviendrait à lui faire saisir quatre fois les mêmes coordonnées
   * bancaires, pour une recette éparpillée sur quatre tableaux de bord.
   *
   * Le lien est à usage unique et de courte durée : on en redemande un à chaque
   * appel plutôt que de le conserver.
   */
  async createOnboardingLink(organizationId: string, userId: string) {
    await requireOrgAccess(this.prisma, userId, organizationId, MANAGE_ROLES);

    const org = await this.prisma.organization.findUnique({
      where: { id: organizationId },
      select: { name: true, stripeAccountId: true },
    });
    if (!org) throw new NotFoundException('Organisation introuvable');

    let accountId = org.stripeAccountId;
    if (!accountId) {
      const email = await this.emailAppelant(userId);
      const account = await this.stripe.createConnectAccount({
        email,
        country: 'FR',
        businessName: org.name,
        metadata: { organizationId },
      });
      accountId = account.id;
      await this.prisma.organization.update({
        where: { id: organizationId },
        data: { stripeAccountId: accountId, stripeAccountStatus: StripeAccountStatus.PENDING },
      });
      this.logger.log(`Compte Stripe cree pour le club ${organizationId} : ${accountId}`);
    }

    const link = await this.stripe.createOnboardingLink(accountId);
    return { accountId, url: link.url, expiresAt: link.expires_at };
  }

  /**
   * Les derniers evenements Stripe RECUS par le serveur.
   *
   * Le tableau de bord de Stripe montre ce qu'il a ENVOYE et le code de
   * reponse. Un « 200 vert » y signifie seulement que le serveur a repondu sans
   * erreur -- pas qu'une commande est nee : un evenement peut etre recu, traite,
   * et volontairement ignore. Comparer les deux listes demandait jusqu'ici de
   * faire l'aller-retour entre deux ecrans, en se fiant a la memoire.
   *
   * Ce journal dit ce que NOUS avons recu, quand, et si le traitement est alle
   * au bout. Pour un paiement, il dit surtout si une commande porte bien cet
   * identifiant de paiement -- la seule question qui compte.
   *
   * Volontairement pauvre : type, horodatage, etat. Aucune charge utile, aucun
   * montant, aucune donnee de client. Un journal de diagnostic n'a pas a
   * recopier le contenu des paiements.
   */
  async journalWebhooks(organizationId: string, userId: string) {
    await requireOrgAccess(this.prisma, userId, organizationId, MANAGE_ROLES);

    const evenements = await this.prisma.webhookEvent.findMany({
      orderBy: { receivedAt: 'desc' },
      take: 12,
      select: {
        stripeEventId: true,
        eventType: true,
        receivedAt: true,
        processedAt: true,
      },
    });

    // Pour un paiement, l'identifiant d'intention est ce qui relie l'evenement
    // a une commande. On le lit depuis la ligne de paiement, jamais depuis la
    // charge utile brute.
    const paiements = await this.prisma.payment.findMany({
      where: { createdAt: { gte: new Date(Date.now() - 7 * 24 * 3600 * 1000) } },
      select: { stripePaymentIntentId: true, orderId: true },
    });
    const commandeParIntention = new Map(
      paiements.map((p) => [p.stripePaymentIntentId, p.orderId]),
    );

    return {
      evenements: evenements.map((e) => ({
        id: e.stripeEventId,
        type: e.eventType,
        recuLe: e.receivedAt.toISOString(),
        traite: e.processedAt !== null,
      })),
      paiementsAvecCommande: [...commandeParIntention.entries()].filter(([, o]) => o).length,
      paiementsSansCommande: [...commandeParIntention.entries()].filter(([, o]) => !o).length,
    };
  }

  /**
   * Les deux comptes en presence, cote a cote.
   *
   * Un paiement Connect met en jeu DEUX comptes : celui qui appelle Stripe
   * (notre cle) et celui qui recoit (le club). Ils doivent etre DIFFERENTS --
   * Stripe refuse un virement d'un compte vers lui-meme, avec un message qui
   * ne dit pas lequel des deux est mal renseigne.
   *
   * Sans cet ecran, la reponse vivait dans les journaux du serveur et dans le
   * tableau de bord Stripe, et il fallait comparer a la main deux chaines de
   * vingt caracteres qui se ressemblent. Une soiree y est passee.
   *
   * Rien de secret ici : un identifiant `acct_` s'affiche partout chez Stripe.
   */
  async diagnosticStripe(organizationId: string, userId: string) {
    await requireOrgAccess(this.prisma, userId, organizationId, MANAGE_ROLES);

    const [org, plateforme] = await Promise.all([
      this.prisma.organization.findUnique({
        where: { id: organizationId },
        select: { name: true, stripeAccountId: true, stripeAccountStatus: true },
      }),
      this.stripe.compteDeLaPlateforme(),
    ]);
    if (!org) throw new NotFoundException('Organisation introuvable');

    const memeCompte =
      !!plateforme.accountId &&
      !!org.stripeAccountId &&
      plateforme.accountId === org.stripeAccountId;

    return {
      plateforme: {
        accountId: plateforme.accountId,
        nom: plateforme.nom,
        mode: this.stripe.modeCle,
      },
      club: {
        nom: org.name,
        accountId: org.stripeAccountId,
        etat: org.stripeAccountStatus,
      },
      memeCompte,
      verdict: !plateforme.accountId
        ? 'CLE_INVALIDE'
        : !org.stripeAccountId
          ? 'CLUB_NON_RELIE'
          : memeCompte
            ? 'MEME_COMPTE'
            : 'OK',
    };
  }

  /**
   * Oublie le compte Stripe du club, pour repartir de zero.
   *
   * Ne touche a RIEN chez Stripe : le compte connecte continue d'exister, avec
   * son historique et son solde. On efface seulement le lien de notre cote.
   *
   * Sans cette porte de sortie, un club qui a lie le mauvais compte -- celui
   * d'un environnement de test, un doublon cree en reprenant l'inscription --
   * n'avait aucun moyen d'en changer : « Reprendre l'inscription » reutilise
   * l'identifiant deja enregistre, et le rattrapage passait par la base.
   *
   * Le prochain appui sur « Se connecter a Stripe » creera un compte NEUF.
   */
  async delierStripe(organizationId: string, userId: string) {
    await requireOrgAccess(this.prisma, userId, organizationId, MANAGE_ROLES);

    const org = await this.prisma.organization.findUnique({
      where: { id: organizationId },
      select: { stripeAccountId: true },
    });
    if (!org) throw new NotFoundException('Organisation introuvable');

    const ancien = org.stripeAccountId;
    const maj = await this.prisma.organization.update({
      where: { id: organizationId },
      data: {
        stripeAccountId: null,
        stripeAccountStatus: StripeAccountStatus.NOT_ONBOARDED,
        stripeChargesEnabled: false,
        stripeOnboardedAt: null,
      },
    });

    this.logger.warn(
      `Club ${organizationId} delie de Stripe (ancien compte : ${ancien ?? 'aucun'}). ` +
        'Le compte existe toujours chez Stripe ; seul le lien a ete efface.',
    );
    return maj;
  }

  /** Relit l'etat chez Stripe et le recopie : c'est lui qui fait foi. */
  async refreshStripeStatus(organizationId: string, userId: string) {
    await requireOrgAccess(this.prisma, userId, organizationId, ALL_ORG_ROLES);

    const org = await this.prisma.organization.findUnique({
      where: { id: organizationId },
      select: { stripeAccountId: true },
    });
    if (!org?.stripeAccountId) {
      throw new BadRequestException(
        'Ce club n’a pas encore de compte Stripe — commencez par « Se connecter à Stripe ».',
      );
    }

    const account = await this.stripe.retrieveAccount(org.stripeAccountId);
    const actif = account.charges_enabled === true;
    const statut = actif
      ? StripeAccountStatus.ACTIVE
      : account.details_submitted
        ? StripeAccountStatus.RESTRICTED
        : StripeAccountStatus.PENDING;

    return this.prisma.organization.update({
      where: { id: organizationId },
      data: {
        stripeAccountStatus: statut,
        stripeChargesEnabled: actif,
        ...(actif ? { stripeOnboardedAt: new Date() } : {}),
      },
      select: {
        id: true,
        stripeAccountId: true,
        stripeAccountStatus: true,
        stripeChargesEnabled: true,
      },
    });
  }

  private async emailAppelant(userId: string): Promise<string> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { email: true },
    });
    if (!user) throw new NotFoundException('Utilisateur introuvable');
    return user.email;
  }

  /**
   * Creates a new organisation and adds the creator as ORG_ADMIN.
   * Runs in a transaction to ensure atomicity.
   */
  async create(
    creatorId: string,
    dto: CreateOrganizationDto,
  ): Promise<OrganizationWithMembers> {
    // Même règle qu'au back-office : une organisation inactive rend son slug,
    // une active le garde.
    await libererSlugInactif(this.prisma, dto.slug);

    const organization = await this.prisma.$transaction(async (tx) => {
      const org = await tx.organization.create({
        data: {
          name: dto.name,
          slug: dto.slug,
          settings: (dto.settings ?? {}) as object,
        },
      });

      await tx.organizationMember.create({
        data: {
          userId: creatorId,
          organizationId: org.id,
          orgRole: OrgRole.ORG_ADMIN,
        },
      });

      return tx.organization.findUniqueOrThrow({
        where: { id: org.id },
        include: { members: true },
      });
    });

    this.logger.log(`Organization created: ${organization.id} (${organization.slug}) by user ${creatorId}`);

    return organization;
  }

  /**
   * Interdit à un responsable de club de distribuer un rôle plus large que
   * l'opérateur. Appelé seulement quand l'appelant n'est pas SUPER_ADMIN.
   */
  //
  // Accepte une chaine plutot que `OrgRole` : le role peut venir d'un DTO
  // (enumeration de l'app) ou d'une ligne Prisma (enumeration generee). Les
  // deux portent les memes valeurs mais restent des types distincts ; forcer
  // un cast masquerait un vrai ecart le jour ou elles divergeraient.
  private assertRoleDelegable(role: string): void {
    if (!(ROLES_DELEGABLES_PAR_ORG_ADMIN as readonly string[]).includes(role)) {
      throw new ForbiddenException(
        'Vous ne pouvez créer que des accès opérateur. Un accès manager ou admin est délivré par Break Eat.',
      );
    }
  }

  /**
   * Returns an organisation by id.
   * Throws NotFoundException if not found.
   * Throws ForbiddenException if requesting user is not a member
   * (SUPER_ADMIN bypasses the membership check and can view any org).
   */
  async findById(
    id: string,
    requestingUserId: string,
    callerGlobalRole: string,
  ): Promise<OrganizationWithMembers> {
    const org = await this.prisma.organization.findUnique({
      where: { id },
      include: { members: true },
    });

    if (!org) throw new NotFoundException('Organization not found');

    // SUPER_ADMIN can view any organisation regardless of membership
    if (callerGlobalRole !== GlobalRole.SUPER_ADMIN) {
      const isMember = org.members.some((m) => m.userId === requestingUserId);
      if (!isMember) {
        throw new ForbiddenException('Access denied to this organization');
      }
    }

    return org;
  }

  /**
   * Returns all members of an organisation with user info + optional supplier info.
   * Any member can view the list; SUPER_ADMIN bypasses membership check.
   */
  async getMembers(
    organizationId: string,
    callerId: string,
    callerGlobalRole: string,
  ): Promise<MemberWithDetails[]> {
    if (callerGlobalRole !== GlobalRole.SUPER_ADMIN) {
      const callerMembership = await this.prisma.organizationMember.findUnique({
        where: { userId_organizationId: { userId: callerId, organizationId } },
      });
      if (!callerMembership) {
        throw new ForbiddenException('Access denied to this organization');
      }
    }

    return this.prisma.organizationMember.findMany({
      where: { organizationId },
      include: {
        user: { select: { id: true, email: true, displayName: true, globalRole: true } },
        supplier: { select: { id: true, name: true, status: true } },
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  /**
   * Adds a user as a member of an organisation by userId.
   * Only ORG_ADMIN of that org (or SUPER_ADMIN) can call this.
   * Throws ForbiddenException if the caller lacks the required role.
   * Throws NotFoundException if the target user does not exist.
   * Throws ConflictException if the target is already a member.
   */
  async addMember(
    organizationId: string,
    callerId: string,
    callerGlobalRole: string,
    targetUserId: string,
    role: OrgRole,
  ): Promise<OrganizationMember> {
    // SUPER_ADMIN can add members to any org; otherwise caller must be ORG_ADMIN
    if (callerGlobalRole !== GlobalRole.SUPER_ADMIN) {
      const callerMembership = await this.prisma.organizationMember.findUnique({
        where: { userId_organizationId: { userId: callerId, organizationId } },
      });
      if (!callerMembership || callerMembership.orgRole !== OrgRole.ORG_ADMIN) {
        throw new ForbiddenException('Only ORG_ADMIN can add members');
      }
      // Ajouter un compte par son identifiant, c'est le rattacher sans son
      // accord (16/11/2026). Un club passe par l'invitation par e-mail, que la
      // personne accepte. Aucun écran n'utilisait cette route côté club.
      throw new ForbiddenException(
        'Invitez cette personne par son adresse e-mail : elle acceptera à sa prochaine connexion.',
      );
    }

    // Verify the target user actually exists in the platform
    const targetUser = await this.prisma.user.findUnique({ where: { id: targetUserId } });
    if (!targetUser) {
      throw new NotFoundException(`User ${targetUserId} not found`);
    }

    // Prevent duplicate membership
    const existing = await this.prisma.organizationMember.findUnique({
      where: { userId_organizationId: { userId: targetUserId, organizationId } },
    });
    if (existing) {
      throw new ConflictException('User is already a member of this organization');
    }

    const member = await this.prisma.organizationMember.create({
      data: { userId: targetUserId, organizationId, orgRole: role },
    });

    this.logger.log(
      `Member added: user ${targetUserId} → org ${organizationId} as ${role} (by ${callerId})`,
    );

    return member;
  }

  /**
   * Invites a user by email to join an organisation with a given role.
   * Only ORG_ADMIN (or SUPER_ADMIN) can invite.
   * For OPERATOR role, supplierId pins the operator to a specific supplier.
   * Throws NotFoundException if no user matches the email (they must register first).
   * Throws ConflictException if already a member.
   */
  async inviteByEmail(
    organizationId: string,
    callerId: string,
    callerGlobalRole: string,
    email: string,
    role: OrgRole,
    supplierId?: string,
    /**
     * Mot de passe provisoire : permet d'inviter quelqu'un qui n'a PAS encore
     * de compte (cas courant d'un responsable F&B qu'on intègre). Sans lui, on
     * conserve l'ancien comportement (404 + invitation à créer un compte).
     */
    temporaryPassword?: string,
  ): Promise<InviteResult> {
    // Permission check
    if (callerGlobalRole !== GlobalRole.SUPER_ADMIN) {
      const callerMembership = await this.prisma.organizationMember.findUnique({
        where: { userId_organizationId: { userId: callerId, organizationId } },
      });
      if (!callerMembership || callerMembership.orgRole !== OrgRole.ORG_ADMIN) {
        throw new ForbiddenException('Only ORG_ADMIN can invite members');
      }
      this.assertRoleDelegable(role);
    }

    // ─── TOUT CE QUI PEUT REFUSER, AVANT TOUTE ÉCRITURE ───────
    //
    // Le compte était créé en premier, puis venaient les contrôles. Un refus
    // au contrôle suivant — déjà membre, buvette d'un autre club — laissait
    // donc en base un compte avec un mot de passe provisoire CHOISI PAR
    // QUELQU'UN D'AUTRE, sans appartenance, que rien ne rattachait à personne.
    // L'invitation affichait une erreur, et l'invité pouvait se connecter.
    const normalizedEmail = email.toLowerCase().trim();
    const existant = await this.prisma.user.findUnique({ where: { email: normalizedEmail } });

    if (!existant && !temporaryPassword) {
      throw new NotFoundException(
        `Aucun compte trouvé pour "${email}". Fournissez un mot de passe provisoire pour créer le compte, ou demandez-lui de s'inscrire d'abord.`,
      );
    }

    // Déjà membre ? La question ne se pose que pour un compte qui existe.
    if (existant) {
      const dejaMembre = await this.prisma.organizationMember.findUnique({
        where: { userId_organizationId: { userId: existant.id, organizationId } },
      });
      if (dejaMembre) {
        throw new ConflictException('Cet utilisateur est déjà membre de cette organisation');
      }
    }

    // La buvette, vérifiée AVANT de créer quoi que ce soit : ce contrôle ne
    // dépend pas du compte, il n'a aucune raison de venir après.
    if (supplierId) {
      const supplier = await this.prisma.supplier.findUnique({ where: { id: supplierId } });
      if (!supplier || supplier.organizationId !== organizationId) {
        throw new NotFoundException('Supplier not found in this organization');
      }
    }

    // UN COMPTE QUI EXISTE DÉJÀ N'EST PLUS RATTACHÉ D'OFFICE (16/11/2026).
    //
    // Il l'était, sans l'accord de son propriétaire : un club pouvait faire
    // apparaître chez lui le compte du responsable d'un autre club, ou d'un
    // client. Il reçoit désormais une INVITATION, qu'il accepte ou refuse à sa
    // prochaine connexion. Tant qu'il n'a pas accepté, il n'a aucun droit ici.
    //
    // La plateforme (super admin) ajoute directement : c'est elle qui installe
    // les clubs, et elle répond de ses ajouts.
    if (existant && callerGlobalRole !== GlobalRole.SUPER_ADMIN) {
      return this.inviterCompteExistant(organizationId, callerId, existant, role, supplierId);
    }

    // L'empreinte du mot de passe est calculée HORS transaction : argon2 prend
    // volontairement du temps, et une transaction ouverte pendant ce calcul
    // garderait un verrou pour rien.
    const empreinte = existant ? null : await argon2.hash(temporaryPassword as string);

    // ─── Le compte et l'appartenance naissent ENSEMBLE ────────
    const { member, accountCreated } = await this.prisma.$transaction(async (tx) => {
      const user =
        existant ??
        // Rôle global le plus faible : les droits viennent UNIQUEMENT de
        // l'appartenance à l'organisation, jamais d'un rôle global.
        (await tx.user.create({
          data: {
            email: normalizedEmail,
            passwordHash: empreinte as string,
            displayName: normalizedEmail.split('@')[0] ?? 'Membre',
            globalRole: GlobalRole.CUSTOMER,
            isActive: true,
          },
        }));

      const cree = await tx.organizationMember.create({
        data: {
          userId: user.id,
          organizationId,
          orgRole: role,
          supplierId: supplierId ?? null,
        },
        include: {
          user: { select: { id: true, email: true, displayName: true, globalRole: true } },
          supplier: { select: { id: true, name: true, status: true } },
        },
      });

      return { member: cree, accountCreated: !existant };
    }).catch((e: unknown) => {
      // Deux invitations simultanées pour la même adresse : la contrainte
      // d'unicité a tranché, et la transaction perdante n'a rien laissé
      // derrière elle. Un doublon empêché n'est pas une panne.
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
        throw new ConflictException('Cet utilisateur est déjà membre de cette organisation');
      }
      throw e;
    });

    if (accountCreated) this.logger.log(`Compte créé à l'invitation : ${normalizedEmail}`);
    this.logger.log(
      `Member invited: ${member.user.email} → org ${organizationId} as ${role}${supplierId ? ` (supplier ${supplierId})` : ''} (by ${callerId})`,
    );

    return { ...(member as MemberWithDetails), accountCreated, enAttente: false };
  }

  // ─── Invitations à accepter ───────────────────────────────

  private async inviterCompteExistant(
    organizationId: string,
    callerId: string,
    compte: { id: string; email: string; displayName: string },
    role: OrgRole,
    supplierId?: string,
  ): Promise<InvitationEnAttente> {
    const expiresAt = new Date(Date.now() + VALIDITE_INVITATION_MS);
    // Réinviter RAFRAÎCHIT l'invitation en attente (rôle, buvette, échéance)
    // plutôt que d'échouer : c'est ce qu'on attend d'un « renvoyer ».
    const invitation = await this.prisma.organizationInvitation.upsert({
      where: { userId_organizationId: { userId: compte.id, organizationId } },
      create: {
        userId: compte.id,
        organizationId,
        orgRole: role,
        supplierId: supplierId ?? null,
        invitedById: callerId,
        expiresAt,
      },
      update: { orgRole: role, supplierId: supplierId ?? null, invitedById: callerId, expiresAt },
    });
    this.logger.log(
      `Invitation en attente : ${compte.email} → org ${organizationId} as ${role} (by ${callerId})`,
    );
    return {
      enAttente: true,
      accountCreated: false,
      invitationId: invitation.id,
      orgRole: role,
      expiresAt,
      user: { id: compte.id, email: compte.email, displayName: compte.displayName },
    };
  }

  /**
   * LA PERSONNE ACCEPTE : l'appartenance naît, l'invitation disparaît, dans la
   * même transaction. Seule la personne invitée peut accepter — l'invitation
   * est lue avec SON identifiant, jamais par le seul identifiant d'invitation.
   */
  async accepterInvitation(userId: string, invitationId: string): Promise<OrganizationMember> {
    const invitation = await this.prisma.organizationInvitation.findFirst({
      where: { id: invitationId, userId },
    });
    if (!invitation) throw new NotFoundException('Invitation introuvable.');
    if (invitation.expiresAt.getTime() <= Date.now()) {
      await this.prisma.organizationInvitation.delete({ where: { id: invitation.id } });
      throw new BadRequestException(
        'Cette invitation a expiré. Demandez au club de vous inviter à nouveau.',
      );
    }

    const membre = await this.prisma.$transaction(async (tx) => {
      // L'INVITATION EST CONSOMMÉE EN PREMIER, ET TELLE QU'ELLE A ÉTÉ LUE
      // (audit Codex du 17/11/2026). Lue avant la transaction, elle pouvait
      // expirer entre-temps, ou être réémise par le club avec un autre rôle :
      // on aurait accepté l'ancienne et effacé la nouvelle. Ici, elle ne
      // disparaît que si elle n'a pas bougé et n'a pas expiré ; sinon, rien.
      const consommee = await tx.organizationInvitation.deleteMany({
        where: {
          id: invitation.id,
          userId,
          orgRole: invitation.orgRole,
          supplierId: invitation.supplierId,
          expiresAt: { equals: invitation.expiresAt, gt: new Date() },
        },
      });
      if (consommee.count === 0) {
        throw new ConflictException(
          'Cette invitation vient de changer ou d’expirer. Rouvrez la page pour voir la nouvelle.',
        );
      }
      const deja = await tx.organizationMember.findUnique({
        where: { userId_organizationId: { userId, organizationId: invitation.organizationId } },
      });
      const cree =
        deja ??
        (await tx.organizationMember.create({
          data: {
            userId,
            organizationId: invitation.organizationId,
            orgRole: invitation.orgRole,
            supplierId: invitation.supplierId,
          },
        }));
      return cree;
    });
    this.logger.log(`Invitation acceptée : user ${userId} → org ${invitation.organizationId}`);
    return membre;
  }

  /** La personne refuse : l'invitation disparaît, rien d'autre ne change. */
  async refuserInvitation(userId: string, invitationId: string): Promise<{ refusee: true }> {
    const supprimees = await this.prisma.organizationInvitation.deleteMany({
      where: { id: invitationId, userId },
    });
    if (supprimees.count === 0) throw new NotFoundException('Invitation introuvable.');
    this.logger.log(`Invitation refusée : user ${userId} (invitation ${invitationId})`);
    return { refusee: true };
  }

  /** Les invitations en attente d'un club, pour sa page « Équipe ». */
  async invitationsDuClub(organizationId: string, callerId: string) {
    await requireOrgAccess(this.prisma, callerId, organizationId, MANAGE_ROLES);
    return this.prisma.organizationInvitation.findMany({
      where: { organizationId, expiresAt: { gt: new Date() } },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        orgRole: true,
        expiresAt: true,
        createdAt: true,
        user: { select: { email: true, displayName: true } },
        supplier: { select: { id: true, name: true } },
      },
    });
  }

  /** Le club retire une invitation qu'il a envoyée. */
  async annulerInvitation(
    organizationId: string,
    invitationId: string,
    callerId: string,
    callerGlobalRole: string,
  ): Promise<void> {
    if (callerGlobalRole !== GlobalRole.SUPER_ADMIN) {
      const appelant = await this.prisma.organizationMember.findUnique({
        where: { userId_organizationId: { userId: callerId, organizationId } },
      });
      if (!appelant || appelant.orgRole !== OrgRole.ORG_ADMIN) {
        throw new ForbiddenException('Only ORG_ADMIN can cancel an invitation');
      }
    }
    const supprimees = await this.prisma.organizationInvitation.deleteMany({
      where: { id: invitationId, organizationId },
    });
    if (supprimees.count === 0) throw new NotFoundException('Invitation introuvable.');
  }

  /**
   * Updates the branding fields (logoUrl, primaryColor, description) of an organisation.
   * Only ORG_ADMIN (or SUPER_ADMIN) can update branding.
   */
  async updateBranding(
    organizationId: string,
    callerId: string,
    callerGlobalRole: string,
    dto: UpdateOrgBrandingDto,
  ): Promise<Organization> {
    if (callerGlobalRole !== GlobalRole.SUPER_ADMIN) {
      const callerMembership = await this.prisma.organizationMember.findUnique({
        where: { userId_organizationId: { userId: callerId, organizationId } },
      });
      if (!callerMembership || callerMembership.orgRole !== OrgRole.ORG_ADMIN) {
        throw new ForbiddenException('Only ORG_ADMIN can update organization branding');
      }
    }

    const org = await this.prisma.organization.findUnique({ where: { id: organizationId } });
    if (!org) throw new NotFoundException('Organization not found');
    // Le sport et la ligue, tels qu'ils seront APRÈS l'écriture (audit Codex du 01/12/2026).
    const contradiction = contradictionSportLigue(
      dto.sport !== undefined ? dto.sport : org.sport,
      dto.ligue !== undefined ? dto.ligue : org.ligue,
    );
    if (contradiction) throw new BadRequestException(contradiction);

    const updated = await this.prisma.organization.update({
      where: { id: organizationId },
      data: {
        ...(dto.logoUrl !== undefined && { logoUrl: dto.logoUrl }),
        ...(dto.primaryColor !== undefined && { primaryColor: dto.primaryColor }),
        ...(dto.description !== undefined && { description: dto.description }),
        ...(dto.sport !== undefined && { sport: dto.sport }),
        ...(dto.ligue !== undefined && { ligue: dto.ligue }),
      },
    });
    // Le sport ou la ligue saisis : les matchs à venir sans blason en reçoivent un.
    if (dto.sport !== undefined || dto.ligue !== undefined) void completerLesBlasons(this.prisma, this.logger);

    this.logger.log(`Organization branding updated: ${organizationId} (by ${callerId})`);
    return updated;
  }

  /**
   * Removes a member from an organisation.
   * Only ORG_ADMIN (or SUPER_ADMIN) can remove members.
   * Callers cannot remove themselves.
   */
  /**
   * Redefinit le mot de passe d'un membre.
   *
   * Comble un trou du modele : `inviteByEmail` ne pose un mot de passe qu'a la
   * CREATION du compte. Des lors qu'un compte existait deja, son mot de passe
   * n'etait plus modifiable nulle part — et reinviter la personne echouait sur
   * « deja membre ». Un operateur qui oubliait son mot de passe devenait donc
   * definitivement inaccessible.
   *
   * Le nouveau mot de passe est fourni par l'appelant, comme pour l'invitation :
   * c'est ce qui permet a l'interface de l'AFFICHER. Le generer ici obligerait a
   * le renvoyer dans la reponse, donc a le faire transiter par les journaux
   * serveur en cas de debogage.
   *
   * Garde-fous, calques sur `removeMember` :
   *  - SUPER_ADMIN partout ; sinon ORG_ADMIN de CETTE organisation ;
   *  - un ORG_ADMIN ne peut viser qu'un role delegable (operateur) : sans cela
   *    il prendrait la main sur le compte d'un autre manager ;
   *  - jamais sur soi-meme — ce chemin sert a depanner autrui, et se l'appliquer
   *    contournerait un futur flux de changement de mot de passe personnel.
   */
  async resetMemberPassword(
    organizationId: string,
    memberId: string,
    callerId: string,
    callerGlobalRole: string,
    newPassword: string,
  ): Promise<{ email: string }> {
    const member = await this.prisma.organizationMember.findUnique({
      where: { id: memberId },
      include: { user: { select: { id: true, email: true } } },
    });

    if (!member || member.organizationId !== organizationId) {
      throw new NotFoundException('Member not found');
    }

    if (callerGlobalRole !== GlobalRole.SUPER_ADMIN) {
      const callerMembership = await this.prisma.organizationMember.findUnique({
        where: { userId_organizationId: { userId: callerId, organizationId } },
      });
      if (!callerMembership || callerMembership.orgRole !== OrgRole.ORG_ADMIN) {
        throw new ForbiddenException('Only ORG_ADMIN can reset a member password');
      }
      this.assertRoleDelegable(member.orgRole);
      await this.assertCompteDuClubSeulement(member.userId);
    }

    if (member.userId === callerId) {
      throw new ForbiddenException(
        'Vous ne pouvez pas redefinir votre propre mot de passe par ce chemin.',
      );
    }

    await this.prisma.user.update({
      where: { id: member.userId },
      data: { passwordHash: await argon2.hash(newPassword) },
    });

    // Jamais le mot de passe dans les journaux.
    this.logger.log(
      `Mot de passe redefini pour le membre ${memberId} (org ${organizationId}) par ${callerId}`,
    );

    return { email: member.user.email };
  }
  /**
   * UN CLUB NE REDÉFINIT QUE LES COMPTES QU'IL A LUI-MÊME CRÉÉS (test croisé
   * entre organisations, 16/11/2026).
   *
   * L'invitation par e-mail rattache un compte QUI EXISTE DÉJÀ, sans que son
   * propriétaire l'accepte. Le contrôle de rôle ci-dessus ne regarde que CE
   * club : invité ici comme opérateur, le responsable d'un autre club — ou un
   * client de l'app, ou la plateforme elle-même — passait le contrôle, et son
   * mot de passe pouvait être remplacé. Le compte entier changeait de main,
   * avec ses droits ailleurs.
   *
   * Le compte doit donc n'avoir AUCUNE vie hors de ce club :
   *  - le rôle global le plus faible (jamais la plateforme) ;
   *  - aucune autre organisation ;
   *  - jamais créé par la personne elle-même dans l'app (CGU acceptées) ni
   *    relié à Apple ou Google ;
   *  - aucune commande passée comme client.
   * Sinon, seule la plateforme (super admin) peut le faire.
   */
  private async assertCompteDuClubSeulement(userId: string): Promise<void> {
    const compte = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        globalRole: true,
        cguAcceptedAt: true,
        _count: { select: { memberships: true, orders: true, identities: true } },
      },
    });
    const autonome =
      !compte ||
      compte.globalRole !== GlobalRole.CUSTOMER ||
      compte.cguAcceptedAt !== null ||
      compte._count.memberships > 1 ||
      compte._count.orders > 0 ||
      compte._count.identities > 0;
    if (autonome) {
      throw new ForbiddenException(
        'Ce compte est aussi utilisé en dehors de votre club : seul BreakEat peut ' +
          'redéfinir son mot de passe. La personne peut aussi utiliser « mot de passe oublié ».',
      );
    }
  }

  async removeMember(
    organizationId: string,
    memberId: string,
    callerId: string,
    callerGlobalRole: string,
  ): Promise<void> {
    if (callerGlobalRole !== GlobalRole.SUPER_ADMIN) {
      const callerMembership = await this.prisma.organizationMember.findUnique({
        where: { userId_organizationId: { userId: callerId, organizationId } },
      });
      if (!callerMembership || callerMembership.orgRole !== OrgRole.ORG_ADMIN) {
        throw new ForbiddenException('Only ORG_ADMIN can remove members');
      }
    }

    const member = await this.prisma.organizationMember.findUnique({
      where: { id: memberId },
    });

    if (!member || member.organizationId !== organizationId) {
      throw new NotFoundException('Member not found');
    }

    if (member.userId === callerId) {
      throw new ForbiddenException('You cannot remove yourself from the organization');
    }

    await this.prisma.organizationMember.delete({ where: { id: memberId } });

    this.logger.log(`Member removed: ${memberId} from org ${organizationId} (by ${callerId})`);
  }
}
