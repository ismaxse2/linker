export type ApiRequestOptions = Omit<RequestInit, 'body'> & {
  body?: unknown;
};

export type ApiErrorResponse = {
  message?: string | string[];
  error?: string;
  statusCode?: number;
};
