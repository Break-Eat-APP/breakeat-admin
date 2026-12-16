import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
  Logger,
} from '@nestjs/common';
import { GenreClient, GlobalRole, OrgRole } from '@prisma/client';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';
import { PrismaService } from '../../database/prisma.service';
import { UsersService } from '../users/users.service';
import { GroupsService } from '../groups/groups.service';
import { normaliserTelephone } from '../../common/helpers/telephone';
import { anneeNaissancePlausible, avatarADebloquer, avatarChoisissable } from './avatars';
import type { SafeUser } from '../users/users.service';
import { avancementExploits, avatarsGagnes, type AvancementExploit, type StatsExploits } from './exploits-avatars';

/** Le profil du client, avec ses avatars gagnés et ses exploits (06/12/2026). */
export type ProfilClient = SafeUser & { exploits: AvancementExploit[] };
import { SocialIdentityService, type Fournisseur } from './social-identity.service';
import {
  adresseSupprimee,
  libererCompteArchive,
} from '../../common/helpers/liberation-archives';
import type { RegisterDto } from './dto/register.dto';
import type { LoginDto } from './dto/login.dto';
import type { JwtPayload } from './strategies/jwt.strategy';

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface AuthResponse {
  user: SafeUser;
  accessToken: string;
  refreshToken: string;
}

const REFRESH_TOKEN_EXPIRES_DAYS = 7;
const ACCESS_TOKEN_EXPIRES = '15m';
/**
 * Combien de temps un jeton de renouvellement reste valable APRÈS sa rotation
 * (04/12/2026) : de quoi rejouer une réponse perdue sur un réseau de stade,
 * assez court pour qu'un jeton volé ne serve pas au-delà.
 */
export const GRACE_ROTATION_MS = 60_000;

/**
 * AuthService owns all authentication logic.
 * Rules from ARCHITECTURE.md:
 * - Payment logic must not mix with auth logic
 * - Controllers stay thin — no business logic in controller
 * - Every important action must produce structured logs
 */
/**
 * Le hachage ne sort JAMAIS du service.
 *
 * Trois chemins ramenaient une ligne complete depuis la base ; en oublier un
 * seul aurait envoye le hachage du mot de passe jusque dans l'application.
 */
function sansMotDePasse(ligne: SafeUser & { passwordHash?: string | null }): SafeUser {
  const copie = { ...ligne };
  delete copie.passwordHash;
  return copie;
}

@Injectable()
export class AuthService {

