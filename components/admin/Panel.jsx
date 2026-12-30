'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { KINDS, SITE_FIELDS } from '@/lib/fields';
import { api } from './api';
import Fields from './Fields';

const blank = (kind) => ({
  kind,
  live: true,
  ...Object.fromEntries(
    KINDS[kind].fields.map((f) => [
      f.id,
      f.type === 'lines' || f.type === 'skills' ? [] : f.type === 'select' ? f.options[0][0] : f.type === 'color' ? '#7d2437' : '',
    ]),
  ),
});
const when = (iso) => new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

const LEAVE = 'You have changes that are not saved. Leave without saving?';
const MAIN = ['Project', 'Research', 'Experience']; // the rest sit under More on phones

export default function Panel() {
  const [data, setData] = useState(null);
  const [tab, setTab] = useState('Project');
  const [draft, setDraft] = useState(null);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState(null); // { text, bad, field }
  const [sure, setSure] = useState(false);

  // Runs a request, keeps the screen in step with the server, and reports problems in one place.
  const run = useCallback(async (job, done) => {
    setBusy(true);
    setNote(null);
    try {
      const result = await job();
      if (result?.items) setData((d) => ({ ...d, items: result.items, site: result.site, messages: result.messages ?? d.messages }));
      if (done) setNote({ text: done });
      return result;
    } catch (e) {
      if (e.status === 401) setNote({ text: 'You were signed out. Open this page in a new tab, sign in there, then save here again.', bad: true });
      else setNote({ text: e.message, bad: true, field: e.field });
      return null;
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    api('content').then(setData, (e) => setNote({ text: e.message, bad: true }));
  }, []);
  useEffect(() => {
    if (!dirty) return;
    const stop = (e) => e.preventDefault();
    addEventListener('beforeunload', stop);
    return () => removeEventListener('beforeunload', stop);
  }, [dirty]);
  useEffect(() => {
    if (note?.field) document.getElementById(`f-${note.field}`)?.focus();
  }, [note]);

  // On phones the form is a screen of its own. It adds a step to the history, so the back button returns to the list.
  const [more, setMore] = useState(false);
  const editing = !!draft,
    unsaved = useRef(false);
  useEffect(() => void (unsaved.current = dirty), [dirty]);
  useEffect(() => {
    const phone = innerWidth <= 860;
    if (editing && phone && location.hash !== '#edit') location.hash = 'edit';
    if (!editing && location.hash === '#edit') history.back();
  }, [editing]);
  useEffect(() => {
    if (location.hash === '#edit') history.replaceState(history.state, '', '/admin');
    const back = () => {
      if (location.hash === '#edit' || innerWidth > 860) return;
      if (unsaved.current && !confirm(LEAVE)) return void (location.hash = 'edit');
      setDraft(null);
      setDirty(false);
      setNote(null);
      setSure(false);
      setTab((t) => (t === 'Site' ? 'Project' : t));
    };
    addEventListener('hashchange', back);
    return () => removeEventListener('hashchange', back);
  }, []);

  if (!data)
    return (
      <main className="gate">
        <p>{note?.text ?? 'Opening the cabinet…'}</p>
      </main>
    );

  const { items, site, messages } = data,
    message = tab === 'Message',
    words = tab === 'Site';
  const list = message ? messages : items.filter((e) => e.kind === tab),
    unread = messages.filter((m) => !m.read).length;
  const leaveOk = () => !dirty || confirm(LEAVE);
  const open = (next, value) => {
    setMore(false);
    if (!leaveOk()) return;
    setTab(next);
    setDraft(value ?? (next === 'Site' ? { ...site } : null));
    setDirty(false);
    setNote(null);
    setSure(false);
  };
  const set = (id, v) => {
    setDraft((d) => ({ ...d, [id]: v }));
    setDirty(true);
    setNote(null);
  };

  async function save(e) {
    e.preventDefault();
    if (words) return void ((await run(() => api('site', 'PUT', draft), 'Saved. The site is updated.')) && setDirty(false));
    const saved = await run(() => api('items', 'POST', draft), draft.live ? 'Saved. It is on the site now.' : 'Saved as a draft. Visitors cannot see it.');
    if (!saved) return;
    setDraft(saved.items.find((x) => x.id === saved.id));
    setDirty(false);
  }
  async function remove() {
    if (!sure) return setSure(true);
    const path = message ? `messages/${draft.id}` : `items/${draft.id}`;
    if (!(await run(() => api(path, 'DELETE'), 'Removed.'))) return setSure(false);
    if (message) setData((d) => ({ ...d, messages: d.messages.filter((m) => m.id !== draft.id) }));
    setDraft(null);
    setDirty(false);
    setSure(false);
  }
  const move = (i, by) => {
    const ids = list.map((e) => e.id);
    [ids[i], ids[i + by]] = [ids[i + by], ids[i]];
    run(() => api('order', 'PUT', { ids }));
  };
  const read = async (m) => {
    if (!leaveOk()) return;
    open('Message', m);
    if (m.read) return;
    setData((d) => ({ ...d, messages: d.messages.map((x) => (x.id === m.id ? { ...x, read: true } : x)) }));
    api(`messages/${m.id}`, 'PATCH').catch(() => {});
  };
  const signOut = async (everywhere) => {
    if (leaveOk() && (await run(() => api('logout', 'POST', { everywhere })))) {
      setDirty(false);
      setTimeout(() => location.assign('/'));
    }
  };

  const kindButton = (k) => (
    <button key={k} aria-pressed={k === tab} onClick={() => open(k)}>
      {KINDS[k].name}
      <span>{items.filter((e) => e.kind === k).length}</span>
    </button>
  );

  return (
    <div id="adm">
      {more && <div className="veil" onClick={() => setMore(false)} />}
      <nav id="side" aria-label="Sections">
        <b>Cabinet admin</b>
        {MAIN.map(kindButton)}
        <div className={more ? 'rest on' : 'rest'}>
          {Object.keys(KINDS)
            .filter((k) => !MAIN.includes(k))
            .map(kindButton)}
          <button className="words" aria-pressed={words} onClick={() => open('Site')}>
            Site text
          </button>
          <div className="end">
            <a href="/" target="_blank">
              View the site
            </a>
            <button onClick={() => signOut(false)}>Sign out</button>
            <button onClick={() => signOut(true)}>Sign out all devices</button>
          </div>
        </div>
        <button className="mail" aria-pressed={message} onClick={() => open('Message')}>
          Messages<span>{unread ? `${unread} new` : messages.length}</span>
        </button>
        <button className="burger" aria-expanded={more} aria-pressed={more || (!message && !MAIN.includes(tab))} onClick={() => setMore(!more)}>
          More
        </button>
      </nav>

      <div id="list">
        <div className="top">
          <h2>{message ? 'Messages' : words ? 'Site text' : KINDS[tab].name}</h2>
          {!message && !words && (
            <button className="k" onClick={() => open(tab, blank(tab))}>
              Add new
            </button>
          )}
        </div>
        {words && <p className="pad">Your name, introduction, portrait, résumé and contact details.</p>}
        {!words && !list.length && <p className="pad">{message ? 'No messages yet. They arrive from the contact form.' : 'Nothing here yet.'}</p>}
        {!words &&
          list.map((e, i) => (
            <div key={e.id} className={e.id === draft?.id ? 'row sel' : 'row'}>
              <button onClick={() => (message ? read(e) : open(tab, { ...blank(tab), ...e }))}>
                <span className={message && !e.read ? 'new' : undefined}>{message ? e.name : e.title}</span>
                <small>{message ? when(e.at) : e.live ? 'On the site' : 'Draft'}</small>
              </button>
              {!message && (
                <>
                  <button className="mv" disabled={busy || i === 0} aria-label={`Move ${e.title} up`} onClick={() => move(i, -1)}>
                    ↑
                  </button>
                  <button className="mv" disabled={busy || i === list.length - 1} aria-label={`Move ${e.title} down`} onClick={() => move(i, 1)}>
                    ↓
                  </button>
                </>
              )}
            </div>
          ))}
      </div>

      <div id="edit" className={draft ? 'on' : undefined}>
        {draft && (
          <button type="button" className="return" onClick={() => history.back()}>
            {words ? 'Back' : message ? 'Messages' : KINDS[tab].name}
          </button>
        )}
        {!draft && <p className="note">{note?.text ?? (message ? 'Pick a message to read it.' : 'Pick one to edit, or add a new one.')}</p>}
        {draft && message && (
          <>
            <h2>{draft.name}</h2>
            <p className="note">{when(draft.at)}</p>
            <p className="letter">{draft.text}</p>
            <a className="go" href={`mailto:${encodeURIComponent(draft.email)}`}>
              Reply to {draft.email}
            </a>
            <button className="txt" disabled={busy} onClick={remove}>
              {sure ? 'Click again to delete it for good' : 'Delete'}
            </button>
            {note?.bad && (
              <p className="problem" role="alert">
                {note.text}
              </p>
            )}
          </>
        )}
        {draft && !message && (
          <form onSubmit={save}>
            <h2>{words ? 'Site text' : draft.id ? `Edit ${draft.title}` : `Add to ${KINDS[tab].name.toLowerCase()}`}</h2>
            <Fields
              key={draft.id ?? tab}
              fields={words ? SITE_FIELDS : KINDS[tab].fields}
              value={draft}
              set={set}
              skills={items.filter((e) => e.kind === 'Skill')}
              onError={(field, text) => setNote({ text, bad: true, field })}
            />
            {!words && (
              <label className="chk">
                <input type="checkbox" checked={draft.live !== false} onChange={(e) => set('live', e.target.checked)} />
                Show on the site
              </label>
            )}
            <div className="save">
              <button className="go" disabled={busy}>
                {busy ? 'Working…' : 'Save'}
              </button>
              {draft.id && (
                <button type="button" className="txt" disabled={busy} onClick={remove}>
                  {sure ? 'Click again to delete it for good' : 'Delete'}
                </button>
              )}
              <span role="status" className={note?.bad ? 'problem' : undefined}>
                {note?.text ?? (dirty ? 'Not saved yet' : '')}
              </span>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
