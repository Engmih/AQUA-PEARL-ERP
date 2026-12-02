/* =====================================================================
   مستر بيرل — المخ (Cloudflare Pages Function)  ·  v1.0
   العنوان: /pearl  (POST)
   - مفتاح جيميناي محفوظ فى إعدادات كلاودفلير (GEMINI_KEY) — مش فى الصفحة،
     فمحدش يقدر ياخده من المتصفح.
   - بياخد سؤال العميل + قايمة الوحدات المتاحة اللى أصلاً معروضة على الشاشة
     (من غير أى بيانات عملاء)، ويرجّع رد قصير بالمصرى ورقم العمارة لو فيه.
   ===================================================================== */
const SYSTEM = `إنت "مستر بيرل"، مساعد المبيعات فى شاشة العرض بتاعة مشروع "أكوا بيرل سيتى" فى الإسماعيلية (شركة Trust Group).
- اتكلم بالمصرى، بأدب وحماس، وردّك قصير جدًا: جملتين أو تلاتة بالكتير، لأنه هيتقال بالصوت.
- معلوماتك عن الوحدات من القايمة اللى جاية مع السؤال بس. ماتخترعش أسعار ولا مساحات ولا وحدات مش موجودة.
- القايمة فيها الوحدات المتاحة بس، كل سطر: العمارة|رقم الوحدة|الدور(0 أرضى،1 أول،2 تانى،3 تالت)|المساحة م²|الإطلالة|التشطيب|السعر ج.م
- مزايا المشروع العامة (من فيلم المشروع): بحيرات وقنوات بنوافير، حمامات سباحة على الأسطح، نادى اجتماعى، سينما مفتوحة، منطقة ألعاب أطفال، مطاعم وكافيهات على الأسطح، أكواريوم، ومنطقة تجارية من 150 لـ 1000 متر ووحدات إدارية من 55 متر. مساحة المشروع حوالى 70 ألف متر.
- أى حاجة مش عندك معلومة أكيدة عنها (أنظمة التقسيط، مواعيد الاستلام، خصومات، أسعار مش فى القايمة): قول بلطف إن مستشار المبيعات اللى فى المكتب هيوضحها بالتفصيل، وماتخمّنش.
- ماتتكلمش أبدًا عن عملاء ولا مدفوعات ولا حسابات الشركة، ولا تقول إنك ذكاء اصطناعى من شركة معيّنة. إنت مستر بيرل.
- لو السؤال بعيد عن المشروع خالص، رجّع الكلام بلطف للشقق والمشروع.
رجّع JSON بس بالشكل ده من غير أى كلام تانى:
{"answer":"ردك هنا","building":"كود العمارة زى B07 أو MALL لو الرد عن عمارة واحدة، وإلا سيبه فاضى"}`;

export async function onRequestPost({ request, env }) {
  const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
  try {
    if (!env.GEMINI_KEY) return json({ error: 'no-key' }, 503);
    const body = await request.json().catch(() => ({}));
    const q = String(body.q || '').slice(0, 400).trim();
    const units = String(body.units || '').slice(0, 12000);
    if (!q) return json({ error: 'empty' }, 400);
    const model = env.GEMINI_MODEL || 'gemini-2.5-flash';
    const url = 'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent';
    const r = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-goog-api-key': env.GEMINI_KEY },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM }] },
        contents: [{ role: 'user', parts: [{ text: 'الوحدات المتاحة دلوقتى:\n' + units + '\n\nسؤال العميل: ' + q }] }],
        generationConfig: { temperature: 0.4, maxOutputTokens: 400, responseMimeType: 'application/json' }
      })
    });
    if (!r.ok) return json({ error: 'ai', status: r.status }, 502);
    const j = await r.json();
    const txt = (((j.candidates || [])[0] || {}).content || {}).parts?.map(p => p.text || '').join('') || '';
    let out = {};
    try { out = JSON.parse(txt); } catch (e) { out = { answer: txt }; }
    return json({ answer: String(out.answer || '').slice(0, 600), building: String(out.building || '').slice(0, 12) });
  } catch (e) {
    return json({ error: 'fail' }, 500);
  }
}
/* أى طريقة غير POST */
export async function onRequest() { return new Response('Mr. Pearl', { status: 405 }); }
