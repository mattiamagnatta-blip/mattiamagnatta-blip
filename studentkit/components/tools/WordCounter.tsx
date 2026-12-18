'use client';
import { useStored } from '@/lib/useStored';
import { useState } from 'react';

const LIMITS = [
  { label: 'No limit', n: 0 },
  { label: 'Common App essay (650 words)', n: 650 },
  { label: 'UC PIQ (350 words)', n: 350 },
  { label: 'Supplement (250 words)', n: 250 },
  { label: 'Short answer (150 words)', n: 150 },
  { label: 'Custom…', n: -1 },
];

export default function WordCounter() {
  const [text, setText] = useStored('sk-wordcount-text', '');
  const [limit, setLimit] = useState(0);
  const [custom, setCustom] = useState('500');

  const trimmed = text.trim();
  const words = trimmed ? (trimmed.match(/[\p{L}\p{N}]+(?:['’\-][\p{L}\p{N}]+)*/gu) || []).length : 0;
  const chars = text.length;
  const charsNoSpace = text.replace(/\s/g, '').length;
  const sentences = trimmed ? (trimmed.match(/[^.!?]+[.!?]+(\s|$)|[^.!?]+$/g) || []).filter((s) => /\w/.test(s)).length : 0;
  const paragraphs = trimmed ? trimmed.split(/\n\s*\n|\n/).filter((p) => p.trim()).length : 0;
  const readMin = words / 238;
  const speakMin = words / 150;
  const mins = (m: number) => (m < 1 ? `${Math.max(0, Math.round(m * 60))} sec` : `${Math.round(m)} min`);

  const max = limit === -1 ? parseInt(custom, 10) || 0 : limit;
  const over = max > 0 && words > max;

  return (
    <div>
      <div className="results" style={{ marginTop: 0, marginBottom: 14 }}>
        <div className="stat"><div className="num">{words}</div><div className="lbl">Words</div></div>
        <div className="stat"><div className="num">{chars}</div><div className="lbl">Characters</div></div>
        <div className="stat"><div className="num">{charsNoSpace}</div><div className="lbl">Characters (no spaces)</div></div>
        <div className="stat"><div className="num">{sentences}</div><div className="lbl">Sentences</div></div>
        <div className="stat"><div className="num">{paragraphs}</div><div className="lbl">Paragraphs</div></div>
        <div className="stat"><div className="num" style={{ fontSize: '1.4rem' }}>{mins(readMin)}</div><div className="lbl">Reading time</div></div>
        <div className="stat"><div className="num" style={{ fontSize: '1.4rem' }}>{mins(speakMin)}</div><div className="lbl">Speaking time</div></div>
      </div>
      <label htmlFor="wc-text" className="sr-only">Your text</label>
      <textarea id="wc-text" placeholder="Paste or type your essay here…" value={text} onChange={(e) => setText(e.target.value)} />
      <div className="row" style={{ marginTop: 12 }}>
        <div>
          <label htmlFor="wc-limit">Word limit</label>
          <select id="wc-limit" value={limit} onChange={(e) => setLimit(parseInt(e.target.value, 10))}>
            {LIMITS.map((l) => <option key={l.label} value={l.n}>{l.label}</option>)}
          </select>
        </div>
        {limit === -1 && (
          <div>
            <label htmlFor="wc-custom">Custom limit</label>
            <input id="wc-custom" type="number" inputMode="numeric" value={custom} onChange={(e) => setCustom(e.target.value)} />
          </div>
        )}
      </div>
      {max > 0 && (
        <>
          <div className="timer-ring" style={{ maxWidth: 'none', margin: '8px 0' }}>
            <div style={{ width: `${Math.min(100, (words / max) * 100)}%`, background: over ? 'var(--bad)' : 'var(--primary)' }} />
          </div>
          <div className={`alert ${over ? 'bad' : 'good'}`}>
            {over ? `${words - max} words over the ${max}-word limit.` : `${max - words} words remaining of ${max}.`}
          </div>
        </>
      )}
      <div className="btn-row">
        <button className="btn btn-ghost" onClick={() => setText('')}>Clear text</button>
      </div>
      <p className="note">Your text stays in your browser — it is never uploaded. Reading time assumes 238 words per minute; speaking time assumes 150.</p>
    </div>
  );
}
