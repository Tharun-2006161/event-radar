import { useInfiniteQuery } from "@tanstack/react-query";
import { fetchNearbyEvents } from "../services/api";
import type { EventsResponse } from "../types";

interface UseNearbyEventsParams {
  lat: number | undefined;
  lon: number | undefined;
  radius: number;
  enabled?: boolean;
}

export function useNearbyEvents({
  lat,
  lon,
  radius,
  enabled = true,
}: UseNearbyEventsParams) {
  return useInfiniteQuery<EventsResponse>({
    queryKey: ["nearbyEvents", lat, lon, radius],
    queryFn: async ({ pageParam }) => {
      if (!lat || !lon) throw new Error("Location not available");
      return fetchNearbyEvents(lat, lon, radius, pageParam as number, 20);
    },
    initialPageParam: 1,
    getNextPageParam: (lastPage, allPages) => {
      const totalFetched = allPages.reduce(
        (sum, page) => sum + page.events.length,
        0
      );
      if (totalFetched >= lastPage.found) return undefined;
      return allPages.length + 1;
    },
    enabled: enabled && !!lat && !!lon,
    staleTime: 1000 * 60 * 5, // 5 minutes
    gcTime: 1000 * 60 * 10,
  });
}
