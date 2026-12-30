import { useEffect, useRef, useState } from 'react';
import { isWide } from '@/lib/motion';

export default function Nav({ name, research, onSection, drawerOpen }) {
  const [here, setHere] = useState('about');
  const [solid, setSolid] = useState(false);
  const [open, setOpen] = useState(false);
  const last = useRef('about');
  const links = [
    ['about', 'About'],
    ['experience', 'Experience'],
    ['skills', 'Skills'],
    ['projects', 'Projects'],
    ...(research ? [['research', 'Research']] : []),
    ['play', 'Game'],
    ['contact', 'Contact'],
  ];

  useEffect(() => {
    let queued = 0;
    const read = () => {
      queued = 0;
      if (!isWide()) return; // phones use the tab bar
      const h = innerHeight,
        y = scrollY,
        sections = [...document.querySelectorAll('main > section')];
      const top = (id) => document.getElementById(id).offsetTop;
      const cabinet = top('projects'),
        after = document.getElementById('console').nextElementSibling.offsetTop;
      const overRoom = y > cabinet - 40 && y < after - 90;
      setSolid(y > 60 && !overRoom);
      const id = sections.findLast((s) => s.offsetTop <= y + h * 0.4)?.id ?? 'about';
      if (id === last.current) return;
      last.current = id;
      setHere(id === 'console' ? 'projects' : id);
      onSection(id);
    };
    const queue = () => {
      queued ||= requestAnimationFrame(read);
    };
    addEventListener('scroll', queue, { passive: true });
    addEventListener('resize', queue);
    queue();
    return () => {
      cancelAnimationFrame(queued);
      removeEventListener('scroll', queue);
      removeEventListener('resize', queue);
    };
  }, [onSection]);

  return (
    <header id="bar" className={solid || drawerOpen ? 'solid' : undefined}>
      <a href="#about" id="logo">
        {name}
      </a>
      <button id="menu" aria-expanded={open} aria-controls="links" onClick={() => setOpen(!open)}>
        Menu
      </button>
      <nav id="links" className={open ? 'on' : undefined} onClick={() => setOpen(false)}>
        {links.map(([id, label]) => (
          <a key={id} href={`#${id}`} aria-current={here === id ? 'true' : undefined}>
            {label}
          </a>
        ))}
      </nav>
    </header>
  );
}
