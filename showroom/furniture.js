/* =====================================================================
   Aqua Pearl Showroom — كتالوج العفش 3D  ·  v1.35  (المرحلة ٢ من الفرش)
   موديلات خفيفة متعملة بالكود (مفيش ملفات خارجية ولا حقوق). كل قطعة:
   مركزها على الأرض (y=0)، عرضها على x وعمقها على z، والوش ناحية +z.
   الألوان: main (القماش/الخشب الأساسى) و acc (التانى).
   ===================================================================== */
import * as THREE from 'three';

export const FABRIC=[['بيج','#d9cbb4'],['رمادى','#8d9196'],['رمادى غامق','#4a4f56'],['كحلى','#2c3e5c'],['أخضر زيتى','#5f6b46'],['تيراكوتا','#b0613f'],['أبيض','#efede8'],['أسود','#26272a'],['موف','#7b5c7e'],['كراميل','#a8763e']];
export const WOOD=[['جوز','#6b4a2f'],['بلوط فاتح','#c9a77c'],['أبيض','#efede8'],['رمادى','#8f8b86'],['أسود','#2b2b2d'],['ماهوجنى','#5a2e22']];

/* id: [الاسم، الفئة، إيموجى، عرض، عمق، ارتفاع، main الافتراضى، acc الافتراضى، نوع الألوان]  */
export const CATALOG={
  sofa3:['كنبة ٣ مقاعد','living','🛋️',2.2,0.92,0.85,'#d9cbb4','#6b4a2f','fabric'],
  sofaL:['كنبة ركنة L','living','🛋️',2.7,1.8,0.85,'#8d9196','#2b2b2d','fabric'],
  arm:['فوتيه','living','💺',0.85,0.85,0.85,'#5f6b46','#6b4a2f','fabric'],
  coffee:['ترابيزة وسط','living','🟫',1.1,0.6,0.42,'#6b4a2f','#efede8','wood'],
  side:['ترابيزة جنب','living','◼️',0.5,0.5,0.55,'#c9a77c','#2b2b2d','wood'],
  tv:['وحدة تلفزيون','living','📺',1.8,0.45,0.5,'#efede8','#26272a','wood'],
  rug:['سجادة','living','🟪',2.4,1.7,0.015,'#b9ab95','#8d9196','fabric'],
  lamp:['أباچورة أرضى','living','🛋️',0.4,0.4,1.6,'#efede8','#26272a','fabric'],
  plant:['زرعة','living','🪴',0.5,0.5,1.2,'#5f8a4a','#8a6a4a','fabric'],
  din6:['سفرة ٦ كراسى','dining','🍽️',1.9,1.6,0.76,'#6b4a2f','#d9cbb4','wood'],
  din4:['سفرة ٤ كراسى','dining','🍽️',1.3,1.5,0.76,'#c9a77c','#8d9196','wood'],
  buffet:['بوفيه','dining','🗄️',1.6,0.45,0.85,'#6b4a2f','#c9a77c','wood'],
  bedK:['سرير ماستر','bedroom','🛏️',1.9,2.15,1.1,'#efede8','#8d9196','fabric'],
  bedS:['سرير فردى','bedroom','🛏️',1.05,2.05,1.0,'#efede8','#5f6b46','fabric'],
  night:['كومودينو','bedroom','🗄️',0.5,0.42,0.5,'#c9a77c','#26272a','wood'],
  ward:['دولاب','bedroom','🚪',2.0,0.62,2.4,'#efede8','#8f8b86','wood'],
  dress:['تسريحة','bedroom','🪞',1.2,0.45,0.8,'#efede8','#c9a77c','wood'],
  desk:['مكتب + كرسى','bedroom','💻',1.2,0.95,0.75,'#c9a77c','#26272a','wood'],
  kitR:['مطبخ مستقيم','kitchen','🍳',2.4,0.62,0.9,'#efede8','#8f8b86','wood'],
  kitM:['وحدة مطبخ ٦٠سم','kitchen','🧰',0.6,0.62,0.9,'#efede8','#8f8b86','wood'],
  island:['جزيرة / بار','kitchen','🟫',1.6,0.9,0.92,'#6b4a2f','#efede8','wood'],
  fridge:['تلاجة','kitchen','🧊',0.8,0.72,1.85,'#c9ccd0','#8f8b86','wood'],
  wc:['تواليت','bath','🚽',0.4,0.65,0.8,'#f4f4f2','#c9ccd0','wood'],
  vanity:['حوض بوحدة','bath','🚰',0.8,0.5,0.88,'#efede8','#6b4a2f','wood'],
  shower:['كابينة دش','bath','🚿',0.9,0.9,2.0,'#d7e3ea','#8f8b86','wood'],
  tub:['بانيو','bath','🛁',1.7,0.75,0.58,'#f4f4f2','#c9ccd0','wood']
};
export const CATS=[['living','🛋️ الريسبشن'],['dining','🍽️ السفرة'],['bedroom','🛏️ النوم'],['kitchen','🍳 المطبخ'],['bath','🚿 الحمام']];
/* أسامى بالكلام → id (لمستر بيرل) */
export const SAY=[[/ركنه|كنبه ال|ال شيب|l شيب|حرف ال/,'sofaL'],[/كنبه|كنب|صوفا|انتريه/,'sofa3'],[/فوتيه|كرسي فوتيه|كرسي قعده/,'arm'],[/ترابيزه وسط|ترابيزه صالون|طرابيزه وسط/,'coffee'],[/ترابيزه جنب|ترابيزه صغيره/,'side'],
  [/تلفزيون|تليفزيون|شاشه|تي في|tv/,'tv'],[/سجاده|سجاد|كليم/,'rug'],[/اباجوره|لمبه|اضاءه/,'lamp'],[/زرعه|زرع|نبات|شجره/,'plant'],[/سفره ٤|سفره 4|سفره اربع|سفره صغيره/,'din4'],[/سفره|ترابيزه سفره/,'din6'],[/بوفيه/,'buffet'],
  [/سرير فردي|سرير صغير|سرير اطفال|سرير واحد/,'bedS'],[/سرير/,'bedK'],[/كومودينو|كمودينو/,'night'],[/دولاب|خزانه/,'ward'],[/تسريحه/,'dress'],[/مكتب/,'desk'],
  [/جزيره|بار/,'island'],[/تلاجه|ثلاجه/,'fridge'],[/وحده مطبخ/,'kitM'],[/مطبخ/,'kitR'],[/تواليت|قاعده|كرسي حمام/,'wc'],[/حوض|لافابو|فانيتي/,'vanity'],[/دش|شاور|كابينه/,'shower'],[/بانيو|بانيوه|حوض استحمام/,'tub']];

