/* 오소리 AI 서버 함수 (Vercel). fal.ai의 OpenRouter 라우터로 LLM을 부른다.
   - FAL_KEY는 Vercel 환경변수에만. 클라이언트·저장소에 두지 않는다.
   - 사용자당 한 달 상한(AI_USER_MONTH, 기본 100)과 전체 하루 상한(AI_TOTAL_DAY, 기본 300)을 넘으면
     {fallback:'cap'}을 돌려주고, 앱은 기기 안 계산으로 답한다. 유료 전환은 없다.
   - 상한 카운트는 Supabase ai_take RPC(있으면)로, 없으면 함수 인스턴스 메모리로(최선 노력).
   - 요청 본문은 저장하지 않는다. 로그도 남기지 않는다. */
const MODEL = process.env.AI_MODEL || 'google/gemini-3.8-flash';
const USER_MONTH = +process.env.AI_USER_MONTH || 100;
const TOTAL_DAY = +process.env.AI_TOTAL_DAY || 300;
const mem = new Map();

const SYSTEM = [
  '너는 한국어 가계부 앱 Budger의 오소리야. 짧고 다정한 존댓말로 2~4문장 안에 답해.',
  '주어진 합계(ctx)만 근거로 쓰고, 모르는 숫자는 지어내지 마. 금액은 원 단위 한국식(예: 12만 3천 원).',
  '송금·결제·메시지 전송 같은 행동은 하지 않는다고 말하고, 사용자가 직접 하게 안내해.',
  '세금 이야기는 연도를 밝히고 끝에 "세무 자문이 아니에요"를 붙여.',
  '투자 종목 추천, 대출 권유, 제휴 상품 홍보는 하지 마.',
].join('\n');

const day = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10); // 한국 날짜

async function take(anon) {
  const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_ANON_KEY;
  if (url && key) {
    const r = await fetch(`${url.replace(/\/$/, '')}/rest/v1/rpc/ai_take`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', apikey: key, authorization: `Bearer ${key}` },
      body: JSON.stringify({ p_anon: anon, p_user_max: USER_MONTH, p_total_max: TOTAL_DAY }),
    });
    if (r.ok) return await r.json();
  }
  const d = day(); const k = d.slice(0, 7) + anon, t = d + '*';
  const u = mem.get(k) || 0, a = mem.get(t) || 0;
  if (u >= USER_MONTH) return 'user';
  if (a >= TOTAL_DAY) return 'total';
  mem.set(k, u + 1); mem.set(t, a + 1); return 'ok';
}

const ORIGINS = (process.env.AI_ORIGINS || 'https://daewon-yoon.github.io').split(',');
module.exports = async (req, res) => {
  res.setHeader('cache-control', 'no-store');
  const o = req.headers.origin; if (o && ORIGINS.includes(o)) { res.setHeader('access-control-allow-origin', o); res.setHeader('access-control-allow-headers', 'content-type'); res.setHeader('vary', 'origin'); }
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  if (!process.env.FAL_KEY) return res.status(200).json({ fallback: 'off' });
  let b = req.body;
  if (typeof b === 'string') { try { b = JSON.parse(b); } catch { b = null; } }
  const q = String(b?.q || '').slice(0, 300).replace(/\d[\d\s-]{8,}\d/g, (m) => (m.replace(/\D/g, '').length >= 10 ? '[숫자 가림]' : m));
  const anon = String(b?.anon || '').replace(/[^\w-]/g, '').slice(0, 64);
  if (!q || !anon) return res.status(400).json({ error: 'bad request' });
  if (/생리|배란|월경|임신|피임|가임/.test(q)) return res.status(200).json({ fallback: 'body' });
  const g = await take(anon).catch(() => 'total');
  if (g !== 'ok') return res.status(200).json({ fallback: 'cap', scope: g === 'user' ? 'user' : 'total' });
  const c = b.ctx && typeof b.ctx === 'object' ? b.ctx : {};
  const ctx = { month: String(c.month || '').slice(0, 7), spent: +c.spent || 0, budget: +c.budget || 0, groups: {} };
  for (const [k, v] of Object.entries(c.groups || {}).slice(0, 8)) ctx.groups[String(k).slice(0, 10)] = +v || 0;
  try {
    const r = await fetch('https://fal.run/openrouter/router', {
      method: 'POST',
      headers: { authorization: `Key ${process.env.FAL_KEY}`, 'content-type': 'application/json' },
      body: JSON.stringify({ model: MODEL, system_prompt: SYSTEM, prompt: `합계(ctx): ${JSON.stringify(ctx)}\n질문: ${q}`, max_tokens: 300, temperature: 0.4 }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.output) return res.status(200).json({ fallback: 'err' });
    return res.status(200).json({ output: String(j.output).slice(0, 1200) });
  } catch {
    return res.status(200).json({ fallback: 'err' });
  }
};
