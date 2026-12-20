// The patience board: the top 5 by nickname and points, and how far off you are. Off until the
// teacher switches it on. The points are worked out with the data; money never counts.

import type { Board } from '../../demo/classData';
import { DEMO_TEXT } from '../../demo/demoText';
import { useKidView } from '../kidView';
import { useRead } from './useRead';

/** "You're tied for 1st with 15 others." */
// eslint-disable-next-line react-refresh/only-export-components
export function standing({ place, tied, points, short }: Board): string {
  const tens = place % 100 > 10 && place % 100 < 14;
  const th = `${place}${(!tens && ['', 'st', 'nd', 'rd'][place % 10]) || 'th'}`;
  const where = tied
    ? `You're tied for ${th} with ${tied} ${tied === 1 ? 'other' : 'others'}.`
    : `You're in ${th} place.`;
  return `You: ${points} pts. ${where}${short > 0 ? ` ${short} more to reach the top 5.` : ''}`;
}

export function PatienceBoard() {
  const view = useKidView();
  const board = useRead<Board>('patience_board', view);
  const id = view.who.p_account_id;
  // Their own row is always there, after the top ones if it isn't one of them.
  const rows = board && [
    ...board.top,
    ...(board.top.some((t) => t.id === id)
      ? []
      : [{ id, nickname: board.nickname, points: board.points, place: board.place }]),
  ];
  return (
    <section className="card board" aria-labelledby="h-board" data-tour="patience-board">
      <h2 id="h-board" className="card__title">
        {DEMO_TEXT.boardTitle}
      </h2>
      {!board || !rows ? (
        <p className="muted">{DEMO_TEXT.boardEmpty}</p>
      ) : board.top[0].points === 0 ? (
        <p className="muted">Nobody has points yet. {DEMO_TEXT.boardEmpty}</p>
      ) : (
        <>
          <ol className="board__list">
            {rows.map((t) => (
              <li
                key={t.id}
                className={t.id === id ? 'board__row board__row--me' : 'board__row'}
                // The list's own numbers would be wrong after a gap or a tie.
                value={t.place}
              >
                <span className="board__place">{t.place}</span>
                <span className="board__name">
                  {t.nickname}
                  {t.id === id && ' (you)'}
                </span>
                <strong>{t.points}</strong>
              </li>
            ))}
          </ol>
          <p className="board__you">{standing(board)}</p>
        </>
      )}
      <p className="muted">{DEMO_TEXT.boardCool}</p>
      <details className="board__how">
        <summary>{DEMO_TEXT.boardHow}</summary>
        <ul>
          {DEMO_TEXT.boardRules.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
        <p>{DEMO_TEXT.boardMoney}</p>
      </details>
    </section>
  );
}
