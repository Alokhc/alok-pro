import { db, hasDb } from './db';
import { SEED } from './seed';
import type { Project, ProjectInput } from './types';

type Row = Record<string, any>;
const map = (r: Row): Project => ({
  id: r.id, slug: r.slug, title: r.title, summary: r.summary, body: r.body,
  category: r.category, filter: r.filter, year: r.year, color: r.color, ink: r.ink,
  tags: r.tags || [], videoUrl: r.video_url, posterUrl: r.poster_url,
  githubUrl: r.github_url, liveUrl: r.live_url, docsUrl: r.docs_url,
  status: r.status, progress: r.progress, nowNote: r.now_note,
  sortOrder: r.sort_order, published: r.published,
  updatedAt: new Date(r.updated_at).toISOString(),
});

/** Public list (published only), in your chosen order. Falls back to the seed if no database yet. */
export async function listProjects(opts: { all?: boolean } = {}): Promise<Project[]> {
  if (!hasDb) return SEED.filter(p => opts.all || p.published);
  const { sql, ready } = db(); await ready;
  const rows = await sql.query(`SELECT * FROM projects ${opts.all ? '' : 'WHERE published'} ORDER BY sort_order ASC, id ASC`);
  return (rows as Row[]).map(map);
}

export async function getProject(slug: string): Promise<Project | null> {
  if (!hasDb) return SEED.find(p => p.slug === slug) || null;
  const { sql, ready } = db(); await ready;
  const rows = await sql.query('SELECT * FROM projects WHERE slug = $1 LIMIT 1', [slug]);
  return rows[0] ? map(rows[0] as Row) : null;
}

export async function getProjectById(id: number): Promise<Project | null> {
  if (!hasDb) return SEED.find(p => p.id === id) || null;
  const { sql, ready } = db(); await ready;
  const rows = await sql.query('SELECT * FROM projects WHERE id = $1', [id]);
  return rows[0] ? map(rows[0] as Row) : null;
}

/** The project shown in "Now building": the most recently updated published project marked as building. */
export async function currentProject(): Promise<Project | null> {
  const all = await listProjects();
  const b = all.filter(p => p.status === 'building').sort((a, b) => +new Date(b.updatedAt) - +new Date(a.updatedAt));
  return b[0] || null;
}

export function slugify(s: string) {
  return s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'project';
}

const cleanUrl = (u: unknown) => {
  const s = String(u ?? '').trim();
  if (!s) return null;
  if (s.startsWith('/')) return s;
  try { const x = new URL(s); return x.protocol === 'http:' || x.protocol === 'https:' ? x.toString() : null; } catch { return null; }
};

/** Validates and normalises what the admin form sends. */
export function parseInput(b: any): ProjectInput {
  const title = String(b.title ?? '').trim();
  if (!title) throw new Error('Title is required.');
  const filter = ['ai', 'web', 'sys', 'other'].includes(b.filter) ? b.filter : 'other';
  const color = /^#[0-9a-f]{6}$/i.test(b.color) ? b.color : '#b3261e';
  const ink = /^#[0-9a-f]{6}$/i.test(b.ink) ? b.ink : null;
  const p = b.progress === '' || b.progress == null ? null : Math.max(0, Math.min(100, Math.round(Number(b.progress))));
  return {
    slug: slugify(String(b.slug || title)),
    title, summary: String(b.summary ?? '').trim(), body: String(b.body ?? '').trim(),
    category: String(b.category ?? '').trim() || 'Project', filter, year: String(b.year ?? '').trim(),
    color, ink,
    tags: (Array.isArray(b.tags) ? b.tags : String(b.tags ?? '').split(',')).map((t: string) => String(t).trim()).filter(Boolean).slice(0, 8),
    videoUrl: cleanUrl(b.videoUrl), posterUrl: cleanUrl(b.posterUrl),
    githubUrl: cleanUrl(b.githubUrl), liveUrl: cleanUrl(b.liveUrl), docsUrl: cleanUrl(b.docsUrl),
    status: b.status === 'building' ? 'building' : 'shipped',
    progress: Number.isFinite(p as number) ? p : null,
    nowNote: String(b.nowNote ?? '').trim().slice(0, 160),
    sortOrder: Number.isFinite(Number(b.sortOrder)) ? Number(b.sortOrder) : 0,
    published: b.published !== false,
  };
}

