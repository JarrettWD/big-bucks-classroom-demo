// The DEMO banner: on every screen, with no way to close it. Tapping it opens the
// welcome screen.

import { Link } from 'react-router-dom';
import { DEMO_TEXT } from './demoText';
import './demo.css';

export function DemoBanner() {
  return (
    <Link
      to="/"
      className="demo-banner"
      aria-label={`${DEMO_TEXT.banner}. ${DEMO_TEXT.bannerHint}`}
    >
      {DEMO_TEXT.banner}
    </Link>
  );
}
