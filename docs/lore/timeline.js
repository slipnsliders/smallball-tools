/* 🧵 The Unofficial Timeline of SmallBall (Slip, Dec 24: "Lets change Lore to the 'Unofficial Timeline of SmallBall' that is
   HEAVY on community input"). Our own entries are timeline.json; community items come from the bot (GET /timeline, approved
   ones only; discord-bot/worker.js, timelineRoute). Everything from a person is set as text, never as HTML.
   Until the bot answers, the page shows our entries alone, without the buttons that need it. */
{
const BOT='https://smallball-bot.bamafan425.workers.dev/timeline';
// Same eras, in the same order, as TL_ERAS in discord-bot/worker.js and ERAS in review/review.js: change them together.
// name, years on the wall, starts, ends, wall color, line, first and last year that always show (empty ones as an open card), bar button, bar words
const ERAS=[
 ['First pitch','1999 to 2003',1999,2004,'#7a4c14','A Java game turns up on RealArcade, and people start building clubs.',1999,2003,'1999'],
 ['The golden age','2004 to 2005',2004,2006,'#7d5b06','Season 100, ten-title badges and a free Deluxe Trainer for everybody.',2004,2005,'2004'],
 ["Where's Commish?",'2006',2006,2007,'#35456a','The man who built it goes quiet, and the forum goes looking.',2006,2006,'2006'],
 ["He's back",'2007 to 2008',2007,2009,'#94202d','One Thursday morning in August, everybody runs for the chat room.',2007,2008,'2007'],
 ['The clan years','2009 to 2015',2009,2016,'#175c4a','Clan wars, big talk, black uniforms and a bus.',2009,2015,'2009'],
 ['Lights out','2016 to 2019',2016,2019.56,'#35456a','The last champions, a twentieth birthday, and then the dark.',2016,2019,'2016'],
 ['While SmallBall was away','2019 to 2026',2019.56,2026.5,'#6b3f2a','No games for seven years. This part is about the people who played them.',2020,2025,'2019','While it was away'],
 ["It's back",'2026 to today',2026.5,Infinity,'#2452a0','On November 20, 2026 the lights come on again, and we are still playing.',2026,new Date().getFullYear(),'Today']];
const AWAY=6;   // the chapter of personal stories (Slip, Dec 24: "people talk about their life if they want"): kept quiet, nothing playful on it
// One question a year, about that year. Never one that asks about the people we have lost.
const ASK={1999:'Did you find SmallBall on RealArcade? How did it go?',2000:'Were you there in 2000?',2001:'Did you play in one of the first seasons?',2002:'What made you sign up?',2003:'Who else started in 2003? What was your first club called?',
 2004:'What do you remember about Season 100?',2005:'What was your club like in 2005?',2006:'Where were you when the forums closed?',2007:'Were you in the chat room that morning?',2008:'What was your club called in 2008?',2009:'Did your clan ever go to war?',2010:'What was the best game you ever played?',2011:'Who did you talk to in chat back then?',
 2012:'Which clan were you in?',2013:'Who was the toughest to beat in 2013?',2014:'What was your club called in 2014?',2015:'Were you still playing in 2015?',2016:'Who was still around in 2016?',2017:'Do you remember the flood of new clubs?',2018:'What do you remember about the last full year?',2019:'What was your last game before the lights went out?',
 2020:'How was 2020 for you?',2021:'Who did you still talk to in 2021?',2022:'What was new with you in 2022?',2023:'What kept you busy in 2023?',2024:'What were you into in 2024?',2025:'What did a good day look like in 2025?',2026:'How did you hear SmallBall was back?'};
const KIND={memory:'Memory',life:'Life story',picture:'Picture',page:'Forum page',doc:'Document',video:'Video'};
const $=i=>document.getElementById(i);
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const btn=(c,x,f)=>{const b=el('button',c,x);b.type='button';b.addEventListener('click',()=>f(b));return b};
const link=(c,x,h)=>{const a=el('a',c,x);a.href=h;return a};
const eraOf=x=>x.k==='life'?AWAY:Math.max(0,ERAS.findIndex(r=>x.y<r[3]));
const post=o=>fetch(BOT,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(o)}).then(r=>r.json()).catch(()=>({error:'The timeline did not answer. Try again in a minute.'}));
const mine=(()=>{const K='sb-tl-votes';let v={};try{v=JSON.parse(localStorage.getItem(K)||'{}')||{}}catch(e){}return{get:i=>v[i],set(i,x){v[i]=x;try{localStorage.setItem(K,JSON.stringify(v))}catch(e){}}}})();
const been=(()=>{const K='sb-tl-there';let v={};try{v=JSON.parse(localStorage.getItem(K)||'{}')||{}}catch(e){}return{has:i=>!!v[i],add(i){v[i]=1;try{localStorage.setItem(K,JSON.stringify(v))}catch(e){}}}})();
// What this device sent in, with the key that takes it down again (the same key is in the link people can keep)
const sent=(()=>{const K='sb-tl-mine';let v={};try{v=JSON.parse(localStorage.getItem(K)||'{}')||{}}catch(e){}const put=()=>{try{localStorage.setItem(K,JSON.stringify(v))}catch(e){}};return{get:i=>v[i],add(i,t){v[i]=t;put()},drop(i){delete v[i];put()}}})();
const NAME='sb-tl-name',myName=v=>{try{if(v!=null)localStorage.setItem(NAME,v);return localStorage.getItem(NAME)||''}catch(e){return ''}};
// A signed-in sender (add/ keeps the email code) gets credit toward becoming a super user
const me=()=>{const m=typeof mailKeep!=='undefined'&&mailKeep.get();return m?{email:m.e,ek:m.k}:{}};
let ours=[],theirs=[],votes={},there={},on=false,kind='all',term='';

