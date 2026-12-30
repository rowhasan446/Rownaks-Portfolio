import { slug } from './hash.js';

const FILE = /^\/(files\/[a-f0-9]{24}\.(webp|pdf)|img\/[a-z0-9-]+\.(webp|jpg|png))$/;

export function httpUrl(value) {
  try {
    const u = new URL(value);
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : null;
  } catch {
    return null;
  }
}

// Returns only known fields, in the right shape, or a message for the first problem.
export function validate(fields, input) {
  const out = {};
  const fail = (f, why) => ({ field: f.id, error: `${f.label}: ${why}` });
  for (const f of fields) {
    const raw = input?.[f.id];
    if (f.type === 'lines' || f.type === 'skills') {
      if (raw != null && !Array.isArray(raw)) return fail(f, 'should be a list');
      const list = (raw ?? []).map((s) => String(s).trim().slice(0, 200)).filter(Boolean);
      if (f.max && list.length > f.max) return fail(f, `${f.max} at most`);
      out[f.id] = f.type === 'skills' ? [...new Set(list.map(slug).filter(Boolean))].slice(0, 40) : list;
      continue;
    }
    if (raw != null && typeof raw !== 'string' && typeof raw !== 'number') return fail(f, 'is not valid');
    const v = String(raw ?? '').trim();
    if (!v) {
      if (f.required) return fail(f, 'is needed');
      out[f.id] = f.type === 'number' ? null : '';
      continue;
    }
    if (f.max && f.type !== 'number' && v.length > f.max) return fail(f, `keep it under ${f.max} characters`);
    if (f.type === 'number') {
      const n = Number(v);
      if (!Number.isFinite(n) || n < f.min || n > f.max) return fail(f, `use a number from ${f.min} to ${f.max}`);
      out[f.id] = n;
    } else if (f.type === 'url') {
      const u = httpUrl(v);
      if (!u || v.length > 500) return fail(f, 'needs a full address starting with https://');
      out[f.id] = u;
    } else if (f.type === 'month') {
      if (!/^(19|20)\d{2}(-(0[1-9]|1[0-2]))?$/.test(v)) return fail(f, 'write it as 2025 or 2025-02');
      out[f.id] = v;
    } else if (f.type === 'color') {
      if (!/^#[0-9a-f]{6}$/i.test(v)) return fail(f, 'is not a colour');
      out[f.id] = v.toLowerCase();
    } else if (f.type === 'image' || f.type === 'pdf') {
      if (!FILE.test(v)) return fail(f, 'upload the file here first');
      out[f.id] = v;
    } else if (f.type === 'select') {
      if (!f.options.some(([o]) => o === v)) return fail(f, 'pick one from the list');
      out[f.id] = v;
    } else out[f.id] = f.type === 'key' ? slug(v) : v;
  }
  if (out.from && out.to && out.to < out.from.slice(0, out.to.length)) return { field: 'to', error: 'To: is earlier than the start' };
  if (out.exhibit) {
    for (const id of ['rows', 'copies', 'before', 'after']) if (out[id] == null) return { field: id, error: 'The exhibit needs all four numbers' };
    if (out.copies >= out.rows) return { field: 'copies', error: 'Duplicate rows: must be fewer than all the rows' };
  }
  return { value: out };
}
