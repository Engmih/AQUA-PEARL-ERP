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
    +'<button class="ic" data-c="top" type="button">🔝 من فوق</button><button class="ic" data-c="persp" type="button">🧭 3D</button><button class="ic on" data-c="walls" type="button">🧱 الحيطان</button><button class="ic x" data-c="close" type="button" aria-label="إغلاق">✕</button></div>'
    +'<div class="hint">اسحب بصباع للف · صباعين للتقريب والتحريك</div>';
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
    if(w>900) camera.setViewOffset(w,h,-w*0.1,0,w,h); else camera.clearViewOffset();   /* الشقة تتزق يمين شوية عشان مستر بيرل على الشمال */
    camera.updateProjectionMatrix(); }
  resize(); addEventListener('resize',resize);
  let wh=WALL_H, whT=WALL_H, raf=0;
  const v=new THREE.Vector3();
  function loop(now){
    raf=requestAnimationFrame(loop);
    if(fly){ const t=Math.min(1,(now-fly.s)/fly.d), k=t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2; camera.position.lerpVectors(fly.p0,fly.p1,k); controls.target.lerpVectors(fly.t0,fly.t1,k); if(t>=1) fly=null; }
    if(Math.abs(wh-whT)>0.01){ wh+=(whT-wh)*0.15; walls.scale.y=wh; }
    if(S&&S.spin){ const a=0.004; const p=camera.position.clone().sub(controls.target); p.applyAxisAngle(new THREE.Vector3(0,1,0),a); camera.position.copy(controls.target).add(p); }
    controls.update(); renderer.render(scene,camera);
    const w=ov.clientWidth,h=ov.clientHeight;
    for(const L of labels){ v.copy(L.p).project(camera); const vis=v.z<1&&v.x>-1.1&&v.x<1.1&&v.y>-1.1&&v.y<1.1; L.d.style.display=vis?'':'none'; if(vis){ L.d.style.left=((v.x+1)/2*w)+'px'; L.d.style.top=((1-v.y)/2*h)+'px'; } }
  }
  raf=requestAnimationFrame(loop);
  const btn=c=>ov.querySelector('[data-c="'+c+'"]');
  S={ov,renderer,scene,controls,camera,walls,R,flyTo,fitD,DIR,resize,raf:()=>raf,stop(){ cancelAnimationFrame(raf); removeEventListener('resize',resize); clearTimeout(hintT); controls.dispose(); renderer.dispose(); scene.traverse(o=>{ if(o.geometry) o.geometry.dispose(); if(o.material){ (Array.isArray(o.material)?o.material:[o.material]).forEach(m=>{ if(m.map) m.map.dispose(); if(m.alphaMap) m.alphaMap.dispose(); m.dispose(); }); } }); },
    setWalls(full){ whT=full?WALL_H:LOW_H; btn('walls').classList.toggle('on',!!full); }, full:true, spin:false};
  canvas.addEventListener('pointerdown',()=>{ if(S) S.spin=false; if(o.poke) o.poke(); });
  canvas.addEventListener('wheel',()=>{ if(o.poke) o.poke(); },{passive:true});
  ov.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{ if(o.poke) o.poke(); cmd(b.dataset.c); });
}

export function cmd(c){
  if(!S||S.dead){ if(c==='close') close(); return false; }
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
export function isOpen(){ return !!(S&&S.ov&&S.ov.classList.contains('open')); }
export function close(){
  const ov=$('#intOv'); const cb=CB; CB=null;
  if(S&&S.stop) S.stop(); S=null;
  if(ov){ ov.classList.remove('open'); ov.innerHTML=''; } document.body.classList.remove('interior');
  if(cb) cb();
}
