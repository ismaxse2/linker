export type LoginRequest = {
  email: string;
  password: string;
};

export type LoginSuccessResponse = {
  requiresTwoFactor: false;
  accessToken: string;
};

export type LoginTwoFactorRequiredResponse = {
  requiresTwoFactor: true;
  challengeId: string;
};

export type LoginResponse =
  LoginSuccessResponse | LoginTwoFactorRequiredResponse;
