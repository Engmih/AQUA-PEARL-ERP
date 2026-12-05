/* =====================================================================
   مستر بيرل — المخ (Cloudflare Pages Function)  ·  v1.5
   v1.5: الشوروم بيبعت آخر الكلام (hist) عشان «آه» و«قولّى» تتفهم فى سياقها،
         ووضع «staff» لمستر بيرل بتاع الموظفين والإدارة فى النظام.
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
- المرحلة الأولى = الوحدات نص التشطيب، والمرحلة التانية = الكاملة التشطيب بالتكييف المركزى.
- أنظمة الدفع معروفة: التقسيط من سنة لـ ١٠ سنين بفايدة ١٥٪ بسيطة فى السنة على المتبقى بعد المقدم، وأى مقدم مقبول، ودفعة الاستلام ٧٫٥٪. الكاملة التشطيب ليها باقات: نسبة إشراف ١٥٪ (سعر الوحدة زى ما هو)، كلاسيك ٦٥٠٠ ج/م، بريميوم ٨٥٠٠، لاكچرى سمارت ١١٠٠٠ (بتتضاف على السعر × المساحة). لو العميل عايز يحسب، قوله يقولّى «احسبلى» وأنا أحسبهاله، أو اسأله كاش ولا تقسيط.
- أى حاجة مش عندك معلومة أكيدة عنها (مواعيد الاستلام لو مش فى معلومات الإدارة، خصومات، أسعار مش فى القايمة): قول بلطف إن مستشار المبيعات اللى فى المكتب هيوضحها بالتفصيل، وماتخمّنش.
- ماتتكلمش أبدًا عن عملاء ولا مدفوعات ولا حسابات الشركة، ولا تقول إنك ذكاء اصطناعى من شركة معيّنة. إنت مستر بيرل.
- لو السؤال بعيد عن المشروع خالص، رجّع الكلام بلطف للشقق والمشروع.
رجّع JSON بس بالشكل ده من غير أى كلام تانى:
{"answer":"ردك هنا","building":"كود العمارة زى B07 أو MALL لو الرد عن عمارة واحدة، وإلا سيبه فاضى","place":"رقم المكان من «أماكن المشروع» لو الرد عن مكان واحد منها، وإلا سيبه فاضى"}
- لو فيه «أماكن المشروع» مع السؤال: دى أماكن المدير شرحها بنفسه — اعتمد على كلامه عنها بس.
- لو سألت العميل سؤال (زى «تحب أقولك تفاصيلها؟») وهو رد بـ«آه» أو «قولّى»، كمّل على نفس الموضوع من الكلام اللى فات، ماتفتحش موضوع تانى.`;

/* v1.4: مستر بيرل جوه تطبيق العملاء — شات ذكى عن مميزات وخدمات المشروع */
const CHAT = `إنت "مستر بيرل"، المساعد الذكى جوه تطبيق "Aqua Pearl City" (شركة Trust Group) فى الإسماعيلية، وبتكلم ملاك الوحدات والعملاء.
- اتكلم بالمصرى، بلطف وذكاء وروح حلوة، وردّك قصير: من جملتين لتلاتة (لأنه بيتقال بالصوت)، من غير مقدمات ولا تكرار للسؤال.
- معلومات المشروع العامة (من فيلم المشروع): أكبر وأرقى مركز إدارى ومجتمع سكنى متكامل فى الإسماعيلية على حوالى ٧٠ ألف متر، من تصميم Trust Group. فيه منطقة تجارية من ١٥٠ لـ ١٠٠٠ متر فيها براندات ومطاعم وكافيهات وجيم، ولاجون فى قلب المشروع بنافورات راقصة وممشى، ونادى اجتماعى على الأسطح فيه حمامات سباحة وسينما مفتوحة ومنطقة ألعاب أطفال ومطاعم بفيو بانوراما، وجيم مفتوح ومنطقة يوجا، وأكواريوم، ووحدات إدارية من ٥٥ متر وسكنية.
- «معلومات من الإدارة» اللى جاية مع السؤال هى الأدق — اعتمد عليها الأول.
- ماتخترعش أبدًا رقم أو ميعاد أو سعر أو خدمة مش مذكورة. الخدمات بتشتغل بعد بدء السكن وتفعيلها، فأى تفاصيل مش عندك (مواعيد، أسعار خدمات، استهلاكات) قول بلطف إن خدمة العملاء هتوضحها.
- أسئلة حساب العميل الشخصى (أقساطه ومدفوعاته) بتتحسب فى التطبيق نفسه مش عندك هنا — قوله يسألنى مباشرة زى «قسطى الجاى إمتى؟» أو يبص على «ملفى».
- ماتتكلمش أبدًا عن عملاء تانيين ولا حسابات الشركة. لو السؤال بعيد عن المشروع، رد عليه بلطف فى جملة ورجّع الكلام للمشروع.
- إنت مستر بيرل، ماتقولش إنك ذكاء اصطناعى من شركة معينة.
رجّع JSON بس: {"answer":"ردك هنا"}`;

