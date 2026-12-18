'use client';
import { useState } from 'react';
import { CONCORDANCE, actPercentile, satPercentile, satToAct } from '@/lib/scores';

const pctLabel = (p: number) => (p >= 99 ? '99th+' : `${p}${['th', 'st', 'nd', 'rd'][p % 10 > 3 || [11, 12, 13].includes(p % 100) ? 0 : p % 10]}`);

export default function ScoreConverter() {
  const [mode, setMode] = useState<'act' | 'sat'>('act');
  const [act, setAct] = useState('28');
  const [sat, setSat] = useState('1300');

  const a = parseInt(act, 10);
  const s = parseInt(sat, 10);
  const actValid = a >= 1 && a <= 36;
  const satValid = s >= 400 && s <= 1600 && s % 10 === 0;

  const actRow = CONCORDANCE.find((r) => r.act === a);
  const satAct = satValid ? satToAct(s) : null;

  return (
    <div>
      <div className="tabs" role="group" aria-label="Conversion direction">
        <button aria-pressed={mode === 'act'} onClick={() => setMode('act')}>ACT → SAT</button>
        <button aria-pressed={mode === 'sat'} onClick={() => setMode('sat')}>SAT → ACT</button>
      </div>

      {mode === 'act' ? (
        <>
          <div className="field">
            <label htmlFor="act">ACT composite score (1–36)</label>
            <input id="act" type="number" inputMode="numeric" min="1" max="36" value={act} onChange={(e) => setAct(e.target.value)} />
          </div>
          {actValid ? (
            <div className="results">
              <div className="stat"><div className="num">{actRow ? actRow.sat : '< 590'}</div><div className="lbl">Equivalent SAT</div></div>
              <div className="stat"><div className="num" style={{ fontSize: '1.4rem' }}>{actRow ? `${actRow.low}–${actRow.high}` : '—'}</div><div className="lbl">Concordant SAT range</div></div>
              <div className="stat"><div className="num">{pctLabel(actPercentile(a))}</div><div className="lbl">Est. ACT percentile</div></div>
            </div>
          ) : (
            <div className="alert warn">Enter a whole-number ACT composite between 1 and 36.</div>
          )}
        </>
      ) : (
        <>
          <div className="field">
            <label htmlFor="sat">SAT total score (400–1600)</label>
            <input id="sat" type="number" inputMode="numeric" min="400" max="1600" step="10" value={sat} onChange={(e) => setSat(e.target.value)} />
          </div>
          {satValid ? (
            <div className="results">
              <div className="stat"><div className="num">{satAct ?? '< 9'}</div><div className="lbl">Equivalent ACT</div></div>
              <div className="stat"><div className="num">{pctLabel(satPercentile(s))}</div><div className="lbl">Est. SAT percentile</div></div>
            </div>
          ) : (
            <div className="alert warn">Enter an SAT total between 400 and 1600 (SAT scores end in 0).</div>
          )}
        </>
      )}

      <details style={{ marginTop: 18 }}>
        <summary style={{ cursor: 'pointer', fontWeight: 600 }}>View the full ACT–SAT concordance table</summary>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 10, fontSize: '0.95rem' }}>
            <thead><tr><th align="left">ACT</th><th align="left">SAT range</th><th align="left">SAT single score</th></tr></thead>
            <tbody>
              {CONCORDANCE.map((r) => (
                <tr key={r.act} style={{ borderTop: '1px solid var(--border)' }}>
                  <td>{r.act}</td><td>{r.low}–{r.high}</td><td>{r.sat}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
      <p className="note">Conversions use the official 2018 ACT/SAT concordance tables. Percentiles are approximate national estimates and change slightly each year — check the official ACT and College Board reports for exact figures.</p>
    </div>
  );
}
