'use client';
import { useState } from 'react';

const LETTERS: [string, number][] = [['A', 93], ['A-', 90], ['B+', 87], ['B', 83], ['B-', 80], ['C+', 77], ['C', 73], ['C-', 70], ['D', 60]];

export default function FinalGrade() {
  const [current, setCurrent] = useState('85');
  const [target, setTarget] = useState('90');
  const [weight, setWeight] = useState('20');

  const c = parseFloat(current), t = parseFloat(target), w = parseFloat(weight);
  const valid = !isNaN(c) && !isNaN(t) && w > 0 && w <= 100;
  const needed = valid ? (t - c * (1 - w / 100)) / (w / 100) : NaN;

  let tone = 'good', msg = '';
  if (valid) {
    if (needed <= 0) msg = `You’ll get at least ${t}% even with a 0 on the final. Nice work!`;
    else if (needed <= 70) msg = 'Very achievable — steady review should get you there.';
    else if (needed <= 90) { tone = 'warn'; msg = 'Doable with focused studying. Start reviewing early.'; }
    else if (needed <= 100) { tone = 'warn'; msg = 'Tough but possible — you’ll need a near-perfect final.'; }
    else { tone = 'bad'; msg = 'Above 100% — not possible without extra credit. Try a lower target below.'; }
  }
  const needFor = (goal: number) => (goal - c * (1 - w / 100)) / (w / 100);

  return (
    <div>
      <div className="row">
        <div>
          <label htmlFor="fg-c">Current grade (%)</label>
          <input id="fg-c" type="number" inputMode="decimal" value={current} onChange={(e) => setCurrent(e.target.value)} />
        </div>
        <div>
          <label htmlFor="fg-t">Grade you want (%)</label>
          <input id="fg-t" type="number" inputMode="decimal" value={target} onChange={(e) => setTarget(e.target.value)} />
        </div>
        <div>
          <label htmlFor="fg-w">Final exam weight (%)</label>
          <input id="fg-w" type="number" inputMode="decimal" value={weight} onChange={(e) => setWeight(e.target.value)} />
        </div>
      </div>
      {valid ? (
        <>
          <div className="results">
            <div className="stat"><div className="num">{Math.max(0, needed).toFixed(1)}%</div><div className="lbl">You need on the final</div></div>
          </div>
          <div className={`alert ${tone}`}>{msg}</div>
          <h3 style={{ marginTop: 20 }}>Score needed for each letter grade</h3>
          <div className="results">
            {LETTERS.map(([l, g]) => {
              const n = needFor(g);
              return (
                <div className="stat" key={l} style={{ opacity: n > 100 ? 0.5 : 1 }}>
                  <div className="num" style={{ fontSize: '1.3rem' }}>{n <= 0 ? '✓' : n > 100 ? '—' : `${n.toFixed(1)}%`}</div>
                  <div className="lbl">{l} ({g}%)</div>
                </div>
              );
            })}
          </div>
          <p className="note">Letter cutoffs use a common scale (A = 93, A- = 90, …). ✓ means you’ve already locked it in; — means it’s out of reach on the final alone.</p>
        </>
      ) : (
        <div className="alert warn">Enter your current grade, target grade, and a final weight between 1 and 100.</div>
      )}
    </div>
  );
}
