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
// 말로 쓴 기록 정리(/note)에 쓰는 글 모델. 변수 NOTE_MODEL로 바꿀 수 있음
const NOTE_MODEL = '@cf/meta/llama-3.3-70b-instruct-fp8-fast';
const NOTE_PROMPT = `너는 위스키 다이어리 앱의 기록 도우미야. 사용자가 그날 마신 위스키에 대해 말한 문장을 앱의 칸에 맞게 나눠.
규칙:
- 사용자가 실제로 말한 것만 옮겨. 말하지 않은 맛, 사람, 장소, 음식, 점수를 지어내지 마. 모르면 빈 값("" 또는 [] 또는 null).
- drinks: 마신 술마다 하나. bottle에는 아래 "내 바틀 목록"에 같은 술이 있으면 목록의 이름을 글자 그대로, 없으면 null. name에는 사용자가 부른 이름.
- nose(향)·palate(맛)·finish(여운): 사용자가 말한 느낌을 짧은 한국어 낱말로 (예: "바닐라", "스모키", "건포도", "후추"). "달달하다"는 palate에 "달콤", "끝에 스모키"는 finish에 "스모키"처럼. 향인지 맛인지 애매하면 palate.
- note: 그 술에 대해 사용자가 말한 느낌을 자연스러운 한국어 한 줄로 다듬어 (새 내용 추가 금지).
- score: 사용자가 점수를 숫자로 말했을 때만 (100점 만점, 10점 만점이면 10을 곱해). 아니면 null.
- glasses: 몇 잔이라고 말했을 때만 숫자, 아니면 null.
- people: 함께한 사람(혼자면 "혼자"), place: 장소, food: 같이 먹은 음식·안주를 쉼표로, memo: 술 맛이 아닌 그날 이야기.
JSON 하나로만 답해.`;
const NOTE_SCHEMA = {type: 'object', properties: {
  place: {type: 'string'}, people: {type: 'string'}, food: {type: 'string'}, memo: {type: 'string'},
  drinks: {type: 'array', items: {type: 'object', properties: {
    name: {type: 'string'}, bottle: {type: ['string', 'null']}, score: {type: ['number', 'null']}, glasses: {type: ['number', 'null']},
    nose: {type: 'array', items: {type: 'string'}}, palate: {type: 'array', items: {type: 'string'}}, finish: {type: 'array', items: {type: 'string'}},
    note: {type: 'string'}}, required: ['name']}}}, required: ['drinks']};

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
  const t = String(r?.response ?? r?.choices?.[0]?.message?.content ?? r ?? '').replace(/```(?:json)?/g, ''), a = t.indexOf('{'), b = t.lastIndexOf('}');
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

// 말로 쓴 기록 정리 결과를 앱이 쓰기 좋게 다듬음 (길이 제한, 낱말 목록, 점수 범위)
function cleanNote(o, bottles) {
  const s = (v, n = 200) => typeof v === 'string' ? v.trim().slice(0, n) : '';
  const words = v => (Array.isArray(v) ? v : typeof v === 'string' ? v.split(/[,·/]/) : []).map(w => s(w, 30)).filter(Boolean).slice(0, 8);
  const num = (v, lo, hi) => v == null || v === '' || !isFinite(+v) ? null : Math.max(lo, Math.min(hi, +v));
  const drinks = (Array.isArray(o.drinks) ? o.drinks : []).slice(0, 10).map(d => ({
    name: s(d?.name, 80), bottle: bottles.includes(d?.bottle) ? d.bottle : null, score: num(d?.score, 0, 100), glasses: num(d?.glasses, 0, 20),
    nose: words(d?.nose), palate: words(d?.palate), finish: words(d?.finish), note: s(d?.note, 160)})).filter(d => d.name || d.bottle);
  return {place: s(o.place, 60), people: s(o.people, 80), food: s(o.food, 120), memo: s(o.memo, 300), drinks};
}

// 기기별·전체 하루 횟수를 세고, 넘었으면 오류 응답을 돌려줌 (라벨 인식과 기록 정리가 같은 한도를 씀)
async function takeQuota(env, device, cors) {
  const day = kstDate(), per = +env.PER_DAY || 20, total = +env.TOTAL_DAY || 200;
  const kDev = `d:${day}:${device}`, kAll = `t:${day}`;
  const [usedDev, usedAll] = (await Promise.all([env.LIMITS.get(kDev), env.LIMITS.get(kAll)])).map(v => +v || 0);
  if (usedDev >= per) return {res: json({error: `오늘 쓸 수 있는 ${per}번을 다 썼어요. 내일 다시 해 주세요.`, left: 0}, 429, cors)};
  if (usedAll >= total) return {res: json({error: '오늘 취미반 전체 사용량이 다 찼어요. 내일 다시 해 주세요.', left: 0}, 429, cors)};
  // AI를 부르기 전에 먼저 셈 (실패해도 무료 한도는 쓰이므로)
  await Promise.all([env.LIMITS.put(kDev, String(usedDev + 1), {expirationTtl: 172800}), env.LIMITS.put(kAll, String(usedAll + 1), {expirationTtl: 172800})]);
  return {left: Math.max(0, per - usedDev - 1)};
}
function aiError(e, cors, what) {
  const m = String(e?.message || e);
  if (/agree|licen|5016/i.test(m)) return json({error: '관리자가 아직 AI 모델 사용 동의를 하지 않았어요.'}, 503, cors);
  if (/neuron|quota|limit|4006/i.test(m)) return json({error: '오늘 무료 AI 사용량이 다 찼어요. 내일 다시 해 주세요.'}, 429, cors);
  return json({error: `AI가 ${what} 못했어요.`}, 502, cors);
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
    const device = String(body?.device || '');
    if (!/^[A-Za-z0-9-]{8,64}$/.test(device)) return json({error: '기기 정보가 없어요'}, 400, cors);

    // 말로 쓴 기록 정리: {text, bottles: [내 바틀 이름]} → {note: {place, people, food, memo, drinks}}
    if (url.pathname === '/note') {
      const text = String(body?.text || '').trim().slice(0, 800);
      const bottles = (Array.isArray(body?.bottles) ? body.bottles : []).map(b => String(b).slice(0, 80)).slice(0, 80);
      if (text.length < 2) return json({error: '정리할 말이 없어요'}, 400, cors);
      const q = await takeQuota(env, device, cors);
      if (q.res) return q.res;
      const model = env.NOTE_MODEL || NOTE_MODEL;
      let r;
      try {
        r = await env.AI.run(model, {messages: [{role: 'system', content: NOTE_PROMPT},
          {role: 'user', content: `내 바틀 목록:\n${bottles.join('\n') || '(없음)'}\n\n사용자가 한 말:\n${text}`}],
          response_format: {type: 'json_schema', json_schema: NOTE_SCHEMA}, max_tokens: 900, temperature: 0});
      } catch (e) { return aiError(e, cors, '말을 정리하지'); }
      const o = parseLabel(r);
      if (!o) return json({error: '말을 정리하지 못했어요. 조금 다르게 말해 주세요.'}, 422, cors);
      return json({note: cleanNote(o, bottles), usage: r?.usage || null, left: q.left, model}, 200, cors);
    }

    const image = String(body?.image || '');
    if (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(image) || image.length > MAX_IMAGE) return json({error: '사진 형식이 맞지 않아요'}, 400, cors);

    // 하루 사용 횟수 (한국 날짜 기준, KV에 이틀 보관)
    const q = await takeQuota(env, device, cors);
    if (q.res) return q.res;

    let r;
    try {
      r = await env.AI.run(MODEL, {messages: [{role: 'user', content: PROMPT}], image, max_tokens: 450, temperature: 0});
    } catch (e) { return aiError(e, cors, '사진을 읽지'); }
    const o = parseLabel(r);
    if (!o) return json({error: '라벨을 읽지 못했어요. 라벨이 잘 보이게 다시 찍어 주세요.', usage: r?.usage || null}, 422, cors);
    return json({label: cleanLabel(o), usage: r?.usage || null, left: q.left, model: MODEL}, 200, cors);
  },
};
