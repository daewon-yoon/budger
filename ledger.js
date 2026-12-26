/* 쓴 돈·들어온 돈 계산의 단 하나의 기준 (12-21, 사용자 "신뢰할 수 있는 인식과 계산이 핵심").
   화면(첫 화면 큰 숫자·달력·전체 기록·하루 영수증·통계·지난달)은 모두 이 규칙만 쓴다.
   경우의 수 트리: tests/TREE.md, 자동 점검: tests/ledger.test.js · tests/cases.test.js

   기록 하나의 '흐름'(flowOf):
     spend  쓴 돈      지출(카드), 출금(가게·사람·공과금·이자)
     refund 쓴 돈 −    환불·승인 취소
     save   모은 돈    저축·투자 칸으로 나간 출금 (적금 자동이체·증권 이체) → 쓴 돈 아님
     move   옮긴 돈    이체·지역화폐 충전·페이 충전·카드값·ATM 인출·내 계좌에서 들어온 돈·적금 만기 → 쓴 돈도 수입도 아님
     repay  갚은 돈    대출 원금 → 쓴 돈 아님(남은 돈에서는 뺌)
     income 들어온 돈  입금(월급·이자·용돈…), 회사·친구가 돌려준 몫은 뺌 */
(function (root) {
  const SAVE_CAT = 'save', MOVE_IN = 'inmove';
  function flowOf(t) {
    if (!t || t.deleted) return 'none';
    switch (t.t) {
      case 'spend': case 'out': return t.cat === SAVE_CAT ? 'save' : 'spend';
      case 'refund': return 'refund';
      case 'in': return t.cat === MOVE_IN ? 'move' : 'income';
      case 'xfer': case 'charge': return 'move';
      case 'repay': return 'repay';
      default: return 'none';
    }
  }
  /* 쓴 돈(내 몫): 지출 − 돌려받을 몫, 환불은 −. back(t) = 회사·친구 몫(앱이 넘겨줌) */
  function spendVal(t, back) {
    const f = flowOf(t);
    if (f === 'spend') return t.amt - (back ? back(t) : 0);
    if (f === 'refund') return -t.amt;
    return 0;
  }
  /* 들어온 돈(내 몫): 회사 돈 돌려받은 것·친구가 보낸 내 몫은 뺌. inBack(t) = 그 몫 */
  function incomeVal(t, inBack) { return flowOf(t) === 'income' ? t.amt - (inBack ? inBack(t) : 0) : 0; }

  /* 기간 합계: start~end(둘 다 포함, 'YYYY-MM-DD'). upTo가 있으면 그날까지만(앞날 예정은 빼고) */
  function sumRange(txs, start, end, o = {}) {
    const r = { spent: 0, income: 0, saved: 0, moved: 0, repaid: 0, refunded: 0, n: 0, byDay: {} };
    const last = o.upTo && o.upTo < end ? o.upTo : end;
    for (const t of txs || []) {
      if (!t || t.deleted || t.date < start || t.date > last) continue;
      const f = flowOf(t); if (f === 'none') continue;
      const d = (r.byDay[t.date] ||= { spent: 0, income: 0, n: 0 });
      r.n++; d.n++;
      if (f === 'spend' || f === 'refund') { const v = spendVal(t, o.back); r.spent += v; d.spent += v; if (f === 'refund') r.refunded += t.amt; }
      else if (f === 'income') { const v = incomeVal(t, o.inBack); r.income += v; d.income += v; }
      else if (f === 'save') r.saved += t.amt;
      else if (f === 'move') r.moved += t.amt;
      else if (f === 'repay') r.repaid += t.amt;
    }
    return r;
  }

  /* ── 기간 ── 달력 달 / 월급날 달. 화면마다 따로 셈하지 않게 여기 한 곳 */
  const pad = (n) => String(n).padStart(2, '0');
  const addDays = (ds, n) => { const d = new Date(ds + 'T00:00:00'); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
  const ymShift = (ym, n) => { const [y, m] = ym.split('-').map(Number); const d = new Date(y, m - 1 + n, 1); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; };
  function calPeriod(ref) { const ym = ref.slice(0, 7), [y, m] = ym.split('-').map(Number); return { start: `${ym}-01`, end: `${ym}-${pad(new Date(y, m, 0).getDate())}`, next: `${ymShift(ym, 1)}-01`, cal: true }; }
  /* payday: {day, shift, salary:[dates]} 없으면 달력 달. payPeriod = GGBCore.payPeriod */
  function periodOf(ref, payday, payPeriod) {
    if (!payday || !payday.day || !payPeriod) return calPeriod(ref);
    return { ...payPeriod(ref, payday.day, payday.shift !== false, payday.salary || []), cal: false };
  }
  /* 바로 앞 기간: '지난달' = 지금 기간 바로 전 기간(월급날 기준이면 지난 월급날~이번 월급날 전날) */
  function prevPeriod(p, payday, payPeriod) { return periodOf(addDays(p.start, -1), payday, payPeriod); }

  /* ── 인식 다듬기 ── 문자·알림·캡처를 읽은 뒤(파서 결과), 기록이 되기 전에 '어떤 돈인지' 바로잡는다.
     p = {t, amt, merchant, raw, cat?}, ctx = {myNames:[내 이름…], accs:[{id,name,kind,owner}]}
     돌려줌: {t, cat?, to?, memo?, why} 바꿀 게 없으면 null */
  const CARD_BILL = /카드\s*(?:대금|값|결제\s*대금|이용\s*대금|결제금액)|카드대금|(?:신한|KB국민|국민|삼성|현대|롯데|하나|우리|BC|비씨|NH|농협|씨티|IBK|기업)\s*카드\s*(?:출금|결제)?\s*$/i;
  const ATM = /\bATM\b|\bCD\s*(?:출금|인출)|현금\s*(?:인출|출금)|자동화\s*기기|ATM출금|인출\s*\(?ATM/i;
  const SAVE = /적금|예금(?!\s*이자)|정기\s*(?:예금|적금)|청약|증권|투자|펀드|\bCMA\b|\bISA\b|\bIRP\b|연금저축|저축(?!은행)|파킹통장|세이프박스|저금통/i;
  const MATURE = /만기|해지|중도\s*해지/;
  const INTEREST = /이자|결산|분배금|배당/;
  const issuerKey = (s) => { const m = String(s || '').match(/(신한|KB국민|국민|삼성|현대|롯데|하나|우리|BC|비씨|NH|농협|씨티|IBK|기업)/i); return m ? ({ 국민: 'KB', KB국민: 'KB', 비씨: 'BC', 농협: 'NH', 기업: 'IBK' }[m[1]] || m[1]) : ''; };
  const sameName = (a, b) => !!a && !!b && a.replace(/\s+/g, '') === b.replace(/\s+/g, '');
  function refine(p, ctx = {}) {
    if (!p || !p.amt) return null;
    const mer = String(p.merchant || '').trim(), raw = String(p.raw || ''), both = mer + '\n' + raw;
    const accs = (ctx.accs || []).filter((a) => a && !a.archived);
    const names = (ctx.myNames || []).filter((n) => n && n.length >= 2);
    if (p.t === 'out' || p.t === 'spend') {
      // 1 카드값: 은행에서 카드사로 나간 돈. 카드로 쓴 돈은 이미 하나씩 적혀 있어서 또 세면 두 번 셈
      if (p.t === 'out' && (CARD_BILL.test(mer) || (/카드/.test(mer) && /대금|결제일|청구/.test(raw)) || /카드\s*대금|카드대금/.test(raw))) {
        const k = issuerKey(mer) || issuerKey(raw.replace(/^[^\n]*\n?/, '')), cs = accs.filter((a) => a.kind === 'card' && a.owner !== 'us'),
          card = accs.find((a) => a.kind === 'card' && k && issuerKey(a.name) === k) || (cs.length === 1 && !issuerKey(cs[0].name) ? cs[0] : null); // 카드가 하나뿐이고 이름에 카드사가 없으면 그 카드
        return { t: 'xfer', to: card ? card.id : '', cat: 'etc', memo: '카드값(쓴 돈은 카드 기록으로 셈)', why: 'card-bill' };
      }
      // 2 ATM·현금 인출: 지갑 현금으로 옮긴 것. 현금으로 쓴 건 따로 적음
      if (p.t === 'out' && ATM.test(both)) {
        const cash = accs.find((a) => a.kind === 'cash' && a.owner !== 'us');
        if (cash) return { t: 'xfer', to: cash.id, cat: 'etc', memo: '현금 인출', why: 'atm' };
        return { t: 'out', cat: 'etc', memo: '현금 인출', why: 'atm-nocash' };
      }
      // 3 내 이름으로 보냄 = 내 다른 계좌로
      if (p.t === 'out' && names.some((n) => sameName(n, mer))) {
        const to = accs.find((a) => a.kind === 'bank' && a.owner !== 'us' && a.id !== p.acc);
        return { t: 'xfer', to: to ? to.id : '', cat: 'etc', memo: '내 계좌로 옮김', why: 'own' };
      }
      // 4 적금·예금·증권으로: 모은 돈(적금 계좌가 있으면 그 계좌로 옮김)
      if (SAVE.test(mer) && !INTEREST.test(mer)) {
        const k = mer.replace(/자동이체|이체|출금|\s+/g, '');
        const sv = accs.find((a) => a.kind === 'save' && (sameName(a.name, mer) || (k && a.name.replace(/\s+/g, '').includes(k)) || (k && k.includes(a.name.replace(/\s+/g, ''))))) || accs.filter((a) => a.kind === 'save').length === 1 && accs.find((a) => a.kind === 'save');
        if (sv && p.t === 'out') return { t: 'xfer', to: sv.id, cat: 'save', memo: '저축', why: 'save-acc' };
        return { t: p.t, cat: 'save', why: 'save' };
      }
      return null;
    }
    if (p.t === 'in') {
      // 적금·예금 만기·해지: 모아 둔 내 돈이 돌아온 것(수입 아님). 이자만 붙은 입금은 수입
      if ((MATURE.test(both) && SAVE.test(both)) || (SAVE.test(mer) && MATURE.test(mer))) return { t: 'in', cat: MOVE_IN, memo: '적금·예금 만기(모은 돈이 돌아옴)', why: 'mature' };
      if (names.some((n) => sameName(n, mer))) return { t: 'in', cat: MOVE_IN, memo: '내 계좌에서 옴', why: 'own-in' };
      return null;
    }
    return null;
  }

  /* 할부 취소: 할부는 확정 때 달마다 한 조각씩(installment.gid) 펼쳐져 있다. 전액 취소가 오면
     취소일까지 나간 조각만큼만 환불로 두고, 아직 안 온 조각은 지운다 → 이번 달 쓴 돈이 크게 −로 튀지 않고, 다음 달에도 안 잡힘.
     r = 취소 기록, list = 기록들, similar(a,b) = 가게 이름 비슷함. 돌려줌 {past, future, pastSum, total} 또는 null */
  function installCancel(r, list, similar) {
    if (!r || r.t !== 'refund') return null;
    const live = (list || []).filter((t) => t && !t.deleted && !t.canceledBy && t.installment && (t.t === 'spend' || t.t === 'out') && t.date <= addDays(r.date, 400));
    let g = r.appr ? live.find((t) => t.appr && t.appr === r.appr) : null;
    if (!g) g = live.find((t) => t.installment.total === r.amt && t.installment.n === 1 && t.date <= r.date && (!similar || similar(r.merchant || '', t.merchant || '')));
    if (!g || g.installment.total !== r.amt) return null; // 부분 취소는 일반 환불로
    const all = live.filter((t) => t.installment.gid === g.installment.gid);
    const past = all.filter((t) => t.date <= r.date), future = all.filter((t) => t.date > r.date);
    return { past, future, pastSum: past.reduce((a, t) => a + t.amt, 0), total: g.installment.total };
  }

  /* 적금·예금 계좌: 만기까지 남은 날, 다 모일 돈(이자 빼고 원금) */
  function savingInfo(a, bal, ref) {
    if (!a || a.kind !== 'save') return null;
    const mat = a.maturity || '', left = mat ? Math.round((new Date(mat + 'T00:00:00') - new Date(ref + 'T00:00:00')) / 864e5) : null;
    let months = 0; if (mat && a.monthly) { const [y1, m1] = ref.split('-').map(Number), [y2, m2] = mat.split('-').map(Number); months = Math.max(0, (y2 - y1) * 12 + (m2 - m1)); }
    return { maturity: mat, daysLeft: left, done: left !== null && left <= 0, soon: left !== null && left > 0 && left <= 30, target: a.monthly ? bal + a.monthly * months : 0 };
  }

  /* 카드 문자의 '누적 N원'으로 빠진 결제 짚기.
     누적을 장부의 달 합계와 견주면 틀린다(카드마다 누적이 시작하는 날이 다름) → 연달아 온 두 문자 사이에 누적이 늘어난 만큼과 그 사이 기록을 견준다.
     hist [{at:'날짜 시각', amt, r:취소 문자}] · txs 그 카드사 기록(지운 것 포함) · from 이 날부터 온 문자만.
     애매하면 덜 말한다: 누적이 줄거나 취소 문자면 거기서 새로 시작, 할부는 전체 금액, 외화는 원화가 확정 전이라 10% 여유. */
  function cumGap(hist, txs, from) {
    const h = (hist || []).filter((p) => p && p.amt > 0 && p.at).sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : (a.r ? 1 : 0) - (b.r ? 1 : 0) || a.amt - b.amt));
    const val = (t) => (t.installment ? (t.installment.n === 1 ? t.installment.total || t.amt : 0) : t.amt);
    const inside = (t, a, b) => (t.time && t.issuer ? `${t.date} ${t.time}` > a && `${t.date} ${t.time}` <= b : t.date >= a.slice(0, 10) && t.date <= b.slice(0, 10));
    const run = (a, b) => {
      const l = (txs || []).filter((t) => (t.t === 'spend' || t.t === 'out') && inside(t, a.at, b.at));
      const known = l.filter((t) => t.issuer), slack = known.reduce((s, t) => s + (t.fx ? t.amt * 0.1 : 0), 0);
      let gap = b.amt - a.amt - known.reduce((s, t) => s + val(t), 0);
      // 카드사를 모르는 기록(손으로 적음)은 빠진 돈보다 크지 않을 때만 그 결제로 본다
      for (const v of l.filter((t) => !t.issuer).map(val).sort((x, y) => y - x)) if (v <= gap) gap -= v;
      return gap >= 1000 + slack ? gap : 0;
    };
    let start = null, last = null, sum = 0;
    const close = () => { if (start && last !== start) sum += run(start, last); };
    for (const p of h) {
      if (from && p.at.slice(0, 10) < from) { start = last = p; continue; }
      // 취소 문자도 아닌데 줄었다가 예전 값 위라면 새로 시작한 게 아니라 카드 두 장이 섞인 것 → 그 사이는 말하지 않는다
      if (start && !p.r && p.amt < last.amt && p.amt >= start.amt) { start = last = p; continue; }
      if (!start || p.r || p.amt < last.amt) { close(); start = last = p; continue; }
      last = p;
    }
    close();
    return sum;
  }

  /* ── 잔액 ── 사람이 알려 준 잔액(balAmt, 그때 = balAt·balT·balTs)에서 그 뒤 기록만 더하고 뺀다.
     그 전 기록은 이미 그 잔액에 들어 있다 → 나중에 지난 석 달 내역을 가져와도 잔액이 안 흔들림.
     잔액을 알려 준 적 없으면 시작 금액(init) + 기록 전부. upTo 뒤의 예정 기록은 아직 안 나간 돈이라 뺌.
     체크카드로 쓴 돈은 통장에서 바로 나간다 → 같은 주인의 통장이 하나뿐이면 그 통장에서 뺌 */
  const anchored = (a) => !!(a && a.balAt && a.balAmt != null);
  function afterAnchor(t, a) {
    if (t.date !== a.balAt) return t.date > a.balAt;
    return (t.created || 0) > (a.balTs || 0) && !(t.time && a.balT && t.time < a.balT); // 같은 날: 그때 이미 있던 기록은 잔액에 든 것, 나중에 들어온 것은 시각으로
  }
  function balancesOf(accs, txs, o = {}) {
    const b = {}, via = {}, by = {}, debit = o.debit || (() => false);
    for (const a of accs || []) { by[a.id] = a; b[a.id] = anchored(a) ? +a.balAmt : +a.init || 0; }
    for (const a of accs || []) if (a.kind === 'card' && debit(a)) { const bk = accs.filter((x) => x.kind === 'bank' && !x.archived && (x.owner === 'us') === (a.owner === 'us')); if (bk.length === 1) via[a.id] = bk[0].id; }
    for (const t of txs || []) {
      if (t.deleted) continue;
      const inRange = !o.upTo || t.date <= o.upTo;
      const add = (id, v) => {
        if (!id) return; const k = via[id] || id, a = by[k];
        if (!anchored(a)) { if (inRange) b[k] = (b[k] || 0) + v; return; }
        const later = afterAnchor(t, a);
        if (later && inRange) b[k] += v; else if (!later && !inRange) b[k] -= v; // 알려 준 날보다 앞선 날의 잔액은 거꾸로
      };
      if (t.t === 'in' || t.t === 'refund') add(t.acc, t.amt);
      else if (t.t === 'spend' || t.t === 'out' || t.t === 'repay') add(t.acc, -t.amt);
      else if (t.t === 'xfer') { add(t.acc, -t.amt); add(t.to, t.amt); }
      else if (t.t === 'charge') { add(t.acc, -t.amt); add(t.to, t.amt + (t.bonus || 0)); }
    }
    return b;
  }
  /* 잔액을 다시 알려 줬을 때: 지난번 잔액 + 그 사이 기록 = 이만큼이어야 하는데 실제는 얼마나 다른가(−면 빠진 지출).
     빠진 기록을 나중에 적으면 저절로 줄어든다 */
  function balGap(a, accs, txs, o = {}) {
    if (!anchored(a) || !a.balPrev) return 0;
    const before = (txs || []).filter((t) => !t.deleted && !afterAnchor(t, a)), old = { ...a, balAmt: null, balAt: '', init: 0, ...a.balPrev };
    return +a.balAmt - (balancesOf([...accs.filter((x) => x.id !== a.id), old], before, { debit: o.debit })[a.id] || 0);
  }
  /* 잔액을 말해도 되나: 잔액을 알려 준 계좌만. 현금·지역화폐·적금은 옮긴 기록이 있어 남은 돈이 있으면 그만큼은 앎 */
  function balKnown(a, bal) { return !!(a && (a.balAt || +a.init || (a.kind !== 'bank' && a.kind !== 'card' && bal > 0))); }
  /* 아직 안 낸 카드값: 이번 달 쓴 돈(남은 할부 포함) + 지난달 쓴 돈에서 이번 달 나간 카드값을 뺀 것.
     더 오래된 건 이미 낸 것으로 봄. 카드를 못 찾은 카드값 출금(to 없음)도 뺀다 */
  function cardDue(ids, txs, today) {
    const ym = today.slice(0, 7), pm = ymShift(ym, -1), set = new Set(ids), cur = {}, prev = {}; let loose = 0;
    for (const t of txs || []) {
      if (t.deleted) continue; const m = t.date.slice(0, 7);
      const v = t.t === 'spend' || t.t === 'out' ? t.amt : t.t === 'refund' ? -t.amt : 0;
      if (v && set.has(t.acc)) { if (m >= ym) cur[t.acc] = (cur[t.acc] || 0) + v; else if (m === pm) prev[t.acc] = (prev[t.acc] || 0) + v; }
      if (t.t === 'xfer' && m === ym && t.date <= today) { if (set.has(t.to)) prev[t.to] = (prev[t.to] || 0) - t.amt; else if (!t.to && (CARD_BILL.test(t.merchant || '') || /카드값/.test(t.memo || ''))) loose += t.amt; }
    }
    const pos = (o) => Object.values(o).reduce((x, v) => x + Math.max(0, v), 0);
    return pos(cur) + Math.max(0, pos(prev) - loose);
  }
  /* 월말까지 쓸 돈: 고정 지출(fix)은 한 번만, 나머지는 하루 평균 × 날수, 앞으로 나갈 것(future)을 더함. 7일 전엔 null */
  function projectSpend(rows, elapsed, daysIn, future = 0) {
    if (elapsed < 7) return null;
    let fix = 0, free = 0; for (const r of rows || []) if (r.fix) fix += r.v; else free += r.v;
    return Math.round(fix + (Math.max(0, free) / elapsed) * daysIn + future);
  }
  /* 기록이 끊긴 기간인가: start~end 안에 기록 없는 날이 gap일 넘게 이어짐(앞뒤 끝 포함) */
  function hasHole(dates, start, end, gap = 9) {
    const n = (a, b) => Math.round((new Date(b + 'T00:00:00') - new Date(a + 'T00:00:00')) / 864e5);
    let last = addDays(start, -1);
    for (const d of [...new Set(dates || [])].filter((x) => x >= start && x <= end).sort()) { if (n(last, d) - 1 > gap) return true; last = d; }
    return n(last, end) > gap;
  }

  /* ── 충전해 두고 쓰는 돈 (12-26) ── 페이머니(네이버페이 머니·카카오페이머니·토스페이머니…)와 지역화폐는 카드가 아니다.
     충전 = 내 통장에서 옮긴 돈, 결제 = 쓴 돈. 잔액이 모자라면 페이가 통장에서 만 원 단위로 저절로 충전하고 결제해서
     '통장 출금 10,000 + 결제 4,500'이 같이 온다 → 출금까지 쓴 돈으로 세면 두 번 센다 */
  const PAY_BRANDS = [['naver', '네이버페이 머니', /네이버\s*페이|네이버\s*파이낸셜|naver\s*pay|n\s*pay/i], ['kakao', '카카오페이머니', /카카오\s*페이|kakao\s*pay/i], ['toss', '토스페이머니', /토스\s*(?:페이)?\s*머니|토스페이(?!먼츠)/], ['samsung', '삼성월렛머니', /삼성\s*(?:월렛|페이)|samsung\s*(?:wallet|pay)/i], ['payco', '페이코 머니', /페이코|payco/i], ['coupay', '쿠페이 머니', /쿠팡?\s*페이/], ['ssg', 'SSG머니', /SSG\s*(?:페이|머니)/i]];
  const LOCAL_NAME = /지역\s*화폐|지역사랑|온누리|서울사랑|서울\s*페이|인천\s*(?:e|이)음|동백전|여민전|온통대전|대전사랑|광주상생|대구로\s*페이|탐나는전|제로페이|코나아이|(?:수원|용인|고양|화성|성남|부천|안산|안양|남양주|평택|시흥|김포|파주|의정부|광명|하남|군포|오산|이천|양주|안성|구리|의왕|포천|여주|동두천|과천|천안|청주|울산)\s*페이/;
  const payBrand = (s) => { const b = PAY_BRANDS.find(([, , re]) => re.test(String(s || ''))); return b ? { key: b[0], name: b[1] } : null; };
  const isMoney = (s) => /(?<!티|교통)머니(?!\s*카드)|선불\s*(?:충전)?금/.test(String(s || ''));
  /* 이름이 충전해 두고 쓰는 돈인가. '네이버페이 머니카드'·'… 체크카드'는 진짜 카드라 null */
  function stored(name) {
    const s = String(name || '').trim(); if (!s) return null;
    if (LOCAL_NAME.test(s)) return { kind: 'local', name: s.slice(0, 20) };
    const b = payBrand(s); return b && isMoney(s) && !/카드/.test(s) ? { kind: 'pay', key: b.key, name: b.name } : null;
  }
  /* 통장 출금의 받는 곳이 페이 회사·지역화폐 '그 자체'인가 ('네이버페이_샘플상점'처럼 가게가 붙어 있으면 결제라서 아님) */
  function topupTo(mer) {
    const s = String(mer || ''), b = payBrand(s), l = !b && LOCAL_NAME.test(s); if (!b && !l) return null;
    const left = (b ? PAY_BRANDS.find((x) => x[0] === b.key)[2] : LOCAL_NAME)[Symbol.replace](s, ' ').replace(/머니|포인트|자동|충전|간편|결제|출금|이체|내\s*통장|주식회사|카드|\(주\)|\(\s*\d*\s*\)/g, '').replace(/[^가-힣A-Za-z0-9]/g, '');
    return left ? null : b ? { kind: 'pay', key: b.key } : { kind: 'local' };
  }
  /* 통장 출금 중 충전인 것 찾기 → [{id, to, t}] 옮긴 돈으로, [{id, del}] 이미 충전 알림으로 적힌 것과 같은 돈.
     잔액이 모자라 부족한 만큼만 빠지기도 한다(12-26 사용자): 2,500원 출금 + 4,500원 결제. 보통은 결제보다 크게 충전돼 금액이 다르다(같은 날 사용자)
     → 10분 안에 같은 페이 결제가 있으면 금액과 상관없이 충전, 남은 돈은 페이머니 잔액.
     머니인지 카드인지 모르던 결제(payVia)도 통장에서 그 페이로 돈이 나갔으면 머니였던 것 → pay: 그 결제, name: 계좌가 없으면 만들 이름.
     만 원 단위도 아니고 짝이 되는 결제도 없으면 그대로 둔다(통장에서 바로 결제한 것일 수 있음) */
  function topups(txs, accs) {
    const A = {}, out = [], used = new Set(); for (const a of accs || []) A[a.id] = a;
    const mins = (t) => (/^\d\d:\d\d/.test(t.time || '') ? +t.time.slice(0, 2) * 60 + +t.time.slice(3, 5) : null);
    const near = (x, y) => { if (x.date !== y.date) return false; const a = mins(x), b = mins(y); return a == null || b == null || Math.abs(a - b) <= 10; };
    const live = (txs || []).filter((t) => t && !t.deleted && t.status !== 'dismissed');
    for (const t of live) {
      const mine = t.t === 'out' || ((t.t === 'xfer' || t.t === 'charge') && t.flowWhy === 'topup');
      if (!mine || t.catEdited || t.partner || t.src === 'manual' || t.source === 'manual' || t.source === 'badger') continue;
      const k = topupTo(t.merchant); if (!k) continue;
      const to = (accs || []).filter((a) => !a.archived && a.owner !== 'us' && a.kind === k.kind && (k.kind === 'local' || (payBrand(a.name) || {}).key === k.key)); if (!to.length && k.kind === 'local') continue;
      const ids = new Set(to.map((a) => a.id));
      const twin = live.find((x) => x !== t && !used.has(x.id) && x.flowWhy === 'charged' && x.amt === t.amt && ids.has(x.to) && near(x, t));
      if (twin) { used.add(twin.id); out.push({ id: t.id, del: twin.id }); continue; }
      if (t.t !== 'out') continue;
      const pays = k.kind === 'pay' ? live.filter((x) => x !== t && !used.has(x.id) && x.t === 'spend' && !x.payCard && !x.partner && (ids.has(x.acc) || (payBrand(x.payVia) || {}).key === k.key) && near(x, t)) : [];
      const paid = pays.find((x) => x.amt === t.amt) || pays.sort((x, y) => Math.abs(x.amt - t.amt) - Math.abs(y.amt - t.amt))[0];
      if (paid) used.add(paid.id);
      const move = paid && !ids.has(paid.acc) && !paid.catEdited && !paid.accPick ? { pay: paid.id } : {};
      if (!to.length) { if (paid) out.push({ id: t.id, to: '', name: PAY_BRANDS.find((x) => x[0] === k.key)[1], t: 'xfer', ...move }); continue; }
      if (k.kind === 'local' ? to.length === 1 || to.some((a) => a.id === t.to) : paid || t.amt % 10000 === 0) out.push({ id: t.id, to: to[0].id, t: k.kind === 'local' ? 'charge' : 'xfer', ...move });
    }
    return out;
  }

  const api = { stored, payBrand, isMoney, topupTo, topups, balancesOf, balGap, balKnown, cardDue, projectSpend, hasHole, cumGap, flowOf, spendVal, incomeVal, sumRange, calPeriod, periodOf, prevPeriod, refine, installCancel, savingInfo, addDays, ymShift, RE: { CARD_BILL, ATM, SAVE, MATURE } };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.GGBLedger = api;
})(typeof self !== 'undefined' ? self : this);
