import { revalidatePath } from 'next/cache';
import { admin, json } from '@/lib/auth';
import { getAll } from '@/lib/content';
import db from '@/lib/db';

// Receives the ids of one kind in their new order and hands the same positions back out.
export const PUT = admin(async (req) => {
  const { ids } = await req.json();
  const { items } = await getAll();
  const picked = Array.isArray(ids) ? ids.map((id) => items.find((e) => e.id === id)) : [];
  if (!picked.length || picked.includes(undefined) || new Set(ids).size !== ids.length) return json({ error: 'The list changed. Reload and try again.' }, 409);
  const slots = picked.map((e) => e.pos).sort((a, b) => a - b);
  for (const [i, { id, ...e }] of picked.entries()) if (e.pos !== slots[i]) await db.put('items', { ...e, _id: id, pos: slots[i] });
  revalidatePath('/');
  return json(await getAll());
});
