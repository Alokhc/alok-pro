import { neon } from '@neondatabase/serverless';
import { SEED } from './seed';

const url = process.env.DATABASE_URL || process.env.POSTGRES_URL || '';
export const hasDb = Boolean(url);

type Query = { query: (text: string, params?: unknown[]) => Promise<any[]> };
const isLocal = /@(localhost|127\.0\.0\.1)(:|\/)/.test(url);

// Neon over HTTP in production; a plain Postgres pool when DATABASE_URL points at localhost (local dev).
let pgPool: any = null;
const sql: Query | null = !hasDb ? null : isLocal
  ? { query: async (t, p) => { if (!pgPool) { const { Pool } = await import('pg'); pgPool = new Pool({ connectionString: url }); } return (await pgPool.query(t, p)).rows; } }
  : (() => { const n = neon(url); return { query: (t: string, p?: unknown[]) => n.query(t, p as any[]) as Promise<any[]> }; })();

let ready: Promise<void> | null = null;

/** Creates the table on first use and seeds it once. */
export function db() {
  if (!sql) throw new Error('No database connected. Add a Neon database to the Vercel project (Storage tab).');
  if (!ready) {
    ready = (async () => {
      await sql.query(`CREATE TABLE IF NOT EXISTS projects (
        id SERIAL PRIMARY KEY,
        slug TEXT UNIQUE NOT NULL,
        title TEXT NOT NULL,
        summary TEXT NOT NULL DEFAULT '',
        body TEXT NOT NULL DEFAULT '',
        category TEXT NOT NULL DEFAULT 'Web',
        filter TEXT NOT NULL DEFAULT 'web',
        year TEXT NOT NULL DEFAULT '',
        color TEXT NOT NULL DEFAULT '#b3261e',
        ink TEXT,
        tags TEXT[] NOT NULL DEFAULT '{}',
        video_url TEXT, poster_url TEXT,
        github_url TEXT, live_url TEXT, docs_url TEXT,
        status TEXT NOT NULL DEFAULT 'shipped',
        progress INT,
        now_note TEXT NOT NULL DEFAULT '',
        sort_order INT NOT NULL DEFAULT 0,
        published BOOLEAN NOT NULL DEFAULT true,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )`);
      const rows = await sql.query('SELECT COUNT(*)::int AS n FROM projects');
      if ((rows[0] as { n: number }).n === 0) {
        for (const p of SEED) {
          await sql.query(
            `INSERT INTO projects (slug,title,summary,body,category,filter,year,color,ink,tags,video_url,poster_url,github_url,live_url,docs_url,status,progress,now_note,sort_order,published)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20) ON CONFLICT (slug) DO NOTHING`,
            [p.slug, p.title, p.summary, p.body, p.category, p.filter, p.year, p.color, p.ink, p.tags, p.videoUrl, p.posterUrl,
             p.githubUrl, p.liveUrl, p.docsUrl, p.status, p.progress, p.nowNote, p.sortOrder, p.published]);
        }
      }
    })().catch(e => { ready = null; throw e; });
  }
  return { sql, ready };
}
