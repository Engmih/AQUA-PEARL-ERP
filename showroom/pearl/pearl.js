/* =====================================================================
   مستر بيرل — مساعد شاشة العرض (v1.6)
   - بيسمع بالعربى (التعرّف على الكلام من المتصفح نفسه، ببلاش)
   - بيفهم الطلب من بيانات الوحدات اللى على الشاشة بس (مفيش أى بيانات عملاء)
   - بيروح للعمارة ويشاور عليها ويرد بصوته وبُقّه بيتحرك
   المرحلة الجاية: توصيله بذكاء اصطناعى عن طريق سيرفر صغير على Cloudflare
   (window.PEARL_AI_URL) — لو اتحط، الأسئلة اللى مش مفهومة هنا بتروحله.
   ===================================================================== */
(function(){
'use strict';
const BASE=(document.currentScript&&document.currentScript.src.replace(/pearl\.js.*$/,''))||'pearl/';
const V='?v=1.37';
/* المرحلة التانية: المخ على كلاودفلير (functions/pearl.js). لو مش متركّب لسه بيرجع للردود الجاهزة */
if(!('PEARL_AI_URL' in window)) window.PEARL_AI_URL='../pearl';
const POSES=['idle','talk','laugh','pointR','pointL','wave','open','think','thumbs','tap','surprised'];
const nf=new Intl.NumberFormat('ar-EG');

/* ---------------- الشكل ---------------- */
const css=`
:root{--pw:min(46vh,430px)}
#pearl{position:fixed;left:max(6px,env(safe-area-inset-left));bottom:0;z-index:7;width:var(--pw);height:var(--pw);pointer-events:none}
#pearl .stage{position:absolute;inset:0;transform-origin:50% 100%;animation:pBreath 4.2s ease-in-out infinite}
#pearl .stage.hop{animation:pHop .5s ease-out,pBreath 4.2s ease-in-out .5s infinite}
#pearl img{position:absolute;left:0;top:0;width:100%;height:100%;user-select:none;-webkit-user-drag:none;pointer-events:none;transition:opacity .16s}
#pearl img.ov{width:auto;height:auto}
#pearl .hit{position:absolute;left:30%;right:30%;top:2%;bottom:2%;pointer-events:auto;cursor:pointer;border-radius:40% 40% 10% 10%}
@keyframes pBreath{0%,100%{transform:scale(1,1) rotate(0)}50%{transform:scale(1.006,1.014) rotate(.35deg)}}
@keyframes pHop{0%{transform:translateY(0)}35%{transform:translateY(-3%)}100%{transform:translateY(0)}}
#pBub{position:fixed;z-index:8;left:calc(max(6px,env(safe-area-inset-left)) + var(--pw)*.58);bottom:calc(var(--pw)*.70);max-width:min(440px,46vw);
  background:#fff;color:#0f1c29;border-radius:20px 20px 20px 6px;padding:14px 18px;font-size:18px;line-height:1.55;font-weight:600;
  box-shadow:0 14px 40px rgba(5,15,25,.3);opacity:0;transform:translateY(8px) scale(.98);transition:all .25s;pointer-events:none;direction:rtl;text-align:right}
#pBub.on{opacity:1;transform:none;pointer-events:auto}
#pBub small{display:block;color:#5b6b78;font-weight:500;font-size:13.5px;margin-top:6px}
#pBar{position:fixed;z-index:8;left:calc(max(6px,env(safe-area-inset-left)) + var(--pw)*.62);bottom:max(16px,env(safe-area-inset-bottom));display:flex;gap:8px;align-items:center;direction:ltr;flex-wrap:wrap;max-width:calc(100vw - var(--pw)*.62 - 30px)}
#pBar>*{direction:rtl}
#pMic{width:64px;height:64px;border-radius:50%;border:3px solid rgba(255,255,255,.9);background:linear-gradient(160deg,#1fc5d6,#0e8f9e);color:#fff;display:grid;place-items:center;box-shadow:0 10px 26px rgba(14,143,158,.45);cursor:pointer;flex:none}
#pMic svg{width:28px;height:28px}
#pMic.conv{background:linear-gradient(160deg,#ffb347,#e07b00)}
#pMic.rec{background:linear-gradient(160deg,#ff5d6c,#d62839);animation:pPulse 1.1s ease-in-out infinite}
@keyframes pPulse{0%,100%{box-shadow:0 0 0 0 rgba(214,40,57,.5)}50%{box-shadow:0 0 0 14px rgba(214,40,57,0)}}
.pChip{flex:none;background:rgba(13,34,54,.82);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);color:#fff;border:1px solid rgba(255,255,255,.18);border-radius:999px;padding:10px 15px;font:600 14.5px/1 Tajawal,system-ui,sans-serif;cursor:pointer;white-space:nowrap}
.pChip:active{transform:scale(.96)}
#pType{display:none;background:rgba(13,34,54,.82);border:1px solid rgba(255,255,255,.18);border-radius:999px;padding:4px 4px 4px 12px;gap:6px;align-items:center}
#pType input{background:transparent;border:0;outline:0;color:#fff;font:500 15px Tajawal,system-ui,sans-serif;width:min(260px,40vw);direction:rtl}
#pType button{background:#16b3c4;border:0;color:#fff;border-radius:999px;padding:8px 14px;font:700 14px Tajawal,system-ui,sans-serif;cursor:pointer}
#pearl.hide,#pBub.hide,#pBar.hide{display:none!important}
body.pUnit #pearl{z-index:10} body.pUnit #pBub{z-index:11} body.pUnit #pBar{z-index:11}
body.pUnit .pChip.gen{display:none} .pChip.unitc{display:none} body.pUnit .pChip.unitc{display:inline-block}
.pChip.gsel{background:linear-gradient(135deg,#c9a24a,#a8822f);color:#1b1405;border-color:transparent;font-weight:800} body.pUnit .pChip.gsel{display:none}
.pChip.askc{display:none} body.pUnit .pChip.askc{display:inline-block;background:linear-gradient(135deg,#c9a24a,#a8822f);color:#1b1405;border-color:transparent;font-weight:800}
body.pUnit #pBar{flex-direction:column;align-items:flex-start;bottom:96px;left:max(8px,env(safe-area-inset-left));max-width:none}
body.pUnit #pMic{position:fixed;left:calc(max(6px,env(safe-area-inset-left)) + var(--pw)*.62);bottom:max(16px,env(safe-area-inset-bottom))}
body.pOpen #pBar{max-width:calc(100vw - var(--pw)*.62 - min(470px,92vw) - 40px)}
body.pOpen #pBub{max-width:min(400px,calc(100vw - var(--pw)*.58 - min(470px,92vw) - 40px))}
#hint{display:none!important}
@media (max-width:760px){
  :root{--pw:min(30vh,240px)}
  #pBub{font-size:15px;max-width:62vw}
  #pMic{width:54px;height:54px}
  .pChip{font-size:13px;padding:9px 12px}
  .pChip.pcx{display:none}
}`;
const st=document.createElement('style'); st.textContent=css; document.head.appendChild(st);

const root=document.createElement('div'); root.id='pearl';
root.innerHTML='<div class="stage"></div><div class="hit" title="اسأل مستر بيرل"></div>';
document.body.appendChild(root);
const stage=root.querySelector('.stage');
const imgs={};
POSES.forEach(p=>{ const im=new Image(); im.src=BASE+p+'.webp'+V; im.alt=''; im.style.opacity=p==='idle'?1:0; stage.appendChild(im); imgs[p]=im; });
let META={mouth:{x:430,y:113,w:144,h:96},eyes:{x:417,y:69,w:170,h:92}};
const mouth=new Image(); mouth.className='ov'; mouth.src=BASE+'mouth.webp'+V; mouth.style.opacity=0; stage.appendChild(mouth);
const eyes=new Image(); eyes.className='ov'; eyes.src=BASE+'eyes.webp'+V; eyes.style.opacity=0; stage.appendChild(eyes);
function placeOv(){ const k=root.clientWidth/1000; for(const [el,m] of [[mouth,META.mouth],[eyes,META.eyes]]){ el.style.left=(m.x*k)+'px'; el.style.top=(m.y*k)+'px'; el.style.width=(m.w*k)+'px'; el.style.height=(m.h*k)+'px'; } }
fetch(BASE+'meta.json'+V).then(r=>r.json()).then(j=>{ META=j; placeOv(); }).catch(()=>{});
addEventListener('resize',placeOv); setTimeout(placeOv,50);

const bub=document.createElement('div'); bub.id='pBub'; document.body.appendChild(bub);
const bar=document.createElement('div'); bar.id='pBar';
bar.innerHTML='<button id="pMic" aria-label="اتكلم مع مستر بيرل"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg></button>'+
  '<div id="pType"><input placeholder="اكتب سؤالك…" /><button>اسأل</button></div>';
document.body.appendChild(bar);
/* v1.25: أيقونتين بس — شرح المشروع و«إنت مين؟» */
const CHIPS=[['🎬 اشرحلى المشروع','اشرحلى المشروع'],['إنت مين؟','إنت مين؟']];
CHIPS.forEach(([t,q])=>{ const b=document.createElement('button'); b.className='pChip gen'; b.textContent=t; b.onclick=()=>{ SR&&SR.poke(); ask(q); }; bar.appendChild(b); });
/* v1.28: أيقونات الوحدة المفتوحة */
[['💰 بكام؟','الوحدة دى بكام'],['🗓️ عايز أقسط','عايز أقسط'],['💵 كاش','عايز أدفع كاش'],['🎨 باقات التشطيب','إيه باقات التشطيب'],['🏠 الشقة 3D','ادخل الشقة من جوه'],['📱 QR بالعرض','اعملى QR بالوحدة دى']].forEach(([t,q])=>{ const b=document.createElement('button'); b.className='pChip unitc'; b.textContent=t; b.onclick=()=>{ SR&&SR.poke(); ask(q); }; bar.appendChild(b); });
document.documentElement.style.setProperty('--legendL','calc(var(--pw, 300px) * 0 + 16px)');
const legend=document.getElementById('legend'); if(legend) legend.style.display='none';

/* ---------------- الحركة ---------------- */
let pose='idle', poseT=null, talking=false, blinkT=null;
function setPose(p,ms){
  if(!imgs[p]) p='idle';
  if(p!==pose){ imgs[pose].style.opacity=0; imgs[p].style.opacity=1; pose=p; stage.classList.remove('hop'); void stage.offsetWidth; stage.classList.add('hop'); }
  if(p!=='idle'){ mouth.style.opacity=0; eyes.style.opacity=0; }
  clearTimeout(poseT); if(ms) poseT=setTimeout(()=>setPose('idle'),ms);
}
function blinkLoop(){
  clearTimeout(blinkT);
  blinkT=setTimeout(()=>{ if(pose==='idle'){ eyes.style.transition='none'; eyes.style.opacity=1; setTimeout(()=>{ eyes.style.opacity=0; },140); } blinkLoop(); },2600+Math.random()*3400);
}
blinkLoop();
/* البُق: بيفتح ويقفل مع الكلام. لو المتصفح بيبعت حدود الكلمات بنمشى عليها، ولو لأ بنحرّكه بإيقاع الكلام */
let flapT=null;
function flapStart(){ talking=true; flapStop(false); talking=true; const step=()=>{ if(!talking) return; if(pose==='idle'){ mouth.style.transition='opacity .06s'; mouth.style.opacity=mouth.style.opacity==='1'?0:1; } flapT=setTimeout(step,90+Math.random()*120); }; step(); }
function flapStop(reset=true){ clearTimeout(flapT); if(reset){ talking=false; mouth.style.opacity=0; } }

/* ---------------- الكلام ---------------- */
let voice=null;
function pickVoice(){
  const vs=(window.speechSynthesis&&speechSynthesis.getVoices())||[];
  const ar=vs.filter(v=>/^ar/i.test(v.lang));
  /* v1.9: صوت راجل الأول (شاكر على Edge وغيره)، وبعدين أى صوت عربى */
  const MALE=/shakir|hamed|naayf|taim|moaz|omar|hamdan|rami|fahed|bassel|jamal|male|ذكر/i;
  voice=ar.find(v=>MALE.test(v.name)&&/EG/i.test(v.lang))||ar.find(v=>MALE.test(v.name))||ar.find(v=>/EG/i.test(v.lang))||ar.find(v=>/google/i.test(v.name))||ar.find(v=>/natural|online/i.test(v.name))||ar[0]||null;
}
if(window.speechSynthesis){ pickVoice(); speechSynthesis.onvoiceschanged=pickVoice; }
let bubT=null;
function show(text,sub){ bub.innerHTML=esc(text)+(sub?'<small>'+esc(sub)+'</small>':''); bub.classList.add('on'); clearTimeout(bubT); }
function hideBubLater(ms){ clearTimeout(bubT); bubT=setTimeout(()=>bub.classList.remove('on'),ms); }
function esc(s){ return String(s).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c])); }
/* ---------- v1.9: صوت راجل طبيعى من جيميناي (/pearl-tts) ----------
   الشفايف بتتحرك على قد علو الصوت الحقيقى. لو السيرفر ماردّش خلال ٩ ثوانى
   أو مفيش نت، بيرجع لصوت الجهاز (الرجالى لو موجود). */
