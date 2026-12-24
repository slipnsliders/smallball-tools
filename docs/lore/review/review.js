/* 🧵 The approval list of the Unofficial Timeline of SmallBall. Slip signs in with the admin key (kept in this tab only), super
   users with an email code (../../clans/clans.js). What each may see and do is decided by the bot (discord-bot/worker.js,
   timelineRoute), not here. Everything from a person is set as text. */
{
const BOT='https://smallball-bot.bamafan425.workers.dev/timeline',$=i=>document.getElementById(i),KEY='sbclan-admin';
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const btn=(c,x,f)=>{const b=el('button',c,x);b.type='button';b.addEventListener('click',()=>f(b));return b};
const ERAS=['First pitch','The golden age','Where\'s Commish?','He\'s back','The clan years','Lights out','While SmallBall was away','It\'s back'],KIND={memory:'Memory',life:'Life story',picture:'Picture',page:'Forum page',doc:'Document',video:'Video'};
const SURE={sure:'Claude is sure of the date.',fairly:'Claude is fairly sure of the date.',guess:'The date is Claude\'s guess.',said:'The sender gave the date.'};
const DID={ok:'approved',no:'passed on',down:'took down',undo:'put back on the list'};
let auth=null,line=Promise.resolve();
const raw=o=>fetch(BOT,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({...o,...auth})});
// One at a time, a second apart: the bot keeps one public list and can't take two changes to it at once
const call=(o,quick)=>{const run=()=>raw(o).then(r=>r.json()).catch(()=>({error:'The bot did not answer. Try again in a minute.'}));if(quick)return run();const p=line.then(run);line=p.then(()=>new Promise(r=>setTimeout(r,1100)));return p};
const say=t=>{$('msg').textContent=t};

function item(r,boss){
  const c=el('article','tl-card tl-q'),out=el('p','tl-say'),f=el('div','tl-form');out.setAttribute('role','status');
  c.append(el('small','',(r.k==='there'?'“I was there” on “'+(r.ot||'an item')+'”':r.on?'A note on “'+(r.ot||'an item')+'”':KIND[r.k]||'Item')+' from '+(r.by||'someone who left no name')+', '+new Date(r.at).toLocaleString()));
  if(r.k==='life')c.append(el('p','tl-why','A personal story. Take out last names, addresses, kids\' names and anybody else\'s private news. If you are not sure, pass on it.'));
  if(r.dn)c.append(el('p','tl-warn','Asked to take it down: '+r.dn.map(d=>d.why).join('; ')));
  if(r.flags.length)c.append(el('p','tl-warn','Held for you: '+r.flags.map(x=>x.note||x.kind).join('; ')+'.'+(r.m==='img'&&r.flags.some(x=>/name|contact|code/.test(x.kind))?' A picture can\'t be blacked out, so pass on it if that shows.':'')));
  const F={},add=(k,l,node,v)=>{const id=r.id+k,b=el('label','',l);b.htmlFor=id;node.id=id;node.className='tl-in';node.value=v||'';F[k]=node;f.append(b,node);return node};
  if(!r.on)add('title','Title',el('input'),r.title).maxLength=80;
  if(r.k!=='there'){const t=add('text','Words people will see',el('textarea'),r.text);t.rows=3;t.maxLength=1500}
  if(!r.on){add('date','When',el('input'),r.date).maxLength=40;f.append(el('p','tl-why',r.y?(SURE[r.sure]||'')+' '+(r.why||''):r.k==='life'?'No date, so it goes at the start of “While SmallBall was away”.':'No date, so it goes to “When was this?” and people vote on the era.'))}
  add('by',r.k==='there'?'Name to show':'From (empty shows no name)',el('input'),r.by).maxLength=40;if(r.found)f.append(el('p','tl-why','Found: '+r.found));
  let full=null,hide=null;
  if(r.m)f.append(btn('tl-txt',{img:'Show the picture',vid:'Show the video',pdf:'Open the PDF'}[r.m]||'Download the original',async b=>{b.disabled=true;const x=await raw({do:'file',id:r.id}).catch(()=>null);
    if(!x||!x.ok){b.disabled=false;out.textContent='That file did not load.';return}const u=URL.createObjectURL(await x.blob());let n;
    if(r.m==='img'){n=el('img');n.alt='What was sent in';n.src=u}else if(r.m==='vid'){n=el('video');n.controls=true;n.src=u}else{n=el('a','tl-txt','Open '+(r.name||'the file'));n.href=u;if(r.m==='pdf')n.target='_blank';else n.download=r.name||'file'}b.replaceWith(n)}));
  if(r.w)f.append(btn('tl-txt','Read the words',async b=>{b.disabled=true;const box=el('div'),pg=el('div','tl-page'),h=el('textarea','tl-in'),hl=el('label','','Blacked out, one per line. Emails and phone numbers always are.'),ck=el('input'),cl=el('label','',' Let people read all of this on the timeline');
      pg.tabIndex=0;h.rows=3;h.value=r.hide.join('\n');h.id=r.id+'h';hl.htmlFor=h.id;ck.type='checkbox';cl.prepend(ck);
      const load=async()=>{const x=await call({do:'words',id:r.id,hide:h.value.split('\n')},true);pg.textContent=x.t||x.error};h.addEventListener('change',load);box.append(pg,hl,h,cl);b.replaceWith(box);full=ck;hide=h;await load()}));
  const row=el('div','tl-row'),act=async(d,b,extra)=>{b.disabled=true;out.textContent='Saving…';const x=await call({do:d,id:r.id,...extra});if(x.ok)c.replaceChildren(el('p','tl-say',{ok:'It is on the timeline.',no:r.st==='ok'?'Taken down.':'Passed. Nobody saw it.',keep:'It stays up.'}[d]));else{b.disabled=false;out.textContent=x.error}};
  const yes=b=>act('ok',b,{...Object.fromEntries(Object.entries(F).map(([k,n])=>[k,n.value])),full:!!(full&&full.checked),...(hide?{hide:hide.value.split('\n')}:{})});
  if(r.st==='ok')row.append(btn('go tl-sm','Take it down',b=>act('no',b)),btn('tl-txt','Keep it up',b=>act('keep',b)));else row.append(btn('go tl-sm','Put it on the timeline',yes),btn('tl-txt','No thanks',b=>act('no',b)));
  c.append(f,row,out);return c}

