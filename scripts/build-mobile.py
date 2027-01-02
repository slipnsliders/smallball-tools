#!/usr/bin/env python3
"""Builds the phone and iPad editions of the Club Kit from the computer kit's source, so every update lands in both.

    python3 scripts/build-mobile.py           write club-kit/phone/… and club-kit/ipad/…
    python3 scripts/build-mobile.py --check   only report whether they're up to date (exit 1 if not)

Never edit the two .user.js files by hand: change the source in club-kit/extension/ and run this.

What makes each edition different lives in two places:
  1. EDITIONS below: which extra files each one carries (iPad gets Rotate Bench) and its header text.
  2. kit.js itself: `MOBILE` (phone) and `TABLET` (iPad) are true in these builds. MOBILE_KEEP is the
     list of features the phone keeps (small screen, so it's a curated list); TABLET_OFF is what the iPad
     leaves out (things that need the computer extension). Layout tweaks check MOBILE / TABLET there too.
"""
import json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EXT = os.path.join(ROOT, "club-kit", "extension")
RAW = "https://raw.githubusercontent.com/slipnsliders/smallball-tools/main/downloads/"

LAB_MARK = "  /*@@PHONE_LAB@@*/\n"

EDITIONS = {
    "phone": {
        "out": "club-kit/phone/SmallBall-Club-Kit.user.js",
        "name": "SmallBall Club Kit (phone)",
        "namespace": "slipnsliders.smallball",
        "description": "The big picture on your phone: club cards with stars, tier, TP and train times, records and streaks, quick tabs, a one-tap Play button, your Hold the Hill card and tournament matches. Read-only: it never plays, trains or saves for you. Updates itself.",
        "file": "SmallBall-Club-Kit.user.js",
        "flag": "const SBX_MOBILE = true;",
        "lab": {"kit.js": ["cages.js", "goals.js"], "trainer-bridge.js": ["cages-bridge.js"]},
        "note": "",
        # run in this order, like the computer kit's manifest
        "parts": ["freeze.js", "FLAG", "clipboard-core.js", "clipboard-help.js", "kit.js", "builder.js", "lineup-all.js", "trainer-bridge.js", "watchspeed.js", "easywatch.js", "ballcam.js", "dugout.js", "fireworks.js", "balltrail.js", "playlog.js"],
    },
    "ipad": {
        "out": "club-kit/ipad/SmallBall-Club-Kit-iPad.user.js",
        "name": "SmallBall Club Kit (iPad)",
        "namespace": "slipnsliders.smallball.ipad",
        "description": "The full SmallBall Club Kit for iPad Safari: dashboard, stadium records, season games, squad views, box scores, your Hold the Hill card, tournament cards and Rotate Bench. Read-only: it never plays, trains or saves for you. Updates itself.",
        "file": "SmallBall-Club-Kit-iPad.user.js",
        "flag": "const SBX_TABLET = true;",
        "note": "// First built for rgbartley and The Usual Suspects (TUS). Round 'em up.\n",
        "parts": ["freeze.js", "FLAG", "clipboard-core.js", "clipboard-help.js", "kit.js", "rotate.js", "builder.js", "lineup-all.js", "trainer-bridge.js", "gc-bridge.js", "watchspeed.js", "easywatch.js", "ballcam.js", "dugout.js", "fireworks.js", "balltrail.js", "playlog.js"],
    },
}


# the same soccer files the computer kit runs, in the order they need each other (skins before cast and goals)
SOCCER = ("look", "skins-art", "skins", "cast", "goals", "speed", "logos", "leagues", "cup", "lineup", "st")


def read(name):
    with open(os.path.join(EXT, name), encoding="utf-8") as f:
        return f.read()


def version():
    with open(os.path.join(EXT, "manifest.json"), encoding="utf-8") as f:
        return json.load(f)["version"]


