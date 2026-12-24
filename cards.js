/* 카드 혜택 도우미 (specs/badger-agent-spec.md 3절, 08·09 스펙). 카드는 상품명만 — 번호·유효기간 없음.
   카탈로그 = 기획팀 검수본 specs/catalog/cards-verified-2026-12.json (카드마다 asOf·원본). 확인 안 된 값은 null, 화면에 '카드사 확인'.
   스키마:
     tiers: [{prev, cap}] 전월실적 구간과 구간별 통합 월 한도 (cap null=확인 필요, 0=무제한)
     b[]: {cats, merch, overseas(외화 결제만), rate, hours, weekend, minPrev(이 혜택이 켜지는 전월실적), capByTier(이 혜택만의 구간별 한도),
           perTxCap(1회 할인 상한), perTxBase(1회 할인 대상 금액 상한), minAmt(1회 최소 결제), maxPerMonth(월 횟수), online(온라인만), shareCapWith}
     excludes: 실적 제외 — discounted(이 카드로 할인받은 결제), giftcard, utility, insurance, loan, tuition, aptfee, fees
     verified:false = 원본에서 조건을 못 찾음 → 추천에 '카드사 확인' */
(function (root) {
  const SRC = 'https://www.card-gorilla.com/contents/detail/4218';
  const AS_OF = '2026-10';
  const OTT = '넷플릭스|NETFLIX|유튜브|YOUTUBE|티빙|웨이브|왓챠|디즈니';
  const SS_BASE = (cats) => [
    { key: 'choice', cats, rate: 0.07, minPrev: 400000, capByTier: [7000, 10000, 15000], label: '선택 영역 7%' },
    { cats: ['subs'], merch: '넷플릭스|NETFLIX|디즈니|유튜브|YOUTUBE|티빙', rate: 0.5, minPrev: 400000, capByTier: [5000, 5000, 5000], label: '디지털 콘텐츠 50% (월 5천 원)' },
    { cats: ['shop'], merch: '다이소|알라딘|NOL|와인앤모어', rate: 0.05, minPrev: 400000, capByTier: [5000, 5000, 5000], label: '다이소·알라딘 5% (월 5천 원)' }];
  const CATALOG = [
    { id: 'shinhan-mrlife', issuer: '신한카드', name: 'Mr.Life', asOf: '2026-12-12', src: 'https://www.shinhancard.com/pconts/html/card/apply/credit/1187937_2207.html',
      tiers: [{"prev": 300000, "cap": 13000}, {"prev": 500000, "cap": 27000}, {"prev": 1000000, "cap": 40000}], excludes: ["loan", "fees", "giftcard"], b: [{"key": "bill", "cats": ["home", "subs"], "merch": "전기|한국전력|도시가스|SKT|KT|LG유플러스|LGU\\+", "rate": 0.1, "minPrev": 300000, "capByTier": [3000, 7000, 10000], "perTxBase": 50000, "label": "월납요금(전기·가스·통신) 10% (일 1회, 1회 5만 원까지)"}, {"key": "time", "cats": ["conv", "health", "laundry"], "rate": 0.1, "minPrev": 300000, "capByTier": [10000, 20000, 30000], "perTxBase": 10000, "maxPerMonth": 5, "label": "TIME 10% 편의점·병원약국·세탁소 (업종별 일 1회·월 5회, 1회 1만 원까지)"}, {"key": "night-shop", "cats": ["shop"], "merch": "옥션|G마켓|지마켓|AK몰|11번가|티몬|롯데홈쇼핑|쿠팡", "hours": [21, 9], "rate": 0.1, "minPrev": 300000, "shareCapWith": "time", "perTxBase": 10000, "maxPerMonth": 10, "label": "Night 온라인쇼핑 10% (밤 9시~아침 9시, 업체별 일 1회·월 10회)"}, {"key": "night-life", "cats": ["food", "cafe", "trans"], "merchTrans": "택시", "hours": [21, 9], "rate": 0.1, "minPrev": 300000, "shareCapWith": "time", "perTxBase": 10000, "label": "Night 음식점·커피·택시 10% (밤 9시~아침 9시, 1회 1만 원까지)"}, {"key": "weekend", "cats": ["groc"], "merch": "이마트|롯데마트|홈플러스|슈퍼", "weekend": true, "rate": 0.1, "minPrev": 300000, "capByTier": [3000, 7000, 10000], "perTxBase": 50000, "label": "주말 할인마트 10% (토·일, 공휴일 제외, 1회 5만 원까지, 상품권 제외)"}] },
    { id: 'samsung-idselectall-life', issuer: '삼성카드', name: 'iD SELECT ALL (생활 7% 선택)', asOf: '2026-08-21', src: 'https://www.card-gorilla.com/contents/detail/3966',
      tiers: [{ prev: 400000, cap: null }, { prev: 800000, cap: null }, { prev: 1200000, cap: null }], excludes: ['giftcard', 'loan', 'fees'], b: SS_BASE(['food', 'conv', 'groc', 'fuel']) },
    { id: 'samsung-idselectall-online', issuer: '삼성카드', name: 'iD SELECT ALL (온라인·배달 7% 선택)', asOf: '2026-08-21', src: 'https://www.card-gorilla.com/contents/detail/3966',
      tiers: [{ prev: 400000, cap: null }, { prev: 800000, cap: null }, { prev: 1200000, cap: null }], excludes: ['giftcard', 'loan', 'fees'], b: SS_BASE(['shop', 'health', 'deliv']) },
    { id: 'bc-kbank-hidden', issuer: 'BC카드', name: '바로 케이뱅크 히든카드', asOf: '2026-09-02', src: 'https://fintechtimes.co.kr/mobile/article.html?no=58330',
      tiers: [{ prev: 400000, cap: 10000 }, { prev: 1000000, cap: 30000 }, { prev: 1500000, cap: 40000 }], excludes: [], b: [
      { cats: ['*'], merch: '네이버페이|카카오페이|쿠팡페이|쿠페이', online: true, rate: 0.06, minPrev: 400000, minAmt: 10000, perTxCap: 3000, label: '온라인 간편결제 6% (1만 원 이상, 1회 3천 원)' }] },
    { id: 'lotte-likit15', issuer: '롯데카드', name: 'LOCA LIKIT 1.5', asOf: '2026-07-30', src: 'https://www.card-gorilla.com/contents/detail/4269',
      tiers: [{ prev: 0, cap: 0 }], excludes: [], b: [{ cats: ['*'], rate: 0.008, label: '어디서나 0.8% (한도 없음)' }] },
    { id: 'kb-goodday', issuer: 'KB국민카드', name: '굿데이카드', asOf: '2026-08-25', src: 'https://www.card-gorilla.com/contents/detail/4307',
      tiers: [{ prev: 300000, cap: null }, { prev: 600000, cap: null }, { prev: 1200000, cap: null }], excludes: ['discounted', 'loan', 'aptfee', 'tuition', 'utility', 'giftcard', 'fees'], b: [
      { cats: ['subs'], rate: 0.1, minPrev: 300000, capByTier: [3000, 3000, 3000], label: '통신 10% (월 3천 원)' },
      { cats: ['trans'], rate: 0.1, minPrev: 300000, capByTier: [5000, 5000, 5000], label: '교통 10% (월 5천 원)' },
      { key: 'life', cats: ['food', 'cafe', 'conv'], rate: 0.1, minPrev: 600000, capByTier: [0, 5000, 5000], label: '식당·카페·편의점 10% (60만 원부터, 월 5천 원)' },
      { cats: ['health'], merch: '약국', rate: 0.1, minPrev: 600000, shareCapWith: 'life', label: '약국 10%' }] },
    { id: 'hana-moving-allday', issuer: '하나카드', name: 'MOVING카드 ALLDAY모드', asOf: '2026-07-01', src: 'https://biz.sbs.co.kr/amp/article/20000320013', verified: false,
      prev: null, cap: 50000, excludes: ['giftcard', 'loan'], b: [
      { cats: ['shop', 'deliv'], rate: 0.02, label: '쇼핑·배달 2%' },
      { cats: ['trans'], rate: 0.03, label: '대중교통·택시 3%' }] },
    { id: 'kb-mywesh', issuer: 'KB국민카드', name: 'My WE:SH 카드', asOf: '2025-05-09', src: 'https://www.card-gorilla.com/contents/detail/3821',
      tiers: [{ prev: 400000, cap: null }, { prev: 800000, cap: null }], excludes: ['giftcard', 'loan'], b: [
      { cats: ['food', 'conv'], rate: 0.1, minPrev: 400000, capByTier: [5000, 5000], perTxCap: 2500, label: '식당·편의점 10% (월 5천 원, 1회 2,500원)' },
      { cats: ['subs'], rate: 0.1, minPrev: 400000, capByTier: [5000, 5000], perTxCap: 2500, label: '통신 10%' },
      { cats: ['subs'], merch: OTT, rate: 0.3, minPrev: 400000, capByTier: [null, null], label: 'OTT 30% (한도 확인 필요)' }] },
    { id: 'hyundai-alphabet-s', issuer: '현대카드', name: '알파벳카드S', asOf: '2026-07-01', src: 'https://www.card-gorilla.com/contents/detail/4288', verified: false,
      prev: null, cap: null, excludes: ['giftcard', 'loan'], b: [
      { cats: ['shop', 'groc'], rate: 0.1, label: '온라인몰·마트·백화점 10%' },
      { cats: ['cafe', 'conv'], rate: 0.05, label: '카페·편의점 5%' },
      { cats: ['trans'], merch: '버스|지하철|티머니|교통', rate: 0.05, label: '대중교통 5%' }] },
    { id: 'woori-jungseok2-super', issuer: '우리카드', name: '카드의정석2 SUPER', asOf: '2026-08-25', src: 'https://www.card-gorilla.com/contents/detail/4257',
      tiers: [{ prev: 0, cap: 100000 }], excludes: [], b: [{ cats: ['*'], rate: 0.02, label: '어디서나 2% (월 10만 원까지)' }] },
  ];
  const NO_BENEFIT = new Set(['loan', 'save', 'send', 'home']); // 실적·할인에서 흔히 빠지는 것 (공과금은 카드별 merch로)
  const NO_PERF = new Set(['loan', 'save', 'send']); // 전월 실적에서 빠지는 것
  const ONLINE_CATS = new Set(['shop', 'deliv', 'subs']);
  // 정리: 옛 필드(prev, cap)와 새 필드(tiers)를 서로 채워 둠, 한도 공유 키
  function prep(c) {
    c.asOf = c.asOf || AS_OF + '-01'; c.src = c.src || SRC; c.countBy = c.countBy || 'approval';
    c.excludes = c.excludes || ['giftcard', 'utility', 'insurance'];
    if (c.tiers && c.tiers.length) { c.prev = c.tiers[0].prev; c.cap = c.tiers[0].cap; } else if (c.prev !== undefined) c.tiers = c.prev == null ? null : [{ prev: c.prev, cap: c.cap }];
    c.b.forEach((r, i) => { r.key = r.key || 'b' + i; });
    c.b.forEach((r) => { if (r.shareCapWith) { const t = c.b.find((x) => x.key === r.shareCapWith); if (t) r.capKey = t.key; } r.capKey = r.capKey || r.key; });
    return c;
  }
  CATALOG.forEach(prep);
  const EXCL_RX = { giftcard: /상품권|기프트카드|선불|충전/i, utility: /국세|지방세|세금|공과금|전기요금|도시가스|수도요금|한국전력/i, aptfee: /관리비|아파트/i, insurance: /보험|생명|화재|손해/i, tuition: /등록금|학원|교육비/i, fees: /연회비|수수료|이자/i, loan: /대출|론|현금서비스/i };
  // 카드 정보 나이: 90일 넘으면 '오래된 정보', 180일 넘으면 추천에서 뺌
  function staleness(card, todayStr) {
    if (!card || !card.asOf) return { days: 0, old: false, out: false };
    const days = Math.floor((new Date(todayStr + 'T00:00:00') - new Date(card.asOf.length === 7 ? card.asOf + '-01' : card.asOf)) / 864e5);
    return { days, old: days > 90, out: days > 180 };
  }
  const byId = (id) => CATALOG.find((c) => c.id === id) || null;
  const hourOf = (t) => (t && /^\d{1,2}:/.test(t) ? parseInt(t, 10) : null);
  const inHours = (h, [a, b]) => (h == null ? false : a < b ? h >= a && h < b : h >= a || h < b);
  const isWeekend = (d) => { const w = new Date(d + 'T00:00:00').getDay(); return w === 0 || w === 6; };
  // 전월실적 구간 (−1 = 아무 구간도 못 넘음, tiers 없음 = null 미확인)
  function tierOf(card, prevSpent) {
    if (!card.tiers) return null;
    let i = -1; card.tiers.forEach((t, k) => { if (prevSpent == null || prevSpent >= t.prev) i = k; }); return i;
  }
  // 이 거래에 맞는 혜택 줄 (구간 조건까지). prevSpent 모르면 조건은 건너뜀
  function matches(card, tx, prevSpent) {
    const out = [];
    for (const r of card.b) {
      const anyCat = r.cats.includes('*');
      if (!anyCat && !r.cats.includes(tx.cat)) continue;
      if (anyCat && NO_BENEFIT.has(tx.cat) && !r.merch) continue;
      if (r.merch && !new RegExp(r.merch, 'i').test(tx.merchant || '')) continue;
      if (r.merchTrans && tx.cat === 'trans' && !new RegExp(r.merchTrans, 'i').test(tx.merchant || '')) continue;
      if (r.online && !ONLINE_CATS.has(tx.cat)) continue;
      if (r.hours && !inHours(hourOf(tx.time), r.hours)) continue;
      if (r.weekend && !isWeekend(tx.date)) continue;
      if (r.overseas && !tx.fx) continue; // 해외 결제 혜택은 외화 결제만
      if (r.minAmt && tx.amt < r.minAmt) continue;
      if (r.minPrev && prevSpent != null && prevSpent < r.minPrev) continue;
      out.push(r);
    }
    return out;
  }
  function rule(card, tx, prevSpent) { // 가장 큰 요율 한 줄 (옛 쓰임새)
    if (!card || !tx || tx.amt <= 0) return null;
    let best = null; for (const r of matches(card, tx, prevSpent)) if (!best || r.rate > best.rate) best = r;
    return best;
  }
  /* 한도까지 계산한 할인. st = {prevSpent, used:{capKey:원}, cnt:{key:회}, total:원} — 호출하면 st를 갱신한다(commit=true) */
  function discount(card, tx, st = {}, commit = false) {
    if (!card || !tx || tx.amt <= 0) return { r: null, disc: 0 };
    const ti = tierOf(card, st.prevSpent);
    if (ti === -1) return { r: null, disc: 0, notMet: true };
    let top = { r: null, disc: 0, unknownCap: false };
    for (const r of matches(card, tx, st.prevSpent)) {
      if (r.maxPerMonth && ((st.cnt || {})[r.key] || 0) >= r.maxPerMonth) continue;
      let d = Math.min(tx.amt, r.perTxBase || Infinity) * r.rate;
      if (r.perTxCap) d = Math.min(d, r.perTxCap);
      const grp = card.b.find((x) => x.key === r.capKey) || r;
      const cap = grp.capByTier ? grp.capByTier[Math.max(0, ti ?? 0)] : undefined;
      let unknownCap = false;
      if (cap === 0 && grp.capByTier) d = 0; else if (cap != null) d = Math.min(d, Math.max(0, cap - ((st.used || {})[r.capKey] || 0))); else if (grp.capByTier) unknownCap = true;
      const tc = card.tiers ? card.tiers[Math.max(0, ti ?? 0)]?.cap : card.cap;
      if (tc) d = Math.min(d, Math.max(0, tc - (st.total || 0))); else if (tc == null && !grp.capByTier) unknownCap = true;
      d = Math.floor(d);
      if (d > top.disc || (!top.r && d >= 0)) top = { r, disc: d, unknownCap, capped: d < Math.floor(Math.min(tx.amt, r.perTxBase || Infinity) * r.rate) };
    }
    if (commit && top.r && top.disc > 0) { st.used = st.used || {}; st.cnt = st.cnt || {}; st.used[top.r.capKey] = (st.used[top.r.capKey] || 0) + top.disc; st.cnt[top.r.key] = (st.cnt[top.r.key] || 0) + 1; st.total = (st.total || 0) + top.disc; }
    return top;
  }
  function excluded(card, t) { // 이 결제가 이 카드 실적에서 빠지나
    if (NO_PERF.has(t.cat)) return true;
    const ex = card.excludes || [];
    for (const k of ex) { if (EXCL_RX[k] && EXCL_RX[k].test(t.merchant || '')) return true; }
    if (ex.includes('discounted') && t._disc > 0) return true;
    return false;
  }
  const ymPrev = (ym) => { const [y, m] = ym.split('-').map(Number); return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, '0')}`; };
  // 한 달 결제를 순서대로 흘려 할인·실적을 계산 (할인받은 결제는 discounted 카드면 실적에서 뺌)
  function simulate(card, arr, prevSpent) {
    const st = { prevSpent, used: {}, cnt: {}, total: 0 }; let spent = 0, out = 0, earned = 0;
    for (const t of [...arr].sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || '')))) {
      const d = discount(card, t, st, true);
      earned += d.disc;
      if (excluded(card, { ...t, _disc: d.disc })) out += t.amt; else spent += t.amt;
    }
    return { spent, out, earned, st };
  }
  // 카드 하나의 이번 달: 전월 실적 충족, 이번 달 실적, 받은 혜택(한도 적용)
  function month(card, accId, txs, ym) {
    const mine = (y) => txs.filter((t) => t.acc === accId && t.t === 'spend' && (t.date || '').slice(0, 7) === y && !t.canceledBy && !t.deleted);
    const pm = ymPrev(ym), pp = simulate(card, mine(pm), null);
    const prevSpent = pp.spent;
    const known = card.tiers != null;
    // 지난달 기록이 없거나 지난달 중간부터 적기 시작했으면 '미달'이 아니라 모르는 것 → 가장 낮은 구간으로만 셈
    const first = txs.reduce((a, t) => (t.date && !t.deleted && (!a || t.date < a) ? t.date : a), '');
    const seen = txs.some((t) => t.acc === accId && !t.deleted && t.date && t.date.slice(0, 7) < pm); // 그 전부터 적히던 카드면 지난달 0원은 정말 안 쓴 것
    const prevUnknown = known && !seen && tierOf(card, prevSpent) < 0 && (!mine(pm).length || first > pm + '-05');
    const cur = simulate(card, mine(ym), known ? (prevUnknown ? card.tiers[0].prev : prevSpent) : null);
    const met = !known || prevUnknown ? null : tierOf(card, prevSpent) >= 0;
    const tier = known ? (prevUnknown ? null : tierOf(card, prevSpent)) : null;
    const target = known ? (card.tiers.find((t) => t.prev > cur.spent) || {}).prev || 0 : 0;
    return { prevSpent, prevUnknown, spent: cur.spent, out: cur.out, met, tier, earned: Math.round(met === false ? 0 : cur.earned), used: cur.st.used, cnt: cur.st.cnt, total: cur.st.total, target, toGo: card.prev ? Math.max(0, card.prev - cur.spent) : 0 };
  }
  // 등록한 카드들 중 이 거래에 가장 좋은 카드 (전월 실적 못 채운 카드는 뺌)
  function best(cards, tx) {
    let top = null;
    for (const c of cards) { if (c.met === false) continue; const r = rule(c.card, tx, c.prevSpent); if (r && (!top || r.rate > top.rate)) top = { ...c, rate: r.rate, label: r.label }; }
    return top;
  }
  // 놓친 혜택: 이번 달 카드 결제마다 (가장 좋은 카드 혜택 − 실제 낸 카드 혜택)
  function missed(all, txs, ym) {
    const cards = all.filter((c) => !c.prevUnknown); // 지난달 실적을 모르는 카드로는 '놓쳤다'고 말하지 않음
    let sum = 0; const by = {};
    for (const t of txs) {
      if (t.t !== 'spend' || t.date.slice(0, 7) !== ym) continue;
      const mine = cards.find((c) => c.accId === t.acc); if (!mine) continue;
      const b = best(cards, t); if (!b || b.accId === t.acc) continue;
      const r0 = mine.met === false ? 0 : rule(mine.card, t, mine.prevSpent)?.rate || 0;
      const gain = Math.round(t.amt * (b.rate - r0)); if (gain <= 0) continue;
      sum += gain; by[b.accId] = (by[b.accId] || 0) + gain;
    }
    return { sum, by };
  }
  // 카드 이름(사용자가 붙인 계좌 이름, 캡처·사진에서 읽은 이름) → 찾을 카드사·상품 이름. 카드사만 있으면 null(사진 필요)
  const ISSUERS = [[/신한/, '신한카드'], [/삼성/, '삼성카드'], [/현대/, '현대카드'], [/KB\s*국민|KB|국민/i, 'KB국민카드'], [/롯데|LOCA/i, '롯데카드'], [/하나/, '하나카드'], [/우리/, '우리카드'],
    [/BC|비씨/i, 'BC카드'], [/NH|농협/i, 'NH농협카드'], [/IBK|기업/i, 'IBK기업은행'], [/씨티|citi/i, '씨티카드'], [/카카오/, '카카오뱅크'], [/토스/, '토스뱅크'], [/케이뱅크|K뱅크/i, '케이뱅크'],
    [/수협/, '수협카드'], [/우체국/, '우체국카드'], [/새마을|MG/i, 'MG새마을금고'], [/신협/, '신협카드'], [/BNK|부산|경남/i, 'BNK경남·부산은행'], [/DGB|대구|iM/i, 'iM뱅크'], [/광주|전북|JB/i, 'JB카드'], [/제주/, '제주은행']];
  const GENERIC = /^(신용|체크|개인|법인|가족|본인)?\s*(카드|card)?\s*(\(.*\))?$/i;
  function query(nameRaw) {
    const name = String(nameRaw || '').replace(/\d{3,}|[*()[\]]/g, ' ').replace(/\s+/g, ' ').trim();
    if (!name) return null;
    let issuer = '', rest = name;
    for (const [rx, full] of ISSUERS) { const m = name.match(rx); if (m) { issuer = full; rest = name.replace(m[0], '').replace(/^(뱅크|은행|카드)\s*/, '').trim(); break; } }
    rest = rest.replace(/^(내|나의|my|우리집)\s+/i, '').trim();
    if (!rest || GENERIC.test(rest) || rest.length < 2) return null;
    return { issuer, name: rest.replace(/\s*(신용|체크)?카드$/, '').trim() || rest };
  }
  const norm = (v) => String(v || '').toLowerCase().replace(/카드|card|[\s.()·:\-_]/g, '');
  // 카탈로그에 같은 카드가 있으면 그 id (이름이 한쪽에 다 들어 있을 때만)
  function findByName(nameRaw) {
    const q = query(nameRaw); if (!q) return null; const n = norm(q.name); if (n.length < 2) return null;
    const hit = CATALOG.filter((c) => { const cn = norm(c.name.replace(/\(.*\)/, '')); return (cn.includes(n) || n.includes(cn)) && Math.min(cn.length, n.length) / Math.max(cn.length, n.length) >= 0.6 && (!q.issuer || q.issuer === c.issuer); });
    return hit.length === 1 ? hit[0].id : null;
  }
  const api = { query, findByName, ISSUERS, CATALOG, AS_OF, SRC, byId, rule, matches, discount, tierOf, simulate, month, best, missed, excluded, staleness, prep, NO_BENEFIT, NO_PERF };
  if (typeof module !== 'undefined') module.exports = api; else root.GGBCards = api;
})(typeof window !== 'undefined' ? window : globalThis);
