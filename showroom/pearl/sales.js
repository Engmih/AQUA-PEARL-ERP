/* =====================================================================
   مستر بيرل — مستشار المبيعات (مشترك بين الشوروم ومستر بيرل بتاع الموظفين فى النظام)  ·  v1.32
   • guide: بيسأل العميل خطوة خطوة (المساحة ← المرحلة ← الإطلالة ← الدور) ويفلتر
     الوحدات المتاحة لحد ما يوصل لشقة بعينها، ولو حاجة مش متاحة يعرض بدايل قريبة.
   • advise/reply: حساب الدفع بالكلام (الباقات، كاش/تقسيط، المقدم، السنين، دفعة الاستلام)
     وبعد ما النظام يستقر: «مناسب؟» ← «تحب أعملك QR؟».
   نفس قواعد النظام: الباقة = سعر الوحدة + المساحة × سعر متر الباقة (للكاملة التشطيب بس)،
   الفايدة ١٥٪ بسيطة فى السنة على المتبقى بعد المقدم (١–١٠ سنين)، دفعة الاستلام ٧٫٥٪.
   الملف ده مابيلمسش أى بيانات — بياخد قايمة الوحدات المتاحة بس (عمارة/رقم/دور/مساحة/إطلالة/تشطيب/سعر).
   ===================================================================== */
