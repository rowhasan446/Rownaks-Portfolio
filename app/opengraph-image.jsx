import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { ImageResponse } from 'next/og';
import sharp from 'sharp';
import { getPublic } from '@/lib/content';
import db from '@/lib/db';

export const alt = 'Portfolio';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const revalidate = 3600;

async function portrait(url) {
  if (!url) return null;
  const data = url.startsWith('/files/') ? (await db.getFile(url.slice(7)))?.data : await readFile(path.join(process.cwd(), 'public', url));
  if (!data) return null;
  const { data: png, info } = await sharp(data).resize({ height: 580, width: 620, fit: 'inside' }).png().toBuffer({ resolveWithObject: true });
  return { src: `data:image/png;base64,${png.toString('base64')}`, width: info.width, height: info.height };
}

export default async function Image() {
  const { site } = await getPublic();
  const pic = await portrait(site.portrait).catch(() => null);
  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        background: 'linear-gradient(120deg, #1b080e 20%, #7a2030)',
        color: '#f5ebed',
        position: 'relative',
      }}
    >
      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '0 0 0 70px', width: 640 }}>
        <div style={{ fontSize: 104, lineHeight: 0.95, letterSpacing: '-0.04em' }}>{site.headline}</div>
        <div style={{ fontSize: 29, lineHeight: 1.35, marginTop: 34, color: '#ecd3d7' }}>{(site.looking || site.about).slice(0, 150)}</div>
      </div>
      {pic && <img alt="" src={pic.src} width={pic.width} height={pic.height} style={{ position: 'absolute', right: 0, bottom: 0 }} />}
    </div>,
    size,
  );
}
