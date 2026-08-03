export type Card = {
  id: string;
  publicId: string;
  name: string;
  title: string | null;
  subtitle: string | null;
  avatarUrl: string | null;
  createdAt: string;
};

export type CreateCardRequest = {
  name: string;
};

export type UpdateCardProfileRequest = {
  title: string;
  subtitle: string;
};
