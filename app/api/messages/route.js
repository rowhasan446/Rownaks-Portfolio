import { clientIp, json, sameOrigin } from '@/lib/auth';
import { sha256, token } from '@/lib/crypto';
import db, { storage } from '@/lib/db';

export async function POST(req) {
  if (!sameOrigin(req)) return json({ error: 'Request blocked.' }, 403);
  if (storage === 'none') return json({ error: 'The form is not connected yet. Please send an email instead.' }, 503);
  try {
    const body = await req.json();
    if (body.website) return json({ ok: true }); // a hidden field that only bots fill in
    const text = (k, max) =>
      String(body[k] ?? '')
        .trim()
        .slice(0, max + 1);
    const m = { name: text('name', 100), email: text('email', 200), text: text('text', 4000) };
    if (!m.name || m.name.length > 100) return json({ error: 'Please add your name.' }, 400);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(m.email) || m.email.length > 200) return json({ error: 'That email address does not look right.' }, 400);
    if (!m.text || m.text.length > 4000) return json({ error: 'Please write a message under 4,000 characters.' }, 400);
    const ip = sha256(await clientIp()).slice(0, 24),
      hour = 3600 * 1000;
    if ((await db.bump(`mail:${ip}`, hour)) > 5 || (await db.bump('mail:all', 24 * hour)) > 300)
      return json({ error: 'That is a lot of messages. Please try again later, or send an email.' }, 429);
    await db.insert('messages', { _id: token(12), ...m, read: false, at: new Date().toISOString() });
    return json({ ok: true });
  } catch (e) {
    console.error(e);
    return json({ error: 'The message was not saved. Please try again.' }, 500);
  }
}
