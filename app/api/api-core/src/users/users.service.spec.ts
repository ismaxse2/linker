import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { User } from './entities/user.entity';
import { UsersService } from './users.service';

describe('UsersService', () => {
  let service: UsersService;

  const usersRepositoryMock = {
    findByEmail: jest.fn<(email: string) => Promise<User | null>>(),

    create:
      jest.fn<
        (data: { email: string; passwordHash: string }) => Promise<User>
      >(),

    updatePasswordHash:
      jest.fn<(userId: string, passwordHash: string) => Promise<void>>(),

    updateTwoFactorEnabled:
      jest.fn<(userId: string, enabled: boolean) => Promise<void>>(),
  };

  beforeEach(() => {
    jest.clearAllMocks();

    usersRepositoryMock.updatePasswordHash.mockResolvedValue(undefined);

    usersRepositoryMock.updateTwoFactorEnabled.mockResolvedValue(undefined);

    service = new UsersService(usersRepositoryMock);
  });

  describe('findByEmail', () => {
    it('should normalize email before searching', async () => {
      usersRepositoryMock.findByEmail.mockResolvedValue(null);

      await service.findByEmail('  User@Example.com  ');

      expect(usersRepositoryMock.findByEmail).toHaveBeenCalledWith(
        'user@example.com',
      );
    });

    it('should return found user', async () => {
      const user: User = {
        id: 'user-id',
        email: 'user@example.com',
        passwordHash: 'hashed-password',
        twoFactorEnabled: false,
        createdAt: new Date('2026-07-19T10:00:00.000Z'),
        updatedAt: new Date('2026-07-19T10:00:00.000Z'),
      };

      usersRepositoryMock.findByEmail.mockResolvedValue(user);

      const result = await service.findByEmail('user@example.com');

      expect(result).toEqual(user);
    });

    it('should return null when user does not exist', async () => {
      usersRepositoryMock.findByEmail.mockResolvedValue(null);

      const result = await service.findByEmail('user@example.com');

      expect(result).toBeNull();
    });
  });

  describe('create', () => {
    it('should normalize email before creating user', async () => {
      const user: User = {
        id: 'user-id',
        email: 'user@example.com',
        passwordHash: 'hashed-password',
        twoFactorEnabled: false,
        createdAt: new Date('2026-07-19T10:00:00.000Z'),
        updatedAt: new Date('2026-07-19T10:00:00.000Z'),
      };

      usersRepositoryMock.create.mockResolvedValue(user);

      await service.create({
        email: '  User@Example.com  ',
        passwordHash: 'hashed-password',
      });

      expect(usersRepositoryMock.create).toHaveBeenCalledWith({
        email: 'user@example.com',
        passwordHash: 'hashed-password',
      });
    });

    it('should return created user', async () => {
      const user: User = {
        id: 'user-id',
        email: 'user@example.com',
        passwordHash: 'hashed-password',
        twoFactorEnabled: false,
        createdAt: new Date('2026-07-19T10:00:00.000Z'),
        updatedAt: new Date('2026-07-19T10:00:00.000Z'),
      };

      usersRepositoryMock.create.mockResolvedValue(user);

      const result = await service.create({
        email: 'user@example.com',
        passwordHash: 'hashed-password',
      });

      expect(result).toEqual(user);
    });
  });

  describe('updatePasswordHash', () => {
    it('should update user password hash', async () => {
      await service.updatePasswordHash('user-id', 'new-password-hash');

      expect(usersRepositoryMock.updatePasswordHash).toHaveBeenCalledWith(
        'user-id',
        'new-password-hash',
      );
    });
  });

  describe('updateTwoFactorEnabled', () => {
    it('should enable two-factor authentication', async () => {
      await service.updateTwoFactorEnabled('user-id', true);

      expect(usersRepositoryMock.updateTwoFactorEnabled).toHaveBeenCalledWith(
        'user-id',
        true,
      );
    });

    it('should disable two-factor authentication', async () => {
      await service.updateTwoFactorEnabled('user-id', false);

      expect(usersRepositoryMock.updateTwoFactorEnabled).toHaveBeenCalledWith(
        'user-id',
        false,
      );
    });
  });
});
