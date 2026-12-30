// People who ask their system for less motion get instant changes instead.
export const calm = typeof window !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const damp = (a, b, k, dt) => (calm ? b : a + (b - a) * (1 - Math.exp(-k * dt)));
export const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
export const wait = (ms) => new Promise((r) => setTimeout(r, calm ? 0 : ms));
export const isWide = () => innerWidth > 860;
