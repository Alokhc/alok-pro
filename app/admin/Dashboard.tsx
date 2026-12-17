'use client';
import { useState } from 'react';
import type { Project } from '@/lib/types';

export default function Dashboard({ initial, canEdit }: { initial: Project[]; canEdit: boolean }) {
  const [list, setList] = useState(initial);
  const [err, setErr] = useState('');

  async function move(i: number, d: number) {
    const next = [...list]; const [x] = next.splice(i, 1); next.splice(i + d, 0, x); setList(next);
    const r = await fetch('/api/admin/reorder', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ids: next.map(p => p.id) }) });
    if (!r.ok) setErr((await r.json().catch(() => ({}))).error || 'Could not reorder.');
  }

  return (
    <>
      <div className="saveRow" style={{ marginBottom: 18 }}>
        {canEdit ? <a className="btn main" href="/admin/projects/new">+ New project</a> : <button className="btn main" disabled>+ New project</button>}
        <span style={{ color: 'var(--mute)', fontSize: 13 }}>{list.length} project{list.length === 1 ? '' : 's'}</span>
      </div>
      {err && <p className="err">{err}</p>}
      <div className="plist">
        {list.map((p, i) => (
          <div key={p.id} className="prow" style={{ ['--c' as any]: p.color }}>
            <div className="order">
              <button aria-label="Move up" disabled={!canEdit || i === 0} onClick={() => move(i, -1)}>↑</button>
              <button aria-label="Move down" disabled={!canEdit || i === list.length - 1} onClick={() => move(i, 1)}>↓</button>
            </div>
            <div className="thumb" />
            <div>
              <h3>{p.title}</h3>
              <div className="meta">
                <span className="tag">{p.category}</span>
                {p.status === 'building' && <span className="tag live">Building{p.progress != null ? ` · ${p.progress}%` : ''}</span>}
                {!p.published && <span className="tag off">Hidden</span>}
                <span className="tag">{p.videoUrl ? 'Video ✓' : 'No video'}</span>
              </div>
            </div>
            <div className="acts">
              <a className="btn sm" href={`/projects/${p.slug}`} target="_blank" rel="noopener">View</a>
              {canEdit && <a className="btn sm" href={`/admin/projects/${p.id}`}>Edit</a>}
            </div>
          </div>
        ))}
        {!list.length && <div className="empty">No projects yet. Add your first one.</div>}
      </div>
    </>
  );
}
