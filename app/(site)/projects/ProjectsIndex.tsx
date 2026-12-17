'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import type { Project } from '@/lib/types';

const FILTERS = [['all', 'All'], ['ai', 'AI / ML'], ['web', 'Web'], ['sys', 'Systems'], ['other', 'Other']] as const;

export default function ProjectsIndex({ projects }: { projects: Project[] }) {
  const [f, setF] = useState<string>('all');
  const [hot, setHot] = useState<Project | null>(null);
  const prev = useRef<HTMLDivElement>(null);
  const list = projects.filter(p => f === 'all' || p.filter === f);
  const used = new Set(projects.map(p => p.filter));

  // the preview card trails the cursor
  useEffect(() => {
    let x = innerWidth / 2, y = innerHeight / 2, cx = x, cy = y, raf = 0;
    const move = (e: PointerEvent) => { x = e.clientX + 200; y = e.clientY; };
    const loop = () => { cx += (x - cx) * .16; cy += (y - cy) * .16; if (prev.current) prev.current.style.left = cx + 'px', prev.current.style.top = cy + 'px'; raf = requestAnimationFrame(loop); };
    addEventListener('pointermove', move); raf = requestAnimationFrame(loop);
    return () => { removeEventListener('pointermove', move); cancelAnimationFrame(raf); };
  }, []);

  return (
    <div className="pidx">
      <header className="pidx-head">
        <h1 className="rise">Projects<sup>{String(projects.length).padStart(2, '0')}</sup></h1>
        <p className="rise" style={{ ['--i' as any]: 1 }}>Everything I&apos;ve built and what I&apos;m building now. Open one for the video, the links and the story.</p>
      </header>

      <div className="pfilters rise" style={{ ['--i' as any]: 2 }}>
        {FILTERS.filter(([k]) => k === 'all' || used.has(k as any)).map(([k, l]) => (
          <button key={k} className={f === k ? 'on' : ''} onClick={() => setF(k)}>{l}</button>
        ))}
      </div>

      <div onPointerLeave={() => setHot(null)}>
        {list.map((p, i) => (
          <Link key={p.id} href={`/projects/${p.slug}`} className="prow rise" style={{ ['--i' as any]: i + 3, ['--c' as any]: p.color }}
            onPointerEnter={() => setHot(p)}>
            <span className="n">{String(projects.indexOf(p) + 1).padStart(2, '0')}</span>
            <span>
              <h2>{p.title}</h2>
              {p.summary && <span className="sum">{p.summary}</span>}
            </span>
            <span className="meta">
              {p.status === 'building' && <span className="pill live">In progress</span>}
              <span className="pill">{p.category}</span>
            </span>
            <span className="yr">{p.year}</span>
          </Link>
        ))}
        {!list.length && <p className="pempty">Nothing here yet.</p>}
      </div>

      <div ref={prev} className={`hoverprev${hot ? ' on' : ''}`} style={{ ['--c' as any]: hot?.color }} aria-hidden="true">
        {hot && (hot.videoUrl
          ? <video key={hot.id} src={hot.videoUrl} poster={hot.posterUrl || undefined} muted loop playsInline autoPlay />
          : hot.posterUrl ? <img src={hot.posterUrl} alt="" />
          : <div className="ph" style={{ color: hot.ink || '#fff' }}>{hot.title}</div>)}
      </div>
    </div>
  );
}
