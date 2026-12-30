import { useEffect, useRef, useState } from 'react';
import { wait } from '@/lib/motion';

const SIZE = 63;
const fresh = (key) => ({ key, lo: 1, hi: SIZE, tries: [], won: false, say: 'Pick any drawer to start.' });
const newKey = () => 1 + Math.floor(Math.random() * SIZE);

function guess(g, n) {
  if (g.won || n < g.lo || n > g.hi) return g;
  const tries = [...g.tries, n],
    count = tries.length;
  if (n === g.key) {
    const praise = count === 1 ? 'try. Pure luck.' : count <= 6 ? 'tries. A computer never needs more than 6.' : 'tries. Halving what is left gets it in 6.';
    return { ...g, tries, won: true, say: `Found it in ${count} ${praise}` };
  }
  const lo = n < g.key ? n + 1 : g.lo,
    hi = n < g.key ? g.hi : n - 1,
    left = hi - lo + 1;
  return { ...g, tries, lo, hi, say: `Not in ${n}. Go ${n < g.key ? 'higher' : 'lower'}: ${left} ${left === 1 ? 'drawer' : 'drawers'} left.` };
}

export default function Game() {
  const [game, setGame] = useState(() => fresh(0));
  const run = useRef(0); // changes when a person steps in, which stops the computer
  const reset = () => {
    run.current++;
    const g = fresh(newKey());
    setGame(g);
    return g;
  };
  useEffect(() => {
    reset();
    return () => void run.current++;
  }, []);

  const auto = async () => {
    let g = reset();
    const me = run.current;
    while (!g.won) {
      await wait(850);
      if (me !== run.current) return;
      g = guess(g, (g.lo + g.hi) >> 1);
      setGame(g);
    }
  };

  return (
    <section id="play" className="band">
      <div id="game">
        <div>
          <h2>Beat the search</h2>
          <p className="sub">
            A key is hidden in one of 63 drawers. Open one and it tells you whether to go higher or lower. Six tries are always enough, if you search the way a
            computer does.
          </p>
          <p id="say" aria-live="polite">
            {game.say}
          </p>
          <button className="go" onClick={reset}>
            New game
          </button>
          <button className="txt" onClick={auto}>
            Let the computer play
          </button>
        </div>
        <div id="grid">
          {Array.from({ length: SIZE }, (_, i) => i + 1).map((n) => {
            const hit = game.won && n === game.key,
              miss = !hit && game.tries.includes(n);
            return (
              <button
                key={n}
                className={hit ? 'hit' : miss ? 'miss' : undefined}
                disabled={!hit && (game.won || n < game.lo || n > game.hi)}
                onClick={() => {
                  run.current++;
                  setGame((g) => guess(g, n));
                }}
              >
                {n}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
