/* 카드 혜택 도우미 (specs/badger-agent-spec.md 3절). 카드는 상품명만 — 번호·유효기간 없음.
   카탈로그는 공개된 혜택 요약(기준일 asOf)이라 실제와 다를 수 있다. 한도·실적이 확인 안 된 값은 null로 두고 화면에서 '카드사 확인'을 붙인다. */
(function (root) {
  const SRC = 'https://www.card-gorilla.com/contents/detail/4218';
  const AS_OF = '2026-10';
  // b: [{cats, merch(정규식 문자열), rate, hours:[from,to], weekend, label}], prev: 전월 실적(원, 0=없음, null=미확인), cap: 월 할인 한도(원, null=미확인, 0=무제한)
  const CATALOG = [
    { id: 'shinhan-mrlife', issuer: '신한카드', name: 'Mr.Life', prev: null, cap: null, b: [
      { cats: ['home', 'subs'], rate: 0.1, label: '공과금·통신 10%' },
      { cats: ['conv', 'health'], rate: 0.1, label: '편의점·병원·약국 10%' },
      { cats: ['shop', 'food', 'cafe', 'deliv'], rate: 0.1, hours: [21, 9], label: '밤 9시~아침 9시 온라인·식당·카페 10%' },
      { cats: ['trans'], merch: '택시|카카오T', rate: 0.1, hours: [21, 9], label: '밤 택시 10%' },
      { cats: ['groc'], rate: 0.1, weekend: true, label: '주말 마트 10%' }] },
    { id: 'samsung-idselectall-life', issuer: '삼성카드', name: 'iD SELECT ALL (생활 7% 선택)', prev: null, cap: null, b: [
      { cats: ['food', 'conv', 'groc'], rate: 0.07, label: '식당·편의점·마트 7%' },
      { cats: ['subs'], merch: '넷플릭스|NETFLIX|유튜브|YOUTUBE|티빙|웨이브|왓챠|디즈니|쿠팡와우|네이버플러스', rate: 0.5, label: 'OTT·멤버십 50%' },
      { cats: ['shop'], merch: '다이소|알라딘', rate: 0.05, label: '다이소·알라딘 5%' }] },
    { id: 'samsung-idselectall-online', issuer: '삼성카드', name: 'iD SELECT ALL (온라인·배달 7% 선택)', prev: null, cap: null, b: [
      { cats: ['shop', 'health', 'deliv'], rate: 0.07, label: '온라인쇼핑·병원·배달 7%' },
      { cats: ['subs'], merch: '넷플릭스|NETFLIX|유튜브|YOUTUBE|티빙|웨이브|왓챠|디즈니|쿠팡와우|네이버플러스', rate: 0.5, label: 'OTT·멤버십 50%' },
      { cats: ['shop'], merch: '다이소|알라딘', rate: 0.05, label: '다이소·알라딘 5%' }] },
    { id: 'bc-kbank-hidden', issuer: 'BC카드', name: '바로 케이뱅크 히든카드', prev: null, cap: null, b: [
      { cats: ['*'], merch: '네이버페이|카카오페이|쿠페이|쿠팡페이', rate: 0.06, label: '간편결제 6%' }] },
    { id: 'lotte-likit15', issuer: '롯데카드', name: 'LOCA LIKIT 1.5', prev: 0, cap: 0, b: [
      { cats: ['*'], rate: 0.008, label: '어디서나 0.8% (한도 없음)' }] },
    { id: 'kb-goodday', issuer: 'KB국민카드', name: '굿데이카드', prev: 600000, cap: null, b: [
      { cats: ['subs'], rate: 0.1, label: '통신 10%' },
      { cats: ['trans'], rate: 0.1, label: '대중교통·택시 10%' },
      { cats: ['food', 'cafe', 'conv'], rate: 0.1, label: '식당·카페·편의점 10%' },
      { cats: ['health'], merch: '약국', rate: 0.1, label: '약국 10%' }] },
    { id: 'hana-moving-allday', issuer: '하나카드', name: 'MOVING카드 ALLDAY모드', prev: 0, cap: 50000, b: [
      { cats: ['shop', 'deliv'], rate: 0.02, label: '쇼핑·배달 2%' },
      { cats: ['trans'], rate: 0.03, label: '대중교통·택시 3%' }] },
    { id: 'kb-mywesh', issuer: 'KB국민카드', name: 'My WE:SH 카드', prev: null, cap: null, b: [
      { cats: ['food', 'conv'], rate: 0.1, label: '식당·편의점 10%' },
      { cats: ['subs'], rate: 0.1, label: '휴대폰 요금 10%' },
      { cats: ['subs'], merch: '넷플릭스|NETFLIX|유튜브|YOUTUBE|티빙|웨이브|왓챠|디즈니', rate: 0.3, label: 'OTT 30%' },
      { cats: ['deliv', 'cafe'], rate: 0.05, label: '배달·카페 5% (먹는 데 선택)' }] },
    { id: 'hyundai-alphabet-s', issuer: '현대카드', name: '알파벳카드S', prev: null, cap: null, b: [
      { cats: ['shop', 'groc'], rate: 0.1, label: '온라인몰·마트·백화점 10%' },
      { cats: ['cafe', 'conv'], rate: 0.05, label: '카페·편의점 5%' },
      { cats: ['trans'], merch: '버스|지하철|티머니|교통', rate: 0.05, label: '대중교통 5%' }] },
    { id: 'woori-jungseok2-super', issuer: '우리카드', name: '카드의정석2 SUPER', prev: 0, cap: 100000, b: [
      { cats: ['*'], rate: 0.02, label: '어디서나 2% (월 10만 원까지)' }] },
  ];
  // 카드마다 기준일·원본 (기획팀 검수 카탈로그로 갈아 끼울 자리). excludes: 실적에서 빠지는 것
  //  discounted=할인받은 결제 통째, giftcard=상품권, utility=공과금·세금, insurance=보험, installfree=무이자 할부
  //  countBy: 'approval'(승인 기준, 기본) / transitPrevPrev: 대중교통은 전전월 이용분이 실적에 들어감
  for (const c of CATALOG) { c.asOf = c.asOf || AS_OF + '-01'; c.src = c.src || SRC; c.countBy = c.countBy || 'approval'; c.excludes = c.excludes || ['giftcard', 'utility', 'insurance']; }
  const EXCL_RX = { giftcard: /상품권|기프트카드|선불|충전/i, utility: /국세|지방세|세금|공과금|관리비|전기요금|도시가스|수도요금|한국전력|아파트/i, insurance: /보험|생명|화재|손해/i };
  function excluded(card, t) { // 이 결제가 이 카드 실적에서 빠지나
    if (NO_PERF.has(t.cat)) return true;
    const ex = card.excludes || [];
    for (const k of ex) { if (EXCL_RX[k] && EXCL_RX[k].test(t.merchant || '')) return true; }
    if (ex.includes('discounted') && rule(card, t)) return true;
    return false;
  }
  // 카드 정보 나이: 90일 넘으면 '오래된 정보', 180일 넘으면 추천에서 뺌
  function staleness(card, todayStr) {
    if (!card || !card.asOf) return { days: 0, old: false, out: false };
    const days = Math.floor((new Date(todayStr + 'T00:00:00') - new Date(card.asOf.length === 7 ? card.asOf + '-01' : card.asOf)) / 864e5);
    return { days, old: days > 90, out: days > 180 };
  }
  const byId = (id) => CATALOG.find((c) => c.id === id) || null;
  const NO_BENEFIT = new Set(['loan', 'save', 'send', 'home']); // 실적·할인에서 흔히 빠지는 것 (공과금은 카드별)
  const NO_PERF = new Set(['loan', 'save', 'send']); // 전월 실적에서 빠지는 것
  const hourOf = (t) => (t && /^\d{1,2}:/.test(t) ? parseInt(t, 10) : null);
  const inHours = (h, [a, b]) => (h == null ? false : a < b ? h >= a && h < b : h >= a || h < b);
  const isWeekend = (d) => { const w = new Date(d + 'T00:00:00').getDay(); return w === 0 || w === 6; };
  function rule(card, tx) { // 이 거래에 맞는 가장 큰 혜택 한 줄
    if (!card || !tx || tx.amt <= 0) return null;
    let best = null;
    for (const r of card.b) {
      const anyCat = r.cats.includes('*');
      if (!anyCat && !r.cats.includes(tx.cat)) continue;
      if (anyCat && NO_BENEFIT.has(tx.cat) && !r.merch) continue;
      if (r.merch && !new RegExp(r.merch, 'i').test(tx.merchant || '')) continue;
      if (r.hours && !inHours(hourOf(tx.time), r.hours)) continue;
      if (r.weekend && !isWeekend(tx.date)) continue;
      if (!best || r.rate > best.rate) best = r;
    }
    return best;
  }
  const ymPrev = (ym) => { const [y, m] = ym.split('-').map(Number); return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, '0')}`; };
  // 카드 하나의 이번 달: 전월 실적 충족, 이번 달 실적, 받은 혜택(한도 적용)
  function month(card, accId, txs, ym) {
    const mine = (y) => txs.filter((t) => t.acc === accId && t.t === 'spend' && t.date.slice(0, 7) === y && !t.canceledBy && !t.deleted);
    const spends = (y) => mine(y).filter((t) => !excluded(card, t));
    const sum = (a) => a.reduce((s, t) => s + t.amt, 0);
    const prevSpent = sum(spends(ymPrev(ym))), thisArr = mine(ym), counted = thisArr.filter((t) => !excluded(card, t)), spent = sum(counted), out = sum(thisArr) - spent;
    const met = card.prev == null ? null : prevSpent >= card.prev;
    let earned = 0;
    if (met !== false) for (const t of thisArr) { const r = rule(card, t); if (r) earned += t.amt * r.rate; }
    if (card.cap) earned = Math.min(earned, card.cap);
    return { prevSpent, spent, out, met, earned: Math.round(earned), toGo: card.prev ? Math.max(0, card.prev - spent) : 0 };
  }
  // 등록한 카드들 중 이 거래에 가장 좋은 카드 (전월 실적 못 채운 카드는 뺌)
  function best(cards, tx) {
    let top = null;
    for (const c of cards) { if (c.met === false) continue; const r = rule(c.card, tx); if (r && (!top || r.rate > top.rate)) top = { ...c, rate: r.rate, label: r.label }; }
    return top;
  }
  // 놓친 혜택: 이번 달 카드 결제마다 (가장 좋은 카드 혜택 − 실제 낸 카드 혜택)
  function missed(cards, txs, ym) {
    let sum = 0; const by = {};
    for (const t of txs) {
      if (t.t !== 'spend' || t.date.slice(0, 7) !== ym) continue;
      const mine = cards.find((c) => c.accId === t.acc); if (!mine) continue;
      const b = best(cards, t); if (!b || b.accId === t.acc) continue;
      const r0 = mine.met === false ? 0 : rule(mine.card, t)?.rate || 0;
      const gain = Math.round(t.amt * (b.rate - r0)); if (gain <= 0) continue;
      sum += gain; by[b.accId] = (by[b.accId] || 0) + gain;
    }
    return { sum, by };
  }
  const api = { CATALOG, AS_OF, SRC, byId, rule, month, best, missed, excluded, staleness, NO_BENEFIT, NO_PERF };
  if (typeof module !== 'undefined') module.exports = api; else root.GGBCards = api;
})(typeof window !== 'undefined' ? window : globalThis);
