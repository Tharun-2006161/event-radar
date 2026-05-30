import { useCallback, useRef } from "react";
import { useMutation } from "@tanstack/react-query";
import { sendSignal } from "../services/api";
import { useStore } from "../store/useStore";
import type { SignalAction } from "../types";

export function useSignals() {
  const userId = useStore((s) => s.userId);
  const toggleSaveEvent = useStore((s) => s.toggleSaveEvent);

  const signalMutation = useMutation({
    mutationFn: sendSignal,
    onError: (err) => {
      console.warn("Signal failed:", err);
    },
  });

  const trackView = useCallback(
    (eventId: string, category?: string, dwellTimeSeconds?: number) => {
      signalMutation.mutate({
        userId,
        eventId,
        action: "view",
        metadata: { category, dwellTimeSeconds },
      });
    },
    [userId, signalMutation]
  );

  const trackSave = useCallback(
    (eventId: string, category?: string) => {
      toggleSaveEvent(eventId);
      signalMutation.mutate({
        userId,
        eventId,
        action: "save",
        metadata: { category },
      });
    },
    [userId, signalMutation, toggleSaveEvent]
  );

  const trackUnsave = useCallback(
    (eventId: string, category?: string) => {
      toggleSaveEvent(eventId);
      signalMutation.mutate({
        userId,
        eventId,
        action: "unsave",
        metadata: { category },
      });
    },
    [userId, signalMutation, toggleSaveEvent]
  );

  const trackClick = useCallback(
    (eventId: string, category?: string) => {
      signalMutation.mutate({
        userId,
        eventId,
        action: "click",
        metadata: { category },
      });
    },
    [userId, signalMutation]
  );

  return {
    trackView,
    trackSave,
    trackUnsave,
    trackClick,
  };
}

// ─── Dwell Time Tracker ─────────────────────────────────────
// Fires a view signal when the user stays on an event for 5+ seconds

export function useDwellTracker(
  eventId: string,
  category?: string,
  thresholdSeconds: number = 5
) {
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const firedRef = useRef(false);
  const { trackView } = useSignals();

  const startTracking = useCallback(() => {
    if (firedRef.current) return;

    timerRef.current = setTimeout(() => {
      if (!firedRef.current) {
        firedRef.current = true;
        trackView(eventId, category, thresholdSeconds);
      }
    }, thresholdSeconds * 1000);
  }, [eventId, category, thresholdSeconds, trackView]);

  const stopTracking = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const resetTracking = useCallback(() => {
    firedRef.current = false;
    stopTracking();
  }, [stopTracking]);

  return { startTracking, stopTracking, resetTracking };
}
