import { create } from "zustand";
import type { UserLocation, RadiusOption, EventItem } from "../types";

// ─── Store Interface ────────────────────────────────────────

interface AppState {
  // User
  userId: string;
  setUserId: (id: string) => void;

  // Location
  location: UserLocation | null;
  locationLoading: boolean;
  locationError: string | null;
  setLocation: (location: UserLocation) => void;
  setLocationLoading: (loading: boolean) => void;
  setLocationError: (error: string | null) => void;

  // Radius filter
  radius: RadiusOption;
  setRadius: (radius: RadiusOption) => void;

  // Saved events
  savedEventIds: Set<string>;
  toggleSaveEvent: (eventId: string) => void;
  isSaved: (eventId: string) => boolean;

  // Search
  searchQuery: string;
  setSearchQuery: (query: string) => void;

  // Category filter
  selectedCategory: string;
  setSelectedCategory: (category: string) => void;
}

// ─── Generate Anonymous User ID ─────────────────────────────

function generateUserId(): string {
  const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
  let id = "user_";
  for (let i = 0; i < 12; i++) {
    id += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return id;
}

// ─── Zustand Store ──────────────────────────────────────────

export const useStore = create<AppState>((set, get) => ({
  // User
  userId: generateUserId(),
  setUserId: (id) => set({ userId: id }),

  // Location
  location: null,
  locationLoading: false,
  locationError: null,
  setLocation: (location) =>
    set({ location, locationLoading: false, locationError: null }),
  setLocationLoading: (loading) => set({ locationLoading: loading }),
  setLocationError: (error) =>
    set({ locationError: error, locationLoading: false }),

  // Radius
  radius: 10,
  setRadius: (radius) => set({ radius }),

  // Saved events
  savedEventIds: new Set<string>(),
  toggleSaveEvent: (eventId) =>
    set((state) => {
      const newSet = new Set(state.savedEventIds);
      if (newSet.has(eventId)) {
        newSet.delete(eventId);
      } else {
        newSet.add(eventId);
      }
      return { savedEventIds: newSet };
    }),
  isSaved: (eventId) => get().savedEventIds.has(eventId),

  // Search
  searchQuery: "",
  setSearchQuery: (query) => set({ searchQuery: query }),

  // Category
  selectedCategory: "All",
  setSelectedCategory: (category) => set({ selectedCategory: category }),
}));
