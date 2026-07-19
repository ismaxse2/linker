export class User {
  id!: string;
  email!: string;
  passwordHash!: string;
  twoFactorEnabled!: boolean;
  createdAt!: Date;
  updatedAt!: Date;
}
