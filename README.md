# Lander

NBA player-props hit-rate app. Mobile-first, dark, stats only (no odds, no value bets).

## Run

```
npm install
npm run dev        # local dev
npm run build      # outputs dist/
npm run sample     # regenerate src/data/sample.json (fictional players)
```

## Deploy (Cloudflare)

Connect this repo in the Cloudflare dashboard (Workers & Pages, Create, Import a repository).

- Build command: `npm run build`
- Output directory / assets: `dist`
- `wrangler.jsonc` already serves `dist` as a single-page app.

## How the numbers work

- All stats are computed in the browser from raw game logs (`src/data/sample.json`, 20 games per player, oldest first).
- Tiers: 60/70/80/90/100% of the last 10 games. Gold = perfect over 10 or more games.
- Streaks ("run") are counted back through all available games, not a fixed window. A run as long as the data is shown with a "+".
- A line is only listed if it is at least 80% of the player's 20-game average and was cleared at least once.
- Real data must be emitted in the same shape as `sample.json`; the app won't need to change.

## Real data

```
npm run data              # fetch NBA schedule + last two seasons of player logs
npm run data -- --cached  # reuse the last download
git add public/data/live.json && git commit -m "Update data" && git push
```

- Writes `public/data/live.json`. If that file exists the app uses it, otherwise it falls back to the sample data.
- Run it from a home or office connection. ESPN public feeds are used because NBA's own feeds block cloud servers. A daily GitHub Action (.github/workflows/update-data.yml) refreshes the data.
- Includes positions, injury status and headshot URLs from ESPN. Injury status is a basic label only.

## Career records and pick slips

- `npm run career` (or the "Build career records" workflow, run by hand) writes `public/data/career.json`: career totals against each opponent, used by the "i" panel on the Players tab. Re-running only fetches players still missing.
- The daily data job also keeps `public/data/results.json` (final box scores from the last 3 weeks). Pick slips are stored on the user's device (`cs.picks`) and graded against that file. Picks lock at tip-off.

- Every player on all 30 rosters is included: rookies, injured players and low-minute players too. Each has a `next` game (tonight's slate first, then the week lookahead). Tonight only lists players whose next game is on the slate and who are not ruled out; Players, Streaks, Oddities and My Sheet cover everyone. Players flagged on Oddities but not on tonight's slate get a full page from `public/data/bench.json`, with their next game taken from the schedule lookahead in `live.json`.
- A "Bench" badge marks players who started fewer than half of their last 10 games, using the starter flag in box scores (`scripts/state/starters.json`, built up by the daily job). Where there are too few box scores it falls back to under 24 minutes (`BENCH_MINUTES` in `src/lib/stats.js`). It shows their usual role, not tonight's lineup. Tonight and Streaks have a "Usual bench" filter.
- Oddities tab: the daily job compares every box-score line with the player's previous 20 games and writes the out-of-character ones (big nights from quiet players, stinkers from stars) to `public/data/freaks.json`. The one-liners are written in `src/lib/freaks.js`. The "Regulars" view on the same tab is worked out in the browser: players with 6 or more games in their last 40 at double their average and 2 or more above it.

## Photos and badges

Off by default, because player photos and team logos need a licence before launch. The app shows a faceless grey head and plain team abbreviations. For a private demo, build with `VITE_SHOW_IMAGES=true` (in Cloudflare: Settings, Variables and Secrets, build variable) to show ESPN headshots and logos.

## Roadmap

1. Real NBA data pipeline (nightly job writing `sample.json`-shaped data)
2. Accounts and community notes (Cloudflare Workers + D1): trusted badges, moderation, reports, no DMs
3. PNG icons, then a Capacitor wrapper for iOS
4. Other US sports

## Data loading
Runtime data lives in `public/data/` and is fetched by the browser, not bundled: `live.json` (and the tiny `bench.json`) load before the app starts; `career.json`, `freaks.json` and `results.json` load only when the "i" panel, Oddities or My Sheet needs them. `scripts/state/starters.json` is job state and is not served. See `src/lib/data.js`.

## Launch notes
- ESPN lists the All-Star Game and Rising Stars as regular season with made-up opponents. `parseGamelog` drops any game whose opponent is not one of the 30 NBA teams (`NBA_TEAMS` in `scripts/lib/espn.mjs`).
- Link preview and icons are in `public/` (`og.png`, `icon-*.png`, `apple-touch-icon.png`); the meta tags in `index.html` use the full site address, so update them if the domain changes.
- Terms and Privacy live at `#/legal/terms` and `#/legal/privacy` (`src/pages/LegalPage.jsx`). Have them reviewed before a wide public launch.
