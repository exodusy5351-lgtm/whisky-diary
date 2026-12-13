// 위스키 다이어리 라벨 인식 Worker (Cloudflare Workers AI)
// 앱이 라벨 사진을 보내면 AI가 라벨 글자를 읽어 JSON으로 돌려줌. 사진은 저장하지 않음.
// 필요한 설정 (Cloudflare 대시보드에서):
//   바인딩  AI      → Workers AI
//   바인딩  LIMITS  → KV 네임스페이스 (하루 사용 횟수 세기)
//   비밀값  CLUB_KEY → 취미반 비밀번호
//   (선택) 변수 PER_DAY 1인당 하루 횟수 (기본 20), TOTAL_DAY 전체 하루 횟수 (기본 200), ORIGINS 허용 주소 (쉼표 구분)
const MODEL = '@cf/meta/llama-3.2-11b-vision-instruct';
const DEFAULT_ORIGINS = 'https://exodusy5351-lgtm.github.io';
const MAX_IMAGE = 2_000_000; // base64 글자 수 (약 1.5MB 사진)

const PROMPT = `You are reading the label of a whisky bottle or box in this photo.
Reply with ONE JSON object only, no other words. Use null for anything you cannot read on the label. Do not guess.
{"name_en": the product name exactly as printed (brand + expression, e.g. "Glenfiddich 12 Year Old Special Reserve"),
 "brand": brand or distillery name as printed,
 "age": age statement in years as a number (null if none),
 "abv": alcohol % as a number,
 "volume": bottle size in ml as a number,
 "cask": cask words printed on the label (e.g. "Sherry Oak", "Double Cask"),
 "cask_strength": true if the label says cask strength,
 "edition": edition or batch printed (e.g. "15.1"),
 "words": up to 12 other distinct words printed on the label,
 "fill_percent": how full the bottle looks, judged from the liquid line through the glass, as a percent number (100 = full or sealed, 50 = half, 25 = a quarter). Use null if you cannot see the liquid (dark or opaque glass, a box, or only the label in view)}`;

const kstDate = (now = Date.now()) => new Date(now + 9 * 3600e3).toISOString().slice(0, 10);

function corsHeaders(origin, env) {
  const ok = (env.ORIGINS || DEFAULT_ORIGINS).split(',').map(s => s.trim()).includes(origin);
  return ok ? {'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, X-Club-Key', 'Access-Control-Max-Age': '86400', Vary: 'Origin'} : null;
}
const json = (obj, status, headers) => new Response(JSON.stringify(obj), {status, headers: {'Content-Type': 'application/json; charset=utf-8', ...headers}});

