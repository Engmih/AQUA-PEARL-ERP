/* =====================================================================
   Aqua Pearl Showroom — الشقة 3D من جوه  ·  v1.33  (المرحلة ١ من الفرش)
   • الحيطان بتتبنى من ماسك متطلع من البلان الأصلى (apt/<key>.png: أحمر=حيطة، أخضر=جوه الشقة)
     والأرضية هى البلان نفسه بالمقاس الحقيقى (apt/<key>.jpg) — المقاس من جدول الأوض فى الـPDF.
   • لو الإدارة صححت الحيطان أو المقاس من الداش بورد، التصحيح بيتقرا من السحابة
     (showroom_walls/<key>) ويغلب على الملف.
   • بيشتغل بالصوت من مستر بيرل: cmd('top'|'orbit'|'walls'|'in'|'out'|'close').
   ===================================================================== */
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {CATALOG,CATS,FABRIC,WOOD,build as buildF,recolor} from './furniture.js?v=1.37';

const BASE=new URL('./apt/',import.meta.url).href;
const LIVE='https://aqua-pearl-default-rtdb.europe-west1.firebasedatabase.app/showroom_walls/';
const WALL_H=2.8, LOW_H=1.0, SILL_H=WALL_H*0.3;   /* الحيطة الزرقا = ٣٠٪ من ارتفاع الحيطة */
const RN={reception:'الريسبشن',terrace:'التراس','master bedroom':'غرفة الماستر',bathroom:'حمام',kitchen:'المطبخ',corridor:'الطرقة',garden:'الجنينة',dressing:'دريسنج',laundry:'غسيل',living:'المعيشة',dining:'السفرة',toilet:'تواليت','guest toilet':'تواليت ضيوف','maid room':'غرفة خدمة',store:'مخزن',balcony:'بلكونة'};
const roomAr=n=>{ const k=String(n||'').toLowerCase().replace(/\s+/g,' ').trim(); const m=k.match(/^bedroom\s*(\d*)$/); if(m) return 'غرفة نوم'+(m[1]?' '+m[1]:''); return RN[k]||n; };

let IDX=null, S=null, CB=null;   /* S = الحالة الحالية، CB = بعد القفل */
const $=s=>document.querySelector(s);

function css(){
  if(document.getElementById('intCss')) return;
  const st=document.createElement('style'); st.id='intCss';
  st.textContent=`
#intOv{position:fixed;inset:0;z-index:9;background:radial-gradient(ellipse at 50% 35%,#f4f6f8 0%,#dfe5ea 60%,#cfd7de 100%);display:none;touch-action:none}
#intOv.open{display:block}
#intOv canvas{display:block;width:100%;height:100%}
#intOv .ib{position:absolute;top:14px;right:14px;left:14px;display:flex;gap:10px;align-items:center;pointer-events:none;flex-wrap:wrap}
#intOv .ib>*{pointer-events:auto}
#intOv .tt{background:rgba(11,32,52,.88);color:#fff;border-radius:16px;padding:10px 16px;font-weight:800;font-size:17px;display:flex;flex-direction:column;gap:2px}
#intOv .tt small{font-weight:600;font-size:12.5px;opacity:.8}
#intOv .sp{flex:1}
#intOv button.ic{border:0;border-radius:14px;background:rgba(11,32,52,.88);color:#fff;font:inherit;font-weight:800;font-size:15px;padding:12px 16px;cursor:pointer;min-height:48px}
#intOv button.ic.on{background:#1195b2}
#intOv button.x{background:#d64545;min-width:52px}
#intOv .hint{position:absolute;bottom:16px;left:50%;transform:translateX(-50%);background:rgba(11,32,52,.75);color:#fff;border-radius:999px;padding:8px 16px;font-size:13.5px;white-space:nowrap;pointer-events:none;transition:opacity .6s}
#intOv .lbl{position:absolute;transform:translate(-50%,-50%);background:rgba(255,255,255,.88);color:#16324a;border-radius:8px;padding:3px 9px;font-size:13px;font-weight:800;white-space:nowrap;pointer-events:none;box-shadow:0 1px 4px rgba(0,0,0,.15)}
#intOv .msg{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:18px;font-weight:700;color:#16324a}
#intOv .fp{position:absolute;top:84px;right:14px;width:310px;max-height:calc(100% - 110px);overflow:auto;background:rgba(11,32,52,.92);color:#fff;border-radius:16px;padding:10px;display:none;flex-direction:column;gap:8px}
#intOv.furn .fp{display:flex}
#intOv .fp .tabs{display:flex;flex-wrap:wrap;gap:5px}
#intOv .fp button{border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.08);color:#fff;border-radius:10px;padding:8px 9px;font:inherit;font-size:13.5px;font-weight:700;cursor:pointer}
#intOv .fp button.on{background:#1195b2;border-color:#1195b2}
#intOv .fp .items{display:grid;grid-template-columns:1fr 1fr;gap:6px}
#intOv .fp .items button{display:flex;flex-direction:column;align-items:center;gap:2px;padding:9px 4px;font-size:13px}
#intOv .fp .items button i{font-style:normal;font-size:22px}
#intOv .fp .h{font-size:12.5px;opacity:.8;font-weight:700}
#intOv .fs{position:absolute;left:50%;bottom:16px;transform:translateX(-50%);background:rgba(11,32,52,.94);color:#fff;border-radius:16px;padding:8px 10px;display:none;flex-wrap:wrap;gap:6px;align-items:center;justify-content:center;max-width:calc(100% - 24px)}
#intOv .fs.on{display:flex}
#intOv .fs b{font-size:14px;margin:0 4px}
#intOv .fs button{border:0;border-radius:10px;background:rgba(255,255,255,.12);color:#fff;font:inherit;font-size:14px;font-weight:800;padding:9px 11px;cursor:pointer;min-height:42px}
#intOv .fs button.del{background:#d64545}
#intOv .sw{display:flex;gap:4px;flex-wrap:wrap;align-items:center}
#intOv .sw span{width:26px;height:26px;border-radius:50%;border:2px solid rgba(255,255,255,.5);cursor:pointer;display:inline-block}
#intOv .sw span.on{border-color:#ffd23f;box-shadow:0 0 0 2px #ffd23f}
#intOv .sw small{font-size:11px;opacity:.75;margin-inline-end:2px}
#intOv.furn .hint{display:none}
#intOv .zh{position:absolute;top:84px;left:50%;transform:translateX(-50%);background:#1195b2;color:#fff;border-radius:14px;padding:9px 12px;font-size:14px;font-weight:700;display:flex;gap:6px;align-items:center;flex-wrap:wrap;max-width:calc(100% - 360px);z-index:2}
#intOv .zh .zm{display:none}
#intOv .zh button{border:0;border-radius:9px;background:rgba(255,255,255,.22);color:#fff;font:inherit;font-weight:800;padding:7px 10px;cursor:pointer}
@media (max-width:900px){ #intOv .zh{max-width:calc(100% - 20px);width:max-content;top:auto;bottom:12px;flex-wrap:nowrap;white-space:nowrap} #intOv .zh .zt{display:none} #intOv .zh .zm{display:inline} #intOv.zdraw .fp{display:none} }
@media (max-width:900px){ #intOv .fp{top:auto;bottom:0;right:0;left:0;width:auto;max-height:38%;border-radius:16px 16px 0 0} #intOv.sel .fp{display:none} #intOv .fs{left:8px;right:8px;bottom:8px;transform:none;max-width:none;flex-wrap:nowrap;overflow-x:auto;justify-content:flex-start} #intOv .fs>*{flex:0 0 auto} #intOv .sw{flex-wrap:nowrap} }
@media (max-width:640px){ #intOv .tt{font-size:15px;padding:8px 12px} #intOv button.ic{padding:9px 11px;font-size:13.5px;min-height:42px} }`;
  document.head.appendChild(st);
}

