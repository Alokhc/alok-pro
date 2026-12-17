import type { Project } from './types';

// The two projects that exist today. Everything else is added from /admin.
export const SEED: Project[] = [
  {
    id: 1, slug: 'apex', title: 'APEX',
    summary: 'A voice-driven desktop assistant: it listens, then runs commands, opens windows and posts for you.',
    body: '',
    category: 'AI / ML', filter: 'ai', year: '', color: '#b3261e', ink: null,
    tags: ['AI / ML', 'Voice', 'Automation'],
    videoUrl: '/media/apex.mp4', posterUrl: '/media/apex-poster.jpg',
    githubUrl: null, liveUrl: null, docsUrl: null,
    status: 'shipped', progress: null, nowNote: '',
    sortOrder: 0, published: true, updatedAt: new Date(0).toISOString(),
  },
  {
    id: 2, slug: 'mario-gaming-cafe', title: 'Mario Gaming Café',
    summary: 'Management app for a gaming café: a manager dashboard, PC clients and PS5 sessions in one place.',
    body: '',
    category: 'Full-stack', filter: 'web', year: '', color: '#1d3a8a', ink: null,
    tags: ['Full-stack', 'Dashboard'],
    videoUrl: null, posterUrl: null,
    githubUrl: null, liveUrl: null, docsUrl: null,
    status: 'building', progress: null, nowNote: '',
    sortOrder: 1, published: true, updatedAt: new Date(0).toISOString(),
  },
];