if(!('PEARL_TTS_URL' in window)) window.PEARL_TTS_URL='../pearl-tts';
const ttsCache=new Map(); let curAudio=null, actx=null, sayId=0, busyN=0;
function stopAll(){ try{ if(curAudio){ curAudio.pause(); curAudio=null; } }catch(e){} try{ window.speechSynthesis&&speechSynthesis.cancel(); }catch(e){} flapStop(); }
function playAudio(url,id){
  return new Promise((res,rej)=>{
    const a=new Audio(url); curAudio=a; let raf=0, an=null, buf=null;
    try{ actx=actx||new (window.AudioContext||window.webkitAudioContext)(); if(actx.state==='suspended') actx.resume();
      const src=actx.createMediaElementSource(a); an=actx.createAnalyser(); an.fftSize=512; src.connect(an); an.connect(actx.destination); buf=new Uint8Array(an.fftSize); }catch(e){ an=null; }
    const tick=()=>{ if(id!==sayId||a.paused) return;
      if(an){ an.getByteTimeDomainData(buf); let s2=0; for(let i=0;i<buf.length;i++){ const v=(buf[i]-128)/128; s2+=v*v; } const rms=Math.sqrt(s2/buf.length);
        if(pose==='idle'){ mouth.style.transition='opacity .05s'; mouth.style.opacity=rms>0.045?1:0; } }
      raf=requestAnimationFrame(tick); };
    a.onplay=()=>{ talking=true; if(!an) flapStart(); else tick(); };
    a.onended=()=>{ cancelAnimationFrame(raf); flapStop(); res(); };
    a.onerror=()=>{ cancelAnimationFrame(raf); flapStop(); rej(new Error('audio')); };
    a.play().catch(rej);
  });
}
async function speakAI(words,id){
  let url=ttsCache.get(words);
  if(!url){
    busyN++; try{ url=await fetchTTS(words); }finally{ busyN--; } ttsCache.set(words,url);
    if(ttsCache.size>40){ const k=ttsCache.keys().next().value; URL.revokeObjectURL(ttsCache.get(k)); ttsCache.delete(k); }
  }
  if(id!==sayId) return;
  await playAudio(url,id);
}
/* v1.10: جمل انتظار بنفس الصوت — بتتجهّز أول ما الشوروم يفتح وتتقال فورًا
   والرد الحقيقى بيتحضّر، فالعميل مايحسّش إن مستر بيرل واقف. */
const FILLERS=['ثانية أشوفلك','سؤال حلو، استنى معايا','لحظة واحدة'];
const fillerUrls=[]; let fillerIx=0;
async function fetchTTS(words,ms){
  const ctl=new AbortController(); const t=setTimeout(()=>ctl.abort(),ms||9000);
  try{
    const r=await fetch(window.PEARL_TTS_URL,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({text:words}),signal:ctl.signal});
    if(!r.ok) throw new Error('tts '+r.status);
    const blob=await r.blob(); if(!blob.size) throw new Error('empty');
    return URL.createObjectURL(blob);
  }finally{ clearTimeout(t); }
}
async function preloadFillers(){
  if(!window.PEARL_TTS_URL) return;
  for(const w of FILLERS){ try{ fillerUrls.push(await fetchTTS(w,15000)); }catch(e){ return; } }
}
setTimeout(preloadFillers,4000);
function prefetchTTS(words){
  if(!window.PEARL_TTS_URL||ttsCache.has(words)) return Promise.resolve();
  return fetchTTS(words).then(url=>{ ttsCache.set(words,url); }).catch(()=>{});
}
function speakDevice(words,dur){
  if(window.speechSynthesis&&voice){
    try{
      speechSynthesis.cancel();
      const u=new SpeechSynthesisUtterance(words); u.voice=voice; u.lang=voice.lang; u.rate=1.0; u.pitch=0.9;
      u.onstart=()=>flapStart();
      u.onend=u.onerror=()=>{ flapStop(); hideBubLater(6000); };
      speechSynthesis.speak(u);
      setTimeout(()=>{ if(!speechSynthesis.speaking){ flapStop(); } },dur+4000);
      return;
    }catch(e){}
  }
  /* مفيش صوت عربى على الجهاز: البُق بيتحرك والكلام مكتوب */
  flapStart(); setTimeout(()=>{ flapStop(); hideBubLater(7000); },dur);
}
/* v1.32: آخر الكلام بيتبعت مع السؤال للمخ — عشان «آه» و«قولّى» تتفهم فى سياقها */
const AIH=[]; function hist(r,t){ t=String(t||'').trim(); if(!t) return; AIH.push({r,t:t.slice(0,400)}); if(AIH.length>12) AIH.splice(0,AIH.length-12); }
function say(text,{pose:p,sub,spoken}={}){ hist('a',text);
  show(text,sub);
  if(p) setPose(p,Math.max(2600,text.length*70));
  const words=(spoken||text);
  const dur=Math.max(1800,words.length*75);
  const id=++sayId; stopAll(); stopTour();
  if(convOn&&listening){ try{rec.abort();}catch(e){} }   // مايسمعش نفسه
  if(window.PEARL_TTS_URL){
    speakAI(words,id).then(()=>{ if(id===sayId) hideBubLater(6000); }).catch(e=>{ console.warn('pearl voice → device',e&&e.message); if(id===sayId) speakDevice(words,dur); });
    return;
  }
  speakDevice(words,dur);
}

/* ---------------- v1.25: جولة «اشرحلى المشروع» ----------------
   الكلام مأخوذ من الكلام المكتوب على فيديو المشروع بس، بالعامية. الصور من نفس الفيديو من غير الترجمة.
   الصوت بيتجهّز مرة واحدة ويتحفظ على الجهاز (Cache Storage) فبعد كده بيشتغل على طول كأنه متسجل. */
const TOUR=[
  {t:'أهلاً بيك فى أكوا بيرل سيتى! تعالى أفرّجك على المشروع.',cam:'home',img:['aerial'],pose:'wave'},
  {t:'أكوا بيرل هو أكبر وأرقى مركز إدارى ومجتمع سكنى متكامل فى الإسماعيلية، مكان بيجمع الطبيعة والراحة والشغل فى حتة واحدة.',cam:'home2',img:['aerial']},
  {t:'المشروع على مساحة سبعين ألف متر مربع، ومن تصميم ترست جروب، الشركة المتخصصة فى تطوير وتصميم المجتمعات العمرانية.',cam:'home2',img:['map'],pose:'open'},
  {t:'وبيقدّملك تجربة حياة متكاملة بتصميمات عصرية وشيك، بتجمع بين المساحات الخضرا والبحيرات الصناعية وخدمات كتير متنوعة.',cam:'streets',img:['streets']},
  {t:'المشروع متقسّم لكذا منطقة. أولها المنطقة التجارية، بمساحات متنوعة من مية وخمسين متر لحد ألف متر.',cam:'mall',img:['commercial'],pose:'pointR'},
  {t:'وفيها أشهر البراندات والمطاعم والكافيهات والجيم.',cam:'mall',img:['mall_fountain','cafe_roof']},
  {t:'وفى قلب المشروع وعلى واجهته، منطقة اللاجون الساحرة، بنافورات راقصة منوّرة، وحواليها ممشى شيك.',cam:'lagoon',img:['lagoon'],pose:'pointR'},
  {t:'والوحدات الإدارية والسكنية والتجارية كلها بتطل عليها، فتاخد فيو تحفة، وجو كله هدوء وجمال.',cam:'lake',img:['lake_aerial','swans']},
  {t:'وفوق المشروع فيه نادى اجتماعى عصرى وحصرى، بيديك تجربة ترفيه متكاملة ملهاش زى.',cam:'roofpool',img:['roof_pool'],pose:'open'},
  {t:'هتلاقى سينما مفتوحة تحت السما، ومنطقة ألعاب آمنة للأطفال، ومطاعم شيك بفيو بانوراما على الأسطح.',cam:'roof',img:['cinema','kids','roof_dining']},
  {t:'وكمان جيم مفتوح مجهز بالكامل، ومنطقة يوجا تسترخى فيها فى الهوا الطلق.',cam:'aquarium',img:['aquarium']},
  {t:'اكتشف روعة التفاصيل، واختار مستقبلك. نحو حياة أفضل، حياة النخبة، فى أكوا بيرل سيتى!',cam:'home',img:['finale'],pose:'thumbs'},
  {t:'ولو حابب تعرف الشقق المتاحة، اسألنى أو دوس على أى عمارة.',cam:null,img:null,pose:'open'}
];
const TOUR_CAM={ // [هدف x,y,z, بُعد, ارتفاع°, اتجاه°]
  home2:[-30,0,10,260,38,200], streets:[-77,4,-50,55,14,250], mall:[-115,6,107,95,30,215],
  lagoon:[-30,0,70,110,30,140], lake:[-94,0,1,70,40,200], roofpool:[-61,12,29,70,38,170],
  roof:[-99,12,-50,70,45,210], aquarium:[-35,-2,12,60,30,200] };
const TOUR_IMG='tour/';
const insEl=document.createElement('div'); insEl.id='pIns'; insEl.innerHTML='<img alt=""><img alt="">'; document.body.appendChild(insEl);
const insImgs=insEl.querySelectorAll('img'); let insFlip=0, insT=null;
(function(){ const st=document.createElement('style'); st.textContent=
  '#pIns{position:fixed;top:86px;right:22px;width:min(46vw,860px);aspect-ratio:16/9;border-radius:20px;overflow:hidden;z-index:6;opacity:0;transform:translateY(-10px) scale(.98);transition:opacity .6s,transform .6s;box-shadow:0 22px 60px rgba(0,0,0,.45);border:3px solid rgba(255,255,255,.85);pointer-events:none;background:#0b1d2e}'+
  '#pIns.on{opacity:1;transform:none}'+
  '#pIns img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity .9s}'+
  '#pIns img.on{opacity:1;animation:pKB 9s ease-out forwards}'+
  '@keyframes pKB{from{transform:scale(1.02) translate(0,0)}to{transform:scale(1.14) translate(-2%,-1.5%)}}'+
  '@media (max-width:760px){#pIns{top:70px;right:10px;left:10px;width:auto}}';
  document.head.appendChild(st); })();
function insShow(name){ if(!name){ insEl.classList.remove('on'); return; } const a=insImgs[insFlip], b=insImgs[1-insFlip]; b.classList.remove('on'); a.src=TOUR_IMG+name+'.jpg'+V; a.onload=()=>{ a.classList.remove('on'); void a.offsetWidth; a.classList.add('on'); insEl.classList.add('on'); }; insFlip=1-insFlip; }
function insCycle(list,dur){ clearInterval(insT); if(!list||!list.length){ insShow(null); return; } let i=0; insShow(list[0]); if(list.length>1){ const per=Math.max(2500,dur/list.length); insT=setInterval(()=>{ i++; if(i<list.length) insShow(list[i]); else clearInterval(insT); },per); } }
function tourCam(k){
  if(!k||!SR) return;
  if(k==='home'){ try{ SR.frameAll&&SR.frameAll(SR.BLD); }catch(e){} return; }
  const c=TOUR_CAM[k]; if(!c) return; const V3=SR.camera.position.constructor;
  const [x,y,z,d,el,az]=c, e=el*Math.PI/180, a=az*Math.PI/180;
  SR.flyTo(new V3(x+d*Math.cos(e)*Math.sin(a), y+d*Math.sin(e), z+d*Math.cos(e)*Math.cos(a)), new V3(x,y,z), 2600);
}
const TOUR_CACHE='pearl-tour-v1';
function tourKey(t){ let h=0; for(let i=0;i<t.length;i++) h=(h*31+t.charCodeAt(i))|0; return location.origin+'/__pearl_tour/'+(h>>>0).toString(36); }
async function tourAudio(t,fetchIfMissing){
  try{ if(window.caches){ const c=await caches.open(TOUR_CACHE); const r=await c.match(tourKey(t)); if(r) return URL.createObjectURL(await r.blob());
      if(!fetchIfMissing) return null;
      const res=await fetch(window.PEARL_TTS_URL,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({text:t})});
      if(!res.ok) throw new Error('tts '+res.status); const blob=await res.blob(); if(!blob.size) throw new Error('empty');
      await c.put(tourKey(t),new Response(blob,{headers:{'content-type':blob.type||'audio/wav'}})); return URL.createObjectURL(blob); } }catch(e){ if(!fetchIfMissing) return null; }
  return fetchIfMissing?fetchTTS(t,40000):null;
}
async function preloadTour(){ if(!window.PEARL_TTS_URL) return; const L=TOUR.map(s=>s.t).concat(['وكمان عندنا أماكن مميزة تانية، تعالى أوريك.','تعالى أفرّجك على أهم معالم أكوا بيرل سيتى.'],allPlaces().map(p=>p.t)); for(const t of L){ try{ const u=await tourAudio(t,true); if(u) URL.revokeObjectURL(u); }catch(e){ return; } } }
setTimeout(preloadTour,20000);
let touring=false;
function stopTour(){ if(!touring) return; touring=false; clearInterval(insT); insShow(null); }
async function startTour(){
  const id=++sayId; stopAll(); touring=true;
  if(convOn&&listening){ try{rec.abort();}catch(e){} }
  SR.closePanel&&SR.closePanel(); SR.setAvailOnly&&SR.setAvailOnly(false);
  /* v1.27: الجولة بتكمّل بالأماكن اللى المدير علّمها، قبل جملة الختام */
  const PL=allPlaces(), STEPS=TOUR.slice(0,-1);
  if(PL.length){ STEPS.push({t:'وكمان عندنا أماكن مميزة تانية، تعالى أوريك.',cam:'home2',img:null,pose:'open'}); PL.forEach(p=>STEPS.push({t:p.t,place:p})); }
  STEPS.push(TOUR[TOUR.length-1]);
  for(let i=0;i<STEPS.length;i++){
    if(id!==sayId||!touring) break;
    const st=STEPS[i]; SR.poke&&SR.poke();
    show(st.t); const dur=Math.max(2600,st.t.length*80);
    try{
      if(st.place){ insCycle(null); placeCam(st.place); const pp=st.place; setTimeout(()=>{ if(id!==sayId) return; try{ const sp=SR.screenOf({cx:pp.x,cz:pp.z,top:pp.y||0}), px=root.getBoundingClientRect(); setPose(sp.x>=px.left+px.width/2?'pointR':'pointL',5200); }catch(e){} },2300); }
      else { setPose(st.pose||'idle',st.pose?3500:0); tourCam(st.cam); insCycle(st.img,dur); }
    }catch(e){ console.warn('tour step',e); }
    busyN++; let url=null; try{ url=await tourAudio(st.t,true); }catch(e){ url=null; } finally{ busyN--; }
    if(id!==sayId||!touring) break;
    if(url){ try{ await playAudio(url,id); }catch(e){ await new Promise(r=>setTimeout(r,dur)); } URL.revokeObjectURL(url); }
    else { speakDevice(st.t,dur); await new Promise(r=>setTimeout(r,dur)); }
    if(id!==sayId||!touring) break;
    await new Promise(r=>setTimeout(r,450));
  }
  const done=(id===sayId&&touring); touring=false; clearInterval(insT); insShow(null);
  if(done) hideBubLater(7000);
}
/* أى لمسة على الموقع أو سؤال جديد بيوقف الجولة */
setTimeout(()=>{ try{ SR&&SR.renderer&&SR.renderer.domElement.addEventListener('pointerdown',()=>{ if(touring){ sayId++; stopAll(); stopTour(); } }); }catch(e){} },1500);

