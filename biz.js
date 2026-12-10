/* 개인사업자 세무 도우미 (추정치). 기준: 2026년 귀속. 세무 자문 아님.
   - 장부에서 '사업' 표시된 입금=매출(부가세 포함 금액), 지출=경비로 본다.
   - 일반과세: 부가세 = 매출×10/110 − 과세 경비×10/110 (면세·이자·송금·저축은 매입세액 없음으로 봄)
   - 간이과세: 납부세액 = 매출×업종 부가가치율×10% − 과세 경비×0.5%, 연 매출 4,800만 원 미만이면 납부 면제
   - 종합소득세: (매출 − 경비 − 부가세) − 기본공제 150만 원 → 누진세율, 지방소득세 10% 더함 */
(function (root) {
  const YEAR = 2026, AS_OF = '2026-12-10';
  const DISCLAIMER = `${YEAR}년 귀속 기준 장부로 낸 추정이며 세무 자문이 아니에요. 실제 신고는 홈택스나 세무사와 확인하세요.`;
  const BRACKETS = [[14e6, 0.06, 0], [50e6, 0.15, 1.26e6], [88e6, 0.24, 5.76e6], [150e6, 0.35, 15.44e6], [300e6, 0.38, 19.94e6], [500e6, 0.4, 25.94e6], [1e9, 0.42, 35.94e6], [Infinity, 0.45, 65.94e6]];
  const SIMPLE_RATE = { retail: [0.15, '소매·음식점'], make: [0.2, '제조·숙박'], service: [0.3, '건설·운수·정보통신'], pro: [0.4, '전문서비스·부동산임대 등'] };
  const NO_VAT = new Set(['loan', 'save', 'send', 'health', 'edu', 'kid', 'gift', 'salary', 'allow']);
  const isSale = (t) => t.biz && (t.t === 'in');
  const isCost = (t) => t.biz && (t.t === 'spend' || t.t === 'out');
  const vatPart = (amt) => Math.round((amt * 10) / 110);
  function incomeTax(base) {
    if (base <= 0) return 0;
    const [, r, d] = BRACKETS.find(([lim]) => base <= lim);
    return Math.max(0, Math.round(base * r - d));
  }
  // 부가세 과세기간 (일반: 1~6월 / 7~12월, 간이: 1년)
  function vatPeriod(type, today) {
    const y = +today.slice(0, 4), h1 = today.slice(5, 7) <= '06';
    if (type === 'simple') return { from: `${y}-01-01`, to: `${y}-12-31`, label: `${y}년`, due: `${y + 1}-01-25` };
    return h1 ? { from: `${y}-01-01`, to: `${y}-06-30`, label: `${y}년 1기`, due: `${y}-07-25` } : { from: `${y}-07-01`, to: `${y}-12-31`, label: `${y}년 2기`, due: `${y + 1}-01-25` };
  }
  function estimate(txs, opt, today) {
    const type = opt.type === 'simple' ? 'simple' : 'general';
    const p = vatPeriod(type, today), y = today.slice(0, 4);
    const inP = txs.filter((t) => t.date >= p.from && t.date <= p.to), inY = txs.filter((t) => t.date.slice(0, 4) === y);
    const sales = inP.filter(isSale).reduce((a, t) => a + t.amt, 0);
    const costVat = inP.filter((t) => isCost(t) && !NO_VAT.has(t.cat)).reduce((a, t) => a + t.amt, 0);
    let vat;
    if (type === 'simple') {
      const rate = (SIMPLE_RATE[opt.sector] || SIMPLE_RATE.retail)[0];
      vat = sales < 48e6 ? 0 : Math.max(0, Math.round(sales * rate * 0.1 - costVat * 0.005));
    } else vat = Math.round(vatPart(sales) - vatPart(costVat));
    const ySales = inY.filter(isSale).reduce((a, t) => a + t.amt, 0), yCost = inY.filter(isCost).reduce((a, t) => a + t.amt, 0);
    const supply = type === 'general' ? ySales - vatPart(ySales) : ySales; // 일반과세 매출은 부가세 빼고 소득
    const costNet = type === 'general' ? yCost - vatPart(inY.filter((t) => isCost(t) && !NO_VAT.has(t.cat)).reduce((a, t) => a + t.amt, 0)) : yCost;
    const profit = Math.max(0, supply - costNet), base = Math.max(0, profit - 1.5e6);
    const it = incomeTax(base), local = Math.round(it * 0.1);
    return { type, period: p, sales, costVat, vat, year: +y, ySales, yCost, profit, base, incomeTax: it, localTax: local, totalIncomeTax: it + local };
  }
  // 다가오는 신고·납부 (주말·공휴일이면 다음 평일로 미뤄질 수 있음)
  function schedule(opt, today) {
    const y = +today.slice(0, 4); const L = [];
    for (const yy of [y, y + 1]) {
      L.push({ on: `${yy}-01-25`, t: opt.type === 'simple' ? `부가세 신고·납부 (${yy - 1}년 간이)` : `부가세 확정 신고 (${yy - 1}년 2기)` });
      L.push({ on: `${yy}-05-31`, t: `종합소득세 신고 (${yy - 1}년 소득)` });
      if (opt.type !== 'simple') { L.push({ on: `${yy}-04-25`, t: '부가세 예정 고지 납부 (1기)' }); L.push({ on: `${yy}-07-25`, t: `부가세 확정 신고 (${yy}년 1기)` }); L.push({ on: `${yy}-10-25`, t: '부가세 예정 고지 납부 (2기)' }); }
      else L.push({ on: `${yy}-07-25`, t: '간이 예정 부과 납부 (해당 시)' });
      L.push({ on: `${yy}-11-30`, t: '종합소득세 중간예납' });
    }
    return L.filter((x) => x.on >= today).sort((a, b) => (a.on < b.on ? -1 : 1));
  }
  const api = { YEAR, AS_OF, DISCLAIMER, SIMPLE_RATE, estimate, schedule, incomeTax, vatPeriod };
  if (typeof module !== 'undefined') module.exports = api; else root.GGBBiz = api;
})(typeof window !== 'undefined' ? window : globalThis);
