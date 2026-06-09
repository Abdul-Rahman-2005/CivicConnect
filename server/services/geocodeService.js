/**
 * Reverse Geocoding Service
 * Uses Nominatim (OpenStreetMap) API — free, no API key required.
 * Rate limit: 1 request per second (acceptable for per-issue-report usage).
 */

const https = require('https');
const http = require('http');

/**
 * Reverse geocode coordinates to extract structured address fields.
 * @param {number} lat - Latitude
 * @param {number} lng - Longitude
 * @returns {Promise<{state: string, district: string, city: string, pincode: string, formattedAddress: string}>}
 */
async function reverseGeocode(lat, lng) {
  const fallback = { state: '', district: '', city: '', pincode: '', formattedAddress: '' };

  if (!lat || !lng || isNaN(lat) || isNaN(lng)) {
    console.warn('[Geocode] Invalid coordinates:', lat, lng);
    return fallback;
  }

  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&addressdetails=1&zoom=18`;

    const data = await new Promise((resolve, reject) => {
      const req = https.get(
        url,
        {
          headers: {
            'User-Agent': 'CivicConnect/1.0 (civic-governance-platform)',
            'Accept-Language': 'en',
          },
          timeout: 8000,
        },
        (res) => {
          let body = '';
          res.on('data', (chunk) => (body += chunk));
          res.on('end', () => {
            try {
              resolve(JSON.parse(body));
            } catch (e) {
              reject(new Error('Failed to parse geocode response'));
            }
          });
        }
      );
      req.on('error', reject);
      req.on('timeout', () => {
        req.destroy();
        reject(new Error('Geocode request timed out'));
      });
    });

    if (data.error) {
      console.warn('[Geocode] API error:', data.error);
      return fallback;
    }

    const addr = data.address || {};

    const { normalizeLocationName, stripDistrictSuffix } = require('../utils/locationUtils');

    // Extract state — Nominatim uses 'state' field for India
    const rawState = addr.state || addr.state_district || '';
    const state = normalizeLocationName(rawState);

    // Extract district — Nominatim may use 'state_district', 'district', or 'county'
    const rawDistrict = addr.state_district || addr.district || addr.county || '';
    const district = normalizeLocationName(stripDistrictSuffix(rawDistrict));

    // Extract city — try multiple fields
    const rawCity =
      addr.city ||
      addr.town ||
      addr.village ||
      addr.suburb ||
      addr.municipality ||
      '';
    const city = normalizeLocationName(rawCity);

    // Extract pincode/postcode
    const pincode = (addr.postcode || '').trim();

    const formattedAddress = data.display_name || '';

    return { state, district, city, pincode, formattedAddress };
  } catch (error) {
    console.error('[Geocode] Reverse geocoding failed:', error.message);
    return fallback;
  }
}

module.exports = { reverseGeocode };
