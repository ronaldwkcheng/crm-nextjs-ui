export interface ApiError {
  timestamp: string;
  status: number;
  error: string;
  message: string;
  details: string[];
}

export class RestError extends Error {
  readonly apiError: ApiError;

  constructor(apiError: ApiError) {
    super(apiError.message);
    this.name = "RestError";
    this.apiError = apiError;
  }
}

export function restErrorToastMessage(error: unknown): string {
  if (error instanceof RestError) {
    const { message, details } = error.apiError;
    return details.length > 0 ? `${message} ${details.join("; ")}` : message;
  }
  if (error instanceof Error) return error.message;
  return "Something went wrong.";
}