export async function createProject(p: ProjectInput): Promise<Project> {
  const { sql, ready } = db(); await ready;
  const max = await sql.query('SELECT COALESCE(MAX(sort_order), -1) + 1 AS n FROM projects');
  let slug = p.slug, n = 2;
  while ((await sql.query('SELECT 1 FROM projects WHERE slug = $1', [slug])).length) slug = `${p.slug}-${n++}`;
  const rows = await sql.query(
    `INSERT INTO projects (slug,title,summary,body,category,filter,year,color,ink,tags,video_url,poster_url,github_url,live_url,docs_url,status,progress,now_note,sort_order,published)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20) RETURNING *`,
    [slug, p.title, p.summary, p.body, p.category, p.filter, p.year, p.color, p.ink, p.tags, p.videoUrl, p.posterUrl,
     p.githubUrl, p.liveUrl, p.docsUrl, p.status, p.progress, p.nowNote, (max[0] as Row).n, p.published]);
  return map(rows[0] as Row);
}

export async function updateProject(id: number, p: ProjectInput): Promise<Project> {
  const { sql, ready } = db(); await ready;
  let slug = p.slug, n = 2;
  while ((await sql.query('SELECT 1 FROM projects WHERE slug = $1 AND id <> $2', [slug, id])).length) slug = `${p.slug}-${n++}`;
  const rows = await sql.query(
    `UPDATE projects SET slug=$2,title=$3,summary=$4,body=$5,category=$6,filter=$7,year=$8,color=$9,ink=$10,tags=$11,video_url=$12,poster_url=$13,
       github_url=$14,live_url=$15,docs_url=$16,status=$17,progress=$18,now_note=$19,published=$20,updated_at=now()
     WHERE id=$1 RETURNING *`,
    [id, slug, p.title, p.summary, p.body, p.category, p.filter, p.year, p.color, p.ink, p.tags, p.videoUrl, p.posterUrl,
     p.githubUrl, p.liveUrl, p.docsUrl, p.status, p.progress, p.nowNote, p.published]);
  if (!rows[0]) throw new Error('Project not found.');
  return map(rows[0] as Row);
}

export async function deleteProject(id: number) {
  const { sql, ready } = db(); await ready;
  const rows = await sql.query('DELETE FROM projects WHERE id = $1 RETURNING video_url, poster_url', [id]);
  return rows[0] as Row | undefined;
}

export async function reorderProjects(ids: number[]) {
  const { sql, ready } = db(); await ready;
  for (let i = 0; i < ids.length; i++) await sql.query('UPDATE projects SET sort_order = $1 WHERE id = $2', [i, ids[i]]);
}

/** Shape used by the home page library. */
export function toLibrary(p: Project) {
  const sources: { src: string; type: string }[] = [];
  if (p.videoUrl) {
    if (p.videoUrl === '/media/apex.mp4') sources.push({ src: '/media/apex.webm', type: 'video/webm' });
    sources.push({ src: p.videoUrl, type: /\.webm(\?|$)/i.test(p.videoUrl) ? 'video/webm' : /\.mov(\?|$)/i.test(p.videoUrl) ? 'video/quicktime' : 'video/mp4' });
  }
  return {
    slug: p.slug, title: p.title, category: p.category, filter: p.filter, year: p.year,
    color: p.color, ink: p.ink || undefined, thick: Math.min(60, 44 + Math.round(p.title.length * .8)),
    desc: p.summary, tags: p.tags, poster: p.posterUrl || '', sources,
    github: p.githubUrl, live: p.liveUrl, docs: p.docsUrl, status: p.status,
  };
}
