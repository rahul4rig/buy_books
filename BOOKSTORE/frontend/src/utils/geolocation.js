/**
 * Requests browser GPS coordinates and reverse-geocodes them into structured
 * postal address fields using OpenStreetMap Nominatim.
 */
export async function fetchCurrentAddress() {
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    throw new Error('Location access is not supported by your browser.');
  }

  const coords = await new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(
      (position) => resolve(position.coords),
      (err) => {
        if (err.code === 1) {
          reject(new Error('Location permission denied. Please allow location access in your browser.'));
        } else if (err.code === 3) {
          reject(new Error('Location request timed out. Please try again or enter manually.'));
        } else {
          reject(new Error('Unable to detect your current location. Please enter it manually.'));
        }
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 }
    );
  });

  const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
    coords.latitude
  )}&lon=${encodeURIComponent(coords.longitude)}&addressdetails=1`;

  const response = await fetch(url, {
    headers: { Accept: 'application/json' },
  });

  if (!response.ok) {
    throw new Error('Could not look up your address from coordinates.');
  }

  const data = await response.json();
  const addr = data?.address || {};

  const lineParts = [
    addr.house_number,
    addr.building || addr.amenity,
    addr.road || addr.pedestrian || addr.residential,
    addr.neighbourhood || addr.suburb || addr.quarter,
  ].filter(Boolean);

  const address_line1 =
    lineParts.join(', ') ||
    data?.display_name?.split(',').slice(0, 3).join(',').trim() ||
    '';

  const city =
    addr.city ||
    addr.town ||
    addr.village ||
    addr.municipality ||
    addr.state_district ||
    addr.county ||
    '';

  const state = addr.state || addr.region || '';
  const postal_code = addr.postcode || '';
  const country = addr.country || 'India';

  return {
    address_line1,
    city,
    state,
    postal_code,
    country,
  };
}
