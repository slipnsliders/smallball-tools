// 🎛 Control room: the real bot (discord-bot/worker.js) with pretend storage. Checks who can sign in, that a browser's token only reads the
// short lists, and that nothing private or writable leaks out. Nothing real is touched. Run from the repo root: node tools/control-room-test.mjs
let clock = Date.parse("2026-12-26T12:00:00Z"); Date.now = () => clock;
const { default: BOT } = await import("../discord-bot/worker.js");
let fails = 0; const ok = (c, w) => { console.log((c ? "✅ " : "❌ ") + w); if (!c) fails++; };
const S = new Map(), KV = { get: async (k) => S.has(k) ? S.get(k).v : null, put: async (k, v, o) => { S.set(k, { v, m: o && o.metadata, ttl: o && o.expirationTtl }); }, delete: async (k) => { S.delete(k); },
  list: async ({ prefix = "" } = {}) => ({ keys: [...S].filter(([k]) => k.startsWith(prefix)).map(([name, x]) => ({ name, metadata: x.m })), list_complete: true }) };
globalThis.fetch = async (u) => { throw new Error("unexpected fetch " + u); };
const env = { CLANS: KV, SHARED_SECRET: "the-key" }, cx = { waitUntil() {} };
const ask = async (path, b, ip = "1.1.1.1") => { const r = await BOT.fetch(new Request("https://bot.test" + path, { method: "POST", headers: { "cf-connecting-ip": ip }, body: JSON.stringify(b) }), env, cx); return Object.assign(await r.json(), { status: r.status }); };
const C = (b, ip) => ask("/control", b, ip);

ok((await C({ do: "login", key: "nope" })).status === 403 && (await C({ do: "login" })).status === 403, "a wrong or missing key is refused");
ok((await BOT.fetch(new Request("https://bot.test/control"), env, cx)).status === 405, "nothing to see with a plain visit");
for (let i = 0; i < 25; i++) await C({ do: "login", key: "x" + i }, "9.9.9.9"); ok(/Too many/.test((await C({ do: "login", key: "y" }, "9.9.9.9")).error), "guessing is cut off after 20 tries");
{ const e2 = { CLANS: KV }, r = await BOT.fetch(new Request("https://bot.test/control", { method: "POST", body: '{"do":"login"}' }), e2, cx); ok(r.status === 403, "no key set on the bot: nobody gets in"); }
const a = await C({ do: "login", key: "the-key" }), T = a.token; ok(a.ok && /^[0-9a-f]{64}$/.test(T), "the right key gives this browser a token");
ok(![...S].some(([k, x]) => (k + x.v).includes(T) || (k + x.v).includes("the-key")), "neither the token nor the key is written down, only a hash");
ok([...S].find(([k]) => k.startsWith("control:dev:"))[1].ttl === 90 * 86400, "a token runs out 90 days after the last visit");
for (const t of ["", "0".repeat(64), "the-key", T.toUpperCase(), { a: 1 }]) if ((await C({ do: "read", what: "cards", token: t })).status !== 403) ok(false, "a made-up token got in");
ok((await C({ do: "read", what: "cards" })).gone === 1, "no token: asked to sign in again");
for (const w of ["constructor", "__proto__", "toString", "all", ""]) if ((await C({ do: "read", what: w, token: T })).status !== 400) ok(false, "an unknown list answered: " + w);

// the token is no use on the real admin routes
for (const [p, b] of [["/cards/fix", { do: "tkall" }], ["/cards/fix", { do: "tkgive", club: 1, what: "x" }], ["/vault", { do: "all" }], ["/vault", { do: "clear", tid: 1 }], ["/feedback", { do: "all" }], ["/history", { do: "all" }], ["/timeline", { do: "all" }], ["/clans/admin", { do: "list" }], ["/featured/admin", { do: "list" }]]) { const r = await ask(p, Object.assign({ key: T, token: T }, b)); if (r.status !== 403) ok(false, p + " " + b.do + " took the token: " + JSON.stringify(r).slice(0, 80)); }
ok(true, "the token was tried on nine admin calls");

