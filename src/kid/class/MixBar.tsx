// How money is split between savings, GICs and funds: a bar, and the same in words.

import type { Mix } from '../../demo/classData';
import { OPTION } from '../../lib/colours';
import './ClassCards.css';

const PARTS = [
  ['Savings', OPTION.savings],
  ['GICs', OPTION.gic],
  ['Funds', OPTION.big],
] as const;

export function MixBar({ mix, label }: { mix: Mix; label?: string }) {
  const parts = PARTS.map(([name, colour], i) => ({ name, colour, pct: mix[i] })).filter(
    (p) => p.pct > 0,
  );
  return (
    <div className="mixbar">
      <div className="mixbar__bar" aria-hidden="true">
        {parts.map((p) => (
          <span key={p.name} style={{ flexGrow: p.pct, background: p.colour }} />
        ))}
      </div>
      <p className="mixbar__words">
        {label && `${label}: `}
        {parts.map((p, i) => (
          <span key={p.name}>
            {i > 0 && ' · '}
            <span className="mixbar__part">
              {p.name} {p.pct}%
            </span>
          </span>
        ))}
      </p>
    </div>
  );
}
