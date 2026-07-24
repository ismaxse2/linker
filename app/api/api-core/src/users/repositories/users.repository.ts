import { User } from '../entities/user.entity';

export type CreateUserData = {
  email: string;
  passwordHash: string;
};

export abstract class UsersRepository {
  abstract findById(userId: string): Promise<User | null>;

  abstract findByEmail(email: string): Promise<User | null>;

  abstract create(data: CreateUserData): Promise<User>;

  abstract updateEmail(userId: string, email: string): Promise<void>;

  abstract updatePasswordHash(
    userId: string,
    passwordHash: string,
  ): Promise<void>;

  abstract updateTwoFactorEnabled(
    userId: string,
    enabled: boolean,
  ): Promise<void>;
}
