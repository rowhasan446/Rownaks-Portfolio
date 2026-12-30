import { revalidatePath } from 'next/cache';
import { admin, json } from '@/lib/auth';
import { dropUnused, getAll } from '@/lib/content';
import db from '@/lib/db';
import { SITE_FIELDS } from '@/lib/fields';
import { validate } from '@/lib/validate';

export const PUT = admin(async (req) => {
  const { value, error, field } = validate(SITE_FIELDS, await req.json());
  if (error) return json({ error, field }, 400);
  const { site: old } = await getAll();
  await db.put('site', { _id: 'site', ...value });
  await dropUnused([old.portrait, old.resume]);
  revalidatePath('/', 'layout');
  return json(await getAll());
});
