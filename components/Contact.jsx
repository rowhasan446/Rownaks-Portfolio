import { useState } from 'react';
import { wait } from '@/lib/motion';

const short = (url) => url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');

export default function Contact({ site, mail }) {
  const [state, setState] = useState({ busy: false, fly: false, note: '', bad: false });

  async function send(e) {
    e.preventDefault();
    const form = e.currentTarget,
      body = Object.fromEntries(new FormData(form));
    setState({ busy: true, fly: false, note: 'Sending…', bad: false });
    let error;
    try {
      const res = await fetch('/api/messages', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      if (!res.ok) error = (await res.json().catch(() => ({}))).error ?? 'The message was not sent. Please try again.';
    } catch {
      error = 'No connection. Your message is still here, so try again in a moment.';
    }
    if (error) return setState({ busy: false, fly: false, note: error, bad: true });
    mail(body.name);
    await wait(450);
    setState({ busy: true, fly: true, note: '', bad: false });
    await wait(1250);
    form.reset();
    setState({ busy: false, fly: false, note: 'Thank you. Your card is in the cabinet and I will write back.', bad: false });
  }

  return (
    <section id="contact" className="room">
      <form id="mail" onSubmit={send} className={state.fly ? 'fly' : undefined}>
        <h2>Leave a card</h2>
        <p>It gets filed in the cabinet, and I read every one.</p>
        <label>
          Your name
          <input name="name" required maxLength={100} autoComplete="name" />
        </label>
        <label>
          Your email
          <input name="email" type="email" required maxLength={200} autoComplete="email" />
        </label>
        <label>
          Message
          <textarea name="text" required maxLength={4000} />
        </label>
        <div className="hp" aria-hidden="true">
          <label>
            Website
            <input name="website" tabIndex={-1} autoComplete="off" />
          </label>
        </div>
        <button className="go" disabled={state.busy}>
          File it
        </button>
        <p id="sent" aria-live="polite" className={state.bad ? 'bad' : undefined}>
          {state.note}
        </p>
      </form>
      <footer>
        {site.email && <a href={`mailto:${site.email}`}>{site.email}</a>}
        {site.phone && <span>{site.phone}</span>}
        {site.place && <span>{site.place}</span>}
        {[site.github, site.linkedin].filter(Boolean).map((u) => (
          <a key={u} href={u} target="_blank" rel="noopener">
            {short(u)}
          </a>
        ))}
      </footer>
    </section>
  );
}
