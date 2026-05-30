// ─── Event Types ────────────────────────────────────────────

export interface EventItem {
  id: string;
  name: string;
  description: string;
  category: string;
  venue: string;
  image: string;
  eventDate: string;
  location: [number, number]; // [lat, lon]
  createdAt: number;
  geoDistanceMeters?: number;
  textMatchScore?: number;
  personalScore?: number;
  preferenceBoost?: number;
  timeDecayBoost?: number;
}

export interface EventsResponse {
  events: EventItem[];
  found: number;
  page: number;
  perPage: number;
}

export interface ForYouResponse extends EventsResponse {
  categoryScores: CategoryScore[];
}

export interface EventDetailsResponse {
  event: EventItem;
}

// ─── Signal Types ───────────────────────────────────────────

export type SignalAction = "view" | "save" | "unsave" | "click";

export interface SignalPayload {
  userId: string;
  eventId: string;
  action: SignalAction;
  metadata?: {
    category?: string;
    dwellTimeSeconds?: number;
  };
}

export interface SignalResponse {
  status: string;
  signalId: string;
}

// ─── Category Types ─────────────────────────────────────────

export interface CategoryScore {
  category: string;
  score: number;
  signalCount: number;
}

// ─── Location Types ─────────────────────────────────────────

export interface UserLocation {
  latitude: number;
  longitude: number;
}

// ─── Filter Types ───────────────────────────────────────────

export type RadiusOption = 1 | 5 | 10 | 25 | 50;

export const RADIUS_OPTIONS: RadiusOption[] = [1, 5, 10, 25, 50];

export const CATEGORY_OPTIONS = [
  "All",
  "Music",
  "Sports",
  "Arts & Theatre",
  "Film",
  "Comedy",
  "Family",
  "Other",
] as const;

export type CategoryFilter = (typeof CATEGORY_OPTIONS)[number];
