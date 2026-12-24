/* 🧵 The Unofficial Timeline of SmallBall (Slip, Dec 24: "Lets change Lore to the 'Unofficial Timeline of SmallBall' that is
   HEAVY on community input"). Our own entries are timeline.json; community items come from the bot (GET /timeline, approved
   ones only; discord-bot/worker.js, timelineRoute). Everything from a person is set as text, never as HTML.
   Until the bot answers, the page shows our entries alone, without the buttons that need it. */
{
const BOT='https://smallball-bot.bamafan425.workers.dev/timeline';
// Same eras, in the same order, as TL_ERAS in discord-bot/worker.js and ERAS in review/review.js: change them together.
const ERAS=[
 ['First pitch',1999,2003,'#7a4c14','A Java game turns up on RealArcade, and people start building clubs.'],
 ['The golden age',2004,2005,'#7d5b06','Season 100, ten-title badges and a free Deluxe Trainer for everybody.'],
 ["Where's Commish?",2006,2006,'#35456a','The man who built it goes quiet, and the forum goes looking.'],
 ["He's back",2007,2008,'#94202d','One Thursday morning in August, everybody runs for the chat room.'],
 ['The clan years',2009,2015,'#175c4a','Clan wars, big talk, black uniforms and a bus.'],
 ['Lights out, lights on',2016,9999,'#2452a0','The game goes dark in 2019. In November 2026 it comes back.']];
const ASK=['What was your first club called?',null,null,'Hardly anything from 2008. What happened that year?','Almost nothing from 2012 to 2015. Were you still playing?','The Discord years are nearly blank. Were you there?'];
const KIND={memory:'Memory',picture:'Picture',page:'Forum page',doc:'Document',video:'Video'};
const $=i=>document.getElementById(i);
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const btn=(c,x,f)=>{const b=el('button',c,x);b.type='button';b.addEventListener('click',()=>f(b));return b};
const link=(c,x,h)=>{const a=el('a',c,x);a.href=h;return a};
const eraOf=y=>Math.max(0,ERAS.findIndex(r=>Math.floor(y)<=r[2]));
const post=o=>fetch(BOT,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(o)}).then(r=>r.json()).catch(()=>({error:'The timeline did not answer. Try again in a minute.'}));
const mine=(()=>{const K='sb-tl-votes';let v={};try{v=JSON.parse(localStorage.getItem(K)||'{}')||{}}catch(e){}return{get:i=>v[i],set(i,x){v[i]=x;try{localStorage.setItem(K,JSON.stringify(v))}catch(e){}}}})();
const NAME='sb-tl-name',myName=v=>{try{if(v)localStorage.setItem(NAME,v);return localStorage.getItem(NAME)||''}catch(e){return ''}};
let ours=[],theirs=[],votes={},on=false,kind='all',term='';

// Old Lore addresses that people have saved or shared
const old=location.hash.slice(1);
const MOVED={characters:'people/',submit:'add/','your-timeline':'add/#your-timeline',slang:'words/#slang',jokes:'words/#jokes',parks:'words/#parks','commish-isms':'words/#commish-isms'};
if(/^c-/.test(old))location.replace('people/#'+old);else if(MOVED[old])location.replace(MOVED[old]);

function map(){   // the line score: one inning a year, our runs on top and the community's below
  const last=new Date().getFullYear(),all=ours.concat(theirs.filter(x=>x.y&&!x.on)),grid=el('div','tl-line9');
  for(let y=1999;y<=last;y++){const L=all.filter(x=>Math.floor(x.y)===y),c=L.filter(x=>x.k).length,h=L.length-c,a=link('','',L.length?'#i-'+L.sort((p,q)=>p.y-q.y)[0].id:'#era-'+(eraOf(y)+1));
    a.setAttribute('aria-label',y+': '+h+' from history, '+c+' from the community');a.append(el('b','',"'"+String(y).slice(2)),el('i',h?'':'z',h),el('i',c?'':'z',c));grid.append(a)}
  const key=el('div','tl-key');[['#ffffff','History'],['#facc15','You']].forEach(([c,t])=>{const s=el('span'),b=el('b');b.style.background=c;s.append(b,t);key.append(s)});key.append(el('span','','Zeros need you. Tap a year to jump there.'));
  $('map').replaceChildren(grid,key);$('map').hidden=false}

function media(x,c){
  if(x.m==='img'){const i=el('img');i.src=BOT+'/f/'+x.id;i.alt=x.title;i.loading='lazy';c.append(i)}
  if(x.m==='vid'){const v=el('video');v.src=BOT+'/f/'+x.id;v.controls=true;v.preload='none';v.setAttribute('aria-label',x.title);c.append(v)}}
async function words(x,b){   // the approved, blacked-out text of a saved page or document
  if(b.nextTl){b.nextTl.remove();b.nextTl=null;b.textContent='Read the page';return}
  b.disabled=true;let t='';try{const r=await fetch(BOT+'/f/'+x.id+'?t=1');if(r.ok)t=await r.text()}catch(e){}
  b.disabled=false;const d=el('div','tl-page',t||'That page did not load. Try again in a minute.');d.tabIndex=0;b.closest('.tl-card').append(d);b.nextTl=d;b.textContent='Close the page'}
