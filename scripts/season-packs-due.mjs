// 📅 Which closed seasons need their season-change pack files (docs/cards/season/<n>/) built or refreshed: from 1 hour to 3 days
// after the close (docs/seasons/index.json closes_at), so the last games are in. First one: Season 486. Prints season numbers.
import fs from 'node:fs';
const FIRST = 486, I = JSON.parse(fs.readFileSync(new URL('../docs/seasons/index.json', import.meta.url), 'utf8')), now = Date.now();
const due = (I.seasons || []).filter((s) => +s.n >= FIRST && s.closes_at && now > Date.parse(s.closes_at) + 3600e3 && now < Date.parse(s.closes_at) + 3 * 864e5 && fs.existsSync(new URL('../docs/realstats/' + s.n + '/', import.meta.url))).map((s) => s.n);
console.log(due.join(' '));
