// A stand-in for the bot's CARDBOX storage (Cloudflare Durable Object CardStore in discord-bot/worker.js) for local tests.
// fakeBox(CardStore, env, store) → { ns, store }: put ns in env.CARDBOX, and use the returned store in place of the test's own
// KV object, so a binder a test writes by hand reaches the CardStore too (the KV stand-in keeps writing to the first one).
const copy = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
export function fakeBox(CardStore, env, store) {
  const all = {}, tick = () => new Promise((r) => setTimeout(r, Math.random() * 2));
  const make = (name) => {
    const M = new Map(); let t = null;
    const storage = { get: async (k) => { await tick(); return copy(M.get(k)); }, put: async (k, v) => { M.set(k, copy(v)); await tick(); }, delete: async (k) => M.delete(k), list: async ({ prefix }) => { await tick(); return new Map([...M].filter(([k]) => k.startsWith(prefix)).map(([k, v]) => [k, copy(v)])); },
      getAlarm: async () => (t ? 1 : null), setAlarm: async (at) => { if (t) clearTimeout(t); t = setTimeout(() => { t = null; all[name].o.alarm(); }, Math.max(0, at - Date.now())); t.unref(); } };
    return { o: new CardStore({ storage }, env), M };
  };
  const at = (name) => all[name] || (all[name] = make(name));
  return {
    ns: { idFromName: (n) => n, get: (n) => ({ fetch: async (u, o) => { await tick(); return at(n).o.fetch(new Request(u, o)); } }) }, all,
    store: new Proxy(store, { set(o, k, v) { o[k] = v; const m = /^cards:([0-9a-f]{12})$/.exec(k), b = m && all["b:" + m[1]]; if (b && b.M.has("b")) b.M.set("b", { ...b.M.get("b"), t: v }); return true; } }),
  };
}