function remember(x,b){
  const f=el('form','tl-form'),id='r-'+x.id,say=el('p','tl-say');say.setAttribute('role','status');
  const l1=el('label','','What do you remember about it?');l1.htmlFor=id;const t=el('textarea','tl-in');t.id=id;t.rows=2;t.maxLength=600;t.required=true;
  const l2=el('label','','Your forum name');l2.htmlFor=id+'n';const n=el('input','tl-in');n.id=id+'n';n.maxLength=40;n.required=true;n.value=myName();
  const go=el('button','go tl-sm','Send it');go.style.marginTop='10px';f.append(l1,t,l2,n,go,say);b.replaceWith(f);t.focus();
  f.addEventListener('submit',async e=>{e.preventDefault();go.disabled=true;say.textContent='Sending…';myName(n.value.trim());
    const r=await post({do:'send',k:'memory',on:x.id,ot:x.title,title:'',text:t.value,by:n.value,date:x.date});
    if(r.ok)f.replaceChildren(el('p','tl-say','Thanks! It shows here once someone checks it.'));else{go.disabled=false;say.textContent=r.error||'That did not work. Try again.'}})}
function down(x,b){
  const f=el('form','tl-form'),say=el('p','tl-say'),id='d-'+x.id;say.setAttribute('role','status');
  const l=el('label','','Why should it come down?');l.htmlFor=id;const t=el('input','tl-in');t.id=id;t.maxLength=300;t.required=true;
  const go=el('button','go tl-sm','Send');go.style.marginTop='10px';f.append(l,t,go,say);b.replaceWith(f);t.focus();
  f.addEventListener('submit',async e=>{e.preventDefault();go.disabled=true;const r=await post({do:'down',id:x.id,why:t.value});if(r.ok)f.replaceChildren(el('p','tl-say','Thanks. Slip will look at it.'));else{go.disabled=false;say.textContent=r.error}})}
function card(x){
  const com=!!x.k,c=el('article','tl-card'+(com?' c':'')),when=el('time','',x.y?x.date:'No date yet');
  if(com)media(x,c);else{const a=x.u?link('tl-art','',x.u):el('span','tl-art'),i=el('img');i.src='art/'+x.id+'.webp';i.alt='';i.loading='lazy';i.width=1120;i.height=500;i.onerror=()=>a.remove();if(x.u)a.tabIndex=-1;a.setAttribute('aria-hidden','true');a.append(i);c.append(a)}
  if(x.era===1)c.prepend(when);else c.append(when);if(com)when.before(el('span','tl-tag','From the community'));c.append(el('h3','',x.title));if(x.text)c.append(el('p','',x.text));
  if(com)c.append(el('small','',(KIND[x.k]||'Item')+' from '+x.by+(x.ok?'. Checked by '+x.ok+'.':'.')));
  const N=theirs.filter(n=>n.on===x.id);if(N.length){const u=el('ul','tl-notes');N.forEach(n=>{const li=el('li','',n.text+' ');li.append(el('small','',n.by));u.append(li)});c.append(u)}
  const r=el('div','tl-row');if(x.u)r.append(link('','Read the full story',x.u));if(x.p)r.append(btn('','Read the page',b=>words(x,b)));
  if(on){r.append(btn('','I remember this too',b=>remember(x,b)));if(com)r.append(btn('','Ask to take it down',b=>down(x,b)))}
  if(r.children.length)c.append(r);return c}
function pin(node,id){const p=el('div','tl-pin');if(id)p.id='i-'+id;p.append(node);return p}
const hit=x=>(kind==='all'||(kind==='ours'?!x.k:x.k===kind))&&(!term||[x.title,x.text,x.date,x.by].concat(theirs.filter(n=>n.on===x.id).map(n=>n.text+' '+n.by)).join(' ').toLowerCase().includes(term));
// Wide screens: cards sit left and right of the seam. Each starts a little below the one before it, and never on top of
// the last one on its own side.
const wide=matchMedia('(min-width:761px)'),fit=new ResizeObserver(L=>new Set(L.map(e=>e.target.parentNode)).forEach(lay));
function lay(ln){if(!ln)return;const P=[...ln.children],end=[0,0];let last=-90,flow=0;
  P.forEach((p,i)=>{if(!wide.matches){p.style.marginTop='';return}
    const h=p.offsetHeight,top=Math.max(last+90,end[i%2]);p.style.marginTop=(top-flow)+'px';flow=top+h+18;end[i%2]=top+h+22;last=top});
  ln.style.paddingBottom=wide.matches?Math.max(28,Math.max(...end)-flow+28)+'px':''}
