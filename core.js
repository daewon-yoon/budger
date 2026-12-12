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

  /* 같은 결제가 알림·문자·연결(CODEF)·붙여넣기로 여러 번 들어와도 한 번만.
     기준: 종류 묶음(지출·출금은 같은 묶음: 체크카드 승인 문자 + 은행 출금 알림) + 금액이 같고
     ① 승인번호가 둘 다 있으면 그것으로만 판단(다르면 같은 금액이라도 다른 결제)
     ② 원문이 같으면 중복 ③ 시각이 둘 다 있으면 ±2분(자정 넘김 포함), 없으면 같은 날
     ④ 가게 이름이 비슷하거나(포함·앞 3글자) 한쪽이 비었거나 '체크카드·출금' 같은 뭉뚱그린 이름 */
  const norm = (s) => String(s || '').replace(/\(주\)|㈜|주식회사|\s+|[()\[\]·.,_-]/g, '').toLowerCase();
  const group = (t) => (t === 'spend' || t === 'out' || !t ? 'out' : t);
  const dayNo = (d) => Math.round(Date.parse(d + 'T00:00:00Z') / 864e5);
  const GENERIC = /^(체크|체크카드|신용카드|카드|출금|결제|승인|일시불|kb체크|nh체크|체크결제|카드결제|페이|간편결제)$/;
  function merSimilar(a, b) {
    a = norm(a); b = norm(b);
    if (!a || !b || GENERIC.test(a) || GENERIC.test(b)) return true;
    if (a === b || a.includes(b) || b.includes(a)) return true;
    return a.slice(0, 3) === b.slice(0, 3);
  }
  function sameMoment(p, t, tol = 2) {
    if (!p.date || !t.date) return false;
    const a = minutes(p.time), b = minutes(t.time);
    if (a != null && b != null) return Math.abs((dayNo(p.date) * 1440 + a) - (dayNo(t.date) * 1440 + b)) <= tol;
    return p.date === t.date;
  }
  function isDuplicate(p, list) {
    return !!findDuplicate(p, list);
  }
  function findDuplicate(p, list) {
    return list.find((t) => {
      if (t.amt !== p.amt || group(t.t) !== group(p.t)) return false;
      if (p.appr && t.appr) return p.appr === t.appr && Math.abs(dayNo(p.date) - dayNo(t.date)) <= 3;
      if (p.raw && t.raw && p.raw === t.raw) return true;
      if (!sameMoment(p, t)) return false;
      return merSimilar(p.merchant, t.merchant);
    }) || null;
  }
  /* 취소(환불)가 들어오면 원래 결제를 찾는다: 승인번호가 같거나, 없으면 같은 금액·비슷한 가게·90일 안의 가장 최근 결제 */
  function findCancelTarget(r, list) {
    const cands = list.filter((t) => (t.t === 'spend' || t.t === 'out') && !t.canceledBy && t.date <= r.date && dayNo(r.date) - dayNo(t.date) <= 90);
    if (r.appr) { const x = cands.find((t) => t.appr === r.appr); if (x) return x; }
    const same = cands.filter((t) => t.amt === r.amt && (!r.appr || !t.appr) && merSimilar(r.merchant, t.merchant));
    same.sort((a, b) => (b.date + (b.time || '')).localeCompare(a.date + (a.time || '')));
    return same[0] || null;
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

  /* 오소리 자연어 파서 (기기 안, AI 없음)
     parseNL("어제 마트 5만4천 지역화폐, 커피 4500 반반", { today, accs, partnerWords })
     → [{ ok, t, amt, merchant, date, acc, payKind, forUs, split, to, raw, why }] */
  const KNUM = { 일: 1, 이: 2, 삼: 3, 사: 4, 오: 5, 육: 6, 칠: 7, 팔: 8, 구: 9 };
  function parseAmount(str) {
    // 숫자+단위 덩어리: 12000 / 12,000 / 1.2만 / 5만4천 / 3만원 / 만오천원 / 30만
    const re = /((?:(?:\d[\d,]*(?:\.\d+)?|[일이삼사오육칠팔구])?\s*(?:억|만|천|백)\s*|\d[\d,]*(?:\.\d+)?\s*)+)(원)?/g;
    let m;
    while ((m = re.exec(str))) {
      const chunk = m[1].trim();
      if (!chunk || !/[\d억만천백]/.test(chunk)) continue;
      const after = str.slice(m.index + m[0].length);
      const before = str.slice(Math.max(0, m.index - 1), m.index);
      if (!m[2] && /^\s*(?:일|월|시|분|명|빵|개|번|회|주|년|차|층|호|%|개월|달|박|살|등|인분|잔|병|장|kg|km)/.test(after)) continue;
      if (/^[일이삼사오육칠팔구]$/.test(chunk[0]) && /[가-힣]/.test(before)) continue; // "오징어"의 '오' 방지
      if (/^\d{1,2}\/\d/.test(str.slice(m.index))) continue; // 12/9
      let total = 0, cur = 0;
      const parts = chunk.replace(/,/g, '').match(/(\d+(?:\.\d+)?|[일이삼사오육칠팔구])?\s*(억|만|천|백)?/g).filter((x) => x.trim());
      for (const part of parts) {
        const pm = part.trim().match(/^(\d+(?:\.\d+)?|[일이삼사오육칠팔구])?\s*(억|만|천|백)?$/);
        if (!pm) continue;
        const bare = pm[1] == null;
        let n = bare ? 1 : KNUM[pm[1]] || parseFloat(pm[1]);
        const u = pm[2];
        const big = bare ? (cur || 1) : cur + n;
        if (u === '억') { total += big * 1e8; cur = 0; }
        else if (u === '만') { total += big * 1e4; cur = 0; }
        else if (u === '천') cur += n * 1e3;
        else if (u === '백') cur += n * 100;
        else cur += n;
      }
      const amt = Math.round(total + cur);
      if (amt >= 10 && amt < 1e11) return { amt, start: m.index, end: m.index + m[0].length };
    }
    return null;
  }
  const DOWS = ['일', '월', '화', '수', '목', '금', '토'];
  function parseDateWord(str, today) {
    const T = new Date(+today.slice(0, 4), +today.slice(5, 7) - 1, +today.slice(8, 10));
    const f = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const shift = (n) => { const d = new Date(T); d.setDate(d.getDate() + n); return f(d); };
    let m;
    if ((m = str.match(/(엊그제|그저께|그제)/))) return { date: shift(-2), word: m[0] };
    if ((m = str.match(/어제/))) return { date: shift(-1), word: m[0] };
    if ((m = str.match(/오늘/))) return { date: today, word: m[0] };
    if ((m = str.match(/(\d{1,2})\s*월\s*(\d{1,2})\s*일/)) || (m = str.match(/(?:^|\s)(\d{1,2})\/(\d{1,2})(?=\s|$)/))) {
      let y = T.getFullYear(); const mo = +m[1], d = +m[2];
      if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
      let dt = new Date(y, mo - 1, d); if (dt > T) dt = new Date(y - 1, mo - 1, d);
      return { date: f(dt), word: m[0].trim() };
    }
    if ((m = str.match(/(지난\s*주\s*)?([일월화수목금토])요일/))) {
      const want = DOWS.indexOf(m[2]);
      let back = (T.getDay() - want + 7) % 7;
      if (m[1]) { const mon = (T.getDay() + 6) % 7; back = mon + 7 - ((want + 6) % 7); }
      return { date: shift(-back), word: m[0] };
    }
    if ((m = str.match(/(?:^|\s)(\d{1,2})\s*일(?=\s|$|에)/))) {
      const d = +m[1]; if (d < 1 || d > 31) return null;
      let dt = new Date(T.getFullYear(), T.getMonth(), d); if (dt > T) dt = new Date(T.getFullYear(), T.getMonth() - 1, d);
      return { date: f(dt), word: m[0].trim() };
    }
    return null;
  }
  function parseNL(text, ctx = {}) {
    const today = ctx.today, accs = ctx.accs || [];
    const partnerRe = ctx.partnerWords?.length ? new RegExp(ctx.partnerWords.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')) : /와이프|아내|남편|신랑|여보|자기/;
    const segs = String(text || '').split(/(?<!\d),|,(?!\d{3}(?!\d))|[，\n;]|\s그리고\s/).map((x) => x.trim()).filter(Boolean);
    const out = []; let carryDate = null;
    for (const raw of segs) {
      let s = ' ' + raw + ' ';
      const r = { ok: false, t: 'spend', amt: 0, merchant: '', date: carryDate || today, acc: '', payKind: '', forUs: false, split: 0, to: '', raw };
      const dw = parseDateWord(s, today);
      if (dw) { r.date = dw.date; carryDate = dw.date; s = s.replace(dw.word, ' '); }
      const a = parseAmount(s);
      if (a) { r.amt = a.amt; s = s.slice(0, a.start) + ' ' + s.slice(a.end); }
      // 계좌 이름 직접 언급 (긴 이름 먼저)
      for (const ac of [...accs].sort((x, y) => (y.name || '').length - (x.name || '').length)) {
        const nm = (ac.name || '').trim(); if (nm.length < 2) continue;
        const alias = [nm, ...(ac.alias || [])].find((w) => w && s.includes(w));
        if (alias) { r.acc = ac.id; r.payKind = ac.kind; s = s.replace(alias, ' '); break; }
      }
      const PAY = [[/지역\s*화폐|지역\s*페이|지역\s*상품권|상품권|온누리/, 'local'], [/체크\s*카드|신용\s*카드|카드/, 'card'], [/현금/, 'cash'], [/계좌\s*이체|계좌|통장/, 'bank']];
      for (const [re, k] of PAY) { const m = s.match(re); if (m) { if (!r.payKind) r.payKind = k; s = s.replace(m[0], ' '); break; } }
      let m;
      if ((m = s.match(/(반반|더치\s*페이|더치|n\s*빵|(\d+)\s*(?:빵|명이서|명))/i))) {
        r.forUs = true; r.split = m[2] ? +m[2] : 2; s = s.replace(m[0], ' ');
      } else if ((m = s.match(/우리\s*(?:돈|같이|함께)?|같이|함께|공동/))) { r.forUs = true; s = s.replace(m[0], ' '); }
      if ((m = s.match(/([가-힣A-Za-z0-9]+?)\s*(?:한테|에게|께|에)\s*(?:보냄|보냈어|보냈음|보냈다|보냈|송금|이체|줌|줬음|줬어|줬다|줬|입금)/)) || (m = s.match(/(?:보냄|송금|이체)\s*(?:→|->)?\s*([가-힣A-Za-z]+)/))) {
        r.t = 'out'; r.to = m[1]; r.merchant = m[1]; r.toPartner = partnerRe.test(m[1]); s = s.replace(m[0], ' ');
        if (r.payKind === 'card' || !r.payKind) r.payKind = 'bank';
      } else if ((m = s.match(/환불|취소/))) { r.t = 'refund'; s = s.replace(m[0], ' '); }
      else if ((m = s.match(/(받음|받았어|받았음|받았다|받았|들어옴|들어왔|입금됨|입금|수입|월급|급여|용돈\s*받)/))) { r.t = 'in'; if (/월급|급여/.test(m[0])) r.merchant = '월급'; s = s.replace(/받음|받았어|받았음|받았다|받았|들어옴|들어왔|입금됨|입금|수입/, ' '); }
      else if ((m = s.match(/(보냄|송금|이체)/))) { r.t = 'out'; s = s.replace(m[0], ' '); if (!r.payKind) r.payKind = 'bank'; }
      else if ((m = s.match(/(충전)/))) { r.t = 'charge'; s = s.replace(m[0], ' '); }
      if (!r.merchant) {
        r.merchant = s.replace(/\b(에서|으로|로|에|을|를|이랑|하고|씀|썼어|썼음|썼다|썼|결제|사먹음|먹음|샀음|삼|원|으로 결제)\b/g, ' ')
          .replace(/(에서|으로|로)(?=\s|$)/g, ' ').replace(/\s(씀|썼어|썼음|썼다|썼|결제함|결제|샀어|샀음|샀다|삼|먹음|원|에|을|를)(?=\s|$)/g, ' ')
          .replace(/[~!?.]+/g, ' ').replace(/\s+/g, ' ').trim();
      }
      r.ok = r.amt > 0;
      if (!r.ok) r.why = '금액을 못 찾았어요';
      out.push(r);
    }
    return out;
  }

  /* 대출 (기기 안 계산, 원 단위 반올림)
     loan: { bal, rate(연 %), months(남은 개월), method: 'annuity'|'equal'|'bullet' } */
  function loanPayment(bal, rate, months) {
    const r = rate / 1200; if (!r) return Math.round(bal / months);
    return Math.round((bal * r) / (1 - Math.pow(1 + r, -months)));
  }
  function loanSchedule(loan, start) {
    const r = loan.rate / 1200, n = loan.months; let bal = loan.bal; const rows = [];
    const pay = loan.method === 'annuity' ? loanPayment(bal, loan.rate, n) : 0;
    const prinEq = Math.round(loan.bal / n);
    for (let i = 1; i <= n && bal > 0; i++) {
      const int = Math.round(bal * r);
      let prin = loan.method === 'annuity' ? pay - int : loan.method === 'equal' ? prinEq : i === n ? bal : 0;
      if (i === n || prin > bal) prin = bal;
      bal -= prin;
      rows.push({ n: i, date: start ? ymShift(start, i - 1) : '', int, prin, pay: int + prin, bal });
    }
    return rows;
  }
  const sum = (a, k) => a.reduce((x, r) => x + r[k], 0);
  // 중도상환: mode 'term'(기간 단축, 월 납입 유지) | 'pay'(월 납입 감소, 기간 유지)
  function loanPrepay(loan, amount, mode = 'term', feeRate = 0) {
    const base = loanSchedule(loan);
    const bal2 = Math.max(0, loan.bal - amount);
    let after;
    if (mode === 'pay' || loan.method !== 'annuity') after = loanSchedule({ ...loan, bal: bal2 });
    else {
      const pay = loanPayment(loan.bal, loan.rate, loan.months), r = loan.rate / 1200;
      const m = r ? Math.ceil(-Math.log(1 - (bal2 * r) / pay) / Math.log(1 + r)) : Math.ceil(bal2 / pay);
      after = loanSchedule({ ...loan, bal: bal2, months: Math.max(1, m) });
    }
    const fee = Math.round(amount * feeRate / 100);
    const saved = sum(base, 'int') - sum(after, 'int');
    return { saved, fee, net: saved - fee, monthsBefore: base.length, monthsAfter: after.length, payBefore: base[0]?.pay || 0, payAfter: after[0]?.pay || 0 };
  }
  // 대환 비교: 같은 잔액·기간에서 새 금리 + 수수료
  function loanRefi(loan, newRate, fee = 0) {
    const a = sum(loanSchedule(loan), 'int'), b = sum(loanSchedule({ ...loan, rate: newRate }), 'int');
    return { before: a, after: b, fee, net: a - b - fee };
  }
  // "주담대 3억 4.1% 30년", "신용대출 2천만 5.5% 3년 만기일시"
  function parseLoan(text) {
    const kind = /주담대|주택\s*담보/.test(text) ? 'mortgage' : /전세/.test(text) ? 'jeonse' : /신용/.test(text) ? 'credit' : /학자금/.test(text) ? 'student' : /마이너스|마통/.test(text) ? 'overdraft' : /대출|융자|빚/.test(text) ? 'other' : '';
    if (!kind) return null;
    const rm = text.match(/(\d+(?:\.\d+)?)\s*%/); const rate = rm ? +rm[1] : 0;
    const t2 = rm ? text.replace(rm[0], ' ') : text;
    const ym = t2.match(/(\d+)\s*년(?!\s*\d)/), mm = t2.match(/(\d+)\s*개월/);
    const months = mm ? +mm[1] : ym ? +ym[1] * 12 : 0;
    const t3 = t2.replace(ym ? ym[0] : '\u0000', ' ').replace(mm ? mm[0] : '\u0000', ' ');
    const a = parseAmount(t3);
    const method = /원금\s*균등/.test(text) ? 'equal' : /만기\s*일시|일시\s*상환|이자만/.test(text) ? 'bullet' : 'annuity';
    return { kind, bal: a ? a.amt : 0, rate, months, method };
  }

  /* 기록 완결성 검사 (기기 안)
     ctx: { today, txs(내 거래, 삭제 제외), recur, loans, accs, bal{accId:기록상 잔액}, quietOk{date:true} } */
  function completenessCheck(ctx) {
    const T = ctx.today, items = [];
    const txs = ctx.txs || [];
    for (const t of txs) if (t.status === 'inbox') items.push({ kind: 'inbox', id: t.id, text: `${t.merchant || '기록'} ${t.amt.toLocaleString('ko-KR')}원 확인 전` });
    for (const r of (ctx.recur || [])) {
      if (r.off) continue;
      for (const d of dueDates(r.rule, r.last, T)) {
        const hit = txs.some((t) => t.recurId === r.id && t.date === d);
        if (!hit) items.push({ kind: 'recur', id: r.id, date: d, text: `${r.tpl.merchant || '고정 지출'} ${d.slice(5).replace('-', '/')} 기록 없음` });
      }
    }
    for (const L of (ctx.loans || [])) {
      if (L.done || !(L.bal > 0)) continue;
      for (const d of dueDates({ freq: 'm', day: L.day || 25 }, L.last || T, T)) items.push({ kind: 'loan', id: L.id, date: d, text: `${L.name} ${d.slice(5).replace('-', '/')} 상환 기록 없음` });
    }
    // 평소 쓰던 사람인데 어제 0건이면 하루 1회 묻기
    const y = addDays(T, -1);
    const spendDays = new Set(txs.filter((t) => t.status === 'confirmed' && (t.t === 'spend' || t.t === 'out') && t.date >= addDays(T, -15) && t.date < y && !t.recurId && !t.loanId).map((t) => t.date));
    if (spendDays.size >= 5 && !txs.some((t) => t.date === y && t.status !== 'dismissed' && (t.t === 'spend' || t.t === 'out')) && !(ctx.quietOk || {})[y]) items.push({ kind: 'quiet', date: y, text: '어제 기록이 없어요. 안 쓴 거 맞죠?' });
    for (const a of (ctx.accs || [])) {
      if (a.realBal == null) continue;
      const gap = a.realBal - ((ctx.bal || {})[a.id] || 0);
      if (Math.abs(gap) >= 10000) items.push({ kind: 'gap', id: a.id, amt: gap, text: `${a.name} ${Math.abs(gap).toLocaleString('ko-KR')}원이 ${gap < 0 ? '비어요' : '남아요'}` });
    }
    return { missing: items.length, items };
  }

  /* 공휴일(대체공휴일 포함). 출처 kholidayz.com 2026·2027 목록(2026-12-09 확인), 매년 갱신 */
  const KR_HOLIDAYS = new Set([
    '2026-01-01', '2026-02-16', '2026-02-17', '2026-02-18', '2026-03-01', '2026-03-02', '2026-05-01', '2026-05-05', '2026-05-24', '2026-05-25', '2026-06-03', '2026-06-06',
    '2026-07-17', '2026-08-15', '2026-08-17', '2026-09-24', '2026-09-25', '2026-09-26', '2026-10-03', '2026-10-05', '2026-10-09', '2026-12-25',
    '2027-01-01', '2027-02-06', '2027-02-07', '2027-02-08', '2027-02-09', '2027-03-01', '2027-05-01', '2027-05-03', '2027-05-05', '2027-05-13', '2027-06-06',
    '2027-07-17', '2027-07-19', '2027-08-15', '2027-08-16', '2027-09-14', '2027-09-15', '2027-09-16', '2027-10-03', '2027-10-04', '2027-10-09', '2027-10-11', '2027-12-25', '2027-12-27',
  ]);
  const dowOf = (s) => new Date(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)).getDay();
  const isOff = (s) => dowOf(s) === 0 || dowOf(s) === 6 || KR_HOLIDAYS.has(s);
  function prevBusinessDay(s) { let d = s; for (let i = 0; i < 14 && isOff(d); i++) d = addDays(d, -1); return d; }
  // 그 달 월급일(주말·공휴일이면 앞 영업일)
  function paydayFor(ym, day, shift = true) { const d = clampDay(ym, day); return shift ? prevBusinessDay(d) : d; }
  // 월급 주기: 직전 월급일(또는 실제 월급 입금일) ~ 다음 월급일 전날
  function payPeriod(ref, day, shift = true, salaryDates = []) {
    const ym = ref.slice(0, 7);
    let start = paydayFor(ym, day, shift);
    if (start > ref) start = paydayFor(ymShift(ym, -1), day, shift);
    let next = paydayFor(ymShift(start.slice(0, 7), 1), day, shift);
    // 실제 월급이 예정일 7일 전 안에 들어왔으면 그날부터 새 달
    for (const sd of salaryDates) {
      if (sd <= ref && sd > start && sd >= addDays(next, -7)) start = sd;
      if (sd < start && sd >= addDays(start, -7) && sd <= ref) start = sd;
      if (sd > ref && sd < next && sd >= addDays(next, -7)) next = sd;
    }
    if (next <= ref) { start = next; next = paydayFor(ymShift(next.slice(0, 7), 1), day, shift); }
    return { start, end: addDays(next, -1), next };
  }

  /* 달별 카테고리 통계: cur·prev = [{key, v}] (v는 지출 +, 환불 −). 큰 순서로 줄 세우고, 그래프는 큰 top개 + 기타 */
  function catMonth(cur, prev, opt = {}) {
    const top = opt.top || 5, other = opt.other || 'etc';
    const sum = (arr) => { const m = {}; for (const x of arr || []) if (x && x.v) m[x.key] = (m[x.key] || 0) + x.v; return m; };
    const a = sum(cur), b = sum(prev);
    const rows = Object.keys(a).filter((k) => a[k] > 0).map((k) => ({ key: k, v: a[k], pv: Math.max(0, b[k] || 0) }))
      .sort((x, y) => y.v - x.v || (x.key < y.key ? -1 : 1));
    const total = rows.reduce((s, r) => s + r.v, 0);
    const prevTotal = Object.values(b).reduce((s, v) => s + Math.max(0, v), 0);
    const pct = (v) => (total ? Math.round((v / total) * 100) : 0);
    for (const r of rows) { r.d = r.v - r.pv; r.pct = pct(r.v); }
    const main = rows.filter((r) => r.key !== other), etc = rows.find((r) => r.key === other);
    let slices;
    if (main.length <= top) slices = [...main.map((r) => ({ key: r.key, keys: [r.key], v: r.v })), ...(etc ? [{ key: other, keys: [other], v: etc.v, other: true }] : [])];
    else {
      const rest = main.slice(top), keys = [...(etc ? [other] : []), ...rest.map((r) => r.key)];
      slices = [...main.slice(0, top).map((r) => ({ key: r.key, keys: [r.key], v: r.v })), { key: other, keys, v: rest.reduce((s, r) => s + r.v, 0) + (etc ? etc.v : 0), other: true }];
    }
    for (const s of slices) s.pct = pct(s.v);
    return { total, prevTotal, rows, slices };
  }
  /* 버저 한 줄: 계산된 값만으로 고른다. 늘어난 카테고리 > 덜 쓴 달 > 제일 많이 쓴 곳 */
  function catComment(res, min = 10000) {
    if (!res || !res.total) return null;
    if (res.prevTotal > 0) {
      const up = res.rows.filter((r) => r.key !== 'hidden' && r.d >= min).sort((x, y) => y.d - x.d)[0];
      if (up) return { kind: 'up', key: up.key, d: up.d };
      if (res.prevTotal - res.total >= min) return { kind: 'down', d: res.prevTotal - res.total };
    }
    const t = res.rows.find((r) => r.key !== 'hidden') || res.rows[0];
    return { kind: 'top', key: t.key, pct: t.pct };
  }
  /* 말로 읽는 금액: 32,400 → 3만 2천 원, 8,000 → 8천 원, 5,400 → 5,400원 */
  function wonSay(n) {
    n = Math.abs(Math.round(n || 0));
    if (n >= 1e4) {
      let m = Math.floor(n / 1e4), k = Math.round((n % 1e4) / 1e3);
      if (k === 10) { m++; k = 0; }
      const ms = m >= 1e4 ? `${Math.floor(m / 1e4)}억${m % 1e4 ? ' ' + (m % 1e4).toLocaleString('ko-KR') + '만' : ''}` : `${m.toLocaleString('ko-KR')}만`;
      return `${ms}${k ? ` ${k}천` : ''} 원`;
    }
    if (n >= 1000 && n % 1000 === 0) return `${n / 1000}천 원`;
    return `${n.toLocaleString('ko-KR')}원`;
  }

  const api = { catMonth, catComment, wonSay, occurrenceAfter, dueDates, splitInstallment, isDuplicate, findDuplicate, findCancelTarget, merSimilar, settle, incomeRatio, radar, wallet, clampDay, ymShift, addDays, LOCAL_PRESETS, LOCAL_BLOCKED, parseAmount, parseDateWord, parseNL, loanPayment, loanSchedule, loanPrepay, loanRefi, parseLoan, completenessCheck, KR_HOLIDAYS, prevBusinessDay, paydayFor, payPeriod };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.GGBCore = api;
})(typeof self !== 'undefined' ? self : this);
