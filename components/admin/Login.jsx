'use client';

import { useState } from 'react';
import { api } from './api';

export default function Login() {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    const { password, trust } = Object.fromEntries(new FormData(e.currentTarget));
    setBusy(true);
    setError('');
    try {
      await api('login', 'POST', { password, trust: trust === 'on' });
      location.reload();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <main className="gate">
      <form onSubmit={submit}>
        <h1>Unlock the cabinet</h1>
        <label>
          Password
          <input name="password" type="password" required autoFocus autoComplete="current-password" />
        </label>
        <label className="trust">
          <input name="trust" type="checkbox" />
          <span>
            Trust this device for 30 days
            <small>Only tick this on your own computer or phone.</small>
          </span>
        </label>
        <p className="problem" role="alert">
          {error}
        </p>
        <button className="go" disabled={busy}>
          {busy ? 'Checking…' : 'Unlock'}
        </button>
        <a className="txt" href="/">
          Back to the site
        </a>
      </form>
    </main>
  );
}
