/* =====================================================================
   Aqua Pearl ERP — Service Worker
   يخزّن ملف النظام والأيقونات ليعمل التطبيق بلا إنترنت.

   v61.55 — إصلاح جذرى لصفحة «الموقع مش موجود» (ERR_FAILED)
   ---------------------------------------------------------------------
   كان ملف النظام مخزَّنًا فى مخزن اسمه مربوط برقم النسخة، والمخزن القديم
   يُمسح لحظة تفعيل النسخة الجديدة. فتمرّ ثوانٍ يكون فيها الجهاز بلا نسخة
   محفوظة والجديدة لم تكتمل؛ لو عمل المستخدم تحديث للصفحة فى اللحظة دى
   وتعثّرت الشبكة ثانية واحدة كان الناتج Response.error() — وكروم يعرضها
   «This site can't be reached / ERR_FAILED» وكأن الموقع اختفى.

   العلاج هنا على أربع طبقات:
   ١) ملف النظام فى مخزن ثابت DOC مستقل عن رقم النسخة ولا يُمسح أبدًا،
      والتحديث يستبدله مكانه (put) بدل مسح المخزن كله وإعادة البناء.
   ٢) تنظيف المخازن القديمة يقتصر على مخازن النسخ (aqua-pearl-erp-*) ولا
      يقترب من DOC ولا PLANS.
   ٣) كل مسار فى معالج المستند داخل try/catch، وآخر ملاذ صفحة عربية
      مبنيّة داخل الـ SW نفسه — فلا يوجد طريق ينتهى بـ ERR_FAILED.
   ٤) امتلاء مساحة التخزين (QuotaExceeded) لم يعد يُسقط التخزين كله:
      عند الفشل تُمسح الوسائط وحدها ويبقى ملف النظام.

   v61.60 — أهم إصلاح فيهم كلهم: الملف الناقص مابيتحفظش
   ---------------------------------------------------------------------
   صفحة التشخيص على موبايل حقيقى أثبتت إن الملف المحفوظ على الجهاز كان
   ١٠ كيلو بدل ٣.٣ ميجا — يعنى تحميل اتقطع فى نصّه واتحفظ وكأنه كامل،
   والنظام بيفتح منه كل مرة فيطلع باظ.

   ليه المتصفح ما حسّش؟ كلاودفلير بيدجز مابيبعتش حجم الملف
   (Content-Length) — بيبعته مقطّع (chunked). ولما الحجم مش معروف،
   الاتصال اللى بيتقطع فى النص بيبان للمتصفح وكأن الملف خلص.

   العلاج: ما نحفظش ولا نعرض أى نسخة إلا بعد ما نتأكد إنها كاملة:
     • حجمها معقول (أكبر من ٣٠٠ كيلو)
     • فيها رقم النسخة APP_VER
     • وآخرها </html>
   ولو النسخة المحفوظة على الجهاز طلعت ناقصة بتتمسح لوحدها وبينزّل
   غيرها — فالأجهزة اللى فيها ملف ناقص دلوقتى بتصلّح نفسها من غير
   أى تدخل.
   ===================================================================== */
const VER   = 'v62.30';
const CACHE = 'aqua-pearl-erp-' + VER;   /* الأيقونات والوسائط — يتغيّر مع النسخة */
const DOC   = 'aqua-pearl-doc';          /* ملف النظام — ثابت لا يُمسح أبدًا */
const PLANS = 'aqua-pearl-plans';        /* المخططات (٩ ميجا) — ثابت كذلك */
const DOC_KEY = './index.html';
/* v62.26 — «Response served by service worker has redirections»
   كلاودفلير بيحوّل /index.html → / (تحويل 308). الرد اللى بيتجاب بعد
   تحويل بيبقى معلَّم redirected=true، وسفارى بيرفض يعرض أى رد معلَّم
   كده لصفحة، فيطلّع الرسالة البيضا دى. وكان الملف المحفوظ على الجهاز
   نفسه معلَّم كده لأننا كنا بنزّله من ./index.html.
   clean() بتبنى نسخة نضيفة من نفس الرد من غير العلامة. */