// fill the storage the way the real routes do, then read each list
let r = await ask("/cards/fix", { key: "the-key", do: "tkgive", src: "tour", club: "1125", clubName: "Test Club", what: "Homerun Stadium", why: "Champion's prize", tour: "Test Cup", slug: "test-cup", tid: "77" }); const code = r.list[0].code;
r = await ask("/cards/fix", { key: "the-key", do: "tkgive", src: "tour", club: "1400", clubName: "Other", what: "Name Changer", why: "Runner-up prize", tour: "Test Cup", slug: "test-cup" });
r = await C({ do: "read", what: "cards", token: T }); ok(r.ok && r.list.length === 2 && r.list.every((x) => x.s === "wait"), "two prizes out, both waiting for an answer"); ok(!JSON.stringify(r).includes(code), "prize link codes never leave");
await ask("/prize", { c: code, do: "take", to: "555" }); r = await C({ do: "read", what: "cards", token: T }); const x = r.list.find((y) => y.club === "1125"); ok(x.s === "send" && x.to === "555" && x.tid === "77" && x.since === clock, "once they pick a club it's one to send, to that club");
await ask("/cards/fix", { key: "the-key", do: "tksent", id: "t-test-cup-1125-championsprize" }); r = await C({ do: "read", what: "cards", token: T }); ok(r.list.find((y) => y.club === "1125").s === "sent", "sent: off the list");
await ask("/vault", { key: "the-key", do: "hold", tid: "9", on: 1 }); await ask("/vault", { key: "the-key", do: "to", tid: "8", who: "Somebody Real" }); await ask("/vault", { key: "the-key", do: "mark", keys: ["tour|test-cup|3|Semifinalist prize"], s: "paid" });
r = await C({ do: "read", what: "vault", token: T }); ok(r.hold.join() === "9" && r.named.join() === "8" && r.paid.length === 1 && !JSON.stringify(r).includes("Somebody"), "the Vault gives ticket numbers, no names");
await KV.put("cardfix", JSON.stringify([{ id: "a", set: "OW", at: 5, email: "x@y.z" }, { id: "b", set: "DT", at: 6 }, { id: "c", set: "OW", at: 1, done: 9 }])); r = await C({ do: "read", what: "changes", token: T }); ok(r.cards === 1 && r.dt === 1 && r.since === 5 && !JSON.stringify(r).includes("x@y.z"), "card changes and trainer suggestions, counts only");
await KV.put("fb:r:1", "{}", { metadata: { st: "new", ty: "bug", at: 7, n: "Someone" } }); await KV.put("fb:r:2", "{}", { metadata: { st: "look", ty: "idea", w: 1, at: 8 } }); r = await C({ do: "read", what: "feedback", token: T }); ok(r.fresh === 1 && r.ty.bug === 1 && r.reply === 1 && r.all === 2 && r.since === 7 && !JSON.stringify(r).includes("Someone"), "feedback counts");
await KV.put("tl:n:1", "{}", { metadata: { st: "new" } }); await KV.put("tl:n:2", "{}", { metadata: { st: "ok", dn: 1 } }); await KV.put("tl:n:3", "{}", { metadata: { st: "ok" } }); r = await C({ do: "read", what: "timeline", token: T }); ok(r.fresh === 1 && r.down === 1, "timeline counts");
await KV.put("hist:n:1", '{"st":"new","at":1}'); await KV.put("hist:n:2", '{"st":"ok","at":1}'); ok((await C({ do: "read", what: "history", token: T })).fresh === 1, "history counts");
await KV.put("clanapps", '[{"id":"1","state":"pending"},{"id":"2","state":"ok"}]'); await KV.put("clanfeedback", '[{"id":"1"},{"id":"2","done":5}]'); r = await C({ do: "read", what: "clans", token: T }); ok(r.apps === 1 && r.notes === 1, "clan counts");
r = await C({ do: "read", what: "featured", token: T }); ok(r.ok && r.fresh === 0 && r.check === 0, "featured events answer with nothing listed");
r = await C({ do: "read", what: "watch", token: T }); ok(r.ok && r.on === false, "stream alerts: off");
r = await C({ do: "read", what: "pulls", token: T }); ok(r.ok && r.list.length === 0, "pulled prizes: none");
ok((await C({ do: "read", what: "desk", token: T })).desk === null, "no email numbers yet: says so");
ok((await C({ do: "desk", secret: "no", n: { readers: 1 } })).status === 403 && (await C({ do: "desk", token: T, n: { readers: 1 } })).status === 403, "only Tournament Central can send email numbers");
await C({ do: "desk", secret: "the-key", n: { readers: 18, app7: 9, push: 11, mail: 1900, who: "x@y.z" } }); r = await C({ do: "read", what: "desk", token: T }); ok(r.desk.readers === 18 && r.desk.mail === 1900 && !("who" in r.desk), "email numbers come through, numbers only");
// Done and Tomorrow
r = await C({ do: "marks", token: T, set: { send: { sig: "abc", until: 0 }, "bad key!": { sig: "x" } } }); ok(r.marks.send.sig === "abc" && Object.keys(r.marks).length === 1, "Done is saved for every device");
const b = (await C({ do: "login", key: "the-key" })).token; ok((await C({ do: "marks", token: b })).marks.send, "a second device sees it"); ok(!(await C({ do: "marks", token: b, set: { send: null } })).marks.send, "Undo takes it off");
clock += 8 * 864e5; const n0 = JSON.parse([...S].find(([k]) => k.startsWith("control:dev:"))[1].v).at; await C({ do: "marks", token: T }); ok(JSON.parse([...S].find(([k]) => k.startsWith("control:dev:"))[1].v).at > n0, "still in use: the 90 days start over");
await C({ do: "out", token: T }); ok((await C({ do: "marks", token: T })).gone === 1 && (await C({ do: "marks", token: b })).ok, "signing out ends this browser only");
const c = (await C({ do: "login", key: "the-key" })).token; await C({ do: "out", all: 1, token: c }); ok((await C({ do: "marks", token: b })).gone === 1 && (await C({ do: "marks", token: c })).gone === 1, "sign out everywhere ends them all");
console.log(fails ? "\n" + fails + " problem(s)" : "\nAll good."); process.exit(fails ? 1 : 0);
