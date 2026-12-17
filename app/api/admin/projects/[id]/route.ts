import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { del } from '@vercel/blob';
import { hasDb } from '@/lib/db';
import { deleteProject, getProjectById, parseInput, updateProject } from '@/lib/projects';

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_: Request, { params }: Ctx) {
  const p = await getProjectById(Number((await params).id));
  return p ? NextResponse.json({ project: p }) : NextResponse.json({ error: 'Not found' }, { status: 404 });
}

export async function PUT(req: Request, { params }: Ctx) {
  if (!hasDb) return NextResponse.json({ error: 'Connect a Neon database first (Vercel → Storage).' }, { status: 400 });
  try {
    const before = await getProjectById(Number((await params).id));
    const p = await updateProject(Number((await params).id), parseInput(await req.json()));
    // clean up files that were replaced
    const old = [before?.videoUrl, before?.posterUrl].filter(u => u && u !== p.videoUrl && u !== p.posterUrl && /blob\.vercel-storage\.com/.test(u!));
    if (old.length && process.env.BLOB_READ_WRITE_TOKEN) await del(old as string[]).catch(() => {});
    revalidatePath('/', 'layout');
    return NextResponse.json({ project: p });
  } catch (e: any) { return NextResponse.json({ error: e.message || 'Could not save.' }, { status: 400 }); }
}

export async function DELETE(_: Request, { params }: Ctx) {
  if (!hasDb) return NextResponse.json({ error: 'No database connected.' }, { status: 400 });
  const row = await deleteProject(Number((await params).id));
  const files = [row?.video_url, row?.poster_url].filter(u => u && /blob\.vercel-storage\.com/.test(u));
  if (files.length && process.env.BLOB_READ_WRITE_TOKEN) await del(files).catch(() => {});
  revalidatePath('/', 'layout');
  return NextResponse.json({ ok: true });
}
