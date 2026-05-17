/**
 * Haversine Formula - Server-Side Geofence Validation
 * ALL geofence validation MUST happen server-side (hackathon requirement)
 */

const EARTH_RADIUS_METERS = 6371000;

/**
 * Convert degrees to radians
 */
const toRad = (degrees: number): number => (degrees * Math.PI) / 180;

/**
 * Calculate distance between two GPS coordinates using Haversine formula
 * Returns distance in meters
 */
export const haversineDistance = (
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number => {
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return EARTH_RADIUS_METERS * c;
};

/**
 * Check if GPS coordinates are within office geofence
 */
export const isWithinGeofence = (
  userLat: number,
  userLon: number,
  officeLat: number,
  officeLon: number,
  radiusMeters: number
): boolean => {
  const distance = haversineDistance(userLat, userLon, officeLat, officeLon);
  return distance <= radiusMeters;
};

/**
 * Validate GPS coordinates are plausible
 */
export const validateCoordinates = (lat: number, lon: number): boolean => {
  return (
    typeof lat === 'number' &&
    typeof lon === 'number' &&
    !isNaN(lat) &&
    !isNaN(lon) &&
    lat >= -90 &&
    lat <= 90 &&
    lon >= -180 &&
    lon <= 180 &&
    !(lat === 0 && lon === 0) // Reject null island
  );
};

/**
 * Calculate speed between two points (km/h)
 */
export const calculateSpeed = (
  lat1: number,
  lon1: number,
  time1: Date,
  lat2: number,
  lon2: number,
  time2: Date
): number => {
  const distanceMeters = haversineDistance(lat1, lon1, lat2, lon2);
  const timeHours = Math.abs(time2.getTime() - time1.getTime()) / (1000 * 60 * 60);
  if (timeHours === 0) return Infinity;
  return (distanceMeters / 1000) / timeHours;
};

export interface GeofenceValidationResult {
  isValid: boolean;
  distanceMeters: number;
  isWithinFence: boolean;
  message: string;
}

/**
 * Full geofence validation with detailed result
 */
export const validateGeofence = (
  userLat: number,
  userLon: number,
  officeLat: number,
  officeLon: number,
  radiusMeters: number
): GeofenceValidationResult => {
  if (!validateCoordinates(userLat, userLon)) {
    return {
      isValid: false,
      distanceMeters: -1,
      isWithinFence: false,
      message: 'Invalid GPS coordinates provided',
    };
  }

  const distanceMeters = haversineDistance(userLat, userLon, officeLat, officeLon);
  const isWithinFence = distanceMeters <= radiusMeters;

  return {
    isValid: true,
    distanceMeters: Math.round(distanceMeters * 100) / 100,
    isWithinFence,
    message: isWithinFence
      ? `Within geofence (${Math.round(distanceMeters)}m from office)`
      : `Outside geofence (${Math.round(distanceMeters)}m from office, max ${radiusMeters}m)`,
  };
};
