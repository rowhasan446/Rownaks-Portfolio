const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const date = (s) => (s.length > 4 ? `${MONTHS[s.slice(5, 7) - 1]} ${s.slice(0, 4)}` : s);
export const period = (e) => (e.from ? `${date(e.from)} to ${e.to ? date(e.to) : 'now'}` : '');
export const ofKind = (items, kind) => items.filter((e) => e.kind === kind);
export const skillNames = (items, keys = []) => keys.map((k) => items.find((e) => e.kind === 'Skill' && e.key === k)?.title ?? k);
export const DEMO_BUTTONS = {
  kromo: ['Call the next patient', 'Doctor leaves early'],
  dialedger: ['Change an answer', 'New stored record'],
  interlock: ['Send a forklift', 'Send an ambulance'],
  moonstruck: ['Pluck a string', 'Strum them all'],
};