function clean(r) {
  try {
    if (!r || !r.redirected) return r;
    return new Response(r.body, { status: r.status, statusText: r.statusText, headers: r.headers });
  } catch (e) { return r; }
}
const DOC_URL = './';   /* بننزّل من الجذر مباشرة — مفيش تحويل أصلًا */
/* v61.99: مفتاح تخزين مؤقت. النسخة الجديدة بتتكتب عليه الأول، وما
   تتنقلش لمكانها الأصلى غير بعد ما تتحقق إنها كاملة. كده النسخة
   الشغّالة على الجهاز مابتتلمسش أبدًا قبل ما يبقى فيه بديل سليم.
   قبل كده كنا بنكتب على المفتاح الأصلى على طول وبنمسحه لو الفحص فشل —
   ولو حصل أى تضارب (التثبيت والفتح شغّالين مع بعض، أو الكتابة اتقطعت)
   كانت نسخة سليمة بتتمسح، فالتطبيق يقع ويفضل يقع لحد ما ينزّل تانى. */
const DOC_TMP = './index.html?__ap_staging=1';
/* v61.97: أقصى انتظار لأول رد من الشبكة لما مايبقاش فيه نسخة محفوظة.
   بعدها بنطلّع شاشتنا بزرار إعادة بدل ما المتصفح يقطع بنفسه. */
const DOC_NET_TIMEOUT = 25000;
/* v62.03: عدّاد فشل تسليم المستند — بيتصفّر مع أول نجاح */
let DOC_FAILS = 0;
/* v61.74: ملفات الصوت (الأذان والتكبير) فى مخزن مستقل عن رقم النسخة،
   زى المخططات — عشان ما تتحملش من أول وجديد مع كل تحديث. */
const AUDIO = 'aqua-pearl-audio';
/* v61.93: الأدوات التجريبية فى مخزن ثابت مستقل عن رقم النسخة.
   بيتحدّث من الشبكة لما يكون فيه نت، وبيشتغل من المخزن لو مفيش —
   فالأداة اللى فتحتها مرة بتفضل شغالة أوفلاين، وتحديث النظام
   مابيضيّعش تقدّمك المحفوظ لأنه فى localStorage مش فى المخزن. */
const TOOLS = 'aqua-pearl-tools';
/* v62.06: فيديوهات مستر بيرل فى مخزن ثابت مستقل عن رقم النسخة — زى الصوت
   والمخططات بالظبط. فيديو اتحمّل مرة مابيتحملش تانى مع كل تحديث. */
const VIDEO = 'aqua-pearl-video';

/* ملفات صغيرة تُحمَّل مسبقًا. الفيديو والموسيقى والمخططات غير موجودة هنا
   عمدًا: حجمها كبير ولا يحتاجها كل مستخدم فورًا، ومعالج fetch يخزّنها أول
   مرة تُطلب فعلًا. */
const CORE = [
  /* v61.60: الجذر './' اتشال من هنا — المستند مصدره مخزن DOC وحده بعد
     التحقق منه، فما ينفعش يكون فيه نسخة تانية غير متحقَّق منها. */
  './reset.html',
  './fix.html',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/maskable-192.png',
  './icons/maskable-512.png',
  './icons/icon-180.png',
  './icons/favicon.ico'
];

/* ---------------------------------------------------------------------
   صفحة الطوارئ — تُبنى داخل الـ SW فلا تحتاج شبكة ولا مخزَّنًا
   --------------------------------------------------------------------- */
