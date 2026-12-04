import { Test, TestingModule } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { UnauthorizedException, ConflictException } from '@nestjs/common';
import { AuthService, GRACE_ROTATION_MS } from './auth.service';
import { UsersService } from '../users/users.service';
import { GroupsService } from '../groups/groups.service';
import { PrismaService } from '../../database/prisma.service';
import { SocialIdentityService } from './social-identity.service';

// ─── Mocks ────────────────────────────────────────────────────

const mockUser = {
  id: 'user-uuid-1',
  email: 'test@example.com',
  displayName: 'Test User',
  phone: null,
  globalRole: 'CUSTOMER',
  isActive: true,
  createdAt: new Date(),
  updatedAt: new Date(),
};

const mockUsersService = {
  create: jest.fn(),
  findByEmailWithPassword: jest.fn(),
  findById: jest.fn(),
  validatePassword: jest.fn(),
};

const mockGroupsService = {
  applyDomainMembershipsForUser: jest.fn().mockResolvedValue(0),
};

const mockPrismaService = {
  refreshToken: {
    create: jest.fn(),
    findFirst: jest.fn(),
    delete: jest.fn(),
    deleteMany: jest.fn(),
    updateMany: jest.fn(),
    count: jest.fn(),
  },
};

const mockJwtService = {
  sign: jest.fn().mockReturnValue('mock-access-token'),
};

// Les fournisseurs d'identite sont testes a part (social-login.spec.ts) : ici
// ils ne servent qu'a satisfaire l'injection.
const mockSocialIdentityService = {
  verifier: jest.fn(),
  disponibles: jest.fn().mockReturnValue([]),
};

const mockConfigService = {
  get: jest.fn().mockReturnValue('test-secret'),
};

// ─── Tests ────────────────────────────────────────────────────

