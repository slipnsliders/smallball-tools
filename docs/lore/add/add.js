/* 🧵 "Add something" on the Unofficial Timeline of SmallBall. Files are opened here first: pictures are redrawn (which drops
   where a photo was taken) and saved pages, Word and text files give up their words. The bot (discord-bot/worker.js,
   timelineRoute) has Claude say what each one is; the sender fixes that and sends it to the approval list.
   Email codes come from ../../clans/clans.js (mailBox, mailKeep). */
{
const BOT='https://smallball-bot.bamafan425.workers.dev/timeline',$=i=>document.getElementById(i);
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const post=o=>fetch(BOT,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(o)}).then(r=>r.json()).catch(()=>({error:'The timeline did not answer. Try again in a minute.'}));
const NAME='sb-tl-name',KINDS=[['memory','A memory'],['picture','A picture'],['page','A forum page'],['doc','A document'],['video','A video']];
const SURE={sure:'Sure about the date',fairly:'Fairly sure about the date',guess:'The date is a guess',none:'No idea when this is from'};
const who=()=>$('tl-name').value.trim(),me=()=>{const m=typeof mailKeep!=='undefined'&&mailKeep.get();return m&&$('tl-credit').dataset.on?{email:m.e,ek:m.k}:{}};
try{$('tl-name').value=localStorage.getItem(NAME)||''}catch(e){}
$('tl-name').addEventListener('change',()=>{try{localStorage.setItem(NAME,who())}catch(e){}});
const named=say=>{if(who().length>1)return true;say.textContent='Add your forum name at the top first.';$('tl-name').focus();return false};

// ---- words out of files ----
const BLOCK=/^(P|DIV|TR|TABLE|LI|UL|OL|H[1-6]|BLOCKQUOTE|PRE|HR|SECTION|ARTICLE|FIELDSET|DL|DT|DD)$/;
function htmlWords(html){
  const d=new DOMParser().parseFromString(html,'text/html');d.querySelectorAll('script,style,noscript,template,select,textarea,iframe').forEach(x=>x.remove());
  let out='';(function walk(n){for(const c of n.childNodes){if(c.nodeType===3)out+=c.data.replace(/\s+/g,' ');else if(c.nodeType===1){const b=BLOCK.test(c.tagName);if(b||c.tagName==='BR')out+='\n';walk(c);if(b)out+='\n';else if(c.tagName==='TD'||c.tagName==='TH')out+=' '}}})(d.body);
  return(d.title?d.title.trim()+'\n\n':'')+out.replace(/[ \t\u00a0]+/g,' ').replace(/ ?\n ?/g,'\n').replace(/\n{3,}/g,'\n\n').trim()}
