/* 공개 설정 (Vercel). Supabase 주소와 공개(anon) 키만 돌려준다. 공개 저장소에 키를 두지 않으려고 env에서 읽는다.
   anon 키는 원래 브라우저에 가는 공개용 키이고, 테이블은 막혀 있으며 함수(RPC)로만 암호문이 오간다. */
const ORIGINS = (process.env.AI_ORIGINS || 'https://daewon-yoon.github.io,https://budger-eta.vercel.app,https://mybudger.vercel.app').split(',');
module.exports = (req, res) => {
  const o = req.headers.origin; if (o && ORIGINS.includes(o)) { res.setHeader('access-control-allow-origin', o); res.setHeader('vary', 'origin'); }
  res.setHeader('cache-control', 'public, max-age=300');
  // ?health=1: 환경변수가 '있는지'만(값은 절대 안 줌). 배포·팀 이전 뒤 점검용
  if (req.query && req.query.health) { const has = (k) => !!process.env[k]; res.setHeader('cache-control', 'no-store'); return res.status(200).json({ ok: true, env: { SUPABASE_URL: has('SUPABASE_URL'), SUPABASE_ANON_KEY: has('SUPABASE_ANON_KEY'), AI: has('GEMINI_API_KEY') || has('FAL_KEY'), CODEF: has('CODEF_CLIENT_ID') || has('CODEF_ID'), KAKAO: has('KAKAO_REST_KEY') }, region: process.env.VERCEL_REGION || '' }); }
  res.status(200).json({ supabaseUrl: process.env.SUPABASE_URL || '', supabaseAnonKey: process.env.SUPABASE_ANON_KEY || '',
    codef: !!(process.env.CODEF_CLIENT_ID && process.env.CODEF_PUBLIC_KEY) }); // 은행·카드 연결이 켜져 있는지만(키 값은 안 줌). 꺼져 있으면 앱이 단추를 숨긴다
};
