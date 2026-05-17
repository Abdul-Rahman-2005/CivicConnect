const API_URL = (
  process.env.NEXT_PUBLIC_API_URL ||
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  'http://localhost:5000'
).replace(/\/$/, '');

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactCompiler: true,
  async rewrites() {
    return [
      {
        source: '/socket.io',
        destination: `${API_URL}/socket.io`,
      },
      {
        source: '/socket.io/',
        destination: `${API_URL}/socket.io/`,
      },
      {
        source: '/socket.io/:path*',
        destination: `${API_URL}/socket.io/:path*`,
      },
    ];
  },
};

// Auth gate: `src/proxy.js` with a narrow `config.matcher` (dashboard prefixes only).

export default nextConfig;