function loadImg(src){ return new Promise((res,rej)=>{ const i=new Image(); i.crossOrigin='anonymous'; i.onload=()=>res(i); i.onerror=rej; i.src=src; }); }

/* ماسك → شبكة حيطان بخلايا ~٣سم → مستطيلات (دمج جشع) */
function wallRects(img,s,ch){ ch=ch||0;   /* ch: 0 = الحيطان (أحمر)، 2 = جلسات الشبابيك وبارات المطابخ (أزرق) */
  const w=img.naturalWidth,h=img.naturalHeight, cv=document.createElement('canvas'); cv.width=w; cv.height=h;
  const cx=cv.getContext('2d',{willReadFrequently:true}); cx.drawImage(img,0,0); const D=cx.getImageData(0,0,w,h).data;
  const f=Math.max(1,Math.round(s*0.03)), gw=Math.ceil(w/f), gh=Math.ceil(h/f), G=new Uint8Array(gw*gh);
  for(let gy=0;gy<gh;gy++) for(let gx=0;gx<gw;gx++){ let n=0,t=0;
    for(let y=gy*f;y<Math.min(h,gy*f+f);y++) for(let x=gx*f;x<Math.min(w,gx*f+f);x++){ t++; if(D[(y*w+x)*4+ch]>127) n++; }
    G[gy*gw+gx]=n*2.5>=t?1:0; }
  const R=[], U=new Uint8Array(gw*gh);
  for(let y=0;y<gh;y++) for(let x=0;x<gw;x++){ const i=y*gw+x; if(!G[i]||U[i]) continue;
    let x1=x; while(x1+1<gw&&G[y*gw+x1+1]&&!U[y*gw+x1+1]) x1++;
    let y1=y; outer: while(y1+1<gh){ for(let xx=x;xx<=x1;xx++){ const j=(y1+1)*gw+xx; if(!G[j]||U[j]) break outer; } y1++; }
    for(let yy=y;yy<=y1;yy++) for(let xx=x;xx<=x1;xx++) U[yy*gw+xx]=1;
    R.push([x*f,y*f,(x1+1)*f,(y1+1)*f]); }
  return R;
}
/* خريطة «جوه الشقة» بخلايا ١٠سم — عشان العفش يتحط جوه الشقة مش فى الفاضى */
function insideGrid(img,s){
  const w=img.naturalWidth,h=img.naturalHeight, cv=document.createElement('canvas'); cv.width=w; cv.height=h;
  const cx=cv.getContext('2d',{willReadFrequently:true}); cx.drawImage(img,0,0); const D=cx.getImageData(0,0,w,h).data;
  const f=Math.max(1,Math.round(s*0.1)), gw=Math.ceil(w/f), gh=Math.ceil(h/f), G=new Uint8Array(gw*gh);
  for(let gy=0;gy<gh;gy++) for(let gx=0;gx<gw;gx++){ const x=Math.min(w-1,gx*f+(f>>1)), y=Math.min(h-1,gy*f+(f>>1)), i=(y*w+x)*4; G[gy*gw+gx]=(D[i+1]>127&&D[i]<128)?1:0; }
  return {G,gw,gh,f};
}
function boxesGeo(R,s,W,H,h){
  const pos=[],nor=[],top=[],tnor=[]; const ox=W/s/2, oz=H/s/2;
  const quad=(A,P,N,a,b,c,d,n)=>{ for(const v of [a,b,c,a,c,d]){ A.push(...v); } for(let i=0;i<6;i++) N.push(...n); };
  for(const [x0,y0,x1,y1] of R){
    const a=x0/s-ox, b=x1/s-ox, c=y0/s-oz, d=y1/s-oz;
    quad(pos,0,nor,[a,0,d],[b,0,d],[b,h,d],[a,h,d],[0,0,1]);
    quad(pos,0,nor,[b,0,c],[a,0,c],[a,h,c],[b,h,c],[0,0,-1]);
    quad(pos,0,nor,[b,0,d],[b,0,c],[b,h,c],[b,h,d],[1,0,0]);
    quad(pos,0,nor,[a,0,c],[a,0,d],[a,h,d],[a,h,c],[-1,0,0]);
    quad(top,0,tnor,[a,h,d],[b,h,d],[b,h,c],[a,h,c],[0,1,0]);
  }
  const g1=new THREE.BufferGeometry(); g1.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g1.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));
  const g2=new THREE.BufferGeometry(); g2.setAttribute('position',new THREE.Float32BufferAttribute(top,3)); g2.setAttribute('normal',new THREE.Float32BufferAttribute(tnor,3));
  return [g1,g2];
}

