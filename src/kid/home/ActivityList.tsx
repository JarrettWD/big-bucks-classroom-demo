// The student's history lines, used on Home (the last 5) and on the "See all" page. Tap
// a line to open "How was this calculated?": the working the data carries on the line
// (interest, dividends, GIC interest, fund buys and sales, a GIC broken early, a penalty).
// Nothing is worked out here. (Asking the teacher about a line comes in a later milestone.)

import { useEffect, useId, useState } from 'react';
import { Icon } from '../../components/Icon';
import { demoRead } from '../../demo/demoData';
import { formatDay } from '../../lib/classTime';
import { useKid } from '../KidShell';
import { TEXT as LEARN } from '../learn/learnText';
import '../learn/Learn.css';
import { describeActivity, isCloseFix, noteOf, type ActivityRow } from './activityText';

/** Lines whose note is the working ("$100.00 × 5.0% × 12/12 = $5.00"). */
const WORKING_KINDS = new Set([
  'interest',
  'gic_interest',
  'dividend',
  'fund_buy',
  'fund_sell',
  'gic_break',
  'penalty',
]);

const INTEREST = new Set(['interest', 'gic_interest']);

export function ActivityList({ rows }: { rows: ActivityRow[] }) {
  const { view, summary } = useKid();
  // Why the student sold, on each sale line (their own words, when they wrote any).
  const [why, setWhy] = useState<Map<number, string>>(new Map());
  const reflections = Boolean(summary.features.reflection);
  useEffect(() => {
    if (!reflections) return;
    let live = true;
    void demoRead<{ request_id: number; text: string }[]>('kid_reflections', view.who).then(
      ({ data }) => {
        if (live && data) setWhy(new Map(data.map((x) => [x.request_id, x.text])));
      },
    );
    return () => {
      live = false;
    };
  }, [view, reflections]);
  const [open, setOpen] = useState<string | null>(null);
  const id = useId();

  if (rows.length === 0)
    return <p className="muted">Nothing here yet. Your activity starts with your first deposit.</p>;
  return (
    <ul className="activity">
      {rows.map((r) => {
        const line = describeActivity(r);
        const working = WORKING_KINDS.has(r.kind) || isCloseFix(r) ? noteOf(r) : null;
        const isOpen = open === line.key;
        const panel = `${id}-${line.key}`;
        const text = (
          <>
            <span className="activity__icon" aria-hidden="true">
              <Icon name={line.icon} />
            </span>
            <span className="activity__text">
              <span className="activity__title">{line.title}</span>
              {line.detail && <span className="activity__detail">{line.detail}</span>}
              {r.request_id !== null && why.get(r.request_id) && (
                <span className="activity__detail why">
                  {LEARN.whyISold} {why.get(r.request_id)}
                </span>
              )}
              <span className="activity__date">{formatDay(line.day)}</span>
            </span>
            {line.amount && <span className="activity__amount">{line.amount}</span>}
          </>
        );
        return (
          <li key={line.key} className="activity__item">
            {working ? (
              <button
                type="button"
                className={`activity__row activity__row--${line.tone}`}
                aria-expanded={isOpen}
                aria-controls={panel}
                onClick={() => setOpen(isOpen ? null : line.key)}
              >
                {text}
              </button>
            ) : (
              <div className={`activity__row activity__row--${line.tone}`}>{text}</div>
            )}
            {isOpen && working && (
              <div id={panel} className="activity__more">
                <div className="working">
                  <h3 className="working__title">How was this calculated?</h3>
                  <p className="working__text">{working}</p>
                  {INTEREST.has(r.kind) && <p className="muted">{LEARN.rounding}</p>}
                </div>
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
