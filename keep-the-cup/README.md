# 🏆 Keep the Cup

The SmallBall Soccer ladder: soccer's copy of Hold the Hill. **Not open yet.** Nothing here runs until someone sets it up by hand, and
merging it does not deploy the script (the deploy robot only knows the baseball Hill and Tournament Central).

| File | What it is |
|---|---|
| `keep-the-cup/KeepTheCup.gs` | The ladder: sign-up form, blind draw, charges, results, Discord posts, website board |
| `docs/cup/index.html` | The board page (`/cup/`, hidden from search engines and not linked; `/cup/?sample` shows made-up clubs) |
| `tools/cup-test.mjs` | Plays the rules through the real script: `node tools/cup-test.mjs` |

It is a new, smaller script and not a copy of `HoldTheHill.gs`: the ladder rules are carried over, but the sportsbook, items, Bell, Farm
and baseball game lookup are not in it. Adding one of those later means building it here.

## Same as the Hill
Reach 3 spots · a draw keeps the defender · a lost charge drops as many spots as it reached · title shots open from #1 down to #5, one spot
every 4:20 · lose a title match: down to #5 and 42 minutes' rest · lose the Cup: down to #3 · 24 hours before a rematch · defense points
10, 20, 40 … · daily points · a Revenge match after a 500-point reign.

## Different
- Win by 1, 2 or 3 goals to charge 1, 2 or 3 spots up (`MARGINS`, a guess until real scores are in).
- A blind draw sets the first ladder, then #1 and #2 play for the Cup. That match is replayed if drawn, and its loser may charge straight back.
- Clubs from the old SmallBall Football go to the bottom of the draw (`RETURNING_LAST`).
- Scores come from the form, so a charge has 3 hours (`MATCH_HOURS`) and not 1.
- No star handicap.

Every number is on the sheet's Config tab.

## Opening it
1. Make a **new** Google Sheet (never the Hill's), Extensions → Apps Script, paste in `KeepTheCup.gs`, save, reload the sheet.
2. 🏆 Keep the Cup → **Set up the tabs and form**. Send a few test forms; the Posts tab shows what Discord would have got.
3. Put the soccer channel's webhook in Config and connect the website board.
4. Clear the test rows from Players, Charges, Results, Reigns, Points and Posts, then set `LIVE` to TRUE. From here posts are real.
5. Sign-ups, then **Do the blind draw**.
6. On the site: take the `noindex` line out of `docs/cup/index.html`, add the page to `docs/assets/menus.json`, add a line to
   `RELEASE_NOTES.md`, and add the `Keep the Cup board update` commits to the data-commit list in `CLAUDE.md`.