function offlinePage() {
  const html =
'<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">' +
'<meta name="viewport" content="width=device-width,initial-scale=1">' +
'<title>Aqua Pearl — مفيش اتصال</title><style>' +
'*{box-sizing:border-box}body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;' +
'background:linear-gradient(160deg,#0d2b45,#12415f);color:#eaf3f8;' +
'font-family:"Segoe UI",Tahoma,system-ui,sans-serif;padding:22px}' +
'.b{max-width:380px;width:100%;text-align:center;background:rgba(255,255,255,.07);' +
'border:1px solid rgba(255,255,255,.14);border-radius:18px;padding:26px 20px}' +
'h1{font-size:20px;margin:0 0 8px}p{font-size:15px;line-height:1.8;color:#c6dbe8;margin:0 0 18px}' +
'button{display:block;width:100%;margin:8px 0;padding:13px;border:0;border-radius:11px;' +
'font-size:16px;font-weight:700;font-family:inherit;cursor:pointer}' +
'.p{background:#1195b2;color:#fff}.g{background:transparent;color:#9fc3d6;border:1px solid rgba(255,255,255,.22)}' +
'small{display:block;margin-top:14px;color:#8fb0c4;font-size:12.5px;line-height:1.7}' +
'</style></head><body><div class="b">' +
'<div style="font-size:40px;margin-bottom:6px">📡</div>' +
'<h1>مفيش اتصال بالإنترنت دلوقتى</h1>' +
'<p>النظام نفسه سليم — الاتصال بس هو اللى اتقطع لحظة. اتأكد من النت واضغط «حاول تانى».</p>' +
'<button class="p" id="rt" onclick="location.reload()">🔄 حاول تانى</button>' +
'<button class="g" id="fx" style="display:none" onclick="location.href=\'./fix.html\'">🛠️ إصلاح الجهاز</button>' +
'<small id="nt">بيحاول يصلّح نفسه…</small>' +
'</div>' +
/* v62.05: الشاشة دى بتصلّح نفسها فى صمت.
   أول ما تظهر بتجرّب السيرفر؛ لو رد، بتعيد الفتح على طول والمستخدم
   أصلًا مشافش حاجة. لو مارّدش من أول مرة، بتشيل نظام التخزين ومخزنه
   وتعيد الفتح — وده بيحلّ حالة «الجهاز عالق» من غير ما حد يعمل أى
   حاجة. زرار «إصلاح الجهاز» مابيظهرش غير لو كل ده فشل. */
'<script>(function(){' +
'var n=document.getElementById("nt"),f=document.getElementById("fx");' +
'function give(m){if(n)n.textContent=m;if(f)f.style.display="block";}' +
'function boot(){location.replace("./index.html?healed="+Date.now());}' +
'async function heal(hard){' +
' try{' +
'  var r=await fetch("./index.html?probe="+Date.now(),{cache:"reload"});' +
'  if(r&&r.ok){var t=await r.text(); if(t&&t.length>200000){' +
'    if(hard){try{var ks=await caches.keys();await Promise.all(ks.map(function(k){return caches.delete(k)}));}catch(e){}' +
'            try{var rs=await navigator.serviceWorker.getRegistrations();' +
'                 await Promise.all(rs.map(function(x){return x.unregister()}));}catch(e){}}' +
'    boot(); return true;}}' +
' }catch(e){}' +
' return false;' +
'}' +
'(async function(){' +
'  if(await heal(false)) return;' +
'  if(n)n.textContent="بيصلّح نفسه…";' +
'  if(await heal(true)) return;' +
'  give("مفيش رد من السيرفر. اتأكد من النت واضغط «حاول تانى».");' +
'})();' +
'})();<\/script>' +
'</body></html>';
  return new Response(html, {
    status: 200,
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }
  });
}

/* ---------------------------------------------------------------------
   أدوات صغيرة — كلها لا ترمى استثناء
   --------------------------------------------------------------------- */
