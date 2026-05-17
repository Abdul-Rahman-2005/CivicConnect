/**
 * Input Sanitization Middleware
 * Strips dangerous characters from request body, query, and params.
 */

function sanitizeString(str) {
  if (typeof str !== 'string') return str;
  return str
    .replace(/[<>]/g, '')          // Strip HTML angle brackets
    .replace(/javascript:/gi, '')   // Strip JS protocol
    .replace(/on\w+\s*=/gi, '')     // Strip inline event handlers
    .replace(/\$(?=[a-zA-Z])/g, '') // Strip MongoDB operators from user input
    .trim();
}

function sanitizeObject(obj) {
  if (obj === null || obj === undefined) return obj;
  if (typeof obj === 'string') return sanitizeString(obj);
  if (Array.isArray(obj)) return obj.map(sanitizeObject);
  if (typeof obj === 'object' && !(obj instanceof Date)) {
    const clean = {};
    for (const [key, val] of Object.entries(obj)) {
      // Block keys starting with $ (MongoDB injection)
      if (key.startsWith('$')) continue;
      clean[key] = sanitizeObject(val);
    }
    return clean;
  }
  return obj;
}

function sanitize(req, res, next) {
  if (req.body && typeof req.body === 'object' && !(req.body instanceof Buffer)) {
    // Skip FormData (file uploads)
    const contentType = req.headers['content-type'] || '';
    if (!contentType.includes('multipart/form-data')) {
      req.body = sanitizeObject(req.body);
    }
  }
  if (req.query) req.query = sanitizeObject(req.query);
  if (req.params) req.params = sanitizeObject(req.params);
  next();
}

module.exports = { sanitize, sanitizeString, sanitizeObject };
