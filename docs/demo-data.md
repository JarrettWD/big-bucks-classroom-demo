# Demo data

Notes on the files in `public/demo-data/`. They're kept here because everything in `public/` is served
on the live site.

Everything in them is made up: the class, the students, every price and every date (the years
2115 to 2125 are invented on purpose). It is not market data and not financial advice. Money is
always integer cents.

The figures come from a money engine run privately for a class of 25 over ten made-up years. The
files are generated: don't edit them by hand. `src/demo/rebuild.ts` turns them back into the
answers the screens ask for, and `src/demo/demoFiles.test.ts` checks them.

Days are numbers: day 1 is the class's first day, and day 3654 the last.

| File                         | What it holds                                                       |
| ---------------------------- | ------------------------------------------------------------------- |
| `class.json`                 | The class name and the six students you can pick (look, features)   |
| `funds.json`                 | The three funds: big, tech, canada                                  |
| `glossary.json`              | The words behind every **?**                                        |
| `market.json`                | The snapshot days, and what every student shares: rates, close days |
| `prices.json`                | Every daily close, and the big-move notes                           |
| `students/<id>/series.json`  | One figure per day: savings, GICs, each fund, money moved           |
| `students/<id>/history.json` | Activity lines, trades and monthly statements                       |
| `students/<id>/yNN.json`     | Year NN's weekly snapshots (daily for 8 weeks in Year 6)            |
| `class-home.json`            | The class average and typical mix, and the six students' totals     |
| `class-days.json`            | Every student's total and mix, for the teacher view                 |
| `class-summary.json`         | All 25 students at each month's end: badges, sales and points       |
| `class-board.json`           | The patience board, month by month                                  |
| `class-results.json`         | For the reveal only: the top 5 by money, and the replay's totals    |
| `reveal.json`                | The real years, loaded only by the reveal screen                    |
