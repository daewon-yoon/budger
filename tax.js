/* Budger 세무 오소리 — 연말정산 카드 소득공제 추정 (기기 안, 순수 함수)
   규칙 원본: tax/rules-2026.json (기획팀, 매년 교체). 세무 자문 아님. */
(function (root) {
  const RULES = {"year": 2026, "settlement": "2027-01~02 연말정산", "asOf": "2026-12-09", "disclaimer": "2026년 귀속 기준 안내이며 세무 자문이 아니에요. 정확한 금액은 홈택스와 회사 연말정산 안내로 확인하세요.", "cardDeduction": {"thresholdRateOfGrossPay": 0.25, "thresholdFillOrder": ["credit", "debit", "cash_receipt"], "rates": {"credit": 0.15, "debit": 0.3, "cash_receipt": 0.3, "local_currency": 0.3, "culture": {"rate": 0.3, "maxGrossPay": 70000000}, "traditional_market": 0.4, "public_transport": 0.4}, "baseLimit": [{"maxGrossPay": 70000000, "byChildren": [3000000, 3500000, 4000000]}, {"maxGrossPay": null, "byChildren": [2500000, 2750000, 3000000]}], "extraLimit": [{"maxGrossPay": 70000000, "amount": 3000000, "items": ["traditional_market", "public_transport", "culture"]}, {"maxGrossPay": null, "amount": 2000000, "items": ["traditional_market", "public_transport"]}], "notes": ["local_currency(지역사랑상품권) 공제율은 체크카드와 같은 30%로 안내, 확인 필요", "2027년 귀속 정부안(국회 확정 전): 대중교통 40% 우대 폐지, 문화비 소득요건 폐지, 추가 한도 축소"]}, "rentCredit": {"maxGrossPay": 80000000, "annualLimit": 10000000, "rates": [{"maxGrossPay": 55000000, "rate": 0.17}, {"maxGrossPay": 80000000, "rate": 0.15}]}, "medicalCredit": {"thresholdRateOfGrossPay": 0.03, "rate": null, "notes": ["공제율·한도는 확인 후 채울 것"]}, "sources": ["https://tilnote.io/pages/6b0f6515e964421aa77d8127", "https://www.taxnet.co.kr/contents/taxnetpost/post-detail?id=3055"], "housingLoans": {"mortgageInterestDeduction": {"name": "장기주택저당차입금 이자상환액 소득공제", "eligibility": "12/31 기준 무주택 또는 1주택 세대의 세대주(요건 충족 세대원 가능), 취득 당시 기준시가 6억 원 이하", "limits": [{"minYears": 15, "fixedRate": true, "noGracePeriod": true, "limit": 20000000}, {"minYears": 15, "fixedRateOrNoGrace": true, "limit": 18000000}, {"minYears": 15, "other": true, "limit": 8000000}, {"minYears": 10, "fixedRateOrNoGrace": true, "limit": 6000000}], "rate": 1.0, "verified": "블로그 정리(2025 귀속 기준). 2026 귀속 동일 여부 확인 필요", "source": "https://jab-guyver.co.kr/6551"}, "leaseLoanRepaymentDeduction": {"name": "주택임차차입금 원리금상환액 소득공제", "rate": 0.4, "limit": 4000000, "sharedLimitWith": ["housingSubscriptionSavings"], "eligibility": "12/31 기준 무주택 세대주(요건 충족 세대원 가능), 국민주택규모(85㎡, 비수도권 읍면 100㎡) 이하, 입주·전입일 전후 3개월 내 차입, 임대인 계좌로 직접 입금", "source": "https://www.ajd.co.kr/contents/basic-tip/detail/97318"}}, "dsr": {"asOf": "2026-11-10", "limits": {"bank": 0.4, "nonBank": 0.5}, "appliesWhenTotalLoansOver": 100000000, "minusAccountCountsAs": "limit", "stressRateForLimitCalcOnly": {"general": 0.015, "capitalAreaMortgage": 0.03, "regionalMortgage": 0.0075, "regionalValidUntil": "2026-12-31", "nextUpdate": "매년 6월·12월 은행연합회 공시"}, "disclaimer": "참고치예요. 실제 한도는 금융회사 심사로 정해져요.", "source": "https://braindetox.kr/posts/dsr_eligibility.html"}, "bizExpense": {"asOf": "2026-12-12", "verified": false, "qualifiedProofOver": 30000, "qualifiedProofOverProposed2026": 50000, "condolenceNoProofMax": 200000, "condolenceNoProofMaxProposed2026": 300000, "proofTypes": ["신용·체크카드(사업용 등록)", "현금영수증(지출증빙)", "세금계산서", "계산서"], "entertainmentBaseLimit": {"sme": 36000000, "other": 12000000, "note": "수입금액 비율 한도 별도, 확인 필요"}, "personalUseExcluded": ["가사 관련 지출", "개인 식비(혼자)", "가족 생활비"]}, "compliance": {"law": "세무사법(2025-12-02 국회 통과 개정)", "bannedTerms": ["세무사", "세무법인", "세무대리", "세금신고 대행", "절세전문", "세금환급", "기장대행"], "rule": "화면·알림·AI 답 어디에서도 위 단어로 버저를 소개하지 않는다. 개인 맞춤 결론 대신 일반 정보·시나리오·출처, 마지막에 '국세청 안내 확인'.", "noProductNudge": ["IRP", "연금저축", "ISA", "보험", "대출 상품"]}, "gift": {"asOf": "2026-12-12", "verified": false, "note": "증여재산공제는 수증자 기준 10년 합산. 일반 정보, 개인 적용은 국세청 안내로 확인.", "deduction10y": {"spouse": 600000000, "adultLinealDescendant": 50000000, "minorLinealDescendant": 20000000, "linealAscendant": 50000000, "otherRelative": 10000000}, "otherRelativeScope": "6촌 이내 혈족, 4촌 이내 인척(사위·며느리 포함)", "marriageBirth": {"amount": 100000000, "from": "직계존속", "window": "혼인신고일 전후 2년 또는 출생일부터 2년", "combinedLifetime": true, "since": "2024-01-01"}, "rates": [[100000000, 0.1, 0], [500000000, 0.2, 10000000], [1000000000, 0.3, 60000000], [3000000000, 0.4, 160000000], [null, 0.5, 460000000]], "generationSkipSurcharge": {"rate": 0.3, "minorOver2bil": 0.4, "note": "조부모→손주 할증"}, "filing": {"deadline": "증여일이 속한 달의 말일부터 3개월", "filingCredit": 0.03}}, "familyLoan": {"asOf": "2026-12-12", "verified": false, "appropriateRate": 0.046, "benefitThresholdPerYear": 10000000, "breakEvenPrincipalZeroInterest": 217391304, "evidence": ["차용증(확정일자)", "이자 계좌 이체 기록", "원금 상환 기록·상환 계획"], "risk": "상환 기록이 없으면 원금 전체가 증여로 볼 수 있음"}};
  const TRANSIT = /버스|지하철|티머니|캐시비|교통카드|코레일|KTX|SRT|고속버스|시외버스|레일플러스/i;
  const MARKET = /전통시장|시장(?!\s*마트)|재래시장/;
  const cardType = (a) => (a && (a.cardType || (/체크|debit/i.test(a.name || '') ? 'debit' : 'credit')));
  // 거래 한 건이 어느 공제 바구니에 들어가는지
  function bucket(t, a) {
    if (!a || (t.t !== 'spend' && t.t !== 'refund')) return null;
    let b = null;
    if (a.kind === 'local') b = 'local_currency';
    else if (a.kind === 'card') b = cardType(a) === 'debit' ? 'debit' : 'credit';
    else if (a.kind === 'cash' && t.receipt) b = 'cash_receipt';
    if (!b) return null;
    if (TRANSIT.test(t.merchant || '')) return 'public_transport';
    if (MARKET.test(t.merchant || '')) return 'traditional_market';
    return b;
  }
  function usage(txs, accs, year) {
    const u = { credit: 0, debit: 0, cash_receipt: 0, local_currency: 0, traditional_market: 0, public_transport: 0 };
    const A = Object.fromEntries(accs.map((a) => [a.id, a]));
    for (const t of txs) {
      if (!t.date || t.date.slice(0, 4) !== String(year)) continue;
      const b = bucket(t, A[t.acc]); if (!b) continue;
      u[b] += t.t === 'refund' ? -t.amt : t.amt;
    }
    return u;
  }
  const rateOf = (k) => { const r = RULES.cardDeduction.rates[k]; return typeof r === 'number' ? r : r.rate; };
  function limits(gross, children = 0) {
    const cd = RULES.cardDeduction, c = Math.min(2, children);
    const base = cd.baseLimit.find((x) => x.maxGrossPay == null || gross <= x.maxGrossPay).byChildren[c];
    const extra = cd.extraLimit.find((x) => x.maxGrossPay == null || gross <= x.maxGrossPay).amount;
    return { base, extra };
  }
  // 총급여 대비 25% 문턱, 예상 공제액
  function estimate(u, gross, children = 0) {
    const threshold = Math.round(gross * RULES.cardDeduction.thresholdRateOfGrossPay);
    const order = ['credit', 'debit', 'cash_receipt', 'local_currency', 'traditional_market', 'public_transport'];
    const used = order.reduce((a, k) => a + Math.max(0, u[k] || 0), 0);
    let left = threshold, gen = 0, spc = 0;
    for (const k of order) {
      const amt = Math.max(0, u[k] || 0); const eat = Math.min(left, amt); left -= eat;
      const d = (amt - eat) * rateOf(k);
      if (k === 'traditional_market' || k === 'public_transport') spc += d; else gen += d;
    }
    const L = limits(gross, children);
    const deduction = Math.round(Math.min(gen + spc, L.base) + Math.min(Math.max(0, gen + spc - L.base), spc, L.extra));
    return { threshold, used, over: used >= threshold, toGo: Math.max(0, threshold - used), deduction, limit: L.base, extra: L.extra };
  }
  // 기록 카드에 붙일 한 줄
  function diffLine(t, a, ctx = {}) {
    if (RULES.year !== ctx.year) return '';
    const b = bucket(t, a);
    const amt = t.amt || 0; if (t.t !== 'spend' || amt <= 0) return '';
    const won = (n) => Math.round(n).toLocaleString('ko-KR') + '원';
    const est = ctx.gross ? estimate(ctx.usage, ctx.gross, ctx.children) : null;
    if (b === 'credit') {
      if (est && !est.over) return '';
      return `체크카드였으면 공제 +${won(amt * (rateOf('debit') - rateOf('credit')))}${est ? '' : ' · 문턱 넘은 뒤 기준'}`;
    }
    if (a && a.kind === 'cash' && !t.receipt) return `현금영수증 받으면 공제 +${won(amt * rateOf('cash_receipt'))}${est ? '' : ' · 문턱 넘은 뒤 기준'}`;
    if ((b === 'debit' || b === 'local_currency') && est && est.over) return `공제 +${won(amt * rateOf(b))} 쌓였어요`;
    if ((b === 'public_transport' || b === 'traditional_market') && (!est || est.over)) return `${b === 'public_transport' ? '대중교통' : '전통시장'} 공제율 ${rateOf(b) * 100}%예요`;
    return '';
  }
  // 결제 순간 추천
  function payAdvice(est, hasLocal) {
    if (!est) return hasLocal ? '지역화폐가 있으면 지역화폐가 할인과 공제(30%) 둘 다 챙겨요.' : '총급여를 알려 주면 문턱 기준으로 골라 드려요.';
    if (!est.over) return `공제 문턱까지 ${Math.round(est.toGo).toLocaleString('ko-KR')}원 남았어요. 그 전엔 혜택 큰 신용카드가 유리해요.`;
    return `문턱을 넘었어요. 이제는 ${hasLocal ? '지역화폐나 ' : ''}체크카드·현금영수증이 공제가 두 배(30%)예요.`;
  }
  const api = { RULES, bucket, usage, estimate, diffLine, payAdvice, cardType, rateOf };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.GGBTax = api;
})(typeof self !== 'undefined' ? self : this);
