import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { OrderStatus, PaymentStatus, OrgStatus, GlobalRole } from '@prisma/client';
import { BackofficeService } from './backoffice.service';
import { PrismaService } from '../../database/prisma.service';
import { ExpoPushService } from '../notifications/expo-push.service';
import { PushTokensService } from '../notifications/push-tokens.service';
import { ScheduledPushService } from '../notifications/scheduled-push.service';
import { UserNotificationsService } from '../notifications/user-notifications.service';
import { perimetreClientsReels } from './clients-reels';

/**
 * Unit tests for BackofficeService.
 *
 * Focus areas:
 *  - KPI math: CA HT derived from TTC at the configured 10% rate, average
 *    baskets, and the divide-by-zero guard when there are no paid orders.
 *  - Organisation CRUD: slug-uniqueness conflicts, 404s, and the
 *    activate/deactivate → ACTIVE/SUSPENDED mapping.
 */
describe('BackofficeService', () => {
  let service: BackofficeService;
  let prisma: {
    order: { aggregate: jest.Mock; count: jest.Mock };
    orderItem: { groupBy: jest.Mock };
    suiviCommandeFlaix: { aggregate: jest.Mock };
    venue: { findMany: jest.Mock };
    event: { findMany: jest.Mock };
    user: {
      count: jest.Mock;
      findUnique: jest.Mock;
      update: jest.Mock;
      delete: jest.Mock;
      findMany: jest.Mock;
    };
    organizationMember: { findMany: jest.Mock };
    organization: {
      count: jest.Mock;
      findMany: jest.Mock;
      findUnique: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
      delete: jest.Mock;
    };
    group: { findMany: jest.Mock };
    $transaction: jest.Mock;
  };

  const expoPush = { send: jest.fn() };
  const pushTokens = { tokensForUsers: jest.fn(), purgeInvalid: jest.fn() };
  const scheduledPush = {
    schedule: jest.fn(),
    list: jest.fn(),
    cancel: jest.fn(),
    resolveAudience: jest.fn(),
    destinataires: jest.fn(),
  };
  const userNotifications = { archiver: jest.fn().mockResolvedValue(0) };

  beforeEach(async () => {
    jest.clearAllMocks();
    prisma = {
      order: { aggregate: jest.fn(), count: jest.fn() },
      // Les lieux d'essai (Rémi, 14/12) : aucun par défaut.
      venue: { findMany: jest.fn().mockResolvedValue([]) },
      event: { findMany: jest.fn().mockResolvedValue([]) },
      // Les ventes Flaix (ADR-0026) : aucune par défaut.
      suiviCommandeFlaix: {
        aggregate: jest.fn().mockResolvedValue({
          _sum: { totalTtcCentimes: null, totalHtCentimes: null },
          _count: { _all: 0, totalTtcCentimes: 0, totalHtCentimes: 0 },
        }),
      },
      // La ventilation TVA lit les lignes de commande groupees par taux.
      // Par defaut : tout a 10 %, le regime historique de la plateforme.
      orderItem: {
        groupBy: jest.fn().mockResolvedValue([
          { vatRateBps: 1000, _sum: { lineTotalCents: 11_000 } },
        ]),
      },
      user: {
        count: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
        findMany: jest.fn(),
      },
      organizationMember: { findMany: jest.fn() },
      organization: {
        count: jest.fn(),
        findMany: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
      group: { findMany: jest.fn() },
      $transaction: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BackofficeService,
        { provide: PrismaService, useValue: prisma },
        // Configured reporting VAT rate = 10% (resto sur place).
        // Notifications push : injectées par le service mais non sollicitées par
        // les cas testés ici (KPIs + CRUD org) → mocks vides suffisants pour la DI.
        { provide: ExpoPushService, useValue: expoPush },
        { provide: PushTokensService, useValue: pushTokens },
        { provide: ScheduledPushService, useValue: scheduledPush },
        { provide: UserNotificationsService, useValue: userNotifications },
      ],
    }).compile();

    service = module.get(BackofficeService);
  });

  it('is defined', () => {
    expect(service).toBeDefined();
  });

  describe('getGlobalKpis', () => {
    it('sans VENTES_FLAIX_DEPUIS, les commandes Flaix remises comptent depuis le 01/12/2026 (Rémi, 14/12)', async () => {
      prisma.order.aggregate.mockResolvedValue({ _sum: { totalCents: 11_000 }, _count: { _all: 4 } });
      prisma.suiviCommandeFlaix.aggregate.mockResolvedValue({
        _sum: { totalTtcCentimes: null, totalHtCentimes: null },
        _count: { _all: 0, totalTtcCentimes: 0, totalHtCentimes: 0 },
      });
      prisma.user.count.mockResolvedValue(1);
      prisma.organization.count.mockResolvedValue(1);
      const avant = { ...process.env };
      delete process.env.VENTES_FLAIX_DEPUIS;
      try {
        const kpis = await service.getGlobalKpis();
        expect(prisma.suiviCommandeFlaix.aggregate).toHaveBeenCalledWith(
          expect.objectContaining({
            where: expect.objectContaining({
              remiseLe: { not: null },
              passeeLe: { gte: new Date('2026-12-01T00:00:00+01:00') },
            }),
          }),
        );
        expect(kpis.revenue.caTtcCents).toBe(11_000);
        expect(kpis.ordersCount).toBe(4);
        expect(kpis.flaix.commandes).toBe(0);
      } finally {
        process.env = avant;
      }
    });

    it('chiffre officiel Flaix + commandes suivies depuis la date d’arrêt, sans doublon', async () => {
      prisma.order.aggregate.mockResolvedValue({ _sum: { totalCents: 11_000 }, _count: { _all: 4 } });
      prisma.suiviCommandeFlaix.aggregate.mockResolvedValue({
        _sum: { totalTtcCentimes: 2_000, totalHtCentimes: 1_800 },
        _count: { _all: 1, totalTtcCentimes: 1, totalHtCentimes: 1 },
      });
      prisma.user.count.mockResolvedValue(1);
      prisma.organization.count.mockResolvedValue(1);
      const avant = { ...process.env };
      process.env.VENTES_FLAIX_DEPUIS = '2026-12-08T00:00:00+01:00';
      process.env.HISTORIQUE_FLAIX_CA_TTC_CENTIMES = '100000';
      process.env.HISTORIQUE_FLAIX_CA_HT_CENTIMES = '88000';
      process.env.HISTORIQUE_FLAIX_COMMANDES = '50';
      try {
        const kpis = await service.getGlobalKpis();
        expect(prisma.suiviCommandeFlaix.aggregate).toHaveBeenCalledWith(
          expect.objectContaining({
            where: expect.objectContaining({ passeeLe: { gte: new Date('2026-12-08T00:00:00+01:00') } }),
          }),
        );
        expect(kpis.revenue.caTtcCents).toBe(11_000 + 100_000 + 2_000);
        expect(kpis.revenue.caHtCents).toBe(10_000 + 88_000 + 1_800);
        expect(kpis.ordersCount).toBe(4 + 50 + 1);
        expect(kpis.flaix).toEqual({ commandes: 51, caTtcCents: 102_000, caHtCents: 89_800, commandesSansHt: 0 });
        expect(kpis.averageBasket.ttcCents).toBe(Math.round(113_000 / 55));
      } finally {
        process.env = avant;
      }
    });

    it('compte les commandes Flaix dans le CA et les commandes (Rémi, 08/12, ADR-0026)', async () => {
      process.env.VENTES_FLAIX_DEPUIS = '2026-12-01';
      prisma.order.aggregate.mockResolvedValue({ _sum: { totalCents: 11_000 }, _count: { _all: 4 } });
      // 3 commandes Flaix non annulées : 2 avec leur total, dont 1 avec son HT.
      prisma.suiviCommandeFlaix.aggregate.mockResolvedValue({
        _sum: { totalTtcCentimes: 3_000, totalHtCentimes: 1_000 },
        _count: { _all: 3, totalTtcCentimes: 2, totalHtCentimes: 1 },
      });
      prisma.user.count.mockResolvedValue(1);
      prisma.organization.count.mockResolvedValue(1);

      const kpis = await service.getGlobalKpis();

      delete process.env.VENTES_FLAIX_DEPUIS;
      expect(prisma.suiviCommandeFlaix.aggregate).toHaveBeenCalledWith({
        where: {
          remiseLe: { not: null },
          etat: { notIn: expect.arrayContaining(['cancelled', 'refunded']) },
          passeeLe: { gte: new Date('2026-12-01') },
        },
        _sum: { totalTtcCentimes: true, totalHtCentimes: true },
        _count: { _all: true, totalTtcCentimes: true, totalHtCentimes: true },
      });
      expect(kpis.revenue.caTtcCents).toBe(11_000 + 3_000);
      expect(kpis.revenue.caHtCents).toBe(10_000 + 1_000);
      expect(kpis.ordersCount).toBe(4 + 3);
      expect(kpis.flaix).toEqual({ commandes: 3, caTtcCents: 3_000, caHtCents: 1_000, commandesSansHt: 2 });
      // Le panier moyen ne compte que les commandes au montant connu.
      expect(kpis.averageBasket.ttcCents).toBe(Math.round(14_000 / 6));
      expect(kpis.averageBasket.htCents).toBe(Math.round(11_000 / 5));
    });

    it('ajoute les ventes de l’ancienne plateforme (variables d’environnement)', async () => {
      prisma.order.aggregate.mockResolvedValue({ _sum: { totalCents: 11_000 }, _count: { _all: 4 } });
      prisma.user.count.mockResolvedValue(42);
      prisma.organization.count.mockResolvedValue(3);
      const avant = { ...process.env };
      // Valeurs fictives : les vrais totaux vivent sur Railway, jamais dans le dépôt public.
      process.env.HISTORIQUE_CA_TTC_CENTIMES = '1234500';
      process.env.HISTORIQUE_CA_HT_CENTIMES = '1100000';
      process.env.HISTORIQUE_COMMANDES = '500';
      try {
        const kpis = await service.getGlobalKpis();
        expect(kpis.revenue.caTtcCents).toBe(11_000 + 1_234_500);
        expect(kpis.revenue.caHtCents).toBe(10_000 + 1_100_000);
        expect(kpis.ordersCount).toBe(4 + 500);
        expect(kpis.averageBasket.ttcCents).toBe(Math.round((11_000 + 1_234_500) / 504));
      } finally {
        process.env = avant;
      }
    });

    it('derives CA HT from TTC at 10% and computes average baskets', async () => {
      // 4 paid orders totalling 11_000 cents TTC (110.00€).
      prisma.order.aggregate.mockResolvedValue({
        _sum: { totalCents: 11_000 },
        _count: { _all: 4 },
      });
      prisma.user.count.mockResolvedValue(42);
      prisma.organization.count.mockResolvedValue(3);

      const kpis = await service.getGlobalKpis();

      // Le MÊME périmètre que les statistiques du club : payé ET non annulé.
      // Cet écran agrégeait toutes les commandes payées, annulations comprises :
      // le même mois affichait deux chiffres d'affaires selon la page ouverte.
      expect(prisma.order.aggregate).toHaveBeenCalledWith({
        where: {
          paymentStatus: PaymentStatus.SUCCEEDED,
          status: { not: OrderStatus.CANCELLED },
        },
        _sum: { totalCents: true },
        _count: { _all: true },
      });

      expect(kpis.revenue.caTtcCents).toBe(11_000);
      // 11000 / 1.10 = 10000 exactly.
      expect(kpis.revenue.caHtCents).toBe(10_000);
      expect(kpis.revenue.vatRate).toBe(0.1);
      expect(kpis.revenue.vatBreakdown).toEqual([
        { vatRateBps: 1000, label: '10 %', ttcCents: 11_000, htCents: 10_000, tvaCents: 1_000 },
      ]);

      expect(kpis.ordersCount).toBe(4);
      // 11000 / 4 = 2750 TTC ; 10000 / 4 = 2500 HT.
      expect(kpis.averageBasket.ttcCents).toBe(2_750);
      expect(kpis.averageBasket.htCents).toBe(2_500);

      expect(kpis.accountsCount).toBe(42);
      expect(kpis.clientsCount).toBe(42);
      // Le second compte ne lit que les vrais clients (Rémi, 22/12).
      expect(prisma.user.count).toHaveBeenCalledWith({ where: perimetreClientsReels() });
      expect(kpis.organizationsCount).toBe(3);
    });

    it('rounds CA HT to the nearest cent for non-round totals', async () => {
      // 999 cents TTC → 999 / 1.10 = 908.18… → rounds to 908.
      prisma.order.aggregate.mockResolvedValue({
        _sum: { totalCents: 999 },
        _count: { _all: 1 },
      });
      prisma.orderItem.groupBy.mockResolvedValue([
        { vatRateBps: 1000, _sum: { lineTotalCents: 999 } },
      ]);
      prisma.user.count.mockResolvedValue(1);
      prisma.organization.count.mockResolvedValue(1);

      const kpis = await service.getGlobalKpis();

      expect(kpis.revenue.caHtCents).toBe(908);
      expect(kpis.averageBasket.htCents).toBe(908);
    });

    it('sépare les trois taux de la restauration', async () => {
      // Une soirée ordinaire : des frites (10 %), de la bière (20 %) et des
      // bouteilles d'eau capsulées vendues à emporter (5,5 %).
      prisma.order.aggregate.mockResolvedValue({
        _sum: { totalCents: 10_000 },
        _count: { _all: 20 },
      });
      prisma.orderItem.groupBy.mockResolvedValue([
        { vatRateBps: 550, _sum: { lineTotalCents: 2_000 } },
        { vatRateBps: 1000, _sum: { lineTotalCents: 5_000 } },
        { vatRateBps: 2000, _sum: { lineTotalCents: 3_000 } },
      ]);
      prisma.user.count.mockResolvedValue(1);
      prisma.organization.count.mockResolvedValue(1);

      const kpis = await service.getGlobalKpis();

      expect(kpis.revenue.vatBreakdown.map((t) => t.label)).toEqual(['5,5 %', '10 %', '20 %']);
      // Un taux unique à 10 % aurait annoncé 9 091 € de HT ; le vrai chiffre
      // est plus bas, parce que la bière porte deux fois plus de TVA.
      expect(kpis.revenue.caHtCents).toBe(1_896 + 4_545 + 2_500);
      expect(kpis.revenue.caHtCents).toBeLessThan(9_091);
      // Le pied de tableau tombe toujours juste.
      expect(kpis.revenue.vatBreakdown.reduce((n, t) => n + t.ttcCents, 0)).toBe(10_000);
    });

    it('returns zeroes and avoids divide-by-zero when there are no paid orders', async () => {
      prisma.order.aggregate.mockResolvedValue({
        _sum: { totalCents: null },
        _count: { _all: 0 },
      });
      prisma.orderItem.groupBy.mockResolvedValue([]);
      prisma.user.count.mockResolvedValue(0);
      prisma.organization.count.mockResolvedValue(0);

      const kpis = await service.getGlobalKpis();

      expect(kpis.revenue.caTtcCents).toBe(0);
      expect(kpis.revenue.caHtCents).toBe(0);
      expect(kpis.ordersCount).toBe(0);
      expect(kpis.averageBasket.ttcCents).toBe(0);
      expect(kpis.averageBasket.htCents).toBe(0);
    });
  });

  describe('createOrganization', () => {
    it('creates an org shell when the slug is free', async () => {
      prisma.organization.findUnique.mockResolvedValue(null);
      prisma.organization.create.mockResolvedValue({ id: 'org-1', name: 'Club X', slug: 'club-x' });

      const result = await service.createOrganization({ name: 'Club X', slug: 'club-x' });

      expect(prisma.organization.create).toHaveBeenCalledWith({
        data: { name: 'Club X', slug: 'club-x' },
      });
      expect(result.id).toBe('org-1');
    });

    // Tout en une fois (28/11/2026) : le logo du club dès la création.
    it('pose le logo du club dès la création', async () => {
      prisma.organization.findUnique.mockResolvedValue(null);
      prisma.organization.create.mockResolvedValue({ id: 'org-1', name: 'Club X', slug: 'club-x' });

      await service.createOrganization({ name: 'Club X', slug: 'club-x', logoUrl: 'https://cdn.example.com/logo.png' });

      expect(prisma.organization.create).toHaveBeenCalledWith({
        data: { name: 'Club X', slug: 'club-x', logoUrl: 'https://cdn.example.com/logo.png' },
      });
    });

    it('rejects the slug of an ACTIVE org with 409', async () => {
      prisma.organization.findUnique.mockResolvedValue({
        id: 'existing', slug: 'club-x', name: 'Club X', status: 'ACTIVE',
      });

      await expect(
        service.createOrganization({ name: 'Club X', slug: 'club-x' }),
      ).rejects.toBeInstanceOf(ConflictException);
      expect(prisma.organization.create).not.toHaveBeenCalled();
    });

    // Une organisation suspendue ne doit plus empêcher un club de revenir :
    // elle rend son slug (voir liberation-archives, et la suite d'intégration).
    it('frees the slug of a SUSPENDED org, then creates', async () => {
      prisma.organization.findUnique.mockResolvedValue({
        id: 'abcdef12-0000', slug: 'club-x', name: 'Ancien', status: 'SUSPENDED',
      });
      prisma.organization.update.mockResolvedValue({});
      prisma.organization.create.mockResolvedValue({ id: 'neuve', slug: 'club-x' });

      await service.createOrganization({ name: 'Club X', slug: 'club-x' });

      expect(prisma.organization.update).toHaveBeenCalledWith({
        where: { id: 'abcdef12-0000' },
        data: { slug: 'club-x--archive-abcdef12', archivedSlug: 'club-x' },
      });
      expect(prisma.organization.create).toHaveBeenCalled();
    });

    // Audit Codex du 01/12/2026, 2e passe : une demande refusée ne change rien.
    it('un sport et une ligue contradictoires : refusé AVANT de toucher au slug archivé', async () => {
      prisma.organization.findUnique.mockResolvedValue({
        id: 'abcdef12-0000', slug: 'club-x', name: 'Ancien', status: 'SUSPENDED',
      });

      await expect(
        service.createOrganization({ name: 'Club X', slug: 'club-x', sport: 'Hockey sur glace', ligue: 'Ligue 1' }),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(prisma.organization.update).not.toHaveBeenCalled();
      expect(prisma.organization.create).not.toHaveBeenCalled();
    });
  });

  describe('updateOrganization', () => {
    it('throws 404 when the org does not exist', async () => {
      prisma.organization.findUnique.mockResolvedValue(null);

      await expect(
        service.updateOrganization('missing', { name: 'New' }),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('rejects a slug already taken by another ACTIVE org', async () => {
      prisma.organization.findUnique
        .mockResolvedValueOnce({ id: 'org-1', slug: 'old-slug' }) // target lookup
        .mockResolvedValueOnce({ id: 'org-2', slug: 'taken', name: 'Autre', status: 'ACTIVE' }); // clash lookup

      await expect(
        service.updateOrganization('org-1', { slug: 'taken' }),
      ).rejects.toBeInstanceOf(ConflictException);
      expect(prisma.organization.update).not.toHaveBeenCalled();
    });

    it('updates only the provided fields', async () => {
      prisma.organization.findUnique.mockResolvedValue({ id: 'org-1', slug: 'club-x' });
      prisma.organization.update.mockResolvedValue({ id: 'org-1', name: 'Renamed' });

      await service.updateOrganization('org-1', { name: 'Renamed' });

      expect(prisma.organization.update).toHaveBeenCalledWith({
        where: { id: 'org-1' },
        data: { name: 'Renamed' },
      });
    });
  });

  describe('setOrganizationStatus', () => {
    it('maps activate → ACTIVE', async () => {
      prisma.organization.findUnique.mockResolvedValue({ id: 'org-1' });
      prisma.organization.update.mockResolvedValue({ id: 'org-1', status: OrgStatus.ACTIVE });

      await service.setOrganizationStatus('org-1', true);

      expect(prisma.organization.update).toHaveBeenCalledWith({
        where: { id: 'org-1' },
        data: { status: OrgStatus.ACTIVE },
      });
    });

    it('maps deactivate → SUSPENDED', async () => {
      prisma.organization.findUnique.mockResolvedValue({ id: 'org-1' });
      prisma.organization.update.mockResolvedValue({ id: 'org-1', status: OrgStatus.SUSPENDED });

      await service.setOrganizationStatus('org-1', false);

      expect(prisma.organization.update).toHaveBeenCalledWith({
        where: { id: 'org-1' },
        data: { status: OrgStatus.SUSPENDED },
      });
    });

    it('throws 404 for an unknown org', async () => {
      prisma.organization.findUnique.mockResolvedValue(null);

      await expect(service.setOrganizationStatus('missing', true)).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });
  });

  // ─── setUserActive ────────────────────────────────────────────
  //
  // Les deux verrous protègent d'un verrouillage définitif : les mots de passe
  // sont hachés et il n'existe aucun « mot de passe oublié » pour le
  // back-office. Un blocage de trop et la plateforme est fermée.

  describe('setUserActive', () => {
    const MOI = 'admin-courant';
    const AUTRE = 'compte-cible';

    it('bloque un compte ordinaire', async () => {
      prisma.user.findUnique.mockResolvedValue({
        id: AUTRE, email: 'test@club.fr', globalRole: GlobalRole.CUSTOMER, isActive: true,
      });
      prisma.user.update.mockResolvedValue({ id: AUTRE, isActive: false });

      await service.setUserActive(AUTRE, false, MOI);

      expect(prisma.user.update).toHaveBeenCalledWith(
        expect.objectContaining({ where: { id: AUTRE }, data: { isActive: false } }),
      );
    });

    it('refuse qu’on se bloque soi-même', async () => {
      prisma.user.findUnique.mockResolvedValue({
        id: MOI, email: 'moi@breakeat.fr', globalRole: GlobalRole.SUPER_ADMIN, isActive: true,
      });

      await expect(service.setUserActive(MOI, false, MOI)).rejects.toBeInstanceOf(
        BadRequestException,
      );
      expect(prisma.user.update).not.toHaveBeenCalled();
    });

    it('refuse de bloquer le dernier administrateur plateforme actif', async () => {
      prisma.user.findUnique.mockResolvedValue({
        id: AUTRE, email: 'admin@breakeat.fr', globalRole: GlobalRole.SUPER_ADMIN, isActive: true,
      });
      prisma.user.count.mockResolvedValue(0); // aucun autre SUPER_ADMIN actif

      await expect(service.setUserActive(AUTRE, false, MOI)).rejects.toBeInstanceOf(
        BadRequestException,
      );
      expect(prisma.user.update).not.toHaveBeenCalled();
    });

    it('accepte de bloquer un administrateur s’il en reste un autre', async () => {
      prisma.user.findUnique.mockResolvedValue({
        id: AUTRE, email: 'admin2@breakeat.fr', globalRole: GlobalRole.SUPER_ADMIN, isActive: true,
      });
      prisma.user.count.mockResolvedValue(1);
      prisma.user.update.mockResolvedValue({ id: AUTRE, isActive: false });

      await expect(service.setUserActive(AUTRE, false, MOI)).resolves.toBeDefined();
    });

    it('rétablit un compte sans passer par les verrous', async () => {
      prisma.user.findUnique.mockResolvedValue({
        id: MOI, email: 'moi@breakeat.fr', globalRole: GlobalRole.SUPER_ADMIN, isActive: false,
      });
      prisma.user.update.mockResolvedValue({ id: MOI, isActive: true });

      await expect(service.setUserActive(MOI, true, MOI)).resolves.toBeDefined();
      expect(prisma.user.count).not.toHaveBeenCalled();
    });

    it('renvoie 404 sur un compte inconnu', async () => {
      prisma.user.findUnique.mockResolvedValue(null);

      await expect(service.setUserActive('inconnu', false, MOI)).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });
  });

  // ─── deleteUser ──────────────────────────────────────────────

  describe('deleteUser', () => {
    const MOI = 'admin-courant';
    const AUTRE = 'user-2';

    beforeEach(() => {
      prisma.order.count.mockResolvedValue(0);
    });

    it('supprime un compte sans commande', async () => {
      prisma.user.findUnique.mockResolvedValue({
        id: AUTRE, email: 'test@club.fr', globalRole: 'CUSTOMER',
      });

      const res = await service.deleteUser(AUTRE, MOI);

      expect(res.deleted).toBe(true);
      expect(prisma.user.delete).toHaveBeenCalledWith({ where: { id: AUTRE } });
    });

    it('refuse un compte porteur de commandes — le CA doit survivre', async () => {
      prisma.user.findUnique.mockResolvedValue({
        id: AUTRE, email: 'client@club.fr', globalRole: 'CUSTOMER',
      });
      prisma.order.count.mockResolvedValue(4);

      await expect(service.deleteUser(AUTRE, MOI)).rejects.toBeInstanceOf(BadRequestException);
      expect(prisma.user.delete).not.toHaveBeenCalled();
    });

    it('refuse qu’on se supprime soi-même', async () => {
      prisma.user.findUnique.mockResolvedValue({
        id: MOI, email: 'moi@breakeat.fr', globalRole: 'SUPER_ADMIN',
      });

      await expect(service.deleteUser(MOI, MOI)).rejects.toBeInstanceOf(BadRequestException);
      expect(prisma.user.delete).not.toHaveBeenCalled();
    });

    it('refuse le dernier administrateur plateforme actif', async () => {
      prisma.user.findUnique.mockResolvedValue({
        id: AUTRE, email: 'admin@breakeat.fr', globalRole: 'SUPER_ADMIN',
      });
      prisma.user.count.mockResolvedValue(0);

      await expect(service.deleteUser(AUTRE, MOI)).rejects.toBeInstanceOf(BadRequestException);
      expect(prisma.user.delete).not.toHaveBeenCalled();
    });

    it('refuse un compte inconnu', async () => {
      prisma.user.findUnique.mockResolvedValue(null);

      await expect(service.deleteUser('inconnu', MOI)).rejects.toBeInstanceOf(NotFoundException);
      expect(prisma.user.delete).not.toHaveBeenCalled();
    });
  });

  // ─── resetOrgData ────────────────────────────────────────────

  describe('resetOrgData', () => {
    const ORG_ID = 'org-1';
    const NOM = 'Les Spartiates';

    /** Transaction mockée : compte les suppressions demandées. */
    function transactionQuiCompte(compte = 3) {
      prisma.$transaction.mockImplementation(async (fn: (tx: unknown) => unknown) =>
        fn({
          order: { deleteMany: jest.fn().mockResolvedValue({ count: compte }) },
          loyaltyAccount: { deleteMany: jest.fn().mockResolvedValue({ count: compte }) },
          scheduledPush: { deleteMany: jest.fn().mockResolvedValue({ count: compte }) },
          pickupPoint: { deleteMany: jest.fn().mockResolvedValue({ count: compte }) },
          event: { deleteMany: jest.fn().mockResolvedValue({ count: compte }) },
          supplier: { deleteMany: jest.fn().mockResolvedValue({ count: compte }) },
        }),
      );
    }

    it('efface les données quand le nom est recopié exactement', async () => {
      prisma.organization.findUnique.mockResolvedValue({ id: ORG_ID, name: NOM });
      transactionQuiCompte(3);

      const res = await service.resetOrgData(ORG_ID, NOM);

      expect(res.organization).toBe(NOM);
      expect(res.supprime.evenements).toBe(3);
      expect(res.supprime.buvettes).toBe(3);
    });

    it('refuse un nom approchant — la confirmation doit être exacte', async () => {
      prisma.organization.findUnique.mockResolvedValue({ id: ORG_ID, name: NOM });

      await expect(service.resetOrgData(ORG_ID, 'les spartiates')).rejects.toBeInstanceOf(
        BadRequestException,
      );
      expect(prisma.$transaction).not.toHaveBeenCalled();
    });

    it('refuse une confirmation vide', async () => {
      prisma.organization.findUnique.mockResolvedValue({ id: ORG_ID, name: NOM });

      await expect(service.resetOrgData(ORG_ID, '   ')).rejects.toBeInstanceOf(
        BadRequestException,
      );
      expect(prisma.$transaction).not.toHaveBeenCalled();
    });

    it('refuse une organisation inconnue', async () => {
      prisma.organization.findUnique.mockResolvedValue(null);

      await expect(service.resetOrgData('inconnue', NOM)).rejects.toBeInstanceOf(
        NotFoundException,
      );
      expect(prisma.$transaction).not.toHaveBeenCalled();
    });

    it('ne touche NI au lieu, NI aux accès, NI aux groupes', async () => {
      prisma.organization.findUnique.mockResolvedValue({ id: ORG_ID, name: NOM });
      const tx: Record<string, { deleteMany: jest.Mock }> = {};
      for (const m of ['order', 'loyaltyAccount', 'scheduledPush', 'pickupPoint', 'event', 'supplier']) {
        tx[m] = { deleteMany: jest.fn().mockResolvedValue({ count: 0 }) };
      }
      // Toute tentative de viser ces tables ferait planter la transaction : le
      // mock ne les expose pas. C'est l'assertion — le lieu et les accès sont
      // ce qui permet de se reconnecter et de reconfigurer après le ménage.
      prisma.$transaction.mockImplementation(async (fn: (t: unknown) => unknown) => fn(tx));

      await service.resetOrgData(ORG_ID, NOM);

      expect(tx.event.deleteMany).toHaveBeenCalledWith({ where: { organizationId: ORG_ID } });
      expect(tx.supplier.deleteMany).toHaveBeenCalledWith({ where: { organizationId: ORG_ID } });
    });
  });

  /**
   * SUPPRIMER UN CLUB — l'opération la plus destructrice de la console, et
   * la seule qui n'avait aucune garde.
   *
   * Les commandes ne portent PAS de clé étrangère vers l'organisation : elles
   * survivaient à sa suppression, orphelines, hors de tout écran mais
   * toujours comptées dans les totaux de la plateforme.
   */
  describe('deleteOrganization', () => {
    const ORG_ID = 'org-1';
    const NOM = 'Les Spartiates';

    it('supprime quand le nom est recopié et qu’aucune commande ne reste', async () => {
      prisma.organization.findUnique.mockResolvedValue({ id: ORG_ID, name: NOM });
      prisma.order.count.mockResolvedValue(0);

      await expect(service.deleteOrganization(ORG_ID, NOM)).resolves.toEqual({ deleted: true });
      expect(prisma.organization.delete).toHaveBeenCalledWith({ where: { id: ORG_ID } });
    });

    it('refuse un nom approchant — comme la remise à zéro', async () => {
      prisma.organization.findUnique.mockResolvedValue({ id: ORG_ID, name: NOM });

      await expect(service.deleteOrganization(ORG_ID, 'Les Spartiate')).rejects.toThrow(
        /Recopiez exactement/,
      );
      expect(prisma.organization.delete).not.toHaveBeenCalled();
      // La vérification du nom passe AVANT le comptage : on ne va pas lire la
      // base pour une saisie qu'on sait déjà fausse.
      expect(prisma.order.count).not.toHaveBeenCalled();
    });

    it('REFUSE tant que le club porte des commandes, et dit quoi faire', async () => {
      prisma.organization.findUnique.mockResolvedValue({ id: ORG_ID, name: NOM });
      prisma.order.count.mockResolvedValue(42);

      const promesse = service.deleteOrganization(ORG_ID, NOM);

      // Le nombre, puis la sortie : un refus qui ne dit pas quoi faire ensuite
      // envoie chercher dans les journaux du serveur.
      await expect(promesse).rejects.toThrow(/42 commandes/);
      await expect(service.deleteOrganization(ORG_ID, NOM)).rejects.toThrow(/remise à zéro/);
      expect(prisma.organization.delete).not.toHaveBeenCalled();
    });

    it('accorde le singulier à une seule commande', async () => {
      prisma.organization.findUnique.mockResolvedValue({ id: ORG_ID, name: NOM });
      prisma.order.count.mockResolvedValue(1);

      await expect(service.deleteOrganization(ORG_ID, NOM)).rejects.toThrow(/1 commande\./);
    });

    it('refuse une organisation inconnue', async () => {
      prisma.organization.findUnique.mockResolvedValue(null);

      await expect(service.deleteOrganization('inconnue', NOM)).rejects.toThrow(
        NotFoundException,
      );
    });
  });
  /**
   * « Envoyer au club » vise les CLIENTS du club, plus son équipe
   * (BUG-2026-038, tranché par Rémi le 21/11/2026).
   */
  describe('sendNotification — le public', () => {
    beforeEach(() => {
      expoPush.send.mockResolvedValue({ sent: 2, failed: 0, invalidTokens: [] });
    });

    it('un club : ses clients, calculés comme une campagne (commandes OU favoris)', async () => {
      scheduledPush.destinataires.mockResolvedValue({
        tokens: ['client-1', 'client-2'],
        userIds: ['u1', 'u2'],
      });

      const r = await service.sendNotification({ orgId: 'org-1', title: 'Match ce soir' });

      expect(scheduledPush.destinataires).toHaveBeenCalledWith('org-1', null);
      expect(expoPush.send.mock.calls[0][0].map((m: { to: string }) => m.to)).toEqual([
        'client-1',
        'client-2',
      ]);
      expect(r.recipients).toBe(2);
    });

    it('un club : son équipe n’est plus visée en tant que telle', async () => {
      scheduledPush.destinataires.mockResolvedValue({ tokens: [], userIds: [] });
      await service.sendNotification({ orgId: 'org-1', title: 'Match ce soir' });
      expect(prisma.organizationMember.findMany).not.toHaveBeenCalled();
    });

    it('un club sans aucun client : rien ne part, rien n’est archivé, et on le dit', async () => {
      scheduledPush.destinataires.mockResolvedValue({ tokens: [], userIds: [] });
      const r = await service.sendNotification({ orgId: 'org-1', title: 'Match ce soir' });
      expect(expoPush.send).not.toHaveBeenCalled();
      expect(userNotifications.archiver).not.toHaveBeenCalled();
      expect(r).toEqual({ sent: 0, failed: 0, recipients: 0 });
    });

    // BUG-2026-047, tranché par Rémi le 22/11 : comme une campagne programmée.
    it('archive dans la cloche AVANT l’envoi, pour tous les clients visés', async () => {
      const ordre: string[] = [];
      userNotifications.archiver.mockImplementation(async () => {
        ordre.push('archive');
        return 2;
      });
      expoPush.send.mockImplementation(async () => {
        ordre.push('envoi');
        return { sent: 1, failed: 0, invalidTokens: [] };
      });
      scheduledPush.destinataires.mockResolvedValue({ tokens: ['client-1'], userIds: ['u1', 'u2'] });

      await service.sendNotification({ orgId: 'org-1', title: 'Happy hour', body: 'Buvette Nord' });

      expect(userNotifications.archiver).toHaveBeenCalledWith({
        userIds: ['u1', 'u2'],
        organizationId: 'org-1',
        title: 'Happy hour',
        body: 'Buvette Nord',
      });
      expect(ordre).toEqual(['archive', 'envoi']);
    });

    it('un client sans appareil joignable retrouve quand même l’annonce dans la cloche', async () => {
      scheduledPush.destinataires.mockResolvedValue({ tokens: [], userIds: ['u1'] });
      const r = await service.sendNotification({ orgId: 'org-1', title: 'Happy hour' });
      expect(userNotifications.archiver).toHaveBeenCalledWith(
        expect.objectContaining({ userIds: ['u1'], body: '' }),
      );
      expect(expoPush.send).not.toHaveBeenCalled();
      expect(r).toEqual({ sent: 0, failed: 0, recipients: 0 });
    });

    it('sans club : le public « à tous » d’une campagne, calculé au même endroit', async () => {
      scheduledPush.destinataires.mockResolvedValue({ tokens: ['j1', 'j2'], userIds: ['u1', 'u2'] });

      await service.sendNotification({ title: 'Annonce' });

      expect(scheduledPush.destinataires).toHaveBeenCalledWith(null, null);
      expect(expoPush.send.mock.calls[0][0].map((m: { to: string }) => m.to)).toEqual(['j1', 'j2']);
      expect(userNotifications.archiver).toHaveBeenCalledWith(
        expect.objectContaining({ userIds: ['u1', 'u2'], organizationId: null }),
      );
    });
  });

  describe('lieux d’essai (Rémi, 22/12/2026)', () => {
    const lieu = { id: 'v-mans', name: 'Le Mans FC' };
    function brancher() {
      const update = jest.fn(({ data }: { data: { lieuDEssai: boolean; essaiJusquAu: Date | null } }) =>
        Promise.resolve({ ...lieu, ...data }),
      );
      (prisma.venue as unknown as Record<string, jest.Mock>).findUnique = jest.fn().mockResolvedValue(lieu);
      (prisma.venue as unknown as Record<string, jest.Mock>).update = update;
      return update;
    }

    it('passé en réel : garde la date, les commandes d’avant restent dehors', async () => {
      const update = brancher();
      const r = await service.reglerLieuDEssai('v-mans', { lieuDEssai: true, essaiJusquAu: '2026-12-23T00:00:00+01:00' });
      expect(update.mock.calls[0][0].data).toEqual({ lieuDEssai: true, essaiJusquAu: new Date('2026-12-23T00:00:00+01:00') });
      expect(r).toEqual({ venueId: 'v-mans', nom: 'Le Mans FC', lieuDEssai: true, essaiJusquAu: '2026-12-22T23:00:00.000Z' });
    });

    it('un vrai lieu n’a pas de date d’essai', async () => {
      const update = brancher();
      await service.reglerLieuDEssai('v-mans', { lieuDEssai: false, essaiJusquAu: '2026-12-23T00:00:00+01:00' });
      expect(update.mock.calls[0][0].data).toEqual({ lieuDEssai: false, essaiJusquAu: null });
    });

    it('un lieu inconnu : 404, rien n’est écrit', async () => {
      const update = brancher();
      (prisma.venue as unknown as Record<string, jest.Mock>).findUnique.mockResolvedValue(null);
      await expect(service.reglerLieuDEssai('x', { lieuDEssai: true })).rejects.toBeInstanceOf(NotFoundException);
      expect(update).not.toHaveBeenCalled();
    });
  });
});