/* ---------------- v1.26: أماكن مستر بيرل (المدير شرحها من الداشبورد) ---------------- */
const PL_STOP=new Set(['فين','في','فى','عايز','عاوز','وريني','ورينى','شوف','اشوف','هو','هي','ده','دي','دا','عن','على','علي','من','فيه','في','ايه','إيه','حلو','ممكن','لو','سمحت','بتاع','بتاعه','بتاعت','المشروع','عندكم','عندك','تقدر','توريني','تفرجني','فرجني','مستر','بيرل','و','يا','هل']);
function plTokens(s){ return norm(s).replace(/[^\u0600-\u06FFa-z0-9 ]/g,' ').split(/\s+/).map(w=>w.replace(/^(وال|بال|فال|كال|لل|ال)/,'').replace(/^و(?=..)/,'')).filter(w=>w.length>=2&&!PL_STOP.has(w)); }
const plSame=(a,b)=>a===b||(a.length>=3&&b.length>=3&&(a.startsWith(b)||b.startsWith(a)))||(a.length>=4&&b.length>=4&&(a.slice(0,4)===b.slice(0,4)));
function matchPlaces(q){
  const P=(SR&&SR.PLACES)?SR.PLACES():[]; if(!P.length) return [];
  const qt=plTokens(q); if(!qt.length) return [];
  const sc=P.map(p=>{ const nt=plTokens(p.n); if(!nt.length) return {p,s:0,h:0}; const h=nt.filter(w=>qt.some(x=>plSame(x,w))).length; return {p,s:h/nt.length,h}; }).filter(o=>o.h>=1&&o.s>=0.5);
  if(!sc.length) return [];
  const best=Math.max(...sc.map(o=>o.s)); return sc.filter(o=>o.s>=best-0.01).map(o=>o.p).slice(0,6);
}
function placeCam(p){ const V3=SR.camera.position.constructor; const t=new V3(p.x,p.y||0,p.z); const dir=SR.camera.position.clone().sub(SR.controls.target); dir.y=0; if(dir.lengthSq()<1) dir.set(1,0,1); dir.normalize();
  SR.flyTo(t.clone().addScaledVector(dir,52).setY((p.y||0)+32),t,2200); }
function allPlaces(){ return ((SR&&SR.PLACES)?SR.PLACES():[]).slice().sort((a,c)=>String(a.id).localeCompare(String(c.id))); }
async function visitPlaces(list,landmarks){
  const id=++sayId; stopAll(); stopTour(); touring=true;
  if(convOn&&listening){ try{rec.abort();}catch(e){} }
  SR.closePanel&&SR.closePanel();
  const steps=[];
  if(landmarks) steps.push({t:'تعالى أفرّجك على أهم معالم أكوا بيرل سيتى.',p:null});
  else if(list.length>1) steps.push({t:'عندنا '+(list.length===2?'مكانين':nArabic(list.length)+' أماكن')+': '+list.map(p=>p.n).join('، و')+'. تعالى أوريك.',p:null});
  list.forEach(p=>steps.push({t:p.t,p}));
  for(const st of steps){
    if(id!==sayId||!touring) break;
    SR.poke&&SR.poke(); show(st.t);
    if(st.p){ placeCam(st.p); setTimeout(()=>{ if(id!==sayId) return; try{ const sp=SR.screenOf({cx:st.p.x,cz:st.p.z,top:(st.p.y||0)}), px=root.getBoundingClientRect(); setPose(sp.x>=px.left+px.width/2?'pointR':'pointL',5200); }catch(e){} },2300); }
    else setPose('open',3000);
    const dur=Math.max(2600,st.t.length*80);
    busyN++; let url=null; try{ url=await tourAudio(st.t,true); }catch(e){ url=null; } finally{ busyN--; }
    if(id!==sayId||!touring) break;
    if(url){ try{ await playAudio(url,id); }catch(e){ await new Promise(r=>setTimeout(r,dur)); } URL.revokeObjectURL(url); }
    else { speakDevice(st.t,dur); await new Promise(r=>setTimeout(r,dur)); }
    await new Promise(r=>setTimeout(r,500));
  }
  const done=(id===sayId&&touring); touring=false; if(done) hideBubLater(7000);
}
function nArabic(n){ return ({3:'تلات',4:'أربع',5:'خمس',6:'ست'})[n]||String(n); }

/* ---------------- v1.28: مستشار المبيعات للوحدة المفتوحة ----------------
   بيفهم أسئلة الدفع بالمصرى، ويملا الحاسبة اللى فى شاشة الوحدة، ويقول النتيجة بصوته.
   نفس قواعد النظام: الباقات = سعر الوحدة + المساحة × سعر متر الباقة، الفايدة ١٥٪ بسيطة فى السنة
   على المتبقى بعد المقدم، من سنة لـ ١٠ سنين، دفعة الاستلام ٧٫٥٪ من الإجمالى. */
const UA={open:false,pending:null,askedPkg:false,modeSet:false};
function moneyAr(n){
  n=Math.round(Number(n)||0); if(n>=1e6){ const m=Math.floor(n/1e6), k=Math.round((n%1e6)/1000); const mm=(m===1?'مليون':m===2?'٢ مليون':nf.format(m)+' مليون'); return (k?mm+' و'+nf.format(k)+' ألف':mm)+' جنيه'; }
  if(n>=1000){ const k=Math.floor(n/1000), r=n%1000; return nf.format(k)+' ألف'+(r?' و'+nf.format(r):'')+' جنيه'; }
  return nf.format(n)+' جنيه';
}
const yearsAr=y=>y===1?'سنة واحدة':y===2?'سنتين':nf.format(y)+' سنين';
const AR_N={'واحد':1,'واحده':1,'اتنين':2,'اثنين':2,'تلات':3,'تلاته':3,'ثلاث':3,'ثلاثه':3,'اربع':4,'اربعه':4,'خمس':5,'خمسه':5,'ست':6,'سته':6,'سبع':7,'سبعه':7,'تمن':8,'تمان':8,'تمانيه':8,'ثمانيه':8,'تسع':9,'تسعه':9,'عشر':10,'عشره':10,
  'حداشر':11,'اتناشر':12,'عشرين':20,'تلاتين':30,'ثلاثين':30,'اربعين':40,'خمسين':50,'ستين':60,'سبعين':70,'تمانين':80,'ثمانين':80,'تسعين':90,
  'ميه':100,'مية':100,'مائه':100,'ميت':100,'ميتين':200,'تلتميه':300,'تلتميت':300,'ربعميه':400,'ربعميت':400,'خمسميه':500,'خمسميت':500,'ستميه':600,'ستميت':600,'سبعميه':700,'سبعميت':700,'تمنميه':800,'تمنميت':800,'تسعميه':900,'تسعميت':900};
