import { useRef } from 'react';

// Props for the handle of a panel that slides up from the bottom on phones. Dragging it down far enough closes the panel.
export function useSheet(close) {
  const start = useRef(null),
    panel = useRef(null);
  const end = (e) => {
    if (start.current === null) return;
    const far = e.clientY - start.current > 80;
    start.current = null;
    panel.current.style.translate = '';
    panel.current.style.transition = '';
    if (far) close();
  };
  const handle = {
    onPointerDown(e) {
      if (innerWidth > 860 || e.target.closest('button,a')) return;
      start.current = e.clientY;
      panel.current.style.transition = 'none';
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    onPointerMove(e) {
      if (start.current !== null) panel.current.style.translate = `0 ${Math.max(0, e.clientY - start.current)}px`;
    },
    onPointerUp: end,
    onPointerCancel: end,
  };
  return { panel, handle };
}
