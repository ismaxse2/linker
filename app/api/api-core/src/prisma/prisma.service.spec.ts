import { afterEach, describe, expect, it, jest } from '@jest/globals';

jest.mock('@prisma/adapter-pg', () => ({
  PrismaPg: jest.fn().mockImplementation((options: unknown) => ({
    options,
  })),
}));

jest.mock('../generated/prisma/client', () => ({
  PrismaClient: class {
    $disconnect = jest.fn<() => Promise<void>>().mockResolvedValue();

    constructor() {}
  },
}));

import { PrismaPg } from '@prisma/adapter-pg';

import { PrismaService } from './prisma.service';

describe('PrismaService', () => {
  const originalDatabaseUrl = process.env.DATABASE_URL;

  afterEach(() => {
    if (originalDatabaseUrl === undefined) {
      delete process.env.DATABASE_URL;
    } else {
      process.env.DATABASE_URL = originalDatabaseUrl;
    }

    jest.clearAllMocks();
  });

  describe('constructor', () => {
    it('throws when DATABASE_URL is not defined', () => {
      delete process.env.DATABASE_URL;

      expect(() => new PrismaService()).toThrow('DATABASE_URL is not defined');

      expect(PrismaPg).not.toHaveBeenCalled();
    });

    it('creates the PostgreSQL adapter using DATABASE_URL', () => {
      process.env.DATABASE_URL =
        'postgresql://linker:linker@localhost:5432/linker';

      const service = new PrismaService();

      expect(service).toBeInstanceOf(PrismaService);
      expect(PrismaPg).toHaveBeenCalledTimes(1);
      expect(PrismaPg).toHaveBeenCalledWith({
        connectionString: 'postgresql://linker:linker@localhost:5432/linker',
      });
    });
  });

  describe('onModuleDestroy', () => {
    it('disconnects Prisma Client', async () => {
      process.env.DATABASE_URL =
        'postgresql://linker:linker@localhost:5432/linker';

      const service = new PrismaService();

      await service.onModuleDestroy();

      expect(service.$disconnect).toHaveBeenCalledTimes(1);
    });
  });
});
