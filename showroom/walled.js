/* =====================================================================
   Aqua Pearl Showroom — تصحيح حيطان الشقق (داش بورد الشوروم فى النظام)  ·  v1.33
   الماسك: أحمر = حيطة، أخضر = جوه الشقة. المدير بيرسم/يمسح حيطان ويظبط المقاس،
   والحفظ بيروح للنظام (postMessage «ap-wall») اللى بيكتبه فى السحابة showroom_walls/<key>.
   ===================================================================== */
(function(){
'use strict';
const BASE=new URL('apt/',document.baseURI).href;
const LIVE='https://aqua-pearl-default-rtdb.europe-west1.firebasedatabase.app/showroom_walls/';
let E=null;
const $=s=>document.querySelector(s);
function css(){
  if($('#weCss')) return; const st=document.createElement('style'); st.id='weCss';
  st.textContent=`
#wallEd{position:fixed;inset:0;z-index:14;background:#0b1622;color:#fff;display:flex;flex-direction:column;font-family:inherit}
#wallEd .tb{display:flex;flex-wrap:wrap;gap:6px;align-items:center;padding:10px 12px;background:#10243a;border-bottom:1px solid rgba(255,255,255,.12)}
#wallEd .tb b{font-size:16px;margin-inline-end:6px}
#wallEd .tb button{background:rgba(255,255,255,.1);color:#fff;border:1px solid rgba(255,255,255,.2);border-radius:10px;padding:9px 11px;font:inherit;font-size:14px;font-weight:800;cursor:pointer;min-height:42px}
#wallEd .tb button.on{background:#1195b2;border-color:#1195b2}
#wallEd .tb button.g{background:#1e9e6a;border-color:#1e9e6a}
#wallEd .tb button.r{background:#d64545;border-color:#d64545}
#wallEd .tb label{display:flex;align-items:center;gap:6px;font-size:13px;font-weight:700}
#wallEd .tb .sp{flex:1}
#wallEd .info{padding:6px 12px;font-size:13px;opacity:.85;background:#0e1d2e}
#wallEd .sc{flex:1;overflow:auto;position:relative;background:#e9eef2;touch-action:none}
#wallEd .st{position:relative;transform-origin:0 0;margin:20px}
#wallEd .st canvas{position:absolute;left:0;top:0}
#wallEd .st canvas.ov{opacity:.62}
#wallEd .pt{position:absolute;width:14px;height:14px;margin:-7px 0 0 -7px;border-radius:50%;background:#ffd23f;border:2px solid #222;pointer-events:none}`;
  document.head.appendChild(st);
}
function loadImg(src){ return new Promise((res,rej)=>{ const i=new Image(); i.crossOrigin='anonymous'; i.onload=()=>res(i); i.onerror=rej; i.src=src; }); }

async function open(key,opt){
  css(); opt=opt||{};
  let el=$('#wallEd'); if(!el){ el=document.createElement('div'); el.id='wallEd'; document.body.appendChild(el); }
  el.innerHTML='<div class="info">⏳ جارى التحميل…</div>'; el.style.display='flex';
  const idx=opt.index||await (await fetch(BASE+'index.json?v=1.33')).json(); const M=idx[key];
  if(!M){ el.innerHTML='<div class="tb"><b>البلان ده مش متجهز</b><span class="sp"></span><button class="r" data-a="x">✕</button></div>'; el.querySelector('[data-a=x]').onclick=close; return; }
  let fix=null; try{ const r=await fetch(LIVE+encodeURIComponent(key)+'.json',{cache:'no-store'}); if(r.ok) fix=await r.json(); }catch(e){}
  const [plan,mask]=await Promise.all([loadImg(BASE+key+'.jpg?v='+(M.v||1)),loadImg(fix&&fix.png?fix.png:BASE+key+'.png?v='+(M.v||1))]);
  const W=plan.naturalWidth,H=plan.naturalHeight;
  E={key,M,W,H,s:(fix&&+fix.s>0)?+fix.s:M.s,tool:'paint',size:Math.max(4,Math.round(M.s*0.15)),zoom:1,undo:[],dirty:false,pts:[],opt,edited:!!fix};
  el.innerHTML='<div class="tb"><b>🧱 '+(opt.title||key)+'</b>'
    +'<button data-t="paint" class="on">🖌️ حيطة</button><button data-t="low">🟦 جلسة / بار</button><button data-t="erase">🧽 امسح</button><button data-t="pan">✋ تحريك</button><button data-t="measure">📏 المقاس</button>'
    +'<label>السُمك <input type="range" min="2" max="60" value="'+E.size+'" data-a="size"></label>'
    +'<button data-a="undo">↶ تراجع</button><button data-a="zin">＋</button><button data-a="zout">－</button><button data-a="fit">⤢</button>'
    +'<span class="sp"></span><button data-a="3d">👁️ شوف 3D</button><button class="g" data-a="save">💾 حفظ ← اللى بعده</button><button data-a="reset">↺ الأصل</button><button class="r" data-a="x">✕</button></div>'
    +'<div class="info" data-a="info"></div><div class="sc"><div class="st"><canvas class="pl"></canvas><canvas class="ov"></canvas></div></div>';
  const st=el.querySelector('.st'), pl=el.querySelector('canvas.pl'), ov=el.querySelector('canvas.ov'), sc=el.querySelector('.sc');
  st.style.width=W+'px'; st.style.height=H+'px';
  for(const c of [pl,ov]){ c.width=W; c.height=H; }
  pl.getContext('2d').drawImage(plan,0,0);
  const mc=document.createElement('canvas'); mc.width=W; mc.height=H; const mx=mc.getContext('2d',{willReadFrequently:true}); mx.drawImage(mask,0,0);
  E.mc=mc; E.mx=mx; E.ov=ov; E.st=st; E.sc=sc; E.el=el;
  redraw(); fit(); info();
  el.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{ E.tool=b.dataset.t; E.pts=[]; st.querySelectorAll('.pt').forEach(x=>x.remove()); el.querySelectorAll('[data-t]').forEach(x=>x.classList.toggle('on',x===b)); info(); });
  el.querySelector('[data-a=size]').oninput=e=>{ E.size=+e.target.value; };
  el.querySelector('[data-a=undo]').onclick=()=>{ const u=E.undo.pop(); if(u){ E.mx.putImageData(u,0,0); redraw(); E.dirty=true; info(); } };
  el.querySelector('[data-a=zin]').onclick=()=>setZoom(E.zoom*1.25);
  el.querySelector('[data-a=zout]').onclick=()=>setZoom(E.zoom/1.25);
  el.querySelector('[data-a=fit]').onclick=fit;
  el.querySelector('[data-a=x]').onclick=()=>{ if(E.dirty&&!confirm('فيه تعديلات مش محفوظة — تقفل من غير حفظ؟')) return; close(); };
  el.querySelector('[data-a=save]').onclick=save;
  el.querySelector('[data-a=reset]').onclick=()=>{ if(!confirm('ترجع الحيطان والمقاس زى ما اتطلعوا من البلان الأصلى؟')) return; post(null); E.edited=false;
    loadImg(BASE+key+'.png?v='+(M.v||1)).then(m=>{ E.mx.clearRect(0,0,W,H); E.mx.drawImage(m,0,0); E.s=M.s; E.dirty=false; redraw(); info(); }); };
  el.querySelector('[data-a="3d"]').onclick=()=>{ if(opt.preview) opt.preview(key,{png:E.mc.toDataURL('image/png'),s:E.s}); };
  /* الرسم */
  let down=false, last=null, panS=null, start=null, S0=null, O0=null, straight=false, holdT=0, anchor=null;
  /* v1.34: لو وقفت ثابت نص ثانية وانت دايس، الخط يتعدل مستقيم (وأفقى/رأسى لو قريب منهم) */
  const snap=(a,b)=>{ const dx=b[0]-a[0], dy=b[1]-a[1], ang=Math.abs(Math.atan2(dy,dx)*180/Math.PI);
    if(ang<8||ang>172) return [b[0],a[1]]; if(Math.abs(ang-90)<8) return [a[0],b[1]]; return b; };
  const restore=()=>{ E.mx.putImageData(S0,0,0); E.ov.getContext('2d').putImageData(O0,0,0); };
  const straightTo=p=>{ restore(); stroke(start,snap(start,p)); };
  const arm=()=>{ clearTimeout(holdT); holdT=setTimeout(()=>{ if(down&&!straight&&Math.hypot(last[0]-start[0],last[1]-start[1])>E.size){ straight=true; straightTo(last); } },550); };
  const pos=e=>{ const r=st.getBoundingClientRect(); return [(e.clientX-r.left)/E.zoom,(e.clientY-r.top)/E.zoom]; };
  const stroke=(a,b)=>{ const ctxs=[[E.mx,E.tool==='paint'?'rgb(255,255,0)':E.tool==='low'?'rgb(0,255,255)':'rgb(0,255,0)'],[E.ov.getContext('2d'),E.tool==='paint'?'#e01818':E.tool==='low'?'#1f6fe0':null]];
    for(const [c,col] of ctxs){ c.save(); c.lineCap='round'; c.lineJoin='round'; c.lineWidth=E.size;
      if(col){ c.globalCompositeOperation='source-over'; c.strokeStyle=col; } else { c.globalCompositeOperation='destination-out'; c.strokeStyle='#000'; }
      c.beginPath(); c.moveTo(a[0],a[1]); c.lineTo(b[0]+0.01,b[1]); c.stroke(); c.restore(); } };
  sc.addEventListener('pointerdown',e=>{
    if(E.tool==='pan'){ panS=[e.clientX,e.clientY,sc.scrollLeft,sc.scrollTop]; sc.setPointerCapture(e.pointerId); return; }
    if(E.tool==='measure'){ const p=pos(e); E.pts.push(p); const d=document.createElement('div'); d.className='pt'; d.style.left=p[0]+'px'; d.style.top=p[1]+'px'; st.appendChild(d);
      if(E.pts.length===2){ const [a,b]=E.pts, px=Math.hypot(b[0]-a[0],b[1]-a[1]);
        setTimeout(()=>{ const v=prompt('المسافة بين النقطتين دول كام متر؟ (مثلاً عرض الريسبشن من جدول المقاسات)'); const m=parseFloat(String(v||'').replace(',','.'));
          if(m>0.3&&m<60&&px>10){ E.s=px/m; E.dirty=true; } E.pts=[]; st.querySelectorAll('.pt').forEach(x=>x.remove()); info(); },50); }
      return; }
    E.undo.push(E.mx.getImageData(0,0,E.W,E.H)); if(E.undo.length>15) E.undo.shift();
    S0=E.undo[E.undo.length-1]; O0=E.ov.getContext('2d').getImageData(0,0,E.W,E.H);
    down=true; straight=false; last=pos(e); start=last; anchor=[e.clientX,e.clientY]; stroke(last,last); sc.setPointerCapture(e.pointerId); E.dirty=true; arm();
  });
  sc.addEventListener('pointermove',e=>{
    if(panS){ sc.scrollLeft=panS[2]-(e.clientX-panS[0]); sc.scrollTop=panS[3]-(e.clientY-panS[1]); return; }
    if(!down) return; const p=pos(e);
    if(straight) straightTo(p); else stroke(last,p);
    last=p; if(Math.hypot(e.clientX-anchor[0],e.clientY-anchor[1])>5){ anchor=[e.clientX,e.clientY]; if(!straight) arm(); } });
  const up=()=>{ clearTimeout(holdT); if(down){ down=false; straight=false; redraw(); info(); } panS=null; };
  sc.addEventListener('pointerup',up); sc.addEventListener('pointercancel',up);
}
function redraw(){ const W=E.W,H=E.H, d=E.mx.getImageData(0,0,W,H).data, c=E.ov.getContext('2d'), o=c.createImageData(W,H), q=o.data;
  for(let i=0;i<d.length;i+=4){ if(d[i]>127){ q[i]=224; q[i+1]=24; q[i+2]=24; q[i+3]=255; } else if(d[i+2]>127){ q[i]=31; q[i+1]=111; q[i+2]=224; q[i+3]=255; } else if(d[i+1]<128){ q[i]=40; q[i+1]=140; q[i+2]=220; q[i+3]=90; } }
  c.putImageData(o,0,0); }
function setZoom(z){ E.zoom=Math.max(0.2,Math.min(6,z)); E.st.style.transform='scale('+E.zoom+')'; E.st.style.width=E.W+'px'; E.st.style.height=E.H+'px';
  E.st.style.marginBottom=(E.H*(E.zoom-1)+20)+'px'; E.st.style.marginRight=(E.W*(E.zoom-1)+20)+'px'; }
function fit(){ const r=E.sc.getBoundingClientRect(); setZoom(Math.min((r.width-40)/E.W,(r.height-40)/E.H)); }
function info(){ const i=E.el.querySelector('[data-a=info]'); if(!i) return;
  const t={paint:'🖌️ ارسم بصباعك مكان الحيطة الناقصة — لو وقفت ثابت نص ثانية الخط يتعدل مستقيم',low:'🟦 ارسم جلسة شباك أو بار مطبخ أمريكانى — ارتفاعها ٣٠٪ من الحيطة',erase:'🧽 امسح أى حاجة متعلّمة حيطة وهى مش حيطة (سرير، كنبة…)',pan:'✋ اسحب عشان تتحرك فى البلان',measure:'📏 دوس على أول وآخر حاجة مقاسها معروف (زى عرض أوضة من الجدول) وقول المسافة'}[E.tool];
  i.innerHTML=t+' · المقاس: <b>'+(E.W/E.s).toFixed(2)+' × '+(E.H/E.s).toFixed(2)+' م</b>'+(E.dirty?' · <b style="color:#ffd23f">فيه تعديلات مش محفوظة</b>':E.edited?' · ☁️ متصحح ومتحفظ':''); }
function post(data){ try{ window.parent.postMessage({type:'ap-wall',key:E.key,data},location.origin); }catch(e){} }
function save(){
  if(!E.opt.inErp){ alert('الحفظ بيشتغل من داش بورد الشوروم جوه النظام بس.'); return; }
  const png=E.mc.toDataURL('image/png'); if(png.length>1500000){ alert('الملف كبير — جرّب تانى'); return; }
  post({png,s:Math.round(E.s*1000)/1000}); E.dirty=false; E.edited=true; info();
  /* v1.34: الحفظ بيفتح البلان اللى بعده */
  const L=E.opt.list||[], i=L.findIndex(x=>x.k===E.key), nx=i>=0?L[i+1]:null;
  if(nx){ const o=Object.assign({},E.opt,{title:nx.t}); setTimeout(()=>open(nx.k,o),350); }
  else { const el=E.el.querySelector('[data-a=info]'); if(el) el.innerHTML='✅ اتحفظ — خلصت كل البلانات'; }
}
function close(){ const el=$('#wallEd'); if(el){ el.style.display='none'; el.innerHTML=''; } E=null; }
window.SRWallEd={open,close,isOpen:()=>!!E,state:()=>E&&{key:E.key,s:E.s,tool:E.tool,pts:E.pts.length,dirty:E.dirty}};
})();
