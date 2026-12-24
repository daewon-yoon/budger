/* 생리 예측 비교: 단순 평균(v131~132) 대 통계 모델(cycle.js predict). 전부 합성 — 실제 사람의 기록이 아니라 논문 값에 맞춰 만든 가상 사람이라, 실제 정확도가 아니라 두 방식의 차이만 본다.
   앱 모델과 다른 방식으로 만든다: 나이대별 평균(PMC6710244 표 2) + 오른쪽으로 긴 꼬리 + 2%는 크게 튄 달 + 적기를 빠뜨린 달.
   node tests/cycle-eval.js */
const C = require('../cycle.js');
let seed; const R = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return (seed + 0.5) / 4294967296; }, N = () => Math.sqrt(-2 * Math.log(R())) * Math.cos(2 * Math.PI * R());
const mean6 = (g) => { let a = g.filter((d) => d >= 20 && d <= 45).slice(-6); if (!a.length) a = g.filter((d) => d >= 15 && d <= 60).slice(-6); return a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : 28; };
const AGES = [[30.3, 1.15], [29.9, 1.1], [29.2, 1], [28.2, 0.9], [27.4, 0.95]];
function person(skip, wild) {
  const [m, k] = AGES[Math.floor(R() * 5)], mu = m + 2.6 * N(), sd = k * (wild ? 5 : 2.2) * Math.exp(0.55 * N());
  const one = () => { let d = mu - 0.25 * sd + sd * N() * 0.85 + (R() < 0.25 ? -Math.log(R()) * sd : 0); if (R() < 0.02) d += 5 + R() * 15; return Math.min(90, Math.max(17, Math.round(d))); };
  return () => { let d = one(), s = 0; while (R() < skip && s < 2) { d += one(); s++; } return [d, s]; };
}
function run(title, skip, wild, people = 1500) {
  seed = 7; const out = {};
  for (let i = 0; i < people; i++) {
    const f = person(skip, wild), all = Array.from({ length: 13 }, f);
    for (const n of [0, 1, 2, 3, 6, 12]) {
      const [y, s] = all[n]; if (s) continue; // 정답은 빠뜨리지 않은 주기만
      const g = all.slice(0, n).map((x) => x[0]), p = C.predict(g, 28), a = Math.abs(mean6(g) - y), b = Math.abs(p.len - y), r = (out[n] ||= [0, 0, 0, 0, 0, 0, 0, 0]);
      [1, a, b, a <= 2, b <= 2, a >= 7, b >= 7, b <= p.w].forEach((v, j) => { r[j] += +v; });
    }
  }
  console.log(title); console.table(Object.entries(out).map(([n, r]) => { const pc = (j) => Math.round((100 * r[j]) / r[0]) + '%', d = (j) => +(r[j] / r[0]).toFixed(1); return { '적은 간격': +n, '평균 오차(옛)': d(1), '평균 오차(새)': d(2), '이틀 안(옛)': pc(3), '이틀 안(새)': pc(4), '이레 넘게 틀림(옛)': pc(5), '이레 넘게 틀림(새)': pc(6), '말한 범위에 듦': pc(7) }; }));
}
run('보통: 스무 번에 한 번 빠뜨림', 0.05, false); run('자주 빠뜨림: 다섯 번에 한 번', 0.2, false); run('들쭉날쭉한 사람', 0.05, true);
