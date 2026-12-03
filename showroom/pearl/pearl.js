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
const V='?v=1.13';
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
const CHIPS=['عايز شقة على اللاجون','أرخص شقة متاحة','شقة ١٥٠ متر','إيه المتاح فى B07','إنت مين؟'];
CHIPS.forEach((t,i)=>{ const b=document.createElement('button'); b.className='pChip'+(i>2?' pcx':''); b.textContent=t; b.onclick=()=>{ SR&&SR.poke(); ask(t); }; bar.appendChild(b); });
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
function say(text,{pose:p,sub,spoken}={}){
  show(text,sub);
  if(p) setPose(p,Math.max(2600,text.length*70));
  const words=(spoken||text);
  const dur=Math.max(1800,words.length*75);
  const id=++sayId; stopAll();
  if(convOn&&listening){ try{rec.abort();}catch(e){} }   // مايسمعش نفسه
  if(window.PEARL_TTS_URL){
    speakAI(words,id).then(()=>{ if(id===sayId) hideBubLater(6000); }).catch(e=>{ console.warn('pearl voice → device',e&&e.message); if(id===sayId) speakDevice(words,dur); });
    return;
  }
  speakDevice(words,dur);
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
  if(/شكرا|متشكر|تسلم|ميرسي/.test(t)) r.thanks=1;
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
function answer(q){
  const r=parse(q); const U=SR.UNITS();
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
    const r=await fetch(window.PEARL_AI_URL,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({q,units:ctx})});
    if(!r.ok) throw new Error('ai '+r.status);
    const j=await r.json(); const a=String(j.answer||'').slice(0,600);
    if(!a) throw new Error('empty');
    const spoken=a.replace(/B0?(\d+)/g,'بى $1');
    await Promise.all([fillerDone, prefetchTTS(spoken)]);
    if(fid!==sayId) return;   // العميل قاطعه بسؤال جديد
    setPose('idle');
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
  rec=new Rec(); rec.lang='ar-EG'; rec.interimResults=true; rec.maxAlternatives=1; rec.continuous=false;
  let finalTxt='', fatal=false;
  rec.onstart=()=>{ listening=true; mic.classList.add('rec'); if(!pearlBusy()){ setPose('idle'); show('سامعك… اتكلم'); } };
  rec.onresult=e=>{ let t=''; for(let i=e.resultIndex;i<e.results.length;i++){ t+=e.results[i][0].transcript; if(e.results[i].isFinal) finalTxt=t; } show('«'+t+'»'); };
  rec.onerror=e=>{
    if(e.error==='not-allowed'||e.error==='service-not-allowed'){ fatal=true; convStop(); typeBox.style.display='flex'; show('محتاج إذن الميكروفون','أو اكتب سؤالك تحت'); }
    else if(e.error==='network'){ fatal=true; convStop(); typeBox.style.display='flex'; show('التعرّف على الصوت محتاج إنترنت','اكتب سؤالك تحت'); } };
  rec.onend=()=>{ listening=false; mic.classList.remove('rec'); if(fatal||!convOn) return;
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

function ask(q){ if(!SR) return; try{ answer(q); }catch(e){ console.error(e); say('حصلت مشكلة صغيرة، جرّب تانى.',{pose:'think'}); } }
window.PEARL={ask,say,setPose,parse};

/* ---------------- التشغيل ---------------- */
function boot(){
  SR=window.__SR;
  // اللوحة بتغطى مستر بيرل على الموبايل: نخبّيه وهى مفتوحة
  const panel=document.getElementById('panel');
  const sync=()=>{ const small=matchMedia('(max-width:760px)').matches, open=panel&&panel.classList.contains('open'); const u=document.getElementById('unit'); const uo=u&&u.classList.contains('open');
    document.body.classList.toggle('pOpen',!!open&&!small);
    root.classList.toggle('hide',(small&&open)||uo); bar.classList.toggle('hide',(small&&open)||uo); bub.classList.toggle('hide',(small&&open)||uo); };
  new MutationObserver(sync).observe(panel,{attributes:true,attributeFilter:['class']});
  const u=document.getElementById('unit'); if(u) new MutationObserver(sync).observe(u,{attributes:true,attributeFilter:['class']});
  sync();
  setTimeout(()=>{ say('أهلاً بيك فى أكوا بيرل سيتى! أنا مستر بيرل. دوس على الميكروفون، واسألنى عن المكان اللى هيغيّر شكل حياتك فى الإسماعيلية.',{pose:'wave'}); },1800);
  /* كل شوية وهو فاضى: حركة صغيرة عشان يبان عايش */
  setInterval(()=>{ if(pose==='idle'&&!talking&&Math.random()<0.35){ const p=['thumbs','open','think'][Math.floor(Math.random()*3)]; setPose(p,2200); } },22000);
}
if(window.__SR) boot(); else window.addEventListener('sr-ready',boot,{once:true});
})();
