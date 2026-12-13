import type {
  AddSeatsInput,
  ApiErrorResponse,
  AuthResponse,
  BookingResponse,
  BookingsResponse,
  BookTicketsInput,
  CreateEventInput,
  EventResponse,
  EventSearchParams,
  EventsResponse,
  HealthResponse,
  LoginInput,
  RegisterInput,
  UpdateEventInput,
} from "@/types/api";

export const AUTH_TOKEN_STORAGE_KEY = "seatgrid_token";
export const AUTH_USER_STORAGE_KEY = "seatgrid_user";
export const AUTH_UNAUTHORIZED_EVENT = "seatgrid:unauthorized";

const DEFAULT_API_URL = "http://localhost:4000/api";

/** Normalizes VITE_API_URL to a single base URL ending in /api. */
export function resolveApiBaseUrl(configured?: string): string {
  const raw =
    typeof configured === "string" && configured.trim() ? configured.trim() : DEFAULT_API_URL;
  const withoutTrailingSlash = raw.replace(/\/+$/, "");
  const collapsed = withoutTrailingSlash.replace(/(?:\/api)+$/i, "/api");

  try {
    const url = new URL(collapsed);
    const path = url.pathname.replace(/\/+$/, "");
    url.pathname = /\/api$/i.test(path) ? path : `${path}/api`.replace(/\/{2,}/g, "/");
    return url.toString().replace(/\/+$/, "");
  } catch {
    return collapsed;
  }
}

function getApiBaseUrl(): string {
  return resolveApiBaseUrl(import.meta.env.VITE_API_URL);
}

/** Clears stale credentials and notifies the auth provider that the session expired. */
function clearStoredAuth(): void {
  try {
    window.localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
    window.localStorage.removeItem(AUTH_USER_STORAGE_KEY);
  } catch {
    // Ignore storage failures while clearing a stale session.
  }

  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(AUTH_UNAUTHORIZED_EVENT));
  }
}

function isAuthEndpoint(path: string): boolean {
  return path.startsWith("/auth/login") || path.startsWith("/auth/register");
}

export function getStoredToken(): string | null {
  try {
    return window.localStorage.getItem(AUTH_TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export class ApiClientError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details: unknown;

  constructor(status: number, code: string, message: string, details: unknown = null) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function formatApiErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof ApiClientError) {
    if (Array.isArray(err.details) && err.details.length > 0) {
      const firstDetail = err.details[0] as { message?: unknown };
      if (firstDetail && typeof firstDetail.message === "string" && firstDetail.message.trim()) {
        return firstDetail.message;
      }
    }
    return err.message;
  }
  if (err instanceof Error && err.message.trim()) {
    return err.message;
  }
  return fallback;
}

async function parseErrorResponse(res: Response): Promise<ApiClientError> {
  try {
    const raw = await res.text();
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<ApiErrorResponse>;
      if (parsed.error && typeof parsed.error.message === "string") {
        return new ApiClientError(
          res.status,
          typeof parsed.error.code === "string" ? parsed.error.code : "API_ERROR",
          parsed.error.message,
          parsed.error.details ?? null,
        );
      }
    }
  } catch {
    // Fall back to HTTP status text when response body is not JSON.
  }

  return new ApiClientError(res.status, "HTTP_ERROR", res.statusText || "Request failed", null);
}

export async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const url = `${getApiBaseUrl()}${normalizedPath}`;

  const headers = new Headers(init.headers);
  if (init.body !== undefined && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const token = getStoredToken();
  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  let response: Response;
  try {
    response = await fetch(url, { ...init, headers });
  } catch {
    throw new ApiClientError(
      0,
      "NETWORK_ERROR",
      "Unable to reach the server. Please check your connection.",
      null,
    );
  }

  if (!response.ok) {
    const error = await parseErrorResponse(response);
    if (response.status === 401 && !isAuthEndpoint(normalizedPath)) {
      clearStoredAuth();
    }
    throw error;
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

function buildSearchQuery(params: EventSearchParams): string {
  const query = new URLSearchParams();

  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null) {
      continue;
    }
    const str = String(value).trim();
    if (str.length > 0) {
      query.set(key, str);
    }
  }

  const qs = query.toString();
  return qs ? `?${qs}` : "";
}

export const authApi = {
  register(input: RegisterInput): Promise<AuthResponse> {
    return apiRequest<AuthResponse>("/auth/register", {
      method: "POST",
      body: JSON.stringify(input),
    });
  },
  login(input: LoginInput): Promise<AuthResponse> {
    return apiRequest<AuthResponse>("/auth/login", {
      method: "POST",
      body: JSON.stringify(input),
    });
  },
};

export const eventsApi = {
  list(): Promise<EventsResponse> {
    return apiRequest<EventsResponse>("/events");
  },
  search(params: EventSearchParams): Promise<EventsResponse> {
    return apiRequest<EventsResponse>(`/events/search${buildSearchQuery(params)}`);
  },
  create(input: CreateEventInput): Promise<EventResponse> {
    return apiRequest<EventResponse>("/events", {
      method: "POST",
      body: JSON.stringify(input),
    });
  },
  update(id: string, input: UpdateEventInput): Promise<EventResponse> {
    return apiRequest<EventResponse>(`/events/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: JSON.stringify(input),
    });
  },
  remove(id: string): Promise<void> {
    return apiRequest<void>(`/events/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
  },
  book(id: string, input: BookTicketsInput): Promise<BookingResponse> {
    return apiRequest<BookingResponse>(`/events/${encodeURIComponent(id)}/book`, {
      method: "POST",
      body: JSON.stringify(input),
    });
  },
  addSeats(id: string, input: AddSeatsInput): Promise<EventResponse> {
    return apiRequest<EventResponse>(`/events/${encodeURIComponent(id)}/add-seats`, {
      method: "POST",
      body: JSON.stringify(input),
    });
  },
};

export const bookingsApi = {
  listMine(): Promise<BookingsResponse> {
    return apiRequest<BookingsResponse>("/bookings/me");
  },
  cancel(id: string): Promise<BookingResponse> {
    return apiRequest<BookingResponse>(`/bookings/${encodeURIComponent(id)}/cancel`, {
      method: "POST",
    });
  },
};

export function fetchHealth(): Promise<HealthResponse> {
  return apiRequest<HealthResponse>("/health");
}
