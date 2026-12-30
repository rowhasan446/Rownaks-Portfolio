import { admin, json } from '@/lib/auth';
import db from '@/lib/db';

export const PATCH = admin(async (req, { params }) => {
  const m = await db.get('messages', (await params).id);
  if (!m) return json({ error: 'That message is gone.' }, 404);
  await db.put('messages', { ...m, read: true });
  return json({ ok: true });
});

export const DELETE = admin(async (req, { params }) => {
  await db.del('messages', (await params).id);
  return json({ ok: true });
});
