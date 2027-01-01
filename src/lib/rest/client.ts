import { ApiError, RestError } from "./apiError";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8080";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...init?.headers,
    },
    cache: "no-store",
  });

  if (!res.ok) {
    let apiError: ApiError;
    try {
      apiError = (await res.json()) as ApiError;
    } catch {
      apiError = {
        timestamp: new Date().toISOString(),
        status: res.status,
        error: res.statusText,
        message: res.statusText || "Request failed",
        details: [],
      };
    }
    throw new RestError(apiError);
  }

  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

export const restClient = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: "POST", body: JSON.stringify(body) }),
  put: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: "PUT", body: JSON.stringify(body) }),
  delete: <T = void>(path: string) => request<T>(path, { method: "DELETE" }),
};
