import type { CreateCardBlockRequest } from '@/entities/card-block';
export type PublicCardBlock = CreateCardBlockRequest & { position: number };
export type PublicCard = {
  name: string;
  title: string | null;
  subtitle: string | null;
  avatarUrl: string | null;
  createdAt: string;
  blocks: PublicCardBlock[];
};