function wordsToNum(str){   /* «مليون ونص» «تلتميت ألف» «٢ مليون و٢٠٠ ألف» → رقم */
  const known=w=>/^\d+(\.\d+)?$/.test(w)||AR_N[w]!=null||/^(مليون|ملايين|مليونين|الف|ألف|االف|الاف|آلاف|ألاف|الفين|نص|نصف|ربع)$/.test(w);
  const T=str.replace(/,/g,'').split(/\s+/).filter(Boolean).map(w=>(!known(w)&&w[0]==='و'&&known(w.slice(1)))?w.slice(1):w);
  let total=0, cur=0, any=false, last=0;
  for(const w of T){
    if(/^\d+(\.\d+)?$/.test(w)){ cur+=parseFloat(w); any=true; continue; }
    if(AR_N[w]!=null){ cur+=AR_N[w]; any=true; continue; }
    if(/^(مليون|ملايين|مليونين)$/.test(w)){ const m=(w==='مليونين'?2:(cur||1)); total+=m*1e6; cur=0; last=1e6; any=true; continue; }
    if(/^(الف|ألف|االف|الاف|آلاف|ألاف|الفين)$/.test(w)){ const k=(w==='الفين'?2:(cur||1)); total+=k*1000; cur=0; last=1000; any=true; continue; }
    if(w==='نص'||w==='نصف'){ if(last){ total+=last/2; } else cur+=0.5; any=true; continue; }
    if(w==='ربع'){ if(last){ total+=last/4; } else cur+=0.25; any=true; continue; }
  }
  total+=cur; return any?total:null;
}
function parsePay(q){
  let t=' '+norm(q).replace(/[؟?!.،,]/g,' ')+' '; const o={}; const t0=t;
  // السنين
  let m=t.match(/(\d+|[\u0600-\u06FF]+)\s*(?:سنين|سنوات|سنه|سنة)/);
  if(/سنتين/.test(t)){ o.years=2; t=t.replace(/سنتين/,' '); }
  else if(m){ const v=/^\d+$/.test(m[1])?+m[1]:AR_N[m[1]]; if(v){ o.years=v; t=t.replace(m[0],' '); } else if(/(سنه|سنة)/.test(m[0])&&!/\d/.test(m[0])){ o.years=1; t=t.replace(m[0],' '); } }
  // نسبة المقدم
  m=t.match(/(\d+(?:\.\d+)?)\s*(?:%|٪|في الميه|فى الميه|بالميه|في المائه)/); if(m){ o.downPct=+m[1]; t=t.replace(m[0],' '); }
  else if(/(?:^|\s)نص (?:التمن|السعر|المبلغ|الفلوس|تمنها)/.test(t)) o.downPct=50;
  else if(/(?:^|\s)ربع (?:التمن|السعر|المبلغ|الفلوس|تمنها)/.test(t)) o.downPct=25;
  else if(/(?:^|\s)تلت (?:التمن|السعر|المبلغ|الفلوس|تمنها)/.test(t)) o.downPct=100/3;
  // مبلغ المقدم
  const mm=t.match(/((?:\d[\d.]*|[\u0600-\u06FF]+)(?:\s+(?:و?\s*)?(?:\d[\d.]*|[\u0600-\u06FF]+)){0,6})/g)||[];
  for(const chunk of mm){ if(!/مليون|ملايين|مليونين|الف|ألف|الاف|آلاف|الفين|\d{4,}/.test(chunk)) continue;
    const c=chunk.replace(/^.*?(?=\d|مليون|مليونين|الف|ألف|نص مليون|واحد|اتنين|تلات|اربع|خمس|ست|سبع|تمن|تسع|عشر|عشرين|تلاتين|اربعين|خمسين|ميه|ميت|ميتين|تلتمي|ربعمي|خمسمي|ستمي|سبعمي|تمنمي|تسعمي)/,'');
    const v=wordsToNum(c); if(v&&v>=1000){ o.down=v; break; } }
  if(o.down==null&&o.downPct==null&&UA.pending==='down'){ const d=t.match(/\b(\d{5,})\b/); if(d) o.down=+d[1]; }
  if(o.years==null&&UA.pending==='years'){ const d=t.match(/\b(\d{1,2})\b/)||Object.keys(AR_N).map(w=>t.match(new RegExp('(?:^|\\s)'+w+'(?=\\s|$)'))).find(Boolean); if(d){ const v=/^\d+$/.test(d[1]||'')?+d[1]:AR_N[d[0].trim()]; if(v&&v<=10) o.years=v; } }
  // الباقة
  if(/كلاسيك|classic/.test(t)) o.pkg='classic';
  else if(/بريميوم|بريميم|premium/.test(t)) o.pkg='premium';
  else if(/لاكشري|لاكجري|لوكشري|لاكچري|luxury|سمارت|smart/.test(t)) o.pkg='luxury';
  else if(/اشراف|بدون تشطيب|من غير تشطيب|من غير باقه/.test(t)) o.pkg='super';
  o.cash=/كاش|نقدي|نقدا|مره واحده|دفعه واحده|cash/.test(t);
  o.inst=/تقسيط|اقسط|قسط|بالقسط|اقساط|على سنين|cash ?no/.test(t)||o.years!=null;
  o.price=/بكام|سعر|السعر|تمن|ثمن|تكلف|اجمالي|الاجمالي|كام فلوس|هتبقى بكام|هدفع كام/.test(t);
  o.pkgs=/باقات|باقه|التشطيب|تشطيبات|تشطب/.test(t)&&!o.pkg;
  o.interest=/فايد|فوايد|فائد|نسبه الزياده|الزياده|بتزيد كام/.test(t);
  o.maxY=/اقصى|اقصي|لحد كام سنه|اكتر حاجه|اطول/.test(t);
  o.minDown=/اقل مقدم|ادني مقدم|اقل حاجه|لازم مقدم|المقدم كام|مقدم كام|اقدر ادفع مقدم/.test(t)&&o.down==null&&o.downPct==null;
  o.dep=/استلام|التسليم|لما استلم/.test(t)&&!/امتي|ميعاد|موعد|تاريخ|هيتسلم|هنستلم|هستلم امتي/.test(t);   /* v1.31: «التسليم امتى» سؤال عن الميعاد مش عن دفعة الاستلام */
  o.monthly=/شهري|كل شهر|في الشهر|القسط كام|القسط هيبقى/.test(t);
  o.count=/كام قسط|عدد الاقساط/.test(t);
  o.disc=/خصم|تخفيض|عرض|اوفر|كاش باك|هديه/.test(t);
  const yy=[...t0.matchAll(/(\d+)\s*(?:سنين|سنوات|سنه)/g)].map(x=>+x[1]);
  o.compare=/قارن|الفرق|ولا\s/.test(t)&&yy.length>=2?yy.slice(0,2):null;
  return o;
}
function unitAdvisor(q){
  const S=SR.calc&&SR.calc.state(); const u=SR.unitOpen();
  if(/فيو|الاطلاله|اطلالتها|المنظر|البلكونه|الشباك|بتطل/.test(norm(q))){ const vb=document.getElementById('uView'); if(vb){ say('تعالى أوريك الفيو من الشقة.',{pose:'open'}); setTimeout(()=>vb.click(),900); return true; } }
  const o=parsePay(q);
  const payQ=o.cash||o.inst||o.price||o.pkg||o.pkgs||o.interest||o.maxY||o.minDown||o.dep||o.monthly||o.count||o.disc||o.down!=null||o.downPct!=null||o.years!=null||o.compare;
  if(!payQ) return false;
  if(UA.pending==='start'||UA.pending==='mode') UA.pending=null;
  if(!S){ say(u&&u.s!=='a'?'الوحدة دى مش متاحة للبيع دلوقتى، بس أقدر أوريك وحدات متاحة شبهها.':'سعر الوحدة دى عند مستشار المبيعات فى المكتب، وهو هيحسبلك كل التفاصيل.',{pose:'open'}); return true; }
  const lines=[]; let st=S; let changed=false;
  if(o.disc){ say('الخصومات والعروض مستشار المبيعات اللى فى المكتب هيوضحهالك بالتفصيل. وأنا أقدر أحسبلك أى نظام دفع دلوقتى.',{pose:'open'}); return true; }
  if(o.pkg){ if(!S.full){ lines.push('الوحدة دى نص تشطيب، فمفيهاش باقات تشطيب، وسعرها '+moneyAr(S.base)+'.'); } else { st=SR.calc.set({pkg:o.pkg}); UA.askedPkg=true; changed=true; if(UA.pending==='pkg') UA.pending=null;
      lines.push(st.pkg==='super'?'تمام، بنسبة إشراف ١٥٪ من غير باقة، السعر '+moneyAr(st.total)+'.':'باقة '+st.pkgName+' بـ '+nf.format(st.pm)+' جنيه للمتر، يعنى '+moneyAr(st.total-st.base)+' زيادة، والإجمالى يبقى '+moneyAr(st.total)+'.');
      if(st.mode==='inst'&&UA.gotDown&&UA.gotYears&&o.down==null&&o.downPct==null&&o.years==null) lines.push('وبمقدم '+moneyAr(st.down)+' على '+yearsAr(st.years)+' القسط الشهرى يبقى '+moneyAr(st.plan.monthly)+'.'); } }
  if(o.pkgs&&!o.pkg){ if(!S.full) lines.push('الوحدة دى نص تشطيب، فمفيهاش باقات.'); else { UA.askedPkg=true;
      lines.push('عندنا ٤ اختيارات: '+S.pkgs.map(p=>p.n+' '+moneyAr(p.total)).join('، و')+'. تحب تستلمها بأنهى باقة؟'); UA.pending='pkg'; } }
  if(o.compare){ const [a,b]=o.compare; const A=SR.calc.preview({mode:'inst',years:a,down:o.down,downPct:o.downPct}), B=SR.calc.preview({mode:'inst',years:b,down:o.down,downPct:o.downPct});
    say('بمقدم '+moneyAr(A.down)+': على '+yearsAr(a)+' القسط '+moneyAr(A.plan.monthly)+' والإجمالى '+moneyAr(A.plan.final)+'، وعلى '+yearsAr(b)+' القسط '+moneyAr(B.plan.monthly)+' والإجمالى '+moneyAr(B.plan.final)+'.',{pose:'open'}); return true; }
  const setInst=o.inst||o.down!=null||o.downPct!=null||(o.years!=null);
  if(o.cash&&!setInst){ st=SR.calc.set({mode:'cash'}); UA.modeSet=true; changed=true; lines.push('كاش يبقى الإجمالى '+moneyAr(st.total)+'، ودفعة الاستلام '+nf.format(st.depPct)+'٪ يعنى '+moneyAr(st.dep)+'.'); UA.pending=null;
    if(st.full&&!UA.askedPkg){ lines.push('وتحب تستلمها بأنهى باقة تشطيب؟ كلاسيك ولا بريميوم ولا لاكچري؟ ولا بنسبة إشراف ١٥٪؟'); UA.askedPkg=true; UA.pending='pkg'; } }
  if(setInst){
    const set={mode:'inst'}; if(o.down!=null) set.down=o.down; if(o.downPct!=null) set.downPct=o.downPct; if(o.years!=null) set.years=o.years;
    const hadDown=(o.down!=null||o.downPct!=null||UA.gotDown), hadYears=(o.years!=null||UA.gotYears);
    st=SR.calc.set(set); UA.modeSet=true; changed=true; if(o.down!=null||o.downPct!=null) UA.gotDown=true; if(o.years!=null) UA.gotYears=true;
    if(o.down!=null&&o.down>st.total) lines.push('المقدم ده أكبر من سعر الوحدة، فحسبته بالسعر كله.');
    if(!hadDown){ lines.push((o.years!=null?'تمام، على '+yearsAr(st.years)+'. ':'التقسيط عندنا لحد ١٠ سنين، والفايدة ١٥٪ فى السنة على المبلغ المتبقى بعد المقدم، وأى مقدم مقبول. ')+'تحب تدفع مقدم كام؟'); UA.pending='down'; }
    else if(!hadYears){ lines.push('مقدم '+moneyAr(st.down)+'. تحب تقسط على كام سنة؟ من سنة لعشر سنين.'); UA.pending='years'; }
    else { lines.push('مقدم '+moneyAr(st.down)+' على '+yearsAr(st.years)+': القسط الشهرى '+moneyAr(st.plan.monthly)+' على '+nf.format(st.plan.months)+' قسط، والإجمالى بالتقسيط '+moneyAr(st.plan.final)+'، ودفعة الاستلام '+moneyAr(st.dep)+'.'); UA.pending=null;
      if(st.full&&!UA.askedPkg){ lines.push('وتحب تستلمها بأنهى باقة تشطيب؟ كلاسيك ولا بريميوم ولا لاكچري؟'); UA.askedPkg=true; UA.pending='pkg'; } }
  }
  if(o.price&&!o.pkg&&!setInst&&!o.cash&&!o.pkgs){ lines.push('الوحدة دى '+nf.format(S.u.a)+' متر، سعرها '+(S.full?'بنسبة إشراف ١٥٪ ':'')+moneyAr(S.pkgs[0].total)+(S.pkg!=='super'?'، وبباقة '+S.pkgName+' '+moneyAr(S.total):'')+'. تحب تدفع كاش ولا تقسيط؟');
    if(S.full&&!UA.askedPkg) lines.push('ولو حابب تستلمها متشطبة عندنا باقات كلاسيك وبريميوم ولاكچري.'); }
  if(o.interest&&!setInst) lines.push('الفايدة ١٥٪ بسيطة فى السنة، بتتحسب على المبلغ المتبقى بعد المقدم بس. يعنى على '+yearsAr(st.years)+' المتبقى بيزيد '+nf.format(15*st.years)+'٪.');
  if(o.maxY&&!setInst) lines.push('تقدر تقسط من سنة لحد ١٠ سنين.');
  if(o.minDown&&!setInst) lines.push('أى مقدم مقبول، وكل ما المقدم يزيد القسط والفايدة بيقلّوا. تحب تدفع كام؟'), UA.pending='down';
  if(o.dep&&!setInst&&!o.cash) lines.push('دفعة الاستلام '+nf.format(st.depPct)+'٪ من إجمالى السعر، وهى دلوقتى '+moneyAr(st.dep)+'.');
  if((o.monthly||o.count)&&!setInst){ if(st.mode!=='inst'){ st=SR.calc.set({mode:'inst'}); } lines.push('بمقدم '+moneyAr(st.down)+' على '+yearsAr(st.years)+'، القسط الشهرى '+moneyAr(st.plan.monthly)+' على '+nf.format(st.plan.months)+' قسط.'); }
  if(!lines.length) return false;
  /* v1.31: لما النظام يستقر (طريقة الدفع + المقدم والسنين + الباقة) يسأل: مناسب ولا تغيّر؟ */
  if(changed&&!UA.pending){ const s2=SR.calc.state();
    if(s2&&UA.modeSet&&(s2.mode==='cash'||(UA.gotDown&&UA.gotYears))&&(!s2.full||UA.askedPkg)){ lines.push('النظام ده مناسب ليك، ولا تحب تغيّر حاجة أو باقة التشطيب؟'); UA.pending='confirm'; } }
  const txt=lines.join(' ');
  say(txt,{pose:/\?|؟/.test(txt)?'open':'talk'}); return true;
}
/* v1.31: ردود «مناسب / غيّر» و«تعمل QR؟» + أمر الـQR بالصوت */
const UA_NO=/(^|\s)(لا|لاء|لأ|لاا|مش|بلاش|غير|اغير|غيري|غيرلي|نغير|عدل|عدلي|نعدل)(\s|$)/;
const UA_YES=/(^|\s)(اه|اها|ايوه|ايوا|ايون|اكيد|مناسب|مناسبه|تمام|ماشي|موافق|حلو|حلوه|كويس|كويسه|يلا|اعمل|اعملي|اعملهولي|اعمله|ok|اوك|اوكي|نعم|طبعا|ياريت)(\s|$)/;
const QR_RE=/qr|كيو ?ار|كيوار|كيو اَر|باركود|بار كود/;
function uaQR(){ if(SR.showQR&&SR.showQR()){ say('اتفضل، امسح الـ QR بموبايلك، هيفتحلك عرض الوحدة بالتفاصيل كلها ونظام الدفع والمخطط، وتقدر تحفظه أو تطبعه.',{pose:'thumbs',spoken:'اتفضل، امسح الكيو آر بموبايلك، هيفتحلك عرض الوحدة بالتفاصيل كلها ونظام الدفع والمخطط، وتقدر تحفظه أو تطبعه.'}); }
  else say('الوحدة دى مالهاش سعر معروض دلوقتى، فمستشار المبيعات هيجهزلك العرض.',{pose:'open'}); }
function unitReply(q){
  const t=' '+norm(q).replace(/[؟?!.،,]/g,' ')+' ';
  if(QR_RE.test(t)){ UA.pending=null;
    if(/اقفل|شيل|خفي|اخفي|قفل/.test(t)){ if(SR.hideQR) SR.hideQR(); say('تمام.',{pose:'open'}); return true; }
    uaQR(); return true; }
  const P=UA.pending;
  const o=parsePay(q); const hasPay=o.pkg||o.pkgs||o.cash||o.down!=null||o.downPct!=null||o.years!=null;
  const no=UA_NO.test(t), yes=UA_YES.test(t);
  /* v1.32: «نحسب الدفع؟ / آه / احسبلى» بعد فتح الوحدة → يبدأ الحساب على طول بدل ما يروح للمخ */
  const calcAsk=/(^|\s)(نحسب|احسب|احسبلي|احسبها|حسبه|الحسبه|الدفع|ندفع|هدفع|السداد|انظمه|نظام الدفع|طرق الدفع|طريقه الدفع|التفاصيل|تفاصيلها|تفاصيل)(\s|$)/.test(t);
  if((P==='start'||P==='mode'||!P)&&!hasPay&&!o.inst&&!o.price&&!/فيو|الاطلاله|المنظر|البلكونه|الشباك/.test(t)&&(calcAsk||(P==='start'&&yes&&t.trim().split(/\s+/).length<=3))){
    if(!SR.calc||!SR.calc.state()){ return false; }
    UA.pending='mode'; const st=SR.calc.state();
    say('الوحدة دى '+nf.format(st.u.a)+' متر، سعرها '+(st.full?'بنسبة إشراف ١٥٪ ':'')+moneyAr(st.pkgs[0].total)+'. تحب تدفع كاش ولا تقسيط؟'+(st.full?' ولو حابب تستلمها متشطبة عندنا باقات كلاسيك وبريميوم ولاكچري.':''),{pose:'open'}); return true; }
  if(P!=='confirm'&&P!=='qr'&&P!=='change') return false;
  if(P==='confirm'){
    if(hasPay){ UA.pending=null; return false; }
    if(no){ UA.pending='change'; say('تحب تغيّر إيه؟ المقدم، ولا عدد السنين، ولا باقة التشطيب، ولا تخليها كاش؟',{pose:'open'}); return true; }
    if(yes){ UA.pending='qr'; say('تحب أعملك QR بالوحدة دى وتفاصيلها؟',{pose:'open',spoken:'تحب أعملك كيو آر بالوحدة دى وتفاصيلها؟'}); return true; }
    UA.pending=null; return false;
  }
  if(P==='qr'){
    if(no){ UA.pending=null; say('تمام.',{pose:'thumbs'}); return true; }
    if(yes){ UA.pending=null; uaQR(); return true; }
    UA.pending=null; return false;
  }
  /* change */
  UA.pending=null;
  if(hasPay||o.inst) return false;
  if(/مقدم/.test(t)){ UA.gotDown=false; UA.pending='down'; SR.calc.set({mode:'inst'}); UA.modeSet=true; say('تحب تدفع مقدم كام؟',{pose:'open'}); return true; }
  if(/سنين|سنوات|سنه|المده|مده/.test(t)){ UA.gotYears=false; UA.pending='years'; SR.calc.set({mode:'inst'}); UA.modeSet=true; say('تحب تقسط على كام سنة؟ من سنة لعشر سنين.',{pose:'open'}); return true; }
  if(t.trim().split(/\s+/).length<=4&&!/\?|؟/.test(q)){ UA.pending='change'; say('مش فاهم قصدك. تحب تغيّر المقدم، ولا عدد السنين، ولا باقة التشطيب، ولا تخليها كاش؟',{pose:'think'}); return true; }
  return false;
}
/* v1.32: مستشار المبيعات بيسأل خطوة خطوة (المساحة ← المرحلة ← الإطلالة ← الدور) لحد شقة بعينها — نفس محرك مستر بيرل بتاع الموظفين (sales.js) */
let PS=null, GCH=[];
const spk=t=>String(t).replace(/B0?(\d+)([AB])?-(\d+)/g,'بى $1$2 شقة $3').replace(/B0?(\d+)/g,'بى $1');
function psInit(){ if(PS||!window.PearlSales) return PS;
  PS=PearlSales.create({
    units:()=>SR.UNITS(),
    say:(text,o)=>{ if(o&&o.quiet) return; GCH=(o&&o.chips)||[]; say(text,{pose:/؟|\?/.test(text)?'open':'talk',spoken:spk(text)}); },
    show:(pool,o)=>{ try{ if(SR.unitOpen&&SR.unitOpen()) SR.closeUnit(); const bs=[...new Set((pool||[]).map(u=>bldOf(u.b)).filter(Boolean))];
      if(bs.length===1){ goTo(bs[0],o&&o.floor!=null?o.floor:null,[bs[0]]); }
      else if(bs.length){ if(SR.closePanel) SR.closePanel(); SR.highlight(bs); SR.frameAll(bs); } }catch(e){} },
    pick:u=>{ GCH=[]; openPicked(u); }
  }); return PS; }
