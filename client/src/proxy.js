import { NextResponse } from 'next/server';
import { jwtVerify } from 'jose';

function getApiBaseUrl() {
  return (
    process.env.NEXT_PUBLIC_API_URL ||
    process.env.NEXT_PUBLIC_API_BASE_URL ||
    'http://localhost:5000'
  ).replace(/\/$/, '');
}

/**
 * Auth gate for role dashboards only. Scoped with `matcher` so public routes
 * (`/login`, `/signup`, `/`, assets) never hit this file.
 * Verifies JWT locally to avoid hitting /api/auth/me on every sidebar click (rate limits).
 */
export const config = {
  matcher: [
    '/citizen/:path*',
    '/municipality/:path*',
    '/higher-authority/:path*',
    '/admin/:path*',
  ],
};

export async function proxy(request) {
  const rawToken = request.cookies.get('token')?.value;
  const { pathname } = request.nextUrl;

  if (!rawToken) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  const token = decodeToken(rawToken);
  if (!token) {
    return clearAndRedirectLogin(request);
  }

  const payload = await verifyTokenPayload(token);
  if (!payload) {
    return verifyWithBackend(token, getRequiredRoleFromPath(pathname), request);
  }

  const role = payload.role;
  const approvalStatus = payload.approvalStatus;
  const requiredRole = getRequiredRoleFromPath(pathname);

  if (requiredRole && role !== requiredRole) {
    return NextResponse.redirect(new URL('/unauthorized', request.url));
  }

  if (
    (role === 'municipality' || role === 'higher_authority') &&
    approvalStatus !== 'approved'
  ) {
    return NextResponse.redirect(new URL('/pending-approval', request.url));
  }

  return NextResponse.next();
}

function decodeToken(raw) {
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

async function verifyTokenPayload(token) {
  const secret = process.env.JWT_SECRET;
  if (!secret) return null;
  try {
    const { payload } = await jwtVerify(token, new TextEncoder().encode(secret));
    return payload;
  } catch {
    return null;
  }
}

async function verifyWithBackend(token, requiredRole, request) {
  try {
    const apiRes = await fetch(`${getApiBaseUrl()}/api/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });

    // Rate limited or temporary error — do not log the user out
    if (apiRes.status === 429 || apiRes.status >= 500) {
      return NextResponse.next();
    }

    if (!apiRes.ok) {
      return clearAndRedirectLogin(request);
    }

    const data = await apiRes.json();
    const user = data.data;
    const role = user?.role;
    const approvalStatus = user?.approvalStatus;

    if (requiredRole && role !== requiredRole) {
      return NextResponse.redirect(new URL('/unauthorized', request.url));
    }

    if (
      (role === 'municipality' || role === 'higher_authority') &&
      approvalStatus !== 'approved'
    ) {
      return NextResponse.redirect(new URL('/pending-approval', request.url));
    }

    return NextResponse.next();
  } catch {
    // Backend unreachable — allow navigation if cookie present (client will re-verify)
    return NextResponse.next();
  }
}

function clearAndRedirectLogin(request) {
  const res = NextResponse.redirect(new URL('/login', request.url));
  res.cookies.set('token', '', { path: '/', maxAge: 0 });
  return res;
}

function getRequiredRoleFromPath(pathname) {
  if (pathname.startsWith('/citizen/')) return 'citizen';
  if (pathname.startsWith('/municipality/')) return 'municipality';
  if (pathname.startsWith('/higher-authority/')) return 'higher_authority';
  if (pathname.startsWith('/admin/')) return 'admin';
  return null;
}