def build(ed, v):
    e = EDITIONS[ed]
    head = (
        "// ==UserScript==\n"
        f"// @name         {e['name']}\n"
        f"// @namespace    {e['namespace']}\n"
        f"// @version      {v}\n"
        f"// @description  {e['description']}\n"
        "// @match        https://play.smallball.com/*\n"
        "// @run-at       document-idle\n"
        "// @inject-into  page\n"
        "// @grant        none\n"
        "// @noframes\n"
        f"// @updateURL    {RAW}{e['file']}\n"
        f"// @downloadURL  {RAW}{e['file']}\n"
        "// ==/UserScript==\n"
        + e["note"]
    )
    # ⚽ On SmallBall Soccer's page only sport.js (the ⚾/⚽ flip button) and the soccer-*.js files run. Everything else is for baseball and stays in the block below.
    # 🧪 Phone and iPad Lab only (?sbx_lab=1): the stations in soccer's Standard Trainer.
    soc = "".join(open(os.path.join(ROOT, "club-kit", "lab", f), encoding="utf-8").read() + "\n" for f in ("soccer-drills.js",))
    lab = 'if ((() => { try { const q = /[?&#]sbx_lab=([01])\\b/.exec(location.href); if (q) localStorage.setItem("sbx-lab", q[1]); return /^\\/soccer(?:\\/|$)/.test(location.pathname) && localStorage.getItem("sbx-lab") === "1"; } catch (_) { return false; } })()) {\n' + soc + "}\n"
    body = [read("sport.js")] + [read(f"soccer-{n}.js") + "\n" for n in SOCCER] + [lab, "if (!/^\\/soccer(?:\\/|$)/.test(location.pathname)) {\n"]
    for p in e["parts"]:
        if p == "FLAG":
            body.append(e["flag"] + "\n")
            continue
        src = read(p)
        if p == "kit.js":
            m = re.search(r'const KIT_VERSION = "([^"]+)";', src)
            if not m:
                sys.exit("kit.js: KIT_VERSION not found")
            if m.group(1) != v:
                sys.exit(f"kit.js says KIT_VERSION {m.group(1)} but manifest.json says {v}: bump both")
        # 🧪 Lab pieces: the phone script only, and only on with the Lab (see club-kit/lab/README.md)
        if p in ("kit.js", "trainer-bridge.js"):
            if src.count(LAB_MARK) != 1:
                sys.exit(f"{p}: the PHONE_LAB line is missing")
            lab = ""
            for n in e.get("lab", {}).get(p, []):
                with open(os.path.join(ROOT, "club-kit", "lab", n), encoding="utf-8") as f:
                    lab += f.read()
            src = src.replace(LAB_MARK, lab)
        body.append(src if src.endswith("\n") else src + "\n")
    return head + "".join(body) + "}\n"


# 🏟 SmallBall Skins: the computer kit's skins.js as its own small userscript for phones and iPads. It has to run at
# document-start on the game player (before the park picture loads), which the kit itself (document-idle) can't.
SKINS_OUT = "club-kit/skins/SmallBall-Skins.user.js"


def build_skins(v):
    return (
        "// ==UserScript==\n"
        "// @name         SmallBall Skins (phone and iPad)\n"
        "// @namespace    slipnsliders.smallball.skins\n"
        f"// @version      {v}\n"
        "// @description  Shows the stadium skins you picked in the Club Kit (🏟 Skins) in SmallBall's game player, and brings the living ones to life. Goes with the phone or iPad Club Kit. Nothing is sent anywhere.\n"
        "// @match        https://play.smallball.com/training*\n"
        "// @run-at       document-start\n"
        "// @inject-into  page\n"
        "// @grant        none\n"
        f"// @updateURL    {RAW}SmallBall-Skins.user.js\n"
        f"// @downloadURL  {RAW}SmallBall-Skins.user.js\n"
        "// ==/UserScript==\n"
        + read("skins.js") + "\n" + read("livepark.js")   # 🐬 living parks need the same early start
    )


def main():
    check = "--check" in sys.argv
    v = version()
    stale = []
    for ed, e in list(EDITIONS.items()) + [("skins", {"out": SKINS_OUT})]:
        out = os.path.join(ROOT, e["out"])
        new = build_skins(v) if ed == "skins" else build(ed, v)
        try:
            with open(out, encoding="utf-8") as f:
                old = f.read()
        except FileNotFoundError:
            old = ""
        if old == new:
            print(f"  {ed}: up to date ({v})")
            continue
        stale.append(ed)
        if check:
            print(f"  {ed}: OUT OF DATE (run python3 scripts/build-mobile.py)")
        else:
            os.makedirs(os.path.dirname(out), exist_ok=True)
            with open(out, "w", encoding="utf-8") as f:
                f.write(new)
            print(f"  {ed}: built {e['out']} ({v})")
    if check and stale:
        sys.exit(1)


if __name__ == "__main__":
    main()
