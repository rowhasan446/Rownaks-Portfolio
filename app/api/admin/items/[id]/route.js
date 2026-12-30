import { revalidatePath } from 'next/cache';
import { admin, json } from '@/lib/auth';
import { dropUnused, getAll } from '@/lib/content';
import db from '@/lib/db';

export const DELETE = admin(async (req, { params }) => {
  const { id } = await params;
  const { items } = await getAll();
  const old = items.find((e) => e.id === id);
  if (!old) return json({ error: 'That entry no longer exists.' }, 404);
  await db.del('items', id);
  if (old.kind === 'Skill')
    for (const { id: _id, ...e } of items) if (e.stack?.includes(old.key)) await db.put('items', { ...e, _id, stack: e.stack.filter((k) => k !== old.key) });
  await dropUnused([old.img, old.pdf]);
  revalidatePath('/');
  return json(await getAll());
});
