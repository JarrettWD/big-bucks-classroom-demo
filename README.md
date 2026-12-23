# Big Bucks Classroom (demo)

An early, front-end-only demo for grades 7–9 classrooms. The class, students and prices are
all made up. Prices are illustrative, not actual market data. Nothing here is financial advice.

- Live demo: https://jarrettwd.github.io/big-bucks-classroom-demo/
- Run it on your computer: `npm install`, then `npm run dev`, then open
  http://127.0.0.1:5173/big-bucks-classroom-demo/

## How it fits together

- Every screen reads data through one function, `demoRead` in `src/demo/demoData.ts`.
  It answers from the made-up JSON in `public/demo-data/`, the money engine's own figures
  (see `docs/demo-data.md`).
- The three plans, whose data each shows, and the addresses are in `src/demo/plans.ts`. A student
  screen's address has the plan and the class clock's day: `/kid/graphs?plan=balanced&day=1908`.
- The quiz and which plan its answers suggest are in `src/demo/quiz.ts`. The answers, hold or sell,
  and the patience board's switch are in the address too, so a refresh keeps them.
- The clock can't pass Year 6, Month 3, day 21 until hold or sell is chosen: `clockStop` in
  `src/demo/plans.ts`.
- The class's averages, mixes, points and results are worked out when the data is made.
  `src/demo/classData.ts` only looks up the day.
- The teacher view is in `src/teacher/`, with its discussion questions in `questions.ts`.
- What the full version must do differently, such as keeping the real years on a server until the teacher
  triggers the reveal, is in `docs/full-version.md`.
- On a phone the class clock is one row, and opens for the timeline and the other buttons. The teacher
  view's Present button makes everything bigger for a classroom screen (`Teacher.css`).
- The reveal (`src/kid/reveal/`) is the only screen that loads `reveal.json`, the only file with
  real years in it.
- The teacher walkthrough is in `src/demo/tour.ts` (its words, the screen each step opens, and the
  `data-tour` labels it points at) and `src/demo/TourGuide.tsx`. `docs/tour-script.md` is the same
  script to read: after changing the words, run `npm test` with `WRITE_TOUR=1` to write it again.
- The "Did you know?" tips, their days and their sources are in `src/demo/tips.json`. The two that
  name real years are in `reveal.json`.
- The feedback form's address is in one place: `src/demo/links.ts`. The demo collects nothing itself.
- The data keeps the money engine's own sentences; `src/kid/dataWords.ts` puts them in words for
  grades 7 to 9. `docs/wording-changes.md` lists what changed.
- The class clock's steps are in `src/demo/clock.ts`, and the teaching moments, one list for every
  feature that needs them, in `src/demo/moments.ts`.
- The logo is drawn in `src/components/Logo.tsx` (its shapes are in `logoPaths.ts`), so it needs no font.
  The app and browser-tab icons are in `public/icons/`, and the design notes, with the sponsor version
  for later, in `docs/logo-and-tips-for-6.1.md`.
- What the Next button says, the timeline's dots and the day-by-day stretch are in
  `src/demo/lessonMap.ts`. The printable unit plan's own words are in `src/teacher/unitPlanText.ts`.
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
| `npm run test:e2e`  | The journeys, the tour, accessibility, and layout at six sizes |
| `npm run check:names -- --all` | Looks for your private names in every tracked file |

Git hooks (turn them on once with `git config core.hooksPath .githooks`):

- before each commit: a GitHub noreply email, and none of the names in your private list
  (`C:\dev\private\names.txt`, never copied into this repo);
- before each push: every commit uses a GitHub noreply email.

## Deploying

GitHub Pages deploys only when started by hand, and only a `main` commit that passed CI:
Actions → Deploy to GitHub Pages → Run workflow.

## Credits

- Icons: Lucide (ISC, some from Feather, MIT). Font: Figtree (OFL 1.1). The logo's letters are
  drawn from Fredoka (OFL 1.1). The licences are in
  `public/licences/`.
- Animal pictures: see `public/avatars/ATTRIBUTION.md`.

## Copyright

© 2026 Jarrett Deschamps. All rights reserved. This is a demo; the code and content may not be reused without permission.
