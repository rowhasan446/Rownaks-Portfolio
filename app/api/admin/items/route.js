import { revalidatePath } from 'next/cache';
import { admin, json } from '@/lib/auth';
import { dropUnused, getAll } from '@/lib/content';
import { token } from '@/lib/crypto';
import db from '@/lib/db';
import { KINDS } from '@/lib/fields';
import { slug } from '@/lib/hash';
import { validate } from '@/lib/validate';

// Create an entry, or update the one whose id is given.
export const POST = admin(async (req) => {
  const input = await req.json();
  if (!Object.hasOwn(KINDS, input.kind)) return json({ error: 'Unknown kind of entry.' }, 400);
  const { value, error, field } = validate(KINDS[input.kind].fields, input);
  if (error) return json({ error, field }, 400);
  value.key ||= slug(value.title);
  if (!value.key) return json({ error: 'Short name: needs at least one letter or number', field: 'key' }, 400);
  if (['sudo', 'admin'].includes(value.key)) return json({ error: 'Short name: that one opens this panel', field: 'key' }, 400);

  const { items } = await getAll();
  const old = input.id ? items.find((e) => e.id === input.id) : null;
  if (input.id && (!old || old.kind !== input.kind)) return json({ error: 'That entry no longer exists.' }, 404);
  const twin = items.find((e) => e.key === value.key && e.id !== old?.id);
  if (twin) return json({ error: `Short name: “${value.key}” already belongs to ${twin.title}`, field: 'key' }, 409);

  const id = old?.id ?? token(9);
  await db.put('items', { ...value, _id: id, kind: input.kind, live: input.live !== false, pos: old?.pos ?? Math.max(-1, ...items.map((e) => e.pos)) + 1 });
  if (old?.kind === 'Skill' && old.key !== value.key) await restack(items, old.key, value.key);
  if (old) await dropUnused([old.img, old.pdf]);
  revalidatePath('/');
  return json({ id, ...(await getAll()) });
});

// Keep projects pointing at a skill when its lookup word changes.
async function restack(items, from, to) {
  for (const { id, ...e } of items) if (e.stack?.includes(from)) await db.put('items', { ...e, _id: id, stack: e.stack.map((k) => (k === from ? to : k)) });
}
