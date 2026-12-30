import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkPassword, hashPassword } from '../lib/crypto.js';
import { KINDS, SITE_FIELDS } from '../lib/fields.js';
import { drawerOf, hashSteps, slug } from '../lib/hash.js';
import { ITEMS, SITE } from '../lib/seed.js';
import { httpUrl, validate } from '../lib/validate.js';

test('drawer hash matches Java String.hashCode', () => {
  assert.equal(hashSteps('hello').at(-1).after, 99162322);
  assert.equal(drawerOf(''), 0);
  assert.equal(slug('C++'), 'cpp');
  assert.notEqual(slug('C#'), slug('C'));
});

test('passwords', async () => {
  const stored = await hashPassword('correct horse battery');
  assert.equal(await checkPassword('correct horse battery', stored), true);
  assert.equal(await checkPassword('correct horse batterz', stored), false);
  assert.equal(await checkPassword('', ''), false);
  assert.notEqual(stored, await hashPassword('correct horse battery'));
});

test('the starting content passes its own rules', () => {
  for (const e of ITEMS) assert.equal(validate(KINDS[e.kind].fields, e).error, undefined, e.key);
  assert.equal(validate(SITE_FIELDS, SITE).error, undefined);
});

test('bad input is refused', () => {
  const project = (o) => validate(KINDS.Project.fields, { title: 'A', ...o });
  assert.match(project({ title: ' ' }).error, /needed/);
  assert.match(project({ link: 'javascript:alert(1)' }).error, /address/);
  assert.match(project({ img: '/img/../../secret.png' }).error, /upload/);
  assert.match(project({ img: 'https://evil.example/x.png' }).error, /upload/);
  assert.match(project({ text: { $gt: '' } }).error, /valid/);
  assert.match(project({ col: 'red' }).error, /colour/);
  assert.match(project({ demo: 'constructor' }).error, /list/);
  assert.equal(project({ role: 'owner' }).value.role, undefined);
  assert.equal(httpUrl('data:text/html,x'), null);
  const job = (o) => validate(KINDS.Experience.fields, { title: 'A', ...o });
  assert.match(job({ from: '2025-13' }).error, /2025/);
  assert.equal(job({ from: '2025', to: '2024-12' }).field, 'to');
  assert.equal(job({ from: '2024-06', to: '2024' }).error, undefined);
  assert.equal(validate(KINDS.Research.fields, { title: 'A', exhibit: 'duplicates', rows: 20, copies: 30, before: 1, after: 1 }).field, 'copies');
});

test('the site and the admin panel never share an id, because both load site.css', async () => {
  const { readdir, readFile } = await import('node:fs/promises');
  const ids = async (dir) => {
    const files = (await readdir(new URL(dir, import.meta.url))).filter((f) => f.endsWith('.jsx'));
    const text = await Promise.all(files.map((f) => readFile(new URL(dir + f, import.meta.url), 'utf8')));
    return new Set(text.join('\n').match(/(?<=\sid=")[\w-]+(?=")/g));
  };
  const site = await ids('../components/');
  const admin = await ids('../components/admin/');
  assert.ok(site.size && admin.size);
  assert.deepEqual(
    [...admin].filter((id) => site.has(id)),
    [],
  );
});
