'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { backend, type Snapshot } from './backend';
import { EVENT } from './changes';
import type { Db, Stats } from './store';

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

/** Numeros da administracao; relidos quando os dados mudam. */
export function useStats(db: Db) {
  const [state, setState] = useState<{ stats?: Stats; error?: string }>({});
  useEffect(() => {
    let on = true;
    backend.stats().then((stats) => { if (on) setState({ stats }); }, (e: Error) => { if (on) setState({ error: e.message }); });
    return () => { on = false; };
  }, [db]);
  return state;
}
