import { useEffect, useRef, useState } from 'react';
import { isOpening, playOpening } from '@/lib/opening';

export default function About({ site }) {
  const root = useRef(null),
    box = useRef(null),
    art = useRef(null);
  const [data, setData] = useState(false);
  const [shape, setShape] = useState('1014 / 1030');
  const [first, ...rest] = site.headline.split(/\s+/);
  const longest = Math.max(6, ...site.headline.split(/\s+/).map((w) => w.length));

  useEffect(() => {
    let gone = false,
      begin,
      drawn;
    const revealed = new Promise((r) => (begin = r)),
      ready = new Promise((r) => (drawn = r));
    const stop = isOpening() ? playOpening(root.current, ready, begin) : begin();
    if (!site.portrait) {
      drawn();
      return () => stop?.();
    }
    const probe = new Image();
    probe.src = site.portrait;
    Promise.all([import('@/lib/three/portrait'), probe.decode()])
      .then(([{ portrait }]) => {
        if (gone) return;
        setShape(`${probe.naturalWidth} / ${probe.naturalHeight}`);
        art.current = portrait(box.current, site.portrait, revealed);
        art.current.ready.then(drawn);
      })
      .catch(() => {
        box.current?.classList.add('still');
        drawn();
      });
    return () => {
      gone = true;
      stop?.();
      art.current?.dispose();
      art.current = null;
    };
  }, [site.portrait]);

  return (
    <section id="about" ref={root}>
      <div id="light" aria-hidden="true" />
      <h1 id="name" style={{ '--long': longest }}>
        <span>
          <b>{first}</b>
        </span>{' '}
        <span>
          {rest.map((w, i) => (
            <i key={i}>
              <b>{w}</b>{' '}
            </i>
          ))}
        </span>
      </h1>
      {site.portrait && (
        <div id="pic" ref={box} role="img" aria-label={`Portrait of ${site.headline}`} style={{ aspectRatio: shape }}>
          <canvas />
          <img src={site.portrait} alt="" fetchPriority="high" />
          <noscript>
            <style>{'#pic img{opacity:1!important}main>section{display:block!important}#tabs{display:none!important}'}</style>
          </noscript>
        </div>
      )}
      <div id="bio">
        <p>{site.about}</p>
      </div>
      <div id="side2">
        <p>{site.looking}</p>
        <a className="go" href="#projects">
          See projects
        </a>
        {site.resume && (
          <a className="txt" href={site.resume} target="_blank" rel="noopener">
            Résumé
          </a>
        )}
        {site.portrait && (
          <button className="txt" aria-pressed={data} onClick={() => art.current && setData(art.current.flip())}>
            {data ? 'Back to the photo' : 'See what a computer sees'}
          </button>
        )}
      </div>
    </section>
  );
}