async function openCache(name) {
  try { return await caches.open(name); } catch (e) { return null; }
}
async function cacheMatch(name, key) {
  try { const c = await openCache(name); return c ? (await c.match(key)) : null; }
  catch (e) { return null; }
}
/* التخزين مع التعامل مع امتلاء المساحة: نفضّى الوسائط ونحاول مرة واحدة */
async function cachePut(name, key, res) {
  const c = await openCache(name);
  if (!c) return false;
  try { await c.put(key, res); return true; }
  catch (e) {
    try { await caches.delete(CACHE); } catch (e2) {}
    try { await c.put(key, res); return true; } catch (e3) { return false; }
  }
}

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    /* ملف النظام فى مخزنه الثابت — وما يتحفظش إلا لو كامل.
       v61.97: بننزّله هنا بس لو مفيش نسخة محفوظة بالفعل.
       قبل كده كان بينزّله كل مرة: يعنى أول فتحة للتطبيق كانت بتنزّل
       الـ٣.٥ ميجا مرتين فى نفس اللحظة — مرة للمتصفح عشان يعرض الصفحة
       ومرة هنا — وكل واحدة بتتحمّل كاملة فى الذاكرة كنص. ده اللى كان
       بيخنق الآيفون. دلوقتى الفتحة الأولى نفسها هى اللى بتملا المخزن
       من معالج المستند، ومابنزّلش حاجة زيادة. */
    try {
      let have = null;
      try {
        const old = await cacheMatch(DOC, DOC_KEY);
        if (old) have = await docCheckStream(old.clone());
      } catch (e1) {}
      /* v62.26: لو المحفوظة أقدم من النسخة دى، بننزّل الجديدة قبل ما نشتغل —
         من غيرها الجهاز اللى عليه نسخة قديمة كان بيتحدّث الـSW ويفضل يعرض
         ملف النظام القديم لحد ما التحميل فى الخلفية يلحق، وده مابيلحقش
         لو العميل بيفتح ويقفل فى ثوانى (الآيفون بيوقّف كل حاجة لما يتقفل). */
      if (have && have !== VER) {
        try { const r0 = await fetch(DOC_URL, { cache: 'no-cache' }); if (r0 && r0.ok) { const v0 = await docStageAndPromote(r0); if (v0) have = v0; } } catch (e0) {}
      }
      if (!have) {
        /* v61.97: من غير cache:'reload'. ريلود كانت بتجبر تنزيلة جديدة
           من السيرفر رغم إن المتصفح لسه نازّل نفس الملف من ثانية عشان
           يعرض الصفحة — يعنى ٣.٥ ميجا مرتين فى نفس اللحظة على أول فتحة.
           من غيرها بياخدها من مخزن المتصفح. */
        const r = await fetch(DOC_URL);
        if (r && r.ok) await docStageAndPromote(r);
      }
    } catch (e2) {}
    /* الباقى: كل ملف لوحده. addAll كانت بتفشل كلها لو ملف واحد ناقص. */
    const c = await openCache(CACHE);
    if (c) await Promise.all(CORE.map(u => c.add(u).catch(() => {})));
    try { await self.skipWaiting(); } catch (e3) {}
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    /* v61.55: المسح على مخازن النسخ وحدها. DOC وPLANS لا يُمسّان، فالجهاز
       لا يمرّ أبدًا بلحظة يكون فيها بلا ملف نظام محفوظ. */
    try {
      const keys = await caches.keys();
      await Promise.all(keys.map(k =>
        (k.indexOf('aqua-pearl-erp-') === 0 && k !== CACHE) ? caches.delete(k) : null
      ));
    } catch (e2) {}
    try { await self.clients.claim(); } catch (e3) {}
    /* v62.26: الصفحات اللى لسه شغّالة بنسخة قديمة:
       • المقفولة/فى الخلفية بنعيد تحميلها بهدوء — محدش بيكتب فيها،
         فلما العميل يرجعلها يلاقيها متحدّثة.
       • الظاهرة قدام المستخدم مابنلمسهاش — بنبعتلها «فيه تحديث» وهى
         بتقرر (بتحدّث لوحدها لو لسه فاتحة ومابدأش شغل، أو بتطلّع الشريط). */
    try {
      const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      for (const c of all) {
        try {
          if (c.visibilityState === 'hidden' && typeof c.navigate === 'function') {
            const u = new URL(c.url); if (/\/index\.html$/.test(u.pathname)) u.pathname = u.pathname.replace(/index\.html$/, '');
            await c.navigate(u.href);
          } else c.postMessage({ type: 'ap-update-ready' });
        } catch (e4) {}
      }
    } catch (e5) {}
  })());
});

self.addEventListener('message', e => {
  if (e.data === 'skipWaiting') self.skipWaiting();
  /* v62.26: الصفحة عرفت من version.json إن فيه نسخة أحدث — ننزّلها دلوقتى ونقولها لما تخلص */
  if (e.data && e.data.type === 'ap-refresh-doc') {
    const src = e.source;
    e.waitUntil((async () => {
      let ver = null;
      try { const r = await fetch(DOC_URL, { cache: 'no-cache' }); if (r && r.ok) ver = await docStageAndPromote(r); } catch (err) {}
      try { if (ver && src) src.postMessage({ type: 'ap-doc-ready', ver }); } catch (err) {}
    })());
  }
  /* الصفحة بتسأل «فيه تحديث؟» — عشان لو الرسالة اتبعتت قبل ما الصفحة
     تخلص تحميل، ما تضيعش. */
  if (e.data && e.data.type === 'ap-check-update' && AP_UPD_READY) {
    try { e.source.postMessage({ type: 'ap-update-ready' }); } catch (err) {}
  }
});

/* =====================================================================
   هل النسخة اللى على السيرفر اتغيّرت عن المحفوظة؟
   ---------------------------------------------------------------------
   v61.59: كانت المقارنة بترويسات السيرفر (ETag / Last-Modified /
   Content-Length). واتثبت من صفحة التشخيص على موبايل حقيقى إن
   كلاودفلير بيدجز **مابيبعتش ولا واحدة منهم** — بيضغط الملف ويبعته
   مقطّع (chunked). فالمقارنة كانت بتتم بين فاضى وفاضى، ونتيجتها
   دايمًا «مفيش جديد»: التحديث ما كانش بيتكتشف أبدًا، لا شريط ولا
   تحديث تلقائى، والمستخدم يفضل شايف النسخة اللى قبلها لحد ما يفتح
   مرة تانية.

   دلوقتى المقارنة على رقم النسخة المكتوب جوّه الملف نفسه. ده
   مابيعتمدش على السيرفر ولا على إعداداته خالص.
   ===================================================================== */
