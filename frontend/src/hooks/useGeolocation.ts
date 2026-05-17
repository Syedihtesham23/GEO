import { useState, useCallback } from 'react';

export interface GeolocationState {
  latitude: number | null;
  longitude: number | null;
  accuracy: number | null;
  loading: boolean;
  error: string | null;
  permissionDenied: boolean;
}

export const useGeolocation = () => {
  const [state, setState] = useState<GeolocationState>({
    latitude: null,
    longitude: null,
    accuracy: null,
    loading: false,
    error: null,
    permissionDenied: false,
  });

  const getPosition = useCallback((): Promise<GeolocationState> => {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        const err = { ...state, error: 'Geolocation is not supported by this browser' };
        setState(err);
        reject(err);
        return;
      }

      setState((s) => ({ ...s, loading: true, error: null }));

      navigator.geolocation.getCurrentPosition(
        (position) => {
          const result: GeolocationState = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy,
            loading: false,
            error: null,
            permissionDenied: false,
          };
          setState(result);
          resolve(result);
        },
        (error) => {
          const isDenied = error.code === error.PERMISSION_DENIED;
          const errMsg =
            isDenied
              ? 'Location access denied. Please enable GPS permissions.'
              : error.code === error.POSITION_UNAVAILABLE
              ? 'Location unavailable. Please check your GPS.'
              : 'Location request timed out. Please try again.';

          const result: GeolocationState = {
            latitude: null,
            longitude: null,
            accuracy: null,
            loading: false,
            error: errMsg,
            permissionDenied: isDenied,
          };
          setState(result);
          reject(result);
        },
        {
          enableHighAccuracy: true,
          timeout: 15000,
          maximumAge: 0,
        }
      );
    });
  }, []);

  return { ...state, getPosition };
};
