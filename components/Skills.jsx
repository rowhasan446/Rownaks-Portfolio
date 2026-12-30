import { useEffect, useRef, useState } from 'react';
import { isWide } from '@/lib/motion';
import { ofKind } from '@/lib/text';

export default function Skills({ items }) {
  const root = useRef(null),
    left = useRef(null);
  const [wires, setWires] = useState([]);
  const [pinned, setPinned] = useState(null);
  const [hover, setHover] = useState(null);
  const skills = ofKind(items, 'Skill'),
    projects = ofKind(items, 'Project');
  const groups = [...new Set(skills.map((s) => s.group))];

  // Measure where each skill and project sits, then run a line between the ones that belong together.
  useEffect(() => {
    const measure = () => {
      if (!isWide()) return setWires([]);
      const o = root.current.getBoundingClientRect(),
        x = left.current.getBoundingClientRect().right - o.left;
      const at = (key) => root.current.querySelector(`[data-key="${key}"]`)?.getBoundingClientRect();
      setWires(
        ofKind(items, 'Project').flatMap((p) =>
          (p.stack ?? []).flatMap((k) => {
            const a = at(k),
              b = at(p.key);
            if (!a || !b) return [];
            const y = a.bottom - o.top - 1,
              X = b.left - o.left - 10,
              Y = b.top + b.height / 2 - o.top;
            return [{ skill: k, project: p.key, d: `M${a.left - o.left} ${y}H${x}C${x + (X - x) * 0.5} ${y} ${X - (X - x) * 0.4} ${Y} ${X} ${Y}` }];
          }),
        ),
      );
    };
    const ro = new ResizeObserver(measure);
    ro.observe(root.current);
    document.fonts.ready.then(() => root.current && measure());
    return () => ro.disconnect();
  }, [items]);

  const pick = hover ?? pinned;
  const lit = new Set(pick ? [pick] : []);
  for (const p of projects) {
    if (p.key === pick) p.stack?.forEach((k) => lit.add(k));
    else if (p.stack?.includes(pick)) lit.add(p.key);
  }
  const button = (e) => (
    <button
      key={e.id}
      data-key={e.key}
      className={lit.has(e.key) ? 'on' : undefined}
      aria-pressed={pinned === e.key}
      onPointerEnter={(ev) => ev.pointerType !== 'touch' && setHover(e.key)}
      onPointerLeave={() => setHover(null)}
      onFocus={(ev) => ev.target.matches(':focus-visible') && setHover(e.key)}
      onBlur={() => setHover(null)}
      onClick={() => setPinned(pinned === e.key ? null : e.key)}
    >
      {e.title}
    </button>
  );

  return (
    <section id="skills" className="band">
      <h2>Skills</h2>
      <p className="sub">Pick a skill to see where it was used.</p>
      <div id="graph" ref={root} className={pick ? 'pick' : undefined}>
        <svg aria-hidden="true">
          {wires.map((w) => (
            <path key={`${w.skill} ${w.project}`} d={w.d} className={pick && (w.skill === pick || w.project === pick) ? 'on' : undefined} />
          ))}
        </svg>
        <div id="sk" ref={left}>
          {groups.map((g) => (
            <div key={g}>
              <h3>{g}</h3>
              {skills.filter((s) => s.group === g).map(button)}
            </div>
          ))}
        </div>
        <div id="sp">{projects.map(button)}</div>
      </div>
    </section>
  );
}
