# Demo data

**Placeholder, replaced in Milestone 2.**

Everything here is made up: the class, the three students, every price and every date
(the years 2100–2101 are invented on purpose). It is not market data and not financial
advice. Money is always integer cents.

Only `src/demo/demoData.ts` reads these files. Screens ask for data by read name
(`demoRead('balances', …)`) and never know this layout, so Milestone 2 can change it.

| File                            | What it holds                                         |
| ------------------------------- | ----------------------------------------------------- |
| `class.json`                    | The class name and its students (look, view, features) |
| `funds.json`                    | The three funds: big, tech, canada                    |
| `glossary.json`                 | The words behind every **?**                          |
| `days/0001/market.json`         | Day 1's shared reads: today, rates, last market day   |
| `days/0001/students/<id>.json`  | Day 1's reads for one student, keyed by read name     |

Days are numbered (`0001`), never named by date.