const decode=(b,cs)=>{try{return new TextDecoder(cs||'utf-8').decode(b)}catch(e){return new TextDecoder().decode(b)}};
const bytes=s=>Uint8Array.from(s,c=>c.charCodeAt(0)&255);
function mhtmlWords(buf){   // a page saved with "Save as, single file": take its first web page part
  const raw=new TextDecoder('latin1').decode(buf),bm=/boundary="?([^"\r\n;]+)"?/i.exec(raw.slice(0,4000));if(!bm)return '';
  for(const part of raw.split('--'+bm[1])){const i=part.search(/\r?\n\r?\n/);if(i<0)continue;const h=part.slice(0,i);if(!/content-type:\s*text\/html/i.test(h))continue;
    let body=part.slice(i).replace(/^\r?\n\r?\n/,'');const enc=(/transfer-encoding:\s*([\w-]+)/i.exec(h)||[])[1]||'',cs=(/charset="?([\w-]+)/i.exec(h)||[])[1];
    if(/quoted/i.test(enc))body=body.replace(/=\r?\n/g,'').replace(/=([0-9a-f]{2})/gi,(m,x)=>String.fromCharCode(parseInt(x,16)));
    else if(/base64/i.test(enc))body=atob(body.replace(/\s/g,''));
    return htmlWords(decode(bytes(body),cs||(/charset=["']?([\w-]+)/i.exec(body.slice(0,3000))||[])[1]))}
  return ''}
async function docxWords(buf){   // a Word file is a zip: find word/document.xml in its list of contents and unpack it
  const v=new DataView(buf),n=buf.byteLength;let e=n-22;while(e>=0&&v.getUint32(e,true)!==0x06054b50)e--;if(e<0)return '';
  let p=v.getUint32(e+16,true);for(let i=v.getUint16(e+10,true);i>0;i--){
    const how=v.getUint16(p+10,true),size=v.getUint32(p+20,true),nl=v.getUint16(p+28,true),at=v.getUint32(p+42,true),name=decode(new Uint8Array(buf,p+46,nl));
    if(name==='word/document.xml'){const from=at+30+v.getUint16(at+26,true)+v.getUint16(at+28,true),z=new Uint8Array(buf,from,size);
      const xml=how?await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text():decode(z),d=new DOMParser().parseFromString(xml,'text/xml');
      return[...d.getElementsByTagName('w:p')].map(q=>[...q.getElementsByTagName('*')].map(x=>x.tagName==='w:t'?x.textContent:x.tagName==='w:tab'||x.tagName==='w:br'?' ':'').join('')).join('\n').trim()}
    p+=46+nl+v.getUint16(p+30,true)+v.getUint16(p+32,true)}
  return ''}
async function picture(f){   // redrawn at 1800 px at most: smaller, and without the hidden details photos carry
  const u=URL.createObjectURL(f);try{const i=new Image();i.src=u;await i.decode();const k=Math.min(1,1800/Math.max(i.naturalWidth,i.naturalHeight)),c=el('canvas');c.width=Math.max(1,Math.round(i.naturalWidth*k));c.height=Math.max(1,Math.round(i.naturalHeight*k));
    const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(i,0,0,c.width,c.height);const b=await new Promise(r=>c.toBlob(r,'image/jpeg',.88));if(!b)throw 0;return b}
  catch(e){throw new Error('This browser can\'t open that picture. Try saving it as a JPG or PNG.')}finally{URL.revokeObjectURL(u)}}
async function open(f){   // → { body, text }
  const n=f.name.toLowerCase();if(/^image\//.test(f.type)||/\.(jpe?g|png|webp|gif|heic|bmp)$/.test(n))return{body:await picture(f),text:''};
  const vid=/^video\//.test(f.type)||/\.(mp4|mov|webm)$/.test(n);if(f.size>(vid?50:8)*1048576)throw new Error(vid?'That video is too big. 50 MB at most.':'That file is too big. Documents can be 8 MB.');
  if(vid||/\.pdf$/.test(n))return{body:f,text:''};
  if(!/\.(mhtml?|html?|txt|md|eml|log|docx)$/.test(n))throw new Error('That kind of file can\'t go on the timeline. Send a picture, a video, a PDF, a Word or text file, or a saved web page.');
  const b=await f.arrayBuffer();let text='';
  try{text=/\.docx$/.test(n)?await docxWords(b):/\.(mhtml?|eml)$/.test(n)?mhtmlWords(b):/\.html?$/.test(n)?htmlWords(decode(b,(/charset=["']?([\w-]+)/i.exec(new TextDecoder('latin1').decode(b.slice(0,3000)))||[])[1])):decode(b)}catch(e){}
  if(!text.trim())throw new Error('There were no words in that file we could read. Try a screenshot of it instead.');
  return{body:f,text:text.slice(0,600000)}}

// ---- one file: open it, send it up, have it sorted, let the sender fix it ----
const field=(f,id,label,node,v)=>{const l=el('label','',label);l.htmlFor=id;node.id=id;node.className='tl-in';if(v!=null)node.value=v;f.append(l,node);return node};
let n=0,line=Promise.resolve();
function take(f){
  const box=el('article','tl-card c tl-item'),h=el('h3','',f.name),steps=el('ol','tl-steps'),S=['Opening the file','Sending it safely','Claude is reading it to see what it is and when it\'s from'].map(t=>el('li','',t)),say=el('p','tl-say');
  say.setAttribute('role','status');steps.append(...S);box.append(h,steps,say);$('tl-items').prepend(box);
  const at=i=>S.forEach((s,j)=>{s.className=j<i?'done':j===i?'on':''});
  line=line.then(async()=>{try{
    at(0);const o=await open(f);at(1);
    const r=await fetch(BOT+'/up?n='+encodeURIComponent(f.name.slice(0,120)),{method:'POST',body:o.body}).then(r=>r.json()).catch(()=>({error:'It did not go through. Check your connection and try again.'}));if(!r.ok)throw new Error(r.error);
    at(2);const s=await post({do:'sort',id:r.id,tok:r.tok,text:o.text});fix(box,f,r,s.ok?s.g:{k:r.m==='img'?'picture':r.m==='vid'?'video':'doc',title:'',text:'',date:'',sure:'none',flags:[]},o.body)
  }catch(e){steps.remove();say.textContent=e.message;const x=el('button','tl-txt','Close');x.type='button';x.onclick=()=>box.remove();box.append(x)}})}
function fix(box,file,up,g,body){
  const f=el('form','tl-form'),id='it'+(++n),say=el('p','tl-say');say.setAttribute('role','status');box.replaceChildren(el('h3','',g.read?'Here\'s what we think it is':up.m==='vid'?'Tell us what this video is':'Tell us what this is'));
  if(up.m==='img'){const i=el('img');i.src=URL.createObjectURL(body);i.alt='The picture you picked';box.append(i)}else box.append(el('p','',file.name));
  if(!g.read)box.append(el('p','',up.m==='vid'?'Claude can\'t watch videos, so this part is yours.':'It couldn\'t be read for you just now. Fill it in and send it anyway.'));
  if(g.found)box.append(el('p','','Found: '+g.found));
  if(g.flags.length&&g.read)box.append(el('p','tl-warn','Slip will check this one himself before anyone sees it. Spotted: '+g.flags.join('; ')+'.'));
  const t=field(f,id+'t','Title',el('input'),g.title);t.maxLength=80;t.required=true;
  const x=field(f,id+'x','What is it?',el('textarea'),g.text);x.rows=3;x.maxLength=1500;
  const d=field(f,id+'d','When is it from? A year, a season or "no idea" is fine.',el('input'),g.date);d.maxLength=40;
  if(g.read)f.append(el('p','tl-why',SURE[g.sure]+(g.why?'. '+g.why:'.')));
  const k=field(f,id+'k','Kind',el('select'));KINDS.forEach(([v,l])=>{const o=el('option','',l);o.value=v;k.append(o)});k.value=g.k;
  const go=el('button','go tl-sm','Send it in'),no=el('button','tl-txt','Never mind'),row=el('div','tl-row');no.type='button';no.onclick=()=>box.remove();row.append(go,no);f.append(row,say);box.append(f);
  f.addEventListener('submit',async e=>{e.preventDefault();if(!named(say))return;go.disabled=true;say.textContent='Sending…';
    const r=await post({do:'send',id:up.id,tok:up.tok,k:k.value,title:t.value,text:x.value,date:d.value,by:who(),...me()});
    if(r.ok)box.replaceChildren(el('h3','',t.value),el('p','tl-say','Thanks! It goes on the timeline once someone checks it.'));else{go.disabled=false;say.textContent=r.error||'That did not work. Try again.'}})}

const pick=$('tl-file'),drop=$('tl-drop');
pick.addEventListener('change',()=>{[...pick.files].slice(0,12).forEach(take);pick.value=''});
drop.addEventListener('dragover',e=>{e.preventDefault();drop.classList.add('over')});drop.addEventListener('dragleave',()=>drop.classList.remove('over'));
drop.addEventListener('drop',e=>{e.preventDefault();drop.classList.remove('over');[...e.dataTransfer.files].slice(0,12).forEach(take)});
$('tl-mem').addEventListener('submit',async e=>{e.preventDefault();const f=e.target,say=$('tl-msay'),go=f.querySelector('button');if(!named(say))return;go.disabled=true;say.textContent='Sending…';
  const r=await post({do:'send',k:'memory',title:f.title.value,text:f.words.value,date:f.when.value,by:who(),hp:f.website.value,...me()});go.disabled=false;
  if(r.ok){f.reset();say.textContent='Thanks! It goes on the timeline once someone checks it. Got another one?'}else say.textContent=r.error||'That did not work. Try again.'});

// ---- credit toward becoming a super user ----
async function credit(m){const c=$('tl-credit'),r=await post({do:'me',email:m.e,ek:m.k});if(!r.ok)throw new Error(r.gone?'That sign-in ran out. Get a new code.':r.error||'That did not work.');c.dataset.on='1';
  c.replaceChildren(el('p','',r.su?'You are a super user. ':'Signed in. What you send now counts. '+r.n+' of '+r.need+' approved so far.'));if(r.su){const a=el('a','','Open the approval list');a.href='../review/';c.firstChild.append(a)}}
if(typeof mailBox!=='undefined'){const box=()=>$('tl-credit').replaceChildren(mailBox({button:'Check code',done:credit})),m=mailKeep.get();if(m)credit(m).catch(box);else box()}
}