const M=(c,o)=>new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:0.75,metalness:0},o||{}));
function box(g,w,h,d,x,y,z,m,r){ const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m); b.position.set(x,y+h/2,z); if(r) b.rotation.y=r; b.castShadow=true; b.receiveShadow=true; g.add(b); return b; }
function cyl(g,rt,rb,h,x,y,z,m,seg){ const c=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,seg||16),m); c.position.set(x,y+h/2,z); c.castShadow=true; c.receiveShadow=true; g.add(c); return c; }
function legs(g,w,d,h,m,inset){ const i=inset||0.06; for(const [x,z] of [[-w/2+i,-d/2+i],[w/2-i,-d/2+i],[-w/2+i,d/2-i],[w/2-i,d/2-i]]) box(g,0.045,h,0.045,x,0,z,m); }
function chair(g,x,z,r,mm,ma){ const c=new THREE.Group(); box(c,0.46,0.06,0.46,0,0.42,0,mm); box(c,0.46,0.45,0.06,0,0.48,-0.2,mm); legs(c,0.44,0.44,0.42,ma,0.04); c.position.set(x,0,z); c.rotation.y=r; g.add(c); }

export function build(id,colors){
  const C=CATALOG[id]; if(!C) return null;
  const [name,cat,,W,D,H,dm,da]=C; const cm=(colors&&colors.main)||dm, ca=(colors&&colors.acc)||da;
  const g=new THREE.Group(); const mm=M(cm), ma=M(ca), white=M('#f4f4f2',{roughness:0.35}), steel=M('#b8bcc2',{roughness:0.3,metalness:0.6}), glass=M('#cfe4ee',{transparent:true,opacity:0.35,roughness:0.05});
  mm.userData.slot='main'; ma.userData.slot='acc';
  switch(id){
    case 'sofa3': box(g,W,0.42,D-0.15,0,0.08,0.07,mm); box(g,W,0.45,0.2,0,0.4,-D/2+0.1,mm); box(g,0.18,0.62,D,-W/2+0.09,0.08,0,mm); box(g,0.18,0.62,D,W/2-0.09,0.08,0,mm);
      for(let i=-1;i<=1;i++) box(g,(W-0.4)/3-0.02,0.12,D-0.35,i*(W-0.4)/3,0.5,0.1,mm); legs(g,W,D,0.08,ma); break;
    case 'sofaL': box(g,W,0.42,0.9,0,0.08,-D/2+0.45,mm); box(g,0.9,0.42,D-0.9,W/2-0.45,0.08,0.45,mm); box(g,W,0.45,0.2,0,0.4,-D/2+0.1,mm); box(g,0.2,0.45,D,W/2-0.1,0.4,0,mm); box(g,0.18,0.62,0.9,-W/2+0.09,0.08,-D/2+0.45,mm); legs(g,W,D,0.08,ma); break;
    case 'arm': box(g,W,0.4,D-0.1,0,0.1,0.05,mm); box(g,W,0.5,0.16,0,0.4,-D/2+0.08,mm); box(g,0.14,0.55,D,-W/2+0.07,0.1,0,mm); box(g,0.14,0.55,D,W/2-0.07,0.1,0,mm); legs(g,W,D,0.1,ma); break;
    case 'coffee': box(g,W,0.05,D,0,H-0.05,0,mm); box(g,W-0.1,0.03,D-0.1,0,0.1,0,ma); legs(g,W,D,H-0.05,mm,0.05); break;
    case 'side': cyl(g,W/2,W/2,0.04,0,H-0.04,0,mm,24); cyl(g,0.03,0.03,H-0.04,0,0,0,ma); cyl(g,0.18,0.18,0.02,0,0,0,ma,20); break;
    case 'tv': box(g,W,0.45,D,0,0.05,0,mm); box(g,1.4,0.82,0.05,0,0.62,-0.1,M('#151618',{roughness:0.2})); box(g,0.25,0.12,0.1,0,0.5,-0.1,ma); legs(g,W,D,0.05,ma); break;
    case 'rug': { const r=new THREE.Mesh(new THREE.BoxGeometry(W,0.012,D),mm); r.position.y=0.006; r.receiveShadow=true; g.add(r); const b=new THREE.Mesh(new THREE.BoxGeometry(W-0.2,0.013,D-0.2),ma); b.position.y=0.007; b.receiveShadow=true; g.add(b); const c2=new THREE.Mesh(new THREE.BoxGeometry(W-0.3,0.014,D-0.3),mm); c2.position.y=0.008; g.add(c2); break; }
    case 'lamp': cyl(g,0.16,0.16,0.02,0,0,0,ma,20); cyl(g,0.015,0.015,1.3,0,0.02,0,ma); cyl(g,0.13,0.2,0.28,0,1.3,0,M(cm,{emissive:'#fff3d6',emissiveIntensity:0.35}),24); break;
    case 'plant': cyl(g,0.2,0.16,0.42,0,0,0,ma,20); { const lm=mm; for(let i=0;i<7;i++){ const s=new THREE.Mesh(new THREE.IcosahedronGeometry(0.2+0.06*(i%3),0),lm); s.position.set(Math.sin(i*2.1)*0.12,0.6+i*0.08,Math.cos(i*2.1)*0.12); s.castShadow=true; g.add(s); } } break;
    case 'din6': case 'din4': { const tw=id==='din6'?1.8:1.2, td=0.9; box(g,tw,0.05,td,0,0.71,0,mm); legs(g,tw,td,0.71,mm,0.08);
      const n=id==='din6'?3:2; for(let i=0;i<n;i++){ const x=(i-(n-1)/2)*(tw/n); chair(g,x,td/2+0.18,Math.PI,ma,mm); chair(g,x,-td/2-0.18,0,ma,mm); } break; }
    case 'buffet': box(g,W,0.75,D,0,0.1,0,mm); box(g,W-0.04,0.02,0.01,0,0.47,D/2,ma); legs(g,W,D,0.1,ma); break;
    case 'bedK': case 'bedS': { box(g,W,0.32,D-0.08,0,0.1,0.04,ma); box(g,W-0.06,0.22,D-0.16,0,0.42,0.06,white); box(g,W-0.04,0.06,D*0.62,0,0.6,0.28,mm);
      box(g,W,H-0.1,0.1,0,0.1,-D/2+0.05,ma); const pn=id==='bedK'?2:1; for(let i=0;i<pn;i++) box(g,id==='bedK'?0.65:0.7,0.12,0.38,pn===2?(i?0.4:-0.4):0,0.62,-D/2+0.33,white); legs(g,W,D,0.1,ma); break; }
    case 'night': box(g,W,0.42,D,0,0.08,0,mm); box(g,W-0.04,0.015,0.01,0,0.3,D/2,ma); legs(g,W,D,0.08,ma); break;
    case 'ward': box(g,W,H,D,0,0,0,mm); for(let i=1;i<4;i++) box(g,0.01,H-0.1,0.01,-W/2+i*W/4,0.05,D/2,ma); for(let i=0;i<4;i++) box(g,0.02,0.25,0.02,-W/2+W/8+i*W/4+(i%2?-0.08:0.08),1.0,D/2+0.01,steel); break;
    case 'dress': box(g,W,0.7,D,0,0.1,0,mm); legs(g,W,D,0.1,ma); box(g,0.7,0.9,0.03,0,0.9,-D/2+0.03,M('#cfd9de',{roughness:0.05,metalness:0.8})); break;
    case 'desk': box(g,W,0.04,0.6,0,0.71,-0.17,mm); legs(g,W,0.6,0.71,ma,0.04); chair(g,0,0.2,Math.PI,ma,ma); break;
    case 'kitR': case 'kitM': box(g,W,0.8,D,0,0.1,0,mm); box(g,W,0.04,D+0.02,0,0.9,0,M('#e6e2da',{roughness:0.3})); box(g,W,0.1,D-0.06,0,0,-0.03,ma);
      for(let i=0;i<Math.round(W/0.6);i++) box(g,0.3,0.015,0.01,-W/2+0.3+i*0.6,0.75,D/2,steel);
      if(id==='kitR'){ box(g,0.6,0.01,0.5,W/2-0.5,0.94,0,M('#1d1e20',{roughness:0.2})); box(g,0.5,0.04,0.4,-W/2+0.6,0.92,0,steel); } break;
    case 'island': box(g,W,0.85,D,0,0.03,0,mm); box(g,W+0.1,0.05,D+0.1,0,0.88,0,M(ca,{roughness:0.3})); for(let i=-1;i<=1;i+=2){ cyl(g,0.18,0.18,0.05,i*0.45,0.72,D/2+0.35,ma,16); cyl(g,0.02,0.02,0.72,i*0.45,0,D/2+0.35,steel); } break;
    case 'fridge': box(g,W,H,D,0,0,0,mm); box(g,0.02,0.5,0.03,W/2-0.08,1.1,D/2,steel); box(g,0.02,0.4,0.03,W/2-0.08,0.5,D/2,steel); box(g,W,0.01,0.01,0,1.05,D/2,ma); break;
    case 'wc': box(g,0.36,0.38,0.2,0,0.4,-D/2+0.1,mm); { const b=cyl(g,0.19,0.16,0.4,0,0,0.05,mm,20); b.scale.z=1.35; } break;
    case 'vanity': box(g,W,0.55,D,0,0.25,0,ma); box(g,W,0.08,D,0,0.8,0,mm); box(g,0.6,0.8,0.02,0,1.05,-D/2+0.01,M('#cfd9de',{roughness:0.05,metalness:0.8})); break;
    case 'shower': box(g,W,0.08,D,0,0,0,mm); box(g,W,1.9,0.01,0,0.08,D/2,glass); box(g,0.01,1.9,D,W/2,0.08,0,glass); cyl(g,0.012,0.012,0.4,-W/2+0.15,1.6,-D/2+0.1,steel); break;
    case 'tub': box(g,W,H,D,0,0,0,mm); box(g,W-0.16,0.06,D-0.16,0,H-0.05,0,M('#d7e3ea',{roughness:0.1})); break;
  }
  g.userData={fid:id,name,cat,W,D,H,colors:{main:cm,acc:ca}};
  return g;
}
/* تغيير اللون من غير ما نبنى من جديد */
export function recolor(g,slot,hex){ g.traverse(o=>{ if(o.isMesh&&o.material&&o.material.userData&&o.material.userData.slot===slot) o.material.color.set(hex); }); g.userData.colors[slot]=hex; }