wide.addEventListener('change',()=>document.querySelectorAll('.tl-line').forEach(lay));
function draw(){
  fit.disconnect();
  const all=ours.concat(theirs.filter(x=>x.y&&!x.on)).filter(hit).sort((a,b)=>a.y-b.y),plain=kind==='all'&&!term,out=[];
  ERAS.forEach((r,i)=>{const L=all.filter(x=>eraOf(x.y)===i);if(!L.length&&!plain)return;
    const s=el('section','tl-era e'+(i+1)),cr=el('div','tl-crowd'),wall=el('div','tl-wall'),ww=el('div','wrap'),w=el('div','wrap'),ln=el('div','tl-line');s.id='era-'+(i+1);wall.style.backgroundColor=r[3];cr.setAttribute('aria-hidden','true');
    ww.append(el('h2','',r[0]),el('b','',r[1]===r[2]?r[1]:r[1]+' to '+(r[2]===9999?'today':r[2])),el('p','',r[4]));wall.append(ww);L.forEach(x=>{x.era=i+1;ln.append(pin(card(x),x.id))});
    if(ASK[i]&&plain){const g=el('div','tl-gap');g.append(el('p','',ASK[i]),link('go tl-sm','Tell us','add/'));ln.append(pin(g))}
    w.append(ln);s.append(cr,wall,w);out.push(s)});
  const F=theirs.filter(x=>!x.y&&!x.on&&hit(x));
  if(F.length){const s=el('section','tl-float'),w=el('div','wrap');s.id='when';w.append(el('h2','','When was this?'),el('p','','These have no date yet. Tap the era you think each one belongs to.'));
    F.forEach(x=>{const c=card(x),v=votes[x.id]||[],g=el('div','tl-votes');c.id='i-'+x.id;
      ERAS.forEach((r,i)=>{const b=btn('',r[0]+': '+(v[i]||0),async b=>{if(mine.get(x.id)!=null)return;mine.set(x.id,i);b.setAttribute('aria-pressed','true');const o=await post({do:'vote',id:x.id,e:i});if(o.v){votes[x.id]=o.v;b.textContent=r[0]+': '+o.v[i]}});b.setAttribute('aria-pressed',mine.get(x.id)===i);g.append(b)});c.append(g);w.append(c)});
    s.append(w);out.push(s)}
  if(!out.length){const p=el('p','wrap tl-load','Nothing matches that yet. ');p.append(link('','Add it?','add/'));out.push(p)}
  $('eras').replaceChildren(...out);document.querySelectorAll('.tl-line').forEach(ln=>{lay(ln);[...ln.children].forEach(p=>fit.observe(p))})}
function kinds(){
  const K=[['all','Everything'],['ours','History']].concat(Object.keys(KIND).filter(k=>theirs.some(x=>x.k===k&&!x.on)).map(k=>[k,{memory:'Memories',picture:'Pictures',page:'Forum pages',doc:'Documents',video:'Videos'}[k]]));
  $('kinds').replaceChildren(...(K.length>2?K:[]).map(([k,t])=>{const b=btn('',t,()=>{kind=k;kinds();draw()});b.setAttribute('aria-pressed',k===kind);return b}))}
// The runner keeps up with you down the base path: he takes a step every few pixels, and turns around when you scroll back up
const run=el('div','tl-run');run.hidden=true;run.setAttribute('aria-hidden','true');document.body.append(run);let was=scrollY,back=0,due=0;
function step(){due=0;const mid=innerHeight/2,ln=[...document.querySelectorAll('.tl-line')].find(l=>{const r=l.getBoundingClientRect();return r.top<mid-10&&r.bottom>mid+30});run.hidden=!ln;if(scrollY!==was)back=scrollY<was?1:0;was=scrollY;if(!ln)return;
  const r=ln.getBoundingClientRect(),s=run.offsetWidth;run.style.left=(wide.matches?r.left+r.width/2:r.left+14)+'px';run.style.backgroundPosition=-(Math.floor(Math.abs(scrollY)/11)%15)*s+'px '+-back*s+'px'}
const tick=()=>{if(!due)due=requestAnimationFrame(step)};addEventListener('scroll',tick,{passive:true});addEventListener('resize',tick);
const jump=()=>{const t=/^#(era-\d|i-[\w-]+|when)$/.test(location.hash)&&$(location.hash.slice(1));if(t)t.scrollIntoView()};
$('q').addEventListener('input',()=>{term=$('q').value.trim().toLowerCase();draw()});
$('map').addEventListener('click',()=>{if(term||kind!=='all'){term=$('q').value='';kind='all';kinds();draw()}});
const com=fetch(BOT).then(r=>r.ok?r.json():null).catch(()=>null);
fetch('timeline.json').then(r=>r.json()).then(d=>{ours=d;$('find').hidden=false;map();draw();jump();
  com.then(o=>{if(!o||!o.ok||!Array.isArray(o.items))return;on=true;theirs=o.items;votes=o.votes||{};const y=scrollY;map();kinds();draw();if(y>200&&!location.hash)scrollTo(0,y);else jump()})})
 .catch(()=>$('eras').replaceChildren(el('p','wrap tl-load',"The timeline didn't load. Refresh to try again.")));
}
