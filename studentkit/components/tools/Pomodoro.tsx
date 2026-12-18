'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useStored } from '@/lib/useStored';

type Phase = 'focus' | 'short' | 'long';
const LABEL: Record<Phase, string> = { focus: 'Focus', short: 'Short break', long: 'Long break' };

function beep() {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    [0, 0.3, 0.6].forEach((t) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = 880;
      o.connect(g); g.connect(ctx.destination);
      g.gain.setValueAtTime(0.25, ctx.currentTime + t);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + t + 0.25);
      o.start(ctx.currentTime + t); o.stop(ctx.currentTime + t + 0.25);
    });
  } catch {}
}

const fmt = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

export default function Pomodoro() {
  const [settings, setSettings] = useStored('sk-pomo-settings', { focus: 25, short: 5, long: 15, every: 4, sound: true });
  const [phase, setPhase] = useState<Phase>('focus');
  const [remaining, setRemaining] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [done, setDone] = useStored('sk-pomo-done', 0);
  const endAt = useRef<number | null>(null);

  const total = settings[phase] * 60;

  // Keep the display in sync with settings while idle.
  useEffect(() => {
    if (!running) setRemaining(settings[phase] * 60);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings.focus, settings.short, settings.long, phase]);

  const next = useCallback(() => {
    if (settings.sound) beep();
    let nextPhase: Phase = 'focus';
    if (phase === 'focus') {
      const n = done + 1;
      setDone(n);
      nextPhase = n % settings.every === 0 ? 'long' : 'short';
    }
    if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      try { new Notification(`${LABEL[phase]} done`, { body: `Time for: ${LABEL[nextPhase]}` }); } catch {}
    }
    setPhase(nextPhase);
    setRemaining(settings[nextPhase] * 60);
    endAt.current = Date.now() + settings[nextPhase] * 60 * 1000;
  }, [phase, done, settings, setDone]);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      if (!endAt.current) return;
      const left = Math.max(0, Math.round((endAt.current - Date.now()) / 1000));
      setRemaining(left);
      if (left === 0) next();
    }, 250);
    return () => clearInterval(id);
  }, [running, next]);

  useEffect(() => {
    document.title = running ? `${fmt(remaining)} · ${LABEL[phase]}` : 'Pomodoro Study Timer | StudentKit';
  }, [remaining, running, phase]);

  const start = () => {
    endAt.current = Date.now() + remaining * 1000;
    setRunning(true);
    if (typeof Notification !== 'undefined' && Notification.permission === 'default') Notification.requestPermission().catch(() => {});
  };
  const pause = () => { setRunning(false); endAt.current = null; };
  const reset = () => { pause(); setRemaining(total); };
  const switchTo = (p: Phase) => { pause(); setPhase(p); setRemaining(settings[p] * 60); };

  const setNum = (k: 'focus' | 'short' | 'long' | 'every', v: string) => {
    const n = Math.max(1, Math.min(k === 'every' ? 12 : 180, parseInt(v, 10) || 1));
    setSettings({ ...settings, [k]: n });
  };

  return (
    <div className="timer">
      <div className="tabs" role="group" aria-label="Timer mode">
        {(Object.keys(LABEL) as Phase[]).map((p) => (
          <button key={p} aria-pressed={phase === p} onClick={() => switchTo(p)}>{LABEL[p]}</button>
        ))}
      </div>
      <div className="timer-display" aria-live="polite">{fmt(remaining)}</div>
      <div className="timer-ring" aria-hidden="true"><div style={{ width: `${(1 - remaining / total) * 100}%` }} /></div>
      <div className="btn-row">
        {running ? <button className="btn" onClick={pause}>Pause</button> : <button className="btn" onClick={start}>Start</button>}
        <button className="btn btn-ghost" onClick={reset}>Reset</button>
        <button className="btn btn-ghost" onClick={() => { pause(); next(); }}>Skip →</button>
      </div>
      <p className="muted">Focus sessions completed: <strong>{done}</strong>{' '}
        {done > 0 && <button className="btn-ghost" style={{ border: 0, background: 'none', color: 'var(--primary)', cursor: 'pointer', font: 'inherit' }} onClick={() => setDone(0)}>(reset)</button>}
      </p>

      <details style={{ textAlign: 'left', marginTop: 12 }}>
        <summary style={{ cursor: 'pointer', fontWeight: 600 }}>Settings</summary>
        <div className="row" style={{ marginTop: 12 }}>
          <div><label htmlFor="pf">Focus (min)</label><input id="pf" type="number" inputMode="numeric" value={settings.focus} onChange={(e) => setNum('focus', e.target.value)} /></div>
          <div><label htmlFor="ps">Short break (min)</label><input id="ps" type="number" inputMode="numeric" value={settings.short} onChange={(e) => setNum('short', e.target.value)} /></div>
          <div><label htmlFor="pl">Long break (min)</label><input id="pl" type="number" inputMode="numeric" value={settings.long} onChange={(e) => setNum('long', e.target.value)} /></div>
          <div><label htmlFor="pe">Long break every</label><input id="pe" type="number" inputMode="numeric" value={settings.every} onChange={(e) => setNum('every', e.target.value)} /></div>
        </div>
        <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontWeight: 500 }}>
          <input type="checkbox" style={{ width: 20, minHeight: 20 }} checked={settings.sound} onChange={(e) => setSettings({ ...settings, sound: e.target.checked })} />
          Play a sound when a session ends
        </label>
      </details>
    </div>
  );
}
