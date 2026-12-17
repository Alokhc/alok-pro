import { listProjects } from '@/lib/projects';
import { hasDb } from '@/lib/db';
import AdminTop from './AdminTop';
import Dashboard from './Dashboard';

export const dynamic = 'force-dynamic';

export default async function AdminHome() {
  const projects = await listProjects({ all: true });
  return (
    <>
      <AdminTop />
      <div className="wrap">
        <h1 className="t">Projects</h1>
        <p className="sub">Everything here shows on the shelf, the projects page and its own page. Order here = order on the site.</p>
        {!hasDb && <div className="warn"><b>No database connected.</b> You&apos;re seeing the two starter projects read-only. In Vercel, open your project → Storage → connect a <b>Neon</b> database, then redeploy.</div>}
        {!process.env.BLOB_READ_WRITE_TOKEN && <div className="warn"><b>No Blob store connected.</b> Video and poster uploads need one. In Vercel → Storage → create a <b>Blob</b> store and connect it, then redeploy. (You can still paste video URLs.)</div>}
        <Dashboard initial={projects} canEdit={hasDb} />
      </div>
    </>
  );
}
