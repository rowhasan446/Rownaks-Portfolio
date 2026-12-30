// Runs the built site with a throwaway login and data folder, then checks it from the outside. Run `npm run build` first.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { rm } from 'node:fs/promises';
import sharp from 'sharp';
import { hashPassword } from '../lib/crypto.js';

const PORT = 3011,
  HOME = `http://localhost:${PORT}`,
  DATA = '.data-test';
const password = randomBytes(12).toString('hex');
await rm(DATA, { recursive: true, force: true });
const env = {
  ...process.env,
  NODE_ENV: 'production',
  DATA_DIR: DATA,
  MONGODB_URI: '',
  ADMIN_PASSWORD_HASH: await hashPassword(password),
};
const server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-p', String(PORT)], { env, stdio: ['ignore', 'pipe', 'pipe'] });
let log = '';
server.stdout.on('data', (d) => (log += d));
server.stderr.on('data', (d) => (log += d));

let cookie = '',
  failed = 0;
const call = (path, { method = 'GET', body, origin = HOME, ip = '10.0.0.1', auth = true } = {}) =>
  fetch(HOME + path, {
    method,
    redirect: 'manual',
    headers: {
      ...(origin && { origin }),
      'x-forwarded-for': ip,
      ...(auth && cookie && { cookie }),
      ...(body && !(body instanceof FormData) && { 'content-type': 'application/json' }),
    },
    body: body instanceof FormData ? body : body && JSON.stringify(body),
  });
const file = (data, name) => {
  const f = new FormData();
  f.set('file', new Blob([data]), name);
  return f;
};
async function check(name, fn) {
  try {
    await fn();
    console.log('ok  ', name);
  } catch (e) {
    failed++;
    console.log('FAIL', name, '\n    ', e.message.split('\n').slice(0, 6).join('\n     '));
  }
}

