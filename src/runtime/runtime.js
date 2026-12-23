const CFG=window.__DECK__,PLAN=CFG.plan;
const CLK='<svg class="ic "><use href="#i-clock"/></svg>';
const $=id=>document.getElementById(id);
const stage=$('stage'),view=$('view'),slides=[...document.querySelectorAll('.slide')],notes=$('notes');
const TOTAL=PLAN.reduce((a,x)=>a+x[0],0)*60, CUM=[];PLAN.reduce((a,x)=>(CUM.push(a),a+x[0]*60),0);
let i=0,elapsed=0,running=false,last=0,GUION=CFG.notas,voiceOn=false,subOn=true,slideE0=0,timers=[],narrId=0;
const fmt=s=>{s=Math.max(0,Math.round(s));return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')};
$('total').textContent=fmt(TOTAL);

/* escala */
function fit(){const w=view.clientWidth,h=view.clientHeight,s=Math.min(w/1920,h/1080);stage.style.transform=`translate(-50%,-50%) scale(${s})`}
addEventListener('resize',fit);

/* línea de tiempo */
const segs=$('segs');
PLAN.forEach((p,k)=>{const d=document.createElement('div');d.className='seg';d.style.flex=p[0]+' 1 0';d.innerHTML=`<div class="fill"></div><span>${k+1} · ${p[1]}</span>`;d.title=`${p[1]} · plan ${fmt(p[0]*60)}`;d.onclick=e=>{e.stopPropagation();go(k)};segs.appendChild(d)});
const segEls=[...segs.querySelectorAll('.seg')];
PLAN.forEach(()=>$('mini-s').appendChild(document.createElement('i')).appendChild(document.createElement('b')));
const miniEls=[...$('mini-s').children];
function tick(){
  const now=performance.now();if(running){elapsed+=(now-last)/1000}last=now;
  $('clock').textContent=fmt(elapsed);
  const {B,before}=budgets(),here=spent[i]+Math.max(0,elapsed-slideE0),target=B[i],left=target-here,frac=Math.min(1,here/target);
  const col=here>target?'#ff7a90':here>target*.85?'#ffb92e':'#6be28f';
  segEls.forEach((el,k)=>{el.style.flex=B[k]+' 1 0';
    el.querySelector('.fill').style.width=(k===i?frac*100:0)+'%';
    el.classList.toggle('done',k<i);el.classList.toggle('cur',k===i);el.classList.toggle('over',k===i&&here>target)});
  const c=segEls[i];$('head').style.left=(c.offsetLeft+frac*c.offsetWidth)+'px';
  miniEls.forEach((el,k)=>{el.style.flex=B[k]+' 1 0';el.firstChild.style.width=(k===i?frac*100:0)+'%';
    el.classList.toggle('done',k<i);el.classList.toggle('over',k===i&&here>target)});
  const upTo=CUM[i]+PLAN[i][0]*60,rest=upTo-elapsed;
  $('mini-t').innerHTML=`<span>${i+1}/${slides.length} ${PLAN[i][1]}</span><span>hasta aquí ${fmt(elapsed)} de ${fmt(upTo)}</span><span class="${rest<0?'bad':rest<upTo*.1?'warn':'ok'}">${rest>=0?fmt(rest):fmt(-rest)}</span><span>total ${fmt(elapsed)} / ${fmt(TOTAL)}</span>`;
  const bar=$('bar');bar.style.width=(frac*100)+'%';bar.style.background=col;
  const base=PLAN[i][0]*60;
  $('tl-info').innerHTML=`<b>${i+1}/${slides.length} · ${PLAN[i][1]}</b> · ${CLK} a batir <b>${fmt(target)}</b>`+(Math.abs(target-base)>3?` <span style="opacity:.7">(guion ${fmt(base)})</span>`:'')+` · llevas <b style="color:${col}">${fmt(here)}</b> · `+(left>=0?`<b style="color:${col}">${fmt(left)}</b>`:`<b style="color:#ff7a90">${fmt(-left)}</b>`);
  const pace=$('pace'),dev=before-CUM[i];
  if(!running&&elapsed===0){pace.textContent='reloj parado · pulsa → para empezar';pace.className=''}
  else if(elapsed>TOTAL){pace.textContent='fuera de tiempo +'+fmt(elapsed-TOTAL);pace.className='bad'}
  else if(dev>5){pace.textContent='vas '+fmt(dev)+' por detrás: las siguientes se acortan';pace.className=dev>30?'bad':'warn'}
  else if(dev<-5){pace.textContent='vas '+fmt(-dev)+' por delante: las siguientes se alargan';pace.className='ok'}
  else{pace.textContent='a ritmo';pace.className='ok'}
  requestAnimationFrame(tick)}
const spent=PLAN.map(()=>0),visited=PLAN.map(()=>false);
const eff=k=>visited[k]?spent[k]:PLAN[k][0]*60;
function budgets(){let before=0;for(let k=0;k<i;k++)before+=eff(k);
  const end=CUM[i]+PLAN[i][0]*60;
  return{B:PLAN.map((p,k)=>k<i?Math.max(1,eff(k)):k===i?Math.max(5,end-before):p[0]*60),before}}

/* contadores */
function parseEs(t){const m=t.trim().match(/^(≈ ?)?([\d.,]+)(.*)$/);if(!m)return null;let n=m[2],dec=0;
  if(n.includes(',')){dec=n.split(',')[1].length;n=n.replace(/\./g,'').replace(',','.')}else if(/^\d{1,3}(\.\d{3})+$/.test(n)){n=n.replace(/\./g,'')}
  const v=parseFloat(n);if(isNaN(v)||(!dec&&v>=1900&&v<=2100))return null;return{pre:m[1]||'',v,dec,suf:m[3]}}
function counter(el){if(el._c===undefined)el._c=parseEs(el.textContent);const c=el._c;if(!c||el.dataset.final===undefined&&(el.dataset.final=el.textContent));
  if(!c)return;const t0=performance.now(),D=900;
  (function f(now){const k=Math.min(1,(now-t0)/D),e=1-Math.pow(1-k,3),v=c.v*e;
    el.textContent=c.pre+v.toLocaleString('es-ES',{minimumFractionDigits:c.dec,maximumFractionDigits:c.dec})+c.suf;
    if(k<1)requestAnimationFrame(f);else el.textContent=el.dataset.final})(t0)}

const steps=s=>[...s.querySelectorAll('.step:not(.sigue)')];
function animBars(s){s.querySelectorAll('.br').forEach((b,k)=>setTimeout(()=>b.querySelector('.f').style.width=(parseFloat(b.dataset.v)/parseFloat(b.parentNode.dataset.max)*100)+'%',250+k*90))}
function resetBars(s){s.querySelectorAll('.br .f').forEach(f=>f.style.width='0')}
const gt=k=>(GUION[k]&&GUION[k].texto)||'';
function updNotes(){$('nn').textContent=(i+1)+' / '+slides.length+' · '+PLAN[i][1];$('ntxt').innerHTML='<b>'+fmt(PLAN[i][0]*60).slice(1)+'</b>\n'+gt(i);
  $('nnext').innerHTML=i<slides.length-1?`<b>${i+2} · ${PLAN[i+1][1]}</b><br>${gt(i+1)}`:'— fin —'}
/* tema propio de una diapositiva: cambia las variables mientras está en pantalla */
let puestas=[];
function aplicarTema(n){puestas.forEach(k=>view.style.removeProperty(k));const t=CFG.temas[n];puestas=t?Object.keys(t):[];puestas.forEach(k=>view.style.setProperty(k,t[k]))}
/* auto-ajuste: si el contenido no cabe, se reduce hasta que entre */
function ajustar(){
  document.body.classList.add('midiendo');
  slides.forEach((s,k)=>{
    const c=s.querySelector(':scope>.grow');if(!c||s.dataset.ajustar==='no')return;
    const hijos=[...c.children],alinea=c.style.justifyContent;
    hijos.forEach(h=>h.style.zoom='');c.style.justifyContent='flex-start';
    let z=1;while(z>.5&&(c.scrollHeight>c.clientHeight+4||c.scrollWidth>c.clientWidth+4)){z-=.04;hijos.forEach(h=>h.style.zoom=z.toFixed(2))}
    c.style.justifyContent=alinea;s.dataset.zoom=z<.999?z.toFixed(2):'';
    if(s.dataset.zoom)console.warn('diapositiva '+(k+1)+': contenido reducido al '+Math.round(z*100)+' % para que quepa')});
  document.body.classList.remove('midiendo')}
addEventListener('load',ajustar);
if(document.fonts)document.fonts.ready.then(ajustar);
document.querySelectorAll('.slide video').forEach(v=>v.addEventListener('loadedmetadata',ajustar));
function go(n,keep){
  n=Math.max(0,Math.min(slides.length-1,n));
  slides.forEach((s,k)=>{s.classList.toggle('on',k===n);s.classList.toggle('past',k<n)});
  const s=slides[n];
  aplicarTema(n);
  if(i!==n){resetBars(slides[i]);slides[i].querySelectorAll('video').forEach(v=>v.pause())}
  if(i!==n){spent[i]+=Math.max(0,elapsed-slideE0);visited[i]=true}
  i=n;
  s.querySelectorAll('video[data-auto]').forEach(v=>{if(!keep)v.currentTime=0;v.play().catch(()=>{})});
  s.querySelectorAll('.step').forEach(e=>e.classList.toggle('show',!!keep&&!e.classList.contains('fuente-yaml')));
  if(s.querySelector('.br')){resetBars(s);animBars(s)}
  if(!keep)s.querySelectorAll('.big').forEach(el=>{if(!el.closest('.step'))counter(el)});
  updNotes();
  slideE0=elapsed;sceneNow=SCENES[n]||[];if(voiceOn)narrate();else stopNarr()
  $('num').textContent=(n+1)+' / '+slides.length;
  
  if(location.hash!=='#'+(n+1))history.replaceState(null,'','#'+(n+1));
  sync();
}
const grupo=e=>e.dataset.g!=null?[...e.parentNode.querySelectorAll(':scope>.step[data-g="'+e.dataset.g+'"]')]:[e];
const ocultar=e=>grupo(e).forEach(x=>x.classList.remove('show'));
function reveal(e){grupo(e).forEach(x=>{x.classList.add('show');x.querySelectorAll('.big').forEach(counter);if(x.classList.contains('big'))counter(x)})}
function start(){if(!running){running=true;last=performance.now()}}
function next(){const s=slides[i],hidden=steps(s).filter(e=>!e.classList.contains('show'));
  if(!running&&elapsed===0){start();if(i===0)return}
  if(hidden.length){reveal(hidden[0]);sync();return}
  if(i<slides.length-1)go(i+1)}
function prev(){const s=slides[i],shown=steps(s).filter(e=>e.classList.contains('show'));
  if(shown.length){ocultar(shown[shown.length-1]);sync();return}
  if(i>0)go(i-1,true)}

/* ---------- voz en off + subtítulos + modo automático ---------- */
const synth=window.speechSynthesis,vsel=$('vsel'),sub=$('sub');
let voices=[];
function loadVoices(){if(!synth)return;voices=synth.getVoices().filter(v=>/^es/i.test(v.lang));
  const q=v=>(/natural|online|premium|enhanced|neural|google/i.test(v.name)?4:0)+(/^es[-_]ES/i.test(v.lang)?2:0)+(/m[oó]nica|paulina|jorge|diego|elvira|alvaro|álvaro|helena|laura/i.test(v.name)?1:0);
  voices.sort((a,b)=>q(b)-q(a));
  const saved=(()=>{try{return localStorage.getItem('proscenio_voz')}catch(e){return null}})();
  vsel.innerHTML=voices.length?voices.map(v=>`<option value="${v.name}">${v.name} (${v.lang})</option>`).join(''):'<option>sin voces es</option>';
  if(saved&&voices.some(v=>v.name===saved))vsel.value=saved}
if(synth){loadVoices();synth.onvoiceschanged=loadVoices}else{$('bvoz').disabled=true}
vsel.onchange=()=>{try{localStorage.setItem('proscenio_voz',vsel.value)}catch(e){};if(voiceOn)narrate()};
vsel.onclick=e=>e.stopPropagation();
const sentences=t=>(t.match(/[^.!?]+[.!?]+(?:\s|$)|[^.!?]+$/g)||[t]).map(x=>x.trim()).filter(Boolean);
function stopNarr(){narrId++;timers.forEach(clearTimeout);timers=[];if(synth)synth.cancel();sub.classList.remove('on')}
function later(fn,ms){timers.push(setTimeout(fn,ms))}
function showSub(t){sub.textContent=t;sub.classList.toggle('on',subOn&&!!t);post({t:'sub',text:t,on:subOn})}
function narrate(){
  stopNarr();
  const my=narrId,text=gt(i);
  const plan=PLAN[i][0]*60000,s=slides[i],st=steps(s);
  if(!voiceOn||!text)return;
  const ss=sentences(text),words=text.split(/\s+/).length;
  const natural=words/2.55;                         /* s a velocidad 1 (~150 palabras/min) */
  const rate=Math.min(1.3,Math.max(.8,natural/(plan/1000*.9)));
  const est=natural/rate,gap=Math.min(2.2,Math.max(.15,(plan/1000*.93-est)/ss.length));
  const voice=voices.find(v=>v.name===vsel.value)||voices[0];
  let k=0;
  (function say(){
    if(my!==narrId)return;
    if(k>=ss.length){showSub('');return}
    const u=new SpeechSynthesisUtterance(ss[k]);u.lang=(voice&&voice.lang)||'es-ES';if(voice)u.voice=voice;u.rate=rate;u.pitch=1;
    u.onstart=()=>{if(my===narrId)showSub(ss[k])};
    u.onend=()=>{if(my!==narrId)return;k++;later(say,gap*1000)};
    u.onerror=()=>{if(my!==narrId)return;k++;later(say,gap*1000)};
    synth.speak(u)})()}
function toggleFs(){try{document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()}catch(e){}setTimeout(fit,300)}
$('bfs').onclick=e=>{e.stopPropagation();toggleFs()};
$('fsb').onclick=e=>{e.stopPropagation();toggleFs()};
view.addEventListener('dblclick',e=>{if(!e.target.closest('a,button,video'))toggleFs()});
document.addEventListener('fullscreenchange',()=>setTimeout(fit,100));
function setCtl(){$('bvoz').classList.toggle('on',voiceOn);$('bsub').classList.toggle('on',subOn)}
function toggleVoz(){voiceOn=!voiceOn;if(voiceOn)start();setCtl();narrate()}
function toggleSub(){subOn=!subOn;setCtl();sub.classList.toggle('on',subOn&&!!sub.textContent);post({t:'sub',text:sub.textContent,on:subOn})}
$('bvoz').onclick=e=>{e.stopPropagation();toggleVoz()};$('bsub').onclick=e=>{e.stopPropagation();toggleSub()};
function setNotes(on){notes.classList.toggle('on',on);setTimeout(fit,380);fit()}
addEventListener('keydown',e=>{
  const k=e.key;
  if(['ArrowRight',' ','PageDown','Enter'].includes(k)&&e.target.tagName!=='VIDEO'){e.preventDefault();next()}
  else if(['ArrowLeft','PageUp','Backspace'].includes(k)){e.preventDefault();prev()}
  else if(k==='Home')go(0);else if(k==='End')go(slides.length-1,true);
  else if(/^[1-9]$/.test(k))go(+k-1);
  else if(!PRES&&!document.body.classList.contains('ed')&&'ntsrvc'.includes(k.toLowerCase())&&k.length===1){}
  else if(k==='n'||k==='N')setNotes(!notes.classList.contains('on'));
  else if(k==='t'||k==='T'){const t=$('timeline');t.style.display=t.style.display==='none'?'':'none';fit()}
  else if(k==='s'||k==='S'){running=!running;last=performance.now()}
  else if(k==='f'||k==='F'){toggleFs()}
  else if(k==='r'||k==='R'){elapsed=0;running=false}
  else if(k==='p'||k==='P'){const v=slides[i].querySelector('video');if(v){if(v.paused){v.play().catch(()=>{});post({t:'vid',p:1})}else{v.pause();post({t:'vid',p:0})}}}
  else if(k==='v'||k==='V')toggleVoz();
  else if(k==='c'||k==='C')toggleSub();
  else if(k==='?'){$('help').classList.toggle('on')}
});
addEventListener('click',e=>{if(e.target.closest('video,#help,#timeline,#notes'))return;if(e.clientX<innerWidth*.22)prev();else next()});
new ResizeObserver(fit).observe(view);

/* ---------- vista del público / consola del presentador, sincronizadas ---------- */
const PRES=location.search.includes('presentador');
document.body.classList.add(PRES?'pres':'aud');if(PRES)document.title='Presentador · '+document.title;
const bc=('BroadcastChannel' in window)?new BroadcastChannel(CFG.canal):null;let applying=false;
const post=m=>{if(bc&&!applying)bc.postMessage(m)};
const shownCount=()=>steps(slides[i]).filter(e=>e.classList.contains('show')).length;
const sync=()=>post({t:'st',i,shown:shownCount()});
function applyState(n,shown){applying=true;try{if(n!==i)go(n);
  steps(slides[i]).forEach((e,k)=>{if(k<shown){if(!e.classList.contains('show'))reveal(e)}else ocultar(e)})}finally{applying=false}}
if(bc)bc.onmessage=ev=>{const m=ev.data||{};
  if(m.t==='st')applyState(m.i,m.shown);
  else if(m.t==='sub'){sub.textContent=m.text||'';sub.classList.toggle('on',!!m.on&&!!m.text)}
  else if(m.t==='vid'){const v=slides[i].querySelector('video');if(v){if(m.p)v.play().catch(()=>{});else v.pause()}}
  else if(m.t==='hello')sync()};
$('bpub').onclick=e=>{e.stopPropagation();window.open(location.pathname+'#'+(i+1),'proscenio_publico','popup,width=1280,height=720')};
document.addEventListener('keydown',e=>{if(e.key==='e'||e.key==='E'){document.body.classList.toggle('ed');setTimeout(fit,50)}});

/* fondo vivo: escenas médicas, difuminadas y por detrás del contenido */
const SCENES=CFG.escenas;
const CODES=CFG.codigos;
let sceneNow=[];const sa={ecg:0,cross:0,codes:0,molecules:0,docs:0,pills:0,cells:0,net:0};
const SVI={};for(const k in CFG.motivos){const m=CFG.motivos[k],im=new Image();im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(m.svg);SVI[k]={im,m,p:[]};sa[k]=0}
(function(){const c=$('fx'),x=c.getContext('2d');let W,H,off=0,t=0,cross=[],cod=[],cel=[],net=[],mol=[],dc=[],pl=[];
  const R=(a,b)=>a+Math.random()*(b-a);
  function rs(){W=c.width=view.clientWidth+40;H=c.height=view.clientHeight+40;
    cross=Array.from({length:12},()=>({x:R(0,W),y:R(0,H),s:R(10,26),v:R(.15,.4)}));
    cod=Array.from({length:22},()=>({x:R(0,W),y:R(0,H),v:R(.2,.6),t:CODES[Math.floor(Math.random()*CODES.length)],f:R(22,46)}));
    cel=Array.from({length:16},()=>({x:R(0,W),y:R(0,H),r:R(18,60),vx:R(-.25,.25),vy:R(-.2,.2),k:Math.random()}));
    mol=Array.from({length:7},()=>({x:R(0,W),y:R(0,H),r:R(26,48),a:R(0,6),w:R(-.003,.003),vx:R(-.25,.25),vy:R(-.2,.2)}));
    dc=Array.from({length:8},()=>({x:R(0,W),y:R(0,H),w2:R(84,130),a:R(-.25,.25),w:R(-.0008,.0008),v:R(.15,.4)}));
    pl=Array.from({length:11},()=>({x:R(0,W),y:R(0,H),l:R(28,50),a:R(0,6),w:R(-.006,.006),vx:R(-.3,.3),vy:R(-.25,.25)}));
    for(const k in SVI){const m=SVI[k].m,v=m.velocidad;SVI[k].p=Array.from({length:m.cantidad},()=>({x:R(0,W),y:R(0,H),s:R(m.tamano[0],m.tamano[1]),a:R(0,6.28),w:m.rotar?R(-.004,.004)*v:0,vx:m.modo==='deriva'?R(-.35,.35)*v:0,vy:m.modo==='flotar'?-R(.2,.6)*v:m.modo==='caer'?R(.25,.7)*v:m.modo==='deriva'?R(-.3,.3)*v:0,f:R(0,6.28)}))}
    net=Array.from({length:34},()=>({x:R(0,W),y:R(0,H),vx:R(-.3,.3),vy:R(-.3,.3)}))}
  rs();new ResizeObserver(rs).observe(view);
  function beat(u){const g=(c,w,a)=>a*Math.exp(-Math.pow((u-c)/w,2));return g(.18,.035,.12)-g(.37,.012,.16)+g(.40,.011,1)-g(.43,.013,.28)+g(.68,.06,.22)}
  function ecg(y,amp,sp,per,al){x.beginPath();for(let px=0;px<=W;px+=3){const u=(((px+off*sp)%per)+per)%per/per,yy=y-beat(u)*amp;px?x.lineTo(px,yy):x.moveTo(px,yy)}
    x.lineWidth=4;x.lineJoin='round';x.strokeStyle=`rgba(47,224,207,${al})`;x.stroke()}
  (function f(){x.clearRect(0,0,W,H);off+=1.4;t+=.012;
    for(const k in sa){sa[k]+=((sceneNow.includes(k)?1:0)-sa[k])*.04}
    /* cruces suaves, siempre */
    for(const q of cross){q.y-=q.v;if(q.y<-30){q.y=H+30;q.x=R(0,W)}const a=.10+.14*sa.cross;x.fillStyle=`rgba(47,224,207,${a})`;x.fillRect(q.x-q.s/6,q.y-q.s/2,q.s/3,q.s);x.fillRect(q.x-q.s/2,q.y-q.s/6,q.s,q.s/3)}
    if(sa.ecg>.02){ecg(H*.9,H*.12,1,Math.max(520,W*.42),.5*sa.ecg);ecg(H*.1,H*.06,.6,Math.max(700,W*.55),.25*sa.ecg)}
    if(sa.codes>.02){x.textAlign='left';for(const q of cod){q.y+=q.v;if(q.y>H+40){q.y=-40;q.x=R(0,W)}x.font=`600 ${q.f}px ui-monospace,Menlo,monospace`;x.fillStyle=`rgba(127,240,196,${.5*sa.codes})`;x.fillText(q.t,q.x,q.y)}}
    if(sa.cells>.02){for(const q of cel){q.x+=q.vx;q.y+=q.vy;if(q.x<-80)q.x=W+80;if(q.x>W+80)q.x=-80;if(q.y<-80)q.y=H+80;if(q.y>H+80)q.y=-80;
      x.beginPath();x.arc(q.x,q.y,q.r,0,7);x.fillStyle=`rgba(255,122,144,${.20*sa.cells})`;x.fill();x.lineWidth=3;x.strokeStyle=`rgba(255,122,144,${.45*sa.cells})`;x.stroke();
      x.beginPath();x.arc(q.x+q.r*.2,q.y-q.r*.1,q.r*.34,0,7);x.fillStyle=`rgba(255,184,46,${.3*sa.cells})`;x.fill()}}
    if(sa.molecules>.02){for(const m of mol){m.x+=m.vx;m.y+=m.vy;m.a+=m.w;if(m.x<-150)m.x=W+150;if(m.x>W+150)m.x=-150;if(m.y<-150)m.y=H+150;if(m.y>H+150)m.y=-150;
      x.save();x.translate(m.x,m.y);x.rotate(m.a);const r=m.r;x.lineWidth=3;x.strokeStyle=`rgba(47,224,207,${.5*sa.molecules})`;
      x.beginPath();for(let k=0;k<6;k++){const an=k*Math.PI/3,px=Math.cos(an)*r,py=Math.sin(an)*r;k?x.lineTo(px,py):x.moveTo(px,py)}x.closePath();x.stroke();
      x.beginPath();for(const k of [0,2,4]){const a1=k*Math.PI/3,a2=(k+1)*Math.PI/3,i=r*.78;x.moveTo(Math.cos(a1)*i+0,Math.sin(a1)*i);x.lineTo(Math.cos(a2)*i,Math.sin(a2)*i)}x.stroke();
      x.beginPath();x.moveTo(r,0);x.lineTo(r*1.9,-r*.4);x.lineTo(r*2.6,r*.2);x.moveTo(-r,0);x.lineTo(-r*1.8,r*.5);x.stroke();
      x.fillStyle=`rgba(255,122,144,${.7*sa.molecules})`;x.beginPath();x.arc(r*2.6,r*.2,r*.17,0,7);x.fill();x.fillStyle=`rgba(127,240,196,${.7*sa.molecules})`;x.beginPath();x.arc(-r*1.8,r*.5,r*.17,0,7);x.fill();x.restore()}}
    if(sa.docs>.02){for(const q of dc){q.y-=q.v;q.a+=q.w;if(q.y<-120)q.y=H+120;
      x.save();x.translate(q.x,q.y);x.rotate(q.a+Math.sin(t+q.x)*.04);const w=q.w2,h=q.w2*1.32;
      x.fillStyle=`rgba(255,255,255,${.07*sa.docs})`;x.strokeStyle=`rgba(127,240,196,${.5*sa.docs})`;x.lineWidth=2.5;x.beginPath();x.roundRect(-w/2,-h/2,w,h,8);x.fill();x.stroke();
      x.fillStyle=`rgba(47,224,207,${.5*sa.docs})`;x.fillRect(-w/2+10,-h/2+12,w*.45,6);
      for(let l=0;l<6;l++){x.fillStyle=`rgba(200,210,255,${.28*sa.docs})`;x.fillRect(-w/2+10,-h/2+30+l*13,(l===3?w*.5:w*.78)-(l%3)*8,5)}
      x.fillStyle=`rgba(255,184,46,${.65*sa.docs})`;x.fillRect(-w/2+10,-h/2+30+3*13-1,w*.5,7);
      x.fillStyle=`rgba(107,226,143,${.7*sa.docs})`;x.beginPath();x.roundRect(w/2-44,-h/2+30+3*13-3,34,12,6);x.fill();x.restore()}}
    if(sa.pills>.02){for(const q of pl){q.x+=q.vx;q.y+=q.vy;q.a+=q.w;if(q.x<-80)q.x=W+80;if(q.x>W+80)q.x=-80;if(q.y<-80)q.y=H+80;if(q.y>H+80)q.y=-80;
      x.save();x.translate(q.x,q.y);x.rotate(q.a);const L=q.l,Rr=q.l*.32;
      x.beginPath();x.roundRect(-L,-Rr,L,Rr*2,Rr);x.fillStyle=`rgba(255,184,46,${.45*sa.pills})`;x.fill();
      x.beginPath();x.roundRect(0,-Rr,L,Rr*2,Rr);x.fillStyle=`rgba(255,255,255,${.3*sa.pills})`;x.fill();
      x.lineWidth=3;x.strokeStyle=`rgba(255,184,46,${.6*sa.pills})`;x.beginPath();x.roundRect(-L,-Rr,L*2,Rr*2,Rr);x.stroke();x.restore()}}
    if(sa.net>.02){for(const n of net){n.x+=n.vx;n.y+=n.vy;if(n.x<0||n.x>W)n.vx*=-1;if(n.y<0||n.y>H)n.vy*=-1}
      for(let a=0;a<net.length;a++)for(let b2=a+1;b2<net.length;b2++){const dx=net[a].x-net[b2].x,dy=net[a].y-net[b2].y,d=dx*dx+dy*dy;if(d<42000){x.strokeStyle=`rgba(47,224,207,${.5*sa.net*(1-d/42000)})`;x.lineWidth=2;x.beginPath();x.moveTo(net[a].x,net[a].y);x.lineTo(net[b2].x,net[b2].y);x.stroke()}}
      for(const n of net){x.fillStyle=`rgba(127,240,196,${.6*sa.net})`;x.beginPath();x.arc(n.x,n.y,5,0,7);x.fill()}}
    for(const k in SVI){const o=SVI[k],m=o.m,al=sa[k];if(al<.02||!o.im.naturalWidth)continue;const ra=o.im.naturalHeight/o.im.naturalWidth;
      for(const q of o.p){q.x+=q.vx;q.y+=q.vy;q.a+=q.w;const e=q.s;if(q.x<-e)q.x=W+e;if(q.x>W+e)q.x=-e;if(q.y<-e)q.y=H+e;if(q.y>H+e)q.y=-e;
        x.save();x.globalAlpha=Math.min(1,m.opacidad*al*(m.modo==='fijo'?.55+.45*Math.sin(t*1.6+q.f):1));x.translate(q.x,q.y);x.rotate(q.a);x.drawImage(o.im,-q.s/2,-q.s*ra/2,q.s,q.s*ra);x.restore()}}
    requestAnimationFrame(f)})()})();

addEventListener('hashchange',()=>{const n=(parseInt(location.hash.slice(1))||1)-1;if(n!==i)go(n)});
fit();go((parseInt(location.hash.slice(1))||1)-1);requestAnimationFrame(tick);
if(PRES)setNotes(true);
post({t:'hello'});
</script>
