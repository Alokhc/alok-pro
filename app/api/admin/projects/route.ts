import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { hasDb } from '@/lib/db';
import { createProject, listProjects, parseInput } from '@/lib/projects';

export async function GET() {
  return NextResponse.json({ projects: await listProjects({ all: true }), hasDb });
}

export async function POST(req: Request) {
  if (!hasDb) return NextResponse.json({ error: 'Connect a Neon database first (Vercel → Storage).' }, { status: 400 });
  try {
    const p = await createProject(parseInput(await req.json()));
    revalidatePath('/', 'layout');
    return NextResponse.json({ project: p });
  } catch (e: any) { return NextResponse.json({ error: e.message || 'Could not save.' }, { status: 400 }); }
}