try {
  for (let i = 0; i < 80 && !log.includes('Ready'); i++) await new Promise((r) => setTimeout(r, 250));

  await check('public page has the content and safety headers', async () => {
    const r = await call('/'),
      html = await r.text();
    assert.equal(r.status, 200);
    for (const t of ['Rownak', 'Full-stack developer intern', 'Kromo']) assert.ok(html.includes(t), t);
    assert.match(r.headers.get('content-security-policy'), /frame-ancestors 'none'/);
    assert.equal(r.headers.get('x-powered-by'), null);
  });
  await check('every admin route refuses visitors', async () => {
    for (const [p, method] of [
      ['content', 'GET'],
      ['items', 'POST'],
      ['items/x', 'DELETE'],
      ['order', 'PUT'],
      ['site', 'PUT'],
      ['upload', 'POST'],
      ['logout', 'POST'],
      ['messages/x', 'PATCH'],
      ['messages/x', 'DELETE'],
    ])
      assert.equal((await call(`/api/admin/${p}`, { method, body: method === 'GET' ? undefined : {} })).status, 401, p);
    const page = await (await call('/admin')).text();
    assert.ok(page.includes('Unlock the cabinet') && !page.includes('Cabinet admin</b>'));
  });
  await check('login needs the right password and the right site', async () => {
    const login = (body, o) => call('/api/admin/login', { method: 'POST', body, ...o });
    assert.equal((await login({ password: 'wrong' })).status, 401);
    assert.equal((await login({})).status, 401);
    assert.equal((await login({ password: { $ne: 1 } })).status, 401);
    assert.equal((await login({ password }, { origin: 'https://evil.example' })).status, 403);
    assert.equal((await login({ password }, { origin: '' })).status, 403);
    const r = await login({ password });
    assert.equal(r.status, 200);
    const set = r.headers.get('set-cookie');
    for (const flag of [/HttpOnly/i, /Secure/i, /SameSite=strict/i]) assert.match(set, flag);
    cookie = set.split(';')[0];
    assert.match(set, /Max-Age=43200;/i);
  });
  await check('a trusted device stays signed in for 30 days, still needs the password, and can be signed out', async () => {
    const login = (body) => call('/api/admin/login', { method: 'POST', body, ip: '10.0.0.3', auth: false });
    assert.equal((await login({ password: 'wrong', trust: true })).status, 401);
    const r = await login({ password, trust: true });
    assert.equal(r.status, 200);
    const set = r.headers.get('set-cookie');
    assert.match(set, /Max-Age=2592000;/i);
    const open = (method, path) => fetch(`${HOME}/api/admin/${path}`, { method, headers: { origin: HOME, cookie: set.split(';')[0] } });
    assert.equal((await open('GET', 'content')).status, 200);
    assert.equal((await open('POST', 'logout')).status, 200);
    assert.equal((await open('GET', 'content')).status, 401);
  });
  await check('repeated guesses are locked out', async () => {
    let status;
    for (let i = 0; i < 7; i++) status = (await call('/api/admin/login', { method: 'POST', body: { password: 'x' }, ip: '10.0.0.9' })).status;
    assert.equal(status, 429);
  });

  let id, img;
  const post = (body, o) => call('/api/admin/items', { method: 'POST', body, ...o });
  await check('pictures are converted and location data is removed', async () => {
    const jpg = await sharp({ create: { width: 2400, height: 1200, channels: 3, background: '#a33' } })
      .withExif({ IFD0: { Copyright: 'SECRETPLACE' } })
      .jpeg()
      .toBuffer();
    assert.ok(jpg.includes('SECRETPLACE'));
    const r = await call('/api/admin/upload', { method: 'POST', body: file(jpg, 'a.jpg') });
    img = (await r.json()).url;
    const got = await call(img, { auth: false }),
      out = Buffer.from(await got.arrayBuffer());
    assert.equal(got.headers.get('content-type'), 'image/webp');
    assert.equal((await sharp(out).metadata()).width, 1800);
    assert.ok(!out.includes('SECRETPLACE'));
  });
  await check('PDFs work, disguised and oversized files do not', async () => {
    const up = async (d, n) => (await call('/api/admin/upload', { method: 'POST', body: file(d, n) })).status;
    assert.equal(await up(Buffer.from('%PDF-1.4 test'), 'p.pdf'), 200);
    assert.equal(await up(Buffer.from('<script>alert(1)</script>'), 'x.png'), 415);
    assert.equal(await up(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9"/>'), 'x.svg'), 415);
    assert.equal(await up(Buffer.alloc(4.2 * 1024 * 1024), 'big.pdf'), 413);
    for (const p of ['..%2Fdb.json', 'db.json', '%2e%2e%2fdb.json']) assert.equal((await call(`/files/${p}`)).status, 404, p);
  });
  await check('a new project appears on the site at once', async () => {
    const r = await post({ kind: 'Project', title: 'Zebra Tracker', text: '<img src=x onerror=alert(1)>', stack: ['react'], img, live: true });
    assert.equal(r.status, 200);
    id = (await r.json()).id;
    const html = await (await call('/', { auth: false })).text();
    assert.ok(html.includes('Zebra Tracker') && !html.includes('<img src=x'));
  });
  await check('bad entries are refused with a reason', async () => {
    assert.equal((await post({ kind: 'Project', title: 'Zebra Tracker' })).status, 409);
    assert.equal((await post({ kind: 'Project', title: 'Bad', link: 'javascript:alert(1)' })).status, 400);
    assert.equal((await post({ kind: '__proto__', title: 'Bad' })).status, 400);
    assert.equal((await post({ kind: 'Project', title: 'Bad' }, { origin: 'https://evil.example' })).status, 403);
  });
  await check('drafts are hidden from visitors', async () => {
    await post({ id, kind: 'Project', title: 'Zebra Tracker', stack: ['react'], img, live: false });
    assert.ok(!(await (await call('/', { auth: false })).text()).includes('Zebra Tracker'));
  });
  await check('reordering and renaming a skill keep everything linked', async () => {
    const get = async () => (await call('/api/admin/content')).json();
    const ids = (await get()).items.filter((e) => e.kind === 'Project').map((e) => e.id);
    await call('/api/admin/order', { method: 'PUT', body: { ids: [ids.at(-1), ...ids.slice(0, -1)] } });
    let { items } = await get();
    assert.equal(items.find((e) => e.kind === 'Project').id, id);
    const skill = items.find((e) => e.key === 'react');
    await post({ ...skill, key: 'reactjs' });
    ({ items } = await get());
    assert.deepEqual(items.find((e) => e.id === id).stack, ['reactjs']);
    await post({ ...skill, key: 'react' });
  });
  await check('deleting an entry deletes its picture', async () => {
    assert.equal((await call(`/api/admin/items/${id}`, { method: 'DELETE' })).status, 200);
    assert.equal((await call(img)).status, 404);
  });
  await check('site text saves and shows', async () => {
    const { site } = await (await call('/api/admin/content')).json();
    assert.equal((await call('/api/admin/site', { method: 'PUT', body: { ...site, about: 'A brand new about line.' } })).status, 200);
    assert.ok((await (await call('/', { auth: false })).text()).includes('A brand new about line.'));
    await call('/api/admin/site', { method: 'PUT', body: site });
  });
  await check('contact form: saves, validates, ignores bots, limits floods', async () => {
    const send = (body, ip = '10.1.1.1') => call('/api/messages', { method: 'POST', body, ip, auth: false });
    const good = { name: 'Test Visitor', email: 'visitor@example.com', text: 'Hello <b>there</b>' };
    assert.equal((await send(good)).status, 200);
    assert.equal((await send({ ...good, email: 'nope' })).status, 400);
    assert.equal((await send({ ...good, name: 'Robot', website: 'x' })).status, 200);
    const { messages } = await (await call('/api/admin/content')).json();
    assert.deepEqual(
      messages.map((m) => m.name),
      ['Test Visitor'],
    );
    let last;
    for (let i = 0; i < 7; i++) last = (await send(good, '10.1.1.2')).status;
    assert.equal(last, 429);
  });
  await check('signing out everywhere ends the session', async () => {
    assert.equal((await call('/api/admin/logout', { method: 'POST', body: { everywhere: true } })).status, 200);
    assert.equal((await call('/api/admin/content')).status, 401);
  });
  await check('link preview, sitemap and robots', async () => {
    assert.equal((await call('/opengraph-image')).headers.get('content-type'), 'image/png');
    assert.equal((await call('/sitemap.xml')).status, 200);
    assert.ok(!(await (await call('/robots.txt')).text()).includes('admin'));
  });
  // Next keeps rebuilt pages on disk, so leave it holding the real starting content rather than the test text.
  await check('the test leaves the build as it found it', async () => {
    assert.ok(!(await (await call('/', { auth: false })).text()).includes('A brand new about line.'));
  });
  assert.ok(!log.includes(password));
} finally {
  server.kill();
  await new Promise((r) => server.once('exit', r));
  await rm(DATA, { recursive: true, force: true });
}
const errors = log.split('\n').filter((l) => /error|warn/i.test(l));
if (errors.length) console.log('Server log:\n' + errors.slice(0, 12).join('\n'));
console.log(failed ? `${failed} failed` : 'All passed');
process.exit(failed ? 1 : 0);
