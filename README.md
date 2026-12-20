# Big Bucks Classroom (demo)

An early, front-end-only demo for grades 7–9 classrooms. The class, students and prices are
all made up. Prices are illustrative, not actual market data. Nothing here is financial advice.

- Live demo: https://jarrettwd.github.io/big-bucks-classroom-demo/
- Run it on your computer: `npm install`, then `npm run dev`, then open
  http://127.0.0.1:5173/big-bucks-classroom-demo/

## How it fits together

- Every screen reads data through one function, `demoRead` in `src/demo/demoData.ts`.
  It answers from the made-up JSON in `public/demo-data/`, the money engine's own figures
  (see the README there).
- The three plans, whose data each shows, and the addresses are in `src/demo/plans.ts`. A student
  screen's address has the plan and the class clock's day: `/kid/graphs?plan=balanced&day=1908`.
- The quiz and which plan its answers suggest are in `src/demo/quiz.ts`. The answers, hold or sell,
  and the patience board's switch are in the address too, so a refresh keeps them.
- The clock can't pass Year 6, Month 3, day 21 until hold or sell is chosen: `clockStop` in
  `src/demo/plans.ts`.
- The class's averages, mixes, points and results are worked out when the data is made.
  `src/demo/classData.ts` only looks up the day.
- The teacher view is in `src/teacher/`, with its discussion questions in `questions.ts`.
- The reveal (`src/kid/reveal/`) is the only screen that loads `reveal.json`, the only file with
  real years in it.
- The walkthrough's labels (`data-tour`) are listed in `src/demo/tour.ts`.
- The class clock's steps are in `src/demo/clock.ts`, and the teaching moments, one list for every
  feature that needs them, in `src/demo/moments.ts`.
- Students see "Year 3, Month 4, day 12", never a date. All of that is in `src/lib/classTime.ts`,
  and tests fail if a month's name or a calendar year shows anywhere.
- Fund ids and names are in one place: `src/demo/fundIds.ts`.
- The DEMO banner and welcome-screen wording are in one place: `src/demo/demoText.ts`.

## Checks

| Command             | What it does                                                  |
| ------------------- | ------------------------------------------------------------- |
| `npm run lint`      | ESLint and Prettier                                           |
| `npm test`          | Unit tests (Vitest), including the fund and family word scan |
| `npm run build`     | Type-check and build                                          |
| `npm run test:e2e`  | The journeys, the tour labels, and layout at six sizes        |

Git hooks (turn them on once with `git config core.hooksPath .githooks`):

- before each commit: a GitHub noreply email, and none of the names in your private list
  (`C:\dev\private\names.txt`, never copied into this repo);
- before each push: every commit uses a GitHub noreply email.

## Deploying

GitHub Pages deploys only when started by hand, and only a `main` commit that passed CI:
Actions → Deploy to GitHub Pages → Run workflow.

Avatars: see `public/avatars/ATTRIBUTION.md`.

## Copyright

© 2026 Jarrett Deschamps. All rights reserved. This is a demo; the code and content may not be reused without permission.