const DOC_MIN = 300000;   /* الملف الحقيقى ٣.٣ ميجا — أى حاجة أقل من ٣٠٠ كيلو ناقصة أكيد */
/* بيرجّع رقم النسخة لو الملف كامل، وnull لو ناقص أو مش ملف النظام */
function docCheckText(t) {
  try {
    if (!t || t.length < DOC_MIN) return null;
    const m = t.match(/APP_VER\s*=\s*'([^']+)'/);
    if (!m) return null;
    if (!/<\/html>/i.test(t.slice(-3000))) return null;   /* لازم يكون قافل */
    return m[1];
  } catch (e) { return null; }
}
async function docCheck(r) {
  try { return docCheckText(await r.text()); } catch (e) { return null; }
}
/* v61.97: نفس الفحص بالظبط — بس بيقرا الملف على دفعات بدل ما يحمّله
   كله فى الذاكرة. الفحص محتاج تلات حاجات: الحجم، ورقم النسخة، وإن
   الملف قافل بـ</html>. كلهم بيتحسبوا والملف ماشى، فالذاكرة بتفضل
   كيلوبايتات معدودة بدل ٣.٥ ميجا.
   ده اللى كان بيخنق الآيفون: كل فتحة للتطبيق كانت بتحمّل الملف كله
   كنص مرة على الأقل عشان تفحصه قبل ما تعرضه. */
/* v61.99: بتخزّن رد الشبكة على المفتاح المؤقت وبتفحصه فى نفس الوقت،
   وما بتنقلهش لمكانه الأصلى غير لو طلع كامل. بترجّع رقم النسخة أو null.
   مابتمسحش النسخة الأصلية أبدًا مهما حصل. */
async function docStageAndPromote(res) {
  let ver = null;
  try {
    /* بنكتبه على القرص الأول، وبعدين بنقراه من القرص ونفحصه.
       مابنفحصش من نفس المجرى اللى ماشى للمتصفح — ده كان الغلط. */
    await cachePut(DOC, DOC_TMP, clean(res));
    const staged = await cacheMatch(DOC, DOC_TMP);
    if (staged) {
      ver = await docCheckStream(staged.clone());
      if (ver) {
        const s2 = await cacheMatch(DOC, DOC_TMP);
        if (s2) await cachePut(DOC, DOC_KEY, s2); else ver = null;
      }
    }
  } catch (e) { ver = null; }
  try { const c = await openCache(DOC); if (c) await c.delete(DOC_TMP); } catch (e) {}
  return ver;
}
async function docCheckStream(res) {
  try {
    if (!res || !res.body || typeof res.body.getReader !== 'function') {
      return await docCheck(res);
    }
    const rd = res.body.getReader();
    const dec = new TextDecoder('utf-8');
    let total = 0, ver = null, carry = '', tail = '';
    for (;;) {
      const r = await rd.read();
      if (r.done) break;
      const v = r.value;
      total += (v && v.byteLength) || 0;
      const chunk = dec.decode(v, { stream: true });
      if (!ver) {
        const hay = carry + chunk;
        const m = hay.match(/APP_VER\s*=\s*'([^']+)'/);
        if (m) ver = m[1];
        carry = hay.slice(-200);        /* لو الرقم اتقسم بين دفعتين */
      }
      tail = (tail + chunk).slice(-3000);
    }
    tail = (tail + dec.decode()).slice(-3000);
    if (total < DOC_MIN) return null;
    if (!ver) return null;
    if (!/<\/html>/i.test(tail)) return null;
    return ver;
  } catch (e) { return null; }
}
let AP_UPD_READY = false;
async function notifyUpdate() {
  AP_UPD_READY = true;
  try {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    all.forEach(c => { try { c.postMessage({ type: 'ap-update-ready' }); } catch (e) {} });
  } catch (e) {}
}

/* ---------------------------------------------------------------------
   معالج المستند — المخزَّن أولًا مع تحديث فى الخلفية
   لا يمكن لأى مسار فيه أن ينتهى بخطأ شبكة خام.
   --------------------------------------------------------------------- */
