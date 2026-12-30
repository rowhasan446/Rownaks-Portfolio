// Creates the admin login: you choose a password here, and only a scrambled form of it is saved.
import { readFile, writeFile } from 'node:fs/promises';
import { hashPassword } from '../lib/crypto.js';

const input = process.stdin;
if (!input.isTTY) {
  console.error('Run this in a terminal window, because it asks you for a password.');
  process.exit(1);
}
function ask(label, hidden) {
  return new Promise((done) => {
    process.stdout.write(label);
    let s = '';
    input.setRawMode(true).resume().setEncoding('utf8');
    const on = (chunk) => {
      for (const c of chunk) {
        if (c === '\u0003') process.exit(1);
        if (c === '\r' || c === '\n') {
          input.off('data', on).setRawMode(false).pause();
          process.stdout.write('\n');
          return done(s);
        }
        if (c === '\u007f' || c === '\b') {
          if (s) process.stdout.write('\b \b');
          s = s.slice(0, -1);
        } else if (c >= ' ') {
          s += c;
          process.stdout.write(hidden ? '*' : c);
        }
      }
    };
    input.on('data', on);
  });
}

const FILE = '.env.local';
const env = await readFile(FILE, 'utf8').catch(() => '');
if (/^ADMIN_PASSWORD_HASH=./m.test(env) && (await ask('An admin login already exists. Replace it? (y/n) ')).toLowerCase() !== 'y') process.exit(0);

let password;
for (;;) {
  password = await ask('Choose a password, 12 characters or more: ', true);
  if (password.length < 12) console.log('Too short.');
  else if (password !== (await ask('Type it again: ', true))) console.log('Those did not match.');
  else break;
}

const values = { ADMIN_PASSWORD_HASH: await hashPassword(password) };
let next = env;
for (const [k, v] of Object.entries(values))
  next = new RegExp(`^${k}=.*$`, 'm').test(next)
    ? next.replace(new RegExp(`^${k}=.*$`, 'm'), `${k}=${v}`)
    : `${next}${next && !next.endsWith('\n') ? '\n' : ''}${k}=${v}\n`;
await writeFile(FILE, next);
console.log(`\nSaved to ${FILE}. Restart the site, then sign in at /admin.`);
console.log('When you deploy, copy ADMIN_PASSWORD_HASH from that file into your hosting settings.');
