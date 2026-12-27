# 🧪 Lab pieces (phone kit only)

Code being tried out before anyone decides to ship it. `scripts/build-mobile.py` puts these files into the **phone** script, at the
`/*@@PHONE_LAB@@*/` line in `club-kit/extension/kit.js`. The computer kit and the iPad script never get them, and on a phone they do
nothing unless the Lab is on (`?sbx_lab=1`). They run inside kit.js, so they can use its functions, and they plug in through `labX`.

- `goals.js`: 🎯 the TP budget for phones. Skill goals on the man card, and a club board.
