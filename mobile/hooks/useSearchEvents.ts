import { useInfiniteQuery } from "@tanstack/react-query";
import { searchEvents } from "../services/api";
import type { EventsResponse } from "../types";

interface UseSearchEventsParams {
  query: string;
  category?: string;
  enabled?: boolean;
}

export function useSearchEvents({
  query,
  category,
  enabled = true,
}: UseSearchEventsParams) {
  return useInfiniteQuery<EventsResponse>({
    queryKey: ["searchEvents", query, category],
    queryFn: async ({ pageParam }) => {
      return searchEvents(query, category, pageParam as number, 20);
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
    enabled: enabled && query.trim().length > 0,
    staleTime: 1000 * 60 * 2,
    gcTime: 1000 * 60 * 5,
  });
}
