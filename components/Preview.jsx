import { useEffect, useRef } from 'react';
import { calm } from '@/lib/motion';
import { DEMO_COLORS, makeSims } from '@/lib/three/sims';

const W = 384,
  H = 256;

// A project's playable demo running by itself, as its picture in the gallery. It only runs while it is on screen.
export default function Preview({ demo, title }) {
  const canvas = useRef(null);
  useEffect(() => {
    const el = canvas.current,
      g = el.getContext('2d'),
      font = `${getComputedStyle(document.documentElement).getPropertyValue('--pixel') || 'monospace'},monospace`;
    let time = 0,
      last = 0,
      next = 1.6,
      frame = 0,
      gone = false;
    const sim = makeSims(g, W, H, () => time, font)[demo]();
    const draw = (dt) => {
      g.setTransform(2, 0, 0, 2, 0, 0);
      g.fillStyle = DEMO_COLORS[demo][0];
      g.fillRect(0, 0, W, H);
      g.fillStyle = DEMO_COLORS[demo][1];
      sim.draw(DEMO_COLORS[demo], dt);
    };
    const run = (now) => {
      frame = requestAnimationFrame(run);
      const dt = (now - last) / 1000;
      if (dt < 0.03) return;
      last = now;
      time += Math.min(dt, 0.05);
      if (time > next) {
        sim.a();
        next = time + 2.2;
      }
      draw(Math.min(dt, 0.05));
    };
    const seen = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(frame);
      if (e.isIntersecting && !calm) frame = requestAnimationFrame(run);
    });
    document.fonts
      .load(`16px ${font}`)
      .catch(() => {})
      .then(() => {
        if (gone) return;
        draw(0.02);
        seen.observe(el);
      });
    return () => {
      gone = true;
      cancelAnimationFrame(frame);
      seen.disconnect();
    };
  }, [demo]);
  return <canvas ref={canvas} width={W * 2} height={H * 2} role="img" aria-label={`The ${title} demo running`} />;
}
