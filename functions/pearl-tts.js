/* =====================================================================
   مستر بيرل — الصوت (Cloudflare Pages Function)  ·  v1.0
   العنوان: /pearl-tts  (POST {text})  →  ملف WAV
   صوت راجل عربى طبيعى من جيميناي، بنفس المفتاح (GEMINI_KEY).
   GET /pearl-tts?test=1 — فحص (مابيطلّعش المفتاح)
   ===================================================================== */
const MODELS = env => [env.GEMINI_TTS_MODEL, 'gemini-3.8-flash-tts', 'gemini-3.8-flash-lite-tts', 'gemini-3.1-flash-tts-preview', 'gemini-2.5-flash-preview-tts'].filter(Boolean);
const VOICE = env => env.GEMINI_VOICE || 'Charon';   /* صوت رجالى هادى وواضح */

function b64ToBytes(b64) { const bin = atob(b64); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; }
function wavWrap(pcm, rate) {
  const h = new ArrayBuffer(44), v = new DataView(h), w = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  w(0, 'RIFF'); v.setUint32(4, 36 + pcm.length, true); w(8, 'WAVE'); w(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, pcm.length, true);
  const out = new Uint8Array(44 + pcm.length); out.set(new Uint8Array(h), 0); out.set(pcm, 44); return out;
}
async function tts(env, text, trace) {
  const prompt = 'اقرأ الكلام ده بصوت راجل مصرى، بنبرة ودودة ومتحمسة وطبيعية زى موظف استقبال مبتسم، ومتقراش الجملة دى نفسها:\n' + text;
  const voice = VOICE(env);
  const configs = [{ voiceConfig: { voice } }, { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } } }];
  for (const model of MODELS(env)) {
    for (const sc of configs) {
      const url = 'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent';
      let r;
      try {
        r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': env.GEMINI_KEY },
          body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig: { responseModalities: ['AUDIO'], speechConfig: sc } }) });
      } catch (e) { trace && trace.push({ model, status: 'network' }); continue; }
      if (!r.ok) {
        let msg = ''; try { const j = await r.json(); msg = (j.error && (j.error.status + ' ' + j.error.message)) || ''; } catch (e) {}
        trace && trace.push({ model, cfg: sc.voiceConfig.voice ? 'voice' : 'prebuilt', status: r.status, msg: msg.slice(0, 160) });
        if (r.status === 404) break;
        continue;
      }
      const j = await r.json();
      const part = (((j.candidates || [])[0] || {}).content || {}).parts?.find(p => p.inlineData || p.inline_data);
      const d = part && (part.inlineData || part.inline_data);
      if (!d || !d.data) { trace && trace.push({ model, status: 'no-audio' }); continue; }
      const mt = String(d.mimeType || d.mime_type || '');
      let bytes = b64ToBytes(d.data);
      if (!/wav/i.test(mt) && !(bytes[0] === 0x52 && bytes[1] === 0x49)) {   /* PCM خام → WAV */
        const m = mt.match(/rate=(\d+)/); bytes = wavWrap(bytes, m ? +m[1] : 24000);
      }
      trace && trace.push({ model, status: 200, mime: mt, bytes: bytes.length });
      return bytes;
    }
  }
  return null;
}
export async function onRequestPost({ request, env }) {
  try {
    if (!env.GEMINI_KEY) return new Response('no-key', { status: 503 });
    const b = await request.json().catch(() => ({}));
    const text = String(b.text || '').replace(/\s+/g, ' ').trim().slice(0, 700);
    if (!text) return new Response('empty', { status: 400 });
    const wav = await tts(env, text);
    if (!wav) return new Response('tts-fail', { status: 502 });
    return new Response(wav, { headers: { 'content-type': 'audio/wav', 'cache-control': 'no-store' } });
  } catch (e) { return new Response('fail', { status: 500 }); }
}
export async function onRequestGet({ request, env }) {
  const u = new URL(request.url);
  if (!u.searchParams.has('test')) return new Response('Mr. Pearl voice v1.0');
  const trace = []; const out = { hasKey: !!env.GEMINI_KEY, voice: VOICE(env), trace };
  if (env.GEMINI_KEY) out.ok = !!(await tts(env, 'أهلاً بيك فى أكوا بيرل سيتى!', trace));
  return new Response(JSON.stringify(out, null, 1), { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
}
