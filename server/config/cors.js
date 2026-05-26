/**
 * Allowed browser origins for Express + Socket.io (Vercel frontend, local dev).
 */
function getAllowedOrigins() {
  const origins = [
    process.env.CLIENT_URL,
    'http://localhost:3000',
    'http://127.0.0.1:3000',
  ].filter(Boolean);

  return [...new Set(origins.map((o) => o.replace(/\/$/, '')))];
}

function corsOriginDelegate(origin, callback) {
  const allowed = getAllowedOrigins();

  if (!origin) {
    return callback(null, true);
  }

  const normalized = origin.replace(/\/$/, '');

  if (allowed.length === 0 || allowed.includes(normalized)) {
    return callback(null, true);
  }

  if (process.env.NODE_ENV !== 'production') {
    return callback(null, true);
  }

  return callback(new Error(`CORS blocked origin: ${origin}`));
}

function getSocketCorsOptions() {
  const origins = getAllowedOrigins();
  const devMode = process.env.NODE_ENV !== 'production';
  return {
    origin: devMode ? true : (origins.length ? origins : true),
    methods: ['GET', 'POST'],
    credentials: true,
  };
}

module.exports = {
  getAllowedOrigins,
  corsOriginDelegate,
  getSocketCorsOptions,
};
