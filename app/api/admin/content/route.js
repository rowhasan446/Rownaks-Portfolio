import { admin, json } from '@/lib/auth';
import { getAll } from '@/lib/content';
import db from '@/lib/db';

export const GET = admin(async () => {
  const messages = (await db.all('messages')).map(({ _id, ...m }) => ({ ...m, id: _id })).sort((a, b) => new Date(b.at) - new Date(a.at));
  return json({ ...(await getAll()), messages });
});