async function handleDoc(evt, req) {
  /* v61.57: أى تحميل جديد للصفحة بيصفّر علم «فيه تحديث». من غيره كان
     العلم يفضل مرفوع بعد ما التحديث يتركّب فعلًا، فيرجع الشريط يظهر
     للمستخدم وهو أصلًا على آخر نسخة. */
  AP_UPD_READY = false;

  /* ١ — النسخة المحفوظة، بشرط إنها كاملة.
     لو ناقصة (تحميل اتقطع فى نصّه واتحفظ) بتتمسح هنا، فالجهاز بيصلّح
     نفسه من غير أى تدخل من المستخدم. */
  let cached = null, cachedVer = null;
  try {
    cached = await cacheMatch(DOC, DOC_KEY);
    if (cached) {
      cachedVer = await docCheckStream(cached.clone());   /* v61.97: بالدفعات */
      if (!cachedVer) {
        /* v61.99: مابنمسحهاش. بنتجاهلها بس ونجيب من الشبكة — ولو الشبكة
           فشلت، نسخة قديمة أحسن من ولا حاجة. المسح هو اللى كان بيخلّى
           الجهاز يقع ويفضل واقع. */
        cached = null;
      }
    }
  } catch (e) { cached = null; cachedVer = null; }

  /* ٢ — النسخة اللى على السيرفر.
     v61.97: مابقناش نحمّل الملف كله فى الذاكرة قبل ما نرجّع حاجة.
     قبل كده كنا بنعمل res.text() على ٣.٥ ميجا، نتحقق منها، نبنى منها
     ردًا جديدًا، وبعدين نعرض — يعنى المستخدم قاعد مستنى من غير ما
     يشوف أى حاجة، وتلات نسخ من الملف فى ذاكرة الجهاز فى نفس اللحظة.
     أندرويد كان بيبلعها، والآيفون لأ: سفارى عندها سقف ذاكرة للصفحة
     وبتقتل الـSW لو طوّل، فالتنقّل كان بيفضل بلا رد وتطلع رسالة
     «السيرفر وقف يرد».
     دلوقتى بنرجّع رد الشبكة زى ما هو — المتصفح بيبدأ يرسم وهو بينزّل —
     وبناخد نسخة تانية (clone) نتحقق منها ونخزّنها ورا فى الخلفية. */
  let net;
  try {
    /* v61.98: no-cache — سؤال إجبارى للسيرفر مش للمخزن.
       قبل كده كان طلبًا عاديًا، وكلاودفلير بيحط مدة صلاحية على ملف
       النظام، فالمتصفح كان بيرد على سؤال «فيه نسخة جديدة؟» من مخزنه
       هو من غير ما يسأل السيرفر — فالتطبيق يقارن النسخة القديمة
       بنفسها ويقول مفيش تحديث، ويفضل الجهاز عالق على نسخة قديمة لحد
       ما الصلاحية تخلص. ده اللى خلّى الموبايل ياخد v61.97 والكمبيوتر
       يفضل على v61.96 مهما عمل ريفريش.
       no-cache مش بيمنع المخزن — بيخلّى المتصفح يتأكد من السيرفر
       الأول. لو مفيش جديد السيرفر بيرد «زى ما هى» (304) من غير ما
       ينزّل بايت، فمفيش أى تكلفة. */
    net = fetch(DOC_URL, { cache: 'no-cache' }).then(res => {
      if (!res || !res.ok) return null;
      /* v61.99: نسخة واحدة بس. قبل كده كنا بناخد نسختين ونسيب الأصل
         ماشى للمتصفح — يعنى تلات قُرّاء على نفس المجرى فى نفس الوقت
         لملف ٣.٥ ميجا. المتصفح بيضطر يخزّن الفرق بينهم فى الذاكرة،
         ولو الذاكرة ضاقت أو النظام اتقفل، المجرى الماشى للمتصفح نفسه
         بيقع فى نصّه — فالصفحة تطلع بيضا من المتصفح، مش شاشتنا.
         ودى بالظبط اللى كانت بتحصل ساعة تثبيت الأيقونة، لأن التثبيت
         والفتح بيشتغلوا مع بعض فالذاكرة بتبقى مضغوطة. */
      const copy = res.clone();
      const done = (async () => {
        try {
          return await docStageAndPromote(copy);
        } catch (e) { return null; }
      })();
      return { resp: res, ver: done };   /* ver وعد — مش قيمة جاهزة */
    }).catch(() => null);
  } catch (e) { net = Promise.resolve(null); }

  /* ٣ — عندنا نسخة محفوظة سليمة: نعرضها فورًا ونقارن فى الخلفية */
  if (cached) {
    try {
      evt.waitUntil((async () => {
        const r = await net;
        if (!r) return;                          /* مفيش شبكة */
        const ver = await r.ver;                 /* بيخلص بعد ما ينزّل ورا */
        if (!ver) return;                        /* الرد ناقص — مانعملش حاجة */
        if (ver !== cachedVer) notifyUpdate(); else AP_UPD_READY = false;
      })());
    } catch (e) {}
    DOC_FAILS = 0;
    return clean(cached);
  }

  /* ٤ — مفيش محفوظة: دى الحالة اللى كانت بتعلّق الآيفون.
     v61.97: بنستنى أول رد من الشبكة بمهلة، ونرجّعه فورًا من غير ما
     ننتظر الملف يكمل — المتصفح بيرسم وهو بينزّل. التحقق والتخزين
     ماشيين ورا فى الخلفية، ولو طلع ناقص مابيتخزّنش. ولو مفيش رد
     خالص خلال المهلة بنطلّع شاشتنا اللى فيها زرار إعادة، بدل ما
     نسيب التنقّل معلّق لحد ما المتصفح يقطعه برسالته هو. */
  let r = null;
  try {
    r = await Promise.race([
      net,
      new Promise(res => setTimeout(() => res(null), DOC_NET_TIMEOUT))
    ]);
  } catch (e) { r = null; }

  if (r && r.resp) {
    try { evt.waitUntil(Promise.resolve(r.ver).catch(() => null)); } catch (e) {}
    DOC_FAILS = 0;
    return clean(r.resp);
  }

  /* v62.03: صمّام أمان.
     لو وصلنا هنا يبقى مافيش نسخة محفوظة ومافيش شبكة. لو ده حصل تلات
     مرات ورا بعض، يبقى نظام التخزين ده نفسه هو المشكلة — ساعتها
     بيشيل نفسه وبيمسح مخزنه، فالفتحة الجاية بتروح للسيرفر مباشرة
     من غير أى وسيط. كده مستحيل جهاز يفضل عالق لحد ما حد يتدخّل. */
  DOC_FAILS++;
  if (DOC_FAILS >= 3) {
    try {
      const ks = await caches.keys();
      await Promise.all(ks.map(k => caches.delete(k)));
      await self.registration.unregister();
    } catch (e) {}
  }
  return offlinePage();
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;

  let url;
  try { url = new URL(req.url); } catch (err) { return; }
  // لا نتدخّل فى نداءات Firebase أو أى نطاق خارجى
  if (url.origin !== self.location.origin) return;

  const path = url.pathname;

  /* صفحة الإصلاح: الشبكة أولًا دايمًا (فما ينفعش مخزَّن بايظ يحبسها)،
     ومخزَّنها احتياطى لو مفيش نت — عشان تشتغل فى كل الحالات.
     v61.60: قبل كده كانت بتعدّى من غير أى معالجة، فما كانتش تفتح
     أصلًا من غير إنترنت. */
  /* v62.03: صفحة الإنقاذ fix.html مابنلمسهاش خالص — مفيش respondWith
     ولا تخزين ولا أى تدخّل. المتصفح بيجيبها من السيرفر مباشرة مهما
     كان نظام التخزين ده بايظ أو قديم. دى الباب اللى مايتقفلش. */
  if (/\/fix\.html$/.test(path)) return;
  /* v62.26: ملف رقم النسخة — من السيرفر دايمًا، عمره ما يتخزّن */
  if (/\/version\.json$/.test(path)) return;

  /* v62.24: شاشة العرض /showroom/ تطبيق مستقل — مابنلمسهاش. من غير ده
     كان التنقّل لـ /showroom/ بيعتبر «مستند» ويرجّع النظام نفسه من المخزن. */
  if (/^\/showroom(\/|$)/.test(path)) return;

  if (/\/reset\.html$/.test(path)) {
    e.respondWith((async () => {
      try {
        const r = await fetch(req);
        if (r && r.ok) { cachePut(CACHE, req, clean(r.clone())); return clean(r); }
      } catch (err) {}
      const hit = await cacheMatch(CACHE, req);
      return clean(hit) || offlinePage();
    })());
    return;
  }

  /* v61.55: «مستند» = الجذر أو index.html أو تنقّل لمسار بلا امتداد.
     قبل كده كان أى تنقّل مهما كان مساره بيرجّع index.html من المخزن. */
  const isDoc = path === '/' || path.slice(-1) === '/' ||
                /\/index\.html$/.test(path) ||
                (req.mode === 'navigate' && !/\.[a-zA-Z0-9]{1,6}$/.test(path));

  /* v61.99: شبكة أمان. قبل كده لو معالج المستند وقع لأى سبب، الوعد
     كان بيرجع فاشل من غير ما حد يمسكه — فالمتصفح يطلّع صفحته البيضا
     بتاعته. دلوقتى أى سقوط بنمسكه ونحاول الشبكة مباشرة، ولو هى كمان
     فشلت بنطلّع شاشتنا اللى فيها زرار إعادة. المستخدم مايشوفش صفحة
     بيضا من المتصفح أبدًا مهما حصل. */
  if (isDoc) {
    e.respondWith(
      handleDoc(e, req).catch(async () => {
        try { const r = await fetch(DOC_URL, { cache: 'no-cache' }); if (r && r.ok) return clean(r); } catch (err2) {}
        try { const hit = await cacheMatch(DOC, DOC_KEY); if (hit) return clean(hit); } catch (err3) {}
        return offlinePage();
      })
    );
    return;
  }

  // ملف المخططات: مخزن مستقل يعيش عبر التحديثات
  /* الأدوات: الشبكة الأول وبعدين المخزن (stale-while-revalidate) */
  if (/tools\.js$/.test(path)) {
    e.respondWith((async () => {
      const key = './tools.js';
      try {
        const res = await fetch(req, { cache: 'no-cache' });
        if (res && res.ok) { cachePut(TOOLS, key, res.clone()); return res; }
      } catch (err) {}
      const hit = await cacheMatch(TOOLS, key);
      return hit || new Response('', { status: 504, statusText: 'offline' });
    })());
    return;
  }

  const bucket = /plans\.js$/.test(path) ? PLANS
               : (/\.(mp3|m4a|ogg|wav|aac)$/i.test(path) ? AUDIO
               : (/\.(mp4|webm|m4v|mov)$/i.test(path) ? VIDEO : CACHE));

  /* v62.10: المخططات (PDF) بتتحدّث كل ما تتغيّر الوحدات، والمخزّن-أولًا
     كان بيقدّم النسخة القديمة لحد ما رقم النسخة يتغيّر. دلوقتى الشبكة
     أولًا: لو فيه نت بيجيب الجديد ويحدّث المخزّن، ولو مفيش بيرجع للمخزّن
     فيفضل شغّال أوفلاين زى ما هو. */
  if (/\.pdf$/i.test(path)) {
    e.respondWith((async () => {
      try {
        const res = await fetch(req, { cache: 'no-cache' });
        if (res && res.ok) { cachePut(bucket, req, res.clone()); return res; }
      } catch (err) {}
      const hit = await cacheMatch(bucket, req);
      return hit || new Response('', { status: 504, statusText: 'offline' });
    })());
    return;
  }

  // باقى الملفات: المخزّن أولًا — ولا ترجع أبدًا قيمة فارغة
  e.respondWith((async () => {
    const hit = await cacheMatch(bucket, req);
    if (hit) return hit;
    try {
      const res = await fetch(req);
      if (res && res.ok) { cachePut(bucket, req, res.clone()); }
      return res;
    } catch (err) {
      return new Response('', { status: 504, statusText: 'offline' });
    }
  })());
});

