// Picks the drawer a contact card is filed in, the way a hash table would: a rolling hash (the one Java uses for strings) modulo the number of drawers.
export const DRAWERS = 12;

// "C++" becomes "cpp" and "C#" becomes "csharp", so they do not collide with "C".
export const slug = (s) =>
  String(s ?? '')
    .toLowerCase()
    .replace(/\+/g, 'p')
    .replace(/#/g, 'sharp')
    .replace(/[^a-z0-9]/g, '');

export function hashSteps(word) {
  let h = 0;
  return [...slug(word)].map((char) => {
    const before = h;
    h = (Math.imul(h, 31) + char.charCodeAt(0)) >>> 0;
    return { char, before, after: h };
  });
}

export const drawerOf = (word) => (hashSteps(word).at(-1)?.after ?? 0) % DRAWERS;
