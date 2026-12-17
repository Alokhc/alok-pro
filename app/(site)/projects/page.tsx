import type { Metadata } from 'next';
import { listProjects } from '@/lib/projects';
import ProjectsIndex from './ProjectsIndex';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Projects' };

export default async function ProjectsPage() {
  const projects = await listProjects();
  return <ProjectsIndex projects={projects} />;
}
