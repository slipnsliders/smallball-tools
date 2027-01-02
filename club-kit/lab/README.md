# 🧪 Lab pieces (phone kit only)

Code being tried out before anyone decides to ship it. `scripts/build-mobile.py` puts these files into the **phone** script, at the
`/*@@PHONE_LAB@@*/` lines in `club-kit/extension/kit.js` and `trainer-bridge.js`. The computer kit and the iPad script never get them, and on a phone they do
nothing unless the Lab is on (`?sbx_lab=1`). They run inside kit.js, so they can use its functions, and they plug in through `labX`.

- `cages.js` + `cages-bridge.js`: 🎯 Cages train only their skill. The first is the switch, the second holds the other swings back.
- `goals.js`: 🎯 the TP budget for phones. Skill goals on the man card, and a club board.
- `soccer-drills.js`: ⚽ the stations in soccer's Standard Trainer (Shooting line, Dribble box, Passing circle, 1-on-1). Not inside kit.js: `build-mobile.py` puts it straight into the phone and iPad scripts, on soccer's page only, behind the same Lab switch. Waiting on two things before it goes out for everyone: balls and men wandering off a station, and Benton's call on which skills each station trains. The layout around it (`soccer-st.js`) and the lineup builder are in `club-kit/extension/` now.
