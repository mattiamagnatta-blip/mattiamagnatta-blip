'use client';
import { useState } from 'react';
import { apa, chicago, mla, type Source, type SourceType } from '@/lib/citation';

const today = () => new Date().toISOString().slice(0, 10);
const empty = (type: SourceType): Source => ({
  type, authors: [{ first: '', last: '' }], title: '', container: '', publisher: '', year: '', month: '', day: '',
  url: '', accessed: today(), volume: '', issue: '', pages: '', edition: '', doi: '',
});

const STYLES = [
  { id: 'mla', name: 'MLA 9', fn: mla },
  { id: 'apa', name: 'APA 7', fn: apa },
  { id: 'chicago', name: 'Chicago 17', fn: chicago },
] as const;

export default function CitationGenerator() {
  const [src, setSrc] = useState<Source>(empty('website'));
  const [copied, setCopied] = useState('');
  const set = (patch: Partial<Source>) => setSrc({ ...src, ...patch });
  const setAuthor = (idx: number, patch: Partial<{ first: string; last: string }>) =>
    set({ authors: src.authors.map((a, i) => (i === idx ? { ...a, ...patch } : a)) });

  const filled = src.title.trim().length > 0;

  const copy = async (id: string, html: string) => {
    const plain = html.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
    try {
      if (typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
        await navigator.clipboard.write([new ClipboardItem({
          'text/html': new Blob([html], { type: 'text/html' }),
          'text/plain': new Blob([plain], { type: 'text/plain' }),
        })]);
      } else {
        await navigator.clipboard.writeText(plain);
      }
      setCopied(id);
      setTimeout(() => setCopied(''), 1800);
    } catch {}
  };

  const field = (key: keyof Source, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div>
      <label htmlFor={`c-${key}`}>{label}</label>
      <input id={`c-${key}`} value={src[key] as string} onChange={(e) => set({ [key]: e.target.value } as Partial<Source>)} {...props} />
    </div>
  );

  return (
    <div>
      <div className="tabs" role="group" aria-label="Source type">
        {(['website', 'book', 'journal'] as SourceType[]).map((t) => (
          <button key={t} aria-pressed={src.type === t} onClick={() => set({ type: t })}>
            {t === 'journal' ? 'Journal article' : t[0].toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>

      <label>Author(s)</label>
      {src.authors.map((a, idx) => (
        <div key={idx} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 44px', gap: 8, marginBottom: 8 }}>
          <input aria-label={`Author ${idx + 1} first name`} placeholder="First name" value={a.first} onChange={(e) => setAuthor(idx, { first: e.target.value })} />
          <input aria-label={`Author ${idx + 1} last name`} placeholder="Last name" value={a.last} onChange={(e) => setAuthor(idx, { last: e.target.value })} />
          <button className="icon-btn" aria-label="Remove author" onClick={() => set({ authors: src.authors.length > 1 ? src.authors.filter((_, i) => i !== idx) : [{ first: '', last: '' }] })}>×</button>
        </div>
      ))}
      <button className="btn btn-ghost" style={{ marginBottom: 14 }} onClick={() => set({ authors: [...src.authors, { first: '', last: '' }] })}>+ Add author</button>

      <div className="field">
        {field('title', src.type === 'website' ? 'Page / article title' : src.type === 'book' ? 'Book title' : 'Article title', { placeholder: 'Title' })}
      </div>
      <div className="row">
        {src.type === 'website' && field('container', 'Website name', { placeholder: 'e.g. BBC News' })}
        {src.type === 'journal' && field('container', 'Journal name', { placeholder: 'e.g. Nature' })}
        {src.type !== 'journal' && field('publisher', 'Publisher', { placeholder: src.type === 'book' ? 'e.g. Penguin' : 'Optional' })}
        {src.type === 'book' && field('edition', 'Edition', { placeholder: 'e.g. 2nd (optional)' })}
      </div>
      <div className="row">
        {field('year', 'Year', { inputMode: 'numeric', placeholder: 'YYYY' })}
        {src.type !== 'book' && field('month', 'Month (1–12)', { inputMode: 'numeric', placeholder: 'Optional' })}
        {src.type === 'website' && field('day', 'Day', { inputMode: 'numeric', placeholder: 'Optional' })}
      </div>
      {src.type === 'journal' && (
        <div className="row">
          {field('volume', 'Volume')}
          {field('issue', 'Issue')}
          {field('pages', 'Pages', { placeholder: 'e.g. 45-67' })}
        </div>
      )}
      <div className="row">
        {src.type !== 'book' && field('url', 'URL', { inputMode: 'url', placeholder: 'https://…' })}
        {src.type !== 'website' && field('doi', 'DOI', { placeholder: 'Optional, e.g. 10.1000/xyz123' })}
        {src.type === 'website' && field('accessed', 'Date accessed', { type: 'date' })}
      </div>
      <button className="btn btn-ghost" onClick={() => setSrc(empty(src.type))}>Clear form</button>

      <h3 style={{ marginTop: 24 }}>Your citations</h3>
      {!filled && <p className="muted">Enter at least a title to generate citations.</p>}
      {filled && STYLES.map((s) => {
        const html = s.fn(src);
        return (
          <div key={s.id} style={{ marginBottom: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong>{s.name}</strong>
              <button className="btn btn-secondary" style={{ minHeight: 36, padding: '6px 12px' }} onClick={() => copy(s.id, html)}>
                {copied === s.id ? 'Copied ✓' : 'Copy'}
              </button>
            </div>
            <div className="citation-out" dangerouslySetInnerHTML={{ __html: html }} />
          </div>
        );
      })}
      <p className="note">Citations follow MLA 9th edition, APA 7th edition and Chicago 17th edition (bibliography) rules. Always double-check capitalization of proper nouns and any requirements from your teacher. Copy keeps italics when pasted into Google Docs or Word.</p>
    </div>
  );
}
