// "Updating…": while figures are being checked, they're hidden rather than shown
// wrong. Calm, never alarming.

import type { ReactNode } from 'react';
import './Updating.css';

export function Updating({ updating, children }: { updating: boolean; children: ReactNode }) {
  if (!updating) return <>{children}</>;
  return (
    <div className="updating" role="status">
      <strong>Updating…</strong>
      <span>Your numbers are being double-checked. They'll be back soon.</span>
    </div>
  );
}
