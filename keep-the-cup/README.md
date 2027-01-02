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
- Signing up again swaps your club or its name and keeps your spot, like the Hill.
- No star handicap.

Every number is on the sheet's Config tab.

## How a charge is played
SmallBall Soccer matches start the moment one owner presses the button; nobody has to accept. An exhibition is open to any two clubs, a
BigLeague match only to clubs with the same stars, and both count here. The score is told when the showing ends. The **first** match between
the two clubs after the charge counts.

**Don't open before the match file exists** (Benton, Jan 1: "we need auto reporting"). Charges settle by themselves from `docs/soccer/matches.json`
(Config `MATCH_FILE`), made by the soccer match catcher. The form is the backup, and the record beats a typed score. Shape (only matches whose showing is over, numbers only):
`{"v":1,"checked":"<time of the last good read>","matches":[[match, home club, away club, home goals, away goals, "big" or "exhibition", "<show_from>", "<show_until>", "<button pressed>"], …]}`

## Opening it
1. Make a **new** Google Sheet (never the Hill's), Extensions → Apps Script, paste in `KeepTheCup.gs`, save, reload the sheet.
2. 🏆 Keep the Cup → **Set up the tabs and form**. **Try it with a real match** makes a pretend charge between two real clubs; play it and the Results tab fills in. The Posts tab shows what Discord would have got.
3. Put the soccer channel's webhook in Config and connect the website board.
4. 🏆 menu → **Clear the rehearsal**, then set `LIVE` to TRUE. From here posts are real.
5. The first sign-up posts the season announcement by itself (`announce_`; draw time = Config `DRAW_TIME`). Collect sign-ups, then **Do the blind draw**.
6. On the site: take the `noindex` line out of `docs/cup/index.html`, add the page to `docs/assets/menus.json`, add a line to
   `RELEASE_NOTES.md`, and add the `Keep the Cup board update` commits to the data-commit list in `CLAUDE.md`.
