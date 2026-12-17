import { readFile } from 'node:fs/promises';
import path from 'node:path';
import HomeExperience from './HomeExperience';
import { currentProject, listProjects, toLibrary } from '@/lib/projects';
import type { Project } from '@/lib/types';

export const dynamic = 'force-dynamic';

const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

function ago(iso: string) {
  const d = (Date.now() - +new Date(iso)) / 1000;
  if (d < 0 || +new Date(iso) === 0) return '';
  if (d < 3600) return 'updated just now';
  if (d < 86400) return `updated ${Math.round(d / 3600)}h ago`;
  return `updated ${Math.round(d / 86400)}d ago`;
}

function nowCard(p: Project | null) {
  if (!p) return '';
  const pg = p.progress != null
    ? `<span class="pg"><i style="width:${p.progress}%"></i></span><span class="pgt"><span>${p.progress}%</span><span>${esc(ago(p.updatedAt))}</span></span>`
    : (ago(p.updatedAt) ? `<span class="pgt"><span></span><span>${esc(ago(p.updatedAt))}</span></span>` : '');
  return `<a class="now reveal" href="/projects/${esc(p.slug)}"><span class="lab">Now building</span><b>${esc(p.title)}</b>${p.nowNote ? `<span class="note">${esc(p.nowNote)}</span>` : ''}${pg}</a>`;
}

export default async function Home() {
  const [projects, now, raw] = await Promise.all([
    listProjects(), currentProject(),
    readFile(path.join(process.cwd(), 'src/home/home.html'), 'utf8'),
  ]);
  // JSON inside a <script> tag: escape "<" so a title can never close the tag
  const json = JSON.stringify(projects.map(toLibrary)).replace(/</g, '\\u003c');
  const html = raw.replace('__PROJECTS_JSON__', json).replace('__NOW__', nowCard(now));
  return <HomeExperience html={html} />;
}