function guideFlow(q){
  if(!psInit()) return false;
  if(!PS.G.on&&SEL.cands) return false;          /* لو فى نص اختيار شقة من عمارة معينة */
  const h=PS.guide(q); if(h){ SEL.cands=null; SEL.listed=null; } else GCH=[];
  return h;
}
function askChips(){
  bar.querySelectorAll('.pChip.askc,.pChip.gsel').forEach(b=>b.remove());
  if(!UA.open&&PS&&PS.G.on&&GCH.length){ const first=bar.querySelector('.pChip'); GCH.slice(0,6).forEach(([tx,q])=>{ const b=document.createElement('button'); b.className='pChip gsel'; b.textContent=tx; b.onclick=()=>{ SR&&SR.poke(); ask(q); }; bar.insertBefore(b,first); }); }
  const P=UA.open?UA.pending:null; let L=null;
  if(P==='confirm') L=[['✅ مناسب','مناسب'],['✏️ عايز أغيّر','لا عايز أغير']];
  else if(P==='qr') L=[['👍 آه، اعمل QR','آه اعمل'],['👎 لا','لا']];
  else if(P==='mode') L=[['💵 كاش','عايز أدفع كاش'],['🗓️ تقسيط','عايز أقسط']];
  else if(P==='change') L=[['💰 المقدم','عايز أغير المقدم'],['🗓️ السنين','عايز أغير عدد السنين'],['🎨 الباقة','إيه باقات التشطيب'],['💵 كاش','عايز أدفع كاش']];
  if(!L) return; const first=bar.querySelector('.pChip.unitc');
  L.forEach(([tx,q])=>{ const b=document.createElement('button'); b.className='pChip askc'; b.textContent=tx; b.onclick=()=>{ SR&&SR.poke(); ask(q); }; bar.insertBefore(b,first); });
}

/* ---------------- الفهم ---------------- */
function norm(s){
  return String(s||'').replace(/[ً-ْـ]/g,'').replace(/[إأآا]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي')
    .replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).toLowerCase();
}
const NUMW={'واحد':1,'اتنين':2,'اثنين':2,'تلاته':3,'ثلاثه':3,'اربعه':4,'خمسه':5,'سته':6,'سبعه':7,'تمانيه':8,'ثمانيه':8,'تسعه':9,'عشره':10,'حداشر':11,'احدعشر':11,'اتناشر':12,'اثناعشر':12};
function parse(q){
  const t=' '+norm(q)+' ';
  const r={};
  // عمارة
  let m=t.match(/\bb\s*-?\s*0*(\d{1,3})\b/)||t.match(/(?:عماره|عمارة|مبني|مبنى|بلوك|بي)\s*(?:رقم\s*)?0*(\d{1,3})/);
  if(!m){ for(const [w,n] of Object.entries(NUMW)){ if(new RegExp('(?:عماره|مبني)\\s*(?:رقم\\s*)?'+w).test(t)){ m=[0,String(n)]; break; } } }
  if(m) r.bld=+m[1];
  if(/\bmall\b|المول|مول/.test(t)) r.bldCode='MALL';
  // إطلالة
  if(/لاجون|لاجوون|لاغون|بحير|بحيره|ميه|مياه|lagoon|قناه|كريستال/.test(t)) r.view='lagoon';
  else if(/ناصيه|كورنر|corner|زاويه/.test(t)) r.view='corner';
  else if(/حديقه|جنينه|جاردن|garden/.test(t)) r.view='garden';
  else if(/فيو مفتوح|مفتوح/.test(t)) r.view='open';
  else if(/شارع|road/.test(t)) r.view='road';
  // دور
  if(/ارضي|الارضي|جاردن فلور|دور اول ارضي/.test(t)) r.floor=0;
  else if(/(دور|الدور)\s*(ال)?(اول|1)(\s|$)/.test(t)) r.floor=1;
  else if(/(دور|الدور)\s*(ال)?(تاني|ثاني|2)(\s|$)/.test(t)) r.floor=2;
  else if(/(دور|الدور)\s*(ال)?(تالت|ثالث|اخير|الاخير|3)(\s|$)/.test(t)) r.floor=3;
  // مساحة
  m=t.match(/(\d{2,3})\s*(?:متر|م2|م |m)/); if(m) r.area=+m[1];
  if(/اكبر|اوسع|كبيره|واسعه/.test(t)) r.sort='areaDesc';
  if(/اصغر|صغيره/.test(t)) r.sort='areaAsc';
  // سعر
  if(/ارخص|رخيص|اقل سعر|اوفر/.test(t)) r.sort='priceAsc';
  if(/اغلي|اغلى|افخم/.test(t)) r.sort='priceDesc';
  m=t.match(/(?:تحت|اقل من|في حدود|حدود|ميزانيه|ميزانيتي|ب)\s*(\d+(?:[.,]\d+)?)\s*(مليون|الف)?/);
  if(m&&(m[2]||+m[1]<100)){ let v=parseFloat(m[1].replace(',','.')); v*= m[2]==='الف'?1e3:1e6; r.budget=v; }
  // تشطيب
  if(/نص تشطيب|نصف تشطيب|\sنص\s|سيمي/.test(t)) r.fin='نصف';
  else if(/تشطيب كامل|متشطب|كامل التشطيب|فول/.test(t)) r.fin='كامل';
  // نوايا عامة
  if(/^\s*(اهلا|السلام|هاي|هلو|صباح|مساء)/.test(t)) r.greet=1;
  if(/انت مين|مين انت|اسمك|بتعمل ايه/.test(t)) r.who=1;
  if(/(اشرح|شرح|عرفني|احكيلي|احكي لي|فرجني|وريني|جوله|جولة)/.test(t)&&/(مشروع|كمبوند|اكوا|المكان|المدينه|بالكامل|كله)/.test(t)) r.tour=1;
  /* v1.27: «عرّفنى أهم معالم المشروع» / «ورينى الأماكن» → أماكن المدير بس */
  if(/معالم|الاماكن|اماكن المشروع|كل الاماكن|اهم الاماكن|اماكن مميزه/.test(t)){ r.landmarks=1; r.tour=0; }
  /* v1.31: «تسلم» لازم تبقى كلمة لوحدها — «هيتسلم» و«التسليم» مش شكر */
  if(/(^|\s)(شكرا|متشكر|متشكرين|تسلم|تسلمي|تسلملي|ميرسي|مرسي)(\s|$)/.test(t)&&t.trim().split(/\s+/).length<=5) r.thanks=1;
  if(/كام شقه|كام وحده|عدد|كام متاح/.test(t)) r.count=1;
  if(/شقه|شقق|وحده|وحدات|متاح|عايز|محتاج|ابغي|اشوف|وريني|فين|سعر|بكام/.test(t)) r.want=1;
  return r;
}

/* ---------------- الرد ---------------- */
let SR=null;
const nf2=new Intl.NumberFormat('ar-EG',{maximumFractionDigits:2});
const fmtM=n=>{ const v=n/1e6; return v>=1? nf2.format(Math.round(v*100)/100)+' مليون' : nf.format(Math.round(n/1000))+' ألف'; };
const fmtMs=n=>{ const v=n/1e6; return v>=1? (Math.round(v*10)/10)+' مليون' : Math.round(n/1000)+' ألف'; };  /* للنطق */
const FL=['الأرضى','الأول','التانى','التالت'];
function viewMatch(v,k){ v=String(v||'').toUpperCase().replace(/\s/g,'');
  return k==='lagoon'?/LAGON/.test(v):k==='corner'?/^C\./.test(v):k==='garden'?/GARDEN/.test(v):k==='open'?/OPEN/.test(v):k==='road'?/ROAD/.test(v):true; }
function bldOf(code){ return SR.BLD.find(b=>b.units.indexOf(code)>=0); }
/* ---------------- v1.28: اختيار شقة بعينها بالكلام ----------------
   «شقة ١٠٢ فى عمارة ٦» → يفتحها على طول. «الشقة اللى فى عمارة ١» → يسأل عن الإطلالة والدور
   والمساحة لحد ما يوصل لشقة واحدة، ويفتحها، وبعدها يبدأ يحسب الدفع. */
const SEL={cands:null,listed:null,b:null,base:null,crit:{}};
function viewName(v){ v=String(v||'').toUpperCase().replace(/\s/g,''); const c=/^C\./.test(v);
  const base=/LAGON/.test(v)?'على اللاجون':/GARDEN/.test(v)?'على الجنينة':/OPEN/.test(v)?'فيو مفتوح':/ROAD/.test(v)?'على الشارع':'';
  return (c?'ناصية ':'')+base||'—'; }
