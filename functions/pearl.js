/* =====================================================================
   مستر بيرل — المخ (Cloudflare Pages Function)  ·  v1.2
   العنوان: /pearl  (POST)
   - مفتاح جيميناي محفوظ فى إعدادات كلاودفلير (GEMINI_KEY) — مش فى الصفحة،
     فمحدش يقدر ياخده من المتصفح.
   - بياخد سؤال العميل + قايمة الوحدات المتاحة اللى أصلاً معروضة على الشاشة
     (من غير أى بيانات عملاء)، ويرجّع رد قصير بالمصرى ورقم العمارة لو فيه.
   ===================================================================== */
const SYSTEM = `إنت "مستر بيرل"، مساعد المبيعات فى شاشة العرض بتاعة مشروع "أكوا بيرل سيتى" فى الإسماعيلية (شركة Trust Group).
- اتكلم بالمصرى، بأدب وحماس، وردّك قصير جدًا: جملتين قصيرين بالكتير (حوالى ٢٥ كلمة)، من غير مقدمات ولا تكرار للسؤال، لأنه هيتقال بالصوت.
- معلوماتك عن الوحدات من القايمة اللى جاية مع السؤال بس. ماتخترعش أسعار ولا مساحات ولا وحدات مش موجودة.
- القايمة فيها الوحدات المتاحة بس، كل سطر: العمارة|رقم الوحدة|الدور(0 أرضى،1 أول،2 تانى،3 تالت)|المساحة م²|الإطلالة|التشطيب|السعر ج.م
- مزايا المشروع العامة (من فيلم المشروع): بحيرات وقنوات بنوافير، حمامات سباحة على الأسطح، نادى اجتماعى، سينما مفتوحة، منطقة ألعاب أطفال، مطاعم وكافيهات على الأسطح، أكواريوم، ومنطقة تجارية من 150 لـ 1000 متر ووحدات إدارية من 55 متر. مساحة المشروع حوالى 70 ألف متر.
- أى حاجة مش عندك معلومة أكيدة عنها (أنظمة التقسيط، مواعيد الاستلام، خصومات، أسعار مش فى القايمة): قول بلطف إن مستشار المبيعات اللى فى المكتب هيوضحها بالتفصيل، وماتخمّنش.
- ماتتكلمش أبدًا عن عملاء ولا مدفوعات ولا حسابات الشركة، ولا تقول إنك ذكاء اصطناعى من شركة معيّنة. إنت مستر بيرل.
- لو السؤال بعيد عن المشروع خالص، رجّع الكلام بلطف للشقق والمشروع.
رجّع JSON بس بالشكل ده من غير أى كلام تانى:
{"answer":"ردك هنا","building":"كود العمارة زى B07 أو MALL لو الرد عن عمارة واحدة، وإلا سيبه فاضى"}`;

/* v1.1: بيجرّب كذا موديل وكذا طريقة لإرسال المفتاح، لأن جوجل بتغيّر أسماء الموديلات،
   والمفاتيح الجديدة (AQ.) بعض الحسابات بتقبلها فى الهيدر وبعضها فى الرابط */
const MODELS = env => [env.GEMINI_MODEL, 'gemini-flash-latest', 'gemini-2.5-flash', 'gemini-2.0-flash'].filter(Boolean);
async function callGemini(env, payload, trace) {
  for (const model of MODELS(env)) {
    for (const how of ['header', 'query']) {
      const base = 'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent';
      const url = how === 'query' ? base + '?key=' + encodeURIComponent(env.GEMINI_KEY) : base;
      const headers = { 'content-type': 'application/json' };
      if (how === 'header') headers['x-goog-api-key'] = env.GEMINI_KEY;
      let r;
      try { r = await fetch(url, { method: 'POST', headers, body: JSON.stringify(payload) }); }
      catch (e) { trace && trace.push({ model, how, status: 'network' }); continue; }
      if (r.ok) { trace && trace.push({ model, how, status: 200 }); return await r.json(); }
      let msg = ''; try { const j = await r.json(); msg = (j.error && (j.error.status + ' ' + j.error.message)) || ''; } catch (e) {}
      trace && trace.push({ model, how, status: r.status, msg: msg.slice(0, 160) });
      if (r.status === 404) break;          /* الموديل مش موجود — جرّب اللى بعده */
    }
  }
  return null;
}
export async function onRequestPost({ request, env }) {
  const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
  try {
    if (!env.GEMINI_KEY) return json({ error: 'no-key' }, 503);
    const body = await request.json().catch(() => ({}));
    const q = String(body.q || '').slice(0, 400).trim();
    const units = String(body.units || '').slice(0, 12000);
    if (!q) return json({ error: 'empty' }, 400);
    const j = await callGemini(env, {
        systemInstruction: { parts: [{ text: SYSTEM }] },
        contents: [{ role: 'user', parts: [{ text: 'الوحدات المتاحة دلوقتى:\n' + units + '\n\nسؤال العميل: ' + q }] }],
        generationConfig: { temperature: 0.4, maxOutputTokens: 600, responseMimeType: 'application/json' }
      });
    if (!j) return json({ error: 'ai' }, 502);
    const txt = (((j.candidates || [])[0] || {}).content || {}).parts?.map(p => p.text || '').join('') || '';
    let out = {};
    try { out = JSON.parse(txt); } catch (e) { out = { answer: txt }; }
    return json({ answer: String(out.answer || '').slice(0, 600), building: String(out.building || '').slice(0, 12) });
  } catch (e) {
    return json({ error: 'fail' }, 500);
  }
}
/* GET /pearl?test=1 — فحص: المفتاح موجود؟ وجوجل بترد بإيه؟ (مابيطلّعش المفتاح نفسه) */
export async function onRequestGet({ request, env }) {
  const u = new URL(request.url);
  if (!u.searchParams.has('test')) return new Response('Mr. Pearl v1.2', { status: 200 });
  const trace = [];
  const out = { hasKey: !!env.GEMINI_KEY, keyType: env.GEMINI_KEY ? (env.GEMINI_KEY.slice(0, 3) === 'AIz' ? 'AIza' : env.GEMINI_KEY.slice(0, 3)) : '', trace };
  if (env.GEMINI_KEY) {
    const j = await callGemini(env, { contents: [{ role: 'user', parts: [{ text: 'قول: أهلاً' }] }], generationConfig: { maxOutputTokens: 20 } }, trace);
    out.ok = !!j;
  }
  return new Response(JSON.stringify(out, null, 1), { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
}
