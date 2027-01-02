// 🎨 Keep the Cup's pictures and GIFs, from the real script (tools/cup-world.mjs) through the real bot to real PNGs.
// Run: node tools/cup-art-test.mjs [folder to save the pictures in]
import fs from "node:fs"; import path from "node:path"; import assert from "node:assert"; import { fileURLToPath } from "node:url"; import { world, ladder } from "./cup-world.mjs";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), save = process.argv[2], file = (f) => fs.readFileSync(path.join(root, "discord-bot/art", f)), ab = (b) => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const { default: W } = await import("../discord-bot/worker.js"), C = await import("../discord-bot/art/cup.mjs"); let n = 0; const ok = (m) => { n++; console.log("✓ " + m); };
const kv = new Map(), pics = new Map(), asked = [], logo = ab(file("swing.png")), env = { SHARED_SECRET: "key",
  LOGOS: { get: async (k, t) => { asked.push(k); const v = kv.get(k); return v == null ? null : t === "arrayBuffer" ? v : String(v); }, put: async (k, v) => { kv.set(k, v); } }, CLIPVIDS: { head: async (k) => pics.get(k) || null, put: async (k, v) => { pics.set(k, v); } },
  ART_FILES: { wasm: ab(file("resvg.wasm")), slab: ab(file("AlfaSlabOne-Regular.ttf")), cond: ab(file("BarlowCondensed-ExtraBold.ttf")) } };
kv.set("soc:index", JSON.stringify({ 1000: 5, 1002: 6 })); kv.set("soc:img:1000", logo); kv.set("soc:img:1002", ab(file("stance.png"))); kv.set("index", JSON.stringify({ 1001: 7 })); kv.set("img:1001", logo);
const ask = async (art, secret = "key") => { const r = await W.fetch(new Request("https://b.test/cup/art", { method: "POST", body: JSON.stringify({ secret, art }) }), env, { waitUntil() {} }); return { status: r.status, ...(await r.json()) }; };
const draw = async (name, art) => { const r = await ask(art); assert.equal(r.status, 200); assert.ok(r.ok); const key = "art/" + r.pics.at(-1).split("/").pop(), png = Buffer.from(pics.get(key)); assert.equal(png.readUInt32BE(0), 0x89504e47); assert.equal(png.readUInt32BE(16), 900); if (save) fs.writeFileSync(path.join(save, name + ".png"), png); return r; };
const gif = (r) => (/penalty-(\w+)\.gif/.exec(r.pics[0]) || [])[1] || "";

assert.equal((await ask({ k: "charge" }, "no")).status, 403); assert.equal((await ask({ k: "nope" })).status, 400); assert.equal((await ask(null)).status, 400); ok("only the ladder's own sheet can ask, and only for pictures we have");

// A season with every kind of ending, through the real script
const names = ["Nutmeg", "OffsideOtis", "CornerKicker", "BigBoot", "CleanSheetPete", "Wingback", "StoppageTim", "Sweeper"]; let L = ladder(names);
const posted = (X) => X.rows("Posts").filter((p) => p.Art).map((p) => JSON.parse(p.Art)), last = (X) => posted(X).at(-1), seen = {};
const step = async (name, X, f) => { f(); const a = last(X); seen[a.how || a.k + a.type] = 1; const r = await draw(name, a); return { a, r, g: gif(r) }; };
let o = posted(L); assert.deepEqual([o[0].k, o[0].type], ["charge", "Final"]); assert.equal(gif(await draw("1-opening", o[0])), "charge"); assert.equal(o[1].how, "first"); assert.equal(gif(await draw("2-first-cup", o[1])), "takes");
let q = await step("3-charge", L, () => L.charge("BigBoot", "OffsideOtis")); assert.equal(q.g, ""); assert.equal(q.r.pics.length, 1); assert.deepEqual([q.a.need, q.a.ch.rank, q.a.df.rank], [2, 3, 1]);
q = await step("4-climb", L, () => { L.report("BigBoot", 3, 1); L.go(0.5); L.tick(); }); assert.deepEqual([q.a.how, q.a.from[0], q.a.ch.rank, q.a.df.rank, q.g], ["climb", 3, 1, 2, ""]);
q = await step("5-not-enough", L, () => L.play("StoppageTim", "CleanSheetPete", 1, 0)); assert.equal(q.a.how, "short");
q = await step("6-stopped", L, () => L.play("Sweeper", "Wingback", 0, 2)); assert.equal(q.a.how, "keep");
q = await step("7-draw", L, () => L.play("CornerKicker", "OffsideOtis", 1, 1)); assert.equal(q.a.how, "draw"); ok("a charge up the ladder: a picture with the score and who moved, and no GIF");
q = await step("8-cup-charge", L, () => L.charge("BigBoot", L.TOP)); assert.equal(q.g, "charge"); const id = q.a.id;
q = await step("9-cup-stays", L, () => { L.report("BigBoot", 1, 2); L.go(0.5); L.tick(); }); assert.deepEqual([q.a.how, q.g, q.a.id, q.a.defs, q.a.pts], ["holds", "holds", id, 1, 10]);
q = await step("10-new-holder", L, () => L.play(L.spots()[1], L.TOP, 2, 0)); assert.deepEqual([q.a.how, q.g], ["takes", "takes"]);
L = ladder(names); L.cfg("REVENGE_POINTS", 5); L.play("OffsideOtis", L.TOP, 0, 1); L.go(20); L.play(L.spots()[1], L.TOP, 2, 0); q = await step("11-revenge", L, () => L.revenge("Nutmeg")); assert.equal(q.g, "charge"); assert.equal(q.a.need, 3);
q = await step("12-revenge-won", L, () => { L.report("Nutmeg", 4, 1); L.go(0.5); L.tick(); }); assert.deepEqual([q.a.how, q.g], ["back", "takes"]);
L = world(); L.join("A", 1000); L.join("B", 1001); q = await step("13-replay", L, () => { L.report("A", 1, 1, 9); L.report("B", 1, 1, 9); }); assert.deepEqual([q.a.how, q.g], ["replay", ""]); ok("a match for the Cup: the picture, and a GIF that ends the way the match did");