function openPicked(u){
  SEL.cands=null; SEL.listed=null; const b=bldOf(u.b);
  if(b){ try{ goTo(b,u.f,[u]); }catch(e){} }
  setTimeout(()=>{ SR.openUnit(u);
    const st=u.s==='a'?'':(u.s==='r'?' — بس دى محجوزة':' — بس دى اتباعت');
    const pr=(u.s==='a'&&u.p)?'، سعرها '+moneyAr(u.p)+(/كامل/.test(u.fin||'')?' بنسبة إشراف ١٥٪':''):'';
    const tx='دى الوحدة '+u.b+'-'+u.n+'، '+nf.format(u.a)+' متر فى الدور '+(FL[u.f]||'')+'، '+viewName(u.v)+pr+st+'.'+(u.s==='a'?' تحب تشوف الفيو منها، ولا نحسب الدفع؟':' تحب أوريك شقة متاحة شبهها؟'); say(tx,{pose:'open',spoken:tx.replace(/B0?(\d+)-(\d+)/g,'بى $1 شقة $2').replace(/B0?(\d+)/g,'بى $1')});
  },b?1400:200);
}
const shqN=n=>n===1?'شقة واحدة':n===2?'شقتين':n<=10?nf.format(n)+' شقق':nf.format(n)+' شقة';
function selectFlow(q,r){
  const t=' '+norm(q)+' ';
  let num=null, exB=null, m=t.match(/b\s*0*(\d{1,3})\s*([ab])?\s*-\s*(\d{2,4})/); if(m){ r.bld=+m[1]; num=m[3]; if(m[2]){ exB='B'+String(m[1]).padStart(2,'0')+m[2].toUpperCase(); r.bldCode=exB; } }
  if(!num){ m=t.match(/(?:شقه|وحده|رقم|unit)\s*(?:رقم\s*)?(\d{2,4})(?!\s*(?:متر|م2|الف|مليون))/); if(m) num=m[1]; }
  if(!num&&!SEL.cands&&SR.selected&&SR.selected()){ const d=t.match(/^\s*(?:رقم|شقه|وحده)?\s*(\d{1,4})\s*$/); if(d) num=d[1]; }   /* v1.34: العمارة مفتوحة → «٣٢» لوحدها = رقم شقة فيها */
  const pick=/الشقه اللي|الوحده اللي|شقه في|وحده في|الشقه في|الوحده في|عايز شقه في|عايز الشقه|عايز اشوف شقه في/.test(t);
  if(num&&r.bld==null&&!r.bldCode&&SR.selected&&SR.selected()){ const sb=SR.selected(); r.bldCode=sb.code; }
  const hasB=r.bld!=null||!!r.bldCode;
  if(!num&&hasB&&SEL.cands&&SEL.cands.length&&SEL.cands.every(u=>String(u.n)===String(SEL.cands[0].n))) num=String(SEL.cands[0].n);   /* «فى عمارة ٢» بعد ما سألنا رقم ٣٢ فى أنهى عمارة */
  const cont=SEL.cands&&(r.view||r.floor!=null||r.area||num||/b\s*0*\d{1,2}\s*[ab]/.test(t)||/الاولي|التانيه|التالته|الرابعه|الاخيره|دي\s/.test(t)||/^\s*\d{2,4}\s*$/.test(t));
  if(!(num||(hasB&&pick)||cont)) return false;
  if(cont&&!num){ const d=t.match(/^\s*(\d{2,4})\s*$/); if(d) num=d[1]; }
  let L;
  /* الاختيارات بتتجمّع على مدار الكلام (إطلالة + دور + مساحة)، واللى يتقال جديد بيغيّر القديم */
  if(cont&&!hasB){ L=(SEL.base||SEL.cands).slice(); if(r.view) SEL.crit.view=r.view; if(r.floor!=null) SEL.crit.floor=r.floor; if(r.area) SEL.crit.area=r.area; r.view=SEL.crit.view; r.floor=SEL.crit.floor; r.area=SEL.crit.area; }
  else { SEL.crit={view:r.view,floor:r.floor,area:r.area}; L=SR.UNITS().filter(u=>u.m!=null||u.n);
    if(hasB){ const code=r.bldCode||('B'+String(r.bld).padStart(2,'0')); const bb=SR.BLD.find(b=>b.code===code||b.units.indexOf(code)>=0||b.units.indexOf('B'+r.bld)>=0);
      if(!bb){ say('مش لاقى عمارة بالرقم ده. قولّى مثلاً عمارة ٧ أو B07.',{pose:'think'}); return true; } SEL.b=bb; L=L.filter(u=>bb.units.indexOf(u.b)>=0); }
    if(!num) L=L.filter(u=>u.s==='a'); SEL.base=L.slice(); }
  if(cont&&SEL.listed&&!num&&!r.view&&r.floor==null&&!r.area){ L=SEL.listed.slice(); }
  if(cont&&SEL.listed){ const cm=t.match(/b\s*0*(\d{1,2})\s*([ab])\s*-?\s*(\d{2,4})?/)||t.match(/(?:^|\s)(a|b)(?:\s|$)/);
    if(cm){ const letter=(cm[2]||cm[1]).toUpperCase(); const hit=SEL.listed.filter(u=>String(u.b).toUpperCase().endsWith(letter)); if(hit.length===1){ openPicked(hit[0]); return true; } } }
  if(cont&&SEL.listed){ const ord={'الاولي':0,'التانيه':1,'التالته':2,'الرابعه':3}; for(const k in ord) if(t.includes(k)&&SEL.listed[ord[k]]) L=[SEL.listed[ord[k]]]; if(t.includes('الاخيره')) L=[SEL.listed[SEL.listed.length-1]]; }
  if(exB) L=L.filter(u=>String(u.b).toUpperCase()===exB);
  if(num) L=L.filter(u=>String(u.n)===String(num)||String(u.n).replace(/^0+/,'')===String(num).replace(/^0+/,''));
  if(r.view) L=L.filter(u=>viewMatch(u.v,r.view));
  if(r.floor!=null) L=L.filter(u=>u.f===r.floor);
  if(r.area) L=L.filter(u=>Math.abs((u.a||0)-r.area)<=4);
  if(!L.length){ say(num?'مش لاقى وحدة بالرقم ده'+(SEL.b?' فى عمارة '+SEL.b.code:'')+'. قولّى رقم العمارة ورقم الشقة، زى «شقة ١٠٢ فى عمارة ٦».':'مفيش شقة متاحة بالمواصفات دى'+(SEL.b?' فى عمارة '+SEL.b.code:'')+'. تحب أدوّرلك على حاجة قريبة؟',{pose:'think'}); return true; }
  /* v1.34: رقم شقة متكرر (زى ٣٢ فى B01A وB01B) → نعرض الشقق نفسها بكودها ومواصفاتها ونسأل أنهى واحدة — مش نسأل عن الإطلالة */
  if(L.length>3&&num&&!hasB){ SEL.cands=L; SEL.listed=null; const bs=[...new Set(L.map(u=>u.b))];
    say('فيه شقة رقم '+num+' فى '+nf.format(bs.length)+' عمارات: '+bs.join(' و')+'. فى أنهى عمارة؟',{pose:'think'}); return true; }
  if(L.length>1&&num){ SEL.cands=L; SEL.base=L.slice(); SEL.listed=L.slice(0,6); SEL.crit={};
    const b0=SEL.b||bldOf(L[0].b); if(b0){ try{ goTo(b0,L[0].f,L); }catch(e){} }
    say('فيه '+shqN(L.length)+' رقم '+num+': '+SEL.listed.map(u=>u.b+'-'+u.n+' '+nf.format(u.a)+' متر '+viewName(u.v)+(u.s!=='a'?' (مش متاحة)':(u.p?' بـ '+moneyAr(u.p):''))).join('، و')+'. أنهى واحدة؟',{pose:'open'}); return true; }
  if(L.length===1){ openPicked(L[0]); return true; }
  SEL.cands=L; SEL.listed=null; const b=SEL.b||bldOf(L[0].b); if(b){ try{ goTo(b,null,L); }catch(e){} }
  const cnt=(arr,key)=>{ const c=new Map(); arr.forEach(u=>{ const k=key(u); c.set(k,(c.get(k)||0)+1); }); return c; };
  const vs=cnt(L,u=>viewName(u.v)), fs=cnt(L,u=>u.f), as=cnt(L,u=>u.a);   /* لو الإطلالة اتحددت مانسألش عنها تانى (حتى لو فيه ناصية) */
  const where=b?' فى عمارة '+b.code:'';
  if(vs.size>1&&r.view==null){ say('عندنا '+shqN(L.length)+' متاحة'+where+': '+[...vs].map(([k,n])=>nf.format(n)+' '+k).join('، و')+'. تحب أنهى إطلالة؟',{pose:'open'}); return true; }
  if(fs.size>1&&r.floor==null){ say('فيه '+shqN(L.length)+where+': '+[...fs].sort((a,c)=>a[0]-c[0]).map(([f,n])=>nf.format(n)+' فى الدور '+FL[f]).join('، و')+'. تحب أنهى دور؟',{pose:'open'}); return true; }
  if(as.size>1&&!r.area&&L.length>4){ say('المساحات المتاحة'+where+': '+[...as].sort((a,c)=>a[0]-c[0]).map(([a,n])=>nf.format(a)+' متر').join('، و')+'. تحب أنهى مساحة؟',{pose:'open'}); return true; }
  SEL.listed=L.slice(0,5);
  say('عندنا '+SEL.listed.map((u,i)=>'شقة '+u.n+' '+nf.format(u.a)+' متر'+(u.p?' بـ '+moneyAr(u.p):'')).join('، و')+'. أنهى واحدة؟ قولّى رقمها.',{pose:'open'}); return true;
}

/* ---------------- v1.29: أى زرار فى الشوروم ينفع يتقال بالصوت (اتجاه عام) ---------------- */
function clickId(id){ const e=document.getElementById(id); if(e){ e.click(); return true; } return false; }
/* v1.35: الفرش بالصوت جوه الشقة 3D */
const F_SAY=[[/ركنه|كنبه ال|حرف ال/,'sofaL','الكنبة الركنة'],[/كنبه|كنب|صوفا|انتريه/,'sofa3','الكنبة'],[/فوتيه/,'arm','الفوتيه'],[/ترابيزه وسط|ترابيزه صالون/,'coffee','ترابيزة الوسط'],[/ترابيزه جنب|ترابيزه صغيره/,'side','الترابيزة'],
  [/تلفزيون|تليفزيون|شاشه|تي في/,'tv','وحدة التلفزيون'],[/سجاده|سجاد|كليم/,'rug','السجادة'],[/اباجوره|لمبه/,'lamp','الأباچورة'],[/زرعه|زرع|نبات|شجره/,'plant','الزرعة'],[/سفره (٤|4|اربع)|سفره صغيره/,'din4','السفرة'],[/سفره/,'din6','السفرة'],[/بوفيه/,'buffet','البوفيه'],
  [/سرير فردي|سرير صغير|سرير اطفال/,'bedS','السرير'],[/سرير/,'bedK','السرير'],[/كومودينو|كمودينو/,'night','الكومودينو'],[/دولاب/,'ward','الدولاب'],[/تسريحه/,'dress','التسريحة'],[/مكتب/,'desk','المكتب'],
  [/جزيره|بار/,'island','البار'],[/تلاجه|ثلاجه/,'fridge','التلاجة'],[/وحده مطبخ/,'kitM','وحدة المطبخ'],[/مطبخ/,'kitR','المطبخ'],[/تواليت|قاعده/,'wc','التواليت'],[/حوض|لافابو/,'vanity','الحوض'],[/دش|شاور|كابينه/,'shower','الدش'],[/بانيو/,'tub','البانيو']];
const F_COL=[[/بيج/,'#d9cbb4'],[/رمادي غامق|فحمي/,'#4a4f56'],[/رمادي|رصاصي/,'#8d9196'],[/كحلي|نيفي|ازرق/,'#2c3e5c'],[/اخضر|زيتي/,'#5f6b46'],[/تيراكوتا|طوبي|برتقالي/,'#b0613f'],[/ابيض/,'#efede8'],[/اسود/,'#26272a'],[/موف|بنفسجي/,'#7b5c7e'],[/كراميل|بني فاتح/,'#a8763e'],[/جوز|بني/,'#6b4a2f'],[/بلوط|خشب فاتح/,'#c9a77c'],[/ماهوجني/,'#5a2e22']];
function furnFlow(t,I){
  const st=I.state?I.state():null; if(!st) return false;
  if(/خلصت الفرش|كفايه فرش|اقفل الفرش|خلصنا الفرش/.test(t)){ I.cmd('furnishOff'); say('تمام، دى الشقة بالفرش.',{pose:'thumbs'}); return true; }
  if(/شيل العفش كله|امسح العفش كله|امسح الكل|فضي الشقه/.test(t)){ I.cmd('clearAll'); say('شلت العفش كله.',{pose:'open'}); return true; }
  if(st.drawing!=null&&/^\s*(تمام|خلصت|خلاص|كده|اقفل الفراغ)\s*$/.test(t)){ if(I.cmd({zone:'ok'})) say('حددت الفراغ. اختار له الخامة من اللستة.',{pose:'open'}); else say('حدد ٣ أركان على الأقل.',{pose:'think'}); return true; }
  if(/حدد فراغ|فراغ جديد|احدد فراغ|حدد مساحه|حدد اوضه/.test(t)){ I.cmd({zone:'draw'}); say('دوس على أركان الفراغ على الأرض واحد واحد، ولما تخلص دوس على أول نقطة أو قولّى «تمام».',{pose:'open'}); return true; }
  const fl=t.match(/(ارضيه|الارض)\D*(باركيه|خشب|سيراميك|بورسلين|رخام|البلان)/); if(fl){ const k=/باركيه|خشب/.test(fl[2])?'wood':/رخام/.test(fl[2])?'marble':/البلان/.test(fl[2])?'plan':'tile'; const all=/كلها|كله|الشقه كلها/.test(t); I.cmd(all?{floor:k,all:'reset'}:{floor:k}); say(all?'غيّرت أرضية الشقة كلها.':(st.zoneSel?'غيّرت أرضية الفراغ ده.':'غيّرت الأرضية.'),{pose:'open'}); return true; }
  if(/(ضيف|حط|حطلي|زود|هات|عايز|ضيفلي)/.test(t)){ const f=F_SAY.find(([re])=>re.test(t)); if(f){ const r=I.cmd({add:f[1]}); if(r){ say('حطيت '+f[2]+'. اسحبها بصباعك لمكانها، أو قولّى «حركها يمين» أو «لفها».',{pose:'open'}); return true; } } }
  if(/^\s*(افرش|افرشها|عايز افرش|فرش|نفرش|ابدا الفرش|العفش)\s/.test(t)||/افرش الشقه|نبدا نفرش|وضع الفرش/.test(t)){ I.cmd('furnishOn'); say('اختار القطعة من اللستة اللى على اليمين، أو قولّى مثلاً «حط كنبة» أو «حط سرير».',{pose:'open'}); return true; }
  if(!st.sel) return false;
  if(/(كرر|تكرار|واحده كمان|واحد كمان|زيها|زيه)/.test(t)){ I.cmd('dup'); say('عملت واحدة زيها.',{pose:'open'}); return true; }
  if(/^\s*(امسح|شيل|امسحها|شيلها|امسحه|شيله)(\s|$)/.test(t)||/(امسح|شيل) (القطعه|ده|دي)/.test(t)){ I.cmd('del'); say('شلتها.',{pose:'open'}); return true; }
  const mv=t.match(/(حرك|حركها|حركه|زق|زقها|زقه|وديها|وديه|نزلها|طلعها)\D*(يمين|شمال|يسار|قدام|ورا|فوق|تحت)/);
  if(mv){ const d={يمين:'right',شمال:'left',يسار:'left',قدام:'up',فوق:'up',ورا:'down',تحت:'down'}[mv[2]]; const stp=/متر/.test(t)?1:/شويه|حبه|سنه/.test(t)?0.15:0.3; I.cmd({move:d,step:stp}); show('تمام 👌'); hideBubLater(1200); return true; }
  if(/(لف|لفها|لفه|دور|دورها|دوره)/.test(t)&&!/وقف|حوالين/.test(t)){ const deg=/شويه|حبه/.test(t)?15:90; I.cmd({rot:/شمال|يسار|عكس/.test(t)?-deg:deg}); show('لفّيتها.'); hideBubLater(1200); return true; }
  const col=F_COL.find(([re])=>re.test(t)); if(col&&/(لون|خليها|خليه|غير|اعملها|اعمله)/.test(t)){ I.cmd({color:{slot:/الرجل|الارجل|الخشب|الاطار/.test(t)?'acc':'main',hex:col[1]}}); say('غيّرت اللون.',{pose:'open'}); return true; }
  return false;
}
function commandFlow(q){
  const t=' '+norm(q).replace(/[؟?!.،,]/g,' ')+' ';
  const viewing=document.body.classList.contains('viewing'), uo=SR.unitOpen&&SR.unitOpen(), po=SR.selected&&SR.selected();
  // وقّف الكلام / الجولة
  if(/^\s*(وقف|استني|اسكت|بس كده|كفايه)\s*$/.test(t)){ sayId++; stopAll(); stopTour(); show('تمام 👌'); hideBubLater(1500); return true; }
  // v1.31: لو الـQR مفتوح، «اقفل/ارجع/خلاص» بتقفله الأول
  { const ov=document.getElementById('qrOv'); if(ov&&ov.classList.contains('open')&&/^\s*(ارجع|رجوع|اقفل|اقفلها|اقفله|خلاص|تمام|شكرا)\s*$/.test(t)){ if(SR.hideQR) SR.hideQR(); say('تمام.',{pose:'open'}); return true; } }
  // v1.33: الشقة 3D من جوه
  { const I=SR.interior, io=I&&I.isOpen();
    if(io&&furnFlow(t,I)) return true;
    if(io){
      if(/^\s*(ارجع|رجوع|اقفل|اقفلها|اقفله|خلاص|اطلع|اخرج|رجعني)\s*$/.test(t)||/(اقفل|اطلع من|اخرج من)\s*(ال)?(شقه|3d)/.test(t)){ I.cmd('close'); say('رجعنا لبيانات الشقة.',{pose:'open'}); return true; }
      if(/من فوق|فوق|البلان|توب/.test(t)){ I.cmd('top'); say('دى الشقة من فوق.',{pose:'open'}); return true; }
      if(/3d|ثري دي|تلاتي|زاويه|مجسم|من الجنب/.test(t)){ I.cmd('persp'); say('تمام.',{pose:'open'}); return true; }
      if(/لف|دور حوالين|اتلف/.test(t)){ I.cmd('orbit'); say('بلف حوالين الشقة. قول «وقف اللف» لما تحب.',{pose:'open'}); return true; }
      if(/وقف اللف/.test(t)){ I.cmd('orbit'); return true; }
      if(/(وطي|نزل|قصر|شيل)\s*(ال)?حيطان|حيطان (واطيه|قصيره)/.test(t)){ I.cmd('wallsLow'); say('وطّيت الحيطان عشان تشوف أحسن.',{pose:'open'}); return true; }
      if(/(علي|ارفع|رجع)\s*(ال)?حيطان|حيطان كامله/.test(t)){ I.cmd('wallsHigh'); say('رجّعت الحيطان كاملة.',{pose:'open'}); return true; }
      if(/(قرب|كبر|زوم)/.test(t)){ I.cmd('in'); show('قرّبت.'); hideBubLater(1200); return true; }
      if(/(بعد|صغر)/.test(t)){ I.cmd('out'); show('بعّدت.'); hideBubLater(1200); return true; }
    }
    if(!io&&I&&uo&&/(ادخل|دخلني|خش|وريني|افتح|شوف)\s*(ال)?(شقه|وحده)?\s*(من جوه|3d|ثري دي|من جوا)|الشقه (3d|من جوه|من جوا)|(^|\s)3d(\s|$)|ثري دي/.test(t)){
      if(I.has()){ I.open(); say('اتفضل، دى الشقة من جوه بالمقاس الحقيقى. تقدر تقولى «من فوق» أو «لف» أو «وطّى الحيطان».',{pose:'open'}); }
      else say('الشقة دى لسه ماتجهزتش 3D.',{pose:'open'});
      return true; }
  }
  // رجوع / قفل
  if(/^\s*(ارجع|رجوع|اقفل|اقفلها|اقفله|خلاص|رجعني|ارجع ورا)\s*$/.test(t)||/(اقفل|قفل)\s*(الشاشه|الوحده|الشقه|البلان|الصفحه|اللوحه)/.test(t)||/ارجع (للبلان|للشقه|للوحده)/.test(t)){
    if(viewing){ clickId('vBack'); say('رجعنا للشقة.',{pose:'open'}); return true; }
    if(uo){ clickId('uClose'); say('قفلت الوحدة. تحب تشوف شقة تانية؟',{pose:'open'}); return true; }
    const pan=document.getElementById('panel'); if(po||(pan&&pan.classList.contains('open'))){ clickId('pClose'); say('تمام.',{pose:'idle'}); return true; }
    clickId('bHome'); say('ده المشروع كله من فوق.',{pose:'open'}); return true; }
  if(/الموقع كله|المشروع كله|من فوق|الصوره الكامله|ارجع للاول|الرئيسيه|وريني المشروع من بعيد/.test(t)){
    if(viewing) clickId('vBack'); if(uo) clickId('uClose'); clickId('bHome'); say('ده أكوا بيرل سيتى كله من فوق.',{pose:'open'}); return true; }
  if(/كل المتاح|كل الوحدات المتاحه|اعرض المتاح|لسته المتاح|قايمه المتاح/.test(t)&&!/(b\s*\d|عماره|مبني|مول)/.test(t)){ if(uo) clickId('uClose'); clickId('bAll'); say('دى كل الوحدات المتاحة. دوس على أى واحدة، أو قولّى رقمها.',{pose:'open'}); return true; }
  if(/ملء الشاشه|فول سكرين|شاشه كامله|كبر الشاشه/.test(t)){ clickId('bFs'); show('تمام 👌'); hideBubLater(1500); return true; }
  if(uo&&!viewing){
    const zb=z=>{ const b=document.querySelector('#uPlan .zh button[data-z="'+z+'"]'); if(b){ b.click(); return true; } return false; };
    if(/(كبر|قرب|زوم|كبرلي)\s*(البلان|الرسمه|المخطط)?/.test(t)&&/كبر|قرب|زوم/.test(t)&&!/الشاشه/.test(t)){ zb('1.25'); zb('1.25'); show('كبّرت البلان.'); hideBubLater(1500); return true; }
    if(/(صغر|بعد)\s*(البلان|الرسمه|المخطط)?/.test(t)&&/صغر|بعد/.test(t)){ zb('0.8'); zb('0.8'); show('صغّرت البلان.'); hideBubLater(1500); return true; }
    if(/البلان كله|ظبط البلان|رجع البلان/.test(t)){ zb('0'); show('ده البلان كله.'); hideBubLater(1500); return true; }
  }
  // الدور فى العمارة المفتوحة
  if(po&&!uo&&/(الدور|دور)\s/.test(t)){ const r=parse(q); if(r.floor!=null&&SR.setFloor){ SR.setFloor(r.floor); say('دى شقق الدور '+(FL[r.floor]||'')+' فى '+po.code+'.',{pose:'open'}); return true; } }
  return false;
}