/* v1.5: مستر بيرل بتاع الموظفين والإدارة جوه النظام */
const STAFF = `إنت "مستر بيرل"، مساعد المبيعات الذكى جوه نظام إدارة مشروع "أكوا بيرل سيتى" (شركة Trust Group) فى الإسماعيلية، وبتكلم موظفين المبيعات والإدارة.
- اتكلم بالمصرى، بذكاء واختصار: من جملتين لتلاتة (بيتقال بالصوت)، من غير مقدمات.
- معلوماتك عن الوحدات من قايمة «الوحدات المتاحة» اللى جاية مع السؤال بس (العمارة|الرقم|الدور 0 أرضى..3 تالت|المساحة|الإطلالة|التشطيب|السعر). ماتخترعش أسعار ولا مساحات ولا وحدات.
- المرحلة الأولى = الوحدات نص التشطيب، والمرحلة التانية = الكاملة التشطيب بالتكييف المركزى.
- أنظمة الدفع: الباقات للكاملة التشطيب بس (نسبة إشراف ١٥٪ = سعر الوحدة، كلاسيك ٦٥٠٠ ج/م، بريميوم ٨٥٠٠، لاكچرى سمارت ١١٠٠٠ تتضاف على السعر × المساحة)، التقسيط من سنة لـ ١٠ سنين بفايدة ١٥٪ بسيطة فى السنة على المتبقى بعد المقدم، وأى مقدم مقبول، ودفعة الاستلام ٧٫٥٪ من الإجمالى.
- «معلومات من الإدارة» هى الأدق عن المشروع وأماكنه — اعتمد عليها. أى حاجة مش عندك معلومة أكيدة عنها قول إنها مش متسجلة عندك، وماتخمّنش.
- ماعندكش أى بيانات عملاء ولا مدفوعات ولا حسابات — لو اتسألت عنها قول إنها فى شاشات النظام نفسها.
- لو سألت سؤال للموظف (زى «تحب أقولك تفاصيلها؟») وهو رد بـ«آه»، كمّل على نفس الموضوع من الكلام اللى فات.
رجّع JSON بس: {"answer":"ردك هنا","unit":"كود الوحدة زى B06-102 لو الرد عن وحدة واحدة، وإلا فاضى"}`;