async function load(){
  say('Loading…');const o=await call({do:'all'},true);if(!o.ok){say(o.error);if(!auth.key)$('mail').replaceChildren(mailBox({button:'Check code',done:enter}));return false}
  $('sign').hidden=true;$('sign').style.display='none';say(o.items.length?o.items.length+' waiting.':'Nothing is waiting for you.');const L=$('list');
  L.replaceChildren(...o.items.map(r=>item(r,o.boss)));
  if(o.held)L.append(el('p','tl-say',o.held+' more held for Slip.'));if(o.mine)L.append(el('p','tl-say',o.mine+' of your own waiting for someone else to check.'));
  if(!o.boss)return true;
  const list=(h,A,none)=>{const s=el('section','sec'),u=el('ul','tl-log');s.append(el('h2','',h));A.forEach(([t,...b])=>{const li=el('li','',null);li.append(el('span','',t),...b);u.append(li)});s.append(A.length?u:el('p','',none));L.append(s)};
  const then=x=>async b=>{b.disabled=true;const r=await call(x);if(r.ok)load();else say(r.error)};
  if(o.float.length)list('Waiting for a date',o.float.map(x=>{const n=x.v.reduce((a,b)=>a+b,0),i=x.v.indexOf(Math.max(...x.v));return[x.title+(n?': '+x.v[i]+' of '+n+' say '+ERAS[i]:': no votes yet'),btn('tl-txt','Put it back on the list to date it',then({do:'undo',id:x.id}))]}));
  list('Super users',o.cand.map(c=>[c.n+' has '+c.c+' approved items',btn('go tl-sm','Make super user',then({do:'super',eh:c.eh}))]).concat(o.su.map(s=>[s.n,btn('tl-txt','Remove',then({do:'unsuper',eh:s.eh}))])),'None yet. People show up here once 10 of their items are approved.');
  list('Who did what',o.log.map((l,i)=>[l.who+' '+(DID[l.what]||l.what)+' “'+l.title+'”, '+new Date(l.at).toLocaleString()].concat(l.what!=='undo'&&o.log.findIndex(z=>z.id===l.id)===i?[btn('tl-txt','Undo',then({do:'undo',id:l.id}))]:[])),'Nothing yet.');
  return true}
async function enter(m){auth={email:m.e,ek:m.k};if(!(await load()))throw new Error($('msg').textContent)}
$('kf').addEventListener('submit',async e=>{e.preventDefault();const k=$('key').value.trim();if(!k)return;auth={key:k};if(await load())try{sessionStorage.setItem(KEY,k)}catch(x){}});
let k='';try{k=sessionStorage.getItem(KEY)||''}catch(e){}
if(k){auth={key:k};load()}
$('mail').replaceChildren(mailBox({reuse:true,button:'Open the list',done:enter}));
}
