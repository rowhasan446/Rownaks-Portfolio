// Storage. MongoDB when MONGODB_URI is set, otherwise a JSON file on this computer for development.
import { mkdir, readFile, rename, writeFile, unlink } from 'node:fs/promises';
import path from 'node:path';
import { Binary, MongoClient } from 'mongodb';

const g = globalThis;
const DIR = path.resolve(/* turbopackIgnore: true */ process.env.DATA_DIR || '.data');

// 'none': a deployed site without a database still shows the starting content, but nothing can be saved.
export const storage = process.env.MONGODB_URI ? 'mongo' : process.env.NODE_ENV === 'production' && !process.env.DATA_DIR ? 'none' : 'file';

/* ---- MongoDB ---- */
async function mongo() {
  g.__db ??= (async () => {
    const client = await new MongoClient(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 8000 }).connect();
    const db = client.db(process.env.MONGODB_DB || 'portfolio');
    await db.collection('temp').createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
    return db;
  })().catch((e) => {
    g.__db = null; // try again on the next request
    throw e;
  });
  return g.__db;
}
const live = (d) => d && (!d.expiresAt || new Date(d.expiresAt) > new Date());

const mongoStore = {
  all: async (col) => (await mongo()).collection(col).find().toArray(),
  get: async (col, id) => {
    const d = await (await mongo()).collection(col).findOne({ _id: id });
    return live(d) ? d : null;
  },
  put: async (col, doc) => void (await (await mongo()).collection(col).replaceOne({ _id: doc._id }, doc, { upsert: true })),
  insert: async (col, doc) => {
    try {
      await (await mongo()).collection(col).insertOne(doc);
      return true;
    } catch (e) {
      if (e.code === 11000) return false;
      throw e;
    }
  },
  del: async (col, id) => void (await (await mongo()).collection(col).deleteOne({ _id: id })),
  bump: async (id, ms) => {
    const now = Date.now(),
      _id = `${id}:${Math.floor(now / ms)}`;
    const d = await (
      await mongo()
    )
      .collection('temp')
      .findOneAndUpdate({ _id }, { $inc: { n: 1 }, $setOnInsert: { expiresAt: new Date(now + ms) } }, { upsert: true, returnDocument: 'after' });
    return d.n;
  },
  putFile: async (name, data, type) => void (await (await mongo()).collection('files').insertOne({ _id: name, type, data: new Binary(data), at: new Date() })),
  getFile: async (name) => {
    const d = await (await mongo()).collection('files').findOne({ _id: name });
    return d && { type: d.type, data: Buffer.from(d.data.buffer) };
  },
  delFile: async (name) => void (await (await mongo()).collection('files').deleteOne({ _id: name })),
};

/* ---- one JSON file, for development ---- */
const FILE = path.join(DIR, 'db.json');
async function load() {
  try {
    return JSON.parse(await readFile(FILE, 'utf8'));
  } catch (e) {
    if (e.code === 'ENOENT') return {};
    throw e;
  }
}
function change(fn) {
  const run = async () => {
    const d = await load();
    const t = (d.temp ??= {});
    for (const k in t) if (!live(t[k])) delete t[k];
    const result = fn(d);
    await mkdir(DIR, { recursive: true });
    await writeFile(FILE + '.tmp', JSON.stringify(d, null, 1));
    for (let i = 0; ; i++) {
      try {
        await rename(FILE + '.tmp', FILE);
        break;
      } catch (e) {
        if (i > 8) throw e; // Windows briefly locks a file that is being read
        await new Promise((r) => setTimeout(r, 25));
      }
    }
    return result;
  };
  const next = (g.__fileQueue ?? Promise.resolve()).then(run, run);
  g.__fileQueue = next.catch(() => {});
  return next;
}
const upload = (name) => path.join(DIR, 'files', path.basename(name));

const fileStore = {
  all: async (col) => Object.values((await load())[col] ?? {}),
  get: async (col, id) => {
    const d = (await load())[col]?.[id];
    return live(d) ? d : null;
  },
  put: (col, doc) => change((d) => void ((d[col] ??= {})[doc._id] = doc)),
  insert: (col, doc) => change((d) => ((d[col] ??= {})[doc._id] ? false : ((d[col][doc._id] = doc), true))),
  del: (col, id) => change((d) => void delete d[col]?.[id]),
  bump: (id, ms) =>
    change((d) => {
      const now = Date.now(),
        _id = `${id}:${Math.floor(now / ms)}`;
      const e = (d.temp[_id] ??= { _id, n: 0, expiresAt: new Date(now + ms) });
      return ++e.n;
    }),
  putFile: async (name, data) => {
    await mkdir(path.join(DIR, 'files'), { recursive: true });
    await writeFile(upload(name), data);
  },
  getFile: async (name) => {
    try {
      return { type: name.endsWith('.pdf') ? 'application/pdf' : 'image/webp', data: await readFile(upload(name)) };
    } catch {
      return null;
    }
  },
  delFile: async (name) => void (await unlink(upload(name)).catch(() => {})),
};

const store = storage === 'mongo' ? mongoStore : fileStore;
export default store;
