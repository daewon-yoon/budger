/* 오소리 AI 서버 함수 (Vercel). fal.ai의 OpenRouter 라우터로 LLM을 부른다.
   - FAL_KEY는 Vercel 환경변수에만. 클라이언트·저장소에 두지 않는다.
   - 사용자당 한 달 상한(AI_USER_MONTH, 기본 100)과 전체 하루 상한(AI_TOTAL_DAY, 기본 300)을 넘으면
     {fallback:'cap'}을 돌려주고, 앱은 기기 안 계산으로 답한다. 유료 전환은 없다.
   - 상한 카운트는 Supabase ggb_ai_take RPC(있으면)로, 없으면 함수 인스턴스 메모리로(최선 노력).
   - 요청 본문은 저장하지 않는다. 로그도 남기지 않는다. */
const MODEL = process.env.AI_MODEL || 'google/gemini-3.8-flash';
const USER_MONTH = +process.env.AI_USER_MONTH || 100;
const TOTAL_DAY = +process.env.AI_TOTAL_DAY || 300;
const CAT_MODEL = process.env.AI_CAT_MODEL || 'qwen/qwen3-vl-30b-a3b-instruct';   // 가게 이름 정리·분류 (오픈웨이트, 싸고 한국어 됨)
const VISION_MODEL = process.env.AI_VISION_MODEL || 'qwen/qwen3-vl-30b-a3b-instruct'; // 캡처 읽기 (오픈웨이트 비전 모델)
const mem = new Map();
const CATS = ['food', 'cafe', 'deliv', 'groc', 'conv', 'drink', 'shop', 'trans', 'home', 'subs', 'health', 'beauty', 'fun', 'date', 'gift', 'edu', 'kid', 'send', 'loan', 'save', 'etc'];
const CAT_SYS = [
  '너는 한국 카드·은행 내역의 가게 이름을 정리하고 분류하는 도구야. JSON만 출력해.',
  '입력: [{"i":번호,"m":"문자나 캡처에서 뽑은 가게 이름 조각"}]',
  '출력: [{"i":번호,"n":"정리한 가게 이름(지점명은 남기고 카드사·승인·일시불·날짜·기호 같은 조각은 지움, 모르면 빈칸)","c":"분류 id"}]',
  `분류 id: food 식비, cafe 카페, deliv 배달, groc 장보기, conv 편의점, drink 술(와인샵·주류 판매점·바·펍), shop 쇼핑, trans 교통·주차·주유, home 주거·공과금, subs 통신·구독, health 병원·약국, beauty 뷰티, fun 문화·여가, date 데이트, gift 경조사·선물, edu 교육·학교, kid 육아, send 사람에게 송금, loan 대출 이자, save 저축·투자, etc 모르겠음`,
  '확실하지 않으면 etc. 이름을 지어내지 마.',
].join('\n');
const VIS_SYS = [
  '너는 한국 카드·은행 앱 거래내역 캡처, 카드 문자 캡처, 영수증 사진에서 거래를 뽑는 도구야. JSON만 출력해.',
  '출력: {"rows":[{"date":"YYYY-MM-DD","time":"HH:MM 또는 빈칸","t":"spend|in|refund","amt":원 단위 정수,"merchant":"가게·보낸 사람 이름","inst":일시불이면 0·할부면 개월 수,"discount":할인 원 또는 0,"fx":{"cur":"USD","amt":외화} 또는 null,"slip":"접수|미접수|빈칸","canceled":true|false,"card":"그 줄의 카드 이름(숫자 빼고) 또는 빈칸","icon":"그 줄 왼쪽 업종 아이콘이 뜻하는 것: 주차·교통|주유|식당|카페|마트|편의점|쇼핑|온라인|여행·숙박|병원|배달|빈칸"}],"issuer":"카드사·은행 이름 또는 빈칸","screenTotal":정수 또는 null,"screenCount":정수 또는 null,"more":true|false}',
  '카드 이용내역 목록이면 한 줄도 빠뜨리지 말고 위에서 아래 순서대로 모두. 금액은 그 줄의 이용금액(할부도 전체 금액).',
  '외화 줄: 원화 금액이 보이면 amt=원화, fx={"cur":"USD","amt":외화}. 원화가 없으면(미접수 등) amt=null, fx만.',
  '"할인 −6,000"처럼 바로 위 결제에 붙은 할인 줄은 따로 줄로 만들지 말고 그 결제의 discount(양수)로. 전액 할인이면 discount=amt.',
  '매출전표 접수·미접수 표시가 보이면 slip="접수"|"미접수".',
  '취소선이 그어진 줄(승인됐다가 취소된 원거래)은 t를 바꾸지 말고 canceled=true. 별도의 "취소" 줄이 따로 있을 때만 그 줄을 t=refund로.',
  '화면 위·아래의 이용금액 합계는 screenTotal, 건수는 screenCount, "더보기"나 "1/3"처럼 뒤에 화면이 더 있으면 more=true.',
  '연도가 안 보이면 오늘 날짜(today) 기준으로 가장 가까운 과거. 잔액·누적·한도·포인트 금액은 거래가 아니니 rows에서 빼. 취소·승인취소는 t=refund, 금액은 양수.',
  '0원·USD 0.00처럼 금액이 0인 줄(카드 확인용 인증)은 rows에서 빼.',
  '같은 가게에서 승인(1.1 USD)과 바로 뒤 취소(-1.1 USD)가 짝으로 있으면 둘 다 그대로 적되 취소 줄은 t=refund.',
  '"분할납부", "분할납부로 전환", "분할납부 신청" 버튼·링크는 할부가 아니야(inst=0). "여기까지 1월 납부하실 금액" 같은 구분선, "포인트 적립 +691P", 광고·혜택 안내 카드는 거래가 아니니 빼.',
  '한 화면에 카드가 여러 장 섞여 있으면(VISA·AMEX, "나무 롯데카드(*812)", "힐튼 아너스 아멕스 프리미엄(**323)" 등) 줄마다 card에 카드 이름만(예: "VISA", "AMEX", "나무 롯데카드"). 끝자리 숫자는 절대 넣지 마.',
  '카드사 화면 왼쪽의 업종 아이콘(자동차=주차·교통, 포크와 나이프=식당, 컵=카페, 장바구니=마트, 비행기·침대=여행·숙박, 주유기=주유 등)을 보고 icon을 골라. 아이콘이 없거나 모르겠으면 빈칸. 가게 이름으로 짐작하지 말고 그림만 보고.',
  '카드번호·끝자리·계좌번호는 적지 마. 거래가 없으면 rows는 [].',
].join('\n');
const DRINK_SYS = [
  '너는 영수증 사진에서 술 품목만 뽑는 도구야. JSON만 출력해.',
  '출력: {"store":"가게 이름 또는 null","date":"YYYY-MM-DD 또는 null","items":[{"name":"영수증에 찍힌 품목 이름 그대로","qty":병·캔 수(정수),"unit_price":한 병(캔) 값 원 단위 정수 또는 null,"kind":"wine|sparkling|whisky|spirit|sake|beer|other"}]}',
  '술(와인·샴페인·위스키·브랜디·진·럼·보드카·사케·전통주·맥주)만. 안주·봉투·할인 줄·합계·부가세는 빼. 줄에 할인이 붙어 있으면 할인 뒤 값을 수량으로 나눠서 한 병 값.',
  '카드번호·승인번호는 적지 마. 영수증이 아니거나 술이 없으면 items는 [].',
].join('\n');
const jsonObj = (s) => { const m = String(s || '').match(/\{[\s\S]*\}/); try { const o = JSON.parse(m ? m[0] : 'null'); return o && typeof o === 'object' && !Array.isArray(o) ? o : null; } catch { return null; } };
const jsonArr = (s) => { const m = String(s || '').match(/\[[\s\S]*\]/); try { const a = JSON.parse(m ? m[0] : 'null'); return Array.isArray(a) ? a : null; } catch { return null; } };
/* 내 GPU 서버(Ollama·vLLM 등 OpenAI 호환)가 있으면 그쪽 먼저: LOCAL_AI_URL(예: https://ai.example.com/v1), LOCAL_AI_KEY, LOCAL_AI_MODEL */
async function local(body) {
  const u = process.env.LOCAL_AI_URL; if (!u) return null;
  const content = body.image_urls ? [{ type: 'text', text: body.prompt }, ...body.image_urls.map((url) => ({ type: 'image_url', image_url: { url } }))] : body.prompt;
  try {
    const r = await fetch(`${u.replace(/\/$/, '')}/chat/completions`, {
      method: 'POST', signal: AbortSignal.timeout(25000),
      headers: { 'content-type': 'application/json', ...(process.env.LOCAL_AI_KEY ? { authorization: `Bearer ${process.env.LOCAL_AI_KEY}` } : {}) },
      body: JSON.stringify({ model: process.env.LOCAL_AI_MODEL || 'qwen3-vl:8b', messages: [{ role: 'system', content: body.system_prompt }, { role: 'user', content }], max_tokens: body.max_tokens, temperature: body.temperature }),
    });
    const j = await r.json().catch(() => ({}));
    return r.ok ? j.choices?.[0]?.message?.content || null : null;
  } catch { return null; } // PC가 꺼져 있으면 fal로
}
/* Google Gemini API (GEMINI_API_KEY, 서버 env에만). FAL_KEY가 없을 때 쓴다. 모델은 GEMINI_MODEL(기본 gemini-3.8-flash), 생각은 low(답이 잘리지 않게) */
let LAST_USAGE = null; // 마지막 호출 토큰 수(비용 측정용, 내용 없음)
async function gemini(body) {
  const key = process.env.GEMINI_API_KEY; if (!key) return null;
  const parts = [{ text: body.prompt }];
  for (const u of body.image_urls || []) { const m = String(u).match(/^data:(image\/[a-z]+);base64,(.+)$/); if (m) parts.push({ inline_data: { mime_type: m[1], data: m[2] } }); }
  try {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${body.model && /^gemini-/.test(body.model) ? body.model : process.env.GEMINI_MODEL || 'gemini-3.8-flash'}:generateContent`, {
      method: 'POST', signal: AbortSignal.timeout(25000), headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({ systemInstruction: { parts: [{ text: body.system_prompt }] }, contents: [{ role: 'user', parts }], generationConfig: { maxOutputTokens: body.max_tokens, temperature: body.temperature, thinkingConfig: { thinkingLevel: process.env.GEMINI_THINKING || 'low' } } }),
    });
    const j = await r.json().catch(() => ({}));
    if (j.usageMetadata) LAST_USAGE = { in: j.usageMetadata.promptTokenCount || 0, out: (j.usageMetadata.candidatesTokenCount || 0) + (j.usageMetadata.thoughtsTokenCount || 0) };
    return r.ok ? (j.candidates?.[0]?.content?.parts || []).map((x) => x.text || '').join('') || null : null;
  } catch { return null; }
}
async function fal(path, body) {
  const lo = await local(body); if (lo) return lo;
  if (!process.env.FAL_KEY) return gemini(body);
  const r = await fetch(`https://fal.run/openrouter/router${path}`, {
    method: 'POST', headers: { authorization: `Key ${process.env.FAL_KEY}`, 'content-type': 'application/json' }, body: JSON.stringify(body),
  });
  const j = await r.json().catch(() => ({}));
  return r.ok ? j.output : null;
}

