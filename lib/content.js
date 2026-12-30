import db, { storage } from './db.js';
import { ITEMS, SITE } from './seed.js';

const seedItems = ITEMS.map((e, pos) => ({ ...e, _id: e.key, pos }));

// The first visit fills an empty database with the starting content. The site document marks that it is done.
async function ready() {
  const site = await db.get('site', 'site');
  if (site) return site;
  for (const e of seedItems) await db.insert('items', e);
  await db.insert('site', { _id: 'site', ...SITE });
  return db.get('site', 'site');
}

const out = ({ _id, ...e }) => ({ ...e, id: _id });

export async function getAll() {
  if (storage === 'none') return { items: seedItems.map(out), site: SITE };
  const { _id, ...site } = await ready();
  const items = (await db.all('items')).sort((a, b) => a.pos - b.pos).map(out);
  return { items, site };
}

export async function getPublic() {
  const { items, site } = await getAll();
  return { site, items: items.filter((e) => e.live) };
}

// Delete uploads that nothing points to any more.
export async function dropUnused(urls) {
  const gone = urls.filter((u) => u?.startsWith('/files/'));
  if (!gone.length) return;
  const used = JSON.stringify(await getAll());
  for (const u of gone) if (!used.includes(u)) await db.delFile(u.slice(7));
}