async function cloudFix(key){
  try{ const r=await fetch(LIVE+encodeURIComponent(key)+'.json',{cache:'no-store'}); if(!r.ok) return null; const j=await r.json(); return j&&typeof j==='object'?j:null; }catch(e){ return null; }
}

export async function open(o){
  css(); if(S&&S.stop) S.stop(); S=null; CB=o.onClose||null;
  const key=o.key, unit=o.unit||{};
  let ov=$('#intOv');
  if(!ov){ ov=document.createElement('div'); ov.id='intOv'; document.body.appendChild(ov); }
  ov.style.zIndex=o.override?'15':''; ov.innerHTML='<div class="msg">⏳ جارى تجهيز الشقة…</div>'; ov.classList.add('open'); document.body.classList.add('interior');
  if(o.onOpen) o.onOpen();
  try{
    if(!IDX){ const r=await fetch(BASE+'index.json?v=1.33'); IDX=await r.json(); }
    const M=IDX[key]; if(!M){ ov.innerHTML='<div class="msg">الشقة دى لسه ماتجهزتش 3D</div><div class="ib"><span class="sp"></span><button class="ic x" type="button">✕</button></div>'; ov.querySelector('.x').onclick=close; S={ov,dead:true}; return false; }
    const fix=o.override||await cloudFix(key);
    const s=(fix&&+fix.s>0)?+fix.s:M.s;
    const [mask,plan]=await Promise.all([loadImg(fix&&fix.png?fix.png:BASE+key+'.png?v='+(M.v||1)),loadImg(BASE+key+'.jpg?v='+(M.v||1))]);
    build(ov,key,unit,M,s,mask,plan,o);
    return true;
  }catch(e){ console.error(e); ov.innerHTML='<div class="msg">تعذّر تحميل الشقة — اتأكد من الإنترنت</div><div class="ib"><span class="sp"></span><button class="ic x" type="button">✕</button></div>'; ov.querySelector('.x').onclick=close; S={ov,dead:true}; return false; }
}

