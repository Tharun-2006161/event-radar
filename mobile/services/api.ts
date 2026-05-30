import type {
  EventsResponse,
  ForYouResponse,
  EventDetailsResponse,
  SignalPayload,
  SignalResponse,
} from "../types";

// ─── Base URL ───────────────────────────────────────────────

const API_BASE =
  process.env.EXPO_PUBLIC_API_URL || "http://localhost:8000";

// ─── Fetch Wrapper ──────────────────────────────────────────

async function apiFetch<T>(
  endpoint: string,
  options?: RequestInit
): Promise<T> {
  const url = `${API_BASE}${endpoint}`;

  const response = await fetch(url, {
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
    },
    ...options,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData.error || `API Error: ${response.status} ${response.statusText}`
    );
  }

  return response.json();
}

// ─── Event APIs ─────────────────────────────────────────────

export async function fetchNearbyEvents(
  lat: number,
  lon: number,
  radius: number = 10,
  page: number = 1,
  perPage: number = 20
): Promise<EventsResponse> {
  const params = new URLSearchParams({
    lat: lat.toString(),
    lon: lon.toString(),
    radius: radius.toString(),
    page: page.toString(),
    perPage: perPage.toString(),
  });

  return apiFetch<EventsResponse>(`/api/events/nearby?${params}`);
}

export async function searchEvents(
  query: string,
  category?: string,
  page: number = 1,
  perPage: number = 20
): Promise<EventsResponse> {
  const params = new URLSearchParams({
    q: query,
    page: page.toString(),
    perPage: perPage.toString(),
  });

  if (category && category !== "All") {
    params.set("category", category);
  }

  return apiFetch<EventsResponse>(`/api/events/search?${params}`);
}

export async function fetchEventDetails(
  id: string
): Promise<EventDetailsResponse> {
  return apiFetch<EventDetailsResponse>(`/api/events/${id}`);
}

export async function fetchForYouFeed(
  userId: string,
  page: number = 1,
  perPage: number = 20
): Promise<ForYouResponse> {
  const params = new URLSearchParams({
    userId,
    page: page.toString(),
    perPage: perPage.toString(),
  });

  return apiFetch<ForYouResponse>(`/api/events/foryou?${params}`);
}

// ─── Signal APIs ────────────────────────────────────────────

export async function sendSignal(
  payload: SignalPayload
): Promise<SignalResponse> {
  return apiFetch<SignalResponse>("/api/signals", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}