// Old Lore addresses that people have saved or shared
const old=location.hash.slice(1);
const MOVED={characters:'people/',submit:'add/','your-timeline':'add/#your-timeline',slang:'words/#slang',jokes:'words/#jokes',parks:'words/#parks','commish-isms':'words/#commish-isms'};
if(/^c-/.test(old))location.replace('people/#'+old);else if(MOVED[old])location.replace(MOVED[old]);

// The bar on top: one tap per era. mark() turns the one you are in gold
ERAS.forEach((r,i)=>{const a=link('','','#era-'+(i+1));a.append(r[8],el('span','',r[9]||r[0]));a.setAttribute('aria-label',r[0]+', '+r[1]);$('bar').append(a)});
function mark(){let on=-1;document.querySelectorAll('.tl-era').forEach(s=>{if(s.getBoundingClientRect().top<innerHeight*.4)on=s.id.slice(4)-1});[...$('bar').children].forEach((a,i)=>i===on?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current'))}
$('bar').addEventListener('click',()=>{if(term||kind!=='all'){term=$('q').value='';kind='all';kinds();draw()}});

function media(x,c){
  if(x.m==='img'){const i=el('img');i.src=BOT+'/f/'+x.id;i.alt=x.title;i.loading='lazy';c.append(i)}
  if(x.m==='vid'){const v=el('video');v.src=BOT+'/f/'+x.id;v.controls=true;v.preload='none';v.setAttribute('aria-label',x.title);c.append(v)}}
async function words(x,b){   // the approved, blacked-out text of a saved page or document
  if(b.nextTl){b.nextTl.remove();b.nextTl=null;b.textContent='Read the page';return}
  b.disabled=true;let t='';try{const r=await fetch(BOT+'/f/'+x.id+'?t=1');if(r.ok)t=await r.text()}catch(e){}
  b.disabled=false;const d=el('div','tl-page',t||'That page did not load. Try again in a minute.');d.tabIndex=0;b.closest('.tl-card').append(d);b.nextTl=d;b.textContent='Close the page'}
// ---- joining in, right on the line ----
const field=(f,id,label,node,v)=>{const l=el('label','',label);l.htmlFor=node.id=id;node.className='tl-in';if(v)node.value=v;f.append(l,node);return node};
const nameBox=(f,id)=>{const n=field(f,id,'Your forum name, if you want it shown',el('input'),myName());n.maxLength=40;n.autocomplete='nickname';return n};
const status=()=>{const p=el('p','tl-say');p.setAttribute('role','status');return p};
function was(x,b){   // one tap counts; a name or a few words are up to them
  if(!been.has(x.id)){been.add(x.id);post({do:'there',id:x.id})}
  b.textContent='✓ You were there';b.setAttribute('aria-pressed','true');const c=b.closest('.tl-card');if(c.querySelector('.tl-form'))return;
  const f=el('form','tl-form'),say=status(),n=nameBox(f,'n-'+x.id),t=field(f,'r-'+x.id,'What do you remember? Only if you like.',el('textarea'));t.rows=2;t.maxLength=600;
  const go=el('button','go tl-sm','Send it'),r=el('div','tl-row');r.append(go,btn('','No thanks',()=>f.remove()));f.append(r,say);c.append(f);
  f.addEventListener('submit',async e=>{e.preventDefault();if(n.value.trim().length<2&&t.value.trim().length<3){say.textContent='Add your name or a few words first.';return}
    go.disabled=true;say.textContent='Sending…';myName(n.value.trim());
    const r=await post({do:'send',k:'memory',on:x.id,ot:x.title,title:'',text:t.value,by:n.value,date:x.date,...me()});
    if(r.ok)f.replaceChildren(el('p','tl-say','Thanks! It shows here once someone checks it.'));else{go.disabled=false;say.textContent=r.error||'That did not work. Try again.'}})}
let made=0;
function keepLink(r){   // the way back out: a private link that deletes it, now or years from now
  if(!r.tok)return '';sent.add(r.id,r.tok);const w=el('div','tl-note'),u=location.origin+location.pathname+'?mine='+r.id+'.'+r.tok,i=el('input','tl-in');i.readOnly=true;i.value=u;i.setAttribute('aria-label','Your private take-down link');i.addEventListener('focus',()=>i.select());
  w.append(el('p','','Changed your mind, today or in a year? This link takes it down for good. Keep it private.'),i,btn('tl-txt','Copy the link',async b=>{try{await navigator.clipboard.writeText(u);b.textContent='Copied'}catch(e){i.focus()}}));return w}
function bye(id,tok,done){   // two taps, so nothing goes by accident
  const w=el('div'),say=status();w.append(btn('go tl-sm','Take it down for good',async b=>{b.disabled=true;const r=await post({do:'mine',id,tok});if(r.ok){sent.drop(id);theirs=theirs.filter(x=>x.id!==id);w.replaceChildren(el('p','tl-say','It is gone, words and picture both.'));if(done)done()}else{b.disabled=false;say.textContent=r.error}}),say);return w}
const LIFE={k:'life',words:'Your story',when:'When? A year or a stretch of years',note:'This goes on a public page once a person checks it. Your name is optional, and a few words are enough. Please leave out last names, addresses and kids\' names.'};
const MEM={k:'memory',words:'What do you remember?',when:'When was it?',note:'This goes on a public page once a person checks it.'};
function opens(w,b,when,o){if(!on){location.href='add/';return}b.replaceWith(join(when,o));w.querySelector('textarea').focus()}
function invite(ask,when,o=MEM){   // a question and one line to type in; tapping it opens the rest, with the year filled in
  const w=el('div','tl-ask');w.append(el('p','',ask),btn('tl-type',o===LIFE?'Tell us a little…':'Type what you remember…',b=>opens(w,b,when,o)));return w}
// A spot we can't fill yet: the size and shape of a real moment, but plainly empty. The first approved answer takes its place.
function blank(title,text,when,o,date){
  const c=el('article','tl-card tl-open'),a=el('span','tl-art'),i=el('img');i.src='art/'+(o===LIFE?'open-away':'open')+'.webp';i.alt='';i.loading='lazy';i.width=1120;i.height=500;a.setAttribute('aria-hidden','true');a.append(i);
  c.append(a);if(date)c.append(el('time','',date));c.append(el('h3','',title),el('p','',text),btn('go tl-sm',o===LIFE?'Share your story':'I know this one',b=>opens(c,b,when,o)));return c}
function join(when,o){
  const id='j'+(++made),f=el('form','tl-card tl-form tl-join'),say=status(),t=field(f,id+'t',o.words,el('textarea'));t.rows=o===LIFE?5:3;t.maxLength=1500;
  const pic=el('div','tl-pic'),pick=el('input'),pl=el('label','tl-add','＋ Add a picture');pick.type='file';pick.accept='image/*';pick.id=id+'p';pl.htmlFor=pick.id;pic.append(pick,pl);f.append(pic);
  const d=field(f,id+'d',o.when,el('input'),when);d.maxLength=40;const n=nameBox(f,id+'n');f.append(el('p','tl-note',o.note));
  const go=el('button','go tl-sm','Send it in'),r=el('div','tl-row');r.append(go,link('','Other files and videos','add/'));f.append(r,say);
  let up=null,sorted=null,shown=null;
  pick.addEventListener('change',async()=>{const file=pick.files[0];pick.value='';if(!file)return;up=sorted=null;go.disabled=true;say.textContent='Adding your picture…';
    try{const b=await tlPicture(file),r=await fetch(BOT+'/up?n='+encodeURIComponent(file.name.slice(0,120)),{method:'POST',body:b}).then(r=>r.json()).catch(()=>({error:'It did not go through. Check your connection and try again.'}));if(!r.ok)throw new Error(r.error);
      up=r;sorted=post({do:'sort',id:r.id,tok:r.tok,text:''});if(shown)shown.remove();shown=el('img');shown.alt='The picture you picked';shown.src=URL.createObjectURL(b);pic.prepend(shown);pl.textContent='Pick another picture';say.textContent='Got it. Claude, an AI, reads pictures first, then a person checks them.'}
    catch(e){say.textContent=e.message}go.disabled=false});
  f.addEventListener('submit',async e=>{e.preventDefault();const text=t.value.trim();if(!up&&text.length<3){say.textContent='Write a few words or add a picture first.';t.focus();return}
    go.disabled=true;say.textContent='Sending…';myName(n.value.trim());let title='';if(up&&!text){const s=await sorted;title=s.ok&&s.g.title||'A picture from '+(d.value.trim()||'the old days')}else if(up)title=text.length>60?text.slice(0,57).replace(/\s+\S*$/,'')+'…':text.split('\n')[0];
    if(up)await sorted;const r=await post({do:'send',...(up?{id:up.id,tok:up.tok,k:o===LIFE?'life':'picture'}:{k:o.k}),title,text,date:d.value,by:n.value,q:o.q,...me()});
    if(!r.ok){go.disabled=false;say.textContent=r.error||'That did not work. Try again.';return}
    const c=el('div','tl-card tl-wait');if(shown)c.append(shown);c.append(el('b','',d.value),el('p','',text),el('p','tl-say','Thanks! Only you can see this until someone checks it.'),keepLink(r),btn('tl-txt','Add another',()=>{const j=join(when,o);c.replaceWith(j);j.querySelector('textarea').focus()}));f.replaceWith(c)});
  return f}
function down(x,b){
  const f=el('form','tl-form'),say=el('p','tl-say'),id='d-'+x.id;say.setAttribute('role','status');
  const l=el('label','','Why should it come down?');l.htmlFor=id;const t=el('input','tl-in');t.id=id;t.maxLength=300;t.required=true;
  const go=el('button','go tl-sm','Send');go.style.marginTop='10px';f.append(l,t,go,say);b.replaceWith(f);t.focus();
  f.addEventListener('submit',async e=>{e.preventDefault();go.disabled=true;const r=await post({do:'down',id:x.id,why:t.value});if(r.ok)f.replaceChildren(el('p','tl-say','Thanks. Slip will look at it.'));else{go.disabled=false;say.textContent=r.error}})}
const who=x=>x.by||'a SmallBaller';
function crowd(x){   // the names people asked to have on "I was there"; everybody else is "others", never a number
  const N=[...new Map(theirs.filter(n=>n.on===x.id&&n.by).map(n=>[n.by.toLowerCase(),n.by])).values()],more=(there[x.id]||0)-N.length-(been.has(x.id)&&!N.length?1:0);
  if(!N.length)return more>0?'Other SmallBallers were there too.':'';
  const L=N.slice(0,12);if(more>0||N.length>12)L.push('others');return 'There for it: '+(L.length>1?L.slice(0,-1).join(', ')+' and '+L[L.length-1]:L[0])+'.'}
function card(x){
  const com=!!x.k,life=x.k==='life',c=el('article','tl-card'+(life?' tl-life':com?' c':'')),when=el('time','',x.y?x.date:'No date yet');
  if(com)media(x,c);else{const a=x.u?link('tl-art','',x.u):el('span','tl-art'),i=el('img');i.src='art/'+x.id+'.webp';i.alt='';i.loading='lazy';i.width=1120;i.height=500;i.onerror=()=>a.remove();if(x.u)a.tabIndex=-1;a.setAttribute('aria-hidden','true');a.append(i);c.append(a)}
  if(com||!/^\d{4}$/.test(x.date))c.append(when);if(com)when.before(el('span','tl-tag','From '+who(x)));const cut=com&&(x.text||'').startsWith(x.title.replace(/…$/,''))&&(life||/…$/.test(x.title));if(!cut)c.append(el('h3','',x.title));if(x.text&&x.text!==x.title)c.append(el('p','',x.text));   // a title made from the words isn't said twice
  if(com&&x.ok)c.append(el('small','',(KIND[x.k]||'Item')+' checked by '+x.ok+'.'));
  const N=theirs.filter(n=>n.on===x.id&&n.text);if(N.length){const u=el('ul','tl-notes');N.forEach(n=>{const li=el('li','',n.text+' ');li.append(el('small','',who(n)));u.append(li)});c.append(u)}
  const cr=crowd(x);if(cr)c.append(el('p','tl-there',cr));
  const r=el('div','tl-row');if(x.u)r.append(link('','Read the full story',x.u));if(x.p)r.append(btn('','Read the page',b=>words(x,b)));
  if(on){if(!life){const h=been.has(x.id),b=btn('tl-was',h?'✓ You were there':'I was there',b=>was(x,b));b.setAttribute('aria-pressed',h);r.prepend(b)}if(com)r.append(sent.get(x.id)?btn('','Take mine down',b=>b.replaceWith(bye(x.id,sent.get(x.id)))):btn('','Ask to take it down',b=>down(x,b)))}
  if(r.children.length)c.append(r);return c}
function pin(node,id){const p=el('div','tl-pin');if(id)p.id='i-'+id;p.append(node);return p}
const hit=x=>(kind==='all'||(kind==='ours'?!x.k:x.k===kind))&&(!term||[x.title,x.text,x.date,x.by].concat(theirs.filter(n=>n.on===x.id).map(n=>(n.text||'')+' '+n.by)).join(' ').toLowerCase().includes(term));
function draw(){
  const got=new Set(theirs.map(x=>x.q).filter(Boolean)),all=ours.filter(x=>!x.open||(!got.has(x.id)&&kind==='all'&&!term)).concat(theirs.filter(x=>x.y&&!x.on)).filter(hit).sort((a,b)=>a.y-b.y),plain=kind==='all'&&!term,out=[];
  ERAS.forEach((r,i)=>{const L=all.filter(x=>eraOf(x)===i);if(!L.length&&!plain)return;const away=i===AWAY,o=away?LIFE:MEM;
    const s=el('section','tl-era e'+(i+1)),cr=el('div','tl-crowd'),wall=el('div','tl-wall'),ww=el('div','wrap'),w=el('div','wrap'),ln=el('div','tl-line');s.id='era-'+(i+1);wall.style.backgroundColor=r[4];cr.setAttribute('aria-hidden','true');
    ww.append(el('h2','',r[0]),el('b','',r[1]),el('p','',r[5]));wall.append(ww);
    if(away&&plain)ln.append(pin(blank('What did you get up to while SmallBall was away?','New job, new kid, new town, new hobby? Share as much or as little as you like.','2019 to 2026',LIFE)));
    const Y=new Set(L.map(x=>Math.floor(x.y)));if(plain)for(let y=r[6];y<=r[7];y++)Y.add(y);
    [...Y].sort((a,b)=>a-b).forEach(y=>{const A=L.filter(x=>Math.floor(x.y)===y),real=A.some(x=>!x.open);ln.append(el('h3','tl-year'+(real?'':' tl-none'),y));
      if(!real&&plain)ln.append(pin(blank(away?ASK[y]:'What happened in '+y+'?',away?'Nobody has told us yet. A story from your own life, or something SmallBallers did together: both belong here.':'We have nothing from this year yet. '+(ASK[y]||'Were you there?'),String(y),o)));
      ln.append(...A.map(x=>pin(x.open?blank(x.title,x.text,x.date,{...MEM,q:x.id},x.date):card(x),x.id)));
      if(real&&plain&&on&&y>=r[6]&&y<=r[7])ln.append(pin(invite(ASK[y]||'Were you there in '+y+'? What do you remember?',String(y),o)))});
    if(i===ERAS.length-1&&plain){const t=el('div','tl-today');t.append(el('b','','Today'),el('p','','You are all caught up. The next moment is ours to make.'));ln.append(t)}
    w.append(ln);s.append(cr,wall,w);out.push(s)});
  const F=theirs.filter(x=>!x.y&&!x.on&&hit(x));
  if(F.length){const s=el('section','tl-float'),w=el('div','wrap');s.id='when';w.append(el('h2','','When was this?'),el('p','','These have no date yet. Tap the era you think each one belongs to.'));
    F.forEach(x=>{const c=card(x),v=votes[x.id]||[],g=el('div','tl-votes');c.id='i-'+x.id;
      ERAS.forEach((r,i)=>{const b=btn('',r[0]+': '+(v[i]||0),async b=>{if(mine.get(x.id)!=null)return;mine.set(x.id,i);b.setAttribute('aria-pressed','true');const o=await post({do:'vote',id:x.id,e:i});if(o.v){votes[x.id]=o.v;b.textContent=r[0]+': '+o.v[i]}});b.setAttribute('aria-pressed',mine.get(x.id)===i);g.append(b)});c.append(g);w.append(c)});
    s.append(w);out.push(s)}
  if(!out.length){const p=el('p','wrap tl-load','Nothing matches that yet. ');p.append(link('','Add it?','add/'));out.push(p)}
  $('eras').replaceChildren(...out);mark()}
function kinds(){
  const K=[['all','Everything'],['ours','History']].concat(Object.keys(KIND).filter(k=>theirs.some(x=>x.k===k&&!x.on)).map(k=>[k,{memory:'Memories',life:'Life stories',picture:'Pictures',page:'Forum pages',doc:'Documents',video:'Videos'}[k]]));
  $('kinds').replaceChildren(...(K.length>2?K:[]).map(([k,t])=>{const b=btn('',t,()=>{kind=k;kinds();draw()});b.setAttribute('aria-pressed',k===kind);return b}))}
// The runner keeps up with you down the base path: he takes a step every few pixels, and turns around when you scroll back up
const run=el('div','tl-run');run.hidden=true;run.setAttribute('aria-hidden','true');document.body.append(run);let last=scrollY,back=0,due=0;
function step(){due=0;mark();const mid=innerHeight/2,ln=[...document.querySelectorAll('.tl-line')].find(l=>{const r=l.getBoundingClientRect();return r.top<mid-10&&r.bottom>mid+30});run.hidden=!ln||!!ln.closest('.e'+(AWAY+1));if(scrollY!==last)back=scrollY<last?1:0;last=scrollY;if(!ln)return;
  const r=ln.getBoundingClientRect(),s=run.offsetWidth;run.style.left=(r.left+(innerWidth>760?36:8))+'px';run.style.backgroundPosition=-(Math.floor(Math.abs(scrollY)/11)%15)*s+'px '+-back*s+'px'}
const tick=()=>{if(!due)due=requestAnimationFrame(step)};addEventListener('scroll',tick,{passive:true});addEventListener('resize',tick);
const jump=()=>{const t=/^#(era-\d|i-[\w-]+|when)$/.test(location.hash)&&$(location.hash.slice(1));if(t)t.scrollIntoView()};
const gone=/^([a-z0-9]+)\.([a-f0-9]+)$/.exec(new URLSearchParams(location.search).get('mine')||'');   // somebody opened their take-down link
if(gone){const b=el('section','tl-bye'),w=el('div','wrap');w.append(el('h2','','Take down what you sent?'),el('p','','This deletes it from the timeline for good, words and picture both.'),bye(gone[1],gone[2],draw));b.append(w);$('eras').before(b);history.replaceState(null,'',location.pathname)}
$('q').addEventListener('input',()=>{term=$('q').value.trim().toLowerCase();draw()});
const com=fetch(BOT).then(r=>r.ok?r.json():null).catch(()=>null);
fetch('timeline.json').then(r=>r.json()).then(d=>{ours=d;$('look').hidden=false;draw();jump();
  com.then(o=>{if(!o||!o.ok||!Array.isArray(o.items))return;on=true;theirs=o.items;votes=o.votes||{};there=o.there||{};const y=scrollY;kinds();draw();if(y>200&&!location.hash)scrollTo(0,y);else jump()})})
 .catch(()=>$('eras').replaceChildren(el('p','wrap tl-load',"The timeline didn't load. Refresh to try again.")));
}