function build(ov,key,unit,M,s,mask,plan,o){
  const W=mask.naturalWidth, H=mask.naturalHeight, wm=W/s, hm=H/s, R=Math.max(wm,hm);
  ov.innerHTML='<canvas></canvas><div class="ib"><div class="tt"><span>🏠 <bdi>'+(unit.b?unit.b+(unit.n?'-'+unit.n:''):'الشقة')+'</bdi>'+(unit.a?' · '+unit.a+' م²':'')+'</span><small>الشقة من جوه بالمقاس الحقيقى</small></div><span class="sp"></span>'
    +'<button class="ic" data-c="furnish" type="button">🛋️ افرش</button><button class="ic" data-c="top" type="button">🔝 من فوق</button><button class="ic" data-c="persp" type="button">🧭 3D</button><button class="ic on" data-c="walls" type="button">🧱 الحيطان</button><button class="ic x" data-c="close" type="button" aria-label="إغلاق">✕</button></div>'
    +'<div class="hint">اسحب بصباع للف · صباعين للتقريب والتحريك</div><div class="fp"></div><div class="fs"></div>';
  const canvas=ov.querySelector('canvas');
  const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2)); renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  const scene=new THREE.Scene();
  const camera=new THREE.PerspectiveCamera(40,1,0.1,500);
  scene.add(new THREE.HemisphereLight(0xffffff,0xb9c3cc,1.15));
  const sun=new THREE.DirectionalLight(0xffffff,1.6); sun.position.set(-R*0.6,R*1.4,R*0.8); sun.castShadow=true;
  const sc=sun.shadow.camera; sc.left=-R;sc.right=R;sc.top=R;sc.bottom=-R;sc.near=0.5;sc.far=R*4; sun.shadow.mapSize.set(2048,2048); sun.shadow.bias=-0.0006; sun.shadow.normalBias=0.02;
  scene.add(sun);
  /* الأرضية = البلان */
  const tex=new THREE.Texture(plan); tex.colorSpace=THREE.SRGBColorSpace; tex.anisotropy=renderer.capabilities.getMaxAnisotropy(); tex.needsUpdate=true;
  const am=new THREE.Texture(mask); am.needsUpdate=true;
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(wm,hm),new THREE.MeshStandardMaterial({map:tex,alphaMap:am,transparent:false,alphaTest:0.5,roughness:0.9,metalness:0}));
  floor.rotation.x=-Math.PI/2; floor.receiveShadow=true; scene.add(floor);
  const base=new THREE.Mesh(new THREE.CircleGeometry(R*1.6,64),new THREE.ShadowMaterial({opacity:0.12})); base.rotation.x=-Math.PI/2; base.position.y=-0.01; base.receiveShadow=true; scene.add(base);
  /* الحيطان */
  const rects=wallRects(mask,s);
  const [gs,gt]=boxesGeo(rects,s,W,H,1);
  const walls=new THREE.Group();
  const side=new THREE.Mesh(gs,new THREE.MeshStandardMaterial({color:0xf3f0ea,roughness:0.85}));
  const topm=new THREE.Mesh(gt,new THREE.MeshStandardMaterial({color:0x2f3640,roughness:0.7}));
  side.castShadow=true; side.receiveShadow=true; topm.castShadow=true;
  walls.add(side,topm); walls.scale.y=WALL_H; scene.add(walls);
  /* v1.34: الحيطان الواطية (جلسة شباك / بار مطبخ أمريكانى) */
  const lr=wallRects(mask,s,2);
  if(lr.length){ const [ls,lt]=boxesGeo(lr,s,W,H,SILL_H);
    const lm=new THREE.Mesh(ls,new THREE.MeshStandardMaterial({color:0xe9e3d8,roughness:0.8})), lc=new THREE.Mesh(lt,new THREE.MeshStandardMaterial({color:0x8a8f96,roughness:0.5}));
    lm.castShadow=lm.receiveShadow=true; lc.castShadow=true; scene.add(lm,lc); }
  /* v1.35: العفش */
  const furn=new THREE.Group(); scene.add(furn);
  const IG=insideGrid(mask,s);
  /* أسماء الأوض */
  const labels=[];
  for(const r of (o.labels?(M.rooms||[]):[])){ if(!r.name) continue;   /* أسماء الأوض مكتوبة على البلان نفسه — اللابلز للمراحل الجاية */ const d=document.createElement('div'); d.className='lbl'; d.textContent=roomAr(r.name); ov.appendChild(d);
    labels.push({d,p:new THREE.Vector3((r.x+r.w/2)/s-wm/2,0.05,(r.y+r.h/2)/s-hm/2)}); }
  const controls=new OrbitControls(camera,canvas);
  controls.enableDamping=true; controls.dampingFactor=0.08; controls.maxPolarAngle=Math.PI*0.47; controls.minDistance=2.5; controls.maxDistance=R*5; controls.screenSpacePanning=true;
  controls.target.set(0,0,0);
  /* المسافة اللى تخلّى الشقة كلها جوه الشاشة (موبايل طولى أو شاشة عريضة) */
  const fitD=()=>{ const a=Math.max(0.3,(ov.clientWidth||1)/(ov.clientHeight||1)), vf=THREE.MathUtils.degToRad(camera.fov), hf=2*Math.atan(Math.tan(vf/2)*a); return (R/2)/Math.tan(Math.min(vf,hf)/2)*(a<1?1.4:1.12); };
  const DIR=new THREE.Vector3(0.15,1.05,0.85).normalize();
  camera.position.copy(DIR.clone().multiplyScalar(fitD()));
  let fly=null, hold=0, hintT=setTimeout(()=>{ const h=ov.querySelector('.hint'); if(h) h.style.opacity='0'; },6000);
  function flyTo(p,t,ms){ fly={p0:camera.position.clone(),p1:p,t0:controls.target.clone(),t1:t||new THREE.Vector3(),s:performance.now(),d:ms||900}; }
  function resize(){ const w=ov.clientWidth,h=ov.clientHeight; renderer.setSize(w,h,false); camera.aspect=w/h;
    if(w>900&&!(S&&S.furnOn)) camera.setViewOffset(w,h,-w*0.1,0,w,h); else camera.clearViewOffset();   /* الشقة تتزق يمين شوية عشان مستر بيرل على الشمال */
    camera.updateProjectionMatrix(); }
  resize(); addEventListener('resize',resize);
  let wh=WALL_H, whT=WALL_H, raf=0;
  const v=new THREE.Vector3();
  function loop(now){
    raf=requestAnimationFrame(loop);
    if(fly){ const t=Math.min(1,(now-fly.s)/fly.d), k=t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2; camera.position.lerpVectors(fly.p0,fly.p1,k); controls.target.lerpVectors(fly.t0,fly.t1,k); if(t>=1) fly=null; }
    if(Math.abs(wh-whT)>0.01){ wh+=(whT-wh)*0.15; walls.scale.y=wh; }
    if(S&&S.spin){ const a=0.004; const p=camera.position.clone().sub(controls.target); p.applyAxisAngle(new THREE.Vector3(0,1,0),a); camera.position.copy(controls.target).add(p); }
    if(S&&S.selBox){ S.selBox.update(); }
    controls.update(); renderer.render(scene,camera);
    const w=ov.clientWidth,h=ov.clientHeight;
    for(const L of labels){ v.copy(L.p).project(camera); const vis=v.z<1&&v.x>-1.1&&v.x<1.1&&v.y>-1.1&&v.y<1.1; L.d.style.display=vis?'':'none'; if(vis){ L.d.style.left=((v.x+1)/2*w)+'px'; L.d.style.top=((1-v.y)/2*h)+'px'; } }
  }
  raf=requestAnimationFrame(loop);
  const btn=c=>ov.querySelector('[data-c="'+c+'"]');
  S={ov,renderer,scene,controls,camera,walls,R,flyTo,fitD,DIR,resize,raf:()=>raf,stop(){ cancelAnimationFrame(raf); removeEventListener('resize',resize); clearTimeout(hintT); controls.dispose(); renderer.dispose(); scene.traverse(o=>{ if(o.geometry) o.geometry.dispose(); if(o.material){ (Array.isArray(o.material)?o.material:[o.material]).forEach(m=>{ if(m.map) m.map.dispose(); if(m.alphaMap) m.alphaMap.dispose(); m.dispose(); }); } }); },
    setWalls(full){ whT=full?WALL_H:LOW_H; btn('walls').classList.toggle('on',!!full); }, full:true, spin:false};
  S.key=key; S.IG=IG; S.corners=[]; for(const [x0,y0,x1,y1] of rects){ for(const [px,py] of [[x0,y0],[x1,y0],[x0,y1],[x1,y1]]) S.corners.push([px/s-wm/2,py/s-hm/2]); }
  S.zoneG=new THREE.Group(); scene.add(S.zoneG); S.zones=[]; S.sPx=s; S.Wpx=W; S.Hpx=H; S.furn=furn; S.floor=floor; S.planTex=tex; S.wm=wm; S.hm=hm; S.canvas=canvas; S.poke=o.poke;
  furnishInit();
  if(o.furnish) setFurnish(true);
  canvas.addEventListener('pointerdown',()=>{ if(S) S.spin=false; if(o.poke) o.poke(); });
  canvas.addEventListener('wheel',()=>{ if(o.poke) o.poke(); },{passive:true});
  ov.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{ if(o.poke) o.poke(); cmd(b.dataset.c); });
}

