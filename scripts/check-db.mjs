// Checks that the database in .env.local works, using test records that it removes again.
import assert from 'node:assert/strict';

try {
  process.loadEnvFile('.env.local');
} catch {
  // no file yet: checks the development storage instead
}
const { default: db, storage } = await import('../lib/db.js');
const id = `check-${Date.now()}`;
try {
  assert.equal(await db.insert('temp', { _id: id, n: 1 }), true);
  assert.equal(await db.insert('temp', { _id: id, n: 2 }), false, 'the same id must not be accepted twice');
  await db.put('temp', { _id: id, n: 3 });
  assert.equal((await db.get('temp', id)).n, 3);
  assert.ok((await db.all('temp')).some((d) => d._id === id));
  await db.put('temp', { _id: id, expiresAt: new Date(Date.now() - 1000) });
  assert.equal(await db.get('temp', id), null, 'expired records must not be returned');
  assert.equal(await db.bump(id, 60000), 1);
  assert.equal(await db.bump(id, 60000), 2);
  const name = `${'0'.repeat(24)}.pdf`,
    data = Buffer.from('%PDF-check');
  await db.delFile(name);
  await db.putFile(name, data, 'application/pdf');
  assert.deepEqual((await db.getFile(name)).data, data);
  await db.delFile(name);
  assert.equal(await db.getFile(name), null);
  await db.del('temp', id);
  console.log(storage === 'mongo' ? 'MongoDB works.' : 'No MONGODB_URI set. The development storage on this computer works.');
  process.exit(0);
} catch (e) {
  console.error('The check failed:', e.message);
  process.exit(1);
}
