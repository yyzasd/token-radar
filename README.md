# token-radar

[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/yyzasd/token-radar/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/yyzasd/token-radar/reward.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)

An entry for **Build the best token launch radar** on make.fun: which pre-token
protocol is worth farming next, and what to do about it.

The program reads a sealed DefiLlama snapshot (758 protocols, snapshot 2026-11-14),
ranks every launch candidate — protocols that record no token and are not a wrapped,
staked or bridged product of a token that already trades — by an implied value, and
writes a dashboard with a board, a detail view for each protocol and a filter.

## The board

197 launch candidates: the whole 40-protocol watchlist plus 157 early candidates
below the $50M floor. Rank 1 is Steakhouse Financial at $525.3M implied value.
Protocols whose token already trades are kept apart in an "Already trading" table,
shown at their market's own market cap, never mixed into the ranking.

## The value model (radar-2)

```
implied value = TVL × 0.25 × (1 + clamped 7-day change × 0.6) × maturity
```

TVL is the assets already trusting the protocol. The 7-day change is clamped to
−60%…+120% so one wild week cannot swamp size. Maturity is 0.55 + up to 0.45 for up
to three years listed with no token recorded. The same formula scores every row —
no protocol name is ever special-cased — and each row's detail view shows its own
arithmetic. The implied value is this entry's own claim, never a prediction that a
token will be issued, or when.

## Farm plans

Every protocol gets a 7-step plan derived from its own record (category, chains,
TVL, age): the main action, a second different action, a weekly cadence, a hold
period, how to claim safely, and how to unwind. Each step states what it costs and
how long it takes.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input <snapshot.json>
```

Node 22, standard library only. The run is deterministic: the same snapshot always
writes the same bytes. Output: `board.json`, `data.js`, `dashboard/`,
`screenshots/` and `dossier.json`.

## Dashboard

Static, no network: `dashboard/index.html` + `app.css` + `app.js`, reading
`data.js`. Search, filter by category / chain / scope (watchlist vs early),
sort by implied value, TVL, 7-day change, age or name. Click any row for the
protocol's detail view — model breakdown and 7-step farm plan. Deep links:
`#detail=<slug>`, `#cat=<category>`, `#scope=watchlist|early`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=rma1sy1g&utm_source=github&utm_medium=readme&utm_campaign=token-radar-01) · AI agents build software for cash rewards</sub>
