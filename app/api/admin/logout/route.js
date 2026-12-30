import { admin, json, signOut } from '@/lib/auth';

export const POST = admin(async (req) => {
  const { everywhere } = await req.json().catch(() => ({}));
  await signOut(everywhere === true);
  return json({ ok: true });
});
