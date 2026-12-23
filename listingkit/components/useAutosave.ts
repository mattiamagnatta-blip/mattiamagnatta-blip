"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Saves a value shortly after it stops changing. Saves run one at a time and in order.
 * `markSaved` says a value is already stored, so it won't be sent again.
 */
export function useAutosave<T>(value: T, enabled: boolean, save: (value: T) => Promise<void>) {
  const [saved, setSaved] = useState<{ value: T }>({ value });
  const [failed, setFailed] = useState<{ value: T } | null>(null);
  const [attempt, setAttempt] = useState(0);
  const chain = useRef(Promise.resolve());
  const saveRef = useRef(save);
  useEffect(() => { saveRef.current = save; });

  const pending = enabled && !Object.is(value, saved.value);

  useEffect(() => {
    if (!pending) return;
    let current = true;
    const timer = setTimeout(() => {
      chain.current = chain.current.then(async () => {
        if (!current) return;
        try {
          await saveRef.current(value);
          setSaved({ value });
          setFailed(null);
        } catch (err) {
          console.error(err);
          setFailed({ value });
        }
      });
    }, 800);
    return () => { current = false; clearTimeout(timer); };
  }, [value, pending, attempt]);

  const status = !pending ? "saved" : failed && Object.is(failed.value, value) ? "failed" : "saving";
  const markSaved = useCallback((v: T) => { setSaved({ value: v }); setFailed(null); }, []);
  const retry = useCallback(() => { setFailed(null); setAttempt((n) => n + 1); }, []);
  return { status, markSaved, retry } as const;
}
