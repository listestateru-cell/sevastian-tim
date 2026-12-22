'use strict';
(()=>{
 const $=s=>document.querySelector(s), all=s=>Array.from(document.querySelectorAll(s));
 const notice=$('.feedback');
 let timer;
 function tell(msg){notice.textContent=msg;notice.hidden=false;clearTimeout(timer);timer=setTimeout(()=>notice.hidden=true,3100)}
 async function copy(s){
   try{await navigator.clipboard.writeText(s);return true}catch{
     const box=document.createElement('textarea');
     box.readOnly=true;box.className='helper';box.value=s;
     document.body.append(box);box.focus();box.select();box.setSelectionRange(0,s.length);
     let ok=false;try{ok=document.execCommand('copy')}catch{}box.remove();return ok;
   }
 }
 all('[data-copy]').forEach(btn=>btn.addEventListener('click',async()=>{
   const key=btn.dataset.copy;
   if(await copy(words.from[key])){
    tell('Весь промпт скопирован');
    const label=btn.querySelector('span');label.textContent='Скопировано';setTimeout(()=>label.textContent='Скопировать промпт',2300);
   }else{
    const box=document.createElement('textarea');
    box.value=words.from[key];box.readOnly=true;box.setAttribute('aria-label','Промпт для ручного копирования');box.style.cssText='width:100%;height:180px;padding:12px;font-size:16px';
    btn.parentNode.after(box);box.focus();box.select();box.setSelectionRange(0,box.value.length);tell('Текст выделен. Скопируйте его вручную.');box.addEventListener('blur',()=>box.remove(),{once:true});
   }
 }));
 const share=$('#shareHeads');
 if(location.protocol==='file:')share.hidden=true;
 share.addEventListener('click',async()=>{
   let url=new URL(location.href);url.hash='';url.search='';url.pathname=url.pathname.replace(/index\.html$/,'');
   if(navigator.share){try{await navigator.share({title:document.title,url:url.href});return}catch(e){if(e.name==='AbortError')return}}
   if(await copy(url.href))tell('Ссылка скопирована');else window.prompt('Скопируйте ссылку',url.href);
 });
 all('[data-open]').forEach(x=>x.addEventListener('click',()=>{
   let target=$('#'+x.dataset.open);target.open=true;target.scrollIntoView({block:'center'});target.querySelector('summary').focus({preventScroll:true});
 }));
 all('[data-expand]').forEach(btn=>{
   const details=Array.from(btn.closest('.inside').querySelectorAll('details'));
   function refresh(){btn.textContent=details.every(x=>x.open)?'Свернуть всё':'Раскрыть всё'}
   details.forEach(d=>d.addEventListener('toggle',refresh));refresh();
   btn.addEventListener('click',()=>{const state=details.some(x=>!x.open);details.forEach(x=>x.open=state);refresh()});
 });
 let sel=4;
 const player=$('#player'),chapter=$('#chapter');
 const strip=all('[data-moment]'),showTime=t=>t.toFixed(1).replace('.',',')+' с';
 function show(i){
   sel=i;
   chapter.textContent=showTime(words.timing[i])+' · '+words.titles[i+1];
   strip.forEach((el,j)=>el.setAttribute('aria-pressed',String(j===i)));
   const art=$('#art');
   if(frames[i]){art.src=frames[i];art.alt='Кадр из вашего видео';$('#artLabel').textContent='Ваш ролик'}
 }
 let pending;
 function choose(i){
   player.pause();show((i+7)%7);pending=words.timing[sel];
   if(!player.readyState){if(frames.length)player.poster=strip[sel].querySelector('img').src;player.preload="auto";player.load();return}
   player.currentTime=pending;pending=null;
 }
 player.addEventListener('loadedmetadata',()=>{if(pending!=null){player.currentTime=pending;pending=null}});
 player.addEventListener('timeupdate',()=>{
   if(pending!=null)return;
   let i=words.timing.reduce((best,t,j)=>Math.abs(t-player.currentTime)<Math.abs(words.timing[best]-player.currentTime)?j:best,0);
   if(i!==sel)show(i);
 });
 strip.forEach((el,i)=>el.addEventListener('click',()=>{choose(i);$('#demo').scrollIntoView({block:'center'})}));
 all('[data-shift]').forEach(btn=>btn.addEventListener('click',()=>choose(sel+Number(btn.dataset.shift))));
 const input=$('#localMovie'),note=$('#compareNote'),pairs=$('#pairs'),initial=$('#art').src;
 const frames=[],demoUrl=player.src,demoPoster=player.poster;
 function eventOnce(v,type){return new Promise((resolve,reject)=>{
    const finish=()=>{clearTimeout(timeout);v.removeEventListener(type,done);v.removeEventListener('error',fail)};
    const done=()=>{finish();resolve()},fail=()=>{finish();reject(Error('Не удалось открыть видео. Выберите MP4 с кодеком H.264.'))};
    let timeout=setTimeout(fail,18000);v.addEventListener(type,done);v.addEventListener('error',fail)
 })}
 input.addEventListener('change',async()=>{
    const file=input.files[0];if(!file)return;
    input.disabled=true;note.textContent='Читаю видео на вашем устройстве…';pairs.hidden=true;pairs.replaceChildren();
    frames.forEach(url=>URL.revokeObjectURL(url));frames.length=0;
    player.pause();pending=null;
    if(!$('#art').hidden){player.src=demoUrl;player.poster=demoPoster;$('#stage').classList.remove('personal');$('#art').hidden=true;}
    $('#art').src=initial;$('#artLabel').textContent='HappyWan';$('#art').alt='Кадр из HappyWan';
    player.setAttribute('aria-label','Сравнение 3D-превиза и ролика HappyWan');
    const v=document.createElement('video'),src=URL.createObjectURL(file);
    v.muted=true;v.playsInline=true;v.preload='auto';
    try{
       const ready=eventOnce(v,'loadedmetadata');v.src=src;await ready;
       if(!(v.duration>=14.15&&v.duration<=15.5))throw Error('Для сравнения нужен полный ролик длительностью 15 секунд.');
       const c=document.createElement('canvas');c.width=v.videoWidth;c.height=v.videoHeight;
       const ctx=c.getContext('2d');
       for(const [i,t] of words.timing.entries()){
          let ready=eventOnce(v,'seeked');v.currentTime=t;await ready;
          ctx.drawImage(v,0,0);
          const blob=await new Promise(r=>c.toBlob(r,'image/png'));if(!blob)throw Error('Не удалось сохранить кадр.');
          const url=URL.createObjectURL(blob);frames.push(url);
          const a=document.createElement('a');a.href=url;a.download='HappyWan-'+t.toFixed(1)+'s.png';
          const shot=document.createElement('img');shot.alt='Кадр из вашего видео';shot.src=url;
          a.append(strip[i].querySelector('img').cloneNode(),shot,showTime(t));pairs.append(a);
          note.textContent='Готово кадров — '+(i+1)+' из 7';
       }
       $('#stage').classList.add('personal');$('#art').hidden=false;
       player.src=$('.dlstrip a').href;player.muted=true;player.setAttribute('aria-label','Превиз для сравнения с вашим роликом');choose(sel);pairs.hidden=false;note.textContent='Сверху превиз, снизу ваш ролик. Нажмите на пару, чтобы сохранить кадр из ролика в PNG.';
    }catch(e){frames.forEach(url=>URL.revokeObjectURL(url));frames.length=0;note.textContent=e.message||'Не удалось открыть файл.'}
    finally{v.removeAttribute('src');v.load();URL.revokeObjectURL(src);input.disabled=false;input.value=''}
 });
})();