// the daily ladder and the awards
L = ladder(names); const at = (X) => posted(X).filter((a) => a.k === "ladder").length, had = at(L); L.at("2027-01-12T15:00:00Z"); L.tick(); assert.equal(at(L), had, "8 AM is too early"); L.at("2027-01-12T17:00:00Z"); L.tick(); L.tick(); assert.equal(at(L), had + 1);
await draw("14-ladder", last(L)); L.at("2027-01-13T17:00:00Z"); L.tick(); assert.equal(at(L), had + 1, "nothing changed: no post"); L.play("Sweeper", "StoppageTim", 1, 0); L.at("2027-01-14T17:00:00Z"); L.tick(); assert.equal(at(L), had + 2); L.cfg("LADDER_HOUR", 24); L.play("CornerKicker", "OffsideOtis", 1, 0); L.at("2027-01-15T18:00:00Z"); L.tick(); assert.equal(at(L), had + 2);
L.at("2027-02-07T07:10:00Z"); L.tick(); assert.equal(last(L).k, "awards"); await draw("15-awards", last(L)); ok("the whole ladder once a day, only when something changed, and the season's awards");

// what reaches Discord
L = ladder(names); L.cfg("LIVE", "TRUE"); L.cfg("DISCORD_WEBHOOK_URL", "https://hook.test/main"); L.props.BOT_SECRET = "key"; L.charge("OffsideOtis", L.TOP); assert.match(L.sent.at(-1).content, /CHARGE FOR THE CUP/); assert.equal(L.sent.at(-1).embeds, undefined, "the bot is down: the words go out alone");
L.art = { ok: true, color: 1, pics: ["https://x.test/a.gif", "https://x.test/b.png", "javascript:x"] }; L.charge("BigBoot", "CornerKicker"); assert.deepEqual(L.sent.at(-1).embeds.map((e) => e.image.url), ["https://x.test/a.gif", "https://x.test/b.png"]); assert.equal(L.rows("Posts").at(-1).Status, "Sent");
L.art = null; L.at("2027-01-12T17:00:00Z"); L.tick(); assert.ok(L.sent.some((m) => /The ladder today[^]*\*\*#1\*\*/.test(m.content)), "no picture: the top five in words");
L = ladder(names); L.sheets.Posts.rows.forEach((r) => r.splice(5)); delete L.props.COLUMNS; L.charge("BigBoot", "CornerKicker"); assert.equal(L.sheets.Posts.rows[0].at(-1), "Art"); assert.equal(last(L).k, "charge"); ok("Discord gets the GIF and the picture, or just the words if the bot can't draw; an older sheet gets the new column by itself");

// logos and privacy
assert.ok(asked.includes("soc:img:1000")); assert.ok(!asked.some((k) => /^(img:|cc:\d|index$)/.test(k)), "never a baseball club's logo or look"); L = ladder(); L.join("Jane Doe", 1500, { [L.G.K.Q.CLUB]: "Zed FC" }); L.charge("Jane Doe", "H"); assert.doesNotMatch(JSON.stringify(posted(L)), /@|Doe|owner/);
for (const g of C.GAGS) for (const x of ["charge", "takes", "holds"]) { const f = path.join(root, "docs/assets/cup", g + "-" + x + ".gif"); assert.ok(fs.statSync(f).size < 4e6, f); }
ok("soccer logos only, first names only, and every GIF is on the website"); console.log(`All ${n} checks passed.`);
