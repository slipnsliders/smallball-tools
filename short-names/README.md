# 🔗 Short addresses: cup.smallball.club and friends

`worker.js` is a small Cloudflare Worker named `smallball-short`. Each name forwards to its page on smallball.club and keeps
whatever follows it (`hill.smallball.club/shop/` opens `smallball.club/hill/shop/`). A name that isn't on the list opens the home page.

- **Add or move a name:** change `NAMES` in `worker.js`, run `node tools/short-names-test.mjs`, merge. The "Deploy short addresses"
  robot puts it live and tries every name; its log says what answered.
- It is separate from `smallball-site` (`site-proxy/`), which serves smallball.club itself.
- One level only: `cup.smallball.club` is covered by Cloudflare's free certificate, `a.cup.smallball.club` is not.

## One-time setup in Cloudflare
1. smallball.club → **DNS → Records → Add record**: Type `AAAA`, Name `*`, IPv6 address `100::`, Proxy status **Proxied** → Save.
2. **Workers & Pages → smallball-short → Settings → Domains & Routes → Add → Route**: Zone `smallball.club`, Route
   `*.smallball.club/*` → Add route.

Take it back: delete that route and that `*` record.

## Before giving something else its own name under smallball.club
- The `*` record only answers for names that have no record of their own, and it is an address record only, so mail records
  (MX, TXT, DKIM) are not touched.
- The **route** is different: it catches every *proxied* name, and a route wins over a Worker's custom domain. So a real service on,
  say, `chat.smallball.club` also needs its own route there (`chat.smallball.club/*` with its Worker, or with Worker "None").
  A more exact route wins.
