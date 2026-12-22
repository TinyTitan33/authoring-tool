import React from 'react';
import { languageName } from '../lib/languages.js';

/**
 * The room's languages as checkboxes. `offered` are the ones the original room
 * ships with; any other language goes in by its short code, and then gets a
 * checkbox like the rest.
 *
 * The last language can't be unticked, nor can `locked` (the room's default
 * language), since either would leave a room that can't open.
 */
export default function LanguagePicker({ value, offered = [], locked = null, onChange }) {
  const [code, setCode] = React.useState('');
  const [extra, setExtra] = React.useState([]);
  const chosen = Array.isArray(value) ? value : [];
  const all = [...new Set([...offered, ...chosen, ...extra])];

  // Always in the listed order, so unticking and re-ticking a language leaves
  // the room exactly as it was.
  const pick = (next) => onChange(all.filter((l) => next.includes(l)));

  const clean = code.trim().toLowerCase();
  const valid = /^[a-z]{2,3}(-[a-z0-9]+)?$/.test(clean);
  const add = () => {
    if (!valid) return;
    setExtra((e) => [...e, clean]);
    if (!chosen.includes(clean)) onChange([...all.filter((l) => chosen.includes(l)), clean]);
    setCode('');
  };

  return (
    <div className="language-picker">
      <div className="language-options">
        {all.map((l) => {
          const on = chosen.includes(l);
          return (
            <label key={l} className="inline">
              <input
                type="checkbox"
                checked={on}
                disabled={on && (l === locked || chosen.length === 1)}
                onChange={(e) => pick(e.target.checked ? [...chosen, l] : chosen.filter((c) => c !== l))}
              />
              {languageName(l)}
            </label>
          );
        })}
      </div>
      <details className="language-other">
        <summary>Add another language</summary>
        <div className="language-add">
          <input
            type="text"
            aria-label="Language code"
            placeholder="Short code, e.g. de for German"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } }}
          />
          <button type="button" disabled={!valid} onClick={add}>Add</button>
        </div>
      </details>
    </div>
  );
}
