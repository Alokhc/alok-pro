import { NextResponse } from 'next/server';
import { handleUpload, type HandleUploadBody } from '@vercel/blob/client';
import { cookies } from 'next/headers';
import { COOKIE, verifyToken } from '@/lib/auth';

// Videos and posters go straight from your browser to Vercel Blob (no size limit from this server).
export async function POST(req: Request) {
  if (!process.env.BLOB_READ_WRITE_TOKEN) return NextResponse.json({ error: 'Connect a Blob store first (Vercel → Storage).' }, { status: 400 });
  const body = (await req.json()) as HandleUploadBody;
  try {
    const result = await handleUpload({
      body, request: req,
      onBeforeGenerateToken: async () => {
        const jar = await cookies();
        if (!(await verifyToken(jar.get(COOKIE)?.value))) throw new Error('Not signed in');
        return {
          allowedContentTypes: ['video/mp4', 'video/webm', 'video/quicktime', 'image/jpeg', 'image/png', 'image/webp'],
          maximumSizeInBytes: 500 * 1024 * 1024,
          addRandomSuffix: true,
        };
      },
      onUploadCompleted: async () => {},
    });
    return NextResponse.json(result);
  } catch (e: any) {
    return NextResponse.json({ error: e.message || 'Upload failed' }, { status: 400 });
  }
}
