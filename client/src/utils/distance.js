/**
 * Calculate distance between two geographic coordinates using the Haversine formula.
 * Returns formatted string (e.g. "42.5 km") or "Location unavailable".
 */
export function calculateDistance(lat1, lon1, lat2, lon2) {
  if (
    lat1 === null ||
    lat1 === undefined ||
    lat1 === '' ||
    isNaN(Number(lat1)) ||
    lon1 === null ||
    lon1 === undefined ||
    lon1 === '' ||
    isNaN(Number(lon1)) ||
    lat2 === null ||
    lat2 === undefined ||
    lat2 === '' ||
    isNaN(Number(lat2)) ||
    lon2 === null ||
    lon2 === undefined ||
    lon2 === '' ||
    isNaN(Number(lon2))
  ) {
    return 'Location unavailable';
  }

  const nLat1 = Number(lat1);
  const nLon1 = Number(lon1);
  const nLat2 = Number(lat2);
  const nLon2 = Number(lon2);

  // Radius of the Earth in km
  const R = 6371;
  const dLat = ((nLat2 - nLat1) * Math.PI) / 180;
  const dLon = ((nLon2 - nLon1) * Math.PI) / 180;

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((nLat1 * Math.PI) / 180) *
      Math.cos((nLat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c;

  if (distance < 1) {
    return `${Math.round(distance * 1000)} meters`;
  }
  return `${(Math.round(distance * 10) / 10).toFixed(1)} km`;
}
