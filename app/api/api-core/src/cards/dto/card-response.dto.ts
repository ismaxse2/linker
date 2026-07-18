export class CardResponseDto {
  id!: string;
  publicId!: string;
  name!: string;
  title!: string | null;
  subtitle!: string | null;
  avatarUrl!: string | null;
  createdAt!: Date;
}