export function cmd(c){
  if(!S||S.dead){ if(c==='close') close(); return false; }
  if(c&&typeof c==='object') return fcmd(c);
  if(c==='furnish'){ setFurnish(!S.furnOn); return true; }
  if(c==='furnishOn'){ setFurnish(true); return true; }
  if(c==='furnishOff'){ setFurnish(false); return true; }
  if(c==='del'||c==='dup'||c==='deselect'||c==='clearAll') return fcmd({[c]:true});
  const R=S.R;
  if(c==='top'){ S.spin=false; S.flyTo(new THREE.Vector3(0,S.fitD()*0.95,0.0005),new THREE.Vector3(),900); return true; }
  if(c==='persp'||c==='reset'){ S.spin=false; S.flyTo(S.DIR.clone().multiplyScalar(S.fitD()),new THREE.Vector3(),900); return true; }
  if(c==='walls'){ S.full=!S.full; S.setWalls(S.full); return true; }
  if(c==='wallsLow'){ S.full=false; S.setWalls(false); return true; }
  if(c==='wallsHigh'){ S.full=true; S.setWalls(true); return true; }
  if(c==='orbit'){ S.spin=!S.spin; return true; }
  if(c==='in'||c==='out'){ const t=S.controls.target, p=S.camera.position.clone().sub(t).multiplyScalar(c==='in'?0.7:1.4); const L=p.length(); if(L<S.controls.minDistance||L>S.controls.maxDistance) return true; S.flyTo(t.clone().add(p),t.clone(),500); return true; }
  if(c==='close'){ close(); return true; }
  return false;
}
/* ======================= v1.35: وضع الفرش ======================= */
const LAY={};   /* key → [{id,x,z,r,c}] — بيفضل طول ما الصفحة مفتوحة */
const snap=v=>Math.round(v*20)/20;
function lsGet(k){ try{ return JSON.parse(localStorage.getItem('apLay_'+k)||'null'); }catch(e){ return null; } }
function lsSet(k,v){ try{ localStorage.setItem('apLay_'+k,JSON.stringify(v)); }catch(e){} }
function saveLay(){ if(!S||!S.furn) return; const L=S.furn.children.map(g=>({id:g.userData.fid,x:+g.position.x.toFixed(3),z:+g.position.z.toFixed(3),r:+g.rotation.y.toFixed(4),c:g.userData.colors})); LAY[S.key]=L; lsSet(S.key,L); LAY[S.key+'|fl']=S.floorStyle||'plan'; lsSet(S.key+'|fl',S.floorStyle||'plan');
  const Z=(S.zones||[]).map(z=>({pts:z.pts.map(p=>[+p[0].toFixed(3),+p[1].toFixed(3)]),mat:z.mat})); LAY[S.key+'|z']=Z; lsSet(S.key+'|z',Z); }
export function layout(){ return S&&S.furn?S.furn.children.map(g=>({id:g.userData.fid,x:g.position.x,z:g.position.z,r:g.rotation.y,c:g.userData.colors})):[]; }
function floorTex(style){
  const c=document.createElement('canvas'); c.width=c.height=512; const x=c.getContext('2d');
  if(style==='tile'){ x.fillStyle='#e7e4de'; x.fillRect(0,0,512,512); x.strokeStyle='#c9c4bb'; x.lineWidth=3; for(let i=0;i<=512;i+=256){ x.beginPath(); x.moveTo(i,0); x.lineTo(i,512); x.stroke(); x.beginPath(); x.moveTo(0,i); x.lineTo(512,i); x.stroke(); } }
  else if(style==='wood'){ const cols=['#b88a5a','#a97b4d','#c29464','#b1824f','#9f7246']; for(let r=0;r<8;r++){ const off=(r%2)*170; for(let k=-1;k<4;k++){ x.fillStyle=cols[(r*3+k+5)%cols.length]; x.fillRect(k*340+off,r*64,340,64); x.strokeStyle='rgba(60,35,15,.35)'; x.lineWidth=2; x.strokeRect(k*340+off,r*64,340,64); } } }
  else if(style==='marble'){ x.fillStyle='#f1efeb'; x.fillRect(0,0,512,512); x.strokeStyle='rgba(150,150,155,.35)'; x.lineWidth=2; for(let i=0;i<14;i++){ x.beginPath(); let px=Math.random()*512, py=0; x.moveTo(px,py); while(py<512){ px+=(Math.random()-.5)*60; py+=30+Math.random()*30; x.lineTo(px,py); } x.stroke(); } x.strokeStyle='#d8d4cc'; x.lineWidth=2; x.strokeRect(0,0,512,512); }
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.wrapS=t.wrapT=THREE.RepeatWrapping; return t;
}
/* ===== v1.37: فراغات بأرضية لوحدها — العميل بيحدد الأركان ===== */
const MAT_NAME={tile:'سيراميك',wood:'باركيه',marble:'رخام',plan:'البلان'};
function zoneMesh(z){
  const sh=new THREE.Shape(z.pts.map(p=>new THREE.Vector2(p[0],-p[1])));
  const geo=new THREE.ShapeGeometry(sh); const t=floorTex(z.mat==='plan'?'tile':z.mat); const sz=z.mat==='wood'?2.4:1.2; t.repeat.set(1/sz,1/sz);
  const m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({map:t,roughness:0.85,polygonOffset:true,polygonOffsetFactor:-2})); m.rotation.x=-Math.PI/2; m.position.y=0.003; m.receiveShadow=true; m.userData.zone=z; return m;
}
function zonesRedraw(){
  if(!S||!S.zoneG) return; while(S.zoneG.children.length){ const m=S.zoneG.children.pop(); m.geometry.dispose(); if(m.material.map) m.material.map.dispose(); m.material.dispose(); }
  for(const z of S.zones){ if(z.mat==='plan') continue; S.zoneG.add(zoneMesh(z)); }
  if(S.zoneSel&&S.zones.includes(S.zoneSel)){ const pts=S.zoneSel.pts.map(p=>new THREE.Vector3(p[0],0.02,p[1])); pts.push(pts[0].clone());
    const ln=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:0xffc400})); S.zoneG.add(ln); }
}
function zSnap(x,z){
  let best=null,bd=0.28; const all=S.corners.concat(...(S.zones||[]).map(q=>q.pts)).concat(S.zDraw?S.zDraw.pts:[]);
  for(const p of all){ const d=Math.hypot(p[0]-x,p[1]-z); if(d<bd){ bd=d; best=p; } }
  return best?[best[0],best[1]]:[snap(x),snap(z)];
}
function drawPreview(){
  const D=S.zDraw; if(!D) return; if(D.obj){ S.scene.remove(D.obj); D.obj.traverse(o=>{ if(o.geometry) o.geometry.dispose(); }); }
  const g=new THREE.Group(); const mm=new THREE.MeshBasicMaterial({color:0x1195b2});
  D.pts.forEach((p,i)=>{ const b=new THREE.Mesh(new THREE.SphereGeometry(i===0?0.13:0.09,12,8),i===0?new THREE.MeshBasicMaterial({color:0xffc400}):mm); b.position.set(p[0],0.06,p[1]); g.add(b); });
  if(D.pts.length>1){ g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(D.pts.map(p=>new THREE.Vector3(p[0],0.04,p[1]))),new THREE.LineBasicMaterial({color:0x1195b2}))); }
  D.obj=g; S.scene.add(g);
}
function zoneStart(){ if(!S.furnOn) setFurnish(true); select(null); S.zoneSel=null; S.zDraw={pts:[],obj:null}; zonesRedraw(); renderFp(); zHint(); }
function zoneCancel(){ if(S.zDraw&&S.zDraw.obj){ S.scene.remove(S.zDraw.obj); } S.zDraw=null; zHint(); renderFp(); }
function zoneFinish(){ const D=S.zDraw; if(!D||D.pts.length<3){ return false; } if(D.obj) S.scene.remove(D.obj);
  const z={pts:D.pts.slice(),mat:'wood'}; S.zones.push(z); S.zDraw=null; S.zoneSel=z; zonesRedraw(); saveLay(); zHint(); renderFp(); return true; }
