export type VerifyTwoFactorRequest = {
  challengeId: string;
  code: string;
};

export type VerifyTwoFactorResponse = {
  accessToken: string;
};

export type ResendTwoFactorCodeRequest = {
  challengeId: string;
};
