import { useQuery } from "@tanstack/react-query";
import { fetchEventDetails } from "../services/api";
import type { EventDetailsResponse } from "../types";

export function useEventDetails(eventId: string) {
  return useQuery<EventDetailsResponse>({
    queryKey: ["eventDetails", eventId],
    queryFn: () => fetchEventDetails(eventId),
    enabled: !!eventId,
    staleTime: 1000 * 60 * 10,
    gcTime: 1000 * 60 * 15,
  });
}
