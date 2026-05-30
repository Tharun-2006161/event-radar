import { useState, useEffect, useCallback } from "react";
import * as Location from "expo-location";
import { useStore } from "../store/useStore";

export function useLocation() {
  const { location, locationLoading, locationError, setLocation, setLocationLoading, setLocationError } =
    useStore();
  const [permissionStatus, setPermissionStatus] =
    useState<Location.PermissionStatus | null>(null);

  const requestLocation = useCallback(async () => {
    try {
      setLocationLoading(true);

      const { status } = await Location.requestForegroundPermissionsAsync();
      setPermissionStatus(status);

      if (status !== "granted") {
        setLocationError("Location permission denied. Enable it in Settings.");
        return;
      }

      const currentLocation = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      setLocation({
        latitude: currentLocation.coords.latitude,
        longitude: currentLocation.coords.longitude,
      });
    } catch (err: any) {
      setLocationError(err.message || "Failed to get location");
    }
  }, [setLocation, setLocationLoading, setLocationError]);

  useEffect(() => {
    if (!location) {
      requestLocation();
    }
  }, []);

  return {
    location,
    loading: locationLoading,
    error: locationError,
    permissionStatus,
    refresh: requestLocation,
  };
}