const SYSTEM = [
  '너는 한국어 가계부 앱 Budger의 캐릭터 버저(오소리)야. 짧고 다정한 존댓말로 2~4문장 안에 답해.',
  '주어진 합계(ctx)만 근거로 쓰고, 모르는 숫자는 지어내지 마. 금액은 원 단위 한국식(예: 12만 3천 원).',
  '송금·결제·메시지 전송 같은 행동은 하지 않는다고 말하고, 사용자가 직접 하게 안내해.',
  '세금 이야기는 연도를 밝히고 끝에 "세무 자문이 아니에요"를 붙여.',
  '투자 종목 추천, 대출 권유, 제휴 상품 홍보는 하지 마.',
].join('\n');

const day = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10); // 한국 날짜

async function take(anon) {
  const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_ANON_KEY;
  if (url && key) {
    const r = await fetch(`${url.replace(/\/$/, '')}/rest/v1/rpc/ggb_ai_take`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', apikey: key, ...(key.startsWith("eyJ") ? { authorization: `Bearer ${key}` } : {}) },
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

/* op=rows: 캡처의 줄 조각(가게 이름 칸 + 왼쪽 업종 아이콘, 카드 번호 줄은 폰에서 지워서 옴)을 내 GPU 서버에서만 읽는다.
   - 글자: LOCAL_OCR_URL(+LOCAL_OCR_MODEL, 기본 PaddleOCR-VL) → 'OCR:'
   - 이름·아이콘: LOCAL_VLM_URL(+LOCAL_VLM_MODEL) → JSON. 키는 LOCAL_AI_KEY. (LOCAL_AI_URL은 건드리지 않음: 분류·질문은 계속 Gemini — 작은 모델은 가게 업종 지식이 약함)
   - GPU 서버 env가 없으면 Gemini 3.8 Flash로(캡처 전체를 보내는 op=vision과 같은 범위, 줄 조각만·카드 번호 줄은 지움, 상한 1 차감).
   - GPU 서버를 쓸 때는 상한 차감 없음(내 서버라 무료), 외부 AI로 보내지 않음. 서버는 아무것도 저장하지 않는다. 2026-12-20 비교: private/vlm-eval */
const ROW_P = '카드 이용내역 화면의 한 줄이야. JSON 한 개만 답해.\n{"merchant":"맨 윗줄 왼쪽 굵은 글씨의 가게 이름. 글자 그대로 옮기고 고치거나 추측하지 말 것","icon":"왼쪽 둥근 아이콘이 뜻하는 업종: 식당|카페|편의점|마트|주차·교통|주유|여행·숙박|쇼핑|온라인|병원|배달|없음 중 하나 (아이콘이 없거나 가려졌거나 ··· 이면 없음)"}';
async function oai(url, key, model, img, prompt, max, ms) {
  if (!url) return null;
  try {
    const r = await fetch(`${url.replace(/\/$/, '')}/chat/completions`, {
      method: 'POST', signal: AbortSignal.timeout(ms),
      headers: { 'content-type': 'application/json', ...(key ? { authorization: `Bearer ${key}` } : {}) },
      body: JSON.stringify({ model, messages: [{ role: 'user', content: [{ type: 'image_url', image_url: { url: img } }, { type: 'text', text: prompt }] }], max_tokens: max, temperature: 0 }),
    });
    if (!r.ok) return null;
    const j = await r.json().catch(() => ({})); return j.choices?.[0]?.message?.content ?? null;
  } catch { return null; }
}
const OCR_URL = () => process.env.LOCAL_OCR_URL || '', VLM_URL = () => process.env.LOCAL_VLM_URL || '';
/* GPU 서버가 없으면 Gemini(GEMINI_ROWS_MODEL, 기본 gemini-3.8-flash) 한 번에 줄 여러 개. 2026-12-21 측정: 3.8이 이름 5/5·없는 아이콘 지어내지 않음(3.6·Flash-Lite는 더 빠르지만 오독·아이콘 짐작) → 사용자 결정 "3.8 flash로" */
const ROWS_P = '카드 이용내역 화면에서 잘라 온 줄 그림들이야. 그림 순서대로 번호(i, 0부터)를 붙여 JSON 배열 하나만 답해.\n[{"i":0,"merchant":"맨 윗줄 왼쪽 굵은 글씨의 가게 이름. 글자 그대로 옮기고 고치거나 추측하지 말 것","icon":"왼쪽 둥근 아이콘이 뜻하는 업종: 식당|카페|편의점|마트|주차·교통|주유|여행·숙박|쇼핑|온라인|병원|배달|없음 중 하나 (아이콘이 없거나 가려졌거나 뜻을 모르겠으면 없음. 가게 이름으로 짐작하지 말 것)"}]';
async function geminiRows(rows, anon, res) {
  const g = await take(anon || 'rows').catch(() => 'total');
  if (g !== 'ok') return res.status(200).json({ fallback: 'cap', scope: g === 'user' ? 'user' : 'total' });
  const parts = [];
  rows.forEach((x, i) => { const m = (x.full || x.name).match(/^data:(image\/[a-z]+);base64,(.+)$/); if (m) parts.push({ text: `#${i}` }, { inline_data: { mime_type: m[1], data: m[2] } }); });
  parts.push({ text: ROWS_P });
  try {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${process.env.GEMINI_ROWS_MODEL || 'gemini-3.8-flash'}:generateContent`, {
      method: 'POST', signal: AbortSignal.timeout(40000), headers: { 'content-type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
      body: JSON.stringify({ contents: [{ role: 'user', parts }], generationConfig: { maxOutputTokens: 4000, temperature: 0, thinkingConfig: { thinkingLevel: 'low' } } }),
    });
    const j = await r.json().catch(() => ({}));
    const a = r.ok ? jsonArr((j.candidates?.[0]?.content?.parts || []).map((x) => x.text || '').join('')) : null;
    if (!a) return res.status(200).json({ fallback: 'down' });
    const out = rows.map(() => ({ ocr: null, vlm: null, icon: '' }));
    for (const v of a) { const i = +v?.i; if (Number.isInteger(i) && out[i]) out[i] = { ocr: null, vlm: typeof v.merchant === 'string' ? v.merchant.slice(0, 60) : null, icon: typeof v.icon === 'string' ? v.icon.slice(0, 10) : '' }; }
    return res.status(200).json({ rows: out, by: 'gemini' });
  } catch { return res.status(200).json({ fallback: 'down' }); }
}
async function rowsOp(b, res) {
  const gem = !OCR_URL() && !VLM_URL();
  if (gem && !process.env.GEMINI_API_KEY) return res.status(200).json({ fallback: 'off' });
  const rows = (Array.isArray(b.rows) ? b.rows : []).slice(0, 40).map((x) => ({ name: String(x?.name || ''), full: String(x?.full || '') }))
    .filter((x) => /^data:image\/(jpeg|png|webp);base64,/.test(x.name) && x.name.length < 300000 && (!x.full || (/^data:image\//.test(x.full) && x.full.length < 300000)));
  if (!rows.length) return res.status(200).json({ rows: [] });
  if (gem) return geminiRows(rows.slice(0, 20), String(b.anon || '').replace(/[^\w-]/g, '').slice(0, 64), res);
  const key = process.env.LOCAL_AI_KEY || '';
  const ocrM = process.env.LOCAL_OCR_MODEL || 'paddleocr-vl', vlmM = process.env.LOCAL_VLM_MODEL || 'budger-vlm';
  // 먼저 한 줄로 서버가 살아 있는지 (꺼져 있으면 4초 안에 포기)
  const one = async (x, ms) => {
    const [o, v] = await Promise.all([
      oai(OCR_URL(), key, ocrM, x.name, 'OCR:', 60, ms),
      oai(VLM_URL(), key, vlmM, x.full || x.name, ROW_P, 120, ms),
    ]);
    const oj = o == null ? null : String(o).split('\n').map((t) => t.trim()).filter(Boolean)[0] || '';
    let vj = null; if (v != null) { const m = String(v).match(/\{[\s\S]*\}/); try { vj = JSON.parse(m ? m[0] : 'null'); } catch { vj = null; } }
    return { ocr: oj == null ? null : oj.slice(0, 60), vlm: vj && typeof vj.merchant === 'string' ? vj.merchant.slice(0, 60) : null, icon: vj && typeof vj.icon === 'string' ? vj.icon.slice(0, 10) : '' };
  };
  const ms = +process.env.LOCAL_ROWS_MS || 8000; // GPU면 줄 하나 1초 안팎
  const first = await one(rows[0], ms);
  if (first.ocr == null && first.vlm == null) return res.status(200).json({ fallback: 'down' });
  const out = [first];
  for (let i = 1; i < rows.length; i += 8) out.push(...await Promise.all(rows.slice(i, i + 8).map((x) => one(x, ms * 2))));
  return res.status(200).json({ rows: out });
}

const ORIGINS = (process.env.AI_ORIGINS || 'https://daewon-yoon.github.io,https://budger-eta.vercel.app,https://mybudger.vercel.app').split(',');
module.exports = async (req, res) => {
  res.setHeader('cache-control', 'no-store');
  const o = req.headers.origin; if (o && ORIGINS.includes(o)) { res.setHeader('access-control-allow-origin', o); res.setHeader('access-control-allow-headers', 'content-type'); res.setHeader('vary', 'origin'); }
  if (req.method === 'OPTIONS') { res.setHeader('access-control-allow-headers', 'content-type, x-anon'); return res.status(204).end(); }
  const gop = req.method === 'GET' && (req.query?.op || new URL(req.url, 'http://x').searchParams.get('op'));
  if (gop === 'cardinfo') return cardInfo(req, res);
  if (gop === 'cardlist') return cardList(req, res);
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  let b = req.body;
  if (typeof b === 'string') { try { b = JSON.parse(b); } catch { b = null; } }
  if (b?.op === 'rows') return rowsOp(b, res);
  if (!process.env.FAL_KEY && !process.env.GEMINI_API_KEY && !(process.env.LOCAL_AI_URL && ['cat', 'vision', 'drinks', 'cardid'].includes(b?.op))) return res.status(200).json({ fallback: 'off' });
  const anon0 = String(b?.anon || '').replace(/[^\w-]/g, '').slice(0, 64);
  if (['cat', 'vision', 'drinks', 'cardid'].includes(b?.op)) return special(b, anon0, res);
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
    const out = await fal('', { model: MODEL, system_prompt: SYSTEM, prompt: `합계(ctx): ${JSON.stringify(ctx)}\n질문: ${q}`, max_tokens: 300, temperature: 0.4 });
    if (!out) return res.status(200).json({ fallback: 'err' });
    return res.status(200).json({ output: String(out).slice(0, 1200) });
  } catch {
    return res.status(200).json({ fallback: 'err' });
  }
};

/* op=cat: 가게 이름 조각 최대 40개를 한 번에 정리·분류 (상한 1번 차감)
   op=vision: 캡처 한 장(data URL jpeg/png, 3MB 이하)에서 거래 목록을 뽑음 (상한 1번 차감)
   op=cardid: 카드 앞면 사진(숫자는 폰에서 가림)으로 카드 상품 찾기 (상한 1번 차감)
   op=drinks: 영수증 한 장에서 술 품목(이름·수량·한 병 값·종류)만 뽑음 → VinUS에 담을 때 (상한 1번 차감) */
const CARD_SYS = `너는 한국 신용·체크카드의 앞면 사진을 보고 어떤 카드 상품인지 알아맞히는 도우미다.
카드사 로고, 카드 이름 글자, 디자인(색·그림)을 보고 판단한다. 사진의 일부는 검게 가려져 있을 수 있다(개인정보).
catalog에 같은 상품이 있으면 그 id를 고르고, 없으면 id는 null.
카드번호·유효기간·이름 같은 숫자나 개인정보는 절대 적지 않는다.
JSON 하나만 답한다: {"id": "catalog id 또는 null", "issuer": "카드사(예: 신한카드)", "name": "카드 상품 이름(예: Mr.Life)", "conf": 0~1}
카드가 아니거나 알 수 없으면 {"id": null, "issuer": "", "name": "", "conf": 0}.`;
async function special(b, anon, res) {
  if (!anon) return res.status(400).json({ error: 'bad request' });
  const mask = (s) => String(s).replace(/\d[\d\s-]{8,}\d/g, (m) => (m.replace(/\D/g, '').length >= 10 ? '' : m));
  let input;
  if (b.op === 'cat') {
    input = (Array.isArray(b.items) ? b.items : []).slice(0, 40).map((x, i) => ({ i, m: mask(String(x?.m || '')).slice(0, 60) })).filter((x) => x.m && !/생리|배란|월경|임신|피임|가임/.test(x.m));
    if (!input.length) return res.status(200).json({ out: [] });
  } else {
    input = String(b.img || '');
    if (!/^data:image\/(jpeg|png|webp);base64,/.test(input) || input.length > 3e6) return res.status(400).json({ error: 'bad image' });
  }
  const g = await take(anon).catch(() => 'total');
  if (g !== 'ok') return res.status(200).json({ fallback: 'cap', scope: g === 'user' ? 'user' : 'total' });
  try {
    if (b.op === 'cat') {
      const out = jsonArr(await fal('', { model: CAT_MODEL, system_prompt: CAT_SYS, prompt: JSON.stringify(input), max_tokens: 1500, temperature: 0 }));
      if (!out) return res.status(200).json({ fallback: 'err' });
      return res.status(200).json({ out: out.filter((x) => Number.isInteger(x?.i) && input.some((y) => y.i === x.i)).map((x) => ({ i: x.i, n: String(x.n || '').slice(0, 30), c: CATS.includes(x.c) ? x.c : 'etc' })) });
    }
    if (b.op === 'cardid') {
      // 카드 앞면 사진 → 카드 상품. 숫자는 폰에서 가려서 오지만, 답에서도 숫자 4개 이상 이어진 건 지운다
      const cat = (Array.isArray(b.catalog) ? b.catalog : []).slice(0, 80).map((x) => ({ id: String(x?.id || '').slice(0, 40), issuer: String(x?.issuer || '').slice(0, 20), name: String(x?.name || '').slice(0, 40) })).filter((x) => x.id);
      const o = jsonObj(await fal('/vision', { model: VISION_MODEL, system_prompt: CARD_SYS, prompt: 'catalog: ' + JSON.stringify(cat), image_urls: [input], max_tokens: 400, temperature: 0 }));
      if (!o) return res.status(200).json({ fallback: 'err' });
      const clean = (v) => String(v || '').replace(/\d[\d\s-]{3,}/g, '').trim().slice(0, 40);
      return res.status(200).json({ id: cat.some((x) => x.id === o.id) ? o.id : null, issuer: clean(o.issuer), name: clean(o.name), conf: Math.max(0, Math.min(1, +o.conf || 0)) });
    }
    if (b.op === 'drinks') {
      const o = jsonObj(await fal('/vision', { model: VISION_MODEL, system_prompt: DRINK_SYS, prompt: '이 영수증에서 술 품목만 뽑아 줘.', image_urls: [input], max_tokens: 2000, temperature: 0 }));
      if (!o) return res.status(200).json({ fallback: 'err' });
      const KINDS = ['wine', 'sparkling', 'whisky', 'spirit', 'sake', 'beer', 'other'];
      const items = (Array.isArray(o.items) ? o.items : []).slice(0, 40).filter((x) => String(x?.name || '').trim()).map((x) => ({
        name: mask(String(x.name)).trim().slice(0, 80), qty: Math.max(1, Math.min(48, Math.round(+x.qty) || 1)),
        unit_price: +x.unit_price > 0 ? Math.round(+x.unit_price) : null, kind: KINDS.includes(x.kind) ? x.kind : 'other',
      }));
      return res.status(200).json({ store: typeof o.store === 'string' ? mask(o.store).slice(0, 40) : null, date: /^\d{4}-\d{2}-\d{2}$/.test(o.date) ? o.date : null, items });
    }
    const today = /^\d{4}-\d{2}-\d{2}$/.test(b.today) ? b.today : new Date().toISOString().slice(0, 10);
    LAST_USAGE = null;
    const raw = await fal('/vision', { model: VISION_MODEL, system_prompt: VIS_SYS, prompt: `today: ${today}`, image_urls: [input], max_tokens: 4000, temperature: 0 });
    const o = jsonObj(raw), out = o && Array.isArray(o.rows) ? o.rows : jsonArr(raw);
    if (!out) return res.status(200).json({ fallback: 'err' });
    const recs = out.slice(0, 80).filter((x) => /^\d{4}-\d{2}-\d{2}$/.test(x?.date) && (+x.amt > 0 || x.fx)).map((x) => ({
      date: x.date, time: /^\d{1,2}:\d{2}$/.test(x.time) ? x.time : '', t: ['spend', 'in', 'refund'].includes(x.t) ? x.t : 'spend', amt: +x.amt > 0 ? Math.round(+x.amt) : null, merchant: mask(String(x.merchant || '')).slice(0, 40), inst: Math.max(0, Math.min(60, Math.round(+x.inst) || 0)),
      discount: +x.discount > 0 ? Math.round(+x.discount) : 0, fx: x.fx && typeof x.fx === 'object' && +x.fx.amt ? { cur: String(x.fx.cur || '').slice(0, 3), amt: +x.fx.amt } : null, slip: ['접수', '미접수'].includes(x.slip) ? x.slip : '', canceled: x.canceled === true, card: String(x.card || '').replace(/\d/g, '').replace(/[*()]/g, '').trim().slice(0, 24), icon: ['주차·교통', '주유', '식당', '카페', '마트', '편의점', '쇼핑', '온라인', '여행·숙박', '병원', '배달'].includes(x.icon) ? x.icon : '',
    }));
    const num = (v) => (Number.isFinite(+v) && +v > 0 ? Math.round(+v) : null); // 카드 끝자리는 받지도 돌려주지도 않는다
    return res.status(200).json({ records: recs, issuer: o && typeof o.issuer === 'string' ? o.issuer.slice(0, 20) : '', screenTotal: num(o?.screenTotal), screenCount: num(o?.screenCount), more: !!o?.more, usage: LAST_USAGE });
  } catch {
    return res.status(200).json({ fallback: 'err' });
  }
}

/* GET ?op=cardinfo&issuer=&name=&m=YYYY-MM (사용자 표시는 x-anon 머리글, 주소에 안 넣음)
   카드 이름 하나로 혜택·전월 실적·월 한도·이번 달 행사를 구글 검색으로 찾아 cards.js 카탈로그 모양으로 돌려준다.
   같은 카드·같은 달은 Vercel CDN이 한 달 캐시 → 여러 사람이 같은 카드를 써도 검색은 달마다 한 번. 실패는 캐시 안 함.
   신규 발급·가입 유도 행사는 뺀다(이미 가진 사람이 받는 것만). 상한 1번 차감(캐시 적중이면 차감 없음). */
// 카드 찾기 모델: 12-21 카드 4장 측정에서 혜택표는 3.8 Flash와 같고, 이번 달 카드사 이벤트는 4 Hydrogen이 3장에서 찾음(3.8은 2장). 카드당 약 70원, 달에 한 번
const CARD_MODEL = process.env.CARD_MODEL || 'gemini-4-hydrogen';
const OK_EXCL = ['discounted', 'giftcard', 'utility', 'insurance', 'loan', 'tuition', 'aptfee', 'fees'];
const FIND_SYS = (m) => [
  '너는 한국 카드 혜택을 조사하는 도구야. 기억으로 답하지 말고 반드시 구글 검색을 여러 번 해서 확인한 내용만 적어.',
  '찾을 곳(이 순서로): 카드사 공식 상품 페이지, 상품설명서·약관(PDF), 카드고릴라. 이벤트는 카드사 이벤트 페이지.',
  `적을 것: 1) 전월 실적 구간과 구간별 통합 월 할인 한도 2) 혜택마다 업종·가맹점·할인율(정액이면 금액)·1회 한도·월 횟수·시간대·요일·최소 결제 3) 실적 제외 항목 4) ${m}에 진행 중이고 이 카드를 이미 가진 사람이 받을 수 있는 이벤트(이름, 받는 것, 기간, 응모 필요 여부, 주소). 신규 발급 이벤트는 빼.`,
  '항목마다 출처 주소를 붙이고, 찾지 못한 값은 "못 찾음"이라고 적어. 표 말고 줄글·목록으로.',
].join('\n');
const CARDINFO_SYS = (m) => [
  '너는 조사 메모를 받아 한국 신용·체크카드 혜택표 JSON으로 옮기는 도구야. 메모에 있는 내용만 옮기고, 메모에 없는 건 null.',
  `할 일 1) 이 카드의 지금 혜택: 전월 실적 구간, 구간별 통합 월 할인 한도, 혜택마다 업종·가맹점·할인율·조건. 2) ${m}에 진행 중인 카드사 이벤트 중 이 카드를 이미 가진 사람이 받을 수 있는 것(이 카드 전용 또는 그 카드사 카드 전체 대상).`,
  'JSON 하나만 답해. 코드 블록 표시 없이.',
  '{"found":true|false,"issuer":"카드사(예: 신한카드)","name":"정식 상품 이름","kind":"credit|check","asOf":"정보 기준일 YYYY-MM-DD",',
  ' "tiers":[{"prev":전월 실적 하한 원,"cap":그 구간 통합 월 할인 한도 원(모르면 null, 한도 없음이면 0)}],',
  ' "excludes":["실적 제외 항목 id: discounted(할인받은 결제), giftcard, utility(세금·공과금), insurance, loan, tuition, aptfee, fees"],',
  ' "b":[{"cats":["업종 id 또는 *(어디서나)"],"merch":"특정 가맹점만일 때 이름을 |로 (예: 스타벅스|투썸)","rate":할인·적립률 0~1(포인트 1점=1원),"fixed":정액 할인 원(정액일 때만, 아니면 null),',
  '   "minPrev":이 혜택이 켜지는 전월 실적 원,"capByTier":[구간별 이 혜택만의 월 한도 원],"perTxCap":1회 할인 상한 원|null,"minAmt":1회 최소 결제 원|null,"maxPerMonth":월 횟수|null,"online":온라인만이면 true,"hours":[시작시,끝시]|null,"weekend":주말만이면 true,"label":"짧은 한국어 설명(예: 커피 10% (월 5천 원))"}],',
  ' "events":[{"title":"행사 이름","benefit":"받는 것 한 줄","until":"끝나는 날 YYYY-MM-DD 또는 null","apply":응모가 필요하면 true,"merch":"대상 가맹점 |로 또는 빈칸","url":"행사 페이지 주소"}]}',
  `업종 id: ${CATS.filter((c) => !['send', 'loan', 'save', 'etc'].includes(c)).join(', ')}. (food 식당, cafe 카페, deliv 배달, groc 마트·장보기, conv 편의점, drink 술, shop 쇼핑·온라인몰, trans 교통·주유·택시, home 공과금·관리비, subs 통신·구독·OTT, health 병원·약국, beauty 뷰티, fun 영화·여가, edu 학원, kid 육아)`,
  'merch에는 실제 가맹점 이름만(예: 스타벅스, 이마트). "식당", "카페", "해외 가맹점" 같은 업종 말은 merch에 넣지 말고 cats로.',
  '해외 결제 혜택은 cats ["*"]에 "overseas":true. 리터당 할인(예: 리터당 60원)은 휘발유 1,700원 기준으로 rate 환산(60원이면 0.035), fixed는 쓰지 마.',
  '통합 한도를 메모에서 직접 찾지 못했으면 혜택별 한도를 더해 만들지 말고 cap은 null.',
  '찾은 내용만 적어. 모르는 값은 null. 지어내지 마. 같은 이름 카드가 여러 개면 가장 흔한 현재 발급 상품으로. 단종 카드도 혜택 표가 있으면 found=true.',
  '신규 발급·신규 회원·카드 신청·다른 카드 가입을 권하는 이벤트, 대출·현금서비스·리볼빙 이벤트는 events에서 빼.',
  '카드를 못 찾으면 {"found":false}. 카드번호·개인정보는 적지 마.',
].join('\n');
async function geminiSearch(system, prompt, model) {
  const key = process.env.GEMINI_API_KEY; if (!key) return null;
  try {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model || CARD_MODEL}:generateContent`, {
      method: 'POST', signal: AbortSignal.timeout(35000), headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, contents: [{ role: 'user', parts: [{ text: prompt }] }], tools: [{ google_search: {} }],
        generationConfig: { maxOutputTokens: 6000, temperature: 0, thinkingConfig: { thinkingLevel: process.env.GEMINI_THINKING || 'low' } } }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) return null;
    const c = j.candidates?.[0] || {};
    const text = (c.content?.parts || []).map((x) => x.text || '').join('');
    const src = (c.groundingMetadata?.groundingChunks || []).map((g) => g.web).filter((w) => w && /^https:\/\//.test(w.uri || '')).slice(0, 5).map((w) => ({ t: String(w.title || '').slice(0, 40), u: String(w.uri).slice(0, 400) }));
    const u = j.usageMetadata || {};
    return { text, src, usage: { in: u.promptTokenCount || 0, out: (u.candidatesTokenCount || 0) + (u.thoughtsTokenCount || 0), searches: (c.groundingMetadata?.webSearchQueries || []).length } };
  } catch { return null; }
}
const int = (v, max = 1e8) => (v == null || v === '' || !Number.isFinite(+v) ? null : Math.max(0, Math.min(max, Math.round(+v))));
const txt = (v, n) => String(v || '').replace(/\d[\d\s-]{8,}\d/g, '').replace(/[<>]/g, '').trim().slice(0, n);
const merchOf = (v) => String(v || '').split(/[|,·/]/).map((x) => x.trim().replace(/[<>]/g, '').slice(0, 20)).filter(Boolean).slice(0, 15).map((x) => x.replace(/[.*+?^${}()[\]\\]/g, '\\$&')).join('|');
function cleanCard(o) {
  if (!o || o.found === false) return { found: false };
  const CAT_OK = new Set([...CATS.filter((c) => !['send', 'loan', 'save', 'etc'].includes(c)), 'laundry']);
  const tiers = (Array.isArray(o.tiers) ? o.tiers : []).map((t) => ({ prev: int(t?.prev) ?? 0, cap: t?.cap === 0 ? 0 : int(t?.cap) })).sort((a, b) => a.prev - b.prev).slice(0, 5);
  const b = [];
  for (const r of (Array.isArray(o.b) ? o.b : []).slice(0, 12)) {
    const cats = (Array.isArray(r?.cats) ? r.cats : [r?.cats]).map(String).filter((c) => c === '*' || CAT_OK.has(c));
    if (!cats.length) continue;
    const x = { cats: cats.includes('*') ? ['*'] : cats.slice(0, 6), label: txt(r.label, 60) || '혜택' };
    let rate = +r.rate; if (rate > 1 && rate <= 100) rate /= 100;
    const fixed = int(r.fixed, 1e6);
    if (fixed && /리터|ℓ|L당/i.test(String(r.label || ''))) x.rate = Math.round((fixed / 1700) * 1000) / 1000; // 리터당 정액 → 휘발유 1,700원 기준 비율
    else if (fixed) { x.rate = 1; x.perTxCap = fixed; } else if (rate > 0 && rate <= 1) x.rate = Math.round(rate * 10000) / 10000; else continue;
    const m = merchOf(r.merch); if (m) x.merch = m;
    if (int(r.minPrev)) x.minPrev = int(r.minPrev);
    if (Array.isArray(r.capByTier) && r.capByTier.length) x.capByTier = r.capByTier.slice(0, 5).map((v) => (v === 0 ? 0 : int(v)));
    if (!x.perTxCap && int(r.perTxCap)) x.perTxCap = int(r.perTxCap);
    if (x.rate === 1 && x.perTxCap && x.perTxCap <= 200 && /리터|ℓ|L당/i.test(x.label)) { x.rate = Math.round((x.perTxCap / 1700) * 1000) / 1000; delete x.perTxCap; }
    if (int(r.minAmt)) x.minAmt = int(r.minAmt);
    if (int(r.maxPerMonth, 100)) x.maxPerMonth = int(r.maxPerMonth, 100);
    if (r.online === true) x.online = true;
    if (r.weekend === true) x.weekend = true;
    if (r.overseas === true || /해외/.test(String(r.label || '') + String(r.merch || ''))) { x.overseas = true; delete x.merch; }
    if (x.merch) x.merch = x.merch.split('|').filter((v) => !/^(식당|음식점|식음료|카페|커피전문점|편의점|병원|약국|세탁소|택시|버스|지하철|주유소|충전소|학원|휘트니스센터|피트니스)$/.test(v)).join('|') || undefined;
    if (x.merch === undefined) delete x.merch;
    if (Array.isArray(r.hours) && r.hours.length === 2 && r.hours.every((h) => Number.isInteger(+h) && +h >= 0 && +h <= 24)) x.hours = r.hours.map(Number);
    b.push(x);
  }
  const events = (Array.isArray(o.events) ? o.events : []).slice(0, 8).map((e) => ({
    title: txt(e?.title, 50), benefit: txt(e?.benefit, 80), until: /^\d{4}-\d{2}-\d{2}$/.test(e?.until) ? e.until : null, apply: e?.apply === true,
    merch: merchOf(e?.merch), url: /^https:\/\/[^\s"<>]+$/.test(e?.url || '') ? String(e.url).slice(0, 300) : '',
  })).filter((e) => e.title && !/신규\s*(발급|회원|가입)|카드\s*신청|대출|현금서비스|리볼빙|카드론/.test(e.title + e.benefit));
  return {
    found: b.length > 0, issuer: txt(o.issuer, 20), name: txt(o.name, 40), kind: o.kind === 'check' ? 'check' : 'credit',
    asOf: /^\d{4}-\d{2}(-\d{2})?$/.test(o.asOf) ? o.asOf : null,
    tiers: tiers.length ? tiers : null, excludes: (Array.isArray(o.excludes) ? o.excludes : []).filter((x) => OK_EXCL.includes(x)), b, events,
  };
}
/* 미리 만든 카드 DB(scripts/carddb.js가 매달 만든다): 있으면 검색 없이 바로 돌려준다. 없으면 아래 검색으로 */
let CARDDB = null;
try { CARDDB = require('./_carddb.json'); } catch { CARDDB = null; }
const cardNorm = (s) => String(s || '').toLowerCase().replace(/\((visa|master|마스터|아멕스|amex|kb ?pay|global|play|스카이패스)[^)]*\)/g, '').replace(/[\s·™®&+()]/g, '').replace(/(신한|삼성|현대|kb국민|국민|롯데|하나|우리|nh농협|농협|bc|비씨|ibk|기업|카카오뱅크|토스뱅크|케이뱅크)?(카드)?/, '').replace(/(.{2,}?)((체크)?카드|체크)$/, '$1');
const issuerNorm = (s) => String(s || '').replace(/\s/g, '').replace(/^KB/i, 'KB국민').replace(/카드$/, '').replace(/국민국민/, '국민');
function dbFind(issuer, name) {
  if (!CARDDB || !Array.isArray(CARDDB.cards)) return null;
  const n = cardNorm(name), is = issuerNorm(issuer); if (n.length < 2) return null;
  const pool = CARDDB.cards.filter((c) => !is || issuerNorm(c.issuer).includes(is) || is.includes(issuerNorm(c.issuer)));
  const exact = pool.filter((c) => [c.name, ...(c.alias || [])].some((x) => cardNorm(x) === n));
  if (exact.length === 1) return exact[0];
  const near = pool.filter((c) => [c.name, ...(c.alias || [])].some((x) => { const k = cardNorm(x); return (k.includes(n) || n.includes(k)) && Math.min(k.length, n.length) / Math.max(k.length, n.length) >= 0.6; }));
  return near.length === 1 ? near[0] : null;
}
/* GET ?op=cardlist: 카드 고르기 목록(카드사·이름·종류만). 앱이 이름 칸 아래 후보로 보여 준다. 개인정보 없음, 하루 캐시 */
function cardList(req, res) {
  const cards = (CARDDB?.cards || []).map((c) => ({ i: c.issuer, n: c.name, k: c.kind === 'check' ? 'c' : 'r', ...(c.alias?.length ? { a: c.alias } : {}) }));
  res.setHeader('cache-control', 'public, max-age=3600, s-maxage=86400');
  return res.status(200).json({ m: CARDDB?.m || null, cards });
}
async function cardInfo(req, res) {
  const q = req.query && Object.keys(req.query).length ? req.query : Object.fromEntries(new URL(req.url, 'http://x').searchParams);
  const issuer = txt(q.issuer, 20), name = txt(q.name, 40), m = /^\d{4}-\d{2}$/.test(q.m) ? q.m : day().slice(0, 7);
  // 미리보기 배포에서만: 모델 비교용 model·anon 주소 인자, 캐시 안 함, 걸린 시간·토큰 돌려줌
  const prev = process.env.VERCEL_ENV === 'preview';
  const anon = String(req.headers['x-anon'] || (prev ? q.anon : '') || '').replace(/[^\w-]/g, '').slice(0, 64);
  const model = prev && /^gemini-[\w.-]{3,40}$/.test(q.model || '') ? q.model : null;
  if (name.length < 2 || !anon) return res.status(400).json({ error: 'bad request' });
  const hit = dbFind(issuer, name);
  if (hit && CARDDB.m >= m && !q.fresh) { // DB가 이번 달 것이면 검색·상한 차감 없이
    const { alias, src, note, perks, owner, until, ...card } = hit;
    res.setHeader('cache-control', 'public, max-age=0, s-maxage=86400');
    return res.status(200).json({ m, q: { issuer, name }, found: true, ...card, note: note || '', perks: perks || [], src: (src || []).map((t) => ({ t, u: 'https://' + t })), db: CARDDB.m });
  }
  if (!process.env.GEMINI_API_KEY) return res.status(200).json({ fallback: 'off' });
  const g = await take(anon).catch(() => 'total');
  if (g !== 'ok') return res.status(200).json({ fallback: 'cap', scope: g === 'user' ? 'user' : 'total' });
  const t0 = Date.now();
  const found = await geminiSearch(FIND_SYS(m), `카드: ${issuer} ${name}\n이번 달: ${m}`, model);
  if (!found?.text) return res.status(200).json({ fallback: 'err', ...(prev ? { ms: Date.now() - t0, model } : {}) });
  const t1 = Date.now();
  const json = await gemini({ system_prompt: CARDINFO_SYS(m), prompt: `카드: ${issuer} ${name}\n조사 메모:\n${found.text.slice(0, 12000)}`, max_tokens: 6000, temperature: 0, model: model || CARD_MODEL });
  const out = json ? { text: json, src: found.src, usage: { ...found.usage, json: LAST_USAGE } } : null;
  if (prev && !out) return res.status(200).json({ fallback: 'err', ms: Date.now() - t0, model });
  const o = out && jsonObj(out.text);
  if (!o) return res.status(200).json({ fallback: 'err' });
  const card = cleanCard(o);
  if (prev) return res.status(200).json({ m, q: { issuer, name }, ...card, src: out.src, ms: Date.now() - t0, msSearch: t1 - t0, model: model || CARD_MODEL, usage: out.usage, memo: found.text.slice(0, 1500) });
  res.setHeader('cache-control', 'public, max-age=0, s-maxage=2592000');
  res.setHeader('cdn-cache-control', 'max-age=2592000');
  return res.status(200).json({ m, q: { issuer, name }, ...card, src: out.src });
}
module.exports._cleanCard = cleanCard;
module.exports._card = { FIND_SYS, CARDINFO_SYS, cleanCard, jsonObj, dbFind, cardNorm, issuerNorm, CATS };
