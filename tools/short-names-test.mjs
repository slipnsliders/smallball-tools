// Short addresses (short-names/worker.js): each name opens a page that exists, and keeps what follows it.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import worker, { NAMES, target } from '../short-names/worker.js';
const t = (a, b) => assert.equal(target('https://' + a), 'https://smallball.club' + b, a);
t('cup.smallball.club/', '/cup/');
t('HILL.smallball.club/shop/?a=1&b=2', '/hill/shop/?a=1&b=2');
t('hill.smallball.club/hill/shop/', '/hill/shop/');
t('hill.smallball.club/hill', '/hill/');
t('hill.smallball.club/hillside/', '/hill/hillside/');
t('kit.smallball.club/', '/club-kit/');
t('lockout.smallball.club/join/', '/league/join/');
t('sbmlb.smallball.club/join/', '/league/join/');
t('bets.smallball.club/', '/hill/bets/');
t('www.smallball.club/hill/?x=1', '/hill/?x=1');
t('www.cup.smallball.club/', '/cup/');
for (const n of ['nosuchname', 'constructor', '__proto__', 'mail']) t(n + '.smallball.club/some/page', '/');
// it can never send anybody off our own site
for (const p of ['//evil.com/', '/\\evil.com', '/@evil.com', '/%2F%2Fevil.com', '/../../evil.com']) for (const h of ['cup', 'www', 'zzz'])
  assert.equal(new URL(target('https://' + h + '.smallball.club' + p)).origin, 'https://smallball.club', h + p);
const r = worker.fetch(new Request('http://cup.smallball.club/'));
assert.equal(r.status, 302); assert.equal(r.headers.get('location'), 'https://smallball.club/cup/');
for (const [n, p] of Object.entries(NAMES)) {
  assert.match(n, /^[a-z0-9-]+$/); assert.match(p, /^\/(.+\/)?$/);
  assert.ok(execFileSync('git', ['ls-tree', '--name-only', 'HEAD', 'docs' + p + 'index.html']).toString().trim(), 'no page at docs' + p);
}
console.log('✅ ' + Object.keys(NAMES).length + ' short addresses, every page exists');
