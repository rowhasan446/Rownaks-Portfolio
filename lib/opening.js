// The opening screen. A line of light draws in the dark, the name rises out of it, then the words part and grow
// into their real places while the portrait assembles between them. It plays once per visit and any input skips it.
// Every other page load gets the short #loader animation instead, which is only CSS (app/layout.jsx, app/site.css).
import { clamp } from './motion.js';

const root = () => document.documentElement;
const soft = (t) => t * t * t * (t * (6 * t - 15) + 10);

// Runs before the page is painted, so nothing flashes. The timeout is a safety net in case the rest never loads.
export const OPENING_SCRIPT = `try{var q=/[?&]intro\\b/.test(location.search);if(q||(!location.hash&&!sessionStorage.opened&&!matchMedia('(prefers-reduced-motion: reduce)').matches)){document.documentElement.dataset.opening='wait';document.documentElement.dataset.intro='';setTimeout(function(){delete document.documentElement.dataset.opening},9000)}}catch(e){}`;

export const isOpening = () => !!root().dataset.opening;

// `ready` settles when the portrait can be drawn. `reveal` is called when it should start to appear.
export function playOpening(section, ready, reveal) {
  const running = [],
    timers = [],
    ac = new AbortController();
  let over = false;
  const line = section.querySelector('#light');

  const finish = () => {
    if (over) return;
    over = true;
    stop();
    try {
      sessionStorage.opened = 1;
    } catch {}
    delete root().dataset.opening;
    reveal();
  };
  const stop = () => {
    ac.abort();
    timers.forEach(clearTimeout);
    running.forEach((a) => a.cancel());
  };
  const move = (el, frames, options) => {
    const a = el.animate(frames, { fill: 'both', ...options });
    running.push(a);
    return a;
  };
  const later = (fn, ms) => timers.push(setTimeout(fn, ms));

  const play = () => {
    if (over || ac.signal.aborted) return;
    const words = [...section.querySelectorAll('#name b')],
      boxes = words.map((w) => w.getBoundingClientRect()),
      wide = innerWidth > 860,
      room = section.clientWidth; // without the scrollbar
    // all the words side by side on one line, in the middle of the screen
    const gap = boxes[0].height * 0.27,
      full = boxes.reduce((n, b) => n + b.width, gap * (boxes.length - 1)),
      scale = Math.min((room * (wide ? 0.42 : 0.8)) / full, 0.9),
      high = boxes[0].height * scale,
      floor = innerHeight / 2 + high * 0.75; // where the line lies
    let x = (room - full * scale) / 2;
    line.style.left = `${x}px`;
    line.style.top = `${floor}px`;
    line.style.width = `${full * scale}px`;
    move(line, [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 900, easing: 'cubic-bezier(.7,0,.2,1)' });

    const seats = boxes.map((b) => {
      const at = [x - b.left, floor - high * 1.25 - b.top];
      x += (b.width + gap) * scale;
      return at;
    });
    const put = ([dx, dy], down) => `translate(${dx}px,${dy + down * high}px) scale(${scale})`;
    words.forEach((w, i) => {
      // the clip follows the word down, so it is only ever visible above the line
      move(
        w,
        [
          { transform: put(seats[i], 1.5), clipPath: 'inset(-20% -10% 125% -10%)' },
          { transform: put(seats[i], 0), clipPath: 'inset(-20% -10% -25% -10%)' },
        ],
        { duration: 1000, delay: 520 + i * 110, easing: 'cubic-bezier(.16,1,.3,1)' },
      );
    });

    // up or down to its row first, then outwards and larger, so the words never cross
    const flight = ([dx, dy]) =>
      Array.from({ length: 41 }, (_, n) => {
        const t = n / 40,
          out = 1 - soft(clamp((t - 0.12) / 0.88)),
          rise = 1 - soft(clamp(t / 0.72));
        return { transform: `translate(${dx * out}px,${dy * rise}px) scale(${1 + (scale - 1) * out})`, clipPath: 'inset(-40%)' };
      });

    const part = 1850 + words.length * 60;
    later(() => {
      root().dataset.opening = 'part';
      reveal();
      move(
        line,
        [
          { transform: 'scaleX(1)', opacity: 1 },
          { transform: `scaleX(${(room / (full * scale)) * 1.02})`, opacity: 0 },
        ],
        { duration: 900, easing: 'cubic-bezier(.7,0,.2,1)' },
      );
      words.forEach((w, i) => move(w, flight(seats[i]), { duration: 1400, delay: i * 40 }));
    }, part);
    later(() => (root().dataset.opening = 'rest'), part + 950);
    later(finish, part + 1950);
  };

  for (const type of ['pointerdown', 'keydown', 'wheel', 'touchmove', 'hashchange', 'resize'])
    addEventListener(type, finish, { signal: ac.signal, passive: true });
  const limit = new Promise((r) => timers.push(setTimeout(r, 2500)));
  Promise.race([Promise.all([ready, document.fonts.ready]), limit]).then(play);
  return stop;
}
