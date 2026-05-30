import { useInfiniteQuery } from "@tanstack/react-query";
import { fetchForYouFeed } from "../services/api";
import type { ForYouResponse } from "../types";

interface UseForYouFeedParams {
  userId: string;
  enabled?: boolean;
}

export function useForYouFeed({
  userId,
  enabled = true,
}: UseForYouFeedParams) {
  return useInfiniteQuery<ForYouResponse>({
    queryKey: ["forYouFeed", userId],
    queryFn: async ({ pageParam }) => {
      return fetchForYouFeed(userId, pageParam as number, 20);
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
    enabled: enabled && !!userId,
    staleTime: 1000 * 60 * 3,
    gcTime: 1000 * 60 * 5,
  });
}
