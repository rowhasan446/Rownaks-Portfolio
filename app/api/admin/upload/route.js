import { randomBytes } from 'node:crypto';
import sharp from 'sharp';
import { admin, json } from '@/lib/auth';
import db from '@/lib/db';

const MAX = 4 * 1024 * 1024; // hosting on Vercel accepts requests up to 4.5 MB

export const POST = admin(async (req) => {
  if (Number(req.headers.get('content-length')) > MAX + 20000) return json({ error: 'That file is over 4 MB.' }, 413);
  const file = (await req.formData()).get('file');
  if (!file || typeof file === 'string') return json({ error: 'No file arrived.' }, 400);
  if (file.size > MAX) return json({ error: 'That file is over 4 MB.' }, 413);
  const data = Buffer.from(await file.arrayBuffer());
  const id = randomBytes(12).toString('hex');

  // Trust what the bytes are, not the file name.
  if (data.subarray(0, 5).toString() === '%PDF-') {
    await db.putFile(`${id}.pdf`, data, 'application/pdf');
    return json({ url: `/files/${id}.pdf` });
  }
  let picture;
  try {
    const { format } = await sharp(data).metadata();
    if (!['jpeg', 'png', 'webp', 'avif', 'heif', 'gif'].includes(format)) throw new Error('type');
    // Redrawing the picture also strips location data and anything hidden in the file.
    picture = await sharp(data, { limitInputPixels: 5e7 })
      .rotate()
      .resize({ width: 1800, height: 1800, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 86 })
      .toBuffer();
  } catch {
    return json({ error: 'Use a JPG, PNG or WebP picture, or a PDF.' }, 415);
  }
  await db.putFile(`${id}.webp`, picture, 'image/webp');
  return json({ url: `/files/${id}.webp` });
});
