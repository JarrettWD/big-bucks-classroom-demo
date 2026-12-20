// The investor quiz, before the plan picker. The answers go in the address, so a refresh keeps them.

import { Link, useLocation, useNavigate } from 'react-router-dom';
import { DEMO_TEXT } from './demoText';
import { PLANS, settingsFrom, withSettings } from './plans';
import { isDone, QUESTIONS, quizFrom, suggest, withAnswer } from './quiz';
import './demo.css';

export default function QuizScreen() {
  const { search } = useLocation();
  const quiz = quizFrom(search);
  const settings = settingsFrom(search);
  const navigate = useNavigate();
  const plan = PLANS.find((p) => p.id === suggest(quiz));
  return (
    <main className="welcome">
      <section className="welcome__card" aria-labelledby="h-quiz" data-tour="quiz">
        <h1 id="h-quiz" className="welcome__title">
          {DEMO_TEXT.quizTitle}
        </h1>
        <p className="welcome__body">{DEMO_TEXT.quizIntro}</p>
        {QUESTIONS.map((q, i) => (
          <fieldset key={q.ask} className="quiz__q">
            <legend>
              {i + 1}. {q.ask}
            </legend>
            {q.answers.map((answer, n) => (
              <label key={answer} className="quiz__answer">
                <input
                  type="radio"
                  name={`q${i}`}
                  checked={quiz[i] === String(n)}
                  onChange={() =>
                    void navigate(
                      withSettings('/quiz', { ...settings, quiz: withAnswer(quiz, i, n) }),
                      { replace: true },
                    )
                  }
                />
                <span>{answer}</span>
              </label>
            ))}
          </fieldset>
        ))}
        <div role="status">
          {plan && (
            <div className="quiz__result">
              <p className="welcome__body">
                Your answers sound like{' '}
                <strong>
                  {plan.name} ({plan.risk})
                </strong>
                . {DEMO_TEXT.quizAnyPlan}
              </p>
              <p className="welcome__note">{DEMO_TEXT.notAdvice}</p>
            </div>
          )}
        </div>
        <div className="welcome__go">
          {isDone(quiz) && (
            <Link className="go" to={withSettings('/plans', settings)}>
              {DEMO_TEXT.seePlans}
            </Link>
          )}
          <Link
            className="go go--soft"
            to={withSettings('/plans', { ...settings, quiz: undefined })}
          >
            {DEMO_TEXT.skipQuiz}
          </Link>
        </div>
      </section>
    </main>
  );
}
