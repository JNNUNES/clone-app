'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { backend, type Snapshot } from './backend';
import { EVENT } from './changes';

/** null enquanto carrega. `error` preenchido quando a leitura falha. */
export function useDb() {
  const [state, setState] = useState<(Snapshot & { error?: string }) | null>(null);
  const latest = useRef(0);
  const load = useCallback(() => {
    const n = ++latest.current;
    backend.load((s) => { if (n === latest.current) setState(s); }).then(
      (s) => { if (n === latest.current) setState(s); },
      (e: Error) => { if (n === latest.current) setState((old) => ({ ...(old ?? { db: null as never, actor: null }), error: e.message })); },
    );
  }, []);
  useEffect(() => {
    load();
    window.addEventListener(EVENT, load);
    window.addEventListener('storage', load);
    return () => { window.removeEventListener(EVENT, load); window.removeEventListener('storage', load); };
  }, [load]);
  return state;
}
