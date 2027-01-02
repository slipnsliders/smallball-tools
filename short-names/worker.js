/* 🔗 Short addresses for SmallBall.Club (Cloudflare Worker "smallball-short"): cup.smallball.club opens smallball.club/cup/, and so on.
   It only forwards; the pages stay at smallball.club, so sign-ins and saved clubs carry on working.
   New name = one line in NAMES. Merging to main puts it live (.github/workflows/deploy-short.yml); nothing to do in Cloudflare.
   Test: node tools/short-names-test.mjs. How it is set up: short-names/README.md. */
const HOME = 'https://smallball.club';
export const NAMES = {
  cup: '/cup/',          // Keep the Cup
  hill: '/hill/',        // Hold the Hill
  simcup: '/simcup/',    // Weekend Sim Cup
  lockout: '/league/',   // Lockout League: the name to post in public
  sbmlb: '/league/',     // the same page
  cards: '/cards/',
  kit: '/club-kit/',
  soccer: '/soccer/',
  republic: '/republic/',   // the Soccer Republic: claim a town
  sbsn: '/sbsn/',
  bets: '/hill/bets/',
};

// Where an address goes. Whatever follows the name is kept: hill.smallball.club/shop/?a=1 -> smallball.club/hill/shop/?a=1
export function target(address) {
  const url = new URL(address);
  const name = url.hostname.toLowerCase().replace(/\.?smallball\.club$/, '').split('.').pop();
  if (!name || name === 'www') return HOME + url.pathname + url.search;   // www normally never gets here (Cloudflare's own rule is first)
  const page = Object.hasOwn(NAMES, name) ? NAMES[name] : null;
  if (!page) return HOME + '/';
  // hill.smallball.club/hill/shop/ means the same as hill.smallball.club/shop/
  const rest = (url.pathname + '/').startsWith(page) ? url.pathname.slice(page.length) : url.pathname.slice(1);
  return HOME + page + rest + url.search;
}

export default {
  fetch(request) {
    // 302 and five minutes, so browsers don't hold on to an old answer when a name moves
    return new Response(null, { status: 302, headers: { location: target(request.url), 'cache-control': 'public, max-age=300' } });
  },
};
