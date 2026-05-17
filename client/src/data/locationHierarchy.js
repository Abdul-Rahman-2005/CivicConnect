import raw from './states-and-districts-raw.json';
import { SOUTH_INDIA_PLACES } from './southIndiaPlaces.js';

/** Current Andhra Pradesh district names (post-reorganization). */
const ANDHRA_PRADESH_DISTRICTS = [
  'Alluri Sitharama Raju',
  'Anakapalli',
  'Ananthapuramu',
  'Annamayya',
  'Bapatla',
  'Chittoor',
  'Dr. B.R. Ambedkar Konaseema',
  'East Godavari',
  'Eluru',
  'Guntur',
  'Kakinada',
  'Krishna',
  'Kurnool',
  'Nandyal',
  'NTR',
  'Palnadu',
  'Parvathipuram Manyam',
  'Prakasam',
  'Sri Potti Sriramulu Nellore',
  'Sri Sathya Sai',
  'Srikakulam',
  'Tirupati',
  'Visakhapatnam',
  'Vizianagaram',
  'West Godavari',
];

/** Telangana: merge dataset with newer district names. */
const TELANGANA_EXTRA = ['Hanumakonda', 'Mulugu', 'Narayanpet'];

function buildStateToDistricts() {
  /** @type {Record<string, string[]>} */
  const map = {};
  for (const row of raw.states) {
    map[row.state] = [...row.districts];
  }
  map['Andhra Pradesh'] = [...ANDHRA_PRADESH_DISTRICTS];
  const ts = new Set(map['Telangana'] || []);
  TELANGANA_EXTRA.forEach((d) => ts.add(d));
  map['Telangana'] = [...ts];
  return map;
}

export const STATE_TO_DISTRICTS = buildStateToDistricts();

export function getStates() {
  return Object.keys(STATE_TO_DISTRICTS).sort((a, b) => a.localeCompare(b));
}

export function getDistricts(state) {
  if (!state) return [];
  const list = STATE_TO_DISTRICTS[state];
  if (!list) return [];
  return [...list].sort((a, b) => a.localeCompare(b));
}

function mergePlaceLists(a, b) {
  const out = [];
  const seen = new Set();
  for (const x of [...a, ...b]) {
    if (!seen.has(x)) {
      seen.add(x);
      out.push(x);
    }
  }
  return out;
}

/**
 * Cities / towns / panchayat-level labels for the district.
 * South India states use curated lists; others use clear generic options.
 */
export function getPlaces(state, district) {
  if (!state || !district) return [];
  const byState = SOUTH_INDIA_PLACES[state];
  if (byState) {
    const exact = byState[district];
    if (exact?.length) return [...exact].sort((a, b) => a.localeCompare(b));
    const altKeys = Object.keys(byState).filter(
      (k) => k.toLowerCase() === district.toLowerCase()
    );
    if (altKeys.length) {
      const merged = altKeys.reduce((acc, k) => mergePlaceLists(acc, byState[k] || []), []);
      if (merged.length) return [...merged].sort((a, b) => a.localeCompare(b));
    }
  }
  const hq = `${district} (HQ / municipal area)`;
  return [
    hq,
    'Other town or notified area in district',
    'Rural village / gram panchayat',
    'Other locality (not listed)',
  ];
}

export function validateLocation(state, district, city) {
  const s = (state || '').trim();
  const d = (district || '').trim();
  const c = (city || '').trim();
  if (!s || !d || !c) {
    return { ok: false, message: 'Please select state, district, and city or panchayat.' };
  }
  const states = getStates();
  if (!states.includes(s)) {
    return { ok: false, message: 'Please choose a valid state from the list.' };
  }
  const districts = getDistricts(s);
  if (!districts.includes(d)) {
    return { ok: false, message: 'Please choose a district that belongs to the selected state.' };
  }
  const places = getPlaces(s, d);
  if (!places.includes(c)) {
    return { ok: false, message: 'Please choose a valid city or panchayat for the selected district.' };
  }
  return { ok: true };
}