/* =====================================================================
   v61.20 — الإشعارات التى تصل والتطبيق مقفول
   الرسالة تأتى من Firebase Cloud Messaging عبر Apps Script، فيعرضها
   المتصفح حتى لو النظام مغلق تمامًا. الضغط عليها يفتح النظام.
   ===================================================================== */
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (err) {
    try { d = { notification: { title: 'Aqua Pearl', body: e.data.text() } }; } catch (e2) { d = {}; }
  }
  const n = d.notification || d.data || {};
  const title = n.title || 'Aqua Pearl ERP';
  const body  = n.body  || '';
  const url   = (d.data && d.data.url) || n.url || './';
  const tag   = (d.data && d.data.tag) || n.tag || 'aqua-pearl';
  e.waitUntil(self.registration.showNotification(title, {
    body: body,
    icon: './icons/icon-192.png',
    badge: './icons/icon-192.png',
    dir: 'rtl',
    lang: 'ar',
    tag: tag,
    renotify: true,
    data: { url: url },
    vibrate: [80, 40, 80]
  }));
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const target = (e.notification.data && e.notification.data.url) || './';
  e.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of all) {
      if (c.url.indexOf(self.registration.scope) === 0 && 'focus' in c) return c.focus();
    }
    if (self.clients.openWindow) return self.clients.openWindow(target);
  })());
});
