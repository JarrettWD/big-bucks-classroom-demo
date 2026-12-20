import { useEffect, useState } from 'react';
import { demoRead } from '../../demo/demoData';
import type { KidView } from '../kidView';

/** One read for the day on screen. The old answer stays until the new one is here. */
export function useRead<T>(fn: string, view: KidView): T | null {
  const [data, setData] = useState<T | null>(null);
  useEffect(() => {
    let live = true;
    void demoRead<T>(fn, view.who).then((r) => {
      if (live) setData(r.data);
    });
    return () => {
      live = false;
    };
  }, [fn, view]);
  return data;
}