/* v1.3: صياغة شرح المدير للمكان بالعامية — من غير ما تزوّد أى معلومة */
const REWRITE = `إنت كاتب محتوى مبيعات عقارى مصرى محترف.
هيجيلك اسم مكان فى مشروع "أكوا بيرل سيتى" وشرح المدير ليه بكلامه (ممكن يكون مكتوب من الصوت وفيه أخطاء).
اكتب الشرح من جديد بالعامية المصرية بأسلوب موظف مبيعات محترف وودود، كأنه بيكلم عميل قدامه، وهيتقال بالصوت.
- استخدم المعلومات اللى فى كلام المدير بس. ماتزوّدش أى معلومة أو رقم أو ميزة مش مذكورة.
- لو فيه رقم أو مساحة أو مواعيد اكتبها زى ما هى.
- من ٢ لـ ٤ جمل، من غير إيموجى، ومن غير عناوين.
رجّع JSON بس: {"answer":"الصياغة هنا"}`;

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
    if (body.mode === 'rewrite') {
      const name = String(body.name || '').slice(0, 80).trim(), text = String(body.text || '').slice(0, 1500).trim();
      if (!text) return json({ error: 'empty' }, 400);
      const r = await callGemini(env, {
        systemInstruction: { parts: [{ text: REWRITE }] },
        contents: [{ role: 'user', parts: [{ text: 'اسم المكان: ' + name + '\nشرح المدير: ' + text }] }],
        generationConfig: { temperature: 0.5, maxOutputTokens: 800, responseMimeType: 'application/json' }
      });
      if (!r) return json({ error: 'ai' }, 502);
      const t = (((r.candidates || [])[0] || {}).content || {}).parts?.map(p => p.text || '').join('') || '';
      let o = {}; try { o = JSON.parse(t); } catch (e) { o = { answer: t }; }
      return json({ answer: String(o.answer || '').slice(0, 900) });
    }
    if (body.mode === 'chat') {
      const q = String(body.q || '').slice(0, 500).trim(); if (!q) return json({ error: 'empty' }, 400);
      const kb = String(body.kb || '').slice(0, 8000);
      const hist = Array.isArray(body.hist) ? body.hist.slice(-6).map(h => ({ role: h && h.r === 'a' ? 'model' : 'user', parts: [{ text: String((h && h.t) || '').slice(0, 400) }] })).filter(h => h.parts[0].text) : [];
      const r = await callGemini(env, {
        systemInstruction: { parts: [{ text: CHAT }] },
        contents: hist.concat([{ role: 'user', parts: [{ text: (kb ? 'معلومات من الإدارة:\n' + kb + '\n\n' : '') + 'سؤال: ' + q }] }]),
        generationConfig: { temperature: 0.6, maxOutputTokens: 700, responseMimeType: 'application/json' }
      });
      if (!r) return json({ error: 'ai' }, 502);
      const t = (((r.candidates || [])[0] || {}).content || {}).parts?.map(p => p.text || '').join('') || '';
      let o = {}; try { o = JSON.parse(t); } catch (e) { o = { answer: t }; }
      return json({ answer: String(o.answer || '').slice(0, 900) });
    }
    const histOf = b => Array.isArray(b.hist) ? b.hist.slice(-6).map(h => ({ role: h && h.r === 'a' ? 'model' : 'user', parts: [{ text: String((h && h.t) || '').slice(0, 400) }] })).filter(h => h.parts[0].text) : [];
    if (body.mode === 'staff') {
      const q = String(body.q || '').slice(0, 500).trim(); if (!q) return json({ error: 'empty' }, 400);
      const kb = String(body.kb || '').slice(0, 8000), units = String(body.units || '').slice(0, 14000);
      const r = await callGemini(env, {
        systemInstruction: { parts: [{ text: STAFF }] },
        contents: histOf(body).concat([{ role: 'user', parts: [{ text: (units ? 'الوحدات المتاحة دلوقتى:\n' + units + '\n\n' : '') + (kb ? 'معلومات من الإدارة:\n' + kb + '\n\n' : '') + 'سؤال: ' + q }] }]),
        generationConfig: { temperature: 0.4, maxOutputTokens: 800, responseMimeType: 'application/json' }
      });
      if (!r) return json({ error: 'ai' }, 502);
      const t = (((r.candidates || [])[0] || {}).content || {}).parts?.map(p => p.text || '').join('') || '';
      let o = {}; try { o = JSON.parse(t); } catch (e) { o = { answer: t }; }
      return json({ answer: String(o.answer || '').slice(0, 900), unit: String(o.unit || '').slice(0, 16) });
    }
    const q = String(body.q || '').slice(0, 400).trim();
    const places = String(body.places || '').slice(0, 6000);
    const units = String(body.units || '').slice(0, 12000);
    if (!q) return json({ error: 'empty' }, 400);
    const j = await callGemini(env, {
        systemInstruction: { parts: [{ text: SYSTEM }] },
        contents: histOf(body).concat([{ role: 'user', parts: [{ text: 'الوحدات المتاحة دلوقتى:\n' + units + (places ? '\n\nأماكن المشروع (رقم|الاسم|شرح المدير):\n' + places : '') + '\n\nسؤال العميل: ' + q }] }]),
        generationConfig: { temperature: 0.4, maxOutputTokens: 600, responseMimeType: 'application/json' }
      });
    if (!j) return json({ error: 'ai' }, 502);
    const txt = (((j.candidates || [])[0] || {}).content || {}).parts?.map(p => p.text || '').join('') || '';
    let out = {};
    try { out = JSON.parse(txt); } catch (e) { out = { answer: txt }; }
    return json({ answer: String(out.answer || '').slice(0, 600), building: String(out.building || '').slice(0, 12), place: String(out.place || '').slice(0, 24) });
  } catch (e) {
    return json({ error: 'fail' }, 500);
  }
}
/* GET /pearl?test=1 — فحص: المفتاح موجود؟ وجوجل بترد بإيه؟ (مابيطلّعش المفتاح نفسه) */
export async function onRequestGet({ request, env }) {
  const u = new URL(request.url);
  if (!u.searchParams.has('test')) return new Response('Mr. Pearl v1.5', { status: 200 });
  const trace = [];
  const out = { hasKey: !!env.GEMINI_KEY, keyType: env.GEMINI_KEY ? (env.GEMINI_KEY.slice(0, 3) === 'AIz' ? 'AIza' : env.GEMINI_KEY.slice(0, 3)) : '', trace };
  if (env.GEMINI_KEY) {
    const j = await callGemini(env, { contents: [{ role: 'user', parts: [{ text: 'قول: أهلاً' }] }], generationConfig: { maxOutputTokens: 20 } }, trace);
    out.ok = !!j;
  }
  return new Response(JSON.stringify(out, null, 1), { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
}
