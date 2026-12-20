// The patience board: the top 5 by nickname and points, and how far off you are. Off until the
// teacher switches it on. The points are worked out with the data; money never counts.

import type { Board } from '../../demo/classData';
import { DEMO_TEXT } from '../../demo/demoText';
import { useKidView } from '../kidView';
import { useRead } from './useRead';

export function PatienceBoard() {
  const view = useKidView();
  const board = useRead<Board>('patience_board', view);
  return (
    <section className="card board" aria-labelledby="h-board" data-tour="patience-board">
      <h2 id="h-board" className="card__title">
        {DEMO_TEXT.boardTitle}
      </h2>
      {!board ? (
        <p className="muted">{DEMO_TEXT.boardEmpty}</p>
      ) : board.top[0].points === 0 ? (
        <p className="muted">Nobody has points yet. {DEMO_TEXT.boardEmpty}</p>
      ) : (
        <>
          <ol className="board__list">
            {board.top.map((t) => {
              const me = t.id === view.who.p_account_id;
              return (
                <li key={t.id} className={me ? 'board__row board__row--me' : 'board__row'}>
                  <span className="board__place">{t.place}</span>
                  <span className="board__name">
                    {t.nickname}
                    {me && ' (you)'}
                  </span>
                  <strong>{t.points}</strong>
                </li>
              );
            })}
          </ol>
          {board.alsoTied > 0 && (
            <p className="muted">and {board.alsoTied} more tied for the last spot</p>
          )}
          <p className="board__you">
            {board.short > 0
              ? `You: ${board.points} pts, ${board.short} more to reach the top 5.`
              : `You: ${board.points} pts. You're in the top 5!`}
          </p>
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
