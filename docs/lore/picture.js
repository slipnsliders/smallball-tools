/* 🧵 Unofficial Timeline of SmallBall: a picture is opened and redrawn in the browser before it is sent. Used by timeline.js and add/add.js. */
async function tlPicture(f){   // redrawn at 1800 px at most: smaller, and without the hidden details photos carry
  const u=URL.createObjectURL(f);try{const i=new Image();i.src=u;await i.decode();const k=Math.min(1,1800/Math.max(i.naturalWidth,i.naturalHeight)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(i.naturalWidth*k));c.height=Math.max(1,Math.round(i.naturalHeight*k));
    const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(i,0,0,c.width,c.height);const b=await new Promise(r=>c.toBlob(r,'image/jpeg',.88));if(!b)throw 0;return b}
  catch(e){throw new Error('This browser can\'t open that picture. Try saving it as a JPG or PNG.')}finally{URL.revokeObjectURL(u)}}
