'use strict';
const one = s=>document.querySelector(s);
const tabs=[...document.querySelectorAll('[data-tab]')];
const content=one('#text'),toggle=one('#toggle'),statusLine=one('#status');
let selected=0, timer;
const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
function collapse(open) {
  content.classList.toggle('expanded',open);
  toggle.setAttribute('aria-expanded',String(open));
  toggle.querySelector('span').textContent=open?'Свернуть':'Весь промпт';
}
function reset(){
  clearTimeout(timer);
  statusLine.textContent='';
  statusLine.classList.toggle('manual',false);
  one('#copyBtn span').textContent='Скопировать промпт';
  one('#copyBtn use').setAttribute('href','#copy');
  one('#share span').textContent='Скопировать ссылку';
}
function choose(n,write=true){
  if(!prompts[n])n=0;
  reset();
  selected=n;
  const p=prompts[n];
  tabs.forEach((t,i)=>t.setAttribute('aria-pressed',String(i===n)));
  one('#instruction').textContent=p.instructions;
  content.textContent=p.text;
  one('#saveBtn').href=p.id+'.txt';
  collapse(false);
  if(write){
    const next=new URL(location.href);
    next.hash='';
    if(n)next.searchParams.set('p',p.id);else next.searchParams.delete('p');
    try{history.replaceState(null,'',next)}catch{}
  }
}
const url = new URL(location.href);
choose(prompts.findIndex(p=>p.id===url.searchParams.get('p')),false);
tabs.forEach((button,n)=>button.addEventListener('click',()=>choose(n)));
function reveal(){
  choose(2);
  one('.tabs').scrollIntoView({block:'nearest',behavior:reduced.matches?'instant':'smooth'});
  tabs[2].focus({preventScroll:true});
}
one('#photo').addEventListener('click',reveal);
one('.photoLink').addEventListener('click',()=>{reveal();one('.tabs').scrollIntoView({block:'start'});});
toggle.addEventListener('click',()=>{
  const open=toggle.getAttribute('aria-expanded')!=='true';
  collapse(open);
  if(!open)one('.tabs').scrollIntoView({block:'start'});
});
async function copyText(text){
  try{await navigator.clipboard.writeText(text);return true}
  catch{
    const box=document.createElement('textarea');
    box.value=text;box.className='helper';box.readOnly=true;
    const prev=document.activeElement;
    document.body.append(box);box.focus();box.select();box.setSelectionRange(0,text.length);
    let ok=false;
    try{ok=document.execCommand('copy')}catch{}
    box.remove();prev?.focus({preventScroll:true});return ok;
  }
}
one('#copyBtn').addEventListener('click',async()=>{
  reset();
  const i=selected;
  const ok=await copyText(prompts[i].text);
  if(i!==selected)return;
  if(ok){
    one('#copyBtn span').textContent='Скопировано';
    one('#copyBtn use').setAttribute('href','#ok');
    statusLine.textContent='Весь промпт «'+prompts[i].title+'» в буфере обмена.';
    timer=setTimeout(reset,2300);
  }else{
    collapse(true);
    const r=document.createRange(),s=window.getSelection();r.selectNodeContents(content);s.removeAllRanges();s.addRange(r);
    statusLine.classList.add('manual');
    statusLine.textContent='Текст выделен. Скопируйте его вручную или скачайте TXT.';
  }
});
if(location.protocol==='file:'||['localhost','127.0.0.1'].includes(location.hostname))one('#share').hidden=true;
one('#share').addEventListener('click',async()=>{
  reset();
  const dest=new URL(location.href);
  dest.search='';dest.hash='';dest.pathname=dest.pathname.replace(/index\.html$/,'');
  if(selected)dest.searchParams.set('p',prompts[selected].id);
  if(await copyText(dest.href)){one('#share span').textContent='Ссылка скопирована';timer=setTimeout(reset,2300)}
  else window.prompt('Скопируйте адрес страницы',dest.href);
});