function zHint(){ let h=S.ov.querySelector('.zh'); S.ov.classList.toggle('zdraw',!!S.zDraw); if(!S.zDraw){ if(h) h.remove(); return; }
  if(!h){ h=document.createElement('div'); h.className='zh'; S.ov.appendChild(h); }
  h.innerHTML='<span class="zt">📐 دوس على أركان الفراغ على الأرض واحد واحد ('+S.zDraw.pts.length+' نقطة)، ولما تخلص دوس على أول نقطة أو «✔ تمام»</span><span class="zm">📐 دوس على الأركان ('+S.zDraw.pts.length+')</span> <button data-z="ok">✔ تمام</button><button data-z="undo">↶</button><button data-z="x">✕ إلغاء</button>';
  h.querySelector('[data-z=ok]').onclick=()=>{ if(!zoneFinish()) alert('حدد ٣ أركان على الأقل'); };
  h.querySelector('[data-z=undo]').onclick=()=>{ S.zDraw.pts.pop(); drawPreview(); zHint(); };
  h.querySelector('[data-z=x]').onclick=zoneCancel; }
function setFloor(style){
  if(S&&S.zoneSel){ S.zoneSel.mat=style; zonesRedraw(); saveLay(); renderFp(); return; }
  if(!S) return; const m=S.floor.material; S.floorStyle=style;
  if(style==='plan'){ m.map=S.planTex; } else { const t=floorTex(style); const sz=style==='wood'?2.4:1.2; t.repeat.set(S.wm/sz,S.hm/sz); m.map=t; }
  m.needsUpdate=true; renderFp(); saveLay();
}
/* أقرب نقطة جوه الشقة لمكان معيّن (لو فيه قطع فى نفس المكان نزق شوية) */
function insidePt(x,z){
  const {G,gw,gh,f}=S.IG, s=S.sPx; const cx=Math.round((x+S.wm/2)*s/f), cz=Math.round((z+S.hm/2)*s/f);
  const ok=(gx,gz)=>gx>=0&&gz>=0&&gx<gw&&gz<gh&&G[gz*gw+gx];
  for(let r=0;r<Math.max(gw,gh);r++){ for(let dz=-r;dz<=r;dz++) for(let dx=-r;dx<=r;dx++){ if(Math.max(Math.abs(dx),Math.abs(dz))!==r) continue; const gx=cx+dx, gz=cz+dz;
    if(ok(gx,gz)&&ok(gx+3,gz)&&ok(gx-3,gz)&&ok(gx,gz+3)&&ok(gx,gz-3)) return [gx*f/s-S.wm/2, gz*f/s-S.hm/2]; } }
  return [x,z];
}
function isIn(x,z){ const {G,gw,gh,f}=S.IG, s=S.sPx; const gx=Math.round((x+S.wm/2)*s/f), gz=Math.round((z+S.hm/2)*s/f); return gx>=0&&gz>=0&&gx<gw&&gz<gh&&!!G[gz*gw+gx]; }
function freeSpot(id){
  const C=CATALOG[id], rad=Math.max(C[3],C[4])/2, t=S.controls.target; const [x0,z0]=insidePt(t.x,t.z);
  const okAt=(x,z)=>{ if(!isIn(x,z)) return false; for(const [dx,dz] of [[rad*0.7,0],[-rad*0.7,0],[0,rad*0.7],[0,-rad*0.7]]) if(!isIn(x+dx,z+dz)) return false;
    return !S.furn.children.some(g=>{ const r2=Math.max(g.userData.W,g.userData.D)/2; return Math.hypot(g.position.x-x,g.position.z-z)<(rad+r2)*0.75; }); };
  if(okAt(x0,z0)) return [snap(x0),snap(z0)];
  for(let r=0.6;r<12;r+=0.5) for(let k=0;k<16;k++){ const a=k/16*Math.PI*2, x=x0+r*Math.cos(a), z=z0+r*Math.sin(a); if(okAt(x,z)) return [snap(x),snap(z)]; }
  return [snap(x0),snap(z0)];
}
function addF(id,o){
  if(!S||!CATALOG[id]) return null; const g=buildF(id,o&&o.c); if(!g) return null;
  const p=(o&&o.x!=null)?[o.x,o.z]:freeSpot(id); g.position.set(p[0],0,p[1]);
  g.rotation.y=o&&o.r||0; S.furn.add(g); return g;
}
function select(g){
  if(S.selBox){ S.scene.remove(S.selBox); S.selBox.geometry.dispose(); S.selBox=null; }
  S.sel=g||null;
  if(g){ S.selBox=new THREE.BoxHelper(g,0xffc400); S.scene.add(S.selBox); }
  S.ov.classList.toggle('sel',!!g); renderFs();
}
function setFurnish(on){
  S.furnOn=!!on; S.ov.classList.toggle('furn',S.furnOn);
  const b=S.ov.querySelector('[data-c="furnish"]'); if(b){ b.classList.toggle('on',S.furnOn); b.textContent=S.furnOn?'✔ خلصت الفرش':'🛋️ افرش'; }
  if(S.furnOn){ S.full=false; S.setWalls(false); if(!S.floorStyle||S.floorStyle==='plan') setFloor('tile'); }
  else { select(null); }
  S.resize();
  renderFp();
}
function renderFp(){
  const fp=S&&S.ov.querySelector('.fp'); if(!fp) return; const cat=S.fcat||'living';
  fp.innerHTML='<div class="tabs">'+CATS.map(([k,t])=>'<button data-cat="'+k+'" class="'+(k===cat?'on':'')+'">'+t+'</button>').join('')+'</div>'
    +'<div class="items">'+Object.entries(CATALOG).filter(([,v])=>v[1]===cat).map(([k,v])=>'<button data-add="'+k+'"><i>'+v[2]+'</i>'+v[0]+'<small style="opacity:.7">'+v[3]+'×'+v[4]+' م</small></button>').join('')+'</div>'
    +'<div class="h">الأرضية — '+(S.zoneSel?'<b style="color:#ffd23f">الفراغ المختار</b>':'الشقة كلها')+'</div><div class="tabs">'
      +'<button data-zall="1" class="'+(S.zoneSel?'':'on')+'">🏠 الشقة كلها</button><button data-zdraw="1" class="'+(S.zDraw?'on':'')+'">📐 حدد فراغ</button>'+(S.zoneSel?'<button data-zdel="1">🗑️ امسح الفراغ</button>':'')+'</div>'
      +'<div class="tabs">'+[['plan','🗺️ البلان'],['tile','⬜ سيراميك'],['wood','🟫 باركيه'],['marble','◻️ رخام']].filter(([k])=>!(S.zoneSel&&k==='plan')).map(([k,t])=>'<button data-floor="'+k+'" class="'+((S.zoneSel?S.zoneSel.mat:(S.floorStyle||'plan'))===k?'on':'')+'">'+t+'</button>').join('')+'</div>'
      +(S.zones.length?'<div class="h" style="opacity:.7">'+S.zones.length+' فراغ متحدد — دوس على أى فراغ فى الشقة تختاره</div>':'')
    +'<div class="h">دوس على قطعة تضيفها. عشان تحركها: دوس عليها وانت ضاغط اسحبها لمكانها (بالماوس: اضغط واسحب)، أو استخدم الأسهم ➡️⬅️⬆️⬇️ اللى تحت (كل دوسة ١٠سم).</div>'
    +(S.furn.children.length?'<button data-clear="1">🗑️ شيل العفش كله</button>':'');
  fp.querySelectorAll('[data-cat]').forEach(b=>b.onclick=()=>{ S.poke&&S.poke(); S.fcat=b.dataset.cat; renderFp(); });
  fp.querySelectorAll('[data-add]').forEach(b=>b.onclick=()=>{ S.poke&&S.poke(); const g=addF(b.dataset.add); if(g){ select(g); saveLay(); renderFp(); } });
  fp.querySelectorAll('[data-floor]').forEach(b=>b.onclick=()=>{ S.poke&&S.poke(); setFloor(b.dataset.floor); });
  { const a=fp.querySelector('[data-zall]'); if(a) a.onclick=()=>{ S.poke&&S.poke(); S.zoneSel=null; if(S.zDraw) zoneCancel(); zonesRedraw(); renderFp(); };
    const d=fp.querySelector('[data-zdraw]'); if(d) d.onclick=()=>{ S.poke&&S.poke(); if(S.zDraw) zoneCancel(); else zoneStart(); };
    const x=fp.querySelector('[data-zdel]'); if(x) x.onclick=()=>{ S.poke&&S.poke(); S.zones=S.zones.filter(z=>z!==S.zoneSel); S.zoneSel=null; zonesRedraw(); saveLay(); renderFp(); }; }
  const cl=fp.querySelector('[data-clear]'); if(cl) cl.onclick=()=>{ if(!confirm('تشيل كل العفش؟')) return; fcmd({clearAll:true}); };
}
function renderFs(){
  const fs=S&&S.ov.querySelector('.fs'); if(!fs) return; const g=S.sel;
  if(!g){ fs.classList.remove('on'); fs.innerHTML=''; return; }
  const C=CATALOG[g.userData.fid], pal=C[8]==='fabric'?FABRIC:WOOD, pal2=C[8]==='fabric'?WOOD:FABRIC;
  const sw=(slot,P)=>'<span class="sw"><small>'+(slot==='main'?(C[8]==='fabric'?'القماش':'الخشب'):(C[8]==='fabric'?'الأرجل':'التانى'))+'</small>'+P.map(([n,h])=>'<span title="'+n+'" data-sl="'+slot+'" data-hx="'+h+'" style="background:'+h+'" class="'+(g.userData.colors[slot]===h?'on':'')+'"></span>').join('')+'</span>';
  fs.innerHTML='<b>'+C[2]+' '+C[0]+'</b><button data-d="deselect">✔</button><button class="del" data-d="del">🗑️</button><button data-d="dup">📋 تكرار</button><button data-m="right" title="يمين">➡️</button><button data-m="left" title="شمال">⬅️</button><button data-m="up" title="لقدام">⬆️</button><button data-m="down" title="لورا">⬇️</button><button data-r="-15">⟲</button><button data-r="15">⟳</button><button data-r="90">↻ ٩٠°</button>'+sw('main',pal)+sw('acc',pal2);
  fs.classList.add('on');
  fs.querySelectorAll('[data-r]').forEach(b=>b.onclick=()=>{ S.poke&&S.poke(); fcmd({rot:+b.dataset.r}); });
  fs.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{ S.poke&&S.poke(); fcmd({move:b.dataset.m,step:0.1}); });
  fs.querySelectorAll('[data-sl]').forEach(b=>b.onclick=()=>{ S.poke&&S.poke(); fcmd({color:{slot:b.dataset.sl,hex:b.dataset.hx}}); });
  fs.querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>{ S.poke&&S.poke(); fcmd({[b.dataset.d]:true}); });
}
function fcmd(c){
  if(!S||S.dead) return false;
  if(c.add){ if(!S.furnOn) setFurnish(true); const g=addF(c.add); if(!g) return false; select(g); saveLay(); renderFp(); return g.userData.name; }
  if(c.floor){ if(!S.furnOn) setFurnish(true); if(c.all){ S.zoneSel=null; if(c.all==='reset'){ S.zones=[]; } zonesRedraw(); } setFloor(c.floor); return true; }
  if(c.zone==='draw'){ zoneStart(); return true; }
  if(c.zone==='ok'){ return zoneFinish(); }
  if(c.zone==='cancel'){ zoneCancel(); return true; }
  if(c.clearAll){ select(null); while(S.furn.children.length){ const g=S.furn.children[0]; S.furn.remove(g); g.traverse(o=>{ if(o.geometry) o.geometry.dispose(); }); } saveLay(); renderFp(); return true; }
  const g=S.sel; if(!g) return false;
  if(c.rot){ g.rotation.y+=THREE.MathUtils.degToRad(c.rot); saveLay(); return true; }
  if(c.move){ /* يمين/شمال/قدام/ورا بالنسبة للكاميرا */
    const cam=S.camera, f=new THREE.Vector3(); cam.getWorldDirection(f); f.y=0; if(f.lengthSq()<1e-6) f.set(0,0,-1); f.normalize(); const r=new THREE.Vector3(-f.z,0,f.x);
    const d=c.move, st=c.step||0.3, v=new THREE.Vector3(); if(d==='right') v.copy(r); else if(d==='left') v.copy(r).negate(); else if(d==='up'||d==='forward') v.copy(f); else if(d==='down'||d==='back') v.copy(f).negate();
    g.position.x=snap(g.position.x+v.x*st); g.position.z=snap(g.position.z+v.z*st); saveLay(); return true; }
  if(c.color){ recolor(g,c.color.slot||'main',c.color.hex); saveLay(); renderFs(); return true; }
  if(c.dup){ const n=addF(g.userData.fid,{c:Object.assign({},g.userData.colors),x:snap(g.position.x+0.4),z:snap(g.position.z+0.4),r:g.rotation.y}); select(n); saveLay(); renderFp(); return true; }
  if(c.del){ S.furn.remove(g); g.traverse(o=>{ if(o.geometry) o.geometry.dispose(); }); select(null); saveLay(); renderFp(); return true; }
  if(c.deselect){ select(null); return true; }
  return false;
}
function furnishInit(){
  const L=LAY[S.key]||lsGet(S.key)||[]; for(const it of L) addF(it.id,it);
  const fl=LAY[S.key+'|fl']||lsGet(S.key+'|fl'); if(fl&&fl!=='plan') setFloor(fl);
  S.zones=(LAY[S.key+'|z']||lsGet(S.key+'|z')||[]).filter(z=>z&&Array.isArray(z.pts)&&z.pts.length>=3); zonesRedraw();
  renderFp();
  /* السحب: دوس على قطعة واسحبها على الأرض */
  const ray=new THREE.Raycaster(), ndc=new THREE.Vector2(), plane=new THREE.Plane(new THREE.Vector3(0,1,0),0), hit=new THREE.Vector3();
  let drag=null, down=null;
  const setN=e=>{ const r=S.canvas.getBoundingClientRect(); ndc.set(((e.clientX-r.left)/r.width)*2-1,-((e.clientY-r.top)/r.height)*2+1); ray.setFromCamera(ndc,S.camera); };
  const topOf=o=>{ while(o&&o.parent&&o.parent!==S.furn) o=o.parent; return o&&o.parent===S.furn?o:null; };
  S.canvas.addEventListener('pointerdown',e=>{
    down={x:e.clientX,y:e.clientY}; if(!S.furnOn||S.zDraw) return; setN(e);
    const h=ray.intersectObjects(S.furn.children,true)[0]; const g=h&&topOf(h.object);
    if(g){ select(g); if(ray.ray.intersectPlane(plane,hit)){ drag={g,dx:g.position.x-hit.x,dz:g.position.z-hit.z,id:e.pointerId}; S.controls.enabled=false; S.canvas.setPointerCapture(e.pointerId); } }
  });
  S.canvas.addEventListener('pointermove',e=>{ if(!drag) return; setN(e); if(ray.ray.intersectPlane(plane,hit)){ drag.g.position.x=snap(hit.x+drag.dx); drag.g.position.z=snap(hit.z+drag.dz); } });
  const up=e=>{ const tap=down&&Math.hypot(e.clientX-down.x,e.clientY-down.y)<6;
    if(drag){ drag=null; S.controls.enabled=true; saveLay(); }
    else if(S.zDraw&&tap){ setN(e); if(ray.ray.intersectPlane(plane,hit)){ const P=S.zDraw.pts; const p=zSnap(hit.x,hit.z);
        if(P.length>=3&&Math.hypot(P[0][0]-p[0],P[0][1]-p[1])<0.3){ zoneFinish(); } else { P.push(p); drawPreview(); zHint(); } } }
    else if(S.furnOn&&tap){ setN(e); const h=ray.intersectObjects(S.furn.children,true)[0];
      if(!h){ if(S.sel) select(null); const zh=ray.intersectObjects(S.zoneG.children.filter(m=>m.isMesh),false)[0]; const nz=zh?zh.object.userData.zone:null; if(nz!==S.zoneSel){ S.zoneSel=nz; zonesRedraw(); renderFp(); } } }
    down=null; };
  S.canvas.addEventListener('pointerup',up); S.canvas.addEventListener('pointercancel',up);
}
export function furnishState(){ return S&&!S.dead?{on:!!S.furnOn,sel:S.sel?S.sel.userData.name:null,count:S.furn?S.furn.children.length:0,floor:S.floorStyle||'plan',zones:(S.zones||[]).map(z=>z.mat),zoneSel:!!S.zoneSel,drawing:S.zDraw?S.zDraw.pts.length:null}:null; }
export function isOpen(){ return !!(S&&S.ov&&S.ov.classList.contains('open')); }
export function close(){
  const ov=$('#intOv'); const cb=CB; CB=null;
  if(S&&S.stop) S.stop(); S=null;
  if(ov){ ov.classList.remove('open'); ov.innerHTML=''; } document.body.classList.remove('interior');
  if(cb) cb();
}
