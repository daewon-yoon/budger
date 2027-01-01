/* 결제 추천 B 엔진 (specs/08-pay-advisor.md v2 'B. 전수 계산 엔진').
   전부 기기 안, 네트워크·AI 없음. 입력은 숫자·상품명뿐 — 카드번호 없음.
   계획 p = (쿠폰 ∪ 없음) × (지역화폐 0·전액·잔액만큼) × (카드 단독 | 간편결제 지갑 + 카드), 결제 수단은 최대 2개.
   점수 S(p) = 지금 아끼는 돈 + 실적 가치 + 공제 차이 + 포인트 − 위험. 동점: 실적 넘길 카드 → 자주 쓰는 카드 → 수단 적은 쪽. */
(function (root) {
  const CC = typeof module !== 'undefined' ? require('./cards.js') : root.GGBCards;
  const PLACES = [
    { id: 'conv', label: '편의점', cat: 'conv', ic: 'b_cart', typical: 6000, local: true },
    { id: 'cafe', label: '카페', cat: 'cafe', ic: 'b_cup', typical: 6500, local: true },
    { id: 'food', label: '식당', cat: 'food', ic: 'b_bowl', typical: 12000, local: true },
    { id: 'groc', label: '마트', cat: 'groc', ic: 'b_cart', typical: 45000, local: null }, // 동네 마트는 되고 대형 마트는 안 됨
    { id: 'shop', label: '온라인', cat: 'shop', ic: 'bag', typical: 30000, local: false },
    { id: 'fuel', label: '주유', cat: 'fuel', ic: 'b_bus', typical: 60000, local: false },
    { id: 'deliv', label: '배달', cat: 'deliv', ic: 'bag', typical: 25000, local: false },
    { id: 'health', label: '병원·약국', cat: 'health', ic: 'pill', typical: 15000, local: true },
  ];
  const placeOf = (id) => PLACES.find((p) => p.id === id) || null;
  const LOCAL_BLOCKED = /이마트|홈플러스|롯데마트|코스트코|트레이더스|백화점|아울렛|롯데슈퍼|GS더프레시|노브랜드|주유|에너지|칼텍스|S-OIL|에쓰오일|오일뱅크|쿠팡|11번가|G마켓|지마켓|옥션|SSG|온라인|배민|배달의민족|요기요|쿠팡이츠/i;
  const MARGINAL = 0.15; // 한계세율 기본 추정 (사용자가 넣으면 그 값)
  const CREDIT = 0.15, DEBIT = 0.3, LOCAL = 0.3;

  // 표준정규 누적분포 (Abramowitz-Stegun 7.1.26)
  function phi(x) { const t = 1 / (1 + 0.3275911 * Math.abs(x) / Math.SQRT2); const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-(x * x) / 2); return x >= 0 ? (1 + y) / 2 : (1 - y) / 2; }
  // 월말까지 실적 넘길 확률: 남은 날 × 일평균 사용 속도(정규 근사)
  function pReach(need, vel, daysLeft) {
    if (need <= 0) return 1;
    if (!vel || daysLeft <= 0) return 0;
    const mu = vel.mean * daysLeft, sd = Math.max(vel.sd * Math.sqrt(daysLeft), vel.mean * 0.3 * Math.sqrt(daysLeft), 1);
    return 1 - phi((need - mu) / sd);
  }
  // 이 카드 계좌의 최근 30일 하루 사용 평균·표준편차
  function velocity(accId, txs, todayStr, days = 30) {
    const end = new Date(todayStr + 'T00:00:00'), by = {};
    for (const t of txs) { if (t.acc !== accId || t.t !== 'spend' || t.deleted || t.canceledBy) continue; const d = Math.round((end - new Date(t.date + 'T00:00:00')) / 864e5); if (d < 1 || d > days) continue; by[d] = (by[d] || 0) + t.amt; }
    const xs = Array.from({ length: days }, (_, i) => by[i + 1] || 0), mean = xs.reduce((a, b) => a + b, 0) / days;
    const sd = Math.sqrt(xs.reduce((a, b) => a + (b - mean) ** 2, 0) / days);
    return { mean, sd };
  }
  // 다음 달 이 카드로 받을 혜택 B: 최근 3개월 (그 카드 기록, 없으면 내 지출 전체) 혜택 대상 × 요율, 한도까지
  function nextBenefit(card, accId, txs, ym, prevAt) {
    const yms = [1, 2, 3].map((n) => { const [y, m] = ym.split('-').map(Number); const d = new Date(y, m - 1 - n, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; });
    const sp = txs.filter((t) => t.t === 'spend' && !t.deleted && !t.canceledBy && yms.includes((t.date || '').slice(0, 7)));
    const own = sp.filter((t) => t.acc === accId), use = own.length >= 5 ? own : sp;
    let v = 0; for (const y of yms) v += CC.simulate(card, use.filter((t) => t.date.slice(0, 7) === y), prevAt != null ? prevAt : null).earned;
    v /= 3;
    return Math.round(v);
  }

  /* QR·페이머니 통로별 혜택 (12-26 사용자 "제공 통로에서 제공하는 혜택이 다르잖아"). 이미 쓰는 페이머니만 견준다.
     늘 있는 정해진 비율만 넣는다: 네이버페이 QR은 무작위 뽑기, 토스페이머니는 비율 비공개라 금액을 말할 수 없어 뺌(지어내지 않음).
     출처 2026-10-30 비즈워치(각 사 안내 기준). 여섯 달 지나면 카드와 같은 규칙(staleness)으로 저절로 빠짐 → 달라지면 여기만 고치기 */
  const RAIL_SRC = 'https://news.bizwatch.co.kr/article/finance/2026/10/30/0042/';
  const RAILS = {
    samsung: { pointRate: 0.005, b: [] }, // 국내 오프라인 0.5% 적립, 한도 없음
    kakao: { brandOnly: true, b: [{ cats: ['conv'], rate: 0.03, label: '카카오페이 굿딜 편의점 3%' }, { cats: ['cafe'], rate: 0.05, label: '카카오페이 굿딜 카페 5%부터' }] }, // 머니·포인트로 낼 때만, 정해진 브랜드만
  };
  function railCard(key, name) {
    const r = RAILS[key]; if (!r) return null;
    return CC.prep({ id: 'rail_' + key, issuer: '', name, rail: true, asOf: '2026-10-30', src: RAIL_SRC, tiers: [], prev: 0, excludes: [], verified: true, ...JSON.parse(JSON.stringify(r)) });
  }

  /* 카드 하나로 x원 낼 때 (지갑 w로 내면 가맹점 이름에 지갑을 붙여 혜택 규칙을 봄) */
  function cardPart(c, x, ctx, wallet) {
    const tx = { t: 'spend', amt: x, cat: ctx.cat, merchant: [wallet, ctx.merchant].filter(Boolean).join(' '), date: ctx.date, time: ctx.time };
    const card = c.card;
    const d = c.met === false ? { r: null, disc: 0 } : CC.discount(card, tx, { prevSpent: c.prevSpent != null ? c.prevSpent : null, used: c.used || {}, cnt: c.cnt || {}, total: c.total != null ? c.total : c.earned || 0 });
    const r = d.r, disc = d.disc || 0, capped = !!d.capped && disc > 0;
    const counted = CC.excluded(card, { ...tx, _disc: disc }) ? 0 : x;
    // 실적 가치 = B × [P(다음 구간 넘김 | 포함) − P(… | 미포함)]
    const target = (card.tiers && (card.tiers.find((t) => t.prev > c.spent) || {}).prev) || card.prev || 0;
    let perf = 0, crosses = false;
    if (target > 0 && c.spent < target && counted > 0) {
      const pWo = pReach(target - c.spent, c.vel, ctx.daysLeft), pWith = pReach(target - c.spent - counted, c.vel, ctx.daysLeft);
      perf = (c.nextB || 0) * (pWith - pWo); crosses = c.spent + counted >= target;
    }
    const pts = Math.floor(x * (card.pointRate || 0));
    const unverified = c.prevUnknown || card.verified === false || card.tiers == null || (disc > 0 && d.unknownCap);
    const risk = card.brandOnly ? Math.round(disc * 0.5) : unverified && disc ? Math.round(disc * 0.1) : 0; // 되는 브랜드인지 모르면 반만 침
    const ded = ctx.taxOver ? x * ((c.debit ? DEBIT : CREDIT) - CREDIT) * ctx.marginal : 0;
    return { disc, perf, pts, risk, ded, r, capped, counted, crosses, unverified, target, toGo: target ? Math.max(0, target - c.spent - counted) : 0, discountedOut: (card.excludes || []).includes('discounted') && disc > 0 };
  }

  function advise(input) {
    const t0 = (typeof performance !== 'undefined' ? performance : Date).now();
    const pl = placeOf(input.place) || { id: 'etc', label: '어디서든', cat: input.cat || 'etc', typical: 10000, local: null };
    const guessedAmt = !(input.amt > 0), amt = guessedAmt ? (input.typical || pl.typical) : Math.round(input.amt);
    const today = input.today, ctx = {
      cat: pl.cat, merchant: input.merchant || '', date: today, time: input.time || '12:00',
      daysLeft: input.daysLeft ?? 15, taxOver: !!input.taxOver, marginal: input.marginal || MARGINAL,
    };
    const excluded = [], notes = [];
    const cards = [];
    for (const c of input.cards || []) {
      if (!c.card) continue;
      const st = c.card.mine ? { out: false, old: false } : CC.staleness(c.card, today);
      if (st.out) { excluded.push({ name: c.name, why: '카드 정보가 6달 넘게 지나 추천에서 뺐어요' }); continue; }
      cards.push({ ...c, old: st.old });
    }
    // 지역화폐 받는 곳인가: 가게 이름이 있으면 그걸로, 없으면 업종으로 (모르면 null → 0.5배)
    let acceptLocal = pl.local;
    if (ctx.merchant) acceptLocal = LOCAL_BLOCKED.test(ctx.merchant) ? false : pl.local === false ? false : true;
    const locals = (input.locals || []).filter((l) => l.bal > 0);
    const coupons = (input.coupons || []).filter((k) => (!k.exp || k.exp >= today) && (!k.min || amt >= k.min) && (!k.cat || k.cat === '*' || k.cat === pl.cat || k.cat === pl.id) && (!k.merch || new RegExp(k.merch, 'i').test(ctx.merchant)));
    const wallets = input.wallets || [];

    const plans = [];
    const couponOpts = [null, ...coupons];
    for (const cp of couponOpts) {
      const cpOff = cp ? Math.min(amt, cp.off || Math.floor(amt * (cp.rate || 0))) : 0;
      const rest0 = amt - cpOff;
      const localOpts = [null];
      if (acceptLocal !== false) for (const l of locals) localOpts.push(l);
      for (const lo of localOpts) {
        const lPay = lo ? Math.min(lo.bal, rest0) : 0, rest = rest0 - lPay;
        const nMethods = (cp ? 1 : 0) + (lo ? 1 : 0);
        const base = { cp, cpOff, lo, lPay };
        const localSave = lo ? Math.floor(lPay * (lo.rate || 0) / 100 / (1 + (lo.rate || 0) / 100)) : 0;
        const localDed = lo && ctx.taxOver ? lPay * (LOCAL - CREDIT) * ctx.marginal : 0;
        const localW = lo && acceptLocal == null ? 0.5 : 1;
        if (rest <= 0) { plans.push(score({ ...base, card: null, wallet: null, cp: cp, rest: 0, nMethods, localSave, localDed, localW })); continue; }
        if (nMethods >= 2) continue; // 3개로 나누지 않음
        for (const c of cards) {
          for (const w of [null, ...wallets]) {
            if (w && nMethods >= 1) continue; // 지갑 + 카드는 그 자체로 한 수단, 그래도 쿠폰·지역화폐와 섞으면 3개 → 안 함
            plans.push(score({ ...base, card: c, wallet: w, rest, nMethods: nMethods + 1, localSave, localDed, localW, part: cardPart(c, rest, ctx, w) }));
          }
        }
        if (!cards.length && !lo && !cp) plans.push(score({ ...base, card: null, rest, nMethods: 1, localSave: 0, localDed: 0, localW: 1, plain: true }));
      }
    }
    function score(p) {
      const k = p.part || { disc: 0, perf: 0, pts: 0, risk: 0, ded: 0 };
      const walletW = p.wallet ? 0.5 : 1; // 가게가 지갑을 받는지 모름
      p.now = p.cpOff + p.localSave + k.disc + k.pts;
      p.score = p.cpOff + p.localSave * p.localW + (k.disc + k.pts) * walletW + k.perf + p.localDed + k.ded - k.risk;
      p.save = p.now;
      return p;
    }
    const freq = (p) => p.card ? p.card.uses || 0 : 0;
    plans.sort((a, b) => (b.score - a.score) || ((b.part?.crosses ? 1 : 0) - (a.part?.crosses ? 1 : 0)) || (freq(b) - freq(a)) || (a.nMethods - b.nMethods));
    const best = plans[0] || null;
    // 대안 하나: 1등과 다른 수단 조합 중 가장 좋은 것
    const sig = (p) => [p.cp?.id, p.lo?.accId, p.card?.accId, p.wallet].join('|');
    const alt = plans.find((p) => p !== best && sig(p) !== sig(best) && (p.card?.accId !== best?.card?.accId || p.lo?.accId !== best?.lo?.accId)) || null;

    const res = { amt, guessedAmt, place: pl, best: best && describe(best, true), alt: alt && describe(alt, false), excluded, notes, n: plans.length };
    if (best) {
      const gap = alt ? best.score - alt.score : Infinity;
      const placeGuessed = !!input.placeGuessed;
      const old = best.card?.old;
      const unver = best.part?.unverified || (best.lo && best.localW < 1) || (best.wallet) || (best.card?.card.brandOnly && best.part?.disc > 0);
      res.gap = Math.round(gap);
      res.sure = placeGuessed || old || gap < 300 || unver ? 2 : 3; // 3 확실 · 2 거의 (1 '확인해 보세요'는 AI가 찾은 행사가 답일 때만, E4)
      res.both = gap < 300 && !!alt;
    }
    if (excluded.length) notes.push(excluded.map((e) => `${e.name}: ${e.why}`).join(' · '));
    res.ms = Math.round(((typeof performance !== 'undefined' ? performance : Date).now() - t0) * 10) / 10;
    return res;

    function describe(p, top) {
      const won = (n) => Math.round(n).toLocaleString('ko-KR') + '원';
      const steps = [], why = [], tags = [];
      if (p.cp) steps.push({ kind: 'coupon', name: p.cp.name, pay: p.cpOff, save: p.cpOff, line: `쿠폰 ${won(p.cpOff)} 먼저${p.cp.exp ? ` (${p.cp.exp.slice(5).replace('-', '/')}까지)` : ''}` });
      if (p.lo) steps.push({ kind: 'local', name: p.lo.name, accId: p.lo.accId, pay: p.lPay, save: p.localSave, line: `${p.cp ? '남은 ' : ''}${won(p.lPay)}은 ${p.lo.name}${p.localSave ? ` → 충전 보너스로 ${won(p.localSave)} 아낌` : ''}${p.localW < 1 ? ' · 받는 곳인지 확인' : ''}` });
      if (p.card) {
        const k = p.part, nm = p.card.name + (p.wallet ? ` (${p.wallet})` : '');
        const pre = steps.length ? `남은 ${won(p.rest)}은 ` : '';
        steps.push({ kind: 'card', name: nm, accId: p.card.accId, pay: p.rest, save: k.disc, line: `${pre}${nm}${k.disc ? ` → ${won(k.disc)} 할인` : k.pts && p.card.card.rail ? ` → ${won(k.pts)} 적립` : p.card.met === false ? ' · 이번 달은 실적 못 채워 할인 없음' : ' · 할인 없음'}` });
        if (k.r && k.disc) why.push(k.r.label);
        if (k.capped) why.push('이번 달 할인 한도 끝까지');
        if (k.target > 0) {
          if (k.crosses) why.push(`실적 채워져요 (${Math.round(k.target / 10000)}만 원)`);
          else if (k.counted && p.card.spent < k.target) why.push(`실적 ${Math.round(k.target / 10000)}만까지 ${won(k.toGo)} 남음`);
          if (k.discountedOut) why.push('할인받은 결제는 실적에서 빠져요');
        }
        if (k.perf >= 100) why.push(`다음 달 혜택 지키는 값 약 ${won(k.perf)}`);
        if (k.ded >= 50) why.push(`공제 +약 ${won(k.ded)}`);
        if (p.card.prevUnknown) tags.push('지난달 실적은 몰라요'); else if (k.unverified) tags.push('카드사 확인');
        if (p.card.old) tags.push('오래된 정보');
        if (p.card.card.brandOnly && k.disc) tags.push('되는 가게인지 확인');
        if (p.wallet) tags.push(`${p.wallet} 되는지 확인`);
      }
      if (p.localDed >= 50) why.push(`공제 +약 ${won(p.localDed)} (지역화폐 30%)`);
      return {
        steps, why, tags, save: Math.round(p.now), score: Math.round(p.score), perf: Math.round(p.part?.perf || 0), crosses: !!p.part?.crosses,
        card: p.card ? { accId: p.card.accId, name: p.card.name, id: p.card.card.id, prev: p.part.target || p.card.card.prev, spent: p.card.spent, counted: p.part.counted, asOf: p.card.card.asOf, src: p.card.card.src } : null,
        local: p.lo ? { accId: p.lo.accId, name: p.lo.name } : null, coupon: p.cp ? { id: p.cp.id, name: p.cp.name } : null, wallet: p.wallet || null,
        head: steps.length === 1 ? steps[0].name : steps.map((s) => s.name).join(' + '),
      };
    }
  }

  // 결제 뒤 비교: 실제 낸 카드보다 N원 더 아낄 수 있었으면 (500원 이상, 하루 1번은 화면에서)
  function afterPay(tx, cardsIn, ctxIn) {
    const cards = (cardsIn || []).filter((c) => c.card && !c.prevUnknown && !(c.card.mine ? false : CC.staleness(c.card, ctxIn.today).out));
    const mine = cards.find((c) => c.accId === tx.acc); if (!mine) return null;
    const ctx = { cat: tx.cat, merchant: tx.merchant || '', date: tx.date, time: tx.time, daysLeft: 0, taxOver: false, marginal: MARGINAL };
    const got = cardPart(mine, tx.amt, ctx).disc;
    let top = null;
    for (const c of cards) { if (c === mine) continue; const d = cardPart(c, tx.amt, ctx).disc; if (!top || d > top.d) top = { c, d }; }
    if (!top || top.d - got < 500) return null;
    return { name: top.c.name, accId: top.c.accId, more: top.d - got };
  }

  const api = { railCard, PLACES, placeOf, advise, afterPay, velocity, nextBenefit, pReach, phi, LOCAL_BLOCKED };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.GGBAdvisor = api;
})(typeof window !== 'undefined' ? window : globalThis);
