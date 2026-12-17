import { notFound } from 'next/navigation';
import { getProjectById } from '@/lib/projects';
import AdminTop from '../../AdminTop';
import ProjectForm from '../ProjectForm';

export const dynamic = 'force-dynamic';

export default async function EditProject({ params }: { params: Promise<{ id: string }> }) {
  const p = await getProjectById(Number((await params).id));
  if (!p) notFound();
  return (<><AdminTop /><div className="wrap"><h1 className="t">{p.title}</h1><p className="sub">Changes show on the site as soon as you save.</p><ProjectForm initial={p} /></div></>);
}
