// Basic and detailed modes: one button at the bottom of Home. In the demo the choice is
// kept only while the page is open (the demo summary), never saved.

import { useKid } from '../KidShell';
import { TEXT } from './learnText';
import './Learn.css';

export function ModeSwitch() {
  const { summary } = useKid();
  if (!summary.features.viewmodes) return null;
  const basic = summary.viewMode === 'basic';
  const go = () => {
    summary.setViewMode(basic ? 'detailed' : 'basic');
    window.scrollTo(0, 0);
  };
  return (
    <section className="mode" aria-label="How Home looks">
      <button type="button" className="btn btn--soft" onClick={go}>
        {basic ? TEXT.moreDetail : TEXT.simpler}
      </button>
      {!basic && <p className="muted mode__note">{TEXT.simplerNote}</p>}
    </section>
  );
}
