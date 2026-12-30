import { useEffect, useMemo, useRef, useState } from 'react';
import { calm, clamp, ease } from '@/lib/motion';

const scatter = (i) => Math.abs(Math.sin(i * 127.1 + 3) * 43758.5453) % 1;

function Files({ paper }) {
  if (!paper.pdf && !paper.link) return null;
  return (
    <div className="files">
      {paper.pdf && (
        <a className="go" href={paper.pdf} target="_blank" rel="noopener">
          Read the paper
        </a>
      )}
      {paper.link && (
        <a className={paper.pdf ? 'txt' : 'go'} href={paper.link} target="_blank" rel="noopener">
          Open the source
        </a>
      )}
    </div>
  );
}

function Credit({ paper }) {
  const where = [paper.venue, paper.year?.slice(0, 4)].filter(Boolean).join(', ');
  return (
    <>
      {paper.authors && <p className="by">{paper.authors}</p>}
      {(where || paper.status) && <p className="status">{[where, paper.status].filter(Boolean).join('. ')}</p>}
    </>
  );
}

// Name, accuracy, spread. The name itself may contain commas.
function parseModel(line) {
  const parts = line.split(',').map((s) => s.trim());
  const spread = Number(parts.pop()),
    score = Number(parts.pop()),
    name = parts.join(', ');
  return name && Number.isFinite(score) && Number.isFinite(spread) ? { name: name.replaceAll('*', ''), mine: name.includes('*'), score, spread } : null;
}

// One dot per row of data. The button takes the duplicates away and the accuracy falls to its honest value.
function Duplicates({ paper }) {
  const { rows, copies, before, after, tested } = paper;
  const [clean, setClean] = useState(false);
  const [score, setScore] = useState(before);
  const shown = useRef(before);
  const dupes = useMemo(
    () =>
      new Set(
        Array.from({ length: rows }, (_, i) => i)
          .sort((a, b) => scatter(a) - scatter(b))
          .slice(0, copies),
      ),
    [rows, copies],
  );
  const models = (paper.models ?? []).map(parseModel).filter(Boolean);
  const low = Math.max(0, Math.floor(Math.min(...models.map((m) => m.score - m.spread)) - 2)),
    x = (v) => ((Math.min(100, v) - low) / (100 - low)) * 100;

  useEffect(() => {
    const from = shown.current,
      to = clean ? after : before,
      start = performance.now();
    if (from === to) return;
    let frame;
    const step = () => {
      const t = calm ? 1 : clamp((performance.now() - start) / 1100);
      shown.current = from + (to - from) * ease(t);
      setScore(shown.current);
      if (t < 1) frame = requestAnimationFrame(step);
    };
    step();
    return () => cancelAnimationFrame(frame);
  }, [clean, before, after]);

  return (
    <article className={clean ? 'paper res clean' : 'paper res'}>
      <div>
        <h2>{paper.title}</h2>
        <Credit paper={paper} />
        <p className="sub">{paper.text}</p>
        <div className="score">
          <b>{score.toFixed(1)}%</b>
          <span>{clean ? `the same model on the ${rows - copies} real records` : `${tested || 'the model'}’s accuracy with the copies left in`}</span>
        </div>
        <button className="go" onClick={() => setClean(!clean)}>
          {clean ? 'Put the copies back' : `Remove the ${copies} copies`}
        </button>
      </div>
      <div className="dots" role="img" aria-label={`${rows} dots, one per row of data. ${copies} are copies.`}>
        {Array.from({ length: rows }, (_, i) =>
          dupes.has(i) ? <i key={i} className="d" style={{ transitionDelay: `${(i % 26) * 12 + Math.floor(i / 26) * 22}ms` }} /> : <i key={i} />,
        )}
      </div>
      {models.length > 0 && (
        <div className="mods">
          <h3>{paper.chart || 'How the models compare'}</h3>
          <p>Average accuracy. The bar shows how much the test folds varied.</p>
          {models.map((m) => (
            <div key={m.name} className={m.mine ? 'm q' : 'm'}>
              <span>{m.name}</span>
              <div>
                <u style={{ left: `${x(m.score - m.spread)}%`, width: `${x(m.score + m.spread) - x(m.score - m.spread)}%` }} />
                <i style={{ left: `${x(m.score)}%` }} />
              </div>
              <b>{m.score.toFixed(1)}%</b>
            </div>
          ))}
        </div>
      )}
      <Files paper={paper} />
    </article>
  );
}

function Paper({ paper }) {
  return (
    <article className="paper plain">
      <div>
        <h2>{paper.title}</h2>
        <Credit paper={paper} />
      </div>
      <div>
        <p>{paper.text}</p>
        {paper.facts?.length > 0 && (
          <ul style={{ marginTop: 20 }}>
            {paper.facts.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
        )}
        <Files paper={paper} />
      </div>
    </article>
  );
}

export default function Research({ papers }) {
  return (
    <section id="research" className="band" aria-label="Research">
      {papers.map((p) => (p.exhibit === 'duplicates' ? <Duplicates key={p.id} paper={p} /> : <Paper key={p.id} paper={p} />))}
    </section>
  );
}
