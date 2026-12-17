import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getProject, listProjects } from '@/lib/projects';

export const dynamic = 'force-dynamic';
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await getProject((await params).slug);
  return p ? { title: p.title, description: p.summary } : { title: 'Not found' };
}

export default async function ProjectPage({ params }: Props) {
  const { slug } = await params;
  const p = await getProject(slug);
  if (!p || !p.published) notFound();
  const all = await listProjects();
  const next = all.length > 1 ? all[(all.findIndex(x => x.id === p.id) + 1) % all.length] : null;
  const paras = p.body.split(/\n\s*\n/).map(s => s.trim()).filter(Boolean);
  const links = [[p.liveUrl, 'Live preview ↗', true], [p.githubUrl, 'GitHub ↗', false], [p.docsUrl, 'Docs ↗', false]].filter(l => l[0]) as [string, string, boolean][];

  return (
    <article className="pd" style={{ ['--c' as any]: p.color }}>
      <Link href="/projects" className="pd-back rise">← All projects</Link>
      <div className="pd-top rise" style={{ ['--i' as any]: 1 }}>
        <span className="k">{[p.category, p.year].filter(Boolean).join(' · ')}</span>
        {p.status === 'building' && <span className="pill live">In progress</span>}
      </div>
      <h1 className="rise" style={{ ['--i' as any]: 2 }}>{p.title}<span className="dotc">.</span></h1>
      {p.summary && <p className="pd-sum rise" style={{ ['--i' as any]: 3 }}>{p.summary}</p>}
      {!!links.length && (
        <div className="pd-links rise" style={{ ['--i' as any]: 4 }}>
          {links.map(([href, label, main]) => <a key={href} href={href} target="_blank" rel="noopener" className={`btn${main ? ' main' : ''}`}>{label}</a>)}
        </div>
      )}

      <div className="pd-media rise" style={{ ['--i' as any]: 5 }}>
        {p.videoUrl
          ? <video src={p.videoUrl} poster={p.posterUrl || undefined} controls playsInline preload="metadata" />
          : <div className="novid"><div><b>{p.title}</b><span>{p.status === 'building' ? 'In progress · video soon' : 'Video coming soon'}</span></div></div>}
      </div>

      <div className="pd-grid">
        <aside className="pd-side">
          <dl>
            {p.category && <div><dt>Category</dt><dd>{p.category}</dd></div>}
            {p.year && <div><dt>Year</dt><dd>{p.year}</dd></div>}
            <div><dt>Status</dt><dd>{p.status === 'building' ? 'Building' : 'Shipped'}</dd>
              {p.status === 'building' && p.progress != null && <><div className="pd-prog"><i style={{ width: `${p.progress}%` }} /></div><dd style={{ fontSize: 13, color: 'var(--mute)', marginTop: 6 }}>{p.progress}% done</dd></>}
            </div>
            {p.status === 'building' && p.nowNote && <div><dt>Right now</dt><dd>{p.nowNote}</dd></div>}
            {!!p.tags.length && <div><dt>Stack &amp; tags</dt><dd className="tags">{p.tags.map(t => <span key={t} className="pill">{t}</span>)}</dd></div>}
          </dl>
        </aside>
        <div className="pd-body">
          {paras.length ? paras.map((t, i) => <p key={i}>{t}</p>) : <p className="empty">The full write-up for this project is coming soon.</p>}
        </div>
      </div>

      {next && next.id !== p.id && (
        <Link href={`/projects/${next.slug}`} className="pd-next">
          <span><span className="k">Next project</span><b>{next.title} →</b></span>
        </Link>
      )}
    </article>
  );
}
