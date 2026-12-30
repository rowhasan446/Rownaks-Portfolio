import { useEffect, useState } from 'react';
import { useSheet } from './Sheet';

const ICONS = {
  about: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7" />
    </>
  ),
  experience: (
    <>
      <rect x="3" y="8" width="18" height="12" rx="1.5" />
      <path d="M9 8V4.500h6V8M3 13h18" />
    </>
  ),
  projects: (
    <>
      <rect x="4" y="3" width="16" height="18" rx="1.5" />
      <path d="M4 9h16M4 15h16M10.5 6h3M10.5 12h3M10.5 18h3" />
    </>
  ),
  contact: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="1.5" />
      <path d="m3.5 6.5 8.5 7 8.5-7" />
    </>
  ),
  more: <path d="M4 7h16M4 12h16M4 17h16" />,
};
const MAIN = [
  ['about', 'About'],
  ['experience', 'Experience'],
  ['projects', 'Projects'],
  ['contact', 'Contact'],
];

// The phone's navigation. Each tab is a plain link, so the back button works by itself.
export default function TabBar({ screen, research }) {
  const [open, setOpen] = useState(false);
  const { panel, handle } = useSheet(() => setOpen(false));
  const rest = [['skills', 'Skills'], ...(research ? [['research', 'Research']] : []), ['play', 'Game']];
  const here = screen === 'console' ? 'projects' : screen;
  const inRest = rest.some(([id]) => id === here);
  useEffect(() => setOpen(false), [screen]);

  return (
    <>
      {open && <div className="shade" onClick={() => setOpen(false)} />}
      <div id="more" ref={panel} className={open ? 'on' : undefined} inert={!open}>
        <div className="grab" {...handle} />
        {rest.map(([id, label]) => (
          <a key={id} href={`#${id}`} aria-current={here === id ? 'page' : undefined} onClick={() => setOpen(false)}>
            {label}
          </a>
        ))}
      </div>
      <nav id="tabs" aria-label="Main">
        {MAIN.map(([id, label]) => (
          <a key={id} href={`#${id}`} aria-current={here === id && !open ? 'page' : undefined} onClick={() => setOpen(false)}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              {ICONS[id]}
            </svg>
            {label}
          </a>
        ))}
        <button aria-expanded={open} aria-controls="more" aria-current={inRest || open ? 'page' : undefined} onClick={() => setOpen(!open)}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            {ICONS.more}
          </svg>
          More
        </button>
      </nav>
    </>
  );
}
