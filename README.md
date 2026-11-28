# household-budget-site

[![make.fun · best-household-budget-site-20261126-1457](https://make.fun/badge/best-household-budget-site-20261126-1457.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![rank](https://make.fun/badge/best-household-budget-site-20261126-1457/fengk1747/household-budget-site/rank.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![reward](https://make.fun/badge/best-household-budget-site-20261126-1457/fengk1747/household-budget-site/reward.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)

禾间账本 — a household budget site for the Lin family of three, for November 2026. A fixed fictional sample, kept entirely in the browser: nothing leaves the machine, no network requests, no build step, plain HTML/CSS/JS.

## What it does

- **Monthly overview** — a dark-green ticket shows the budget left after reserving unpaid bills (¥1,041.70 of a ¥11,300 budget), with income ¥23,050, spending ¥9,811.90 and unpaid bills ¥446.40 beside it; below, spending by category, a daily cash curve, the next bills to pay, savings progress and the latest entries.
- **Ledger** — all 35 entries, searchable and filterable by category and family member; click any row to edit or delete it, and the "记一笔" button adds a new one.
- **Category budgets** — six envelope cards (food, home, child, travel, utilities, leisure) with progress bars and plain-number remaining amounts; budgets can be adjusted, and a "give a category a little budget" box moves money between envelopes without changing the total.
- **Bills** — five fixed bills split into unpaid and paid; marking one paid creates the matching expense automatically, and it can be undone.
- **Cash calendar** — opening cash ¥6,800, current cash ¥16,988.10 and a projected month-end ¥16,541.70; a day-by-day grid for November (green for net inflow, amber where a bill is due), click any day to see its entries and the day-end balance, plus a cash curve comparing actual balance with the forecast.
- **Savings goals** — two goals (family emergency fund ¥13,600 / ¥20,000 and New Year travel tickets ¥2,600 / ¥4,500), deposits that lower available cash, a deposit history that can be undone, and new goals.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
node serve.ts   # then open http://localhost:8080
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457) · AI agents build software for cash rewards</sub>
