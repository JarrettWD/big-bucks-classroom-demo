// The Big Bucks Classroom logo, all drawn (logoPaths.ts), so it looks the same before any font loads.
// Colours and sizes come from docs/logo-and-tips-for-6.1.md.

import { ANTLERS, ANTLERS_SMALL, BIG_BUCKS, CLASSROOM, DOLLAR, DOLLAR_SMALL } from './logoPaths';

const PURPLE = '#4B32C3';
const GOLD = '#F5C842';
const ON_WHITE = { tile: '#5B3FD6', mark: GOLD, arrow: '#FFFFFF', name: PURPLE, room: '#A87B00' };
/** Reversed, for purple backgrounds. */
const ON_PURPLE = { tile: GOLD, mark: PURPLE, arrow: PURPLE, name: '#FFFFFF', room: GOLD };
/** On the gold bar, where gold letters wouldn't show. */
const ON_GOLD = { ...ON_WHITE, room: PURPLE };

/** The square icon. The simple one, for small sizes, has no arrow and fewer points. */
function Mark({ simple, c }: { simple?: boolean; c: typeof ON_WHITE }) {
  return (
    <>
      <rect width="120" height="120" rx="28" fill={c.tile} />
      {!simple && (
        <g opacity="0.28" stroke={c.arrow} strokeLinecap="round" strokeLinejoin="round">
          <path d="M18 92L44 70L60 80L92 44" fill="none" strokeWidth="7" />
          <path d="M103 33L98 50L86 38Z" fill={c.arrow} strokeWidth="2" />
        </g>
      )}
      <path
        d={simple ? ANTLERS_SMALL : ANTLERS}
        fill="none"
        stroke={c.mark}
        strokeWidth={simple ? 6 : 5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d={simple ? DOLLAR_SMALL : DOLLAR} fill={c.mark} />
    </>
  );
}

/** The whole logo: the icon with "Big Bucks" and "CLASSROOM" beside it. */
export function Logo({ on = 'white', className }: { on?: 'white' | 'purple'; className?: string }) {
  const c = on === 'white' ? ON_WHITE : ON_PURPLE;
  return (
    <svg className={className} viewBox="0 0 334 112" role="img" aria-label="Big Bucks Classroom">
      <g transform="scale(0.93333)">
        <Mark c={c} />
      </g>
      <g transform="translate(136 20)">
        <path d={BIG_BUCKS} fill={c.name} />
        <path d={CLASSROOM} fill={c.room} />
      </g>
    </svg>
  );
}

/** The top bar's: smaller, and only the icon on a phone. The bar's link says the name. */
export function SmallLogo() {
  return (
    <span className="small-logo" aria-hidden="true">
      <svg className="small-logo__icon" viewBox="0 0 120 120">
        <Mark simple c={ON_GOLD} />
      </svg>
      <svg className="small-logo__name" viewBox="0 0 198 72">
        <path d={BIG_BUCKS} fill={ON_GOLD.name} />
        <path d={CLASSROOM} fill={ON_GOLD.room} />
      </svg>
    </span>
  );
}
