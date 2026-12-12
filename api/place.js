/* 근처 가게 2~3곳 (카카오 로컬 카테고리 검색, Vercel 함수).
   - 폰은 위치를 약 100m(소수 셋째 자리)로 반올림해 보낸다. 여기서도 다시 반올림하고, 저장·로그는 하지 않는다.
   - 키는 Vercel 환경변수 KAKAO_REST_KEY에만. 없으면 { off: true }.
   - 결과: [{ name, place(버저 장소 id), dist(m) }] 가까운 순 최대 5개. */
const ORIGINS = (process.env.AI_ORIGINS || 'https://daewon-yoon.github.io,https://budger-eta.vercel.app,https://mybudger.vercel.app').split(',');
// 카카오 카테고리 코드 → 버저 장소
const CODES = { CS2: 'conv', CE7: 'cafe', FD6: 'food', MT1: 'groc', OL7: 'fuel', PM9: 'health', HP8: 'health' };
module.exports = async (req, res) => {
  const o = req.headers.origin; if (o && ORIGINS.includes(o)) res.setHeader('access-control-allow-origin', o);
  res.setHeader('cache-control', 'no-store');
  const key = process.env.KAKAO_REST_KEY;
  if (!key) return res.status(200).json({ off: true });
  const q = req.query || {};
  const r3 = (v) => Math.round(+v * 1000) / 1000;
  const x = r3(q.x), y = r3(q.y);
  if (!Number.isFinite(x) || !Number.isFinite(y) || x < 124 || x > 132 || y < 33 || y > 39) return res.status(400).json({ error: 'bad' });
  try {
    const all = await Promise.all(Object.entries(CODES).map(async ([code, place]) => {
      const u = `https://dapi.kakao.com/v2/local/search/category.json?category_group_code=${code}&x=${x}&y=${y}&radius=120&sort=distance&size=3`;
      const r = await fetch(u, { headers: { authorization: `KakaoAK ${key}` }, signal: AbortSignal.timeout(4000) });
      const j = await r.json().catch(() => ({}));
      return (j.documents || []).map((d) => ({ name: String(d.place_name || '').slice(0, 40), place, dist: +d.distance || 0 }));
    }));
    const out = all.flat().filter((d) => d.name).sort((a, b) => a.dist - b.dist).slice(0, 5);
    return res.status(200).json({ places: out });
  } catch {
    return res.status(200).json({ places: [], error: 'kakao' });
  }
};
