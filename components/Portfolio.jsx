'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { drawerOf, slug } from '@/lib/hash';
import { isWide } from '@/lib/motion';
import { ofKind } from '@/lib/text';
import About from './About';
import Console from './Console';
import Contact from './Contact';
import Experience from './Experience';
import Game from './Game';
import Nav from './Nav';
import Projects from './Projects';
import Research from './Research';
import Skills from './Skills';
import TabBar from './TabBar';

// Wide screens scroll through one long page. On phones each section is its own screen, chosen by the address (#skills).
function goTo(id) {
  if (isWide()) document.getElementById(id)?.scrollIntoView();
  else if (location.hash !== `#${id}`) location.hash = id;
}

export default function Portfolio({ items, site }) {
  const canvas = useRef(null),
    room = useRef(null),
    shownKeys = useRef(null); // what the filters leave, for a scene that loads later
  const [scene, setScene] = useState('waiting'); // waiting, a number that counts the scenes built, or flat when the browser has no WebGL
  const [project, setProject] = useState(null); // on the console
  const [card, setCard] = useState(null); // the project whose drawer is open
  const [hover, setHover] = useState(null); // the drawer under the mouse
  const [wide, setWide] = useState(true);
  useEffect(() => {
    const m = matchMedia('(min-width: 861px)'),
      read = () => setWide(m.matches);
    read();
    m.addEventListener('change', read);
    return () => m.removeEventListener('change', read);
  }, []);

  const play = useCallback((key) => {
    if (!key) return;
    setProject(key);
    goTo('console');
  }, []);

  // The 3D scene loads after the opening animation, or as soon as someone gets close to it.
  useEffect(() => {
    let gone = false,
      started = false;
    const start = async () => {
      if (started) return;
      started = true;
      try {
        const { createRoom } = await import('@/lib/three/room');
        if (gone) return;
        const made = await createRoom(canvas.current, items, {
          play,
          show: setCard,
          close: () => setCard(null),
          hover: setHover,
          screen: () => shown.current,
        });
        if (gone) return made.dispose();
        room.current = made;
        made.setShown(shownKeys.current);
        setScene((n) => (typeof n === 'number' ? n + 1 : 1));
      } catch (e) {
        console.warn('The 3D scene could not start, showing the plain version.', e);
        if (!gone) setScene('flat');
      }
    };
    const timer = setTimeout(start, 5500);
    const near = new IntersectionObserver((list) => list.some((e) => e.isIntersecting) && start(), { rootMargin: '150% 0px' });
    for (const id of ['projects', 'console', 'contact']) near.observe(document.getElementById(id));
    return () => {
      gone = true;
      clearTimeout(timer);
      near.disconnect();
      room.current?.dispose();
      room.current = null;
    };
  }, [items, play, wide]); // the cabinet has a different shape on a phone

  useEffect(() => room.current?.setProject(project), [project, scene]);
  useEffect(() => room.current?.setOpen(card), [card, scene]);
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && setCard(null);
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, []);
  const hint = useCallback((key) => room.current?.hint(key), []);
  const setShown = useCallback((keys) => {
    shownKeys.current = keys;
    room.current?.setShown(keys);
  }, []);
  const first = useMemo(() => ofKind(items, 'Project')[0]?.key, [items]);
  const onSection = useCallback(
    (id) => {
      if (id === 'console') setProject((p) => p ?? first);
      else if (id !== 'projects') setCard(null);
    },
    [first],
  );

  const mail = useCallback((name) => {
    const drawer = drawerOf(slug(name) || 'guest');
    room.current?.mail(drawer);
    setTimeout(() => room.current?.mail(-1), 1700);
  }, []);

  const [screen, setScreen] = useState('about');
  const shown = useRef('about');
  useEffect(() => {
    const read = () => {
      const id = location.hash.slice(1),
        section = document.getElementById(id)?.closest('main > section');
      const next = section?.id ?? 'about';
      shown.current = next;
      setScreen(next);
      if (isWide()) return;
      onSection(next);
      requestAnimationFrame(() => (section && section.id !== id ? document.getElementById(id).scrollIntoView() : scrollTo({ top: 0, behavior: 'instant' })));
    };
    read();
    addEventListener('hashchange', read);
    return () => removeEventListener('hashchange', read);
  }, [onSection]);

  const papers = ofKind(items, 'Research');
  return (
    <div className={scene === 'flat' ? 'flat' : undefined}>
      <canvas
        key={String(wide)}
        id="c"
        ref={canvas}
        role="img"
        aria-label="A dark red cabinet with a drawer for each project and a small game console on top"
      />
      <Nav name={site.headline} research={papers.length > 0} onSection={onSection} drawerOpen={!!card} />
      <main data-screen={screen}>
        <About site={site} />
        <Experience items={items} />
        <Skills items={items} />
        <Projects intro={site.intro} {...{ items, card, setCard, hover, hint, setShown, play }} />
        <Console items={items} project={project} play={play} press={(b) => room.current?.press(b)} live={scene !== 'flat'} />
        {papers.length > 0 && <Research papers={papers} />}
        <Game />
        <Contact site={site} mail={mail} />
      </main>
      <TabBar screen={screen} research={papers.length > 0} />
    </div>
  );
}
