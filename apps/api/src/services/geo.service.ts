/**
 * Geo Service – Haversine distance calculation.
 * Used to compute the distance between donors and hospitals.
 */

const EARTH_RADIUS_KM = 6371;

/** Convert degrees to radians */
function toRadians(degrees: number): number {
    return degrees * (Math.PI / 180);
}

/**
 * Calculate the great-circle distance between two points
 * on Earth using the Haversine formula.
 *
 * @param lat1 - Latitude of point 1 (degrees)
 * @param lon1 - Longitude of point 1 (degrees)
 * @param lat2 - Latitude of point 2 (degrees)
 * @param lon2 - Longitude of point 2 (degrees)
 * @returns Distance in kilometers
 */
export function distanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const dLat = toRadians(lat2 - lat1);
    const dLon = toRadians(lon2 - lon1);

    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) *
        Math.sin(dLon / 2) * Math.sin(dLon / 2);

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return EARTH_RADIUS_KM * c;
}

/**
 * Check if a point is within a given radius of another point.
 *
 * @param lat1 - Latitude of center point
 * @param lon1 - Longitude of center point
 * @param lat2 - Latitude of test point
 * @param lon2 - Longitude of test point
 * @param radiusKm - Radius in kilometers
 * @returns true if the test point is within the radius
 */
export function isWithinRadius(
    lat1: number, lon1: number,
    lat2: number, lon2: number,
    radiusKm: number
): boolean {
    return distanceKm(lat1, lon1, lat2, lon2) <= radiusKm;
}
