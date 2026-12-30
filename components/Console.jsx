import { DEMO_BUTTONS, ofKind, skillNames } from '@/lib/text';

export default function Console({ items, project, play, press, live }) {
  const projects = ofKind(items, 'Project'),
    at = projects.findIndex((p) => p.key === project),
    e = projects[at];
  const step = (n) => play(projects[(Math.max(at, 0) + n + projects.length) % projects.length]?.key);
  const verbs = e && live ? (DEMO_BUTTONS[e.demo] ?? (e.img ? ['Look closer', 'Show the spec'] : null)) : null;
  return (
    <section id="console" aria-label="Project console" className="room">
      <a className="back" href="#projects">
        Back to the cabinet
      </a>
      <div id="now" aria-live="polite">
        {!e && (
          <>
            <h2>On the console</h2>
            <p>Pick a project to see it here.</p>
          </>
        )}
        {e && (
          <>
            <h2>{e.title}</h2>
            <p>{e.text}</p>
            {e.facts?.length > 0 && (
              <ul>
                {e.facts.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
            )}
            <p className="ab">{skillNames(items, e.stack).join(', ')}</p>
            {verbs && (
              <p>
                <button className="k" onClick={() => press('a')}>
                  A: {verbs[0]}
                </button>
                <button className="k" onClick={() => press('b')}>
                  B: {verbs[1]}
                </button>
              </p>
            )}
            <div>
              {e.link && (
                <a className="go" href={e.link} target="_blank" rel="noopener">
                  Open live site
                </a>
              )}
              {e.code && (
                <a className={e.link ? 'txt' : 'go'} href={e.code} target="_blank" rel="noopener">
                  View the code
                </a>
              )}
            </div>
          </>
        )}
      </div>
      {projects.length > 1 && (
        <div id="step">
          <button className="txt" onClick={() => step(-1)}>
            Previous
          </button>
          <button className="txt" onClick={() => step(1)}>
            Next project
          </button>
        </div>
      )}
    </section>
  );
}