function answer(q){
  if(commandFlow(q)) return;
  if(SR.unitOpen&&SR.unitOpen()&&(unitReply(q)||unitAdvisor(q))) return;
  const r=parse(q); const U=SR.UNITS();
  if(guideFlow(q)) return;
  if(selectFlow(q,r)) return;
  { const f=faqMatch(q); if(f){ SEL.cands=null; return say(String(f.a),{pose:'talk'}); } }
  SEL.cands=null; SEL.listed=null; SEL.b=null; SEL.base=null; SEL.crit={};
  if(r.landmarks){ const P=allPlaces(); if(P.length) return visitPlaces(P,true); return startTour(); }
  if(r.tour){ return startTour(); }
  if(!/شق[هة]|شقق|وحد[هة]|وحدات|متاح|سعر|اسعار|مساح|متر|دور|تقسيط|كاش/.test(norm(q))){ const pl=matchPlaces(q); if(pl.length) return visitPlaces(pl); }
  if(r.thanks){ return say('العفو! أنا هنا لو احتجت أى حاجة تانية.',{pose:'thumbs'}); }
  if(r.who&&!r.want){ return say('أنا مستر بيرل، مساعدك فى أكوا بيرل سيتى. اسألنى عن الشقق المتاحة، والمساحات، والأسعار، والإطلالة، وأنا أوريك مكانها على الماكيت.',{pose:'open'}); }
  if(r.greet&&!r.want&&r.bld==null&&!r.view){ return say('أهلاً بيك فى أكوا بيرل سيتى! تحب تشوف شقق على اللاجون، ولا بمساحة معينة؟',{pose:'wave'}); }
  let L=U.filter(u=>u.s==='a');
  let bld=null;
  if(r.bld!=null||r.bldCode){
    const code=r.bldCode||('B'+String(r.bld).padStart(2,'0')); const code2=r.bldCode||('B'+r.bld);
    bld=SR.BLD.find(b=>b.code===code||b.code===code2||b.units.indexOf(code)>=0||b.units.indexOf(code2)>=0);
    if(!bld){ return say('مش لاقى عمارة بالرقم ده على الماكيت. جرّب تقولّى مثلاً عمارة ٧ أو B07.',{pose:'think'}); }
    L=L.filter(u=>bld.units.indexOf(u.b)>=0);
  }
  if(r.view) L=L.filter(u=>viewMatch(u.v,r.view));
  if(r.floor!=null) L=L.filter(u=>u.f===r.floor);
  if(r.fin) L=L.filter(u=>String(u.fin).includes(r.fin));
  if(r.area) L=L.filter(u=>u.a&&Math.abs(u.a-r.area)<=15);
  if(r.budget) L=L.filter(u=>u.p&&u.p<=r.budget*1.03);
  const nothingAsked=r.bld==null&&!r.bldCode&&!r.view&&r.floor==null&&!r.fin&&!r.area&&!r.budget&&!r.sort&&!r.count;
  /* أى سؤال مش عن مواصفات وحدة (تقسيط، مزايا، استلام، أى كلام عام) → المخ */
  if(nothingAsked){
    if(window.PEARL_AI_URL) return askAI(q);
    return say('ممكن تسألنى مثلاً: «عايز شقة على اللاجون»، أو «أرخص شقة»، أو «شقة ١٥٠ متر فى الدور الأول».',{pose:'think'});
  }
  if(!L.length){
    if(bld){ SR.selectBuilding(bld); SR.setAvailOnly(true);
      const anyAv=SR.UNITS().some(u=>u.s==='a'&&bld.units.indexOf(u.b)>=0);
      if(!anyAv&&!r.view&&r.floor==null&&!r.fin&&!r.area&&!r.budget) return pointAt(bld,(bld.code==='MALL'?'المول':'عمارة '+bld.code)+' كامل العدد، كل وحداته اتباعت. تحب أوريك المتاح فى عمارة تانية؟'); }
    return say('للأسف مفيش وحدات متاحة بالمواصفات دى دلوقتى.'+(r.area?' جرّب مساحة قريبة.':r.budget?' جرّب ميزانية أعلى شوية.':' جرّب تغيّر الطلب شوية.'),{pose:'think'});
  }
  if(r.sort==='priceAsc') L.sort((a,b)=>(a.p||9e12)-(b.p||9e12));
  else if(r.sort==='priceDesc') L.sort((a,b)=>(b.p||0)-(a.p||0));
  else if(r.sort==='areaDesc') L.sort((a,b)=>(b.a||0)-(a.a||0));
  else if(r.sort==='areaAsc') L.sort((a,b)=>(a.a||9e9)-(b.a||9e9));
  // تجميع بالعمارة
  const by=new Map(); L.forEach(u=>{ const b=bldOf(u.b); if(!b) return; if(!by.has(b)) by.set(b,[]); by.get(b).push(u); });
  const groups=[...by.entries()].sort((a,b)=>b[1].length-a[1].length);
  if(!groups.length) return say('الوحدات دى مش ظاهرة على الماكيت لسه.',{pose:'think'});
  // لو طلب «الأرخص/الأكبر» يبقى وحدة واحدة
  if(r.sort&&!r.count){
    const u=L[0], b=bldOf(u.b);
    goTo(b,u.f,[b]);
    const txt=(r.sort==='priceAsc'?'أرخص وحدة':r.sort==='priceDesc'?'أغلى وحدة':r.sort==='areaDesc'?'أكبر وحدة':'أصغر وحدة')+' متاحة'+descr(r)+': '+u.b+'-'+u.n+'، '+nf.format(u.a)+' متر فى الدور '+FL[u.f]+(u.p?'، بسعر '+fmtM(u.p):'')+'.';
    const sp=txt.replace(u.b+'-'+u.n,'عمارة '+u.b.replace(/^B0?/,'')+' شقة '+u.n).replace(fmtM(u.p||0),fmtMs(u.p||0)).replace(/٬/g,'');
    return pointAt(b,txt,sp);
  }
  const total=L.length, ps=L.map(u=>u.p).filter(Boolean), as=L.map(u=>u.a).filter(Boolean);
  const top=groups[0][0];
  const list=groups.map(g=>g[0]);
  if(groups.length===1){
    const f=r.floor!=null?r.floor:mode(groups[0][1].map(u=>u.f));
    goTo(top,f,[top]);
    const txt=(top.code==='MALL'?'فى المول':'فى عمارة '+top.code)+' عندنا '+cnt(total)+descr(r)+(as.length?(Math.min(...as)===Math.max(...as)?'، بمساحة '+nf.format(as[0])+' متر':'، من '+nf.format(Math.min(...as))+' لـ '+nf.format(Math.max(...as))+' متر'):'')+(ps.length?'، تبدأ من '+fmtM(Math.min(...ps)):'')+'. دوس على أى وحدة تشوف البلان بتاعها.';
    return pointAt(top,txt,speakable(txt,ps));
  }
  goTo(top,r.floor!=null?r.floor:mode(groups[0][1].map(u=>u.f)),list.slice(0,6));
  const names=list.slice(0,4).map(b=>b.code).join(' و ');
  const txt='عندنا '+cnt(total)+descr(r)+' فى '+nf.format(groups.length)+' عمارات: '+names+(groups.length>4?' وغيرهم':'')+(ps.length?'، تبدأ من '+fmtM(Math.min(...ps)):'')+'. أكتر عمارة فيها اختيارات هى '+top.code+'، وفتحتهالك.';
  return pointAt(top,txt,speakable(txt,ps));
}
function cnt(n){ return n===1?'وحدة واحدة متاحة':n===2?'وحدتين متاحين':nf.format(n)+' '+plural(n); }
function plural(n){ return n===1?'وحدة متاحة':n===2?'وحدتين متاحين':n<=10?'وحدات متاحة':'وحدة متاحة'; }
function descr(r){ return (r.view==='lagoon'?' على اللاجون':r.view==='corner'?' ناصية':r.view==='garden'?' على الحديقة':r.view==='road'?' على الشارع':r.view==='open'?' بفيو مفتوح':'')+(r.area?' بمساحة حوالى '+nf.format(r.area)+' متر':'')+(r.floor!=null?' فى الدور '+FL[r.floor]:'')+(r.fin?(r.fin==='نصف'?' نص تشطيب':' تشطيب كامل'):'')+(r.budget?' فى حدود '+fmtM(r.budget):''); }
function speakable(txt,ps){ let s=txt.replace(/B0?(\d+)/g,'بى $1').replace(/٬/g,''); if(ps&&ps.length) s=s.replace(fmtM(Math.min(...ps)),fmtMs(Math.min(...ps))); return s.replace('دوس على أى وحدة تشوف البلان بتاعها.',''); }
function mode(a){ const c={}; let b=a[0],m=0; a.forEach(x=>{ c[x]=(c[x]||0)+1; if(c[x]>m){m=c[x];b=x;} }); return b; }
function goTo(b,f,list){
  /* v1.21: شاشة الوحدة مابتتقفلش غير بالـ ✕ */
  SR.setAvailOnly(true);
  SR.selectBuilding(b);
  if(f!=null) setTimeout(()=>SR.setFloor(f),60);
  SR.highlight(list||[b]);
}
function pointAt(b,txt,spoken){
  // استنى الكاميرا توصل وبعدين شاور ناحية العمارة
  setTimeout(()=>{
    const p=SR.screenOf(b), px=root.getBoundingClientRect(); const cx=px.left+px.width/2;
    const dy=p.y<px.top-40;
    setPose(p.x>=cx?'pointR':'pointL',5200);
    say(txt,{spoken});
  },900);
  show('ثانية واحدة…');
}

