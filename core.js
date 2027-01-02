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
    // 단위 없는 숫자 둘은 더하지 않는다("GS25 5,200"은 5,225가 아니라 5,200)
    const re = /((?:(?:\d[\d,]*(?:\.\d+)?|[일이삼사오육칠팔구])?\s*(?:억|만|천|백)\s*)+(?:\d[\d,]*(?:\.\d+)?\s*)?|\d[\d,]*(?:\.\d+)?\s*)(원)?/g;
    let m;
    while ((m = re.exec(str))) {
      let chunk = m[1].trim();
      const CNT = /^\s*(?:일|월|시|분|명|빵|개|번|회|주|년|차|층|호|%|개월|달|박|살|등|인분|잔|병|장|kg|km)/;
      if (!m[2] && CNT.test(str.slice(m.index + m[0].length))) { const sp = m[0].match(/^(.*[억만천백])\s+\d+\s*$/); if (sp && /\d/.test(sp[1])) { m[0] = m[1] = sp[1]; chunk = sp[1].trim(); } } // "120만 12개월"의 12는 금액이 아니다
      if (!chunk || !/[\d억만천백]/.test(chunk)) continue;
      const after = str.slice(m.index + m[0].length);
      const at = m.index + m[1].search(/\S/), before = at ? str[at - 1] : '';
      if (!m[2] && CNT.test(after) && !(/^\s*빵/.test(after) && +chunk.replace(/,/g, '') >= 100)) continue;
      if (/^[억만천백]\s*\d/.test(chunk) && /[가-힣]/.test(before)) { re.lastIndex = at + 1; continue; } // "캐시백 3000"의 '백'
      if (/^[일이삼사오육칠팔구]/.test(chunk) && /[가-힣]/.test(before)) { re.lastIndex = at + 1; continue; } // "오징어"의 '오' 방지. "역삼 만오천원"은 '삼'만 건너뛴다
      const nm = /[A-Za-z가-힣]/.test(before) && chunk.match(/^(\d+)\s+[억만천백]/); if (nm) { re.lastIndex = at + nm[1].length; continue; } // "GS25 만오천원"
      if (/^\d{1,2}\/\d/.test(str.slice(m.index))) continue; // 12/9
      if (!/\d/.test(chunk)) { // 숫자 없이 '천·만·백'만: 김밥천국·만두·백반·삼천리·부천원미 같은 이름 속 글자는 금액이 아니다
        const tail = str.slice(m.index + (m[2] ? m[0].length : m[1].trimEnd().length));
        if ((!m[2] && /[A-Za-z가-힣]/.test(before)) || (/^[가-힣]/.test(tail) && !/^(?:원|으로|로|에|을|를|은|는|이|짜리|정도|쯤|씩|어치)(?![가-힣]{3})/.test(tail))) continue;
      }
      if (!m[2] && /^[\d,]+$/.test(chunk)) { // 가게 이름에 든 숫자(GS25·이마트24·29CM)는 금액이 아니다
        const v = +chunk.replace(/,/g, ''), glued = /[A-Za-z가-힣]/.test(before);
        if (/^[A-Za-z]/.test(str.slice(m.index + chunk.length)) || (glued && v < 100) || (v < (glued ? 1000 : 100) && parseAmount(after))) continue;
      }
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
    const DAY = '(?<![가-힣A-Za-z])(W)(?=[^가-힣]|$|에|은|는|도|거|꺼|자|로|날|낮|밤|새벽|아침|점심|저녁)', day = (w) => str.match(new RegExp(DAY.replace('W', w))); // '오늘의집'·'일요일식당'은 가게 이름
    if ((m = day('엊그제|그저께|그제'))) return { date: shift(-2), word: m[0] };
    if ((m = day('어제'))) return { date: shift(-1), word: m[0] };
    if ((m = day('오늘'))) return { date: today, word: m[0] };
    if ((m = str.match(/(\d{1,2})\s*월\s*(\d{1,2})\s*일/)) || (m = str.match(/(?:^|\s)(\d{1,2})\/(\d{1,2})(?=\s|$)/))) {
      let y = T.getFullYear(); const mo = +m[1], d = +m[2];
      if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
      let dt = new Date(y, mo - 1, d); if (dt > T) dt = new Date(y - 1, mo - 1, d);
      return { date: f(dt), word: m[0].trim() };
    }
    if ((m = str.match(/(지난\s*주\s*)?([일월화수목금토])요일(?=[^가-힣]|$|에|은|는|도|거|꺼|로|날|낮|밤|새벽|아침|점심|저녁)/))) {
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
  /* 앞날: "모레 치과 5만원", "다음 주 금요일", "다음 달 5일". 해를 안 적은 "1월 20일"은 두 달 안이면 작년이 아니라 앞날 */
  function parseFutureWord(str, today) {
    const day = (w) => str.match(new RegExp(`(?<![가-힣A-Za-z])(?:${w})(?=[^가-힣]|$|에|은|는|날|낮|밤|새벽|아침|점심|저녁)`));
    let m;
    if ((m = day('내일\\s*모레|낼\\s*모레|모레'))) return { date: addDays(today, 2), word: m[0] };
    if ((m = day('글피'))) return { date: addDays(today, 3), word: m[0] };
    if ((m = day('내일|낼'))) return { date: addDays(today, 1), word: m[0] };
    if ((m = str.match(/(?<=\s)다음\s*주\s*([일월화수목금토])요일(?:에)?(?=\s|$)/))) { const mon = addDays(today, 7 - ((parseD(today).getDay() + 6) % 7)); return { date: addDays(mon, (DOWS.indexOf(m[1]) + 6) % 7), word: m[0] }; }
    if ((m = str.match(/(?<=\s)(?:다음|담)\s*달\s*(\d{1,2})\s*일(?:에)?(?=\s|$)/)) && +m[1] >= 1 && +m[1] <= 31) return { date: clampDay(ymShift(today.slice(0, 7), 1), +m[1]), word: m[0] };
    if ((m = str.match(/(?<=\s)(\d{1,2})\s*월\s*(\d{1,2})\s*일(?:에)?(?=\s|$)/)) && +m[1] >= 1 && +m[1] <= 12 && +m[2] >= 1 && +m[2] <= dim(`${today.slice(0, 4)}-${pad(+m[1])}`) && !/썼|샀|냈|먹었/.test(str)) {
      for (const y of [+today.slice(0, 4), +today.slice(0, 4) + 1]) { const d = `${y}-${pad(+m[1])}-${pad(+m[2])}`; if (d > today && d <= addDays(today, 60)) return { date: d, word: m[0] }; }
    }
    return null;
  }
  /* 되풀이: "매달 5일", "매달 말일", "매주 월요일", "매년 3월 2일". 날을 안 적으면 rule은 그 기록의 날짜로 정한다 */
  function parseRepeat(str) {
    let m;
    if ((m = str.match(/(?<=\s|^)(?:매달|매월|달마다|다달이)(?:\s*(?:(\d{1,2})\s*일|(말일|마지막\s*날)))?(?:에|마다|씩)?(?=\s|$)/))) { const d = m[2] ? 31 : +m[1] || 0; return d > 31 ? null : { freq: 'm', day: d, word: m[0] }; }
    if ((m = str.match(/(?<=\s|^)매주(?:\s*([일월화수목금토])요일)?(?:에|마다|씩)?(?=\s|$)/))) return { freq: 'w', dow: m[1] ? DOWS.indexOf(m[1]) : null, word: m[0] };
    if ((m = str.match(/(?<=\s|^)(?:매년|해마다)(?:\s*(\d{1,2})\s*월\s*(\d{1,2})\s*일)?(?:에|마다|씩)?(?=\s|$)/)) && !(+m[1] > 12 || +m[2] > 31)) return { freq: 'y', md: m[1] ? `${pad(+m[1])}-${pad(+m[2])}` : '', word: m[0] };
    return null;
  }
  /* 쉼표 없이 이어 적은 것 나누기: "커피 4500 편의점 2300" → 두 줄. 금액마다 제 이름이 있을 때만 나누고,
     "4500 -500 할인"·"30만 중 5만"처럼 앞 금액에 딸린 말이면 나누지 않는다 */
  const SP_TAIL = /^\s*(?:(?:(?:체크|신용)\s*카드|카드|현금|지역\s*화폐|지역\s*페이|계좌\s*이체|계좌|통장|반반|더치\s*페이|더치|같이|함께|\d+\s*명(?:이서)?)(?:으로|로)?(?=\s)\s*)+/;
  const SP_STOP = /^\s*(?:[-−~→(/x×*=]|(?:중|중에|중에서|총|합계|잔액|할인|쿠폰|적립|포인트|캐시백|페이백|거스름돈|부터|에서|짜리|씩|정도|넘게|이상|이하)(?=\s|\d|$))/;
  const spName = (x) => /[가-힣A-Za-z]/.test(x.replace(/\d[\d,]*\s*(?:개월|명이서|명|개|번|회|잔|병|장|인분|월|일|시|분)/g, ' ').replace(/(?:^|\s)(?:엊그제|그저께|그제|어제|오늘|내일|모레|매달|매월|매주|카드|체크카드|신용카드|현금|통장|계좌|원|[일월화수목금토]요일)(?:에|로|으로)?(?=\s|$)/g, ' '));
  function splitItems(raw) {
    const hit = []; let at = 0;
    for (let a; hit.length < 12 && (a = parseAmount(raw.slice(at))); at += a.end) hit.push({ s: at + a.start, e: at + a.end });
    if (hit.length < 2) return [raw];
    const out = [], lead = !spName(raw.slice(0, hit[0].s));
    if (lead) { // "4500 커피 2300 편의점"
      for (let i = 0; i < hit.length; i++) { const end = i + 1 < hit.length ? hit[i + 1].s : raw.length, rest = raw.slice(hit[i].e, end); if (SP_STOP.test(rest) || !spName(rest)) return [raw]; out.push((i ? '' : raw.slice(0, hit[0].s)) + raw.slice(hit[i].s, end)); }
    } else {
      let from = 0;
      for (let i = 0; i < hit.length; i++) {
        let e = hit[i].e;
        if (i + 1 < hit.length) { const gap = raw.slice(e, hit[i + 1].s), t = gap.match(SP_TAIL), rest = t ? gap.slice(t[0].length) : gap; if (SP_STOP.test(gap) || SP_STOP.test(rest) || /[-−]\s*$/.test(gap) || !spName(rest)) return [raw]; if (t) e += t[0].length; } else { if (SP_STOP.test(raw.slice(e))) return [raw]; e = raw.length; }
        out.push(raw.slice(from, e).replace(/^\s*(?:\+|이랑|랑|하고)(?=\s|[가-힣A-Za-z])\s*/, '')); from = e;
      }
    }
    // "엄마 50만 아빠 30만 보냄": 끝의 '보냄'은 모두에게
    const v = out[out.length - 1].match(/\s(보냄|보냈\S*|송금(?:함|했\S*)?|이체(?:함|했\S*)?)\s*$/);
    if (v && !/한테|에게|께/.test(raw)) for (let i = 0; i < out.length - 1; i++) out[i] += ' ' + v[1];
    return out.map((x) => x.trim());
  }
  const OFF_WORD = /(?<=\s)(?:할인|쿠폰(?:\s*할인)?|캐시\s*백|페이\s*백)(?=\s|받|됨|됐)/, PPL = { 둘: 2, 셋: 3, 넷: 4, 다섯: 5, 여섯: 6 };
  function parseNL(text, ctx = {}) {
    const today = ctx.today, accs = ctx.accs || [];
    const partnerRe = ctx.partnerWords?.length ? new RegExp(ctx.partnerWords.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')) : /와이프|아내|남편|신랑|여보|자기/;
    const segs = String(text || '').split(/(?<!\d),|,(?!\d{3}(?!\d))|[，\n;]|\s그리고\s/).map((x) => x.trim()).filter(Boolean).flatMap(splitItems);
    const out = []; let carryDate = null;
    for (const raw of segs) {
      let s = ' ' + raw + ' ';
      const r = { ok: false, t: 'spend', amt: 0, merchant: '', date: carryDate || ctx.date || today, acc: '', payKind: '', forUs: false, split: 0, to: '', raw };
      const rp = parseRepeat(s); if (rp) s = s.replace(rp.word, ' ');
      const dw = parseFutureWord(s, today) || parseDateWord(s, today);
      if (dw) { r.date = dw.date; carryDate = dw.date; s = s.replace(dw.word, ' '); }
      const a = parseAmount(s);
      let neg = false;
      if (a) {
        r.amt = a.amt; let head = s.slice(0, a.start), rest = s.slice(a.end).replace(/^(?:짜리|어치)(?=\s)/, '');
        if (/\s[-−]\s*$/.test(head)) { neg = true; head = head.replace(/[-−]\s*$/, ''); } // "-3000 할인"
        const om = rest.match(/^\s*[-−]\s*(?=\d)/), o = om && parseAmount(rest.slice(om[0].length)); // "커피 4500 -500 할인" → 낸 돈 4,000
        if (o && o.start === 0 && o.amt < r.amt) { r.amt -= o.amt; r.off = o.amt; rest = (' ' + rest.slice(om[0].length + o.end)).replace(OFF_WORD, ' '); }
        s = head + ' ' + rest;
      }
      if (rp && a) { // 날을 적어 둔 되풀이는 그날부터, 날이 없으면 이번에 낸 것까지 적는다
        const { word, ...rule } = rp, own = rp.freq === 'm' ? !!rp.day : rp.freq === 'w' ? rp.dow != null : !!rp.md;
        if (!own) Object.assign(rule, rp.freq === 'm' ? { day: +r.date.slice(8) } : rp.freq === 'w' ? { dow: parseD(r.date).getDay() } : { md: r.date.slice(5) });
        r.repeat = rule; r.paid = !own || !!dw || occurrenceAfter(rule, addDays(today, -1)) === today;
      }
      // 계좌 이름 직접 언급 (긴 이름 먼저)
      for (const ac of [...accs].sort((x, y) => (y.name || '').length - (x.name || '').length)) {
        const nm = (ac.name || '').trim(); if (nm.length < 2) continue;
        const alias = [nm, ...(ac.alias || [])].find((w) => w && s.includes(w));
        if (alias) { r.acc = ac.id; r.payKind = ac.kind; s = s.replace(alias, ' '); break; }
      }
      // 아래 말들은 낱말로 쓰였을 때만 뜻으로 읽는다('카드나라'·'우리분식'·'수입상가'·'충전소'·'반반치킨'은 가게 이름)
      { const m = s.match(/(네이버\s*페이|카카오\s*페이|토스\s*(?:페이)?|삼성\s*(?:월렛|페이)|페이코)\s*머니(?!\s*카드)(?:로|에서|에)?/); if (m && !r.acc) { r.payKind = 'pay'; r.payName = m[0].replace(/(로|에서|에)$/, ''); s = s.replace(m[0], ' '); } }
      s = s.replace(/(?:QR|큐알)\s*(?:코드)?\s*(?:결제(?:로)?|로|으로|찍고)(?=\s)/i, ' '); // QR은 내는 방법이지 가게가 아님
      const PAY = [[/지역\s*화폐|지역\s*페이|지역\s*상품권|상품권|온누리/, 'local'], [/(?:체크\s*카드|신용\s*카드|카드)(?=\s|로|으로|에서|에|값|결제|긁|씀)/, 'card'], [/현금(?=\s|으로|에서|결제|냄|씀)/, 'cash'], [/(?:계좌\s*이체|계좌|통장)(?=\s|로|으로|에서|에|이체)/, 'bank']];
      for (const [re, k] of PAY) { const m = s.match(re); if (m) { if (!r.payKind) r.payKind = k; s = s.replace(m[0], ' '); break; } }
      let m;
      const cnt = s.match(/(?<=\s)(둘|셋|넷|다섯|여섯)이서(?=\s)/), dv = s.match(/(?<=\s)(?:나눠서?|나누어)\s*(?:냄|냈\S*|낸\s*거|내기)(?=\s)/);
      if (cnt && (dv || /\s(?:반반|더치\S*|n\s*빵)(?=\s)/i.test(s))) { r.forUs = true; r.split = PPL[cnt[1]]; s = s.replace(cnt[0], ' ').replace(/(?<=\s)(?:반반(?:으로|씩)?|더치(?:\s*페이)?(?:로)?|n\s*빵)(?=\s)/i, ' '); if (dv) s = s.replace(dv[0], ' '); }
      else if (dv) { const nm = s.match(/(?<=\s)(\d+)\s*명(?:이서)?(?=\s)/); r.forUs = true; r.split = nm && +nm[1] > 1 ? +nm[1] : 2; s = s.replace(dv[0], ' '); if (nm) s = s.replace(nm[0], ' '); }
      else if ((m = s.match(/(반반(?=\s|으로|씩)|더치\s*페이|더치(?=\s|로)|n\s*빵|(?<!\d)(\d{1,2})\s*(?:빵|명이서|명))/i))) {
        r.forUs = true; r.split = m[2] ? +m[2] : 2; s = s.replace(m[0], ' ');
      } else if ((m = s.match(/(?<=\s)(?:우리(?:\s*(?:돈|같이|함께))?|같이|함께|공동)(?:으로|로)?(?=\s)/))) { r.forUs = true; s = s.replace(m[0], ' '); }
      if ((m = s.match(/([가-힣A-Za-z0-9]+?)\s*(?:한테|에게|께|에)\s*(?:보냄|보냈어|보냈음|보냈다|보냈|송금|이체|줌|줬음|줬어|줬다|줬|입금)/)) || (m = s.match(/(?:보냄|송금|이체)(?:\s*(?:→|->)\s*|\s+)([가-힣A-Za-z]+)/))) {
        r.t = 'out'; r.to = m[1]; r.merchant = m[1]; r.toPartner = partnerRe.test(m[1]); s = s.replace(m[0], ' ');
        if (r.payKind === 'card' || !r.payKind) r.payKind = 'bank';
      } else if ((m = s.match(/(?:환불|취소)(?=\s|됨|됐|된|했|함|받|건|금)/))) { r.t = 'refund'; s = s.replace(m[0], ' '); }
      else if ((m = s.match(/(받음|받았어|받았음|받았다|받았|들어옴|들어왔|입금됨|(?:입금|수입|월급|급여)(?=\s|됐|했|들어|이\s|은\s)|용돈\s*받)/))) { r.t = 'in'; if (/월급|급여/.test(m[0])) r.merchant = '월급'; s = s.replace(/받음|받았어|받았음|받았다|받았|들어옴|들어왔|입금됨|입금|수입/, ' '); }
      else if ((m = s.match(/(보냄|송금|이체)(?=\s|함|했|해)/))) { r.t = 'out'; s = s.replace(m[0], ' '); if (!r.payKind) r.payKind = 'bank'; }
      else if ((m = s.match(/(충전)(?=\s|함|했|해|금)/))) { r.t = 'charge'; s = s.replace(m[0], ' '); }
      if (r.t === 'spend' && r.amt && !r.off && (neg ? OFF_WORD.test(s) : /^\s*(?:할인|캐시\s*백|페이\s*백)(?:\s*(?:받음|받았\S*|됨|됐\S*))?\s*$/.test(s))) r.t = 'refund'; // 깎아 준 돈은 쓴 돈이 아니라 돌아온 돈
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

  /* 버저에게 말로 고치기: "GS25 5,500원으로 고쳐줘", "방금 거 식비야", "어제 스타벅스 지워줘"
     고치라는 말이 아니면 null(그때만 새 기록으로 적는다).
     → { op: 'set'|'del', field, value, ids(최근 순), why: ''|'what'(무엇으로?)|'which'(어느 기록?)|'none'(그런 기록 없음) }
     ctx: { today, txs(내 기록), cats, accs, lastId(방금 적거나 고친 기록) } */
  const ED_SET = /\s*(?:좀\s*)?(?:고쳐|바꿔|바꾸어|변경|수정|정정|옮겨)\s*(?:해)?\s*(?:줄래|줘|주라|주세요|놔줘|놔|봐|하자)?요?$/;
  const ED_DEL = /\s*(?:좀\s*)?(?:(?:지워|없애|빼)\s*(?:줄래|줘|주라|주세요|버려|라)?|삭제\s*(?:해\s*(?:줄래|줘|주세요|버려)?|하자)?|취소\s*해\s*(?:줄래|줘|주세요)?)요?$/;
  const ED_COP = /(?:이에요|예요|이었어|였어|입니다|이야|야|임)$/;
  const ED_LAST = /(?:방금|아까|직전|마지막)\s*(?:전에?\s*)?(?:적은|기록한|쓴|넣은|말한|산)?\s*(?:거|것|기록|건)(?:는|은|를|을)?(?=\s|$)|(?:^|\s)(?:그거|이거|그건|이건|그걸|이걸)(?:는|를)?(?=\s|$)/;
  const ED_WORD = /(?:^|\s)(?:금액|가격|카테고리|분류|칸|날짜|결제\s*수단|결제|기록|내역|거|것|꺼|건)(?:을|를|은|는|이|가)?(?=\s|$)/g;
  function parseEdit(q, ctx = {}) {
    let s = String(q || '').trim(); if (/\n/.test(s) || s.length > 80 || /\?\s*$|어떻게|얼마/.test(s)) return null;
    s = s.replace(/[.!~ㅋㅎㅠ\s]+$/, '').replace(/\s+/g, ' ');
    const byNew = (a, b) => (b.date || '').localeCompare(a.date || '') || (b.time || '').localeCompare(a.time || '') || (b.created || 0) - (a.created || 0);
    const txs = [...(ctx.txs || [])].sort(byNew), cats = ctx.cats || [], accs = ctx.accs || [];
    const out = { op: 'set', field: '', value: null, ids: [], why: '' };
    const oops = s.match(/^(?:아니야|아냐|아니)[,\s]+(?=.)/); if (oops && ctx.lastId) s = s.slice(oops[0].length);
    const last = ED_LAST.test(s) || !!(oops && ctx.lastId);
    const neg = s.match(/^(.*?)\s*(?:이|가)?\s*(?:아니고|아니라|말고)[,\s]+(.+)$/);
    let rest, old = '';
    if (ED_DEL.test(s)) { out.op = 'del'; rest = s.replace(ED_DEL, ''); }
    else {
      const cmd = ED_SET.test(s); let b = s.replace(ED_SET, '');
      if (!cmd && !(neg && (ED_COP.test(s) || /\d\s*(?:만|천)?\s*원$/.test(s))) && !(last && (ED_COP.test(s) || /\d\s*(?:만|천)?\s*원$/.test(s)))) return null;
      if (neg) { old = neg[1]; b = neg[2].replace(ED_SET, ''); }
      b = b.trim().replace(cmd ? /(?:으로|로)$/ : ED_COP, '').trim();
      const v = editValue(b, { ...ctx, cats, accs });
      if (v) { out.field = v.field; out.value = v.value; rest = v.rest; }
      else if (neg && b) { out.field = 'merchant'; out.value = b; rest = ''; }
      else { out.why = 'what'; rest = b; }
      rest = old + ' ' + rest;
    }
    // 어느 기록인지: 방금 거 · 날짜 · 금액 · 가게(없으면 카테고리)
    let r = ' ' + rest.replace(ED_LAST, ' ').replace(/(?:가게\s*)?이름(?:을|를|은|는)?(?=\s|$)/g, ' ').replace(ED_WORD, ' ').replace(ED_WORD, ' ') + ' ', hits = txs, told = false;
    const dw = parseDateWord(r, ctx.today); if (dw) { r = r.replace(dw.word, ' '); hits = hits.filter((t) => t.date === dw.date); told = true; }
    const am = parseAmount(r); if (am) { r = r.slice(0, am.start) + ' ' + r.slice(am.end).replace(/^(?:짜리|을|를|은|는)(?=\s)/, ''); hits = hits.filter((t) => t.amt === am.amt); told = true; }
    const words = r.split(/\s+/).map((w) => w.replace(/(?:에서|한테|에게)$/, '').replace(/(?<=.{2})(?:을|를|은|는|에|꺼|거|의)$/, '')).filter((w) => w && !/^(?:산|쓴|낸|먹은|결제한|적은|에|에서|을|를|은|는|그|이|저|내|좀|원)$/.test(w));
    if (words.length) {
      told = true; const all = norm(words.join(''));
      let by = hits.filter((t) => { const m = norm(t.merchant); return m.length >= 2 && (all.includes(m) || m.includes(all)); });
      if (!by.length) by = hits.filter((t) => { const m = norm(t.merchant); return words.every((w) => norm(w).length >= 2 && m.includes(norm(w))); });
      if (!by.length) { const c = cats.filter((c) => catWords(c).some((w) => norm(w) === all)).map((c) => c.id); by = hits.filter((t) => c.includes(t.cat)); }
      hits = by;
    }
    if (last) { const x = told ? hits.find((t) => t.id === ctx.lastId) || hits[0] : txs.find((t) => t.id === ctx.lastId) || [...txs].sort((a, b) => (b.created || 0) - (a.created || 0) || byNew(a, b))[0]; hits = x ? [x] : []; told = true; }
    else if (!told) { const x = txs.find((t) => t.id === ctx.lastId); hits = x ? [x] : []; if (!x) out.why = out.why || 'which'; }
    else if (hits.length > 1) { const x = hits.find((t) => t.id === ctx.lastId); if (x) hits = [x]; }
    out.ids = hits.map((t) => t.id); if (!out.why && !hits.length) out.why = 'none';
    return out;
  }
  const catWords = (c) => [...new Set([c.name, ...String(c.name || '').split('·')])].filter(Boolean);
  // 말 끝에 온 새 값 하나: 이름 · 날짜 · 금액 · 누구 몫 · 카테고리 · 결제 수단
  function editValue(b, ctx) {
    let m;
    if ((m = b.match(/^(.*?)(?:^|\s)(?:가게\s*)?(?:이름|상호)(?:을|를|은|는)?\s+(.+)$/))) return { field: 'merchant', value: m[2].trim().slice(0, 30), rest: m[1] };
    if ((m = b.match(/(?:^|\s)((?:엊그제|그저께|그제|어제|오늘|\d{1,2}\s*월\s*\d{1,2}\s*일|\d{1,2}\/\d{1,2}|(?:지난\s*주\s*)?[일월화수목금토]요일|\d{1,2}\s*일))$/))) {
      const d = parseDateWord(' ' + m[1] + ' ', ctx.today); if (d) return { field: 'date', value: d.date, rest: b.slice(0, m.index) };
    }
    if ((m = b.match(/(?:^|\s|[을를은는])((?:(?:\d[\d,]*(?:\.\d+)?)?\s*(?:억|만|천|백)\s*)+(?:\d[\d,]*)?\s*원?|\d[\d,]*\s*원?)$/))) {
      const a = parseAmount(m[1]); if (a) return { field: 'amt', value: a.amt, rest: b.slice(0, b.length - m[1].length) };
    }
    if ((m = b.match(/(?:^|\s)(우리\s*(?:돈|지출|거|꺼|몫)|내\s*(?:돈|용돈|거|꺼|몫))$/))) return { field: 'forUs', value: /^우리/.test(m[1]), rest: b.slice(0, m.index) };
    const end = (list, names, field) => {
      const c = list.flatMap((x) => names(x).map((w) => [w, x.id])).filter(([w]) => b === w || b.endsWith(' ' + w)).sort((x, y) => y[0].length - x[0].length);
      if (!c.length) return null; const w = c[0][0];
      return { field, value: c.filter((x) => x[0] === w).map((x) => x[1]), rest: b.slice(0, b.length - w.length) };
    };
    const a = end(ctx.accs, (x) => [x.name, ...(x.alias || [])].filter(Boolean), 'acc'), c = end(ctx.cats, catWords, 'cat');
    return a || c;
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
  // 앞으로 1년 동안 갚을 원리금. 만기에 한 번에 갚는 대출은 이자만(원금까지 세면 만기 있는 해에 비율이 터무니없이 커짐)
  const loanYear = (L) => { const rows = L.bal > 0 ? loanSchedule({ ...L, months: Math.max(1, L.months || 1) }).slice(0, 12) : []; return sum(rows, L.method === 'bullet' ? 'int' : 'pay'); };
  // DSR = 1년 원리금 / 세전 연 소득(%). 소득을 모르면 null(0%라고 하지 않음)
  const dsrOf = (loans, gross) => { const pay = loans.reduce((a, l) => a + loanYear(l), 0); return { pay, total: loans.reduce((a, l) => a + (l.bal || 0), 0), pct: gross > 0 ? Math.round((pay / gross) * 1000) / 10 : null }; };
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
  /* 챙길 날(달력 노란 칸): 해마다 같은 날 + 설날·추석(음력이라 해마다 다름, 한국 음력으로 계산해 적어 둔 표). 표 밖의 해는 비워 둔다 */
  const SEOL = { 2026: '02-17', 2027: '02-07', 2028: '01-27', 2029: '02-13', 2030: '02-03', 2031: '01-23', 2032: '02-11', 2033: '01-31', 2034: '02-19', 2035: '02-08', 2036: '01-28' };
  const CHUSEOK = { 2026: '09-25', 2027: '09-15', 2028: '10-03', 2029: '09-22', 2030: '09-12', 2031: '10-01', 2032: '09-19', 2033: '09-08', 2034: '09-27', 2035: '09-16', 2036: '10-04' };
  function krDays(y) {
    return [['01-01', '새해'], [SEOL[y], '설날'], ['05-08', '어버이날', '어버이'], [CHUSEOK[y], '추석'], ['12-25', '크리스마스', '성탄절']].filter((x) => x[0]).map(([md, name, tag]) => ({ on: `${y}-${md}`, name, tag: tag || name }));
  }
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

  /* 달력 농도: 이 기간에 쓴 날들 가운데 몇 번째로 많이 썼나 → 1(보통)·2(좀 쓴 날)·3(많이 쓴 며칠), 4는 제일 많이 쓴 하루만. 쓴 날이 5일이 안 되면 견줄 것이 없어 모두 1 */
  function dayLevels(by) {
    const e = Object.entries(by).filter(([, v]) => v > 0), out = {}, top = Math.max(...e.map(([, v]) => v));
    for (const [d, v] of e) { const r = e.length < 5 ? 0 : e.filter(([, x]) => x < v).length / e.length; out[d] = r >= 0.86 ? (v === top ? 4 : 3) : r >= 0.6 ? 2 : 1; }
    return out;
  }

  /* '쿠팡에서 얼마 썼어?' → 언제(start·end·label, 지난달은 kind:'last') + 남은 낱말(가게일 수 있는 것). 모르는 말을 전체 금액으로 답하지 않으려고 낱말을 남긴다 */
  const ASK_STOP = /^(?:나|내|난|내가|나는|우리|우리가|둘이|돈|쓴|쓴돈|쓰는|총|전체|전부|모두|다|합계|합쳐서|지금까지|여태|여태까지|현재|요즘|이달|한달|동안|대략|정도|도대체|진짜|좀|뭐|야|버저|버저야|알려줘|알려|줘|보여줘|궁금해|지출|금액|기록|결제|결제한|생활비|썼더라|썼니|썼나|썼나요|썼어요|썼지|썼는지|썼어|썼을까|쓴거|쓴거야|쓴건|있어|있지|했어|했지|거야|거지|나갔어|나갔지|나갔어요|들었어|들었지|됐어|돼|씀|이야|인가|인지)$/;
  function parseAsk(q, today, skip = []) {
    let s = String(q || '').replace(/[?!.~,]/g, ' '), r = { kind: 'this', start: '', end: '', label: '' };
    const dow = (new Date(today + 'T00:00:00Z').getUTCDay() + 6) % 7, y = +today.slice(0, 4);
    const set = (start, end, label) => { r = { kind: 'span', start, end, label }; };
    const cut = (re, f) => { const m = s.match(re); if (!m) return false; s = s.replace(re, ' '); f(m); return true; };
    cut(/오늘/, () => set(today, today, '오늘')) || cut(/그저께|그제|엊그제/, () => set(addDays(today, -2), addDays(today, -2), '그저께')) || cut(/어제/, () => set(addDays(today, -1), addDays(today, -1), '어제'))
      || cut(/(?:이번|금)\s*주/, () => set(addDays(today, -dow), today, '이번 주')) || cut(/(?:지난|저번)\s*주/, () => set(addDays(today, -dow - 7), addDays(today, -dow - 1), '지난주'))
      || cut(/(?:지난|저번)\s*달/, () => { r.kind = 'last'; }) || cut(/이번\s*달/, () => {})
      || cut(/(?:(작년|지난\s*해|올해)\s*)?(?<!\d)(1[0-2]|[1-9])\s*월(?:달)?(?:\s*(\d{1,2})\s*일)?/, (m) => {
        const mo = +m[2], yy = m[1] ? (m[1] === '올해' ? y : y - 1) : mo > +today.slice(5, 7) ? y - 1 : y, ym = `${yy}-${pad(mo)}`, lab = `${yy < y ? yy + '년 ' : ''}${mo}월`;
        if (m[3]) { const d = clampDay(ym, +m[3]); set(d, d, `${lab} ${+m[3]}일`); } else set(`${ym}-01`, addDays(ymShift(ym, 1) + '-01', -1), lab); })
      || cut(/올해/, () => set(`${y}-01-01`, today, '올해')) || cut(/작년|지난\s*해/, () => set(`${y - 1}-01-01`, `${y - 1}-12-31`, '지난해'));
    s = s.replace(/얼마(?:나|야|예요|지|를|큼)?/g, ' ');
    const words = s.split(/\s+/).map((w) => w.replace(/(?:에서는|에서|에게|한테|에는|에|은|는|을|를)$/, '')).filter((w) => w.length >= 2 && !ASK_STOP.test(w) && !skip.some((n) => w.startsWith(n)));
    return { ...r, words };
  }
  const api = { parseRepeat, parseAsk, dayLevels, krDays, catMonth, catComment, wonSay, occurrenceAfter, dueDates, splitInstallment, isDuplicate, findDuplicate, findCancelTarget, merSimilar, settle, incomeRatio, radar, wallet, clampDay, ymShift, addDays, LOCAL_PRESETS, LOCAL_BLOCKED, parseAmount, parseDateWord, parseNL, parseEdit, loanPayment, loanSchedule, loanYear, dsrOf, loanPrepay, loanRefi, parseLoan, completenessCheck, KR_HOLIDAYS, prevBusinessDay, paydayFor, payPeriod };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.GGBCore = api;
})(typeof self !== 'undefined' ? self : this);
