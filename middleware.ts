import { NextResponse, type NextRequest } from 'next/server';
import { COOKIE, verifyToken } from './lib/auth';

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  // public: the login page/endpoint, and the Blob upload route (it checks the cookie itself,
  // and Vercel calls it back without a cookie when an upload finishes)
  if (pathname === '/admin/login' || pathname === '/api/admin/login' || pathname === '/api/admin/upload') return NextResponse.next();
  const ok = await verifyToken(req.cookies.get(COOKIE)?.value);
  if (ok) return NextResponse.next();
  if (pathname.startsWith('/api/')) return NextResponse.json({ error: 'Not signed in' }, { status: 401 });
  const url = req.nextUrl.clone(); url.pathname = '/admin/login'; url.searchParams.set('next', pathname);
  return NextResponse.redirect(url);
}

export const config = { matcher: ['/admin/:path*', '/api/admin/:path*'] };
