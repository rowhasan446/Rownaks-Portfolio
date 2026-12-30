import { useEffect, useMemo, useRef, useState } from 'react';
import { slug } from '@/lib/hash';
import { isWide } from '@/lib/motion';
import { ofKind, skillNames } from '@/lib/text';
import Preview from './Preview';
import { useSheet } from './Sheet';

const FILTERS = [
  ['all', 'All', () => true],
  ['demo', 'Playable', (e) => e.demo],
  ['live', 'Live site', (e) => e.link],
  ['code', 'Source code', (e) => e.code],
];

// A skill's exact name lists the projects built with it. Anything else is looked for in the title, description and skills.
function search(projects, items, query) {
  const word = slug(query);
  if (!word) return projects;
  const skill = items.find((e) => e.kind === 'Skill' && (e.key === word || slug(e.title) === word));
  if (skill) return projects.filter((e) => e.stack?.includes(skill.key));
  const words = query.toLowerCase().trim().split(/\s+/);
  return projects.filter((e) => {
    const all = [e.title, e.key, e.text, ...skillNames(items, e.stack)].join(' ').toLowerCase();
    return words.every((w) => all.includes(w));
  });
}

function Picture({ e }) {
  return (
    <div className="pic" style={{ background: e.col || undefined }}>
      {e.demo ? (
        <Preview demo={e.demo} title={e.title} />
      ) : e.img ? (
        <img src={e.img} alt={`Screenshot of ${e.title}`} loading="lazy" />
      ) : (
        <b aria-hidden="true">{e.title}</b>
      )}
    </div>
  );
}

function Card({ e, items, step, close, play, handle }) {
  const title = useRef(null);
  useEffect(() => title.current.focus({ preventScroll: true }), [e.key]);
  const out = [e.link && ['Open live site', e.link], e.code && ['View the code', e.code]].filter(Boolean);
  return (
    <>
      <header {...handle}>
        <button className="txt" onClick={() => step(-1)}>
          Previous
        </button>
        <button className="txt" onClick={() => step(1)}>
          Next
        </button>
        <button className="txt" onClick={close}>
          Close
        </button>
      </header>
      <Picture key={e.key} e={e} />
      <h2 ref={title} tabIndex={-1}>
        {e.title}
      </h2>
      <p>{e.text}</p>
      {e.stack?.length > 0 && <p className="with">Built with {skillNames(items, e.stack).join(', ')}</p>}
      <div className="to">
        {e.demo && (
          <button className="go" onClick={() => play(e.key)}>
            Play the demo
          </button>
        )}
        {out.map(([label, href], i) => (
          <a key={href} className={i || e.demo ? 'txt' : 'go'} href={href} target="_blank" rel="noopener">
            {label}
          </a>
        ))}
        {!e.demo && (
          <button className="txt" onClick={() => play(e.key)}>
            See it on the console
          </button>
        )}
      </div>
    </>
  );
}

// The cabinet: one drawer for each project. The list opens the same drawers, and the filters push the matching ones forward.
export default function Projects({ intro, items, card, setCard, hover, hint, setShown, play }) {
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const projects = useMemo(() => ofKind(items, 'Project'), [items]);
  const locked = ['sudo', 'admin'].includes(slug(query));
  const narrowed = filter !== 'all' || slug(query) !== '';
  const list = useMemo(() => search(projects, items, query).filter(FILTERS.find(([id]) => id === filter)[2]), [projects, items, query, filter]);
  useEffect(() => setShown(narrowed ? list.map((e) => e.key) : null), [narrowed, list, setShown]);

  const e = projects.find((p) => p.key === card);
  const close = () => {
    setCard(null);
    setTimeout(() => document.activeElement === document.body && document.querySelector(`#names [data-key="${card}"]`)?.focus({ preventScroll: true }));
  };
  const { panel, handle } = useSheet(close);
  const step = (n) => {
    const row = list.some((p) => p.key === card) ? list : projects;
    setCard(row[(row.findIndex((p) => p.key === card) + n + row.length) % row.length].key);
  };
  const open = (key) => {
    setCard(key);
    if (!isWide()) scrollTo({ top: 0, behavior: 'smooth' }); // back up to the cabinet, to see the drawer open
  };
  return (
    <section id="projects" className={e ? 'room open' : 'room'}>
      <div id="finder">
        <div id="top">
          <h2>Projects</h2>
          <p className="sub">{intro}</p>
          <div id="sift">
            <input
              type="search"
              value={query}
              onChange={(ev) => setQuery(ev.target.value)}
              maxLength={60}
              autoComplete="off"
              spellCheck="false"
              aria-label="Search projects by name or skill"
              placeholder="Search a name or skill"
            />
            <div role="group" aria-label="Show">
              {FILTERS.map(([id, label, test]) => {
                const n = projects.filter(test).length;
                return (
                  n > 0 && (
                    <button key={id} aria-pressed={filter === id} onClick={() => setFilter(id)}>
                      {label} <span>{n}</span>
                    </button>
                  )
                );
              })}
            </div>
          </div>
        </div>
        {locked && (
          <div className="none">
            <h3>This one is locked</h3>
            <p>Permission denied. Only the owner has the key.</p>
            <a className="go" href="/admin" rel="nofollow">
              Unlock
            </a>
          </div>
        )}
        {!locked && list.length === 0 && (
          <div className="none" role="status">
            <h3>No project matches that</h3>
            <button
              className="go"
              onClick={() => {
                setFilter('all');
                setQuery('');
              }}
            >
              Show all projects
            </button>
          </div>
        )}
        {!locked && list.length > 0 && (
          <ul id="names">
            {list.map((p) => (
              <li key={p.id}>
                <button
                  data-key={p.key}
                  className={hover === p.key ? 'on' : undefined}
                  onClick={() => open(p.key)}
                  onPointerEnter={(ev) => ev.pointerType !== 'touch' && hint(p.key)}
                  onPointerLeave={() => hint(null)}
                  onFocus={(ev) => ev.target.matches(':focus-visible') && hint(p.key)}
                  onBlur={() => hint(null)}
                >
                  <Picture e={p} />
                  <span>
                    <b>{p.title}</b>
                    <small>{p.text}</small>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <article id="card" ref={panel} aria-label="Project details">
        {e && <Card {...{ e, items, step, close, play, handle }} />}
      </article>
    </section>
  );
}
