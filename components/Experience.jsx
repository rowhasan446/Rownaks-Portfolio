import { useEffect, useRef } from 'react';
import { arts } from '@/lib/arts';
import { calm, clamp, damp } from '@/lib/motion';
import { ofKind, period } from '@/lib/text';

const KINDS = Object.keys(arts);

export default function Experience({ items }) {
  const root = useRef(null);
  const roles = ofKind(items, 'Experience'),
    school = [...ofKind(items, 'Education'), ...ofKind(items, 'Certificate')];

  // Every card has a live drawing. One loop draws whichever cards are on screen and dims the ones being covered.
  useEffect(() => {
    const ac = new AbortController(),
      { signal } = ac;
    const fit = new ResizeObserver((list) =>
      list.forEach(({ target: c }) => {
        const d = Math.min(devicePixelRatio, 2);
        c.width = c.clientWidth * d;
        c.height = c.clientHeight * d;
      }),
    );
    const cards = [...root.current.querySelectorAll('.x')].map((el) => {
      const canvas = el.querySelector('canvas'),
        art = arts[canvas.dataset.art](),
        p = { x: 0, y: 0, tx: 0, ty: 0, on: false };
      fit.observe(canvas);
      el.addEventListener(
        'pointermove',
        (e) => {
          const r = canvas.getBoundingClientRect();
          p.on = true;
          p.tx = clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1);
          p.ty = clamp(((e.clientY - r.top) / r.height) * 2 - 1, -1, 1);
        },
        { signal },
      );
      el.addEventListener(
        'pointerleave',
        () => {
          p.on = false;
          p.tx = p.ty = 0;
        },
        { signal },
      );
      canvas.addEventListener(
        'click',
        (e) => {
          const r = canvas.getBoundingClientRect();
          art.tap(e.clientX - r.left, e.clientY - r.top);
        },
        { signal },
      );
      return { el, canvas, g: canvas.getContext('2d'), art, p, drawn: 0 };
    });
    let frame,
      last = 0;
    const tick = (now) => {
      frame = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - last) / 1000),
        area = root.current.getBoundingClientRect();
      last = now;
      if (!area.height || area.bottom < 0 || area.top > innerHeight) return;
      cards.forEach(({ el, canvas, g, art, p, drawn }, i) => {
        const me = el.getBoundingClientRect(),
          next = cards[i + 1]?.el.getBoundingClientRect(),
          h = el.offsetHeight;
        const covered = next ? clamp((me.top + h - next.top) / h) : 0;
        el.style.setProperty('--c', covered.toFixed(3));
        if (me.top > innerHeight || me.bottom < 0 || covered > 0.97 || !canvas.width || (calm && drawn === canvas.width)) return;
        cards[i].drawn = canvas.width;
        p.x = damp(p.x, p.tx, 6, dt);
        p.y = damp(p.y, p.ty, 6, dt);
        const w = canvas.clientWidth,
          k = canvas.width / w;
        g.setTransform(k, 0, 0, k, 0, 0);
        g.clearRect(0, 0, w, canvas.clientHeight);
        art.draw(g, w, canvas.clientHeight, calm ? 5 : now / 1000, dt, p);
      });
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      fit.disconnect();
      ac.abort();
    };
  }, [items]);

  return (
    <section id="experience" className="deep" ref={root}>
      <h2>Experience</h2>
      <div id="xp">
        {roles.map((e, i) => {
          const art = arts[e.art] ? e.art : KINDS[i % KINDS.length];
          return (
            <article key={e.id} className={`x ${art}`} style={{ '--i': Math.min(i, 5) }}>
              <div className="xt">
                <p className="when">{period(e)}</p>
                <h3>{e.title}</h3>
                <p className="org">{e.org}</p>
                <p className="what">{e.text}</p>
              </div>
              <canvas data-art={art} aria-hidden="true" />
            </article>
          );
        })}
      </div>
      {school.length > 0 && (
        <div id="school">
          <h3>Education and certificates</h3>
          <div id="edu">
            {school.map((e) => (
              <div key={e.id}>
                <span>
                  <b>
                    {e.pdf || e.link ? (
                      <a href={e.pdf || e.link} target="_blank" rel="noopener">
                        {e.title}
                      </a>
                    ) : (
                      e.title
                    )}
                  </b>
                  <small>{e.org}</small>
                </span>
                <span>{period(e)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
