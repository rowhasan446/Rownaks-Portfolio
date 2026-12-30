import { useState } from 'react';
import { slug } from '@/lib/hash';
import { api } from './api';

const MAX = 4 * 1024 * 1024;

function Upload({ field, value, set, onError }) {
  const [busy, setBusy] = useState(false);
  const pdf = field.type === 'pdf';

  async function send(file) {
    if (!file) return;
    if (file.size > MAX) return onError(field.id, `${field.label}: that file is over 4 MB`);
    const form = new FormData();
    form.set('file', file);
    setBusy(true);
    try {
      const { url } = await api('upload', 'POST', form);
      if (url.endsWith('.pdf') !== pdf) onError(field.id, `${field.label}: this one needs ${pdf ? 'a PDF' : 'a picture'}`);
      else set(url);
    } catch (e) {
      onError(field.id, `${field.label}: ${e.message}`);
    }
    setBusy(false);
  }

  return (
    <div
      className="upload"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        send(e.dataTransfer.files[0]);
      }}
    >
      {value && !pdf && <img src={value} alt="" />}
      {value && pdf && (
        <a href={value} target="_blank" rel="noopener">
          Open the current file
        </a>
      )}
      <label className="k">
        {busy ? 'Uploading…' : value ? 'Replace' : pdf ? 'Choose a PDF' : 'Choose a picture'}
        <input
          id={`f-${field.id}`}
          type="file"
          accept={pdf ? 'application/pdf' : 'image/jpeg,image/png,image/webp,image/avif'}
          disabled={busy}
          onChange={(e) => {
            send(e.target.files[0]);
            e.target.value = '';
          }}
        />
      </label>
      {value && (
        <button type="button" className="txt" onClick={() => set('')}>
          Clear
        </button>
      )}
    </div>
  );
}

function Skills({ value = [], set, skills }) {
  const all = [...skills, ...value.filter((k) => !skills.some((s) => s.key === k)).map((k) => ({ key: k, title: k }))];
  if (!all.length) return <p className="note">No skills yet.</p>;
  return (
    <div className="picks">
      {all.map((s) => {
        const on = value.includes(s.key);
        return (
          <button key={s.key} type="button" className="k" aria-pressed={on} onClick={() => set(on ? value.filter((k) => k !== s.key) : [...value, s.key])}>
            {s.title}
          </button>
        );
      })}
    </div>
  );
}

function Control({ field, value, set, onError, skills }) {
  const id = `f-${field.id}`,
    common = { id, value: value ?? '', onChange: (e) => set(e.target.value) };
  switch (field.type) {
    case 'area':
      return <textarea {...common} maxLength={field.max} />;
    // Kept as typed, blank lines included, and tidied up when it is saved.
    case 'lines':
      return <textarea {...common} value={(value ?? []).join('\n')} onChange={(e) => set(e.target.value.split('\n'))} />;
    case 'select':
      return (
        <select {...common}>
          {field.options.map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
      );
    case 'skills':
      return <Skills value={value} set={set} skills={skills} />;
    case 'image':
    case 'pdf':
      return <Upload field={field} value={value} set={set} onError={onError} />;
    case 'color':
      return <input {...common} type="color" value={value || '#7d2437'} />;
    case 'number':
      return <input {...common} type="number" min={field.min} max={field.max} step="any" />;
    case 'url':
      return <input {...common} type="url" placeholder="https://" />;
    default:
      return <input {...common} maxLength={field.max} required={field.required} placeholder={field.type === 'month' ? '2025-02' : undefined} />;
  }
}

const HALF = new Set(['key', 'month', 'color', 'number']);

export default function Fields({ fields, value, set, skills, onError }) {
  return (
    <div className="fields">
      {fields
        .filter((f) => !f.when || value[f.when])
        .map((f) => {
          const word = f.type === 'key' ? slug(value.key || value.title) : '';
          return (
            <div key={f.id} className={HALF.has(f.type) || f.id === 'title' ? 'field half' : 'field'}>
              {f.type === 'skills' ? (
                <span className="lbl">{f.label}</span>
              ) : (
                <label className="lbl" htmlFor={`f-${f.id}`}>
                  {f.label}
                </label>
              )}
              <Control field={f} value={value[f.id]} set={(v) => set(f.id, v)} skills={skills} onError={onError} />
              {(word || f.hint) && <small>{word ? `Saved as “${word}”` : f.hint}</small>}
            </div>
          );
        })}
    </div>
  );
}
