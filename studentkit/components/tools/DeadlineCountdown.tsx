'use client';
import { useEffect, useState } from 'react';
import { useStored } from '@/lib/useStored';

// Typical U.S. deadlines (month is 1-12). Many schools differ — users can add their own.
const COMMON: { id: string; name: string; m: number; d: number; note: string }[] = [
  { id: 'fafsa', name: 'FAFSA opens', m: 10, d: 1, note: 'Typical opening date — submit as early as you can' },
  { id: 'ed1', name: 'Early Decision / Early Action', m: 11, d: 1, note: 'Most common ED I and EA deadline' },
  { id: 'ed15', name: 'Early deadline (Nov 15 schools)', m: 11, d: 15, note: 'Second-most common early deadline' },
  { id: 'uc', name: 'University of California & Cal State', m: 11, d: 30, note: 'UC application filing period closes' },
  { id: 'rd1', name: 'Regular Decision (Jan 1)', m: 1, d: 1, note: 'Many selective colleges' },
  { id: 'ed2', name: 'Early Decision II / RD (Jan 15)', m: 1, d: 15, note: 'Common ED II and Regular Decision date' },
  { id: 'rd2', name: 'Regular Decision (Feb 1)', m: 2, d: 1, note: 'Many public and private universities' },
  { id: 'may1', name: 'National College Decision Day', m: 5, d: 1, note: 'Deposit deadline at most colleges' },
];

type Custom = { id: string; name: string; date: string };
const DAY = 86400000;
const startOfToday = () => { const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate()); };
const nextOccurrence = (m: number, d: number, today: Date) => {
  let dt = new Date(today.getFullYear(), m - 1, d);
  if (dt < today) dt = new Date(today.getFullYear() + 1, m - 1, d);
  return dt;
};
const parseLocal = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };

export default function DeadlineCountdown() {
  const [custom, setCustom] = useStored<Custom[]>('sk-deadlines-custom', []);
  const [hidden, setHidden] = useStored<string[]>('sk-deadlines-hidden', []);
  const [name, setName] = useState('');
  const [date, setDate] = useState('');
  const [today, setToday] = useState<Date | null>(null);

  useEffect(() => {
    setToday(startOfToday());
    const id = setInterval(() => setToday(startOfToday()), 60000);
    return () => clearInterval(id);
  }, []);

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !date) return;
    setCustom([...custom, { id: `c${Date.now()}`, name: name.trim(), date }]);
    setName(''); setDate('');
  };

  if (!today) return <p className="muted">Loading your countdown…</p>;

  const items = [
    ...custom.map((c) => ({ id: c.id, name: c.name, date: parseLocal(c.date), note: 'Your deadline', mine: true })),
    ...COMMON.filter((c) => !hidden.includes(c.id)).map((c) => ({ id: c.id, name: c.name, date: nextOccurrence(c.m, c.d, today), note: c.note, mine: false })),
  ].sort((a, b) => a.date.getTime() - b.date.getTime());

  const remove = (id: string, mine: boolean) =>
    mine ? setCustom(custom.filter((c) => c.id !== id)) : setHidden([...hidden, id]);

  return (
    <div>
      <form onSubmit={add} className="row" style={{ alignItems: 'end' }}>
        <div>
          <label htmlFor="dl-name">Deadline name</label>
          <input id="dl-name" placeholder="e.g. Stanford REA" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div>
          <label htmlFor="dl-date">Date</label>
          <input id="dl-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        <div><button className="btn" type="submit" style={{ width: '100%' }}>+ Add deadline</button></div>
      </form>

      <div style={{ marginTop: 8 }}>
        {items.map((it) => {
          const days = Math.round((it.date.getTime() - today.getTime()) / DAY);
          const cls = days < 0 ? 'past' : days <= 14 ? 'soon' : '';
          return (
            <div key={it.id} className={`deadline ${cls}`}>
              <div>
                <strong>{it.name}</strong>
                <div className="muted" style={{ fontSize: '0.88rem' }}>
                  {it.date.toLocaleDateString(undefined, { weekday: 'short', month: 'long', day: 'numeric', year: 'numeric' })} · {it.note}
                </div>
              </div>
              <div className="days">
                {days < 0 ? 'Passed' : days === 0 ? 'Today!' : days}
                {days > 0 && <small>{days === 1 ? 'day left' : 'days left'}</small>}
              </div>
              <button className="icon-btn" aria-label={`Remove ${it.name}`} onClick={() => remove(it.id, it.mine)}>×</button>
            </div>
          );
        })}
        {items.length === 0 && <p className="muted">No deadlines yet — add one above.</p>}
      </div>
      {hidden.length > 0 && (
        <button className="btn btn-ghost" onClick={() => setHidden([])}>Restore {hidden.length} hidden common deadline{hidden.length > 1 ? 's' : ''}</button>
      )}
      <p className="note">Common dates are typical U.S. deadlines — always confirm on each college’s admissions website, since deadlines (and time zones) vary. Your deadlines are saved in this browser only.</p>
    </div>
  );
}
