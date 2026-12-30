import { cookies, headers } from 'next/headers';
import { NextResponse } from 'next/server';
import db, { storage } from './db.js';
import { checkPassword, sha256, token } from './crypto.js';

const COOKIE = 'cabinet';
const HOURS = 12;
const TRUSTED_HOURS = 30 * 24; // when "Trust this device" is ticked
const QUARTER = 15 * 60 * 1000;
const stored = () => process.env.ADMIN_PASSWORD_HASH;

export function setupProblem() {
  if (storage === 'none') return 'This site has no database yet. Set MONGODB_URI, then deploy again.';
  if (!stored()) return 'The admin login is not set up yet. Run npm run admin:setup.';
  return null;
}

export async function clientIp() {
  const h = await headers();
  return h.get('x-real-ip') || h.get('x-forwarded-for')?.split(',')[0].trim() || 'local';
}

const cookie = { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'strict', path: '/' };
// Changing the password signs every device out.
const fingerprint = () => sha256(stored()).slice(0, 24);
const epoch = async () => (await db.get('auth', 'auth'))?.epoch ?? 0;

export async function signIn(password, trust) {
  const ip = sha256(await clientIp()).slice(0, 24);
  if ((await db.bump(`login:${ip}`, QUARTER)) > 6 || (await db.bump('login:all', QUARTER)) > 200)
    return { status: 429, error: 'Too many tries. Wait 15 minutes, then try again.' };
  if (!(await checkPassword(String(password ?? '').slice(0, 200), stored()))) return { status: 401, error: 'That password is not right.' };
  const t = token(),
    seconds = (trust === true ? TRUSTED_HOURS : HOURS) * 3600;
  await db.put('temp', { _id: `session:${sha256(t)}`, epoch: await epoch(), fp: fingerprint(), expiresAt: new Date(Date.now() + seconds * 1000) });
  (await cookies()).set(COOKIE, t, { ...cookie, maxAge: seconds });
  return { status: 200 };
}

export async function signedIn() {
  if (setupProblem()) return false;
  const t = (await cookies()).get(COOKIE)?.value;
  if (!t) return false;
  const s = await db.get('temp', `session:${sha256(t)}`);
  return !!s && s.fp === fingerprint() && s.epoch === (await epoch());
}

export async function signOut(everywhere) {
  const jar = await cookies();
  const t = jar.get(COOKIE)?.value;
  if (t) await db.del('temp', `session:${sha256(t)}`);
  if (everywhere) await db.put('auth', { _id: 'auth', epoch: (await epoch()) + 1 });
  jar.set(COOKIE, '', { ...cookie, maxAge: 0 });
}

// Browsers always send Origin with a write, so another site cannot send one on your behalf.
export function sameOrigin(req) {
  try {
    return new URL(req.headers.get('origin')).host === (req.headers.get('x-forwarded-host') || req.headers.get('host'));
  } catch {
    return false;
  }
}

export const json = (data, status = 200) => NextResponse.json(data, { status, headers: { 'Cache-Control': 'no-store' } });

// Wraps every admin route: same site, signed in, and no internal details in errors.
export const admin = (fn) => async (req, ctx) => {
  try {
    if (req.method !== 'GET' && !sameOrigin(req)) return json({ error: 'Request blocked.' }, 403);
    if (!(await signedIn())) return json({ error: 'Please sign in again.' }, 401);
    return await fn(req, ctx);
  } catch (e) {
    console.error(e);
    return json({ error: 'Something went wrong on the server. Nothing was saved.' }, 500);
  }
};
