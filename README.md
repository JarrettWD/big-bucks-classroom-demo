# Big Bucks Classroom (demo)

An early, front-end-only demo for grades 7–9 classrooms. The class, students and prices are
all made up. Prices are illustrative, not actual market data. Nothing here is financial advice.

- Live demo: https://jarrettwd.github.io/big-bucks-classroom-demo/
- Run it on your computer: `npm install`, then `npm run dev`, then open
  http://127.0.0.1:5173/big-bucks-classroom-demo/

## How it fits together

- Every screen reads data through one function, `demoRead` in `src/demo/demoData.ts`.
  Today it answers from the made-up JSON in `public/demo-data/` (placeholder data,
  replaced in Milestone 2).
- Fund ids and names are in one place: `src/demo/fundIds.ts`.
- The DEMO banner and welcome-screen wording are in one place: `src/demo/demoText.ts`.

## Checks

| Command             | What it does                                                  |
| ------------------- | ------------------------------------------------------------- |
| `npm run lint`      | ESLint and Prettier                                           |
| `npm test`          | Unit tests (Vitest), including the fund and family word scan |
| `npm run build`     | Type-check and build                                          |
| `npm run test:e2e`  | Layout tests at six screen sizes, normal and large text       |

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
