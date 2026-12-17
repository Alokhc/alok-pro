import { NextResponse } from 'next/server';
import { COOKIE, checkPassword, makeToken } from '@/lib/auth';

export async function POST(req: Request) {
  if (!process.env.ADMIN_PASSWORD) return NextResponse.json({ error: 'ADMIN_PASSWORD is not set in the Vercel project.' }, { status: 500 });
  const { password } = await req.json().catch(() => ({ password: '' }));
  if (!(await checkPassword(String(password || '')))) {
    await new Promise(r => setTimeout(r, 600)); // slow down guessing
    return NextResponse.json({ error: 'Wrong password.' }, { status: 401 });
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE, await makeToken(), { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 14 * 86400 });
  return res;
}