function parseLabel(r) {
  if (r && typeof r.response === 'object' && r.response) return r.response;
  const t = String(r?.response ?? r ?? '').replace(/```(?:json)?/g, ''), a = t.indexOf('{'), b = t.lastIndexOf('}');
  if (a < 0 || b < a) return null;
  try { return JSON.parse(t.slice(a, b + 1)); } catch { return null; }
}
// 남은 양: 25% 단위로 맞춤 (0.5처럼 비율로 답하면 퍼센트로 바꿈), 못 봤으면 null
function fillPct(v) {
  v = +v;
  if (v == null || !isFinite(v) || v <= 0 || v > 100) return null;
  if (v <= 1) v *= 100;
  return Math.max(25, Math.min(100, Math.round(v / 25) * 25));
}
function cleanLabel(o) {
  const s = (v, n = 120) => v == null || v === '' ? null : String(v).slice(0, n);
  const num = v => v == null || v === '' || !isFinite(+v) ? null : +v;
  return {name_en: s(o.name_en), brand: s(o.brand, 60), age: num(o.age), abv: num(o.abv), volume: num(o.volume),
    cask: s(o.cask, 80), cask_strength: o.cask_strength === true, edition: s(o.edition, 30),
    words: Array.isArray(o.words) ? o.words.slice(0, 12).map(w => String(w).slice(0, 40)) : [], fill_percent: fillPct(o.fill_percent)};
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url), origin = req.headers.get('Origin') || '';
    // 관리자 1회: Meta 모델 사용 조건 동의 (승현님이 직접 주소를 열어야 함)
    if (req.method === 'GET' && url.pathname === '/agree') {
      if (!env.CLUB_KEY || url.searchParams.get('key') !== env.CLUB_KEY) return json({error: '비밀번호가 맞지 않아요'}, 401);
      try {
        const r = await env.AI.run(MODEL, {prompt: 'agree'});
        return json({ok: true, model: MODEL, answer: r?.response ?? null}, 200);
      } catch (e) {
        return json({error: 'AI 호출 실패', detail: String(e?.message || e).slice(0, 300)}, 500);
      }
    }
    const cors = corsHeaders(origin, env);
    if (!cors) return json({error: '허용되지 않은 주소에서 온 요청이에요'}, 403);
    if (req.method === 'OPTIONS') return new Response(null, {status: 204, headers: cors});
    if (req.method !== 'POST') return json({error: 'POST만 받아요'}, 405, cors);
    if (!env.CLUB_KEY || req.headers.get('X-Club-Key') !== env.CLUB_KEY) return json({error: '취미반 비밀번호가 맞지 않아요'}, 401, cors);

    let body; try { body = await req.json(); } catch { return json({error: '요청을 읽지 못했어요'}, 400, cors); }
    const image = String(body?.image || ''), device = String(body?.device || '');
    if (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(image) || image.length > MAX_IMAGE) return json({error: '사진 형식이 맞지 않아요'}, 400, cors);
    if (!/^[A-Za-z0-9-]{8,64}$/.test(device)) return json({error: '기기 정보가 없어요'}, 400, cors);

    // 하루 사용 횟수 (한국 날짜 기준, KV에 이틀 보관)
    const day = kstDate(), per = +env.PER_DAY || 20, total = +env.TOTAL_DAY || 200;
    const kDev = `d:${day}:${device}`, kAll = `t:${day}`;
    const [usedDev, usedAll] = (await Promise.all([env.LIMITS.get(kDev), env.LIMITS.get(kAll)])).map(v => +v || 0);
    if (usedDev >= per) return json({error: `오늘 쓸 수 있는 ${per}번을 다 썼어요. 내일 다시 해 주세요.`, left: 0}, 429, cors);
    if (usedAll >= total) return json({error: '오늘 취미반 전체 사용량이 다 찼어요. 내일 다시 해 주세요.', left: 0}, 429, cors);
    // AI를 부르기 전에 먼저 셈 (실패해도 무료 한도는 쓰이므로)
    await Promise.all([env.LIMITS.put(kDev, String(usedDev + 1), {expirationTtl: 172800}), env.LIMITS.put(kAll, String(usedAll + 1), {expirationTtl: 172800})]);

    let r;
    try {
      r = await env.AI.run(MODEL, {messages: [{role: 'user', content: PROMPT}], image, max_tokens: 450, temperature: 0});
    } catch (e) {
      const m = String(e?.message || e);
      if (/agree|licen|5016/i.test(m)) return json({error: '관리자가 아직 AI 모델 사용 동의를 하지 않았어요.'}, 503, cors);
      if (/neuron|quota|limit|4006/i.test(m)) return json({error: '오늘 무료 AI 사용량이 다 찼어요. 내일 다시 해 주세요.'}, 429, cors);
      return json({error: 'AI가 사진을 읽지 못했어요.'}, 502, cors);
    }
    const o = parseLabel(r);
    if (!o) return json({error: '라벨을 읽지 못했어요. 라벨이 잘 보이게 다시 찍어 주세요.', usage: r?.usage || null}, 422, cors);
    return json({label: cleanLabel(o), usage: r?.usage || null, left: Math.max(0, per - usedDev - 1), model: MODEL}, 200, cors);
  },
};
