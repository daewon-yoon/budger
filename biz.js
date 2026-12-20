/* 개인사업자 세무 도우미 (추정치). 기준: 2026년 귀속. 세무 자문 아님.
   - 장부에서 '사업' 표시된 입금=매출(부가세 포함 금액), 지출=경비로 본다.
   - 일반과세: 부가세 = 매출×10/110 − 과세 경비×10/110 (면세·이자·송금·저축은 매입세액 없음으로 봄)
   - 간이과세: 납부세액 = 매출×업종 부가가치율×10% − 과세 경비×0.5%, 연 매출 4,800만 원 미만이면 납부 면제
   - 종합소득세: (매출 − 경비 − 부가세) − 기본공제 150만 원 → 누진세율, 지방소득세 10% 더함 */
(function (root) {
  const YEAR = 2026, AS_OF = '2026-12-10';
  const DISCLAIMER = `${YEAR}년 귀속 기준 장부로 낸 추정이에요. 버저는 알려 드리기만 해요. 신고는 홈택스에서.`;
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

  /* 비용처리 메모 (specs/10 §1): [사업용|개인|일부] · 계정 · 증빙 (+ 확인 필요). 일반 정보 — 개인 결론 아님.
     R = rules-2026.json bizExpense, ctx = { entYear: 올해 접대비 누적 } */
  const CONDOLENCE = /축의|조의|부의|경조|화환|결혼|장례/;
  const FUEL = /주유|오일|에너지|칼텍스|S-OIL|에쓰오일|충전소/i;
  function classifyExpense(t, a, R = {}, ctx = {}) {
    if (!t || !['spend', 'out'].includes(t.t)) return null;
    const bizAcc = !!(a && a.biz), marked = t.biz === true;
    if (!bizAcc && !marked) return null;
    if (t.biz === false) return { kind: '개인', account: '개인 지출', proof: '', check: false, line: '개인 · 뺄 둠' };
    const personal = (acct) => ({ kind: '개인', account: acct, proof: '', check: false, line: '개인 · 뺄 둠' });
    const over = R.qualifiedProofOver || 30000, condMax = R.condolenceNoProofMax || 200000, entLimit = (R.entertainmentBaseLimit || {}).sme || 36000000;
    const m = t.merchant || '';
    let kind = '사업용', account = '소모품비', check = false, extra = '';
    if (t.cat === 'gift' || CONDOLENCE.test(m)) { account = '경조사비'; extra = t.amt <= condMax ? '청첩장·부고 사진 남기기' : `${Math.round(condMax / 1e4)}만 원 넘는 몫은 증빙 필요`; }
    else if (t.cat === 'food' || t.cat === 'deliv') { if (marked) { account = '접대비'; const used = (ctx.entYear || 0); extra = used <= entLimit ? `접대비 한도 안 · 올해 ${Math.round(used / 1e4)}만 / ${Math.round(entLimit / 1e4)}만` : '접대비 한도 넘음'; } else { kind = '개인'; account = '식비'; extra = '혼자 식사면 가사 관련으로 볼 가능성'; } }
    else if (t.cat === 'cafe') { if (marked) account = '회의비'; else { kind = '개인'; account = '카페'; } }
    else if (t.cat === 'trans') { if (FUEL.test(m)) { kind = '일부'; account = '차량유지비'; check = true; } else account = '여비교통비'; }
    else if (t.cat === 'subs' || t.cat === 'home') { kind = '일부'; account = t.cat === 'subs' ? '통신비' : '지급임차료·관리비'; check = true; }
    else if (t.cat === 'groc' || t.cat === 'health' || t.cat === 'beauty' || t.cat === 'kid') { kind = '개인'; account = '가사 관련'; }
    else if (t.cat === 'edu') account = '교육훈련비';
    else if (t.cat === 'fun' || t.cat === 'date') { kind = '개인'; account = '여가'; }
    let proof = '';
    if (kind !== '개인') {
      const card = a && (a.kind === 'card' || a.kind === 'bank' || a.kind === 'local');
      const big = t.amt > over && account !== '경조사비';
      if (card) proof = '카드 증빙'; else if (t.receipt) proof = '현금영수증'; else if (t.proofKind) proof = t.proofKind; // 세금계산서·계산서
      else if (t.proof === 'photo') { proof = big ? '영수증 사진 · 적격증빙 아님' : '영수증 사진'; if (big) check = true; }
      else if (big) proof = '증빙 부족'; else proof = '영수증 보관';
    }
    if (kind === '개인') return personal(account);
    const parts = [kind, account, proof || '', extra, check ? '확인 필요' : ''].filter(Boolean);
    return { kind, account, proof, check, short: proof === '증빙 부족', line: parts.join(' · ') };
  }
  /* 증빙 모으기: 올해 사업 경비를 증빙 상태로 묶음. need = 3만 원 넘는데 적격증빙 없음 */
  function proofList(txs, accOf, R = {}, year) {
    const out = { need: [], weak: [], ok: [], sum: 0 };
    for (const t of txs) {
      if (t.deleted || !t.date || (year && t.date.slice(0, 4) !== String(year))) continue;
      const m = classifyExpense(t, accOf(t.acc), R, {}); if (!m || m.kind === '개인') continue;
      out.sum += t.amt; const row = { t, m };
      if (m.proof === '증빙 부족') out.need.push(row); else if (m.check || /적격증빙 아님|영수증 보관/.test(m.proof)) out.weak.push(row); else out.ok.push(row);
    }
    const by = (a, b) => (a.t.date < b.t.date ? 1 : -1); out.need.sort(by); out.weak.sort(by); out.ok.sort(by);
    return out;
  }
  function proofCsv(rows, accOf) {
    const q = (v) => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`;
    const head = ['날짜', '가게', '금액', '결제수단', '구분', '계정', '증빙', '메모'];
    return '\ufeff' + [head, ...rows.map(({ t, m }) => [t.date, t.merchant || '', t.amt, (accOf(t.acc) || {}).name || '', m.kind, m.account, m.proof || '', t.memo || ''])].map((r) => r.map(q).join(',')).join('\r\n');
  }
  const api = { YEAR, AS_OF, DISCLAIMER, SIMPLE_RATE, estimate, schedule, incomeTax, vatPeriod, classifyExpense, proofList, proofCsv };
  if (typeof module !== 'undefined') module.exports = api; else root.GGBBiz = api;
})(typeof window !== 'undefined' ? window : globalThis);
