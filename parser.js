/* 한국 카드·은행·지역화폐 문자/푸시 파서.
   parseMessages(text, now) -> [{t, amt, date, time, merchant, issuer, local, install, raw, confidence}]
   t: spend(카드결제) | in(입금) | out(출금·송금) | refund(승인취소) | charge(지역화폐 충전) */
(function (root) {
  const ISSUERS = [
    // 지역화폐 먼저 (카드사 이름보다 구체적)
    ['온누리', '온누리상품권', true], ['지역사랑', '지역사랑상품권', true], ['경기지역화폐', '경기지역화폐', true],
    ['지역화폐', '지역화폐', true], ['서울사랑', '서울사랑상품권', true], ['인천e음', '인천e음', true], ['인천이음', '인천e음', true],
    ['동백전', '동백전', true], ['여민전', '여민전', true], ['대전사랑', '대전사랑카드', true], ['온통대전', '온통대전', true],
    ['광주상생', '광주상생카드', true], ['대구로', '대구로페이', true], ['울산페이', '울산페이', true], ['제로페이', '제로페이', true],
    ['chak', '착(chak)', true], ['[착]', '착(chak)', true], ['탐나는전', '탐나는전', true], ['서울페이', '서울페이', true],
    // 시 이름을 단 지역화폐 앱
    ...'수원|용인|고양|화성|성남|부천|안산|안양|남양주|평택|시흥|김포|파주|의정부|광명|하남|군포|오산|이천|양주|안성|구리|의왕|포천|여주|동두천|과천|천안|청주'.split('|').map((c) => [c + '페이', c + '페이', true]),
    ['카카오뱅크', '카카오뱅크'], ['카카오페이', '카카오페이'], ['토스뱅크', '토스뱅크'], ['토스', '토스'], ['케이뱅크', '케이뱅크'],
    ['네이버페이', '네이버페이'], ['SOL트래블', '신한'],
    ['신한', '신한'], ['KB국민', 'KB국민'], ['국민', 'KB국민'], ['[KB]', 'KB국민'], ['KB', 'KB국민'], ['삼성', '삼성'], ['현대', '현대'],
    ['롯데', '롯데'], ['하나', '하나'], ['우리', '우리'], ['BC', 'BC'], ['비씨', 'BC'], ['NH', 'NH농협'], ['농협', 'NH농협'],
    ['IBK', 'IBK기업'], ['기업', 'IBK기업'], ['새마을', '새마을금고'], ['우체국', '우체국'], ['씨티', '씨티'], ['SC제일', 'SC제일'],
    ['수협', '수협'], ['신협', '신협'], ['부산', '부산'], ['대구', 'iM뱅크'], ['iM', 'iM뱅크'], ['광주', '광주'], ['전북', '전북'], ['경남', '경남'], ['제주', '제주'],
  ];
  const NOISE = /^(\[?web발신\]?|\[?국외발신\]?|\[?국제발신\]?|광고|\(광고\))$/i;
  const MASKED = /^[가-힣A-Za-z]{0,3}\*+[가-힣A-Za-z]{0,3}(님)?$/; // 홍*동, 홍**
  // 결제 알림을 보낸 앱 이름 줄 (안드로이드 앱이 "[하나Pay]"처럼 붙여 줌). 간편결제 지갑이면 카드사를 모름
  const APP_LINE = /^\[(?!(?:web|국외|국제)발신)([^\]\n]{2,30})\]\s*\n/i;
  const WALLET = /월렛|wallet|삼성\s*페이|samsung\s*pay|애플\s*페이|apple\s*pay|토스페이|페이코|payco|google\s*pay|구글\s*페이/i;
  const NUM = (s) => parseInt(String(s).replace(/[^\d]/g, ''), 10) || 0;
  /* 해외 승인: 'USD 2,000.00', '2,000.00 USD', '$12.50'. 원화는 청구 때 정해지므로 기준 환율로 '약' 금액을 잡는다.
     FX는 1단위당 원(앱이 하루 한 번 최신 환율로 바꿔 넣음). */
  const CUR = 'USD|EUR|JPY|CNY|GBP|SGD|HKD|AUD|CAD|THB|VND|TWD|PHP|CHF|NZD|MYR|IDR';
  const FX = { USD: 1400, EUR: 1550, JPY: 9.3, CNY: 195, GBP: 1800, SGD: 1050, HKD: 180, AUD: 920, CAD: 1000, THB: 41, VND: 0.055, TWD: 43, PHP: 24, CHF: 1650, NZD: 820, MYR: 320, IDR: 0.086 };
  const SYM = { '¥': 'JPY', '￥': 'JPY', '円': 'JPY', '엔': 'JPY', '€': 'EUR', '£': 'GBP', '元': 'CNY', '위안': 'CNY', '달러': 'USD', '유로': 'EUR', '파운드': 'GBP', '바트': 'THB' };
  // 외화 금액이 들어 있는 조각(가게 이름으로 읽지 않음)
  const FXAMT = new RegExp(`(?:^|[^A-Z])(?:${CUR})\\s?\\$?\\s?\\d|\\d[\\d,.]*\\s?(?:${CUR}|円|엔|元)(?![A-Z가-힣])|[¥￥€£$]\\s?\\d`);
  // 외화 지갑의 남은 돈: '보유잔액: JPY 80,000', '잔액JPY0'
  const FXBAL = new RegExp(`(?:보유\\s*)?잔액\\s*:?\\s*(?:(?:${CUR})\\s?[\\d,.]+|[\\d,.]+\\s?(?:${CUR}))`, 'g');
  function findFx(s) {
    let m = s.match(new RegExp(`(?:^|[^A-Z])(${CUR})\\s?\\$?\\s?(\\d[\\d,]*(?:\\.\\d+)?)(?![\\d/:])`)) || null;
    let cur, v;
    if (m) { cur = m[1]; v = m[2]; } else {
      m = s.match(new RegExp(`(\\d[\\d,]*(?:\\.\\d+)?)\\s?(${CUR})(?![A-Z])`)); if (m) { cur = m[2]; v = m[1]; }
      else { m = s.match(/(?:US)?\$\s?(\d[\d,]*(?:\.\d+)?)/); if (m) { cur = 'USD'; v = m[1]; } }
    }
    if (!cur) { // 기호·말로 쓴 외화: ¥1,280 / 1,280円 / 1,280엔 / €12 / £3 / 12달러
      m = s.match(/([¥￥€£])\s?(\d[\d,]*(?:\.\d+)?)/);
      if (m) { cur = SYM[m[1]]; v = m[2]; }
      else { m = s.match(/(\d[\d,]*(?:\.\d+)?)\s?(円|엔|元|위안|달러|유로|파운드|바트)(?![가-힣])/); if (m) { cur = SYM[m[2]]; v = m[1]; } }
    }
    if (!cur) return null;
    const amt = parseFloat(String(v).replace(/,/g, '')); if (!(amt > 0)) return null;
    const rate = FX[cur] || 0;
    return { cur, amt, rate, krw: rate ? Math.round(amt * rate) : 0, src: m[0].replace(/^[^A-Z\d¥￥€£$]+/, '') };
  }

  // 한 줄이 새 문자의 시작처럼 보이나: [Web발신]·[KB]·[토스] 같은 머리표, 또는 카드사·은행 이름으로 시작(뒤에 카드/은행/체크/숫자/괄호/공백)
  const ISS_HEAD = new RegExp('^(?:\\[[^\\]\\n]{1,12}\\]|(?:' + ISSUERS.map(([k]) => k.replace(/[[\]]/g, '\\$&')).filter((k) => k.length >= 2).join('|') + ')(?=카드|은행|뱅크|체크|페이|Pay|[\\s(\\d\\[]|$))', 'i');
  const HAS_AMT = /\d[\d,]*\s*원|[₩￦]\s?\d|(?:입금|출금|지급|이체)\s*[\d,]{3,}/;
  function split(text) {
    const t = String(text || '').replace(/\r/g, '').trim();
    if (!t) return [];
    // 빈 줄로 먼저 나누고, 그 안에서도 [Web발신]·카드사/은행 머리 줄마다 새 문자로(머리 없이 붙어 온 은행 문자가 앞 카드 문자에 먹히지 않게)
    const out = [];
    for (const blk of t.split(/\n\s*\n+/)) {
      let cur = [];
      const flush = () => { if (cur.length) out.push(cur.join('\n')); cur = []; };
      const lns = blk.split('\n');
      // 머리 줄처럼 보여도 뒤 몇 줄에 잔액 말고 금액이 없으면 새 문자가 아님: 은행 출금 문자 안의 '신한카드'(카드값 받는 곳) 한 줄 (12-21)
      const ownAmt = (i) => { const seg = [lns[i]]; for (let j = i + 1; j < Math.min(lns.length, i + 4); j++) { const lj = lns[j].trim(); if (/^\[(?:web|국외|국제)발신\]/i.test(lj) || ISS_HEAD.test(lj)) break; seg.push(lj); }
        return HAS_AMT.test(seg.join('\n').replace(/(누적|잔액|잔고|한도|이용가능)\s*:?\s*-?[\d,]+\s*원?/g, ' ')); };
      for (let i = 0; i < lns.length; i++) {
        const ln = lns[i], l = ln.trim(); if (!l) continue;
        const marker = /^\[(?:web|국외|국제)발신\]/i.test(l);
        const curTxt = cur.join('\n'), curHasAmt = HAS_AMT.test(curTxt), onlyMarker = cur.length === 1 && /^\[(?:web|국외|국제)발신\]$/i.test(cur[0].trim());
        if (cur.length && (marker || (ISS_HEAD.test(l) && curHasAmt && !onlyMarker && !/^(누적|잔액|잔고)/.test(l) && ownAmt(i)))) flush();
        cur.push(ln);
      }
      flush();
    }
    return out.map((p) => p.trim()).filter((p) => p.length > 3);
  }

  function findIssuer(s) {
    const head = s.slice(0, 80);
    // 머리에서 가장 앞에 나온 이름 (같은 자리면 목록 순서 = 더 구체적인 것). '하나 … 현대캐피탈'이 현대로 잡히지 않게
    let best = null;
    for (const [k, name, local] of ISSUERS) { const i = head.indexOf(k); if (i >= 0 && (!best || i < best.i)) best = { i, name, local: !!local }; }
    if (best) return { name: best.name, local: best.local };
    for (const [k, name, local] of ISSUERS) {
      if (head.includes(k)) return { name, local: !!local };
    }
    for (const [k, name, local] of ISSUERS) {
      if (s.includes(k)) return { name, local: !!local };
    }
    return { name: '', local: false };
  }

  function detectType(s, issuer) {
    if (/(승인\s*취소|취소\s*승인|결제\s*취소|취소되었|매출\s*취소|\b취소\b)/.test(s)) return 'refund';
    if (issuer.local && /(충전|적립)/.test(s) && !/결제/.test(s)) return 'charge';
    // 페이·외화 지갑 충전, 환전 = 내 돈을 내 지갑으로 옮긴 것(쓴 돈 아님). '충전소' 같은 가게 이름은 제외
    if ((/환전\s*(?:완료|했|되었|됐|신청|금액)|충전\s*(?:완료|했|되었|됐|금액)|자동\s*충전/.test(s)) && !/승인|가맹점|충전소/.test(s)) return 'xfer';
    if ((/(입금|받았어요|받으셨|들어왔|환급|급여|월급)/.test(s) || /님이[^\n]{0,20}보냈/.test(s)) && !/입금\s*하셨/.test(s) && !(/출금(?!\s*가능)|(?:에게|께)[^\n]{0,20}(?:보냈|이체)|보내셨/.test(s) && !/입금/.test(s))) return 'in';
    if (/(출금|이체|송금|보냈어요|보내셨|자동납부|자동이체|인출|ATM)/i.test(s)) return 'out';
    if (/(승인|결제|사용|일시불|할부|체크)/.test(s)) return 'spend';
    if (/원/.test(s)) return 'spend';
    return null;
  }

  function findAmount(s, t) {
    s = s.replace(/[₩￦]\s?([\d,]+)/g, '$1원');
    // 누적/잔액/한도 뒤 금액은 제외
    const cleaned = s.replace(/(누적|잔액|잔고|한도|가능|포인트|적립|이용가능)\s*:?\s*-?[\d,]+\s*원?/g, ' ');
    let m = cleaned.match(/(-?[\d]{1,3}(?:,\d{3})+|-?\d+)\s*원/);
    if (m) return Math.abs(NUM(m[1]));
    // 은행: "입금 2,000,000" 또는 "출금   50,000"
    m = cleaned.match(/(?:입금|출금|이체|송금|인출|지급)\s*:?\s*([\d]{1,3}(?:,\d{3})+|\d{3,})/);
    if (m) return NUM(m[1]);
    m = cleaned.match(/([\d]{1,3}(?:,\d{3})+)\s*\n?\s*(?:입금|출금)/);
    if (m) return NUM(m[1]);
    m = cleaned.match(/\b([\d]{1,3}(?:,\d{3})+)\b/);
    if (m && t) return NUM(m[1]);
    return 0;
  }

  function pad(n) { return String(n).padStart(2, '0'); }

  function findDate(s, now) {
    let y = now.getFullYear();
    let mo, d;
    let m = s.match(/(20\d{2})[.\-/년]\s?(\d{1,2})[.\-/월]\s?(\d{1,2})/);
    if (m) { y = +m[1]; mo = +m[2]; d = +m[3]; }
    else {
      m = [...s.matchAll(/(?<![\d,.])(\d{1,2})[/.](\d{1,2})(?![\d,])/g)].find((x) => +x[1] >= 1 && +x[1] <= 12 && +x[2] >= 1 && +x[2] <= 31) || s.match(/(\d{1,2})월\s?(\d{1,2})일/);
      if (m) { mo = +m[1]; d = +m[2]; }
    }
    if (!mo || mo > 12 || !d || d > 31) { mo = now.getMonth() + 1; d = now.getDate(); }
    else if (!s.match(/20\d{2}[.\-/년]/)) {
      const cand = new Date(y, mo - 1, d);
      if (cand - now > 2 * 864e5) y -= 1; // 미래 날짜면 작년 문자
    }
    const tm = s.match(/(?<!\d)([01]?\d|2[0-3]):([0-5]\d)(?!\d)/);
    return { date: `${y}-${pad(mo)}-${pad(d)}`, time: tm ? `${pad(tm[1])}:${tm[2]}` : '' };
  }

  function cleanLine(l) {
    return l.replace(/\[(web|국외|국제)발신\]/gi, '').replace(/^[\s\-·|:]+|[\s\-·|:]+$/g, '').trim();
  }

  const GENERIC = /^(\[[^\]]*\]|[^\s]*\s?(완료|되었습니다|되었어요|됐어요|했어요|받았어요|보냈어요|알림|결제|승인|입금|출금|사용|취소|충전|이체))$/;
  function findMerchant(s, t, issuerName) {
    s = s.replace(/[₩￦]\s?([\d,]+)/g, '$1원');
    // 푸시 알림의 '가게 / 신용(일시불) / 12.12 14:45 / 누적…' 한 줄
    for (const l of s.split(/\n/)) {
      if (!/\s[/|·]\s/.test(l)) continue;
      for (const seg of l.split(/\s*[/|·]\s*/).map((x) => x.trim())) {
        if (!seg || FXAMT.test(seg) || GENERIC.test(cleanLine(seg)) || /[\d,]+\s*원|누적|잔액|한도|^\(?(신용|체크|일시불|할부|승인|결제)|\d+\*|\d{1,2}[/.]\d{1,2}|\d{1,2}:\d{2}/.test(seg)) continue;
        if (/[가-힣A-Za-z]/.test(seg) && seg.length <= 30) return cleanLine(seg);
      }
    }
    // 이름표가 있는 가게: '- 사용처: SAMPLE SHOTEN     GIFU     JPN' (뒤 칸은 도시·나라)
    const lab = s.match(/(?:사용처|이용처|결제처)\s*[:：]\s*([^\n]+)/);
    if (lab) { const v = cleanLine(lab[1].trim().split(/\s{3,}/)[0]); if (v) return v; }
    // 트래블 카드: '(JP)SAMPLE SHOTEN' 처럼 나라 두 글자 뒤가 가게
    const ctry = s.match(/\((?:[A-Z]{2})\)\s*([A-Za-z0-9가-힣][^\n]*)/);
    if (ctry && FXAMT.test(s)) return cleanLine(ctry[1]);
    // 해외: 'ICHIRAN SHIBUYA JPY 2,360 …' 처럼 외화 금액 바로 앞 글 = 가게
    for (const l of s.split(/\n/)) {
      const i = l.search(FXAMT); if (i <= 0) continue;
      const v = cleanLine(l.slice(0, i).replace(/[^A-Za-z가-힣0-9&'.\-\s()]+$/, '').replace(/^\([^)]*\)\s*/, ''));
      if (/[A-Za-z가-힣]{2,}/.test(v) && !GENERIC.test(v) && !/^(해외|외화|승인|결제|이용|사용)/.test(v) && !/카드|은행|뱅크|승인|\*|\d{1,2}[/.]\d{1,2}/.test(v) && !NOISE.test(v) && !MASKED.test(v) && v.length <= 30) return v;
    }
    // 지역화폐/간편결제: "가맹점: OO", "(가맹점 OO)", "OO에서 결제"
    let m = s.match(/가맹점\s*[:명]?\s*([^\n,)]+)/);
    if (m) return cleanLine(m[1]);
    m = s.match(/([가-힣A-Za-z0-9&() ]{2,20})에서\s*[\d,]+\s*원/);
    if (m) return cleanLine(m[1]);
    m = s.match(/^([가-힣A-Za-z0-9&() ]{2,24}?) +[\d,]+\s*원\s*(?:결제|승인|사용)/m);
    if (m && !/(승인|결제|카드|페이|입금|출금)$/.test(m[1].trim())) return cleanLine(m[1]);
    // 간편결제 푸시: "결제 완료 5,000원 이디야커피"
    m = s.match(/(?:결제|승인|사용|취소)\s*(?:완료)?\s*[\d,]+\s*원\s+([가-힣A-Za-z0-9&][^\n]{1,24})$/m);
    if (m && !/누적|잔액|한도|일시불|할부/.test(m[1])) { const v = cleanLine(m[1].replace(/\s*\d{1,2}[/.]\d{1,2}(\s+\d{1,2}:\d{2})?.*$/, '')); if (v) return v; }
    // 토스/카카오 송금: "홍길동님에게 30,000원을 보냈어요" / "홍길동님이 보낸"
    m = s.match(/([가-힣A-Za-z]{2,10})님(?:에게|께)\s*[\d,]+\s*원/);
    if (m) return m[1];
    m = s.match(/([가-힣A-Za-z]{2,10})님(?:이|으로부터)\s*[\d,]*\s*원?/);
    if (m && (t === 'in')) return m[1];

    const lines = s.split(/\n/).map(cleanLine).filter(Boolean);
    const ACCT = /^\d{2,}[-\d*]*\*+[-\d*]*$|^\d{2,}-[\d*]+(-[\d*]+)*$/; // 계좌번호 줄(123-***-456, 123456**789)
    const isJunk = (l) => NOISE.test(l) || /누적|잔액|잔고|한도|포인트|적립|문의|고객센터|www\.|http/.test(l) || MASKED.test(l) || ACCT.test(l);
    // 시간 뒤 같은 줄 텍스트
    for (const l of lines) {
      const tm0 = l.match(/\d{1,2}:\d{2}\s+(.+)$/);
      // 계좌번호(123456**789, 110-***-123) 빼고 본다
      const tm = tm0 && [tm0[0], tm0[1].replace(/\S*\d\*+\d*\S*|\d{2,}-\*+-?\d*/g, ' ').replace(/\s+/g, ' ').trim()];
      if (tm && tm[1]) {
        let rest = /^(입금|출금)/.test(tm[1].trim()) ? tm[1].replace(/(입금|출금|잔액|누적|잔고)\s*[\d,]+\s*원?/g, ' ').replace(/[\d,]+\s*원/g, ' ').replace(/\s+/g, ' ').trim() : tm[1].replace(/(누적|잔액).*$/, '').replace(/[\d,]+\s*원.*$/, '').trim();
        rest = rest.replace(/^(일시불|체크|승인|결제)\s*/, '');
        if (!rest) rest = tm[1].replace(/^(?:\s*(?:일시불|체크|승인|결제|할부\s*\d+\s*개월))*\s*[\d,]+\s*원\s*/, '').replace(/(누적|잔액).*$/, '').trim();
        if (rest && !MASKED.test(rest) && !/^[\d,\s]+$/.test(rest) && !/^(입금|출금)/.test(rest)) return rest;
      }
    }
    // 시간 줄 다음 줄
    for (let i = 0; i < lines.length; i++) {
      if (/^\d{1,2}[/.]\d{1,2}\s+\d{1,2}:\d{2}$/.test(lines[i]) || /^\d{1,2}:\d{2}$/.test(lines[i])) {
        for (let j = i + 1; j < lines.length; j++) {
          const l = lines[j];
          if (isJunk(l) || /^[\d,]+\s*원?$/.test(l) || /^(입금|출금|이체)$/.test(l) || /\d{2,}\*+\d+/.test(l) || /\d{3}-\*+/.test(l)) continue;
          return l.replace(/(일시불|할부.*)$/, '').trim();
        }
      }
    }
    // 은행 문자: 이름(2~5자 한글)만 있는 줄 = 상대방
    if (t === 'in' || t === 'out') {
      for (const l of lines) {
        if (/^[가-힣]{2,5}$/.test(l) && !/^(입금|출금|이체|잔액|송금|일시불|자동이체|자동납부|인터넷|모바일|타행|당행)$/.test(l) && !l.includes(issuerName)) return l;
        const mm = l.match(/(?:입금|출금|이체)\s+[\d,]+\s*원?\s+(?:(?:자동납부|자동이체|인터넷|모바일|타행|당행|CMS|펌뱅킹|오픈뱅킹)\s*)*([가-힣A-Za-z]{2,10})/);
        if (mm) return mm[1];
      }
    }
    // 은행 자동이체·출금: 계좌·금액·잔액·종류 말이 아닌 줄 = 내용(한국전력공사, 아파트관리비 …)
    if (t === 'in' || t === 'out') {
      for (const l of lines) {
        if (isJunk(l) || l.includes(issuerName) && /\d/.test(l) || /^[\d,\s]+원?$/.test(l) || /\d+[-*]+\*+|\*\*|\d{3}-\*+/.test(l) || /\d{1,2}[/.]\d{1,2}/.test(l)) continue;
        const d = l.replace(/^(자동이체|출금|입금|이체|송금|인출|지급)\s*/, '').replace(/[\d,]+\s*원?/g, '').trim();
        if (/[가-힣A-Za-z]{2,}/.test(d) && !/^(자동이체|출금|입금|이체|송금|인출|지급|잔액)$/.test(d)) return d;
      }
    }
    // 마지막 수단: 금액 다음에 나오는 짧은 텍스트
    for (const l of lines) {
      if (isJunk(l) || FXAMT.test(l) || GENERIC.test(l) || (issuerName && l.includes(issuerName)) || /[\d,]+\s*원/.test(l) || /\d{1,2}[/.]\d{1,2}/.test(l) || /\d{2,}\*+/.test(l)) continue;
      if (/^(승인|입금|출금|이체|일시불|체크카드|신용카드|결제)$/.test(l)) continue;
      if (l.length >= 2 && l.length <= 24) return l;
    }
    return '';
  }

  function parseOne(raw, now, opt = {}) {
    let s = raw.replace(/\u00a0/g, ' ');
    const am = s.match(APP_LINE), app = am ? am[1].trim() : '';
    if (am) s = s.slice(am[0].length);
    // 아래에 붙은 유의사항(◆·※ 줄부터)의 '추가출금'·'환급'·금액을 이 결제의 것으로 읽지 않는다. 본문에 금액이 없으면 그대로
    { const b = s.replace(/\n\s*[◆※][\s\S]*$/, ''); if ((HAS_AMT.test(b) || FXAMT.test(b)) && /승인|결제|취소|입금|출금|충전|환전|이체/.test(b)) s = b; }
    if (/고지서|납부\s*예정|청구\s*안내|납부하실/.test(s) && !/(결제|승인)\s*(완료|되었|\))|^\(결제\)/.test(s)) return null; // 내야 할 돈 안내는 기록 아님
    const wallet = WALLET.test(app) ? app : '';
    // 지갑 알림은 카드사를 모름. 단, 글 안에 'OO카드'가 따로 적혀 있으면(애플페이 단축어가 카드 이름을 붙임) 그 카드사
    const cardLine = wallet ? (s.match(/^\s*(.{1,12}카드)(?:\s.*)?$/m) || [])[1] : '';
    const issuer = wallet ? (cardLine ? findIssuer(cardLine) : { name: '', local: false }) : findIssuer((app ? app + '\n' : '') + s);
    /* 페이머니·지역화폐(12-26): 카드가 아니라 충전해 둔 돈. '카카오페이머니'·'잔액 5,500원'·'캐시백 900원'은 가게 이름이 아님 */
    const payIss = /^(네이버페이|카카오페이|토스)$/.test(issuer.name) ? issuer.name : (/(삼성\s?월렛|삼성\s?페이|페이코|payco)/i.test(app) ? app : '');
    const MONEY = /(?:네이버\s*페이|카카오\s*페이|토스\s*(?:페이)?|삼성\s*(?:월렛|페이)|페이코)?\s*(?<!티|교통)머니(?!\s*카드)(?:로|에서)?/g;
    const money = !!payIss && s.search(MONEY) >= 0 || !!payIss && /충전(?!소)/.test(s) && !/티머니|교통\s*카드|캐시비/.test(s);
    // '네이버페이 … (신한카드)': 페이로 냈지만 돈은 그 카드에서
    const viaCard = !money && /^(네이버페이|카카오페이)$/.test(payIss) ? (s.match(/([가-힣A-Za-z]{2,10}카드)/) || [])[1] : '', viaIss = viaCard ? findIssuer(viaCard) : null;
    let bonus = 0;
    if (issuer.local || money) {
      const bm = s.match(/(?:인센티브|캐시백|보너스|충전\s*혜택)\s*(?:금액)?\s*:?\s*\+?([\d,]+)\s*원/);
      if (bm) bonus = NUM(bm[1]);
      const inc = bm && /포함/.test(s.slice(bm.index, bm.index + bm[0].length + 5));
      s = s.replace(/[(\s]*(?:인센티브|캐시백|보너스|충전\s*혜택)\s*(?:금액)?\s*:?\s*\+?[\d,]+\s*원(?:\s*(?:적립|지급|포함|예정))*\)?/g, ' ').replace(/([가-힣A-Za-z)])[ \t]+잔액\s*:?\s*[\d,]+\s*원/g, '$1');
      if (money) s = s.replace(MONEY, ' ').replace(/^[ \t]+/gm, '');
      if (inc) bonus = -bonus; // 총액에 인센티브가 들어 있음
    }
    let t = detectType(s, issuer);
    if (money && t === 'spend' && /충전/.test(s) && !/결제|승인|충전소/.test(s)) t = 'xfer';
    // 해외 승인(원화 금액 없이 외화만): 외화 숫자를 원으로 읽지 않는다
    const fx = !/[\d,]+\s*원/.test(s.replace(/[₩￦]\s?([\d,]+)/g, '$1원')) ? findFx(s.replace(FXBAL, ' ')) : null;
    let amt = fx ? fx.krw : findAmount(s, t);
    if (bonus < 0) { bonus = -bonus; if (t === 'charge' && amt > bonus) amt -= bonus; }
    // 해외 결제의 원화가 정해졌다는 안내(외화 + 원화 함께): 새 지출이 아니라 원래 외화 기록의 원화를 고칠 것
    const fxs = !fx && /확정|청구\s*(?:예정|금액)|원화\s*(?:청구|환산)|수수료\s*포함/.test(s) ? findFx(s.replace(/[\d,]+\s*원/g, ' ')) : null;
    if (!t || !amt) return null;
    let { date, time } = findDate(s, now);
    const timeFound = !!time;
    if (!time && opt.push) time = `${pad(now.getHours())}:${pad(now.getMinutes())}`; // 알림 도착 시각
    let merchant = findMerchant(s, t, issuer.name);
    merchant = merchant.replace(/\s{2,}/g, ' ').slice(0, 30);
    if (money && t === 'spend' && !merchant) merchant = (s.match(/^([가-힣A-Za-z0-9&][가-힣A-Za-z0-9&() ]{1,24}?)\s+[\d,]+\s*원\s*$/m) || [])[1] || '';
    if (t === 'charge' || (money && t === 'xfer')) merchant = `${issuer.local ? issuer.name : payIss + ' 머니'} 충전`; // '국민은행 계좌에서 충전했어요'는 가게가 아님
    else if (GENERIC.test(merchant)) merchant = ''; // '결제 완료'·'[국민은행]' 같은 말은 가게가 아님
    const inst = s.match(/(\d{1,2})\s*개월/);
    const appr = (s.match(/승인\s*(?:번호|No\.?)\s*[:：]?\s*(\d{6,10})/i) || [])[1] || '';
    const card4 = (s.match(/\((\d{4})\)/) || s.match(/카드\s?(\d{4})/) || s.match(/(\d{4})\s?승인/) || [])[1] || '';
    let confidence = 0.4;
    if (issuer.name) confidence += 0.2;
    if (merchant) confidence += 0.2;
    if (timeFound) confidence += 0.1;
    if (/원|₩/.test(s)) confidence += 0.1;
    if (wallet && merchant) confidence = Math.max(confidence, 0.8);
    if (fx) confidence = Math.min(confidence, 0.6); // 원화는 추정 → 확인할 거로
    return {
      t, amt, date, time, merchant, issuer: viaIss?.name || issuer.name, local: issuer.local, app, wallet,
      ...(money && !issuer.local ? { money: payIss } : {}), ...(bonus && t === 'charge' ? { bonus } : {}), ...(payIss && !money && !wallet ? { payVia: payIss } : {}),
      fx: fx ? { cur: fx.cur, amt: fx.amt, rate: fx.rate } : fxs ? { cur: fxs.cur, amt: fxs.amt, rate: Math.round((amt / fxs.amt) * 1000) / 1000, settled: true } : null,
      fxSettle: fxs ? { cur: fxs.cur, amt: fxs.amt } : null,
      cardType: /체크/.test(s) ? 'check' : /신용/.test(s) ? 'credit' : '',
      install: inst ? +inst[1] : 0, card4, appr, raw: raw.trim(), confidence: Math.min(1, confidence), cum: (() => { const c = s.match(/누적(?:이용)?(?:금액)?\s*[:：]?\s*([\d,]+)\s*원/); return c ? +c[1].replace(/,/g, '') : 0; })(),
    };
  }

  function parseMessages(text, now = new Date(), opt = {}) {
    if (opt.push) { const p = parseOne(String(text || '').trim(), now, opt); return p ? [p] : []; } // 알림 한 건 = 결제 한 건
    return split(text).map((p) => parseOne(p, now, opt)).filter(Boolean);
  }

  const api = { parseMessages, parseOne, split, findFx, FX };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SmsParser = api;
})(typeof self !== 'undefined' ? self : this);
