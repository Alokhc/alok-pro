'use client';
import { useState } from 'react';
import { upload } from '@vercel/blob/client';
import type { Project } from '@/lib/types';

type F = {
  title: string; slug: string; summary: string; body: string; category: string; filter: string; year: string;
  color: string; ink: string; useInk: boolean; tags: string;
  videoUrl: string; posterUrl: string; githubUrl: string; liveUrl: string; docsUrl: string;
  status: 'shipped' | 'building'; progress: number | ''; nowNote: string; published: boolean;
};

const blank: F = {
  title: '', slug: '', summary: '', body: '', category: '', filter: 'web', year: String(new Date().getFullYear()),
  color: '#b3261e', ink: '#1a1716', useInk: false, tags: '',
  videoUrl: '', posterUrl: '', githubUrl: '', liveUrl: '', docsUrl: '',
  status: 'shipped', progress: '', nowNote: '', published: true,
};

const fromProject = (p: Project): F => ({
  title: p.title, slug: p.slug, summary: p.summary, body: p.body, category: p.category, filter: p.filter, year: p.year,
  color: p.color, ink: p.ink || '#1a1716', useInk: !!p.ink, tags: p.tags.join(', '),
  videoUrl: p.videoUrl || '', posterUrl: p.posterUrl || '', githubUrl: p.githubUrl || '', liveUrl: p.liveUrl || '', docsUrl: p.docsUrl || '',
  status: p.status, progress: p.progress ?? '', nowNote: p.nowNote, published: p.published,
});

const CATS = ['AI / ML', 'Full-stack', 'Web', 'Systems', 'Mobile', 'Tool', 'Game'];

