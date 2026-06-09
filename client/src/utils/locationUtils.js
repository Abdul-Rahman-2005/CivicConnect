/**
 * Normalizes location names for comparison on the client.
 * @param {string} name 
 * @returns {string}
 */
export function normalizeLocationName(name) {
  if (!name || typeof name !== 'string') return '';
  return name.trim().replace(/\s+/g, ' ').toLowerCase();
}

/**
 * Formats a normalized location name to Title Case for polished visual display.
 * @param {string} name 
 * @returns {string}
 */
export function formatLocationName(name) {
  if (!name || typeof name !== 'string') return '';
  return name
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .split(' ')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}
