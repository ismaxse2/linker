export type StartRegistrationRequest = {
  email: string;
  password: string;
};

export type VerifyRegistrationRequest = {
  email: string;
  code: string;
};

export type VerifyRegistrationResponse = {
  accessToken: string;
};

export type ResendRegistrationCodeRequest = {
  email: string;
};
