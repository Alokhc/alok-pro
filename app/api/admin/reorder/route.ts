import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { hasDb } from '@/lib/db';
import { reorderProjects } from '@/lib/projects';

export async function POST(req: Request) {
  if (!hasDb) return NextResponse.json({ error: 'No database connected.' }, { status: 400 });
  const { ids } = await req.json();
  if (!Array.isArray(ids)) return NextResponse.json({ error: 'ids required' }, { status: 400 });
  await reorderProjects(ids.map(Number));
  revalidatePath('/', 'layout');
  return NextResponse.json({ ok: true });
}
