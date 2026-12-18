'use client';
import { useStored } from '@/lib/useStored';

const GRADES: [string, number][] = [
  ['A+', 4.0], ['A', 4.0], ['A-', 3.7], ['B+', 3.3], ['B', 3.0], ['B-', 2.7],
  ['C+', 2.3], ['C', 2.0], ['C-', 1.7], ['D+', 1.3], ['D', 1.0], ['D-', 0.7], ['F', 0],
];
const LEVELS: [string, number][] = [['Regular', 0], ['Honors', 0.5], ['AP / IB', 1.0]];

type Course = { id: number; name: string; grade: string; credits: string; level: number };
const blank = (id: number): Course => ({ id, name: '', grade: 'A', credits: '1', level: 0 });

export default function GpaCalculator() {
  const [courses, setCourses] = useStored<Course[]>('sk-gpa-courses', [blank(1), blank(2), blank(3), blank(4)]);
  const [prior, setPrior] = useStored('sk-gpa-prior', { gpa: '', credits: '' });

  const update = (id: number, patch: Partial<Course>) =>
    setCourses(courses.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  const add = () => setCourses([...courses, blank(Math.max(0, ...courses.map((c) => c.id)) + 1)]);
  const remove = (id: number) => setCourses(courses.filter((c) => c.id !== id));

  let credits = 0, unw = 0, w = 0;
  for (const c of courses) {
    const cr = parseFloat(c.credits);
    if (!(cr > 0)) continue;
    const pts = GRADES.find((g) => g[0] === c.grade)?.[1] ?? 0;
    credits += cr;
    unw += pts * cr;
    // Weighting is not added to failing grades (common school policy).
    w += (pts > 0 ? pts + c.level : 0) * cr;
  }
  const unweighted = credits ? unw / credits : 0;
  const weighted = credits ? w / credits : 0;

  const pg = parseFloat(prior.gpa), pc = parseFloat(prior.credits);
  const hasPrior = pg >= 0 && pc > 0;
  const cumulative = hasPrior && credits ? (pg * pc + unw) / (pc + credits) : null;

  return (
    <div>
      <div className="course-row course-head" aria-hidden="true">
        <span>Course</span><span>Grade</span><span>Credits</span><span>Level</span><span />
      </div>
      {courses.map((c, i) => (
        <div className="course-row" key={c.id}>
          <input className="c-name" aria-label={`Course ${i + 1} name`} placeholder={`Course ${i + 1}`} value={c.name}
            onChange={(e) => update(c.id, { name: e.target.value })} />
          <select className="c-grade" aria-label="Grade" value={c.grade} onChange={(e) => update(c.id, { grade: e.target.value })}>
            {GRADES.map(([g]) => <option key={g}>{g}</option>)}
          </select>
          <input className="c-cred" aria-label="Credits" type="number" inputMode="decimal" min="0" step="0.5" value={c.credits}
            onChange={(e) => update(c.id, { credits: e.target.value })} />
          <select className="c-lvl" aria-label="Course level" value={c.level} onChange={(e) => update(c.id, { level: parseFloat(e.target.value) })}>
            {LEVELS.map(([l, v]) => <option key={l} value={v}>{l}</option>)}
          </select>
          <button className="icon-btn c-rm" aria-label="Remove course" onClick={() => remove(c.id)}>×</button>
        </div>
      ))}
      <div className="btn-row">
        <button className="btn btn-secondary" onClick={add}>+ Add course</button>
        <button className="btn btn-ghost" onClick={() => setCourses([blank(1), blank(2), blank(3), blank(4)])}>Reset</button>
      </div>

      <div className="results">
        <div className="stat"><div className="num">{unweighted.toFixed(2)}</div><div className="lbl">Unweighted GPA (4.0)</div></div>
        <div className="stat"><div className="num">{weighted.toFixed(2)}</div><div className="lbl">Weighted GPA</div></div>
        <div className="stat"><div className="num">{credits}</div><div className="lbl">Total credits</div></div>
        {cumulative !== null && (
          <div className="stat"><div className="num">{cumulative.toFixed(2)}</div><div className="lbl">New cumulative (unweighted)</div></div>
        )}
      </div>

      <details style={{ marginTop: 16 }}>
        <summary style={{ cursor: 'pointer', fontWeight: 600 }}>Add your previous cumulative GPA (optional)</summary>
        <div className="row" style={{ marginTop: 12 }}>
          <div>
            <label htmlFor="pg">Current cumulative GPA (unweighted)</label>
            <input id="pg" type="number" inputMode="decimal" step="0.01" min="0" max="4" value={prior.gpa}
              onChange={(e) => setPrior({ ...prior, gpa: e.target.value })} placeholder="e.g. 3.45" />
          </div>
          <div>
            <label htmlFor="pc">Credits completed so far</label>
            <input id="pc" type="number" inputMode="decimal" step="0.5" min="0" value={prior.credits}
              onChange={(e) => setPrior({ ...prior, credits: e.target.value })} placeholder="e.g. 24" />
          </div>
        </div>
      </details>
      <p className="note">Uses the standard 4.0 scale. Honors adds 0.5 and AP/IB/Dual Enrollment adds 1.0 to weighted GPA (not applied to F grades). Your school’s policy may differ. Courses are saved in your browser only.</p>
    </div>
  );
}
