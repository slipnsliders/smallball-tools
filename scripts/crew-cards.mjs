// 📝 The Feedback Crew: the cards people earn by sending feedback, and can't get any other way (Benton, Dec 24: "make a specific special
// feedback card pack for feedback on the cards system … you can collect the whole set. Ever growing set", "Feedback set should be cool too").
// cards-sets.mjs puts them in docs/cards/sets.json (set id 'feedback'); the bot deals them (fbPack in discord-bot/worker.js); crew-art.mjs
// draws the pictures. ONLY ADD AT THE END: a card's number is its place in this list, and numbers that were dealt can never change.
//   sec 'Card Critics'       in the Card Critic pack (feedback about the cards)
//   sec 'Around the Kit'     one for each place on the feedback form; area = its key in AREAS (docs/feedback/feedback.js)
//   sec 'Behind the Scenes'  funny ones, in any feedback pack
//   sec 'Made by You'        a player's idea that really got built, in any feedback pack. Say what and when. A player's name only goes
//                            on a card after that player said yes; until then it's "a player's idea"
const at = (area, name, where, line) => ({ sec: 'Around the Kit', area, name, when: where, line, tag: 'Around the Kit' });
const critic = (name, line) => ({ sec: 'Card Critics', area: 'cards', name, when: 'Collector Cards', line, tag: 'Card Critic' });
const scene = (name, line) => ({ sec: 'Behind the Scenes', name, when: 'Behind the scenes', line, tag: 'Crew' });
const made = (name, when, line) => ({ sec: 'Made by You', name, when, line, tag: "A player's idea" });
const LIST = [
  critic('The Card Critic', 'Studies every card twice, then tells you which one should be bigger.'),
  critic('Wrapper Inspector', 'Rips it, reads it, reports back. The wrapper too.'),
  critic('Binder Boss', 'Nine pockets, zero empty ones, and strong feelings about page order.'),
  critic('The Swap Shark', 'Never met a trade that couldn’t use one more card.'),
  critic('Shiny Hunter', 'Wants it shinier. No, shinier than that.'),
  at('club', 'Clubhouse Manager', 'Club page', 'Knows where every button should hang.'),
  at('games', 'Box Score Reader', 'Games & box scores', 'Reads the whole box. Even the pitchers’ at bats.'),
  at('watch', 'Front Row Fan', 'Watching a game', 'Saw every pitch, and the one that looked funny.'),
  at('trainer', 'Extra Reps', 'Trainer', 'Last man out of the cage, first man with an idea.'),
  at('hill', 'Hill Climber', 'Hill & bets', 'Lost the Hill. Won the argument about the rules.'),
  at('league', 'Rulebook Reader', 'Tournaments & leagues', 'Page 4, line 2. He has thoughts.'),
  at('stats', 'Stat Hound', 'Stats', 'Sniffed out the one decimal that was wrong.'),
  at('chat', 'Dugout Chatter', 'Chat & messages', 'Never quiet. Usually right.'),
  at('sbsn', 'Camera Three', 'SBSN', 'Called the truck with a better angle.'),
  at('alerts', 'Bell Ringer', 'Alerts & email', 'Louder. Softer. There. Perfect.'),
  at('look', 'Stadium Painter', 'Looks & skins', 'One more coat of green and it’s done.'),
  at('site', 'Front Gate Greeter', 'SmallBall.Club', 'Knows which door you were looking for.'),
  at('phone', 'One Thumb Wonder', 'Phone layout', 'Nine innings, one thumb.'),
  at('sb', 'Park Regular', 'SmallBall itself', 'Loves the old park. Has a list for the Commish anyway.'),
  at('other', 'Utility Man', 'Everything else', 'Plays every position. Files it under Something Else.'),
  scene('Super Suggester', 'Two ideas before breakfast.'),
  scene('The Complaint Box', 'Brock reads them out loud. Sam writes them all down.'),
  scene('Night Crew', 'You find the bug. The SmallMice bring the wrench.'),
  scene('Liked It Better Before', 'Bring back the old one. No, the one before that.'),
  made('Five Speeds', 'December 24, 2026', '1×, 2×, 3×, 4× and 5×, one tap each in the Deluxe Trainer.'),
  made('The Man Card', 'December 23, 2026', 'Pick a man in ST++ and see all seven skills as big tiles.'),
  made('The Skill Chime', 'December 19, 2026', 'A star chime when your man really gains a point.'),
  made('Real Numbers', 'December 22, 2026', 'New men’s cards show real season totals, because players asked.'),
];
export const CREW = LIST.map((c, i) => { const no = 'FB-' + String(i + 1).padStart(2, '0'); return { no, ...c, rare: 'base', img: `/cards/img/crew/${no.toLowerCase()}.webp` }; });
