import { Test, TestingModule } from '@nestjs/testing';
import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { LiveActivityStatus, OrderStatus } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { LiveActivityService } from './live-activity.service';
import { ApnsService } from './apns.service';

const USER_A = 'user-a';
const USER_B = 'user-b';
const ORDER_A = 'order-a';
const ORDER_B = 'order-b';

function okSend() {
  return { ok: true, status: 200, tokenInvalid: false };
}

describe('LiveActivityService', () => {
  let service: LiveActivityService;
  let prisma: {
    order: { findUnique: jest.Mock; update: jest.Mock; updateMany: jest.Mock; findMany: jest.Mock };
    pickupPoint: { findUnique: jest.Mock };
    liveActivity: {
      upsert: jest.Mock;
      findFirst: jest.Mock;
      findMany: jest.Mock;
      update: jest.Mock;
      updateMany: jest.Mock;
    };
    liveActivityFlaix: { findFirst: jest.Mock; update: jest.Mock };
  };
  let apns: { sendLiveActivityUpdate: jest.Mock };

  beforeEach(async () => {
    prisma = {
      order: {
        findUnique: jest.fn().mockResolvedValue({
          id: ORDER_A,
          userId: USER_A,
          status: OrderStatus.PREPARING,
          publicOrderNumber: 'BE-1024',
          estimatedReadyAt: new Date('2026-08-11T19:42:00Z'),
          pickupPointId: 'pp-1',
          slot: null,
        }),
        update: jest.fn().mockResolvedValue({}),
        // La réservation de l'annonce « prête » : obtenue par défaut.
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
        findMany: jest.fn().mockResolvedValue([]),
      },
      pickupPoint: { findUnique: jest.fn().mockResolvedValue({ name: 'Buvette 4' }) },
      // Les activités de commandes Flaix (24/11/2026) : aucune ici.
      liveActivityFlaix: { findFirst: jest.fn().mockResolvedValue(null), update: jest.fn() },
      liveActivity: {
        upsert: jest.fn().mockResolvedValue({ id: 'la-1', orderId: ORDER_A, status: 'ACTIVE' }),
        findFirst: jest.fn(),
        findMany: jest.fn().mockResolvedValue([]),
        update: jest.fn().mockResolvedValue({}),
        updateMany: jest.fn().mockResolvedValue({ count: 0 }),
      },
    };
    apns = { sendLiveActivityUpdate: jest.fn().mockResolvedValue(okSend()) };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        LiveActivityService,
        { provide: PrismaService, useValue: prisma },
        { provide: ApnsService, useValue: apns },
      ],
    }).compile();

    service = module.get(LiveActivityService);
  });

  // ─── Isolation : le point le plus important ──────────────────

  describe('register — isolation entre clients et commandes', () => {
    it('refuse d’enregistrer une activité sur la commande d’un AUTRE client', async () => {
      prisma.order.findUnique.mockResolvedValueOnce({
        id: ORDER_B,
        userId: USER_B,
        status: OrderStatus.PAID,
      });

      await expect(
        service.register({
          userId: USER_A, // ← usurpation
          orderId: ORDER_B,
          activityId: 'act-1',
          pushToken: 'aa'.repeat(20),
        }),
      ).rejects.toBeInstanceOf(ForbiddenException);

      expect(prisma.liveActivity.upsert).not.toHaveBeenCalled();
    });

    it('refuse une commande inexistante', async () => {
      prisma.order.findUnique.mockResolvedValueOnce(null);
      await expect(
        service.register({ userId: USER_A, orderId: 'inconnu', activityId: 'a', pushToken: 'bb'.repeat(20) }),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('enregistre pour le propriétaire, en clé (commande, activité)', async () => {
      await service.register({
        userId: USER_A,
        orderId: ORDER_A,
        activityId: 'act-1',
        pushToken: 'cc'.repeat(20),
      });

      expect(prisma.liveActivity.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { orderId_activityId: { orderId: ORDER_A, activityId: 'act-1' } },
        }),
      );
    });

    it('un second appel met à jour le token (rotation) au lieu de dupliquer', async () => {
      await service.register({
        userId: USER_A,
        orderId: ORDER_A,
        activityId: 'act-1',
        pushToken: 'dd'.repeat(20),
      });
      const call = prisma.liveActivity.upsert.mock.calls[0][0] as { update: { pushToken: string } };
      expect(call.update.pushToken).toBe('dd'.repeat(20));
    });
  });

  describe('unregister', () => {
    it('refuse de terminer l’activité d’un autre client', async () => {
      // findFirst filtre sur (activityId, userId) → rien pour cet utilisateur.
      prisma.liveActivity.findFirst.mockResolvedValueOnce(null);
      await expect(
        service.unregister({ userId: USER_B, activityId: 'act-de-user-a' }),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  // ─── Diffusion ───────────────────────────────────────────────

  describe('pushOrderUpdate', () => {
    it('n’envoie rien quand la commande n’a aucune activité active', async () => {
      prisma.liveActivity.findMany.mockResolvedValueOnce([]);
      expect(await service.pushOrderUpdate(ORDER_A)).toBe(0);
      expect(apns.sendLiveActivityUpdate).not.toHaveBeenCalled();
    });

    it('envoie un update avec l’état construit (numéro, buvette, estimation)', async () => {
      prisma.liveActivity.findMany.mockResolvedValueOnce([
        { id: 'la-1', pushToken: 'tok-1', orderId: ORDER_A },
      ]);

      expect(await service.pushOrderUpdate(ORDER_A)).toBe(1);

      const [token, event, state] = apns.sendLiveActivityUpdate.mock.calls[0];
      expect(token).toBe('tok-1');
      expect(event).toBe('update');
      expect(state).toEqual(
        expect.objectContaining({
          status: 'PREPARING',
          statusLabel: 'En préparation',
          orderNumber: 'BE-1024',
          pickupPoint: 'Buvette 4',
          estimatedReadyAt: '2026-08-11T19:42:00.000Z',
        }),
      );
    });

    it('porte l’arrivée du client — c’est elle qui pilote le bouton du widget', async () => {
      prisma.liveActivity.findMany.mockResolvedValue([
        { id: 'la-1', pushToken: 'tok-1', orderId: ORDER_A },
      ]);

      // Personne au comptoir : le widget doit proposer « Je suis arrivé ».
      prisma.order.findUnique.mockResolvedValueOnce({
        publicOrderNumber: 'BE-1024',
        status: OrderStatus.READY,
        estimatedReadyAt: null,
        pickupPointId: 'pp-1',
        customerArrivedAt: null,
        slot: null,
      });
      await service.pushOrderUpdate(ORDER_A);
      expect(apns.sendLiveActivityUpdate.mock.calls[0][2]).toMatchObject({
        customerArrived: false,
      });

      // Présence annoncée : le bouton cède la place à la confirmation.
      prisma.order.findUnique.mockResolvedValueOnce({
        publicOrderNumber: 'BE-1024',
        status: OrderStatus.READY,
        estimatedReadyAt: null,
        pickupPointId: 'pp-1',
        customerArrivedAt: new Date('2026-08-27T18:10:00Z'),
        slot: null,
      });
      await service.pushOrderUpdate(ORDER_A);
      expect(apns.sendLiveActivityUpdate.mock.calls[1][2]).toMatchObject({
        customerArrived: true,
      });
    });

    it('diffuse à TOUTES les activités actives (plusieurs appareils)', async () => {
      prisma.liveActivity.findMany.mockResolvedValueOnce([
        { id: 'la-1', pushToken: 'tok-1', orderId: ORDER_A },
        { id: 'la-2', pushToken: 'tok-2', orderId: ORDER_A },
      ]);
      expect(await service.pushOrderUpdate(ORDER_A)).toBe(2);
    });

    it('sur commande récupérée : envoie un « end » et clôt l’activité', async () => {
      prisma.order.findUnique.mockResolvedValueOnce({
        publicOrderNumber: 'BE-1024',
        status: OrderStatus.PICKED_UP,
        estimatedReadyAt: null,
        pickupPointId: 'pp-1',
        slot: null,
      });
      prisma.liveActivity.findMany.mockResolvedValueOnce([
        { id: 'la-1', pushToken: 'tok-1', orderId: ORDER_A },
      ]);

      await service.pushOrderUpdate(ORDER_A);

      const [, event, state] = apns.sendLiveActivityUpdate.mock.calls[0];
      expect(event).toBe('end');
      expect(state).toEqual(expect.objectContaining({ status: 'COLLECTED' }));
      expect(prisma.liveActivity.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ status: LiveActivityStatus.ENDED }),
        }),
      );
    });

    it('marque STALE un token rejeté par APNs (410) au lieu de réessayer', async () => {
      prisma.liveActivity.findMany.mockResolvedValueOnce([
        { id: 'la-1', pushToken: 'mort', orderId: ORDER_A },
      ]);
      apns.sendLiveActivityUpdate.mockResolvedValueOnce({
        ok: false,
        status: 410,
        reason: 'Unregistered',
        tokenInvalid: true,
      });

      expect(await service.pushOrderUpdate(ORDER_A)).toBe(0);
      expect(prisma.liveActivity.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ status: LiveActivityStatus.STALE }),
        }),
      );
    });

    it('une panne réseau ne marque PAS le token comme mort', async () => {
      prisma.liveActivity.findMany.mockResolvedValueOnce([
        { id: 'la-1', pushToken: 'tok-1', orderId: ORDER_A },
      ]);
      apns.sendLiveActivityUpdate.mockResolvedValueOnce({
        ok: false,
        status: 0,
        reason: 'ECONNRESET',
        tokenInvalid: false,
      });

      await service.pushOrderUpdate(ORDER_A);
      expect(prisma.liveActivity.update).not.toHaveBeenCalled();
    });
  });

  // ─── Source 1 : transitions Break Eat ────────────────────────

  describe('onOrderStatusChanged', () => {
    it('clôt les activités restantes quand la commande atteint un état final', async () => {
      prisma.liveActivity.findMany.mockResolvedValue([]);
      await service.onOrderStatusChanged(ORDER_A, OrderStatus.PICKED_UP);
      expect(prisma.liveActivity.updateMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { orderId: ORDER_A, status: LiveActivityStatus.ACTIVE },
        }),
      );
    });

    it('n’explose jamais : une erreur interne reste absorbée', async () => {
      prisma.liveActivity.findMany.mockRejectedValueOnce(new Error('DB down'));
      await expect(
        service.onOrderStatusChanged(ORDER_A, OrderStatus.PREPARING),
      ).resolves.toBeUndefined();
    });
  });

  describe('mapWidgetStatus', () => {
    it.each([
      [OrderStatus.PAID, 'CREATED'],
      [OrderStatus.ACCEPTED, 'CREATED'],
      [OrderStatus.PREPARING, 'PREPARING'],
      [OrderStatus.READY, 'READY'],
      [OrderStatus.PICKED_UP, 'COLLECTED'],
      [OrderStatus.COMPLETED, 'COLLECTED'],
      [OrderStatus.CANCELLED, 'CANCELLED'],
      [OrderStatus.RECOVERED, 'CANCELLED'],
    ])('%s → %s', (status, expected) => {
      expect(service.mapWidgetStatus(status)).toBe(expected);
    });
  });

  // ─── Flaix informe, mais ne dépasse pas le comptoir ──────────

  describe('ce que le client voit quand Flaix et le comptoir divergent', () => {
    /** Prépare une commande dans l'état du SERVICE donné. */
    function commandeDansEtat(status: OrderStatus) {
      prisma.order.findUnique.mockResolvedValue({
        id: ORDER_A,
        publicOrderNumber: 'BE-00000001',
        dailyNumber: 7,
        status,
        estimatedReadyAt: null,
        pickupPointId: 'pp-1',
        customerArrivedAt: null,
        slot: null,
        items: [],
      });
      prisma.pickupPoint.findUnique.mockResolvedValue({ name: 'Comptoir' });
    }

    it('REFUSE d’annoncer « prête » si le comptoir prépare encore', async () => {
      // Le défaut : `overrideStatus ?? …` laissait Flaix écraser le comptoir
      // sans condition. Le client lisait « prête », se présentait, et le
      // comptoir ne l'attendait pas. Deux écrans, deux vérités, et c'est le
      // client qui en paie le prix.
      commandeDansEtat(OrderStatus.PREPARING);

      const etat = await service.buildContentState(ORDER_A, 'READY');

      expect(etat?.status).toBe('PREPARING');
    });

    it('commande payée : « Commande envoyée », jamais « reçue » (Rémi, 04/12/2026)', async () => {
      commandeDansEtat(OrderStatus.PAID);

      const etat = await service.buildContentState(ORDER_A);

      expect(etat?.status).toBe('CREATED');
      expect(etat?.statusLabel).toBe('Commande envoyée');
    });

    it('laisse passer « prête » quand le comptoir l’a dit', async () => {
      commandeDansEtat(OrderStatus.READY);

      const etat = await service.buildContentState(ORDER_A, 'READY');

      expect(etat?.status).toBe('READY');
    });

    it('laisse Flaix annoncer un RETARD — elle seule le sait', async () => {
      // Un retard n'est pas une avance : c'est une information que le comptoir
      // n'a pas, et la refuser priverait le client du seul signal utile.
      commandeDansEtat(OrderStatus.PREPARING);

      const etat = await service.buildContentState(ORDER_A, 'DELAYED');

      expect(etat?.status).toBe('DELAYED');
    });

    it('laisse Flaix annuler', async () => {
      commandeDansEtat(OrderStatus.PREPARING);

      const etat = await service.buildContentState(ORDER_A, 'CANCELLED');

      expect(etat?.status).toBe('CANCELLED');
    });

    it('n’empêche pas Flaix de rester EN ARRIÈRE du comptoir', async () => {
      // Le comptoir a fini, Flaix croit encore préparer : on affiche ce que
      // Flaix dit, parce qu'elle affine le libellé et qu'on ne promet rien de
      // plus que le service. L'inverse seul est dangereux.
      commandeDansEtat(OrderStatus.READY);

      const etat = await service.buildContentState(ORDER_A, 'PREPARING');

      expect(etat?.status).toBe('PREPARING');
    });

    it('sans avis de Flaix, le comptoir fait foi', async () => {
      commandeDansEtat(OrderStatus.READY);

      const etat = await service.buildContentState(ORDER_A);

      expect(etat?.status).toBe('READY');
    });
  });

  // ─── « Ta commande est prête » — la seule étape qui sonne (11/11) ───

  describe('annoncer « prête »', () => {
    let expo: { send: jest.Mock };
    let jetons: { tokensForUsers: jest.Mock; purgeInvalid: jest.Mock };
    let avecPush: LiveActivityService;

    const commandePrete = (statut: OrderStatus) =>
      prisma.order.findUnique.mockResolvedValue({
        id: ORDER_A,
        userId: USER_A,
        status: statut,
        publicOrderNumber: 'BE-1024',
        dailyNumber: 142,
        estimatedReadyAt: null,
        pickupPointId: 'pp-1',
        customerArrivedAt: null,
        slot: null,
        items: [],
      });

    beforeEach(() => {
      expo = { send: jest.fn().mockResolvedValue({ sent: 1, invalidTokens: [] }) };
      jetons = {
        tokensForUsers: jest.fn().mockResolvedValue(['ExponentPushToken[abc]']),
        purgeInvalid: jest.fn(),
      };
      avecPush = new LiveActivityService(prisma as never, apns as never, expo as never, jetons as never);
    });

    it('la Live Activity SONNE : mise à jour avec alerte, et pas de notification en double', async () => {
      commandePrete(OrderStatus.READY);
      prisma.liveActivity.findMany.mockResolvedValue([
        { id: 'la-1', orderId: ORDER_A, pushToken: 'aa', status: 'ACTIVE' },
      ]);

      await avecPush.onOrderStatusChanged(ORDER_A, OrderStatus.READY);

      const options = apns.sendLiveActivityUpdate.mock.calls[0][3];
      expect(options.alert).toEqual({
        title: 'Ta commande est prête',
        body: 'Commande n° 142 — à récupérer au point de retrait Buvette 4.',
      });
      expect(expo.send).not.toHaveBeenCalled();
    });

    it('sans Live Activity (Android, refusée) : UNE notification classique', async () => {
      commandePrete(OrderStatus.READY);
      prisma.liveActivity.findMany.mockResolvedValue([]);

      await avecPush.onOrderStatusChanged(ORDER_A, OrderStatus.READY);

      expect(jetons.tokensForUsers).toHaveBeenCalledWith([USER_A]);
      expect(expo.send).toHaveBeenCalledTimes(1);
      expect(expo.send.mock.calls[0][0][0]).toEqual(
        expect.objectContaining({
          title: 'Ta commande est prête',
          data: { type: 'order_ready', orderId: ORDER_A },
        }),
      );
    });

    it('les AUTRES étapes restent silencieuses', async () => {
      commandePrete(OrderStatus.PREPARING);
      prisma.liveActivity.findMany.mockResolvedValue([
        { id: 'la-1', orderId: ORDER_A, pushToken: 'aa', status: 'ACTIVE' },
      ]);

      await avecPush.onOrderStatusChanged(ORDER_A, OrderStatus.PREPARING);

      expect(apns.sendLiveActivityUpdate.mock.calls[0][3].alert).toBeUndefined();
      expect(expo.send).not.toHaveBeenCalled();
    });

    it('Flaix dit « prête » mais le comptoir prépare encore : on ne sonne PAS', async () => {
      commandePrete(OrderStatus.PREPARING);
      prisma.liveActivity.findMany.mockResolvedValue([]);

      await avecPush.applyOperationalUpdate(ORDER_A, {}, 'READY');

      expect(expo.send).not.toHaveBeenCalled();
    });

    // ─── Durable et sans doublon (audit Codex du 11/11) ───

    it('marque l’annonce FAITE une fois émise', async () => {
      commandePrete(OrderStatus.READY);
      prisma.liveActivity.findMany.mockResolvedValue([]);

      await avecPush.onOrderStatusChanged(ORDER_A, OrderStatus.READY);

      expect(prisma.order.updateMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ id: ORDER_A, readyAnnouncedAt: null }),
        }),
      );
      expect(prisma.order.update).toHaveBeenCalledWith({
        where: { id: ORDER_A },
        data: { readyAnnouncedAt: expect.any(Date), readyAnnounceDueAt: null },
      });
    });

    it('déjà annoncée (ou en cours ailleurs) : pas de seconde sonnerie, juste la mise à jour silencieuse', async () => {
      commandePrete(OrderStatus.READY);
      prisma.order.updateMany.mockResolvedValueOnce({ count: 0 });
      prisma.liveActivity.findMany.mockResolvedValue([
        { id: 'la-1', orderId: ORDER_A, pushToken: 'aa', status: 'ACTIVE' },
      ]);

      // Flaix confirme « prête » une commande que le comptoir a déjà annoncée.
      await avecPush.applyOperationalUpdate(ORDER_A, {}, 'READY');

      expect(apns.sendLiveActivityUpdate).toHaveBeenCalledTimes(1);
      expect(apns.sendLiveActivityUpdate.mock.calls[0][3].alert).toBeUndefined();
      expect(expo.send).not.toHaveBeenCalled();
    });

    it('un envoi qui ÉCHOUE n’est pas marqué fait : le bail court, le rattrapage reprendra', async () => {
      commandePrete(OrderStatus.READY);
      prisma.liveActivity.findMany.mockResolvedValue([]);
      expo.send.mockRejectedValueOnce(new Error('Expo indisponible'));

      // N'explose pas : la transition de commande ne doit jamais en pâtir.
      await expect(avecPush.onOrderStatusChanged(ORDER_A, OrderStatus.READY)).resolves.toBeUndefined();

      expect(prisma.order.update).not.toHaveBeenCalledWith(
        expect.objectContaining({ data: expect.objectContaining({ readyAnnouncedAt: expect.any(Date) }) }),
      );
    });

    it('une panne Expo rendue SANS exception (sent: 0) n’est pas marquée faite non plus (audit Codex du 26/11)', async () => {
      commandePrete(OrderStatus.READY);
      prisma.liveActivity.findMany.mockResolvedValue([]);
      expo.send.mockResolvedValueOnce({ sent: 0, failed: 1, invalidTokens: [] });

      await expect(avecPush.onOrderStatusChanged(ORDER_A, OrderStatus.READY)).resolves.toBeUndefined();

      expect(expo.send).toHaveBeenCalledTimes(1);
      expect(prisma.order.update).not.toHaveBeenCalledWith(
        expect.objectContaining({ data: expect.objectContaining({ readyAnnouncedAt: expect.any(Date) }) }),
      );
    });

    it('le RATTRAPAGE annonce une commande prête restée sans annonce (serveur arrêté)', async () => {
      prisma.order.findMany.mockResolvedValueOnce([{ id: ORDER_A, status: OrderStatus.READY }]);
      commandePrete(OrderStatus.READY);
      prisma.liveActivity.findMany.mockResolvedValue([]);

      const reprises = await avecPush.rattraperAnnoncesPretes();

      expect(reprises).toBe(1);
      expect(expo.send).toHaveBeenCalledTimes(1);
      expect(prisma.order.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ readyAnnouncedAt: null, readyAnnounceDueAt: { lte: expect.any(Date) } }),
        }),
      );
    });

    it('le rattrapage ABANDONNE une commande qui n’est plus prête (déjà récupérée)', async () => {
      prisma.order.findMany.mockResolvedValueOnce([{ id: ORDER_A, status: OrderStatus.PICKED_UP }]);

      const reprises = await avecPush.rattraperAnnoncesPretes();

      expect(reprises).toBe(0);
      expect(expo.send).not.toHaveBeenCalled();
      expect(prisma.order.updateMany).toHaveBeenCalledWith({
        where: { id: ORDER_A, readyAnnouncedAt: null },
        data: { readyAnnounceDueAt: null },
      });
    });
  });
});