export default function ProjectForm({ initial }: { initial?: Project }) {
  const [f, setF] = useState<F>(initial ? fromProject(initial) : blank);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok?: string; err?: string }>({});
  const [vProg, setVProg] = useState<number | null>(null);
  const [pProg, setPProg] = useState<number | null>(null);
  const [localVideo, setLocalVideo] = useState<File | null>(null);
  const set = <K extends keyof F>(k: K, v: F[K]) => setF(s => ({ ...s, [k]: v }));

  async function send(file: File | Blob, name: string, onProg: (n: number | null) => void) {
    onProg(0);
    try {
      const r = await upload(`projects/${name}`, file, {
        access: 'public', handleUploadUrl: '/api/admin/upload', multipart: file.size > 20 * 1024 * 1024,
        onUploadProgress: e => onProg(Math.round(e.percentage)),
      });
      onProg(null); return r.url;
    } catch (e: any) { onProg(null); setMsg({ err: e?.message || 'Upload failed. Is a Blob store connected?' }); return null; }
  }

  async function onVideo(file?: File) {
    if (!file) return;
    setMsg({}); setLocalVideo(file);
    const url = await send(file, safe(file.name), setVProg);
    if (url) { set('videoUrl', url); if (!f.posterUrl) grabFrame(file); }
  }
  async function onPoster(file?: File) {
    if (!file) return;
    setMsg({});
    const url = await send(file, safe(file.name), setPProg);
    if (url) set('posterUrl', url);
  }

  /** Takes a frame ~1.5s into the video and uploads it as the poster. */
  async function grabFrame(file?: File | null) {
    setMsg({});
    const src = file ? URL.createObjectURL(file) : f.videoUrl;
    if (!src) return;
    const v = document.createElement('video');
    v.muted = true; v.playsInline = true; v.crossOrigin = 'anonymous'; v.src = src;
    try {
      await new Promise<void>((res, rej) => { v.onloadeddata = () => res(); v.onerror = () => rej(new Error('Could not read the video.')); });
      v.currentTime = Math.min(1.5, (v.duration || 2) / 2);
      await new Promise<void>(res => { v.onseeked = () => res(); });
      const c = document.createElement('canvas');
      const w = Math.min(1280, v.videoWidth); c.width = w; c.height = Math.round(v.videoHeight * (w / v.videoWidth));
      c.getContext('2d')!.drawImage(v, 0, 0, c.width, c.height);
      const blob: Blob = await new Promise((res, rej) => c.toBlob(b => b ? res(b) : rej(new Error('Could not capture a frame.')), 'image/jpeg', .86));
      const url = await send(blob, `${f.slug || safe(f.title) || 'poster'}-poster.jpg`, setPProg);
      if (url) set('posterUrl', url);
    } catch (e: any) { setMsg({ err: e.message || 'Could not grab a frame. Upload a poster image instead.' }); }
    finally { if (file) URL.revokeObjectURL(src); }
  }

  async function save(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMsg({});
    const body = { ...f, ink: f.useInk ? f.ink : null, slug: f.slug || f.title };
    const r = await fetch(initial ? `/api/admin/projects/${initial.id}` : '/api/admin/projects', {
      method: initial ? 'PUT' : 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body),
    });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) { setMsg({ err: j.error || 'Could not save.' }); return; }
    if (!initial) { location.href = `/admin/projects/${j.project.id}?saved=1`; return; }
    setF(fromProject(j.project)); setMsg({ ok: 'Saved. It’s live on the site.' });
  }

  async function remove() {
    if (!initial) return;
    if (!confirm(`Delete “${initial.title}” for good? Its uploaded video and poster are deleted too. This can't be undone.`)) return;
    setBusy(true);
    const r = await fetch(`/api/admin/projects/${initial.id}`, { method: 'DELETE' });
    if (r.ok) location.href = '/admin'; else { setBusy(false); setMsg({ err: 'Could not delete.' }); }
  }

  const tc = f.useInk ? f.ink : '#ffffff';
  return (
    <form className="form" onSubmit={save}>
      <div style={{ display: 'grid', gap: 20 }}>
        <section className="panel">
          <h2>Basics</h2>
          <div className="field"><label htmlFor="title">Name</label>
            <input id="title" type="text" required value={f.title} onChange={e => set('title', e.target.value)} placeholder="e.g. APEX" /></div>
          <div className="field"><label htmlFor="summary">Short description</label>
            <textarea id="summary" value={f.summary} onChange={e => set('summary', e.target.value)} placeholder="One or two lines. Shown on the shelf and the projects list." style={{ minHeight: 80 }} /></div>
          <div className="field"><label htmlFor="body">Full write-up <small>(optional)</small></label>
            <textarea id="body" className="tall" value={f.body} onChange={e => set('body', e.target.value)} placeholder="The story on the project page. Leave a blank line between paragraphs." /></div>
          <div className="row2">
            <div className="field"><label htmlFor="cat">Category label</label>
              <input id="cat" type="text" list="cats" value={f.category} onChange={e => set('category', e.target.value)} placeholder="AI / ML" />
              <datalist id="cats">{CATS.map(c => <option key={c} value={c} />)}</datalist></div>
            <div className="field"><label htmlFor="filter">Shelf filter</label>
              <select id="filter" value={f.filter} onChange={e => set('filter', e.target.value)}>
                <option value="ai">AI / ML</option><option value="web">Web</option><option value="sys">Systems</option><option value="other">Other</option>
              </select></div>
          </div>
          <div className="row2">
            <div className="field"><label htmlFor="year">Year</label>
              <input id="year" type="text" inputMode="numeric" value={f.year} onChange={e => set('year', e.target.value)} placeholder="2026" /></div>
            <div className="field"><label htmlFor="tags">Tags / stack</label>
              <input id="tags" type="text" value={f.tags} onChange={e => set('tags', e.target.value)} placeholder="Next.js, Python, WebSockets" /><small>Comma-separated</small></div>
          </div>
          <div className="field"><label htmlFor="slug">Page address</label>
            <input id="slug" type="text" value={f.slug} onChange={e => set('slug', e.target.value)} placeholder={(f.title || 'project-name').toLowerCase().replace(/[^a-z0-9]+/g, '-')} />
            <small>/projects/{f.slug || (f.title || 'project-name').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}</small></div>
        </section>

        <section className="panel">
          <h2>Video &amp; poster</h2>
          <div className={`drop${f.videoUrl ? ' has' : ''}`}>
            {f.videoUrl ? <video src={f.videoUrl} controls muted playsInline preload="metadata" /> : <span>No video yet</span>}
            {vProg != null && <div className="bar"><i style={{ width: `${vProg}%` }} /></div>}
            <div className="saveRow">
              <label className="btn sm" style={{ cursor: 'pointer' }}>{f.videoUrl ? 'Replace video' : 'Upload video'}
                <input type="file" accept="video/mp4,video/webm,video/quicktime" hidden onChange={e => onVideo(e.target.files?.[0])} /></label>
              {f.videoUrl && <button type="button" className="btn sm danger" onClick={() => set('videoUrl', '')}>Remove</button>}
              <small style={{ color: 'var(--mute)' }}>MP4 works everywhere. Up to 500 MB.</small>
            </div>
            <input type="url" value={f.videoUrl} onChange={e => set('videoUrl', e.target.value)} placeholder="…or paste a video URL" />
          </div>
          <div className={`drop${f.posterUrl ? ' has' : ''}`}>
            {f.posterUrl ? <img src={f.posterUrl} alt="Poster" /> : <span>No poster yet. One is grabbed from the video automatically.</span>}
            {pProg != null && <div className="bar"><i style={{ width: `${pProg}%` }} /></div>}
            <div className="saveRow">
              <label className="btn sm" style={{ cursor: 'pointer' }}>Upload image
                <input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={e => onPoster(e.target.files?.[0])} /></label>
              {(localVideo || f.videoUrl) && <button type="button" className="btn sm" onClick={() => grabFrame(localVideo)}>Grab frame from video</button>}
              {f.posterUrl && <button type="button" className="btn sm danger" onClick={() => set('posterUrl', '')}>Remove</button>}
            </div>
          </div>
        </section>

        <section className="panel">
          <h2>Links</h2>
          <div className="field"><label htmlFor="live">Live preview</label><input id="live" type="url" value={f.liveUrl} onChange={e => set('liveUrl', e.target.value)} placeholder="https://…" /></div>
          <div className="field"><label htmlFor="gh">GitHub</label><input id="gh" type="url" value={f.githubUrl} onChange={e => set('githubUrl', e.target.value)} placeholder="https://github.com/…" /></div>
          <div className="field"><label htmlFor="docs">Docs</label><input id="docs" type="url" value={f.docsUrl} onChange={e => set('docsUrl', e.target.value)} placeholder="https://…" /></div>
        </section>
      </div>

      <div className="sticky">
        <section className="panel">
          <h2>Look on the shelf</h2>
          <div className="pv" style={{ ['--c' as any]: f.color, ['--tc' as any]: tc }}>
            <div className="sp"><span>{f.title || 'Name'}</span></div>
            <div className="sl"><div className="art">{f.posterUrl && <img src={f.posterUrl} alt="" />}</div><b>{f.title || 'Name'}</b></div>
          </div>
          <div className="saveRow">
            <input type="color" aria-label="Cover colour" value={f.color} onChange={e => set('color', e.target.value)} />
            <span style={{ fontSize: 13 }}>Cover colour</span>
          </div>
          <label className="check"><input type="checkbox" checked={f.useInk} onChange={e => set('useInk', e.target.checked)} />Dark text (for light colours)</label>
          {f.useInk && <div className="saveRow"><input type="color" aria-label="Text colour" value={f.ink} onChange={e => set('ink', e.target.value)} /><span style={{ fontSize: 13 }}>Text colour</span></div>}
        </section>

        <section className="panel">
          <h2>Status</h2>
          <div className="seg" role="group" aria-label="Status">
            <button type="button" className={f.status === 'shipped' ? 'on' : ''} onClick={() => set('status', 'shipped')}>Shipped</button>
            <button type="button" className={f.status === 'building' ? 'on' : ''} onClick={() => set('status', 'building')}>Building now</button>
          </div>
          {f.status === 'building' && <>
            <div className="field"><label htmlFor="prog">Progress {f.progress === '' ? '(not shown)' : `${f.progress}%`}</label>
              <input id="prog" type="range" min={0} max={100} step={5} value={f.progress === '' ? 0 : f.progress} onChange={e => set('progress', Number(e.target.value))} />
              {f.progress !== '' && <button type="button" className="btn sm" style={{ width: 'max-content' }} onClick={() => set('progress', '')}>Hide progress</button>}</div>
            <div className="field"><label htmlFor="note">What you&apos;re doing right now</label>
              <input id="note" type="text" maxLength={160} value={f.nowNote} onChange={e => set('nowNote', e.target.value)} placeholder="e.g. Wiring up PS5 session timers" />
              <small>Shown in the “Now building” card on the home page. The most recently saved “building” project is the one shown.</small></div>
          </>}
          <label className="check"><input type="checkbox" checked={f.published} onChange={e => set('published', e.target.checked)} />Visible on the site</label>
        </section>

        <section className="panel">
          <div className="saveRow">
            <button className="btn main" disabled={busy || vProg != null || pProg != null}>{busy ? 'Saving…' : initial ? 'Save changes' : 'Create project'}</button>
            <a className="btn" href="/admin">Back</a>
            {initial && <button type="button" className="btn danger" onClick={remove} disabled={busy} style={{ marginLeft: 'auto' }}>Delete</button>}
          </div>
          {(vProg != null || pProg != null) && <small style={{ color: 'var(--mute)' }}>Wait for the upload to finish before saving.</small>}
          {msg.ok && <p className="ok">{msg.ok}</p>}
          {msg.err && <p className="err">{msg.err}</p>}
        </section>
      </div>
    </form>
  );
}

function safe(name: string) { return name.toLowerCase().replace(/[^a-z0-9.]+/g, '-').replace(/^-+|-+$/g, '') || 'file'; }
