/* 공개 설정 (Vercel). Supabase 주소와 공개(anon) 키만 돌려준다. 공개 저장소에 키를 두지 않으려고 env에서 읽는다.
   anon 키는 원래 브라우저에 가는 공개용 키이고, 테이블은 막혀 있으며 함수(RPC)로만 암호문이 오간다. */
const ORIGINS = (process.env.AI_ORIGINS || 'https://daewon-yoon.github.io,https://budger-eta.vercel.app,https://mybudger.vercel.app').split(',');
module.exports = (req, res) => {
  const o = req.headers.origin; if (o && ORIGINS.includes(o)) { res.setHeader('access-control-allow-origin', o); res.setHeader('vary', 'origin'); }
  res.setHeader('cache-control', 'public, max-age=300');
  res.status(200).json({ supabaseUrl: process.env.SUPABASE_URL || '', supabaseAnonKey: process.env.SUPABASE_ANON_KEY || '' });
};
