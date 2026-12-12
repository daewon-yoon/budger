/* 증여 계산 (specs/10 §4.2). 기기 안 순수 함수 — 가족 금액은 서버·AI로 가지 않는다. 일반 정보, 신고는 홈택스에서.
   규칙: tax.js RULES.gift / familyLoan (2026 기준, verified:false) */
(function (root) {
  const T = typeof module !== 'undefined' ? require('./tax.js') : root.GGBTax;
  const G = () => T.RULES.gift, FL = () => T.RULES.familyLoan;
  const DAY = 864e5;
  const addYears = (d, n) => { const [y, m, dd] = d.split('-').map(Number); return `${y + n}-${String(m).padStart(2, '0')}-${String(dd).padStart(2, '0')}`; };
  // 10년 공제 한도 (받는 사람 기준)
  function deduction(rel, adult = true) {
    const d = G().deduction10y;
    if (rel === 'spouse') return d.spouse;
    if (rel === 'child' || rel === 'grandchild') return adult ? d.adultLinealDescendant : d.minorLinealDescendant;
    if (rel === 'parent') return d.linealAscendant;
    return d.otherRelative; // childSpouse(사위·며느리)·other
  }
  // 10년 창: 남은 공제와 다음 창이 열리는 날(가장 오래된 증여 + 10년)
  function remaining(p, today) {
    const from = addYears(today, -10);
    const inWin = (p.gifts || []).filter((g) => g.date > from && g.date <= today && !g.marriage).sort((a, b) => a.date.localeCompare(b.date));
    const used = inWin.reduce((a, g) => a + (+g.amount || 0), 0), limit = deduction(p.rel, p.adult !== false);
    return { limit, used, left: Math.max(0, limit - used), nextOpen: inWin.length ? addYears(inWin[0].date, 10) : null };
  }
  // 누진 세액 (과세표준 base), 손주는 할증. afterCredit = 기한 안 신고 3% 공제 뒤
  function tax(base, opt = {}) {
    if (base <= 0) return { tax: 0, afterCredit: 0, rate: 0 };
    const r = G().rates.find(([lim]) => lim == null || base <= lim);
    let t = base * r[1] - r[2];
    if (opt.grandchild) t *= 1 + (opt.minor && base > 2e9 ? G().generationSkipSurcharge.minorOver2bil : G().generationSkipSurcharge.rate);
    t = Math.round(t);
    return { tax: t, afterCredit: Math.round(t * (1 - G().filing.filingCredit)), rate: r[1] };
  }
  const taxFor = (p, amount, today) => { const left = today ? remaining(p, today).left : deduction(p.rel, p.adult !== false); return tax(amount - left, { grandchild: p.rel === 'grandchild', minor: p.adult === false }).tax; };
  // 한 명에게 전부 vs 여러 명에게 나누기: 공제 남은 만큼 먼저 채우고, 나머지는 과세표준 낮은 사람부터 고르게
  function splitCompare(total, people, today) {
    if (!people.length) return null;
    const one = people.find((p) => p.rel === 'child') || people[0];
    const single = taxFor(one, total, today);
    const left = people.map((p) => (today ? remaining(p, today).left : deduction(p.rel, p.adult !== false)));
    const give = left.map((l) => 0); let rest = total;
    left.forEach((l, i) => { const g = Math.min(l, rest); give[i] += g; rest -= g; });
    // 나머지: 1만 원씩 가장 낮은 과세표준(받은 것 − 공제)에게 — 사람 수가 적어 반복이 싸다
    const step = Math.max(10000, Math.round(rest / 2000 / 10000) * 10000);
    while (rest > 0) { let k = 0, best = Infinity; give.forEach((g, i) => { const base = g - left[i]; if (base < best) { best = base; k = i; } }); const s = Math.min(step, rest); give[k] += s; rest -= s; }
    const rows = people.map((p, i) => ({ name: p.name, rel: p.rel, amount: give[i], tax: taxFor(p, give[i], today) }));
    const splitTax = rows.reduce((a, r) => a + r.tax, 0);
    return { total, single: { name: one.name, tax: single }, rows, splitTax, saved: single - splitTax };
  }
  // 혼인·출산 공제: 결혼일(혼인신고) 앞뒤 2년이면 +1억 (평생 한 번)
  function marriageExtra(p, today) {
    if (!p.weddingDate || (p.gifts || []).some((g) => g.marriage)) return 0;
    const d = Math.abs(Date.parse(today) - Date.parse(p.weddingDate)) / DAY;
    return d <= 731 ? G().marriageBirth.amount : 0;
  }
  // 가족 대출: 적정 이자(4.6%)와의 차이가 연 1천만 원 미만이면 증여 아님
  function loanSafe(principal, yearlyInterest = 0) {
    const f = FL(), benefit = principal * f.appropriateRate - yearlyInterest;
    return { benefit: Math.round(benefit), ok: benefit < f.benefitThresholdPerYear, zeroInterestMax: f.breakEvenPrincipalZeroInterest };
  }
  // 신고 마감: 증여일이 속한 달 말일부터 3개월
  function deadline(date) { const [y, m] = date.split('-').map(Number); const e = new Date(y, m + 3, 0); return `${e.getFullYear()}-${String(e.getMonth() + 1).padStart(2, '0')}-${String(e.getDate()).padStart(2, '0')}`; }
  const api = { deduction, remaining, tax, splitCompare, marriageExtra, loanSafe, deadline };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.GGBGift = api;
})(typeof window !== 'undefined' ? window : globalThis);
