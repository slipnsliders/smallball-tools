# 🏆 Keep the Cup

The SmallBall Soccer ladder: soccer's copy of Hold the Hill. **Live since Jan 1, 2027.** Merging does not deploy the script (the deploy
robot only knows the baseball Hill and Tournament Central): see "Updating it".

| File | What it is |
|---|---|
| `keep-the-cup/KeepTheCup.gs` | The ladder: sign-up form, blind draw, charges, results, Discord posts, website board |
| `docs/cup/index.html` | The board page (`/cup/`; `/cup/?sample` shows made-up clubs) |
| `docs/cup/tap.js` | Sign up, charge, report and Revenge in one tap: on the board page and in the alerts app |
| `discord-bot/worker.js` | `/cup`, the Discord buttons (`cupButton`), the one-tap route (`cupWeb`) and connecting the sheet (`cupSetup`) |
| `tools/cup-test.mjs` | Plays the rules through the real script: `node tools/cup-test.mjs` |
| `tools/cup-bot-test.mjs` | The bot, the real script and the page together: `node tools/cup-bot-test.mjs` |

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

## Discord and one tap
The bot checks who it is (Discord's account, or the SB Alerts email sign-in) and hands the request to the sheet's web app (`doPost`), which
runs the same functions as the form. Somebody who joined in Discord has `discord:<ID>` as their Email. **Link my email** in Discord gives a
code that the website takes, and then Discord, the form and the website are the same club (`WebEmail`, or `DiscordID`).

To connect it: Deploy → New deployment → Web app (Execute as: Me, access: Anyone), then 🏆 menu → **Connect the Discord bot** (web app address +
the shared key from the tournament sheet), then **Post the Discord buttons**. The bot keeps the address; `/cup` appears by itself.

## Updating it
Paste the newest `KeepTheCup.gs` over the old code and save. Then Deploy → Manage deployments → pencil → Version: **New version** → Deploy, or the
Discord buttons keep running the old code.

## Opening it
1. Make a **new** Google Sheet (never the Hill's), Extensions → Apps Script, paste in `KeepTheCup.gs`, save, reload the sheet.
2. 🏆 Keep the Cup → **Set up the tabs and form**. **Try it with a real match** makes a pretend charge between two real clubs; play it and the Results tab fills in. The Posts tab shows what Discord would have got.
3. Put the soccer channel's webhook in Config and connect the website board.
4. 🏆 menu → **Clear the rehearsal**, then set `LIVE` to TRUE. From here posts are real.
5. The first sign-up posts the season announcement by itself (`announce_`; draw time = Config `DRAW_TIME`). Collect sign-ups, then **Do the blind draw**.
6. Connect the Discord bot and post its buttons (above).
