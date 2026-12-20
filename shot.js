/* Budger — 카드사 앱 '이용내역' 캡처 해석 (기기 안, AI 없음)
   입력: 폰 글자 인식 결과
     - 줄 + 위치 [{ text, x0, y0, x1, y1 }] (안드로이드 ML Kit, tesseract.js)
     - 또는 글자만 (아이폰 단축어 '이미지에서 텍스트 추출')
   출력: { issuer, period, screenTotal, screenCount, more, rows, sum, complete }
   화면 구조(하나·삼성·신한 공통): [날짜 머리줄] → 가게 ··· 금액(오른쪽) → (가게 이어짐 / 외화) → 날짜·시각 줄 → (할인·전표 줄)
   카드 끝 네 자리·시각·위쪽 요약은 금액으로 잡지 않는다. 같은 거래가 여러 번 있으면 그대로 여러 줄. */
(function (root) {
  const pad = (n) => String(n).padStart(2, '0');
  const ISSUERS = [['하나카드', /하나|본인\s?\d{4}\s*[|ㅣ]/], ['삼성카드', /삼성|전체카드|매출전표\s*(미)?접수/], ['신한카드', /신한|카드이용내역\s*\(매출전표\)/], ['KB국민카드', /KB\s?국민|국민카드/], ['현대카드', /현대카드/], ['롯데카드', /롯데카드/], ['우리카드', /우리카드/], ['BC카드', /BC\s?카드|비씨카드/], ['NH농협카드', /농협/]];
  const CUR = 'USD|EUR|JPY|CNY|GBP|SGD|HKD|AUD|CAD|THB|VND';
  const SUMMARY = /^(총|일시불|할부|할인\s*금액|이용\s*금액|합계|청구|결제\s*(예정|금액)|이번\s*달|포인트|적립|누적)/;
  const norm = (s) => String(s || '').normalize('NFKC').replace(/[＊]/g, '*').replace(/[—–]/g, '-').replace(/[ㅣ¦]/g, '|').replace(/\s+/g, ' ').trim();
  const num = (s) => +String(s).replace(/[,\s]/g, '').replace(/[−]/g, '-');

  /* 위치가 있으면 같은 높이의 조각(왼쪽 가게, 오른쪽 금액)을 한 줄로 */
  function rowsOf(input) {
    if (typeof input === 'string') {
      // 글자만: 가게 줄 바로 다음의 금액만 있는 줄은 한 줄로 (아이폰은 왼쪽·오른쪽 칸을 따로 줄 바꿈한다)
      const out = [];
      for (const raw of input.split(/\n+/)) {
        const text = norm(raw); if (!text) continue;
        const p = out[out.length - 1], a = tailAmt(text);
        if (p && a && letters(a.left) < 1 && !p.merged && letters(p.text) >= 2 && !meta(p.text) && !header(p.text) && !tailAmt(p.text) && !SUMMARY.test(lead(p.text))) { p.text += '  ' + text; p.merged = true; continue; }
        out.push({ text, y0: out.length, y1: out.length + 0.8, x0: 0, x1: 0, nobox: true });
      }
      return out;
    }
    const L = (input.lines || input).filter((l) => l && l.text && String(l.text).trim()).map((l) => ({ ...l, text: norm(l.text) }));
    L.sort((a, b) => (a.y0 + a.y1) / 2 - (b.y0 + b.y1) / 2);
    const rows = [];
    for (const l of L) {
      const r = rows[rows.length - 1], h = l.y1 - l.y0;
      // 같은 높이 + 가로로 안 겹침(왼쪽 가게 칸·오른쪽 금액 칸)일 때만 한 줄. 같은 칸에서 높이만 겹친 건 다른 줄
      if (r) { const ov = Math.min(r.y1, l.y1) - Math.max(r.y0, l.y0), side = r.parts.every((p) => l.x0 >= p.x1 - 12 || l.x1 <= p.x0 + 12);
        if (side && ov > 0.5 * Math.min(h, r.y1 - r.y0)) { r.parts.push(l); r.y0 = Math.min(r.y0, l.y0); r.y1 = Math.max(r.y1, l.y1); continue; } }
      rows.push({ parts: [l], y0: l.y0, y1: l.y1 });
    }
    return rows.map((r) => { r.parts.sort((a, b) => a.x0 - b.x0); return { text: r.parts.map((p) => p.text).join('  '), x0: r.parts[0].x0, x1: r.parts[r.parts.length - 1].x1, xa: r.parts.length > 1 ? r.parts[r.parts.length - 1].x0 : 0, y0: r.y0, y1: r.y1 }; });
  }

  const lead = (s) => s.replace(/^[^0-9A-Za-z가-힣(（\-−+]+/, '');
  const DATE_RE = /(?:^|[^\d])((?:20)?\d{2})\s?[.\-/]\s?(\d{1,2})\s?[.\-/]\s?(\d{2})(?!\d{2}(?!:))/;
  const TIME_RE = /(?:^|[^\d])([01]?\d|2[0-3])\s?:\s?([0-5]\d)(?!\d)/;
  /* 날짜·시각으로 시작하는 줄 = 바로 위 거래의 정보 줄 */
  function meta(t) {
    let s = lead(t), pre = '';
    const pm = s.match(/^([A-Za-z0-9.*&]{1,6}(?: [A-Za-z0-9.*&]{1,4})?)\s+(?=(?:20)?\d{2}\s?\.\s?\d{1,2}\s?\.\s?\d{2})/); if (pm) { pre = pm[1]; s = s.slice(pm[0].length); }
    const dm = s.match(/^((?:20)?\d{2})\s?[.\-/]\s?(\d{1,2})\s?[.\-/]\s?(\d{2})/);
    const rest = dm ? s.slice(dm[0].length) : s;
    const tm = rest.match(/^\s*([01]?\d|2[0-3])\s?:\s?([0-5]\d)(?!\d)/);
    if (!dm && !tm) return null;
    return { pre, y: dm ? (dm[1].length === 2 ? 2000 + +dm[1] : +dm[1]) : 0, m: dm ? +dm[2] : 0, d: dm ? +dm[3] : 0, time: tm ? `${pad(tm[1])}:${tm[2]}` : '' };
  }
  /* 날짜 머리줄: '2026.12.12', '12월 5일 토요일'. 반쯤 가려져 못 읽은 머리줄은 'bad' */
  function header(t) {
    const s = lead(t).replace(/\s+/g, ' ');
    if (s.length > 22 || /~|원|건/.test(s)) return null;
    let m = s.match(/^(20\d{2})\s?[.\-/년]\s?(\d{1,2})\s?[.\-/월]\s?(\d{1,2})\s?일?(\s*[(]?[월화수목금토일]요?일?[)]?)?$/);
    if (m) return { y: +m[1], m: +m[2], d: +m[3] };
    m = s.match(/^(\d{1,2})\s?월\s?(\d{1,2})\s?일/); if (m) return { y: 0, m: +m[1], d: +m[2] };
    // '12.10', '12.10 (수)', '12/10 수요일': 연도 없는 짧은 날짜 머리줄
    m = s.match(/^(\d{1,2})\s?[.\/]\s?(\d{1,2})\.?\s*(?:[(]?[월화수목금토일]요?일?[)]?)?$/); if (m && +m[1] >= 1 && +m[1] <= 12 && +m[2] >= 1 && +m[2] <= 31) return { y: 0, m: +m[1], d: +m[2] };
    m = s.match(/^(오늘|어제)$/); if (m) return { rel: m[1] === '오늘' ? 0 : -1 };
    const f = s.split(' ')[0]; if (/^[\d.]{8,}$/.test(f) && /\d\.\d/.test(f) && s.length - f.length <= 4) return { bad: true };
    return null;
  }
  /* 줄 끝 금액: '30,000 원', '47,502원', '-1.1 USD', '2,000 USD'. 콤마 없는 맨 숫자(카드 끝자리·건수)는 금액이 아님 */
  function tailAmt(t) {
    const m = trimTail(t).match(new RegExp(`^(.*?)\\s*([+\\-−]?)(\\d[\\d,]*(?:\\.\\d+)*)\\s*(원|₩|¢|&|웬|윈|${CUR})?\\s*[>›]?\\s*$`));
    if (!m) return null;
    let [, left, sign, n, unit] = m;
    const foreign = unit && new RegExp(`^(${CUR})$`).test(unit);
    if (!foreign && /^\d{1,3}(\.\d{3})+$/.test(n)) n = n.replace(/\./g, ','); // 117.760 → 117,760 (글자 인식이 콤마를 점으로)
    const comma = /^\d{1,3}(,\d{3})+$/.test(n);
    if (!unit && !comma) return null;
    if ((unit === '원' || unit === '₩' || unit === '¢' || !unit) && !/^\d{1,3}(,\d{3})*$/.test(n) && !/^\d{1,8}$/.test(n)) return null;
    const v = num(n) * (sign ? -1 : 1);
    if (foreign) return { left, fx: { cur: unit, amt: v } };
    return { left, amt: v };
  }
  /* 끝에 붙은 아이콘 부스러기 '(@)', '[*]', '>' */
  const trimTail = (t) => { const w = t.split(' '); while (w.length > 1 && !/[0-9A-Za-z가-힣]/.test(w[w.length - 1])) w.pop(); return w.join(' '); };
  /* 'USD 35.00' 처럼 앞에 통화가 오는 외화 */
  const fxIn = (t) => { let m = t.match(new RegExp(`(${CUR})\\s?([+\\-−]?\\d[\\d,]*(?:\\.\\d+)?)`)); if (m) return { cur: m[1], amt: num(m[2]) }; m = t.match(new RegExp(`([+\\-−]?\\d[\\d,]*(?:\\.\\d+)?)\\s?(${CUR})`)); return m ? { cur: m[2], amt: num(m[1]) } : null; };

  /* 가게 이름 다듬기: 앞쪽 아이콘 부스러기, 뒤쪽 페이 뱃지, 깨진 (해외) */
  function cleanName(s) {
    let t = norm(s).replace(/[|]/g, ' ');
    let w = t.split(' ');
    while (w.length > 1 && (/^[^0-9A-Za-z가-힣(]+$/.test(w[0]) || /^(\d{1,3}|[a-z]{1,2}|[가-힣ㄱ-ㅎㅏ-ㅣ])$/.test(w[0]) || /^[ㄱ-ㅎㅏ-ㅣ]+$/.test(w[0]) || /^\(?\d\)$/.test(w[0]) || (/^[A-Z]{1,2}$/.test(w[0]) && /^\((주|유|재)\)/.test(w[1] || '')) || (w[0].length <= 2 && !/[가-힣0-9]/.test(w[0]) && (w[0].length === 1 || /[^A-Za-z]/.test(w[0])) && /^[(가-힣]/.test(w[1] || '')))) w.shift();
    while (w.length > 1 && (/^[^0-9A-Za-z가-힣)]+$/.test(w[w.length - 1]) || /^[ㄱ-ㅎㅏ-ㅣ*]{1,3}$/.test(w[w.length - 1]) || /^[ㅁㅠ]$/.test(w[w.length - 1]))) w.pop();
    t = w.join(' ').replace(/^[^0-9A-Za-z가-힣(]+/, '').replace(/[\s\-=.·ㆍ]+$/, '');
    t = t.replace(/\((?:해외|[^)가-힣]{1,6})\)?$/, (x) => (/해외/.test(x) ? x : '')).trim();
    return t.slice(0, 40);
  }
  /* 카드 이름(끝자리 숫자는 버림): 'VISA | 9622' → 'VISA', '나무 롯데카드(*812)' → '나무 롯데카드' */
  function cardOf(t) {
    const s = norm(t);
    let m = s.match(/\b(VISA|AMEX|MASTER(?:CARD)?|JCB|UnionPay|UPI)\b\s*[|]?\s*\*?\d{2,4}\b/i); if (m) return m[1].toUpperCase().replace('MASTERCARD', 'MASTER');
    m = s.match(/^([가-힣A-Za-z ]{2,24}(?:카드|아멕스|프리미엄|체크|플래티넘|클래식)[가-힣A-Za-z ]{0,10})\s*\(\s*\*{1,2}\d{2,4}\s*\)\s*$/); if (m) return m[1].trim();
    return '';
  }
  /* 줄바꿈된 가게 이름 잇기: 'LABEL'+'S', 'BYTEPLUS.CO'+'M SG' 는 붙이고, 긴 조각은 띄어서 */
  const join = (p) => (p.length <= 2 || /^[A-Za-z]{1,2}\s/.test(p) ? '' : ' ') + p;
  const letters = (s) => (String(s).match(/[A-Za-z가-힣]/g) || []).length;

  function parse(input, opt = {}) {
    const T = opt.today || new Date().toISOString().slice(0, 10), TY = +T.slice(0, 4);
    const rows = rowsOf(input), boxed = !rows[0]?.nobox;
    const W = boxed ? Math.max(...rows.map((r) => r.x1 || 0), 1) : 0;
    const all = rows.map((r) => r.text).join('\n');
    const issuer = opt.issuer || (ISSUERS.find(([, re]) => re.test(all)) || [''])[0];
    // 조회 기간
    let period = null;
    const top = rows.slice(0, 8).map((r) => r.text).filter((x) => !/심의|준법|감시인/.test(x)).join('\n');
    { const m = top.match(/(20\d{2})\s?\.\s?(\d{1,2})\s?\.\s?(\d{1,2})\s*~\s*(?:(20\d{2})\s?\.\s?)?(\d{1,2})\s?\.\s?(\d{1,2})/);
      if (m) period = [`${m[1]}-${pad(m[2])}-${pad(m[3])}`, `${m[4] || m[1]}-${pad(m[5])}-${pad(m[6])}`];
      else { const k = top.match(/\(\s?(\d{1,2})\s?\.\s?(\d{1,2})\s*~\s*(\d{1,2})\s?\.\s?(\d{1,2})\s?\)/) || top.match(/(?:^|\s)()(\d{1,2})\s?\.\s?(\d{1,2})\s*~\s*(\d{1,2})\s?\.\s?(\d{1,2})(?=\s|$)/m); if (k && k[1] === '') k.splice(1, 1); if (k) { const ye = +T.slice(5, 7) < +k[3] ? TY - 1 : TY, ys = +k[1] > +k[3] ? ye - 1 : ye; period = [`${ys}-${pad(k[1])}-${pad(k[2])}`, `${ye}-${pad(k[3])}-${pad(k[4])}`]; } }
      if (false) { const k = all.match(/\(\s?(\d{1,2})\s?\.\s?(\d{1,2})\s*~\s*(\d{1,2})\s?\.\s?(\d{1,2})\s?\)/); if (k) { const ye = +T.slice(5, 7) < +k[3] ? TY - 1 : TY, ys = +k[1] > +k[3] ? ye - 1 : ye; period = [`${ys}-${pad(k[1])}-${pad(k[2])}`, `${ye}-${pad(k[3])}-${pad(k[4])}`]; } } }
    const endY = period ? +period[1].slice(0, 4) : TY, endM = period ? +period[1].slice(5, 7) : +T.slice(5, 7);
    const ymd = (y, m, d) => { if (!m || !d || m > 12 || d > 31) return null; const yy = y || (m > endM ? endY - 1 : endY); return `${yy}-${pad(m)}-${pad(d)}`; };
    const rel = (n) => { const x = new Date(T + 'T00:00:00'); x.setDate(x.getDate() + n); return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`; };

    let screenTotal = 0, screenCount = 0, more = false, cur = null, it = null, headTotal = 0;
    const out = [];
    const close = () => { if (it) { it.merchant = cleanName(it.merchant); if (letters(it.merchant) >= 1 || it.amt) out.push(it); } it = null; };
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i], t = r.text;
      if (/더\s?보기|더\s?불러오기/.test(t) && t.length < 16) { more = true; continue; }
      // 요약: '총 25건 37,404,941원', '총 117,760원', '총 4건'
      { const m = t.match(/총\s?(\d{1,4})\s?건?(?:\s|$)(?:.*?(\d{1,3}(?:,\d{3})+)\s*원?)?/); if (m && !out.length && !it && /^\S*\s*총/.test(lead(t))) { if (m[2] || /건/.test(t)) screenCount = +m[1] || screenCount; if (m[2]) screenTotal = num(m[2]); if (!m[2] && !/건/.test(t)) { /* '총 4' (건이 가려짐) */ if (+m[1] < 1000) screenCount = +m[1]; } } }
      { const m = lead(t).match(/(?:^|\s)총\s?(?:이용\s?금액\s?)?(\d{1,3}(?:,\d{3})+)\s*원/); if (m && !out.length && !it) { screenTotal = num(m[1]); continue; } }
      const h = header(t);
      if (h) { close(); cur = h.bad ? null : h.rel != null ? rel(h.rel) : ymd(h.y, h.m, h.d); continue; }
      const mt = meta(t);
      if (mt && it) {
        if (mt.pre && !it.metaSeen) it.merchant += join(mt.pre);
        if (mt.m) { it.date = ymd(mt.y, mt.m, mt.d) || it.date; it.dateGuess = false; }
        if (mt.time && !it.time) it.time = mt.time;
        const fx = fxIn(t); if (fx && !it.fx) it.fx = fx;
        const ins = t.match(/(\d{1,2})\s?개월/); if (ins) it.inst = +ins[1];
        if (/취소/.test(t)) it.canceled = true;
        { const c = cardOf(t); if (c) it.card = it.card || c; }
        it.metaSeen = true; continue;
      }
      if (mt && !it) continue; // 위쪽 기간·시각 줄
      // 할인 줄
      { const m = t.match(/할인\s*[-−]?\s*(\d[\d,]*)\s*원?/); if (m && !/할인\s*금액/.test(t) && /^\S{0,3}\s*할인/.test(lead(t))) { if (it) it.discount = num(m[1]); continue; } }
      if (/^\S{0,3}\s*(포인트\s*적립|적립\s*[+]|여기까지|분할\s*납부|분할납부로)/.test(lead(t))) continue; // 적립·납부 구분선·분할납부 버튼은 거래 아님
      // 카드 이름 줄: 'VISA | 9622', '나무 롯데카드(*812)', '힐튼 아너스 아멕스 프리미엄(**323)' → 숫자는 버리고 이름만
      { const c = cardOf(t); if (c && it) { it.card = it.card || c; if (!tailAmt(t)) continue; } }
      const a = tailAmt(t);
      const left = a ? a.left : t;
      if (a && (SUMMARY.test(lead(left).trim()) || /(^|\s)총(\s|$)/.test(left))) continue;
      if (a && a.amt != null && letters(left) < 2) {
        // 숫자만 있는 줄: 위쪽이면 화면 총액
        if (!out.length && !it && !screenTotal && Math.abs(a.amt) >= 1000) { headTotal = headTotal || a.amt; continue; }
        continue;
      }
      if (a && a.fx && letters(left) < 2) { if (it && !it.fx) { it.fx = { ...a.fx, amt: Math.abs(a.fx.amt) }; if (letters(left) && !it.metaSeen) it.merchant += join(left.trim()); } continue; }
      if (a && letters(left) >= 2) {
        // 정보 줄이 끝났는데 가게 이어짐처럼 보이는 줄이 금액을 달고 오면(예: 'S  2,000 USD') 이어짐
        if (a.fx && it && !it.metaSeen && letters(left) <= 4 && !it.fx) { it.merchant += join(left.trim()); it.fx = a.fx; continue; }
        close();
        const neg = (a.amt != null ? a.amt : a.fx.amt) < 0;
        it = { date: cur, dateGuess: !cur, time: '', t: neg ? 'refund' : 'spend', amt: a.amt != null ? Math.abs(a.amt) : null, merchant: left, fx: a.fx ? { ...a.fx, amt: Math.abs(a.fx.amt) } : null, ...(boxed ? { y: r.y0, y1: r.y1, x0: r.x0, xa: r.xa || 0 } : {}) }; // y: 카드 그림(썸네일)을 찾을 자리, x0·xa: 가게 이름 칸(줄 조각 읽기)
        if (/취소/.test(left)) it.canceled = true;
        continue;
      }
      if (it && /^\s*취소\s*$/.test(t)) { it.canceled = true; continue; }
      // '(USD 55.43)' 처럼 괄호 안 외화만 있는 줄
      { const f = fxIn(t); if (f && it && !it.fx && letters(t.replace(new RegExp(CUR, 'g'), '')) < 2) { it.fx = { cur: f.cur, amt: Math.abs(f.amt) }; continue; } }
      // 금액 없는 줄
      if (it && !it.metaSeen && letters(t) >= 1 && t.length <= 24 && !/[가-힣]{2,}\s?[가-힣]{2,}/.test(t) && /^[A-Za-z0-9.*&' ]+$/.test(lead(t))) { it.merchant += join(lead(t).trim()); continue; }
    }
    close();
    if (!screenTotal && headTotal) screenTotal = headTotal;
    // 못 읽은 날짜: 아래쪽(더 옛날)이 없으면 조회 시작일, 아니면 바로 위 거래 날짜 (확인 필요 표시)
    for (let i = 0; i < out.length; i++) {
      if (out[i].date) continue;
      const older = out.slice(i + 1).find((x) => x.date && !x.dateGuess), newer = out.slice(0, i).reverse().find((x) => x.date);
      out[i].date = !older && period ? period[0] : newer ? newer.date : older ? older.date : T; out[i].dateGuess = true;
    }
    // 0원·USD 0.00 줄 = 카드 확인용 인증(돈 안 나감) → 뺀다
    for (let i = out.length - 1; i >= 0; i--) { const x = out[i]; if ((x.amt === 0 || x.amt == null) && (!x.fx || !x.fx.amt)) { if (x.amt === 0 || x.fx) out.splice(i, 1); } }
    // 같은 가게·같은 금액의 취소(마이너스) 줄은 원거래와 함께 지움 (외화만 있는 승인·취소 짝도: 가게 이름 앞 6글자, 하루 안)
    const key = (x) => cleanName(x.merchant).toLowerCase().replace(/[^0-9a-z가-힣]/g, '');
    const k6 = (x) => { const w = cleanName(x.merchant).toLowerCase().split(/[^a-z가-힣]+/).filter((v) => v.length >= 2 && !/^(주|유|재)$/.test(v)).sort((p, q) => q.length - p.length)[0] || ''; return w.slice(0, 6); };
    const fxEq = (a, b) => a.cur === b.cur && (a.amt === b.amt || Math.abs(a.amt * 10 - b.amt) < 1e-6 || Math.abs(b.amt * 10 - a.amt) < 1e-6); // 글자 인식이 소수점을 놓친 1.1 ↔ 11
    const dd = (a, b) => (a && b ? Math.abs(new Date(a) - new Date(b)) / 864e5 : 0);
    for (const x of out) {
      if (x.t !== 'refund' || x.canceled) continue;
      const v = x.amt != null ? x.amt : x.fx?.amt;
      const o = out.find((y) => y !== x && y.t === 'spend' && !y.canceled && (y.amt != null ? y.amt : y.fx?.amt) === v && key(y) === key(x))
        || out.find((y) => y !== x && y.t === 'spend' && !y.canceled && ((x.fx && y.fx && fxEq(x.fx, y.fx)) || (x.amt != null && x.amt === y.amt)) && k6(x) && k6(x) === k6(y) && dd(x.date, y.date) <= 1);
      if (o) { o.canceled = true; x.canceled = true; }
      else if (x.amt == null) x.canceled = true; // 원화 없는 외화 취소 줄만 남음 = 승인·취소된 확인 결제(청구 없음)
    }
    for (const x of out) { delete x.metaSeen; if (!x.dateGuess) delete x.dateGuess; if (!x.fx) delete x.fx; }
    const live = out.filter((x) => !x.canceled);
    const sum = live.reduce((s, x) => s + (x.amt || 0) * (x.t === 'refund' ? -1 : 1), 0);
    const disc = live.reduce((s, x) => s + (x.discount || 0), 0);
    const unknown = live.some((x) => x.amt == null);
    const complete = !!screenTotal && !more && !unknown && (sum === screenTotal || sum - disc === screenTotal) && (!screenCount || screenCount === out.length);
    return { issuer, period, screenTotal: screenTotal || null, screenCount: screenCount || null, more, rows: out, sum, complete, boxed };
  }
  /* 글자만 왔을 때(아이폰 단축어) 카드 이용내역 목록인지 */
  function looksList(text) {
    const s = String(text || '');
    const amts = (s.match(/\d{1,3}(?:,\d{3})+\s*원/g) || []).length;
    return amts >= 3 && /이용\s?내역|이용\s?금액|매출전표|일시불|본인\s?\d/.test(s);
  }
  /* 가게 이름 맞춰 보기 (12-20 사용자: 글자 인식과 VLM을 나눠 서로 검증·보완)
     후보: phone(폰 글자 인식), ocr(GPU 서버 PaddleOCR-VL), vlm(GPU 서버 Qwen), dict(내가 확인·고친 가게 이름들)
     - 둘 이상이 같으면 그 이름(확실). 줄바꿈으로 잘린 이름은 긴 쪽(앞부분이 같고 6자↑)
     - 아니면 내 사전에 아주 비슷한(4자↑는 0.75↑) 이름이 있으면 그 이름(확실)
     - 그래도 다르면 서버 글자 인식 > VLM > 폰 순으로 고르고 '확인'(사람이 한 번 봄)
     2026-12-20 캡처 5장 50줄: 같을 때 틀린 적 0, 자동 42 / 물어볼 것 8 */
  const nkey = (s) => norm(s).replace(/\((주|유|재|사)\)|주식회사|㈜|\(해외\)/g, '').replace(/[\s·…⋯.,'"_\-]/g, '').toLowerCase();
  function ratio(a, b) {
    if (!a || !b) return 0; const m = a.length, n = b.length; const d = Array.from({ length: m + 1 }, (_, i) => [i]);
    for (let j = 1; j <= n; j++) d[0][j] = j;
    for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return 1 - d[m][n] / Math.max(m, n);
  }
  const junk = (s) => !s || /[ㄱ-ㅎㅏ-ㅣ]|[^\w\s()*&_\-.,'·가-힣]/.test(s);
  function vote(c, dict) {
    const cut = (v) => String(v || '').replace(/\s*[●•]?\s*pay\s*$/i, '').replace(/(\s+[\d,.]+)+\s*$/, '').replace(/^[_\-~=.\s]+/, '').trim(); // 끝에 붙은 금액 조각·앞 부스러기
    const cand = [['ocr', c.ocr], ['vlm', c.vlm], ['phone', c.phone]].map(([k, v]) => [k, cut(v)]).filter(([, v]) => v && nkey(v).length >= 2);
    if (!cand.length) return { name: c.phone || '', sure: false, by: 'none' };
    // 줄바꿈된 이름: 서버는 첫 줄만 보니, 폰이 다음 줄까지 이어 읽은 게 더 길고 앞부분이 같으면 폰 쪽('… S'+'UB' 같은 꼬리)
    const ph = cand.find(([k]) => k === 'phone');
    // 서버가 읽은 글자 모양은 두고, 폰이 더 읽은 꼬리 글자만 붙임('LABEL'+'S', '… S'+'UB')
    const glue = (v, longer) => { const tl = nkey(longer).length - nkey(v).length, raw = String(longer).replace(/[^A-Za-z0-9가-힣]/g, ''); return v + raw.slice(raw.length - tl); };
    const ext = (v) => (ph && !junk(ph[1]) && nkey(v).length >= 6 && nkey(ph[1]).startsWith(nkey(v)) && /^[a-z가-힣]{1,6}$/.test(nkey(ph[1]).slice(nkey(v).length)) ? glue(v, ph[1]) : v);
    for (let i = 0; i < cand.length; i++) for (let j = i + 1; j < cand.length; j++) {
      const a = nkey(cand[i][1]), b = nkey(cand[j][1]);
      if (a === b) return { name: ext(junk(cand[i][1]) ? cand[j][1] : cand[i][1]), sure: true, by: `${cand[i][0]}=${cand[j][0]}` };
      const [s2, l2] = a.length <= b.length ? [cand[i], cand[j]] : [cand[j], cand[i]];
      if (nkey(s2[1]).length >= 6 && nkey(l2[1]).startsWith(nkey(s2[1])) && !junk(l2[1])) return { name: l2[0] === 'phone' && /^[a-z가-힣]{1,6}$/.test(nkey(l2[1]).slice(nkey(s2[1]).length)) ? glue(s2[1], l2[1]) : l2[1], sure: true, by: `${s2[0]}<${l2[0]}` };
    }
    let best = null, bs = 0;
    for (const d of dict || []) { const dk = nkey(d); for (const [, v] of cand) { const r = ratio(nkey(v), dk); if (r >= (dk.length >= 4 ? 0.75 : 0.99) && r > bs) { bs = r; best = d; } } }
    if (best) return { name: best, sure: true, by: 'dict' };
    const pick = cand.find(([k, v]) => k === 'ocr' && !junk(v)) || cand.find(([k]) => k === 'vlm') || cand[0];
    return { name: pick[1], sure: false, by: pick[0] };
  }
  const api = { parse, looksList, cleanName, rowsOf, vote };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.GGBShot = api;
})(typeof window !== 'undefined' ? window : globalThis);
