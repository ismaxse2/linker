export type StartPasswordResetRequest = {
  email: string;
};

export type VerifyPasswordResetRequest = {
  email: string;
  code: string;
};

export type VerifyPasswordResetResponse = {
  challengeId: string;
};

export type CompletePasswordResetRequest = {
  challengeId: string;
  password: string;
};