  /**
   * Complète le nom d'un compte SANS jamais écraser ce qui existe.
   *
   * Google renvoie le nom à chaque connexion : un compte créé avant que l'on
   * sache le lire se remplit donc tout seul, à la prochaine ouverture. Mais si
   * le client a corrigé son prénom dans Break Eat, c'est le sien qui reste —
   * un fournisseur ne doit pas réécrire par-dessus une saisie humaine.
   */
  private async completerNom(
    compte: { id: string; firstName: string | null; lastName: string | null },
    prenom: string | null,
    nom: string | null,
  ) {
    const manquants: { firstName?: string; lastName?: string } = {};
    if (!compte.firstName && prenom) manquants.firstName = prenom;
    if (!compte.lastName && nom) manquants.lastName = nom;
    if (Object.keys(manquants).length === 0) return compte as never;

    this.logger.log(`Nom complété sur le compte ${compte.id} (${Object.keys(manquants).join(', ')})`);
    return this.prisma.user.update({ where: { id: compte.id }, data: manquants });
  }

  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly usersService: UsersService,
    private readonly groupsService: GroupsService,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
    private readonly socialIdentity: SocialIdentityService,
  ) {}

  /**
   * Registers a new user and returns tokens.
   * Throws ConflictException if email is taken (from UsersService).
   */
  async register(dto: RegisterDto): Promise<AuthResponse> {
    const user = await this.usersService.create({
      email: dto.email,
      password: dto.password,
      displayName: dto.displayName,
      firstName: dto.firstName,
      lastName: dto.lastName,
      phone: dto.phone,
      cguVersion: dto.cguVersion,
    });

    // Phase 14 — auto-join any group whose emailDomain matches this address.
    await this.syncDomainGroups(user.id, user.email);

    const tokens = await this.generateTokens(user);

    this.logger.log(`User registered: ${user.id} (${user.email})`);

    return { user, ...tokens };
  }

  /**
   * Authenticates a user by email + password.
   * Always throws the same generic error (do not reveal if email exists).
   */
  async login(dto: LoginDto): Promise<AuthResponse> {
    const user = await this.usersService.findByEmailWithPassword(dto.email);

    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // Un compte archivé ne se rouvre pas par son ancien mot de passe. Mais le
    // client doit savoir qu'il peut revenir : l'inscription avec la même
    // adresse lui ouvre un compte neuf (voir liberation-archives).
    if (!user.isActive) {
      throw new UnauthorizedException('Ce compte a été archivé. Vous pouvez vous réinscrire avec la même adresse : un nouveau compte sera créé.');
    }

    // Un compte créé par Apple ou Google n'a JAMAIS eu de mot de passe. Le
    // dire clairement évite au client de s'acharner sur un mot de passe qui
    // n'a jamais existé — et de demander une réinitialisation qui n'aboutirait
    // à rien.
    if (!user.passwordHash) {
      throw new UnauthorizedException(
        'Ce compte se connecte avec Apple ou Google.',
      );
    }

    const passwordValid = await this.usersService.validatePassword(
      dto.password,
      user.passwordHash,
    );

    if (!passwordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { passwordHash: _hash, ...safeUser } = user;

    // Phase 14 — keep domain-based group memberships in sync on every login
    // (covers users created before a matching group existed). Idempotent.
    await this.syncDomainGroups(safeUser.id, safeUser.email);

    const tokens = await this.generateTokens(safeUser);

    this.logger.log(`User logged in: ${user.id} (${user.email})`);

    return { user: safeUser, ...tokens };
  }

  /**
   * Connexion par Apple ou Google.
   *
   * L'ordre compte, et c'est tout le sujet :
   *
   * 1. le SUJET du fournisseur d'abord — stable, il désigne le même humain même
   *    si son adresse a changé depuis ;
   * 2. l'adresse ensuite, et seulement si le fournisseur la certifie : elle
   *    rattache l'inscription rapide au compte déjà ouvert par mot de passe,
   *    pour que le client n'en découvre pas un second, vide de ses commandes ;
   * 3. la création enfin.
   *
   * Rattacher sur une adresse NON certifiée reviendrait à donner le compte de
   * quelqu'un à qui saurait en déclarer l'adresse. C'est exactement pour cela
   * que Facebook n'est pas branché ici : son jeton ne certifie pas l'adresse.
   */
  async connexionSociale(dto: {
    provider: Fournisseur;
    token: string;
    displayName?: string;
    firstName?: string;
    lastName?: string;
  }): Promise<AuthResponse> {
    // Chaque issue laisse une trace. Sans cela, une connexion REUSSIE sur un
    // compte existant etait muette : « aucune ligne » ne distinguait plus une
    // requete jamais arrivee d'une connexion reussie suivie d'une autre panne.
    this.logger.log(`Connexion ${dto.provider} : demande reçue`);
    const identite = await this.socialIdentity.verifier(dto.provider, dto.token);

    // D'où vient le nom, selon le fournisseur : Google l'écrit dans le jeton,
    // Apple le remet à l'application (et une seule fois). On prend ce qui
    // arrive, de l'un ou de l'autre.
    const propre = (v?: string | null) => {
      const t = v?.trim();
      return t ? t : null;
    };
    const prenom = propre(identite.firstName) ?? propre(dto.firstName);
    const nom = propre(identite.lastName) ?? propre(dto.lastName);

    let existante = await this.prisma.userIdentity.findUnique({
      where: {
        provider_subject: { provider: identite.provider, subject: identite.subject },
      },
      include: { user: true },
    });

    let user: SafeUser;

    // Le sujet mène à un compte ARCHIVÉ : la personne revient. Le compte
    // archivé rend son identité et son adresse, et elle repart d'un compte
    // neuf — exactement comme par l'inscription e-mail.
    if (existante && !existante.user.isActive) {
      await libererCompteArchive(this.prisma, { id: existante.user.id });
      this.logger.log(
        `Connexion ${dto.provider} : compte archivé ${existante.user.id} libéré, un compte neuf va être créé`,
      );
      existante = null;
    }

    if (existante) {
      user = sansMotDePasse(existante.user);
      this.logger.log(`Connexion ${dto.provider} réussie : compte existant ${user.id}`);
    } else {
      if (!identite.email || !identite.emailVerifie) {
        this.logger.warn(
          `Connexion ${identite.provider} refusée : adresse ` +
            (identite.email ? 'NON certifiée par le fournisseur' : 'ABSENTE du jeton') +
            ` (sujet ${identite.subject.slice(0, 8)}…)`,
        );
        // Sans adresse certifiée, impossible de créer un compte (l'adresse est
        // la clé) ni de rattacher sans risque. Apple en fournit toujours une à
        // la première autorisation : y arriver signifie que quelque chose s'est
        // perdu en route.
        throw new UnauthorizedException(
          'Le fournisseur n’a pas transmis d’adresse e-mail vérifiée.',
        );
      }

      // Un compte archivé qui porte cette adresse la rend d'abord.
      const libere = await libererCompteArchive(this.prisma, { email: identite.email });
      if (libere) {
        this.logger.log(`Connexion ${dto.provider} : adresse libérée par le compte archivé ${libere}`);
      }

      const deja = await this.prisma.user.findUnique({ where: { email: identite.email } });

      if (deja) {
        // Ne peut plus être archivé ici — il vient d'être libéré — sauf archivage
        // concurrent entre les deux lectures. Refuser reste alors la seule issue.
        if (!deja.isActive) {
          this.logger.warn(`Connexion ${dto.provider} refusée : compte ${deja.id} archivé`);
          throw new UnauthorizedException('Ce compte a été archivé. Vous pouvez vous réinscrire avec la même adresse : un nouveau compte sera créé.');
        }
        user = sansMotDePasse(await this.completerNom(deja, prenom, nom));
        this.logger.log(`Identité ${identite.provider} rattachée au compte ${user.id}`);
      } else {
        const cree = await this.prisma.user.create({
          data: {
            email: identite.email,
            // Aucun mot de passe : il n'y en a jamais eu.
            passwordHash: null,
            // Apple ne donne le nom qu'à la PREMIÈRE autorisation, et jamais
            // ensuite : s'il manque, la partie gauche de l'adresse vaut mieux
            // qu'un champ vide en tête de « Mes commandes ».
            displayName: dto.displayName?.trim() || identite.email.split('@')[0],
            // Pré-remplissent la commande chez Flaix. Sans eux, le client
            // retape son identité à chaque match.
            firstName: prenom,
            lastName: nom,
          },
        });
        user = sansMotDePasse(cree);
        this.logger.log(`Compte créé via ${identite.provider} : ${user.id}`);
      }

      await this.prisma.userIdentity.create({
        data: {
          userId: user.id,
          provider: identite.provider,
          subject: identite.subject,
          email: identite.email,
        },
      });
    }

    await this.syncDomainGroups(user.id, user.email);
    const tokens = await this.generateTokens(user);
    return { user, ...tokens };
  }

  /** Ce que l'application peut proposer — un bouton sans serveur derrière ment. */
  fournisseursDisponibles(): Fournisseur[] {
    return this.socialIdentity.disponibles();
  }

  /**
   * Rotates a refresh token.
   * The old token stays valid for `GRACE_ROTATION_MS` (a lost response can be
   * replayed), then is refused. Throws UnauthorizedException if the token is
   * invalid, expired or revoked.
   */
  async refresh(rawRefreshToken: string): Promise<AuthTokens> {
    const tokenHash = this.hashToken(rawRefreshToken);

    const stored = await this.prisma.refreshToken.findFirst({
      where: { tokenHash },
      include: { user: true },
    });

    if (!stored || stored.expiresAt < new Date()) {
      // `deleteMany` et non `delete` : la ligne peut avoir disparu entre la
      // lecture et la suppression, et un jeton deja parti n'est pas une panne.
      if (stored) {
        await this.prisma.refreshToken.deleteMany({ where: { id: stored.id } });
      }
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    if (!stored.user.isActive) {
      throw new UnauthorizedException('Ce compte a été désactivé.');
    }

    // Rotation AVEC DÉLAI DE GRÂCE (audit Codex du 04/12/2026, « réseau de
    // stade ») : l'ancien jeton n'est plus supprimé sur-le-champ, il expire
    // `GRACE_ROTATION_MS` plus tard. Avant, si la réponse se perdait (réseau
    // du stade qui lâche après que le serveur a fait la rotation), l'app
    // gardait un jeton déjà supprimé : son nouvel essai recevait 401 et le
    // client était déconnecté. Pendant la grâce, le même jeton rend une
    // nouvelle paire ; ensuite, il est refusé (et sa ligne supprimée, plus
    // haut). Deux appels simultanés passent tous les deux, sans 500.
    //
    // `updateMany` borné : seule la première rotation raccourcit la vie du
    // jeton ; un appel dans la grâce ne la prolonge pas.
    const finDeGrace = new Date(Date.now() + GRACE_ROTATION_MS);
    const rotation = await this.prisma.refreshToken.updateMany({
      where: { id: stored.id, expiresAt: { gt: finDeGrace } },
      data: { expiresAt: finDeGrace },
    });
    if (rotation.count === 0) {
      // Déjà dans sa grâce — ou révoqué entre-temps (déconnexion, mot de
      // passe changé) : on vérifie qu'il existe encore et n'a pas expiré.
      const encoreValable = await this.prisma.refreshToken.count({
        where: { id: stored.id, expiresAt: { gt: new Date() } },
      });
      if (encoreValable === 0) {
        throw new UnauthorizedException('Invalid or expired refresh token');
      }
    }

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { passwordHash: _hash, ...safeUser } = stored.user;
    const tokens = await this.generateTokens(safeUser);

    this.logger.log(`Token refreshed for user: ${stored.userId}`);

    return tokens;
  }

  /**
   * Invalidates a refresh token (logout).
   * No error if token not found — logout is idempotent.
   */
  async logout(rawRefreshToken: string): Promise<void> {
    const tokenHash = this.hashToken(rawRefreshToken);
    await this.prisma.refreshToken.deleteMany({ where: { tokenHash } });
  }

  /**
   * Returns the current user from their JWT payload.
   */
  async me(userId: string): Promise<ProfilClient> {
    return this.avecExploits(await this.usersService.findById(userId));
  }

  /**
   * LES EXPLOITS DU CLIENT (06/12/2026) : ses chiffres, tous lieux confondus,
   * et les avatars qu'ils lui font gagner. Un avatar nouvellement gagné est
   * ÉCRIT : il reste acquis (une remise défaite ne le reprend pas).
   */
  private async statsExploits(userId: string): Promise<StatsExploits> {
    const [recompensesRemises, commandes, matchs, gains] = await Promise.all([
      this.prisma.rewardsUtilisation.count({ where: { etat: 'REMISE', portefeuille: { userId } } }),
      this.prisma.suiviCommandeFlaix.count({ where: { userId, remiseLe: { not: null } } }),
      this.prisma.suiviCommandeFlaix.findMany({
        where: { userId, remiseLe: { not: null }, evenementFlaix: { not: null } },
        distinct: ['evenementFlaix'],
        select: { evenementFlaix: true },
      }),
      this.prisma.rewardsCreditCommande.aggregate({
        _sum: { eclairs: true },
        where: { etat: 'CREDITEE', portefeuille: { userId } },
      }),
    ]);
    return { recompensesRemises, commandes, matchs: matchs.length, eclairsGagnes: gains._sum.eclairs ?? 0 };
  }

  private async avecExploits(user: SafeUser): Promise<ProfilClient> {
    const stats = await this.statsExploits(user.id);
    const deja = user.avatarsDebloques ?? [];
    const nouveaux = avatarsGagnes(stats).filter((id) => !deja.includes(id));
    let avatarsDebloques = deja;
    if (nouveaux.length > 0) {
      avatarsDebloques = [...deja, ...nouveaux];
      await this.prisma.user.update({ where: { id: user.id }, data: { avatarsDebloques } });
      this.logger.log(`Avatar(s) gagné(s) : ${nouveaux.join(', ')} sur le compte ${user.id}`);
    }
    return { ...user, avatarsDebloques, exploits: avancementExploits(stats, avatarsDebloques) };
  }

  /**
   * Le client corrige SON profil — prénom, nom, téléphone.
   *
   * Pourquoi cette route existe : jusqu'ici, rien ne permettait d'ajouter un
   * numéro après coup. Un compte ouvert par Apple ou Google n'en a JAMAIS
   * (aucun des deux fournisseurs ne le donne), et ces coordonnées sont
   * exactement ce que la page de commande Flaix demande. Sans elles, le
   * client les retape à chaque match.
   *
   * Un champ laissé VIDE efface la valeur : c'est la seule façon pour un
   * client de retirer un numéro qu'il ne veut plus voir partir chez un
   * partenaire. Un champ ABSENT, lui, ne touche à rien.
   */
  async mettreAJourProfil(
    userId: string,
    dto: {
      firstName?: string;
      lastName?: string;
      phone?: string;
      displayName?: string;
      avatarId?: string;
      genre?: GenreClient | null;
      anneeNaissance?: number | null;
      profilComplete?: boolean;
    },
  ): Promise<ProfilClient> {
    const net = (v?: string) => {
      if (v === undefined) return undefined;
      const t = v.trim();
      return t === '' ? null : t;
    };

    // Typé à la main : `displayName` n'est PAS nullable en base, les trois
    // autres le sont. Un objet construit par étalement perdrait cette nuance
    // et ferait passer un `null` là où la colonne le refuse.
    const data: {
      firstName?: string | null;
      lastName?: string | null;
      phone?: string | null;
      displayName?: string;
      avatarId?: string | null;
      genre?: GenreClient | null;
      anneeNaissance?: number | null;
      profilCompleteLe?: Date;
    } = {};

    // L'AVATAR, LE GENRE ET L'ÂGE (06/12/2026) : facultatifs. Absent : rien ne
    // change ; vide ou `null` : effacé.
    if (dto.avatarId !== undefined) {
      const id = dto.avatarId.trim();
      // Un avatar à cadenas se choisit une fois GAGNÉ : les exploits sont
      // recalculés ici, pas lus dans ce que l'app affiche.
      const debloques = avatarADebloquer(id) ? (await this.me(userId)).avatarsDebloques : [];
      if (id !== '' && !avatarChoisissable(id, debloques)) {
        throw new BadRequestException(
          avatarADebloquer(id) ? 'Cet avatar se débloque plus tard.' : 'Avatar inconnu.',
        );
      }
      data.avatarId = id === '' ? null : id;
    }
    if (dto.genre !== undefined) data.genre = dto.genre;
    if (dto.anneeNaissance !== undefined) {
      if (dto.anneeNaissance !== null && !anneeNaissancePlausible(dto.anneeNaissance)) {
        throw new BadRequestException('Année de naissance à vérifier.');
      }
      data.anneeNaissance = dto.anneeNaissance;
    }
    if (dto.profilComplete === true) data.profilCompleteLe = new Date();

    const prenom = net(dto.firstName);
    const nom = net(dto.lastName);
    const affiche = net(dto.displayName);

    /**
     * LE TÉLÉPHONE PASSE PAR LA NORMALISATION, pas par `net`.
     *
     * `net` ne faisait qu'un `trim()` : trois écritures du même numéro
     * donnaient trois valeurs en base, et le client qui corrigeait son profil
     * en créait une quatrième.
     *
     * L'ABSENCE ET LE VIDE RESTENT DISTINCTS — c'est ce que `net` protégeait,
     * et il faut le garder :
     *
     *   · champ ABSENT (`undefined`) → on ne touche à rien ;
     *   · champ VIDE (`''`) → on EFFACE, et c'est la seule façon pour un
     *     client de retirer un numéro qu'il ne veut plus voir partir chez un
     *     partenaire ;
     *   · champ rempli → la forme E.164.
     *
     * Le DTO a déjà refusé ce qui n'est pas normalisable, donc `null` ici ne
     * peut venir que d'un champ vide.
     */
    const tel = dto.phone === undefined ? undefined : normaliserTelephone(dto.phone);

    if (prenom !== undefined) data.firstName = prenom;
    if (nom !== undefined) data.lastName = nom;
    if (tel !== undefined) data.phone = tel;
    // Le nom d'affichage ne se vide pas : il est en tête de « Mes commandes »,
    // et un vide y laisserait un trou sans explication.
    if (affiche) data.displayName = affiche;

    if (Object.keys(data).length === 0) return this.me(userId);

    const maj = await this.prisma.user.update({ where: { id: userId }, data });
    this.logger.log(
      `Profil mis a jour (${Object.keys(data).join(', ')}) sur le compte ${userId}`,
    );
    return this.avecExploits(sansMotDePasse(maj));
  }

  /**
   * Returns the user profile extended with all organisation memberships.
   * Used by GET /auth/me/memberships for the admin panel.
   * The admin panel calls this once after login to resolve which org the user manages.
   */
  async meWithMemberships(userId: string) {
    return this.usersService.findByIdWithMemberships(userId);
  }

  // ─── Private helpers ──────────────────────────────────────

  /**
   * Best-effort domain-based group enrolment. Never blocks auth: a failure here
   * is logged and swallowed so login/register still succeed.
   */
  private async syncDomainGroups(userId: string, email: string): Promise<void> {
    try {
      await this.groupsService.applyDomainMembershipsForUser(userId, email);
    } catch (err: unknown) {
      this.logger.warn(
        `Domain auto-join failed for user ${userId}: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  }

  private async generateTokens(user: SafeUser): Promise<AuthTokens> {
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      globalRole: user.globalRole,
    };

    const accessToken = this.jwtService.sign(payload, {
      expiresIn: ACCESS_TOKEN_EXPIRES,
    });

    const rawRefreshToken = crypto.randomBytes(64).toString('hex');
    const tokenHash = this.hashToken(rawRefreshToken);

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + REFRESH_TOKEN_EXPIRES_DAYS);

    await this.prisma.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash,
        expiresAt,
      },
    });

    return { accessToken, refreshToken: rawRefreshToken };
  }

  private hashToken(token: string): string {
    return crypto.createHash('sha256').update(token).digest('hex');
  }

  /**
   * LE CLIENT SUPPRIME SON COMPTE.
   *
   * Exigé par Apple (règle 5.1.1(v)) : une app qui permet de créer un compte
   * doit permettre de le supprimer DANS l'app, et les données personnelles
   * doivent réellement partir — une désactivation ne suffit pas.
   *
   * ON ANONYMISE, ON N'EFFACE PAS LA LIGNE. Deux raisons, et la seconde suffit
   * à elle seule :
   *
   *  · la base REFUSE d'effacer un compte qui porte des commandes
   *    (`Order.user` n'a pas de cascade, et c'est délibéré) ;
   *  · effacer ces commandes retirerait leur montant de la comptabilité du
   *    club, des déclarations de TVA et des reçus déjà remis. Le client a le
   *    droit de disparaître, pas de réécrire les comptes de quelqu'un d'autre.
   *
   * Ce qui part : le nom, le prénom, le téléphone, l'adresse, le mot de passe,
   * les connexions Apple/Google, les sessions, les jetons push, les paniers,
   * les notifications reçues, les appartenances aux clubs et aux groupes.
   * Ce qui reste : les commandes et leurs paiements, rattachés à une ligne qui
   * ne désigne plus personne.
   *
   * L'adresse est LIBÉRÉE : se réinscrire plus tard crée un compte neuf, sans
   * aucun lien avec l'ancien. C'est déjà la règle de l'archivage, et pour la
   * même raison — l'app ne vérifie pas les adresses, rendre l'historique à qui
   * sait taper une adresse serait le donner.
   */
  async supprimerMonCompte(userId: string): Promise<{ supprime: true }> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, globalRole: true },
    });
    if (!user) throw new NotFoundException('Compte introuvable.');

    // ── Deux portes qu'on ne se laisse pas claquer dans le dos.
    //
    // Elles ne concernent jamais un client : il n'est ni administrateur de la
    // plateforme, ni administrateur d'un club. Un examinateur de l'App Store
    // crée un compte ordinaire — sa suppression passe sans rien rencontrer.
    if (user.globalRole === GlobalRole.SUPER_ADMIN) {
      const autres = await this.prisma.user.count({
        where: { globalRole: GlobalRole.SUPER_ADMIN, isActive: true, id: { not: userId } },
      });
      if (autres === 0) {
        throw new BadRequestException(
          'Ce compte est le dernier administrateur de la plateforme : le supprimer rendrait ' +
            'le back-office inaccessible. Nommez un autre administrateur d’abord.',
        );
      }
    }

    const administre = await this.prisma.organizationMember.findMany({
      where: { userId, orgRole: OrgRole.ORG_ADMIN },
      select: { organizationId: true, organization: { select: { name: true } } },
    });
    for (const m of administre) {
      const autres = await this.prisma.organizationMember.count({
        where: {
          organizationId: m.organizationId,
          orgRole: OrgRole.ORG_ADMIN,
          userId: { not: userId },
          user: { isActive: true },
        },
      });
      if (autres === 0) {
        throw new BadRequestException(
          `Ce compte est le dernier administrateur de « ${m.organization.name} » : le supprimer ` +
            'laisserait ce club sans personne pour le gérer. Nommez un autre administrateur, ' +
            'puis réessayez.',
        );
      }
    }

    // UNE transaction : un compte à moitié anonymisé — nom effacé mais session
    // toujours valable, ou l'inverse — serait pire que l'état de départ, et
    // invisible depuis l'écran qui vient d'annoncer « compte supprimé ».
    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: userId },
        data: {
          email: adresseSupprimee(userId),
          // `archivedEmail` reste NUL : c'est là qu'un archivage conserve
          // l'adresse d'origine. Une suppression n'a rien à conserver.
          archivedEmail: null,
          displayName: 'Compte supprimé',
          firstName: null,
          lastName: null,
          phone: null,
          // Le profil facultatif (06/12/2026) part avec le reste.
          avatarId: null,
          genre: null,
          anneeNaissance: null,
          avatarsDebloques: [],
          // La carte VOLT ne désigne plus personne (06/12/2026).
          codeMembre: null,
          carteSecret: null,
          passwordHash: null,
          isActive: false,
        },
      }),
      this.prisma.userIdentity.deleteMany({ where: { userId } }),
      this.prisma.refreshToken.deleteMany({ where: { userId } }),
      this.prisma.pushToken.deleteMany({ where: { userId } }),
      this.prisma.cart.deleteMany({ where: { userId } }),
      this.prisma.userNotification.deleteMany({ where: { userId } }),
      // Les lieux suivis disent des habitudes : ils partent avec le compte.
      this.prisma.venueFavorite.deleteMany({ where: { userId } }),
      this.prisma.groupMember.deleteMany({ where: { userId } }),
      this.prisma.organizationMember.deleteMany({ where: { userId } }),
      this.prisma.organizationInvitation.deleteMany({ where: { userId } }),
      // LE COMMENTAIRE D'UNE NOTE EST DU TEXTE ECRIT PAR LA PERSONNE.
      //
      // « le serveur Jean a ete tres sympa » la designe autant que son nom.
      // On l'efface donc, et on garde l'ETOILE : un chiffre de 1 a 5 ne
      // designe personne, et le club perdrait sinon toute sa mesure de
      // qualite a chaque compte supprime.
      this.prisma.orderRating.updateMany({ where: { userId }, data: { comment: null } }),
    ]);

    // Le journal garde l'IDENTIFIANT, jamais l'adresse : la tracer ici
    // reconstituerait ce qu'on vient d'effacer, dans un fichier qu'on
    // conserve bien plus longtemps que la base.
    this.logger.warn(`Compte ${userId} SUPPRIMÉ à la demande de son titulaire.`);
    return { supprime: true };
  }
}