/* ---------------- الذكاء الاصطناعى (المرحلة التانية) ---------------- */
async function askAI(q){ busyN++; try{ return await askAI_(q); }finally{ busyN--; } }
async function askAI_(q){
  setPose('think'); show('بفكّر…');
  /* جملة انتظار فورًا بنفس الصوت */
  let fid=++sayId; stopAll(); let fillerDone=Promise.resolve();
  if(fillerUrls.length){ const fu=fillerUrls[fillerIx++%fillerUrls.length]; setPose('idle'); fillerDone=Promise.race([playAudio(fu,fid).catch(()=>{}), new Promise(r=>setTimeout(r,3000))]); }
  try{
    const ctx=SR.UNITS().filter(u=>u.s==='a').map(u=>[u.b,u.n,u.f,u.a,u.v,u.fin,u.p].join('|')).join('\n');
    const PL=(SR.PLACES?SR.PLACES():[]); const pctx=PL.map(p=>[p.id,p.n,p.t.replace(/\s+/g,' ')].join('|')).join('\n')+((SR.FAQ?SR.FAQ():[]).map(f=>'\n-|سؤال: '+f.q+'|'+String(f.a).replace(/\s+/g,' ')).join(''));
    const r=await fetch(window.PEARL_AI_URL,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({q,units:ctx,places:pctx,hist:AIH.slice(-7,-1)})});
    if(!r.ok) throw new Error('ai '+r.status);
    const j=await r.json(); const a=String(j.answer||'').slice(0,600);
    if(!a) throw new Error('empty');
    const spoken=a.replace(/B0?(\d+)/g,'بى $1');
    await Promise.all([fillerDone, prefetchTTS(spoken)]);
    if(fid!==sayId) return;   // العميل قاطعه بسؤال جديد
    setPose('idle');
    const pp=j.place&&PL.find(p=>p.id===String(j.place));
    if(pp){ placeCam(pp); setTimeout(()=>{ try{ const sp=SR.screenOf({cx:pp.x,cz:pp.z,top:pp.y||0}), px=root.getBoundingClientRect(); setPose(sp.x>=px.left+px.width/2?'pointR':'pointL',5200); }catch(e){} },2200); return say(a,{spoken:a.replace(/B0?(\d+)/g,'بى $1')}); }
    const b=j.building&&SR.BLD.find(x=>x.code===String(j.building).toUpperCase());
    if(b){ goTo(b,null,[b]); return pointAt(b,a,a.replace(/B0?(\d+)/g,'بى $1')); }
    say(a,{pose:'talk',spoken:a.replace(/B0?(\d+)/g,'بى $1')});
  }catch(e){ await fillerDone; if(fid!==sayId) return; setPose('idle'); say('السؤال ده مستشار المبيعات اللى فى المكتب هيجاوبك عليه بالتفصيل. وأنا أقدر أوريك الشقق المتاحة بالمساحة أو الإطلالة اللى تحبها.',{pose:'open'}); }
}

/* ---------------- الميكروفون ---------------- */
const Rec=window.SpeechRecognition||window.webkitSpeechRecognition;
const mic=document.getElementById('pMic'), typeBox=document.getElementById('pType'), inp=typeBox.querySelector('input');
let rec=null, listening=false;
/* v1.11: وضع المحادثة — دوسة واحدة والمايك يفضل مفتوح لحد ما تدوس تانى.
   وهو بيتكلم المايك بيقف مؤقتًا (عشان مايسمعش نفسه) وبعدين يرجع يسمع لوحده.
   لو مفيش كلام دقيقتين بيقفل لوحده. */
let convOn=false, lastHeard=0, resumeT=null;
const CONV_IDLE=120000;
function pearlBusy(){ return busyN>0 || talking || (curAudio&&!curAudio.paused&&!curAudio.ended) || (window.speechSynthesis&&speechSynthesis.speaking); }
function convStop(msg){ convOn=false; clearTimeout(resumeT); mic.classList.remove('conv','rec'); if(listening){ try{rec.abort();}catch(e){} } if(msg){ show(msg); hideBubLater(4000); } }
function convResume(){
  clearTimeout(resumeT); if(!convOn) return;
  if(Date.now()-lastHeard>CONV_IDLE) return convStop('قفلت الميكروفون. دوس عليه لو عايز تسأل تانى.');
  let quietSince=0;
  const wait=()=>{ if(!convOn) return; const now=performance.now();
    if(pearlBusy()) quietSince=0; else if(!quietSince) quietSince=now;
    if(quietSince&&now-quietSince>=1200) listenOnce(); else resumeT=setTimeout(wait,200); };
  resumeT=setTimeout(wait,200);
}
function startListen(){
  SR&&SR.poke();
  if(!Rec){ sayId++; stopAll(); typeBox.style.display='flex'; inp.focus(); show('اكتب سؤالك هنا تحت 👇','الجهاز ده مش بيدعم الكلام بالصوت'); return; }
  if(convOn){ convStop(); sayId++; stopAll(); show('قفلت الميكروفون.'); hideBubLater(2500); return; }
  sayId++; stopAll();
  convOn=true; lastHeard=Date.now(); mic.classList.add('conv'); listenOnce();
}
function listenOnce(){
  if(!convOn||listening) return;
  /* v1.25: كان بيقفل فى نص الكلام عند أول سكتة صغيرة — دلوقتى بيسمع على طول (continuous)
     وبيعتبر السؤال خلص لما تسكت ثانيتين تقريبًا */
  rec=new Rec(); rec.lang='ar-EG'; rec.interimResults=true; rec.maxAlternatives=1; rec.continuous=true;
  let finalTxt='', fatal=false, silT=null, started=0; const SIL=1900;
  const armSil=()=>{ clearTimeout(silT); silT=setTimeout(()=>{ try{ rec.stop(); }catch(e){} },SIL); };
  rec.onstart=()=>{ listening=true; mic.classList.add('rec'); clearTimeout(silT); silT=setTimeout(()=>{ try{ rec.stop(); }catch(e){} },9000); if(!pearlBusy()){ setPose('idle'); show('سامعك… اتكلم'); } };
  rec.onresult=e=>{ let fin='', interim=''; for(let i=0;i<e.results.length;i++){ const tr=e.results[i][0].transcript; if(e.results[i].isFinal) fin+=tr+' '; else interim+=tr; }
    finalTxt=(fin+interim).trim(); show('«'+finalTxt+'»'); armSil(); };
  rec.onerror=e=>{
    if(e.error==='not-allowed'||e.error==='service-not-allowed'){ fatal=true; convStop(); typeBox.style.display='flex'; show('محتاج إذن الميكروفون','أو اكتب سؤالك تحت'); }
    else if(e.error==='network'){ fatal=true; convStop(); typeBox.style.display='flex'; show('التعرّف على الصوت محتاج إنترنت','اكتب سؤالك تحت'); } };
  rec.onend=()=>{ clearTimeout(silT); listening=false; mic.classList.remove('rec'); if(fatal||!convOn) return;
    if(finalTxt){ lastHeard=Date.now(); ask(finalTxt); }
    else if(bub.textContent==='سامعك… اتكلم'){ bub.classList.remove('on'); }
    convResume(); };
  try{ rec.start(); }catch(e){ listening=false; convResume(); }
}
mic.onclick=startListen;
root.querySelector('.hit').onclick=startListen;
typeBox.querySelector('button').onclick=()=>{ const v=inp.value.trim(); if(v){ inp.value=''; ask(v); } };
inp.addEventListener('keydown',e=>{ if(e.key==='Enter'){ e.preventDefault(); typeBox.querySelector('button').click(); } e.stopPropagation(); });
/* على الكمبيوتر: كليك يمين على الميكروفون يفتح خانة الكتابة */
mic.addEventListener('contextmenu',e=>{ e.preventDefault(); typeBox.style.display=typeBox.style.display==='flex'?'none':'flex'; if(typeBox.style.display==='flex') inp.focus(); });

/* v1.30: كل سؤال بيتسجل (السؤال بس — من غير أى بيانات) فى «أسئلة العملاء» بداشبورد الشوروم */
const QLOG_URL='https://aqua-pearl-default-rtdb.europe-west1.firebasedatabase.app/showroom_qlog.json';
let qlogLast='', qlogT=0;
function qlog(q){
  try{ const t=String(q||'').trim().slice(0,300); if(t.length<2||new URLSearchParams(location.search).has('setup')) return;
    if(t===qlogLast&&Date.now()-qlogT<30000) return; qlogLast=t; qlogT=Date.now();
    fetch(QLOG_URL,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({q:t,src:'sr',at:{'.sv':'timestamp'}}),keepalive:true}).catch(()=>{}); }catch(e){}
}
function ask(q){ if(!SR) return; qlog(q); hist('u',q); try{ answer(q); }catch(e){ console.error(e); say('حصلت مشكلة صغيرة، جرّب تانى.',{pose:'think'}); } try{ askChips(); }catch(e){} }
/* v1.31: لو السؤال قريب من سؤال كتبته الإدارة فى «أسئلة وإجابات مستر بيرل» يرد بالإجابة فورًا */
const FAQ_STOP=new Set(['مستر','بيرل','يا','احنا','انا','انت','هو','هي','ده','دي','دا','دول','في','فى','من','علي','عن','الي','لو','ممكن','عايز','عايزه','اعرف','قولي','تقولي','قولّي','طب','طيب','بقي','بقى','كده','كدا','يعني','هل','ايه','اللي','و','او','ولا','مع','بس','لسه','كمان','شويه']);
function faqToks(s){ return norm(s).replace(/[؟?!.،,:;()"'«»\-]/g,' ').split(/\s+/).filter(Boolean).filter(w=>!FAQ_STOP.has(w)).map(w=>{ let x=w; if(x.length>3&&x[0]==='و') x=x.slice(1); if(x.length>4&&x.startsWith('ال')) x=x.slice(2); if(x.length>4&&/^[هحب]/.test(x)) x=x.slice(1); return x; }).filter(w=>w.length>=2); }
function faqMatch(q){
  const F=(SR.FAQ?SR.FAQ():[])||[]; const L=Array.isArray(F)?F:Object.values(F); if(!L.length) return null;
  const A=faqToks(q); if(!A.length) return null; let best=null, bs=0;
  const sk=w=>w.replace(/[اوي]/g,'');   /* «التسليم» و«هيتسلم» → «تسلم» */
  const eq=(a,b)=>a===b||(a.length>=4&&b.length>=4&&(a.includes(b)||b.includes(a)))||(sk(a).length>=3&&sk(a)===sk(b));
  for(const f of L){ if(!f||!f.q||!f.a) continue; const B=faqToks(f.q); if(!B.length) continue;
    const hit=B.filter(b=>A.some(a=>eq(a,b))).length, hitA=A.filter(a=>B.some(b=>eq(a,b))).length;
    const sc=Math.min(hit/B.length, hitA/A.length);
    if(hit>=Math.min(2,B.length)&&sc>bs){ bs=sc; best=f; } }
  return bs>=0.6?best:null;
}
window.PEARL={ask,say,setPose,parse,parsePay};

/* ---------------- التشغيل ---------------- */
function boot(){
  SR=window.__SR;
  // اللوحة بتغطى مستر بيرل على الموبايل: نخبّيه وهى مفتوحة
  const panel=document.getElementById('panel');
  const sync=()=>{ const small=matchMedia('(max-width:760px)').matches, open=panel&&panel.classList.contains('open'); const u=document.getElementById('unit'); const uo=u&&u.classList.contains('open');
    document.body.classList.toggle('pOpen',!!open&&!small);
    /* v1.28: الوحدة مفتوحة → مستر بيرل بيفضل ظاهر (على الشاشات الكبيرة) كمستشار مبيعات للوحدة */
    const hideIt=(small&&(open||uo));
    root.classList.toggle('hide',hideIt); bar.classList.toggle('hide',hideIt); bub.classList.toggle('hide',hideIt);
    document.body.classList.toggle('pUnit',!!uo&&!small);
    if(!!uo!==UA.open){ UA.open=!!uo; UA.pending=uo?'start':null; UA.askedPkg=false; UA.gotDown=false; UA.gotYears=false; UA.modeSet=false; askChips(); } };
  new MutationObserver(sync).observe(panel,{attributes:true,attributeFilter:['class']});
  const u=document.getElementById('unit'); if(u) new MutationObserver(sync).observe(u,{attributes:true,attributeFilter:['class']});
  sync();
  setTimeout(()=>{ say('أهلاً بيك فى أكوا بيرل سيتى! أنا مستر بيرل. دوس على الميكروفون، واسألنى عن المكان اللى هيغيّر شكل حياتك فى الإسماعيلية.',{pose:'wave'}); },1800);
  /* كل شوية وهو فاضى: حركة صغيرة عشان يبان عايش */
  setInterval(()=>{ if(pose==='idle'&&!talking&&Math.random()<0.35){ const p=['thumbs','open','think'][Math.floor(Math.random()*3)]; setPose(p,2200); } },22000);
}
if(window.__SR) boot(); else window.addEventListener('sr-ready',boot,{once:true});
})();
