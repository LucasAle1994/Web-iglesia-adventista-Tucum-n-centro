const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3000/api/v1"
).replace(/\/+$/, "");

export interface ApiUser {
  id: string;
  email: string;
  displayName: string;
}

export class ApiError extends Error {
  constructor(message: string, public readonly status: number) {
    super(message);
    this.name = "ApiError";
  }
}

async function send(path: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");
  if (init.body && !(typeof FormData !== "undefined" && init.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  return fetch(`${API_BASE_URL}/${path.replace(/^\/+/, "")}`, {
    ...init,
    credentials: "include",
    headers,
    cache: "no-store",
  });
}

export async function apiRequest<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  let response = await send(path, init);

  if (
    response.status === 401 &&
    !["auth/refresh", "auth/login"].includes(path.replace(/^\/+/, ""))
  ) {
    const refreshed = await send("auth/refresh", { method: "POST" });
    if (refreshed.ok) response = await send(path, init);
  }

  if (!response.ok) {
    let message = "No se pudo completar la operación.";
    try {
      const payload = (await response.json()) as { message?: string | string[] };
      if (Array.isArray(payload.message)) message = payload.message.join(" ");
      else if (payload.message) message = payload.message;
    } catch {
      // Empty responses do not contain a JSON message.
    }
    throw new ApiError(message, response.status);
  }

  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

export async function login(email: string, password: string): Promise<ApiUser> {
  const result = await apiRequest<{ user: ApiUser }>("auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
  return result.user;
}

export async function logout(): Promise<void> {
  await apiRequest<void>("auth/logout", { method: "POST" });
}