(function(root){
'use strict';
const nf=new Intl.NumberFormat('ar-EG');
function norm(s){
  return String(s||'').replace(/[ً-ْـ]/g,'').replace(/[إأآا]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي')
    .replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).toLowerCase();
}
function moneyAr(n){
  n=Math.round(Number(n)||0); if(n>=1e6){ const m=Math.floor(n/1e6), k=Math.round((n%1e6)/1000); const mm=(m===1?'مليون':m===2?'٢ مليون':nf.format(m)+' مليون'); return (k?mm+' و'+nf.format(k)+' ألف':mm)+' جنيه'; }
  if(n>=1000){ const k=Math.floor(n/1000), r=n%1000; return nf.format(k)+' ألف'+(r?' و'+nf.format(r):'')+' جنيه'; }
  return nf.format(n)+' جنيه';
}
const yearsAr=y=>y===1?'سنة واحدة':y===2?'سنتين':nf.format(y)+' سنين';
const AR_N={'واحد':1,'واحده':1,'اتنين':2,'اثنين':2,'تلات':3,'تلاته':3,'ثلاث':3,'ثلاثه':3,'اربع':4,'اربعه':4,'خمس':5,'خمسه':5,'ست':6,'سته':6,'سبع':7,'سبعه':7,'تمن':8,'تمان':8,'تمانيه':8,'ثمانيه':8,'تسع':9,'تسعه':9,'عشر':10,'عشره':10,
  'حداشر':11,'اتناشر':12,'عشرين':20,'تلاتين':30,'ثلاثين':30,'اربعين':40,'خمسين':50,'ستين':60,'سبعين':70,'تمانين':80,'ثمانين':80,'تسعين':90,
  'ميه':100,'مية':100,'مائه':100,'ميت':100,'ميتين':200,'تلتميه':300,'تلتميت':300,'ربعميه':400,'ربعميت':400,'خمسميه':500,'خمسميت':500,'ستميه':600,'ستميت':600,'سبعميه':700,'سبعميت':700,'تمنميه':800,'تمنميت':800,'تسعميه':900,'تسعميت':900};
function wordsToNum(str){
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
const FL=['الأرضى','الأول','التانى','التالت'];
function viewName(v){ v=String(v||'').toUpperCase().replace(/\s/g,''); const c=/^C\./.test(v);
  const base=/LAGON/.test(v)?'على اللاجون':/GARDEN/.test(v)?'على الجنينة':/OPEN/.test(v)?'فيو مفتوح':/POOL/.test(v)?'على البيسين':/ROAD/.test(v)?'على الشارع':'';
  return ((c?'ناصية ':'')+base)||'إطلالة تانية'; }
function viewMatch(v,k){ v=String(v||'').toUpperCase().replace(/\s/g,'');
  return k==='lagoon'?/LAGON/.test(v):k==='corner'?/^C\./.test(v):k==='garden'?/GARDEN/.test(v):k==='open'?/OPEN/.test(v):k==='road'?/ROAD/.test(v):true; }
const phaseOf=u=>/نصف|نص /.test(String(u.fin||''))?1:/كامل/.test(String(u.fin||''))?2:0;
const PH=['','المرحلة الأولى نص تشطيب','المرحلة التانية متشطبة بالتكييف المركزى'];
const code=u=>String(u.b)+'-'+String(u.n);
const shq=n=>n===1?'شقة واحدة':n===2?'شقتين':n<=10?nf.format(n)+' شقق':nf.format(n)+' شقة';

/* ---------- فهم مواصفات الشقة من الكلام ---------- */
function crit(q){
  const t=' '+norm(q).replace(/[؟?!.،,]/g,' ')+' '; const r={};
  if(/لاجون|لاجوون|لاغون|بحير|ميه|مياه|lagoon|قناه/.test(t)) r.view='lagoon';
  else if(/ناصيه|كورنر|corner|زاويه/.test(t)) r.view='corner';
  else if(/حديقه|جنينه|جاردن|garden/.test(t)) r.view='garden';
  else if(/فيو مفتوح|مفتوح/.test(t)) r.view='open';
  else if(/شارع|road/.test(t)) r.view='road';
  if(/(^|\s)(ال)?ارضي(\s|$)|جاردن فلور/.test(t)) r.floor=0;
  else if(/(دور|الدور)\s*(ال)?(اول|1)(\s|$)/.test(t)) r.floor=1;
  else if(/(دور|الدور)\s*(ال)?(تاني|ثاني|2)(\s|$)/.test(t)) r.floor=2;
  else if(/(دور|الدور)\s*(ال)?(تالت|ثالث|اخير|الاخير|3)(\s|$)/.test(t)) r.floor=3;
  let m=t.match(/(\d{2,3})\s*(?:متر|م2|م\s|m\s|مربع)/); if(m) r.area=+m[1];
  m=t.match(/(?:تحت|اقل من|في حدود|حدود|ميزانيه|ميزانيتي|معايا)\s*(\d+(?:[.,]\d+)?)\s*(مليون|الف)?/);
  if(m&&(m[2]||+m[1]<100)){ let v=parseFloat(m[1].replace(',','.')); v*= m[2]==='الف'?1e3:1e6; r.budget=v; }
  if(/المرحله الاولي|مرحله اولي|نص تشطيب|نصف تشطيب|(^|\s)نص(\s|$)|سيمي|نصف/.test(t)) r.phase=1;
  else if(/المرحله التانيه|المرحله الثانيه|مرحله تانيه|متشطب|تشطيب كامل|كامل التشطيب|كامله التشطيب|بالتكييف|تكييف مركزي|فول/.test(t)) r.phase=2;
  return r;
}
function wantsUnit(q){ const t=' '+norm(q)+' '; return /شقه|شقق|وحده|وحدات|سكني/.test(t)&&/عايز|محتاج|ابغي|اشوف|وريني|دور|فيه|عندكم|رشح|اختار|ادور|متاح/.test(t); }

/* ---------- حاسبة (نفس شاشة الوحدة فى الشوروم ونفس «عرض وحدة» فى النظام) ---------- */
const CALC_PKGS=[['super','نسبة إشراف ١٥٪',0],['classic','كلاسيك',6500],['premium','بريميوم',8500],['luxury','لاكچري سمارت',11000]];
const DEP_PCT=7.5;
function makeCalc(unit){
  const CS={u:unit,pkg:'super',mode:'cash',down:null,downAuto:true,years:4};
  const full=u=>/كامل/.test(String(u&&u.fin||''));
  const total=()=>{ const u=CS.u,k=CALC_PKGS.find(x=>x[0]===CS.pkg); return Math.round(Number(u.p)||0)+(full(u)&&k?Math.round((Number(u.a)||0)*k[2]):0); };
  const plan=(price,down,years)=>{ const rem=Math.max(0,price-down), f=1+0.15*years, fin=down+rem*f, m=years*12; return {final:Math.round(fin),monthly:Math.round((fin-down)/m),months:m}; };
  function state(){ const u=CS.u, tot=total(), k=CALC_PKGS.find(x=>x[0]===CS.pkg)||CALC_PKGS[0];
    if(CS.downAuto) CS.down=Math.round(tot*0.5);
    const down=Math.min(CS.down==null?Math.round(tot*0.5):CS.down,tot), pl=plan(tot,down,CS.years);
    return {u:{b:u.b,n:u.n,a:u.a,f:u.f,v:u.v,fin:u.fin,p:u.p}, full:full(u), pkg:k[0], pkgName:k[1], pm:k[2], mode:CS.mode, down, years:CS.years, total:tot, base:Math.round(Number(u.p)||0),
      plan:pl, dep:Math.round((CS.mode==='cash'?tot:pl.final)*DEP_PCT/100), depPct:DEP_PCT,
      pkgs:CALC_PKGS.map(([id,n,pm])=>({id,n,pm,total:Math.round(Number(u.p)||0)+(full(u)?Math.round((Number(u.a)||0)*pm):0)}))}; }
  function set(o){ if(!o) return state();
    if(o.pkg&&full(CS.u)&&CALC_PKGS.some(x=>x[0]===o.pkg)) CS.pkg=o.pkg;
    if(o.mode==='cash'||o.mode==='inst') CS.mode=o.mode;
    const tot=total(); if(CS.downAuto) CS.down=Math.round(tot*0.5);
    if(o.downPct!=null&&isFinite(o.downPct)){ CS.downAuto=false; CS.down=Math.max(0,Math.min(tot,Math.round(tot*o.downPct/100))); }
    if(o.down!=null&&isFinite(o.down)){ CS.downAuto=false; CS.down=Math.max(0,Math.min(tot,Math.round(o.down))); }
    if(o.years!=null&&isFinite(o.years)) CS.years=Math.max(1,Math.min(10,Math.round(o.years)));
    if(!CS.downAuto&&CS.down>tot) CS.down=tot; return state(); }
  function preview(o){ const save=Object.assign({},CS); set(Object.assign({},o)); const r=state(); Object.assign(CS,save); return r; }
  return {state,set,preview};
}

/* ---------- فهم كلام الدفع ---------- */
function parsePay(q,pending){
  let t=' '+norm(q).replace(/[؟?!.،,]/g,' ')+' '; const o={}; const t0=t;
  let m=t.match(/(\d+|[؀-ۿ]+)\s*(?:سنين|سنوات|سنه|سنة)/);
  if(/سنتين/.test(t)){ o.years=2; t=t.replace(/سنتين/,' '); }
  else if(m){ const v=/^\d+$/.test(m[1])?+m[1]:AR_N[m[1]]; if(v){ o.years=v; t=t.replace(m[0],' '); } else if(/(سنه|سنة)/.test(m[0])&&!/\d/.test(m[0])){ o.years=1; t=t.replace(m[0],' '); } }
  m=t.match(/(\d+(?:\.\d+)?)\s*(?:%|٪|في الميه|فى الميه|بالميه|في المائه)/); if(m){ o.downPct=+m[1]; t=t.replace(m[0],' '); }
  else if(/(?:^|\s)نص (?:التمن|السعر|المبلغ|الفلوس|تمنها)/.test(t)) o.downPct=50;
  else if(/(?:^|\s)ربع (?:التمن|السعر|المبلغ|الفلوس|تمنها)/.test(t)) o.downPct=25;
  else if(/(?:^|\s)تلت (?:التمن|السعر|المبلغ|الفلوس|تمنها)/.test(t)) o.downPct=100/3;
  const mm=t.match(/((?:\d[\d.]*|[؀-ۿ]+)(?:\s+(?:و?\s*)?(?:\d[\d.]*|[؀-ۿ]+)){0,6})/g)||[];
  for(const chunk of mm){ if(!/مليون|ملايين|مليونين|الف|ألف|الاف|آلاف|الفين|\d{4,}/.test(chunk)) continue;
    const c=chunk.replace(/^.*?(?=\d|مليون|مليونين|الف|ألف|نص مليون|واحد|اتنين|تلات|اربع|خمس|ست|سبع|تمن|تسع|عشر|عشرين|تلاتين|اربعين|خمسين|ميه|ميت|ميتين|تلتمي|ربعمي|خمسمي|ستمي|سبعمي|تمنمي|تسعمي)/,'');
    const v=wordsToNum(c); if(v&&v>=1000){ o.down=v; break; } }
  if(o.down==null&&o.downPct==null&&pending==='down'){ const d=t.match(/\b(\d{5,})\b/); if(d) o.down=+d[1]; }
  if(o.years==null&&pending==='years'){ const d=t.match(/\b(\d{1,2})\b/)||Object.keys(AR_N).map(w=>t.match(new RegExp('(?:^|\\s)'+w+'(?=\\s|$)'))).find(Boolean); if(d){ const v=/^\d+$/.test(d[1]||'')?+d[1]:AR_N[d[0].trim()]; if(v&&v<=10) o.years=v; } }
  if(/كلاسيك|classic/.test(t)) o.pkg='classic';
  else if(/بريميوم|بريميم|premium/.test(t)) o.pkg='premium';
  else if(/لاكشري|لاكجري|لوكشري|لاكچري|luxury|سمارت|smart/.test(t)) o.pkg='luxury';
  else if(/اشراف|بدون تشطيب|من غير تشطيب|من غير باقه/.test(t)) o.pkg='super';
  o.cash=/كاش|نقدي|نقدا|مره واحده|دفعه واحده|cash/.test(t);
  o.inst=/تقسيط|اقسط|قسط|بالقسط|اقساط|على سنين/.test(t)||o.years!=null;
  o.price=/بكام|سعر|السعر|تمن|ثمن|تكلف|اجمالي|الاجمالي|كام فلوس|هتبقى بكام|هدفع كام/.test(t);
  o.pkgs=/باقات|باقه|التشطيب|تشطيبات|تشطب/.test(t)&&!o.pkg;
  o.interest=/فايد|فوايد|فائد|نسبه الزياده|الزياده|بتزيد كام/.test(t);
  o.maxY=/اقصى|اقصي|لحد كام سنه|اكتر حاجه|اطول/.test(t);
  o.minDown=/اقل مقدم|ادني مقدم|اقل حاجه|لازم مقدم|المقدم كام|مقدم كام|اقدر ادفع مقدم/.test(t)&&o.down==null&&o.downPct==null;
  o.dep=/استلام|التسليم|لما استلم/.test(t)&&!/امتي|ميعاد|موعد|تاريخ|هيتسلم|هنستلم/.test(t);
  o.monthly=/شهري|كل شهر|في الشهر|القسط كام|القسط هيبقى/.test(t);
  o.count=/كام قسط|عدد الاقساط/.test(t);
  o.disc=/خصم|تخفيض|عرض|اوفر|كاش باك|هديه/.test(t);
  const yy=[...t0.matchAll(/(\d+)\s*(?:سنين|سنوات|سنه)/g)].map(x=>+x[1]);
  o.compare=/قارن|الفرق|ولا\s/.test(t)&&yy.length>=2?yy.slice(0,2):null;
  return o;
}
const UA_NO=/(^|\s)(لا|لاء|لأ|لاا|مش|بلاش|غير|اغير|غيري|غيرلي|نغير|عدل|عدلي|نعدل)(\s|$)/;
const UA_YES=/(^|\s)(اه|اها|ايوه|ايوا|ايون|اكيد|مناسب|مناسبه|تمام|ماشي|موافق|حلو|حلوه|كويس|كويسه|يلا|اعمل|اعملي|اعملهولي|اعمله|ok|اوك|اوكي|نعم|طبعا|ياريت)(\s|$)/;
const QR_RE=/qr|كيو ?ار|كيوار|باركود|بار كود/;

/* =====================================================================
   المحرك: ctx = { units():[...الوحدات], say(text,{chips}), show(pool,{floor,unit}), pick(unit),
                   calc():calcAPI|null, qr():bool, hideQR() }
   ===================================================================== */
function create(ctx){
  const G={on:false,step:null,c:{},listed:null,views:null};
  const UA={pending:null,askedPkg:false,gotDown:false,gotYears:false,modeSet:false};
  const avail=()=>(ctx.units()||[]).filter(u=>u&&u.s==='a');
  function pool(c,skip){ return avail().filter(u=>(skip==='area'||!c.area||Math.abs((Number(u.a)||0)-c.area)<=2)
      &&(skip==='phase'||!c.phase||phaseOf(u)===c.phase)&&(skip==='view'||!c.view||(c.view==='ناصية'?viewName(u.v).startsWith('ناصية'):viewName(u.v)===c.view))
      &&(skip==='floor'||c.floor==null||u.f===c.floor)&&(skip==='budget'||!c.budget||(u.p&&u.p<=c.budget*1.03))); }
  const group=(L,key)=>{ const m=new Map(); L.forEach(u=>{ const k=key(u); m.set(k,(m.get(k)||0)+1); }); return m; };
  const areaTxt=c=>c.area?nf.format(c.area)+' متر':'';
  function desc(c){ return [c.area?'بمساحة '+areaTxt(c):'', c.phase?'فى '+PH[c.phase]:'', c.view?c.view:'', c.floor!=null?'فى الدور '+FL[c.floor]:'', c.budget?'تحت '+moneyAr(c.budget):''].filter(Boolean).join('، '); }
  function nearAreas(c,n){ const L=pool(c,'area'); const s=[...new Set(L.map(u=>Number(u.a)||0))].filter(Boolean).sort((a,b)=>Math.abs(a-c.area)-Math.abs(b-c.area)).slice(0,n||3); return s.sort((a,b)=>a-b); }
  function out(text,chips,show){ ctx.say(text,{chips:chips||[]}); if(show&&ctx.show) ctx.show(show.pool,show); return true; }
  /* السؤال اللى عليه الدور */
  function next(note){
    const c=G.c; const pre=note?note+' ':'';
    if(!c.area){ G.step='area'; const L=pool(c,'area'); const as=[...new Set(L.map(u=>Number(u.a)||0))].filter(Boolean).sort((a,b)=>a-b);
      if(!as.length) return none();
      const chips=as.length<=6?as.map(a=>[nf.format(a)+' متر',a+' متر']):[];
      return out(pre+'عندنا '+shq(L.length)+' متاحة'+(desc(c)?' '+desc(c):'')+'، مساحاتها من '+nf.format(as[0])+' لـ '+nf.format(as[as.length-1])+' متر. تحب المساحة فى حدود كام متر؟',chips,{pool:L}); }
    let L=pool(c);
    if(!L.length) return none();
    if(!c.phase){ const g=group(L,phaseOf); const p1=g.get(1)||0, p2=g.get(2)||0;
      if(p1&&p2){ G.step='phase'; return out(pre+'المساحة دى متاحة فى المرحلتين: '+nf.format(p1)+' فى '+PH[1]+'، و'+nf.format(p2)+' فى '+PH[2]+'. تحبها فى أنهى مرحلة؟',
        [['المرحلة الأولى — نص تشطيب','المرحلة الأولى نص تشطيب'],['المرحلة التانية — متشطبة','المرحلة التانية المتشطبة']],{pool:L}); }
      c.phase=p1?1:2; return next(pre+'المساحة دى متاحة فى '+PH[c.phase]+' بس.'); }
    if(!c.view){ const g=[...group(L,u=>viewName(u.v))].sort((a,b)=>b[1]-a[1]); G.views=g.map(x=>x[0]);
      if(g.length>1){ G.step='view'; return out(pre+'عندنا '+shq(L.length)+' '+desc(c)+': '+g.map(([k,n])=>nf.format(n)+' '+k).join('، و')+'. تحب أنهى إطلالة؟',
        g.map(([k])=>[k,k]),{pool:L}); }
      c.view=g[0][0]; return next(pre+'كلها '+c.view+'.'); }
    if(c.floor==null){ const g=[...group(L,u=>u.f)].sort((a,b)=>a[0]-b[0]);
      if(g.length>1){ G.step='floor'; G.floors=g.map(x=>x[0]); return out(pre+'المتاح '+c.view+': '+g.map(([f,n])=>nf.format(n)+' فى الدور '+FL[f]).join('، و')+'. تحب أنهى دور؟',
        g.map(([f])=>['الدور '+FL[f],'الدور '+FL[f]]),{pool:L}); }
      c.floor=g[0][0]; }
    L=pool(c).sort((a,b)=>(a.p||9e12)-(b.p||9e12));
    if(L.length===1){ const u=L[0]; G.on=false; G.step=null; G.afterPick=true; if(pre.trim()) ctx.say(pre.trim(),{chips:[],quiet:true}); ctx.pick(u); return true; }
    G.step='pick'; G.listed=L.slice(0,5);
    return out(pre+'فى الدور '+FL[c.floor]+(c.view?' '+c.view:'')+' عندنا '+shq(L.length)+(L.length>5?'، أرخص ٥ منهم: ':': ')+G.listed.map(u=>code(u)+(u.p?' بـ '+moneyAr(u.p):'')).join('، و')+'. أنهى واحدة؟',
      G.listed.map(u=>[code(u),code(u)]),{pool:L,floor:c.floor});
  }
  /* مفيش حاجة بالمواصفات دى → بدايل */
  function none(){
    const c=G.c, last=G.last; const alt=[]; const near0=c.area?nearAreas(c,3):[];
    if(c.area&&c.phase&&last!=='phase'){ const o=pool(c,'phase'); if(o.length) alt.push('بس المساحة دى متاحة فى '+PH[3-c.phase]+' ('+shq(o.length)+')'); }
    if(c.area){ const near=near0; if(near.length&&!near.includes(c.area)) alt.push(('أقرب مساحات متاحة '+(c.phase?'فى '+PH[c.phase]+' ':'')+(c.view||'')).trim()+': '+near.map(a=>nf.format(a)+' متر').join('، و')); }
    let L=[];
    if(last&&last!=='area'){ L=pool(c,last);
      if(L.length){ const k=last==='phase'?[...group(L,phaseOf)].map(([p,n])=>nf.format(n)+' فى '+PH[p]):last==='view'?[...group(L,u=>viewName(u.v))].map(([v,n])=>nf.format(n)+' '+v):last==='floor'?[...group(L,u=>u.f)].map(([f,n])=>nf.format(n)+' فى الدور '+FL[f]):[];
        if(k.length) alt.unshift('المتاح بباقى طلبك: '+k.join('، و'));
        G.altChips=last==='phase'?[...group(L,phaseOf)].map(([p])=>[PH[p],PH[p]]):last==='view'?[...group(L,u=>viewName(u.v))].map(([v])=>[v,v]):last==='floor'?[...group(L,u=>u.f)].map(([f])=>['الدور '+FL[f],'الدور '+FL[f]]):[]; } }
    const t='للأسف مفيش شقة متاحة '+desc(c)+'. '+(alt.length?alt.join('. ')+'. تحب أنهى واحدة؟':'تحب نغيّر المساحة ولا الإطلالة ولا الدور؟');
    /* نرجّع آخر اختيار عشان العميل يختار بديل */
    if(last&&last!=='area'&&L.length){ if(last==='phase') c.phase=null; if(last==='view') c.view=null; if(last==='floor') c.floor=null; if(last==='budget') c.budget=null; G.step=last; }
    else if(near0.length){ G.step='area'; }   /* المساحة بتفضل زى ما هى لحد ما يختار بديل (مساحة أو مرحلة تانية) */
    const chips=(G.step==='area')?near0.map(a=>[nf.format(a)+' متر',a+' متر']):(G.altChips||[]); G.altChips=null;
    if(G.step==='view') G.views=[...new Set(pool(c,'view').map(u=>viewName(u.v)))];
    return out(t,chips,null);
  }
  function guide(q){
    const t=' '+norm(q).replace(/[؟?!.،,]/g,' ')+' '; const r=crit(q);
    const neg=UA_NO.test(t)||/مش مناسب|حاجه تانيه|غيره|غيرها|مش عاجب|شقه تانيه/.test(t);
    if(!G.on&&G.afterPick&&Object.keys(G.c).length&&(neg||r.area||r.phase||r.view||r.floor!=null||r.budget)&&!/(b\s*\d)|عماره|مبني/.test(t)){ G.on=true; G.afterPick=false; if(neg&&!(r.area||r.phase||r.view||r.floor!=null||r.budget)){ G.step='change'; } else G.step=null; }
    if(G.on&&/(b\s*\d)|عماره|مبني|المول/.test(t)&&G.step!=='pick'){ G.on=false; G.step=null; return false; }   /* عمارة معينة → الاختيار من العمارة */
    if(!G.on){
      if(/(b\s*\d)|عماره|مبني|المول|(شقه|وحده|رقم)\s*(رقم\s*)?\d{2,4}(?!\d)(?!\s*(متر|م2|مربع))/.test(t)) return false;   /* عمارة أو رقم شقة → الاختيار المباشر */
      if(/ارخص|اغلي|اكبر|اصغر|كام شقه|كام وحده|عدد/.test(t)) return false;
      if(!(r.area||(wantsUnit(q)&&!/سعر|بكام|تقسيط|قسط|كاش/.test(t)))) return false;
      G.on=true; G.c={}; G.listed=null; G.last=null; G.afterPick=false;
    }
    if(G.on&&wantsUnit(q)&&r.area&&G.step!=='area'){ G.c={}; G.listed=null; G.last=null; }   /* طلب جديد بمساحة → نبدأ من الأول */
    const c=G.c; let used=false, last=null;
    /* رد على السؤال الحالى */
    if(G.step==='area'&&!r.area){ const d=t.match(/(^|\s)(\d{2,3})(\s|$)/); if(d){ r.area=+d[2]; } }
    if(G.step==='phase'&&!r.phase&&!r.area){ if(/(^|\s)(الاولي|الاول|اولي|اول|1)(\s|$)/.test(t)) r.phase=1; else if(/(^|\s)(التانيه|الثانيه|تانيه|التاني|تاني|كامل|كامله|2)(\s|$)/.test(t)) r.phase=2; }
    if(G.step==='view'){ const names=G.views||[];
      let hit=names.filter(n=>t.includes(' '+norm(n)+' ')||norm(t).includes(norm(n)));
      if(!hit.length&&r.view){ hit=names.filter(n=>{ const k=n.includes('اللاجون')?'lagoon':n.includes('الجنينة')?'garden':n.includes('مفتوح')?'open':n.includes('الشارع')?'road':''; return r.view==='corner'?n.startsWith('ناصية'):k===r.view; });
        if(hit.length>1&&!/ناصيه/.test(t)) hit=hit.filter(n=>!n.startsWith('ناصية')).concat(hit.filter(n=>n.startsWith('ناصية'))); }
      const ord={'الاولي':0,'التانيه':1,'التالته':2,'الرابعه':3}; for(const k in ord) if(t.includes(' '+k+' ')&&names[ord[k]]) hit=[names[ord[k]]];
      if(hit.length){ r.viewName=hit[0]; } else if(r.view){ r.viewName='?'+r.view; } }
    else if(r.view){ const names=[...new Set(pool(c,'view').map(u=>viewName(u.v)))]; const k=r.view; const h=names.filter(n=>k==='corner'?n.startsWith('ناصية'):(k==='lagoon'?n.includes('اللاجون'):k==='garden'?n.includes('الجنينة'):k==='open'?n.includes('مفتوح'):n.includes('الشارع')));
      r.viewName=h.length?(h.find(n=>!n.startsWith('ناصية'))&&k!=='corner'?h.find(n=>!n.startsWith('ناصية')):h[0]):('?'+k); }
    if(G.step==='pick'&&G.listed){ let u=null; const n=t.match(/(\d{2,4})/); if(n) u=G.listed.find(x=>String(x.n)===n[1]||String(x.n).replace(/^0+/,'')===n[1].replace(/^0+/,''));
      const ord={'الاولي':0,'التانيه':1,'التالته':2,'الرابعه':3,'الخامسه':4}; for(const k in ord) if(t.includes(' '+k+' ')&&G.listed[ord[k]]) u=G.listed[ord[k]];
      if(!u&&/اي حاجه|اي واحده|اي شقه|الارخص|ارخص واحده|انت اختار|اختارلي|رشحلي/.test(t)) u=G.listed[0];
      if(!u){ const cm=t.match(/b\s*0*(\d+)\s*[a-z]?\s*-\s*(\d+)/); if(cm) u=G.listed.find(x=>norm(code(x)).replace(/\s/g,'')===cm[0].replace(/\s/g,'')); }
      if(u){ G.on=false; G.step=null; G.afterPick=true; ctx.pick(u); return true; } }
    /* «الأولى / التانية» → من الاختيارات اللى اتقالت */
    { const ord={'الاولي':0,'الاول':0,'التانيه':1,'التاني':1,'التالته':2,'التالت':2,'الرابعه':3,'الرابع':3}; let ix=null; for(const k in ord) if(t.trim()===k||t.trim()==='ال'+k||t.trim()===k+' دي') ix=ord[k];
      if(ix!=null){ if(G.step==='floor'&&G.floors&&G.floors[ix]!=null){ c.floor=G.floors[ix]; G.last='floor'; return next(); }
        if(G.step==='phase'){ c.phase=ix+1; G.last='phase'; return next(); } } }
    /* «أى حاجة / مش فارقة» → الاختيار اللى فيه أكتر شقق */
    if(/اي حاجه|مش فارق|مش فارقه|اي دور|اي اطلاله|زي ما تحب|انت اختار|اختارلي|رشحلي|مفيش فرق/.test(t)&&['phase','view','floor'].includes(G.step)){
      const L0=pool(c,G.step); const k=G.step==='phase'?phaseOf:G.step==='view'?(u=>viewName(u.v)):(u=>u.f); const g=[...group(L0,k)].sort((a,b)=>b[1]-a[1]);
      if(g.length){ if(G.step==='phase') c.phase=g[0][0]; else if(G.step==='view') c.view=g[0][0]; else c.floor=g[0][0]; G.last=G.step; return next(); } }
    /* تحديث الطلب — أى حاجة جديدة بتتقال بتغيّر القديم */
    if(r.area&&r.area!==c.area){ c.area=r.area; G.lastArea=r.area; used=true; last='area'; }
    if(r.phase&&r.phase!==c.phase){ c.phase=r.phase; used=true; last='phase'; }
    if(r.viewName&&r.viewName!==c.view){ if(r.viewName[0]==='?'){ const k=r.viewName.slice(1); const nm={lagoon:'على اللاجون',garden:'على الجنينة',open:'فيو مفتوح',road:'على الشارع',corner:'ناصية'}[k]; c.view=nm; } else c.view=r.viewName; used=true; last='view'; }
    if(r.floor!=null&&r.floor!==c.floor){ c.floor=r.floor; used=true; last='floor'; }
    if(r.budget&&r.budget!==c.budget){ c.budget=r.budget; used=true; last='budget'; }
    if(!used&&(r.area||r.phase||r.viewName||r.floor!=null||r.budget)&&G.step&&G.step!=='change') return next();   /* نفس اللى اتقال قبل كده → نكمّل */
    if(!used){
      if(neg&&G.step!=='change'){ G.step='change'; return out('ولا يهمك. تحب نغيّر المساحة، ولا المرحلة، ولا الإطلالة، ولا الدور؟',[['📐 المساحة','عايز أغير المساحة'],['🏗️ المرحلة','عايز أغير المرحلة'],['🌅 الإطلالة','عايز أغير الإطلالة'],['🏬 الدور','عايز أغير الدور']]); }
      if(G.step==='change'||/اغير|غير|تاني/.test(t)){
        if(/مساح|متر/.test(t)){ c.area=null; c.view=null; c.floor=null; G.last=null; return next(); }
        if(/مرحل|تشطيب/.test(t)){ c.phase=null; c.view=null; c.floor=null; G.last=null; return next(); }
        if(/اطلال|فيو|منظر/.test(t)){ c.view=null; c.floor=null; G.last=null; return next(); }
        if(/دور/.test(t)){ c.floor=null; G.last=null; return next(); } }
      if(G.step&&G.step!=='change'&&!wantsUnit(q)){
        if(t.trim().split(/\s+/).length<=3&&!/\?|؟/.test(q)) return out('معلش مش فاهم قصدك. '+({area:'المساحة كام متر؟',phase:'المرحلة الأولى نص تشطيب، ولا التانية المتشطبة؟',view:'أنهى إطلالة؟',floor:'أنهى دور؟',pick:'أنهى شقة؟ قولّى رقمها.'}[G.step]||''),[]);
        G.on=false; G.step=null; return false; }   /* كلام تانى خالص → نسيب الحوار */
      if(wantsUnit(q)) return next();
      G.on=false; return false;
    }
    /* لو اتغيّر حاجة قبل الإطلالة/الدور، اللى بعدها يتسأل من جديد */
    if(last==='area'||last==='phase'){ if(!r.viewName) c.view=null; if(r.floor==null) c.floor=null; }
    if(last==='view'&&r.floor==null) c.floor=null;
    G.last=last; G.listed=null;
    return next();
  }

  /* ---------------- الدفع للوحدة المختارة ---------------- */
  function resetUnit(){ UA.pending='start'; UA.askedPkg=false; UA.gotDown=false; UA.gotYears=false; UA.modeSet=false; }
  function chipsFor(){ const P=UA.pending;
    if(P==='confirm') return [['✅ مناسب','مناسب'],['✏️ عايز أغيّر','لا عايز أغير']];
    if(P==='qr') return [['👍 آه، اعمل QR','آه اعمل'],['👎 لا','لا']];
    if(P==='change') return [['💰 المقدم','عايز أغير المقدم'],['🗓️ السنين','عايز أغير عدد السنين'],['🎨 الباقة','إيه باقات التشطيب'],['💵 كاش','عايز أدفع كاش']];
    if(P==='mode') return [['💵 كاش','عايز أدفع كاش'],['🗓️ تقسيط','عايز أقسط']];
    if(P==='pkg') return [['نسبة إشراف ١٥٪','بنسبة إشراف'],['كلاسيك','كلاسيك'],['بريميوم','بريميوم'],['لاكچري سمارت','لاكشري']];
    return []; }
  const sayU=(txt)=>{ ctx.say(txt,{chips:chipsFor()}); return true; };
  function doQR(){ if(ctx.qr&&ctx.qr()) return sayU('اتفضل، امسح الـ QR بالموبايل، هيفتح عرض الوحدة بالتفاصيل كلها ونظام الدفع والمخطط، ويتحفظ أو يتطبع.');
    return sayU('الوحدة دى مالهاش سعر معروض دلوقتى، فمحتاجة مستشار المبيعات يجهز العرض.'); }
  function reply(q){
    const calc=ctx.calc&&ctx.calc(); if(!calc) return false;
    const t=' '+norm(q).replace(/[؟?!.،,]/g,' ')+' ';
    if(QR_RE.test(t)){ UA.pending=null; if(/اقفل|شيل|خفي|اخفي|قفل/.test(t)){ if(ctx.hideQR) ctx.hideQR(); return sayU('تمام.'); } return doQR(); }
    const P=UA.pending;
    const o=parsePay(q,P); const hasPay=o.pkg||o.pkgs||o.cash||o.down!=null||o.downPct!=null||o.years!=null;
    const no=UA_NO.test(t), yes=UA_YES.test(t);
    const calcAsk=/(^|\s)(نحسب|احسب|احسبلي|احسبها|حسبه|الحسبه|الدفع|ندفع|هدفع|السداد|انظمه|نظام الدفع|طرق الدفع|طريقه الدفع|التفاصيل|تفاصيلها|تفاصيل)(\s|$)/.test(t);
    if((P==='start'||P==='mode'||!P)&&!hasPay&&!o.inst&&!o.price&&(calcAsk||(P==='start'&&yes&&t.trim().split(/\s+/).length<=3))){
      const st=calc.state(); if(!st||!st.base) return false; UA.pending='mode';
      return sayU('الوحدة دى '+nf.format(st.u.a)+' متر، سعرها '+(st.full?'بنسبة إشراف ١٥٪ ':'')+moneyAr(st.pkgs[0].total)+'. كاش ولا تقسيط؟'+(st.full?' ولو متشطبة عندنا باقات كلاسيك وبريميوم ولاكچري.':'')); }
    if(P!=='confirm'&&P!=='qr'&&P!=='change') return false;
    if(P==='confirm'){ if(hasPay){ UA.pending=null; return false; }
      if(no){ UA.pending='change'; return sayU('تحب تغيّر إيه؟ المقدم، ولا عدد السنين، ولا باقة التشطيب، ولا تخليها كاش؟'); }
      if(yes){ UA.pending='qr'; return sayU('تحب أعملك QR بالوحدة دى وتفاصيلها؟'); }
      UA.pending=null; return false; }
    if(P==='qr'){ if(no){ UA.pending=null; return sayU('تمام.'); } if(yes){ UA.pending=null; return doQR(); } UA.pending=null; return false; }
    UA.pending=null; if(hasPay||o.inst) return false;
    if(/مقدم/.test(t)){ UA.gotDown=false; UA.pending='down'; calc.set({mode:'inst'}); UA.modeSet=true; return sayU('تحب تدفع مقدم كام؟'); }
    if(/سنين|سنوات|سنه|المده|مده/.test(t)){ UA.gotYears=false; UA.pending='years'; calc.set({mode:'inst'}); UA.modeSet=true; return sayU('تحب تقسط على كام سنة؟ من سنة لعشر سنين.'); }
    if(t.trim().split(/\s+/).length<=4&&!/\?|؟/.test(q)){ UA.pending='change'; return sayU('مش فاهم قصدك. تحب تغيّر المقدم، ولا عدد السنين، ولا باقة التشطيب، ولا تخليها كاش؟'); }
    return false;
  }
  function advise(q){
    const calc=ctx.calc&&ctx.calc(); if(!calc) return false; const S=calc.state(); if(!S) return false;
    const o=parsePay(q,UA.pending);
    const payQ=o.cash||o.inst||o.price||o.pkg||o.pkgs||o.interest||o.maxY||o.minDown||o.dep||o.monthly||o.count||o.disc||o.down!=null||o.downPct!=null||o.years!=null||o.compare;
    if(!payQ) return false;
  if(UA.pending==='start'||UA.pending==='mode') UA.pending=null;
    if(!S.base) return sayU('الوحدة دى مالهاش سعر مسجّل، فمستشار المبيعات هيحسبها.');
    const lines=[]; let st=S, changed=false;
    if(o.disc) return sayU('الخصومات والعروض بيحددها مدير المبيعات. وأنا أقدر أحسب أى نظام دفع دلوقتى.');
    if(o.pkg){ if(!S.full){ lines.push('الوحدة دى نص تشطيب، فمفيهاش باقات تشطيب، وسعرها '+moneyAr(S.base)+'.'); } else { st=calc.set({pkg:o.pkg}); UA.askedPkg=true; changed=true; if(UA.pending==='pkg') UA.pending=null;
        lines.push(st.pkg==='super'?'تمام، بنسبة إشراف ١٥٪ من غير باقة، السعر '+moneyAr(st.total)+'.':'باقة '+st.pkgName+' بـ '+nf.format(st.pm)+' جنيه للمتر، يعنى '+moneyAr(st.total-st.base)+' زيادة، والإجمالى يبقى '+moneyAr(st.total)+'.');
        if(st.mode==='inst'&&UA.gotDown&&UA.gotYears&&o.down==null&&o.downPct==null&&o.years==null) lines.push('وبمقدم '+moneyAr(st.down)+' على '+yearsAr(st.years)+' القسط الشهرى يبقى '+moneyAr(st.plan.monthly)+'.'); } }
    if(o.pkgs&&!o.pkg){ if(!S.full) lines.push('الوحدة دى نص تشطيب، فمفيهاش باقات.'); else { UA.askedPkg=true; lines.push('عندنا ٤ اختيارات: '+S.pkgs.map(p=>p.n+' '+moneyAr(p.total)).join('، و')+'. تحب تستلمها بأنهى باقة؟'); UA.pending='pkg'; } }
    if(o.compare){ const [a,b]=o.compare; const A=calc.preview({mode:'inst',years:a,down:o.down,downPct:o.downPct}), B=calc.preview({mode:'inst',years:b,down:o.down,downPct:o.downPct});
      return sayU('بمقدم '+moneyAr(A.down)+': على '+yearsAr(a)+' القسط '+moneyAr(A.plan.monthly)+' والإجمالى '+moneyAr(A.plan.final)+'، وعلى '+yearsAr(b)+' القسط '+moneyAr(B.plan.monthly)+' والإجمالى '+moneyAr(B.plan.final)+'.'); }
    const setInst=o.inst||o.down!=null||o.downPct!=null||(o.years!=null);
    if(o.cash&&!setInst){ st=calc.set({mode:'cash'}); UA.modeSet=true; changed=true; lines.push('كاش يبقى الإجمالى '+moneyAr(st.total)+'، ودفعة الاستلام '+nf.format(st.depPct)+'٪ يعنى '+moneyAr(st.dep)+'.'); UA.pending=null;
      if(st.full&&!UA.askedPkg){ lines.push('وتحب تستلمها بأنهى باقة تشطيب؟ كلاسيك ولا بريميوم ولا لاكچري؟ ولا بنسبة إشراف ١٥٪؟'); UA.askedPkg=true; UA.pending='pkg'; } }
    if(setInst){
      const set={mode:'inst'}; if(o.down!=null) set.down=o.down; if(o.downPct!=null) set.downPct=o.downPct; if(o.years!=null) set.years=o.years;
      const hadDown=(o.down!=null||o.downPct!=null||UA.gotDown), hadYears=(o.years!=null||UA.gotYears);
      st=calc.set(set); UA.modeSet=true; changed=true; if(o.down!=null||o.downPct!=null) UA.gotDown=true; if(o.years!=null) UA.gotYears=true;
      if(o.down!=null&&o.down>st.total) lines.push('المقدم ده أكبر من سعر الوحدة، فحسبته بالسعر كله.');
      if(!hadDown){ lines.push((o.years!=null?'تمام، على '+yearsAr(st.years)+'. ':'التقسيط لحد ١٠ سنين، والفايدة ١٥٪ فى السنة على المبلغ المتبقى بعد المقدم، وأى مقدم مقبول. ')+'المقدم هيبقى كام؟'); UA.pending='down'; }
      else if(!hadYears){ lines.push('مقدم '+moneyAr(st.down)+'. التقسيط على كام سنة؟ من سنة لعشر سنين.'); UA.pending='years'; }
      else { lines.push('مقدم '+moneyAr(st.down)+' على '+yearsAr(st.years)+': القسط الشهرى '+moneyAr(st.plan.monthly)+' على '+nf.format(st.plan.months)+' قسط، والإجمالى بالتقسيط '+moneyAr(st.plan.final)+'، ودفعة الاستلام '+moneyAr(st.dep)+'.'); UA.pending=null;
        if(st.full&&!UA.askedPkg){ lines.push('وتحب تستلمها بأنهى باقة تشطيب؟ كلاسيك ولا بريميوم ولا لاكچري؟'); UA.askedPkg=true; UA.pending='pkg'; } }
    }
    if(o.price&&!o.pkg&&!setInst&&!o.cash&&!o.pkgs){ lines.push('الوحدة دى '+nf.format(S.u.a)+' متر، سعرها '+(S.full?'بنسبة إشراف ١٥٪ ':'')+moneyAr(S.pkgs[0].total)+(S.pkg!=='super'?'، وبباقة '+S.pkgName+' '+moneyAr(S.total):'')+'. كاش ولا تقسيط؟');
      if(S.full&&!UA.askedPkg) lines.push('ولو متشطبة عندنا باقات كلاسيك وبريميوم ولاكچري.'); }
    if(o.interest&&!setInst) lines.push('الفايدة ١٥٪ بسيطة فى السنة، بتتحسب على المبلغ المتبقى بعد المقدم بس. يعنى على '+yearsAr(st.years)+' المتبقى بيزيد '+nf.format(15*st.years)+'٪.');
    if(o.maxY&&!setInst) lines.push('التقسيط من سنة لحد ١٠ سنين.');
    if(o.minDown&&!setInst){ lines.push('أى مقدم مقبول، وكل ما المقدم يزيد القسط والفايدة بيقلّوا. المقدم هيبقى كام؟'); UA.pending='down'; }
    if(o.dep&&!setInst&&!o.cash) lines.push('دفعة الاستلام '+nf.format(st.depPct)+'٪ من إجمالى السعر، وهى دلوقتى '+moneyAr(st.dep)+'.');
    if((o.monthly||o.count)&&!setInst){ if(st.mode!=='inst'){ st=calc.set({mode:'inst'}); } lines.push('بمقدم '+moneyAr(st.down)+' على '+yearsAr(st.years)+'، القسط الشهرى '+moneyAr(st.plan.monthly)+' على '+nf.format(st.plan.months)+' قسط.'); }
    if(!lines.length) return false;
    if(changed&&!UA.pending){ const s2=calc.state();
      if(s2&&UA.modeSet&&(s2.mode==='cash'||(UA.gotDown&&UA.gotYears))&&(!s2.full||UA.askedPkg)){ lines.push('النظام ده مناسب، ولا تحب تغيّر حاجة أو باقة التشطيب؟'); UA.pending='confirm'; } }
    return sayU(lines.join(' '));
  }
  return {guide,advise,reply,resetUnit,chipsFor,G,UA,stopGuide(){ G.on=false; G.step=null; G.afterPick=false; G.c={}; }};
}
/* وحدة بالرقم: «B06-102» أو «شقة ١٠٢ فى عمارة ٦» */
function findUnit(q,units){
  const t=' '+norm(q)+' '; let b=null,n=null;
  let m=t.match(/b\s*0*(\d{1,2})\s*([ab])?\s*-\s*(\d{1,4})/); if(m){ b='B'+String(m[1]).padStart(2,'0')+(m[2]?m[2].toUpperCase():''); n=m[3]; }
  if(!n){ m=t.match(/(?:شقه|وحده|رقم)\s*(?:رقم\s*)?(\d{1,4})(?!\d)(?!\s*(?:متر|م2|مربع|الف|مليون))/); if(m) n=m[1];
    const mb=t.match(/(?:عماره|مبني|b)\s*(?:رقم\s*)?0*(\d{1,2})\s*([ab])?(?=\s|$)/); if(mb) b='B'+String(mb[1]).padStart(2,'0')+(mb[2]?mb[2].toUpperCase():''); }
  if(!n) return null;
  const same=(x,y)=>String(x).replace(/^0+/,'')===String(y).replace(/^0+/,'');
  let L=(units||[]).filter(u=>same(u.n,n)); if(b) L=L.filter(u=>String(u.b).toUpperCase()===b||String(u.b).toUpperCase().startsWith(b));
  return {n,b,list:L};
}
root.PearlSales={create,makeCalc,parsePay,crit,findUnit,norm,moneyAr,yearsAr,viewName,viewMatch,phaseOf,PH,FL,wordsToNum,code,UA_NO,UA_YES,QR_RE};
})(typeof window!=='undefined'?window:globalThis);
