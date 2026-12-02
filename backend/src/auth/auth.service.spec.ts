import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from './auth.service';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from 'src/prisma/prisma.service';
import { JwtService } from '@nestjs/jwt';
import { UserService } from 'src/user/user.service';
import { ConflictException, UnauthorizedException } from '@nestjs/common';
import bcrypt from 'bcrypt';

jest.mock('bcrypt', () => ({
  __esModule: true,
  default: {
    compare: jest.fn(),
    hash: jest.fn(),
  },
}));

describe('AuthService', () => {
  let service: AuthService;

  const mockPrisma = {
    user: {
      findUnique: jest.fn(),
    },
    refreshToken: {
      create: jest.fn(),
      update: jest.fn(),
    },
  };

  const mockJwtService = {
    sign: jest.fn(),
  };

  const mockUserService = {
    create: jest.fn(),
  };

  const mockConfigService = {
    getOrThrow: jest.fn((key: string) => {
      if (key === 'ACCESS_EXPIRATION') return 900;
      if (key === 'REFRESH_EXPIRATION') return 604800;
      return 'test-secret';
    }),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: JwtService, useValue: mockJwtService },
        { provide: UserService, useValue: mockUserService },
        { provide: ConfigService, useValue: mockConfigService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  describe('login', () => {
    it('throws UnauthorizedException when user does not exist', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);

      await expect(
        service.login({
          dto: { username: 'alice', password: 'password123' },
          userAgent: 'jest',
        }),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('throws UnauthorizedException when password does not match', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({
        id: 'user-1',
        username: 'alice',
        email: 'alice@example.com',
        hashedPassword: 'hashed-password',
      });
      (bcrypt.compare as jest.Mock).mockResolvedValue(false);

      await expect(
        service.login({
          dto: { username: 'alice', password: 'wrong-password' },
          userAgent: 'jest',
        }),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('returns tokens and public user when credentials are valid', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({
        id: 'user-1',
        username: 'alice',
        email: 'alice@example.com',
        hashedPassword: 'hashed-password',
      });
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);
      (bcrypt.hash as jest.Mock).mockResolvedValue('hashed-refresh');
      mockJwtService.sign
        .mockReturnValueOnce('access-token')
        .mockReturnValueOnce('refresh-token');
      mockPrisma.refreshToken.create.mockResolvedValue({ id: 1 });

      const result = await service.login({
        dto: { username: 'alice', password: 'password123' },
        userAgent: 'jest',
      });

      expect(result).toEqual({
        user: {
          id: 'user-1',
          username: 'alice',
          email: 'alice@example.com',
        },
        accessToken: 'access-token',
        refreshToken: 'refresh-token',
      });
      expect(mockPrisma.refreshToken.create).toHaveBeenCalledWith({
        data: {
          userId: 'user-1',
          hashedToken: 'hashed-refresh',
          userAgent: 'jest',
        },
      });
    });
  });

  describe('register', () => {
    it('throws ConflictException when username is taken', async () => {
      mockPrisma.user.findUnique.mockResolvedValueOnce({ id: 'user-1' });

      await expect(
        service.register({
          username: 'alice',
          email: 'alice@example.com',
          password: 'password123',
        }),
      ).rejects.toThrow(ConflictException);
    });

    it('throws ConflictException when email is taken', async () => {
      mockPrisma.user.findUnique
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce({ id: 'user-1' });

      await expect(
        service.register({
          username: 'alice',
          email: 'alice@example.com',
          password: 'password123',
        }),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('logout & refresh', () => {
    it('revokes refresh token on logout', async () => {
      mockPrisma.refreshToken.update.mockResolvedValue({
        id: 42,
        revoked: true,
      });

      await service.logout(42);

      expect(mockPrisma.refreshToken.update).toHaveBeenCalledWith({
        where: { id: 42 },
        data: { revoked: true },
      });
    });

    it('rotates refresh token on refresh', async () => {
      mockPrisma.refreshToken.update.mockResolvedValue({
        id: 10,
        revoked: true,
      });
      mockJwtService.sign
        .mockReturnValueOnce('new-access')
        .mockReturnValueOnce('new-refresh');
      (bcrypt.hash as jest.Mock).mockResolvedValue('hashed-new-refresh');
      mockPrisma.refreshToken.create.mockResolvedValue({ id: 11 });

      const result = await service.refresh(
        { sub: 'user-1', refreshId: 10 },
        'jest',
      );

      expect(mockPrisma.refreshToken.update).toHaveBeenCalledWith({
        where: { id: 10 },
        data: { revoked: true },
      });
      expect(result).toEqual({
        accessToken: 'new-access',
        refreshToken: 'new-refresh',
      });
    });
  });
});