describe('AuthService', () => {
  let service: AuthService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsersService, useValue: mockUsersService },
        { provide: SocialIdentityService, useValue: mockSocialIdentityService },
        { provide: GroupsService, useValue: mockGroupsService },
        { provide: PrismaService, useValue: mockPrismaService },
        { provide: JwtService, useValue: mockJwtService },
        { provide: ConfigService, useValue: mockConfigService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
    jest.clearAllMocks();
  });

  describe('register', () => {
    it('creates a user and returns tokens', async () => {
      mockUsersService.create.mockResolvedValue(mockUser);
      mockPrismaService.refreshToken.create.mockResolvedValue({});

      const result = await service.register({
        email: 'test@example.com',
        password: 'password123',
        displayName: 'Test User',
      });

      expect(result.user).toEqual(mockUser);
      expect(result.accessToken).toBe('mock-access-token');
      expect(result.refreshToken).toBeDefined();
      expect(mockUsersService.create).toHaveBeenCalledTimes(1);
    });

    it('throws ConflictException if email is taken', async () => {
      mockUsersService.create.mockRejectedValue(
        new ConflictException('Email already in use'),
      );

      await expect(
        service.register({
          email: 'taken@example.com',
          password: 'password123',
          displayName: 'User',
        }),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('login', () => {
    it('returns tokens on valid credentials', async () => {
      mockUsersService.findByEmailWithPassword.mockResolvedValue({
        ...mockUser,
        passwordHash: 'hashed',
      });
      mockUsersService.validatePassword.mockResolvedValue(true);
      mockPrismaService.refreshToken.create.mockResolvedValue({});

      const result = await service.login({
        email: 'test@example.com',
        password: 'password123',
      });

      expect(result.accessToken).toBe('mock-access-token');
      expect(result.refreshToken).toBeDefined();
    });

    it('throws UnauthorizedException for unknown email', async () => {
      mockUsersService.findByEmailWithPassword.mockResolvedValue(null);

      await expect(
        service.login({ email: 'nobody@example.com', password: 'pw' }),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('throws UnauthorizedException for wrong password', async () => {
      mockUsersService.findByEmailWithPassword.mockResolvedValue({
        ...mockUser,
        passwordHash: 'hashed',
      });
      mockUsersService.validatePassword.mockResolvedValue(false);

      await expect(
        service.login({ email: 'test@example.com', password: 'wrong' }),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('throws UnauthorizedException for inactive user', async () => {
      mockUsersService.findByEmailWithPassword.mockResolvedValue({
        ...mockUser,
        isActive: false,
        passwordHash: 'hashed',
      });

      await expect(
        service.login({ email: 'test@example.com', password: 'password123' }),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('does not reveal whether email exists (same error for wrong email vs wrong password)', async () => {
      mockUsersService.findByEmailWithPassword.mockResolvedValue(null);
      const error1 = await service.login({ email: 'nobody@x.com', password: 'pw' })
        .catch((e: unknown) => e);

      mockUsersService.findByEmailWithPassword.mockResolvedValue({
        ...mockUser,
        passwordHash: 'hashed',
      });
      mockUsersService.validatePassword.mockResolvedValue(false);
      const error2 = await service.login({ email: 'test@example.com', password: 'wrong' })
        .catch((e: unknown) => e);

      expect((error1 as UnauthorizedException).message).toBe(
        (error2 as UnauthorizedException).message,
      );
    });
  });

  describe('refresh — rotation avec délai de grâce (réseau de stade, 04/12/2026)', () => {
    const jetonStocke = (expireDansMs: number) => ({
      id: 'rt-1',
      userId: 'user-1',
      tokenHash: 'peu-importe',
      expiresAt: new Date(Date.now() + expireDansMs),
      user: { id: 'user-1', isActive: true, passwordHash: 'x', email: 'a@b.c' },
    });

    beforeEach(() => {
      mockPrismaService.refreshToken.create.mockResolvedValue({});
      mockJwtService.sign.mockReturnValue('acces');
    });

    it('première rotation : l’ancien jeton n’est pas supprimé, il expire après la grâce', async () => {
      mockPrismaService.refreshToken.findFirst.mockResolvedValue(jetonStocke(7 * 86_400_000));
      mockPrismaService.refreshToken.updateMany.mockResolvedValue({ count: 1 });

      await expect(service.refresh('jeton-brut')).resolves.toHaveProperty('accessToken');
      const appel = mockPrismaService.refreshToken.updateMany.mock.calls[0][0];
      const fin = (appel.data.expiresAt as Date).getTime();
      expect(fin - Date.now()).toBeLessThanOrEqual(GRACE_ROTATION_MS);
      expect(fin - Date.now()).toBeGreaterThan(GRACE_ROTATION_MS - 5_000);
      expect(mockPrismaService.refreshToken.deleteMany).not.toHaveBeenCalled();
    });

    it('réponse perdue puis rejouée dans la grâce : une nouvelle paire, pas une 401', async () => {
      mockPrismaService.refreshToken.findFirst.mockResolvedValue(jetonStocke(30_000));
      mockPrismaService.refreshToken.updateMany.mockResolvedValue({ count: 0 });
      mockPrismaService.refreshToken.count.mockResolvedValue(1);

      await expect(service.refresh('jeton-brut')).resolves.toHaveProperty('accessToken');
    });

    it('révoqué entre la lecture et la rotation (déconnexion) : 401, pas 500', async () => {
      mockPrismaService.refreshToken.findFirst.mockResolvedValue(jetonStocke(7 * 86_400_000));
      mockPrismaService.refreshToken.updateMany.mockResolvedValue({ count: 0 });
      mockPrismaService.refreshToken.count.mockResolvedValue(0);

      await expect(service.refresh('jeton-brut')).rejects.toBeInstanceOf(UnauthorizedException);
    });

    it('après la grâce : refusé et supprimé', async () => {
      mockPrismaService.refreshToken.findFirst.mockResolvedValue(jetonStocke(-1_000));
      mockPrismaService.refreshToken.deleteMany.mockResolvedValue({ count: 1 });

      await expect(service.refresh('jeton-brut')).rejects.toBeInstanceOf(UnauthorizedException);
      expect(mockPrismaService.refreshToken.deleteMany).toHaveBeenCalledWith({ where: { id: 'rt-1' } });
    });
  });

  describe('logout', () => {
    it('is idempotent — does not throw if token not found', async () => {
      mockPrismaService.refreshToken.deleteMany.mockResolvedValue({ count: 0 });
      await expect(service.logout('nonexistent-token')).resolves.not.toThrow();
    });
  });
});
