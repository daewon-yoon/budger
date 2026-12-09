/* 순수 계산 모듈: 화면과 분리해서 테스트할 수 있게 둔다 (node tests/core.test.js) */
(function (root) {
  const pad = (n) => String(n).padStart(2, '0');
  const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parseD = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const addDays = (s, n) => { const d = parseD(s); d.setDate(d.getDate() + n); return ymd(d); };
  const ymShift = (ym, n) => { const [y, m] = ym.split('-').map(Number); const d = new Date(y, m - 1 + n, 1); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; };
  const dim = (ym) => new Date(+ym.slice(0, 4), +ym.slice(5, 7), 0).getDate();
  const clampDay = (ym, day) => `${ym}-${pad(Math.min(day, dim(ym)))}`;
  const minutes = (t) => (t ? +t.slice(0, 2) * 60 + +t.slice(3, 5) : null);

  /* 반복 규칙: {freq:'m', day} | {freq:'w', dow(0=일)} | {freq:'y', md:'MM-DD'} */
  function occurrenceAfter(rule, after) {
    if (rule.freq === 'w') {
      let d = addDays(after, 1);
      while (parseD(d).getDay() !== rule.dow) d = addDays(d, 1);
      return d;
    }
    if (rule.freq === 'y') {
      const [mm, dd] = rule.md.split('-').map(Number);
      let y = +after.slice(0, 4);
      let c = clampDay(`${y}-${pad(mm)}`, dd);
      if (c <= after) c = clampDay(`${y + 1}-${pad(mm)}`, dd);
      return c;
    }
    const ym = after.slice(0, 7);
    let c = clampDay(ym, rule.day);
    if (c <= after) c = clampDay(ymShift(ym, 1), rule.day);
    return c;
  }
  // last(마지막으로 만든 날짜) 이후 today까지 생겨야 하는 날짜들
  function dueDates(rule, last, today, max = 60) {
    const out = [];
    let d = occurrenceAfter(rule, last);
    while (d <= today && out.length < max) { out.push(d); d = occurrenceAfter(rule, d); }
    return out;
  }

  /* 할부: 총액을 개월 수로 나누고 끝전은 첫 회차에 */
  function splitInstallment(total, months, startDate) {
    const base = Math.floor(total / months);
    const rest = total - base * months;
    const day = +startDate.slice(8);
    const out = [];
    for (let i = 0; i < months; i++) {
      const ym = ymShift(startDate.slice(0, 7), i);
      out.push({ n: i + 1, date: i === 0 ? startDate : clampDay(ym, day), amt: base + (i === 0 ? rest : 0) });
    }
    return out;
  }

  /* 중복 의심: 금액 같고 시각 ±2분(시각 없으면 같은 날), 가게 같음 */
  const norm = (s) => String(s || '').replace(/\s+/g, '').toLowerCase();
  function isDuplicate(p, list) {
    return list.some((t) => {
      if (t.amt !== p.amt || t.date !== p.date) return false;
      if (p.raw && t.raw && p.raw === t.raw) return true;
      const a = minutes(p.time), b = minutes(t.time);
      if (a != null && b != null && Math.abs(a - b) > 2) return false;
      if (p.merchant && t.merchant && norm(p.merchant) !== norm(t.merchant)) return false;
      return true;
    });
  }

  /* 정산: 우리 지출을 비율로 나눈 몫 대비 낸 돈. diff>0 이면 상대가 나에게 */
  function settle(items, opt) {
    // items: [{amt, paidByMe:boolean, cat}], opt: {ratio(내 몫 %), catRatio:{cat:%}, settled: 이미 정산한 금액(+면 상대가 나에게 보냄)}
    let total = 0, paidMe = 0, shareMe = 0;
    for (const it of items) {
      const r = (opt.catRatio && opt.catRatio[it.cat] != null ? opt.catRatio[it.cat] : opt.ratio) / 100;
      total += it.amt; if (it.paidByMe) paidMe += it.amt; shareMe += it.amt * r;
    }
    const raw = Math.round(paidMe - shareMe);
    return { total, paidMe, paidYou: total - paidMe, shareMe: Math.round(shareMe), diff: raw - (opt.settled || 0), raw };
  }
  const incomeRatio = (me, you) => (me + you > 0 ? Math.round((me / (me + you)) * 100) : 50);

  /* 반복 레이더: 같은 가게 + 금액 ±5%가 최근 3개월 연속 */
  function radar(txs, today, known = new Set()) {
    const cur = today.slice(0, 7);
    const months = [ymShift(cur, -2), ymShift(cur, -1), cur];
    const prevMonths = [ymShift(cur, -3), ymShift(cur, -2), ymShift(cur, -1)];
    const by = {};
    for (const t of txs) {
      if (!t.merchant || t.recurId || t.installment) continue;
      if (t.t !== 'spend' && t.t !== 'out') continue;
      (by[norm(t.merchant)] ||= []).push(t);
    }
    const out = [];
    for (const [k, list] of Object.entries(by)) {
      if (known.has(k)) continue;
      for (const ms of [months, prevMonths]) {
        const hits = ms.map((m) => list.filter((t) => t.date.slice(0, 7) === m));
        if (hits.some((h) => !h.length)) continue;
        const ref = hits[hits.length - 1][0].amt;
        const ok = hits.every((h) => h.some((t) => Math.abs(t.amt - ref) <= ref * 0.05));
        if (ok) { const last = hits[hits.length - 1][0]; out.push({ key: k, merchant: last.merchant, amt: ref, day: +last.date.slice(8), cat: last.cat, acc: last.acc, t: last.t, lastDate: list.map((t) => t.date).sort().pop() }); break; }
      }
    }
    return out;
  }

  /* 지역화폐 지갑 */
  function wallet(acc, txs, today) {
    const ym = today.slice(0, 7), y = today.slice(0, 4);
    let bal = +acc.init || 0, monthCharge = 0, yearSaved = 0;
    for (const t of txs) {
      if (t.t === 'charge' && t.to === acc.id) {
        bal += t.amt + (t.bonus || 0);
        if (t.date.slice(0, 7) === ym) monthCharge += t.amt;
        if (t.date.slice(0, 4) === y) yearSaved += t.bonus || 0;
      } else if (t.acc === acc.id) {
        if (t.t === 'spend' || t.t === 'out') bal -= t.amt;
        if (t.t === 'refund' || t.t === 'in') bal += t.amt;
      }
    }
    return { bal, monthCharge, yearSaved, overMonth: !!acc.monthLimit && monthCharge > acc.monthLimit, overHold: !!acc.holdLimit && bal > acc.holdLimit };
  }

  const LOCAL_PRESETS = [
    { name: '경기지역화폐', rate: 10 }, { name: '서울사랑상품권', rate: 7 }, { name: '인천e음', rate: 10 }, { name: '동백전', rate: 13 },
    { name: '대구로페이', rate: 13 }, { name: '온통대전', rate: 13 }, { name: '광주상생카드', rate: 13 }, { name: '온누리상품권', rate: 10 },
  ];
  const LOCAL_BLOCKED = /이마트|홈플러스|롯데마트|코스트코|트레이더스|백화점|아울렛|SSM|롯데슈퍼|GS더프레시|홈플러스익스프레스|노브랜드|주유|에너지|칼텍스|S-OIL|에쓰오일|오일뱅크|쿠팡|11번가|G마켓|지마켓|옥션|SSG|온라인/i;

  const api = { occurrenceAfter, dueDates, splitInstallment, isDuplicate, settle, incomeRatio, radar, wallet, clampDay, ymShift, addDays, LOCAL_PRESETS, LOCAL_BLOCKED };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.GGBCore = api;
})(typeof self !== 'undefined' ? self : this);
