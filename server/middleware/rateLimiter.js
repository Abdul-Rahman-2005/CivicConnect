/**
 * In-memory rate limiter middleware.
 * Tracks requests per IP within a sliding window.
 */

const rateLimitStore = new Map();

function rateLimiter({ windowMs = 60000, max = 100, message = 'Too many requests, please try again later.' } = {}) {
  // Cleanup stale entries every 5 minutes
  setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of rateLimitStore) {
      if (now - entry.start > windowMs * 2) rateLimitStore.delete(key);
    }
  }, 300000);

  return (req, res, next) => {
    const key = req.ip || req.connection.remoteAddress;
    const now = Date.now();

    if (!rateLimitStore.has(key)) {
      rateLimitStore.set(key, { count: 1, start: now });
      return next();
    }

    const entry = rateLimitStore.get(key);

    // Reset window if expired
    if (now - entry.start > windowMs) {
      entry.count = 1;
      entry.start = now;
      return next();
    }

    entry.count++;

    if (entry.count > max) {
      res.set('Retry-After', Math.ceil((windowMs - (now - entry.start)) / 1000));
      return res.status(429).json({ message });
    }

    next();
  };
}

// Presets
const apiLimiter = rateLimiter({ windowMs: 60000, max: 100 });
const authLimiter = rateLimiter({ windowMs: 900000, max: 15, message: 'Too many login attempts. Try again in 15 minutes.' });
const uploadLimiter = rateLimiter({ windowMs: 60000, max: 10, message: 'Upload limit reached. Try again in a minute.' });
const resendOtpLimiter = rateLimiter({ windowMs: 900000, max: 3, message: 'Too many OTP requests. Try again in 15 minutes.' });

module.exports = { rateLimiter, apiLimiter, authLimiter, uploadLimiter, resendOtpLimiter };
