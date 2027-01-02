// The real keep-the-cup/KeepTheCup.gs in a made-up Google sheet, with a clock, form, Discord and GitHub we control.
// Used by tools/cup-test.mjs (the rules) and tools/cup-bot-test.mjs (the bot and the page).
import fs from "node:fs"; import vm from "node:vm"; import path from "node:path"; import assert from "node:assert"; import crypto from "node:crypto"; import { fileURLToPath } from "node:url";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), code = fs.readFileSync(path.join(root, "keep-the-cup/KeepTheCup.gs"), "utf8");

// Sheets turns typed text into numbers and dates unless it starts with ' . The fake does too, so a lost score or ID shows up here.
const sheetVal = (v) => { if (typeof v !== "string" || v === "") return v; if (v[0] === "'") return v.slice(1); if (/^=/.test(v)) return "#ERROR!"; if (/^\d+$/.test(v)) return Number(v); if (/^\d{1,2}-\d{1,2}$/.test(v)) return "a date"; return v; };
const tz = (d, zone, o) => Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: zone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", weekday: "short", ...o }).formatToParts(d).map((p) => [p.type, p.value]));

export const code_ = code;
export function world() {
  const W = { arts: [], art: null, t: Date.parse("2027-01-05T18:00:00Z"), sheets: {}, props: {}, sent: [], gh: [], mail: [], answer: 204, choices: [], alerts: [] };
  class D extends Date { constructor(...a) { a.length ? super(...a) : super(W.t); } static now() { return W.t; } }
  const sheet = (n) => { const rows = []; return W.sheets[n] = { rows, getName: () => n, setFrozenRows() {}, appendRow: (r) => rows.push(r.map(sheetVal)), getDataRange: () => ({ getValues: () => rows.map((r) => [...r]) }),
    getLastRow: () => rows.length, getRange: (r, c, h) => ({ clearContent: () => rows.splice(r - 1, h),  setValues: (v) => v.forEach((x, i) => { rows[r - 1 + i] = x.map(sheetVal); }), setValue: (v) => { rows[r - 1][c - 1] = sheetVal(v); }, getValue: () => rows[r - 1][c - 1] }) }; };
  const ss = { getSheetByName: (n) => W.sheets[n] || null, insertSheet: sheet, setSpreadsheetTimeZone() {}, getId: () => "ss" };
  const items = [], mk = () => { const o = { title: "" }, p = new Proxy(o, { get: (_, k) => k === "getTitle" ? () => o.title : (v) => { if (k === "setTitle") o.title = v; if (k === "setChoiceValues" && o.title === "Who are you charging?") { assert.equal(new Set(v).size, v.length, "no repeated choices"); W.choices = v; } return p; } }); items.push(p); return p; };
  const form = new Proxy({}, { get: (_, k) => k === "getId" ? () => "form1" : k === "getPublishedUrl" ? () => "https://forms.test/cup" : k === "getItems" ? () => items : /^add/.test(k) ? mk : () => {} });
  const any = new Proxy(function () {}, { get: () => any, apply: () => any });
  const G = vm.createContext({ console, Date: D, SpreadsheetApp: { getActive: () => ss, getUi: () => ({ alert: (m) => W.alerts.push(m) }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => W.props[k] ?? null, setProperty: (k, v) => { assert.ok(Buffer.byteLength(v) <= 9000); W.props[k] = v; }, deleteProperty: (k) => { delete W.props[k]; } }) },
    LockService: { getScriptLock: () => ({ waitLock() { assert.ok(!W.locked, "never locks twice"); W.locked = true; }, releaseLock() { W.locked = false; } }) },
    MailApp: { sendEmail: (...a) => W.mail.push(a) }, ScriptApp: { getProjectTriggers: () => [], newTrigger: () => any },
    FormApp: { create: () => form, openById: () => form, createTextValidation: () => any, PageNavigationType: {}, EmailCollectionType: {}, DestinationType: {}, ItemType: {} },
    ContentService: { MimeType: {}, createTextOutput: (t) => ({ setMimeType: () => t }) },
    UrlFetchApp: { fetch: (u, o) => { if (u === "https://matches.test/") return { getResponseCode: () => W.file ? 200 : 404, getContentText: () => typeof W.file === "string" ? W.file : JSON.stringify(W.file) }; const b = o.payload && JSON.parse(o.payload); if (/\/cup\/art$/.test(u)) { W.arts.push(b.art); return { getResponseCode: () => (W.art ? 200 : 500), getContentText: () => JSON.stringify(W.art || { ok: false }) }; } if (/api\.github/.test(u)) { if (o.method === "put") W.gh.push({ u, b: JSON.parse(Buffer.from(b.content, "base64")) }); return { getResponseCode: () => (o.method === "put" ? 200 : 404), getContentText: () => "{}" }; } if (W.answer < 300) W.sent.push({ u, ...b }); return { getResponseCode: () => W.answer }; } },
    Utilities: { DigestAlgorithm: {}, Charset: {}, computeDigest: (_, t) => crypto.createHash("md5").update(t).digest(), base64Encode: (x) => Buffer.from(x).toString("base64"),
      formatDate: (d, z, f) => { const p = tz(d, z); return f === "H" ? String(Number(p.hour)) : f === "yyyy-MM-dd" ? `${p.year}-${p.month}-${p.day}` : `${p.weekday} ${p.month}/${p.day} ${p.hour}:${p.minute}`; },
      parseDate: (s, z) => { const m = s.match(/\d+/g).map(Number), g = Date.UTC(m[0], m[1] - 1, m[2], m[3] || 0, m[4] || 0), p = tz(new Date(g), z); return new D(2 * g - Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute)); } } });
  vm.runInContext(code + "\nthis.K={ACT,Q,TOP_CHOICE};", G);
  W.G = G; G.setup(); W.sheets.Config.rows.find((r) => r[0] === "MATCH_FILE")[1] = "OFF"; W.sheets.Config.rows.find((r) => r[0] === "MATCH_HOURS")[1] = 3;   // form only, unless a test turns the file on
  const { ACT, Q, TOP_CHOICE } = G.K, mailOf = (n) => n.toLowerCase() + "@x.test", rows = (n) => { const [h, ...r] = W.sheets[n].rows; return r.map((x) => Object.fromEntries(h.map((k, i) => [k, x[i]]))); };
  W.bot = (o) => JSON.parse(G.doPost({ postData: { contents: JSON.stringify({ secret: "key", ...o }) } }));
  W.dc = (id, action, o = {}) => W.bot({ user: { id, username: "user" + id.slice(-2), global_name: o.as }, action, ...o }); W.web = (email, action, o = {}) => W.bot({ via: "web", email, action, ...o });
  Object.assign(W, { rows, mailOf, TOP: TOP_CHOICE,
    cfg: (k, v) => { W.sheets.Config.rows.find((r) => r[0] === k)[1] = v; },
    go: (h) => { W.t += h * 3600e3; }, at: (s) => { W.t = Date.parse(s); }, tick: () => G.cupTick(),
    join: (n, no, o = {}) => G.submit_(mailOf(n), { [Q.ACTION]: ACT.JOIN, [Q.DISCORD]: n, [Q.OWNER]: n + " owner", [Q.CLUB]: n + " FC", [Q.CLUB_NO]: String(no), [Q.RETURNING]: "No, it's new", ...o }),
    charge: (a, b) => { const to = b === TOP_CHOICE ? b : W.choices.find((c) => c.includes(" · " + b + " · ")) || b; return G.submit_(mailOf(a), { [Q.ACTION]: ACT.CHARGE, [Q.OPPONENT]: to }); },
    no: 500, report: (a, my, their, no) => G.submit_(mailOf(a), { [Q.ACTION]: ACT.REPORT, [Q.MATCH_NO]: String(no || ++W.no), [Q.MY_GOALS]: String(my), [Q.THEIR_GOALS]: String(their) }),
    revenge: (a) => G.submit_(mailOf(a), { [Q.ACTION]: ACT.REVENGE }),
    spots: () => W.board().ladder.reduce((o, p) => (o[p.rank] = p.name, o), [W.board().holder.name]), order: () => rows("Players").filter((p) => p.Status === "Active" && p.Rank !== "").sort((a, b) => a.Rank - b.Rank).map((p) => p.Discord).join(" "),
    ranks: () => rows("Players").filter((p) => p.Status === "Active" && p.Rank !== "").map((p) => p.Rank).sort((a, b) => a - b).join(), run: (f, ...a) => G.run_((w) => f(w, ...a)), board: () => G.board_(G.load_()), last: () => rows("Posts").at(-1).Text,
    play: (a, b, x, y) => { assert.equal(W.charge(a, b), "", a + " charges " + b); assert.equal(W.report(a, x, y), ""); W.go(0.5); W.tick(); } });
  return W;
}
// A ladder in a known order: A holds the Cup, then B C D E F G H
export function ladder(names = "A B C D E F G H".split(" ")) {
  const W = world(); W.at("2027-01-11T08:00:00Z"); names.forEach((n, i) => assert.equal(W.join(n, 1000 + i), ""));
  assert.equal(W.order(), names.join(" ")); W.tick(); assert.equal(W.report(names[0], 2, 1), ""); W.go(0.5); W.tick(); assert.equal(W.order(), names.join(" ")); assert.equal(W.board().holder.name, names[0]); return W;
}
