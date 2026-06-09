/**
 * Normalizes location names to a standard lowercase form.
 * Trims leading/trailing whitespace, collapses multiple spaces to a single space,
 * lowercases, and strips any trailing " district" suffix.
 * @param {string} name 
 * @returns {string}
 */
function normalizeLocationName(name) {
  if (!name || typeof name !== 'string') return '';
  let cleaned = name.trim().replace(/\s+/g, ' ').toLowerCase();
  cleaned = cleaned.replace(/\s+district$/i, ''); // Strip " district" suffix
  return cleaned;
}

/**
 * Formats a location name string to Title Case.
 * Preserves specific uppercase abbreviations like (UT) and (NCT).
 * @param {string} str 
 * @returns {string}
 */
function toTitleCase(str) {
  if (!str || typeof str !== 'string') return '';
  return str
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase()
    .split(' ')
    .map(word => {
      if (word === '(ut)') return '(UT)';
      if (word === '(nct)') return '(NCT)';
      // Capitalize first character
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(' ');
}

/**
 * Strips trailing " district" (case-insensitive) from a location string if present.
 * @param {string} name 
 * @returns {string}
 */
function stripDistrictSuffix(name) {
  if (!name || typeof name !== 'string') return '';
  return name.replace(/\s+district$/i, '');
}

module.exports = {
  normalizeLocationName,
  toTitleCase,
  stripDistrictSuffix
};
