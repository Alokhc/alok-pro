export type Status = 'shipped' | 'building';

export type Project = {
  id: number;
  slug: string;
  title: string;
  summary: string;        // one or two lines, shown on the shelf and cards
  body: string;           // longer write-up for the project page (blank lines = new paragraph)
  category: string;       // label shown to visitors, e.g. "AI / ML"
  filter: 'ai' | 'web' | 'sys' | 'other';
  year: string;
  color: string;          // spine / sleeve colour
  ink: string | null;     // text colour on the spine (only needed for light colours)
  tags: string[];
  videoUrl: string | null;
  posterUrl: string | null;
  githubUrl: string | null;
  liveUrl: string | null;
  docsUrl: string | null;
  status: Status;
  progress: number | null;  // 0–100, only for "building"
  nowNote: string;          // what you're doing right now, shown on the home page
  sortOrder: number;
  published: boolean;
  updatedAt: string;
};

export type ProjectInput = Omit<Project, 'id' | 'updatedAt'>;
