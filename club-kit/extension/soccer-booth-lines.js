// 🎙 What the soccer booth says (soccer page only). M = Miles Upfield, B = Boots Tackett, G = Gunnar Nettles.
// Benton picked Miles and Boots on Jan 1, 2027, then on Jan 2: "Maybe an old man voice was the third chair choice", "Replace Corrine cross and keep boots". Gunnar is the old man of the first line-up.
// A line is who + text. Rules: no club or player names, no skills, no fouls or cards (soccer has none), nothing that gives away what hasn't been shown.
(() => {
  if (!/^\/soccer(?:\/|$)/.test(location.pathname)) return;
  const T = (s) => s.trim().split("\n").map((l) => l.trim()).filter(Boolean).map((l) => [l[0], l.slice(2).trim()]);
  const X = (s) => s.trim().split(/\n\s*\n/).map(T);
  window.__sbxSocBoothLines = {
    open: T(`
      M Good evening, and welcome to SmallBall Soccer. Miles Upfield with you, and the outlook is unsettled.
      M Hello from the soccer booth. Clear skies, soft grass, and a strong chance of goals.
      M Welcome in. I've put the kettle on, I've put the scarf on, and I've put Boots on the left.
      M I spent twenty years pointing at clouds. This is much better.
      M Eleven against eleven, and one ball between them. You'd think somebody would buy another.
      M Two halves to play. Bring a coat, just in case.`),
    openB: T(`
      B Boots Tackett here. Fourteen years at center back, one goal, wrong net. Let's not dwell on it.
      B I've looked at both back lines. I've said a small prayer for one of them. I won't say which.
      B New to soccer? Stick with me. If you know baseball, you already know half of this.
      B I'm just here for the defending. Somebody has to be.`),
    openC: T(`
      G Gunnar Nettles. Forty years in goal. These two little posts on the desk are Carl and Diane. Say hello.
      G I don't trust a quiet start. I don't trust a loud one either.
      G In my day the ball weighed as much as a dog, and we headed it anyway.
      G Evening. I've taped my fingers. I don't play anymore. I just like them taped.`),
    kick: T(`
      M And we're under way.
      M There's the whistle. Umbrellas down.
      M Off we go, and the first breeze of the evening.
      G There she goes. Somebody watch the far post.
      G Here we go, Carl. Here we go, Diane.
      B Here we go. Nobody's made a mistake yet. Enjoy it.
      B First thing I want to see is a good boring clearance.`),
    press: T(`
      M Pressure building. I don't like the look of that sky.
      M There's a front moving in, and nobody's shut the windows.
      M Can you feel that? The air's changed.
      M Round the houses they go, looking for a door.
      M A little gap there. It's closed now. They do that.
      B Somebody talk to somebody back there.
      B He's ball-watching. I can feel him ball-watching.
      B They've got men over. I don't care for it.
      B Don't dive in. Don't dive in. Good boy.
      B Close him down. No, closer than that. You're not at a dance.`),
    build: T(`
      M Patient. Patient. Something's gathering.
      M Just a light drizzle of passing for now.
      M They're keeping it. Warm, settled spell, this.
      M It's gone very still.
      M Slowly does it. Nobody ever rushed a good storm.
      B Look at the back line. Nice and straight. That's the prettiest thing you'll see all night.
      B Good shape. I'd frame that shape.
      B That's a simple pass, done right. Put it in a museum.`),
    fast: T(`
      M Hold on to your hats! This is coming in fast!
      M Oh, the wind's got up! Look at them go!
      M He's away! There's nothing between him and the coast!
      G Oh, no. Oh, no. I've seen this one before.
      G Here they come! Wake up back there! Here they come!
      G That's three of them and one of you, son!
      G Stay on your line! No, come out! No, stay!
      G Everybody's gone home but the keeper! Story of my life!
      G Look at all that grass! That's keeper-eating grass!
      G Run, you big fellas! Run back!
      G Make yourself big! Bigger! Have a sandwich!
      G Hold on, Carl! Hold on, Diane!
      G Where's the back line? I used to ask that every Saturday!
      G He's bearing down! I can feel my knees!
      G This is the part where I used to shut one eye!`),
    fastB: T(`
      B Get back! Get BACK!
      B This is what I see when I close my eyes.
      B Somebody pick up the runner. Somebody. Anybody.
      B I'd have fouled him. I know we don't do that here. I'd have thought about it.`),
    fizz: T(`
      G All that fuss. I nearly stood up.
      G Well, that took a year off me, and I'm short on those.
      G False alarm, Diane. Go back to sleep.
      M It's blown over.
      B Lovely. Nothing happened. That's defending.`),
    saved: T(`
      M Saved! The shutters held.
      M Good hands. Not a drop got in.
      M That was heading in, and he's shown it the door.
      M What a stop. Roof's still on.
      G Look at that boy fly! Forty years ago, that was me! A little lower.
      G Both hands! That's how you do it! Both hands!
      G He'll feel that one when he's seventy. I do.
      B That's a diving stop in the hole, baseball folks. Same thing, more grass.
      B Great save. Now ask me why he had to make it.
      B Buy that man dinner. Make the back line pay.
      B That's a whole back line owing one keeper an apology.`),
    wide: T(`
      M Wide. A near miss, and the washing's still dry.
      M Drifted off. They do that in a crosswind.
      M Passing overhead, and away.
      M The forecast said goal. I've been wrong before.
      G Never in doubt. I'd have let that one go by. I let plenty go by.
      G Carl had it covered.
      G Wide! Thank the post, son. Always thank the post.
      B Foul ball. Straight into the seats.
      B That one's landing in somebody's nachos.
      B I've put them there myself. I was aiming for my own keeper.
      B We gave him a look, and he missed. I'll take it.`),
    kick6: T(`
      M Goal kick. We reset the barometer.
      M A moment's calm.
      B Goal kick. Breathe. Get your shape.
      B Good. Nobody hurry. I mean it.
      G Take your time, son. It's the only rest you'll get.`),
    block: T(`
      B YES! Block it with your face if you have to!
      B That's the best thing that's happened all night.
      B Beautiful. Somebody hug that man.
      B That'll leave a mark. Worth it.
      M Blocked. He ran straight into a wall of weather.
      M Nothing getting through there.
      G Oh, bless that man. He gets a ham at Christmas.
      G Somebody got in the way! They never got in the way for me!`),
    goal: T(`
      M THUNDER! Thunder and lightning!
      M There it is! There it is! Get the washing in, there it is!
      M Oh, the heavens have opened!
      M It's in! Batten the hatches, it is IN!
      M That's a direct hit!
      M GOAL! And there goes my tea!
      M I said it was coming! I've been saying it all night! GOAL!
      M Oh, that's rattled every window in the street!
      M Storm warning? Storm ARRIVED!`),
    goalMany: T(`
      M It's pouring! It is absolutely pouring!
      M Another one! We're going to need a bigger bucket!`),
    goalFast: T(`
      M He's run clean through the storm! It's IN!
      M End to end, like a squall, and it's a GOAL!
      G They've done it! They ran the whole farm and they've DONE it!
      G GOAL! Oh, Carl! Oh, DIANE!
      G It's in! I saw it coming from a mile off, and it's IN!
      G GOAL! Left all alone! They always leave him all alone!
      G Nothing he could do! Nothing! It's in the NET!
      G Goal! Ohhh, my knees! GOAL!`),
    goalFar: T(`
      M From out THERE? That came in off the sea!
      M He's hit that from another postcode!
      G From out there? I'd have needed my glasses! I'd have needed the bus!
      B That's an upper-deck shot, and I'm still blaming somebody.`),
    goalLevel: T(`
      M All square! The wind's turned right round!
      M Level! Tear up the forecast!
      G Square again! Nobody breathe!
      G It's level! I need to sit down! I AM sitting down!`),
    goalLate: T(`
      M At the DEATH! Oh, the sky has fallen in!
      M Late, late lightning!
      G At the end! It's always at the END!
      G Oh, you stand there all night, and then THAT!`),
    lateB: T(`
      B That's a walk-off, near enough. They still have to kick off again, which is cruel.
      B You defend all night, and then that. I need a minute.`),
    levelB: T(`
      B They had it won and they fell asleep. Write that down.`),
    after: T(`
      B Lovely goal. Now let's find out whose fault it was.
      B Nobody picked up the runner.
      B I count three people who could have stopped that, and I'm counting the mascot.
      B Everybody's looking at everybody else. I know that look. I invented that look.
      B Great finish. Terrible everything before it.
      B That's going to be a quiet ride home for the back line.
      B He had time to fill out a form.
      B I'm happy for him. I'm furious, but I'm happy for him.`),
    after2: T(`
      G That poor keeper. Somebody bring him a blanket.
      G He'll be picking that one out of the net in his sleep.
      G I let in four hundred of those. I remember every one.
      G Don't look at the net, son. Look at the next one.
      M Well. That cleared the air.
      M I'll need a fresh cup.
      M Scarf's gone. Has anyone seen my scarf?
      M And now that odd sort of calm you get afterward.`),
    own: T(`
      M Oh dear. Oh, that's gone in the wrong one.
      M He's rained on his own picnic.
      G That's his own man! That's his OWN man!
      G Oh, I've had that done to me! By a fella named Dale!`),
    ownB: T(`
      B I know exactly how he feels. Nobody say a word to him.
      B One goal in fourteen years, and it looked just like that.
      B Somebody go stand next to him. Trust me.`),
    corner: T(`
      M Corner. Dark cloud, right over the box.
      M In it comes, and everyone look up.
      G Come and get it, keeper! Your ball! Shout for it!
      G Somebody stand by Carl! Somebody stand by Diane!
      B Pick a man. Hold on to that man. Marry that man.
      B Corners are bases loaded. Anything can happen, and my stomach hurts.
      B This was my favorite part. Nobody could see what I was doing.`),
    offside: T(`
      B Offside. For the baseball folks, he left the bag early. Same crime, more arguing.
      B Offside! Flag's up! Best sight in the sport.
      B One step. That back line took one step, and he's out of business.
      M Offside. He's arrived before the weather did.
      M Too early. Lovely run, wrong day.
      G Offside. My whole life I waited for that flag, and it was always late.
      G Off he goes, too soon. I was young once too.`),
    most: T(`
      M They've had the ball nearly all to themselves. It's a very one-sided climate.
      B You can keep the ball all night. They don't give you a run for a long at-bat.
      B They don't have the ball, and they don't mind one bit. I like these people.
      G That other keeper could've brought a book.`),
    mostNil: T(`
      M All that ball, and nothing on the board to show for it.`),
    teach: T(`
      B A clean sheet is a shutout. Hang it on the fridge.
      B No innings. It just keeps going until somebody tells it to stop.
      B The keeper's a catcher who has to cover the whole backstop.
      B One goal here is worth about four runs in your stomach.
      B A center back is a third baseman who never gets to bat. Nobody asks for our autograph.
      B You don't get three strikes. You get about one good look, so mind it.
      B Nil means nothing. It also means somebody's day is going well.
      B Midfielders are your middle infield. They do everything, and then the striker gets on the poster.
      B A cross is a fly ball into a crowd where everybody's allowed to fight for it.
      B There's no bullpen. You're tired? Be tired. Run.`),
    talk: X(`
      M I did the weather for twenty years, you know.
      B Were you any good?
      M I was right about half the time.
      B So you were a striker.

      G Tell me about your goal, Boots.
      B No.
      G I heard it was a header.
      B It was a very good header.

      M Gunnar, are you still awake?
      G I'm resting my good eye.

      B Miles, is that the same tea?
      M It's the same cup.
      B That's not what I asked.

      G What did you think about back there, Boots?
      B What could go wrong.
      G And when nothing went wrong?
      B What could go wrong next time.

      M I once stood in a hurricane for eleven minutes on live television.
      G Did anybody tell you to go inside?
      M My wife did. She was watching.

      G I saved a shot with my face once.
      B What happened?
      G Didn't matter. I was asleep by then.

      B Feet off the desk, Miles says. These are working boots.
      M They're shedding, Boots. There's a lawn starting.

      M Quiet out there.
      B Don't say that.
      M I'm only observing.
      B You say quiet, and I lose a clean sheet.

      G Who would you want next to you in a storm?
      M Boots.
      B Aw.
      M You'd block most of it.`),
    half: T(`
      M That's the half. A break in the clouds.
      M Halftime. I'll put the kettle on. Nobody touch the scarf.`),
    halfNil: T(`
      M Goalless at the half. Calm and mild, and I don't trust it.`),
    half2: T(`
      B Halftime. That's your seventh-inning stretch, except they actually need it.
      B If I'm in that locker room, I'm pointing at people.
      G Half. Good. My foot's asleep.
      G I spent every halftime looking for my other glove.`),
    half2Nil: T(`
      B No goals yet. Best half I've seen in weeks.`),
    second: T(`
      M Second half, and we're off again. Mind the puddles.
      M They've swapped ends, so if you're confused, so is the wind.
      G Up we get. Everything clicks.
      B Second half. This is where legs get heavy and people stop marking.`),
    late: T(`
      M Not long now. Everybody's looking at the sky.
      M One more gust could do it.
      G This is when they forget you're back there.
      G Don't come out now, son. Don't you dare come out now.`),
    lateOne: T(`
      B Ninth inning, one-run game. Everybody behind the ball.
      B Just kick it. Kick it anywhere. Kick it to Kentucky.`),
    endWon: T(`
      M And that's full time. One lot get sunshine, the other lot get wet.
      M It's over. What a night to be standing at a window.`),
    endWon2: T(`
      B Full time. I've got notes. I've got so many notes.
      G That's it. Shake hands. Count your fingers.`),
    endDraw: T(`
      M All square at the finish. Patchy cloud for everyone.`),
    endDraw2: T(`
      B A tie. Yes, we're allowed to do that here. No, there's no extra innings.
      G A draw. Nobody buys the drinks.`),
    endNil: T(`
      M Nil nil. Not a drop all night, and we had the buckets out and everything.`),
    endNil2: T(`
      B Nil nil. A double shutout. I may cry.
      G Nobody scored! Two clean sheets! Diane, I'm crying!`),
    endBig: T(`
      M Well, that wasn't weather. That was climate.`),
    endBig2: T(`
      B I'd like to speak to that back line. One at a time. In a small room.
      G Somebody check on that keeper. Take him some soup.`),
    bye: T(`
      M For Boots and Gunnar, I'm Miles Upfield. Take a coat.
      B Mark your man, everybody. Goodnight.
      G Goodnight, all. Goodnight, Carl. Goodnight, Diane.`),
  };
})();
