import db, { storage } from '@/lib/db';

export async function GET(req, { params }) {
  const { name } = await params;
  const file = /^[a-f0-9]{24}\.(webp|pdf)$/.test(name) && storage !== 'none' ? await db.getFile(name) : null;
  if (!file) return new Response('Not found', { status: 404 });
  return new Response(file.data, {
    headers: {
      'Content-Type': file.type,
      'Content-Disposition': 'inline',
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  });
}
