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
    ['chak', '착(chak)', true], ['[착]', '착(chak)', true],
    ['카카오뱅크', '카카오뱅크'], ['카카오페이', '카카오페이'], ['토스뱅크', '토스뱅크'], ['토스', '토스'], ['케이뱅크', '케이뱅크'],
    ['네이버페이', '네이버페이'],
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
  function findFx(s) {
    let m = s.match(new RegExp(`(?:^|[^A-Z])(${CUR})\\s?\\$?\\s?(\\d[\\d,]*(?:\\.\\d+)?)(?![\\d/:])`)) || null;
    let cur, v;
    if (m) { cur = m[1]; v = m[2]; } else {
      m = s.match(new RegExp(`(\\d[\\d,]*(?:\\.\\d+)?)\\s?(${CUR})(?![A-Z])`)); if (m) { cur = m[2]; v = m[1]; }
      else { m = s.match(/(?:US)?\$\s?(\d[\d,]*(?:\.\d+)?)/); if (m) { cur = 'USD'; v = m[1]; } }
    }
    if (!cur) return null;
    const amt = parseFloat(String(v).replace(/,/g, '')); if (!(amt > 0)) return null;
    const rate = FX[cur] || 0;
    return { cur, amt, rate, krw: rate ? Math.round(amt * rate) : 0 };
  }

  function split(text) {
    const t = String(text || '').replace(/\r/g, '').trim();
    if (!t) return [];
    let parts;
    if (/\[(web|국외|국제)발신\]/i.test(t) && (t.match(/\[(web|국외|국제)발신\]/gi) || []).length > 1) {
      parts = t.split(/(?=\[(?:web|국외|국제)발신\])/i);
    } else {
      parts = t.split(/\n\s*\n+/);
    }
    return parts.map((p) => p.trim()).filter((p) => p.length > 3);
  }

  function findIssuer(s) {
    const head = s.slice(0, 80);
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
        if (!seg || /[\d,]+\s*원|누적|잔액|한도|^\(?(신용|체크|일시불|할부|승인|결제)|\d+\*|\d{1,2}[/.]\d{1,2}|\d{1,2}:\d{2}/.test(seg)) continue;
        if (/[가-힣A-Za-z]/.test(seg) && seg.length <= 30) return cleanLine(seg);
      }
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
    const isJunk = (l) => NOISE.test(l) || /누적|잔액|잔고|한도|포인트|적립|문의|고객센터|www\.|http/.test(l) || MASKED.test(l);
    // 시간 뒤 같은 줄 텍스트
    for (const l of lines) {
      const tm = l.match(/\d{1,2}:\d{2}\s+(.+)$/);
      if (tm) {
        let rest = /^(입금|출금)/.test(tm[1].trim()) ? tm[1].replace(/(입금|출금|잔액|누적|잔고)\s*[\d,]+\s*원/g, ' ').replace(/[\d,]+\s*원/g, ' ').replace(/\s+/g, ' ').trim() : tm[1].replace(/(누적|잔액).*$/, '').replace(/[\d,]+\s*원.*$/, '').trim();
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
        const mm = l.match(/(?:입금|출금|이체)\s+[\d,]+\s*원?\s+([가-힣A-Za-z]{2,10})/);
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
      if (isJunk(l) || (issuerName && l.includes(issuerName)) || /[\d,]+\s*원/.test(l) || /\d{1,2}[/.]\d{1,2}/.test(l) || /\d{2,}\*+/.test(l)) continue;
      if (/^(승인|입금|출금|이체|일시불|체크카드|신용카드|결제)$/.test(l)) continue;
      if (l.length >= 2 && l.length <= 24) return l;
    }
    return '';
  }

  function parseOne(raw, now, opt = {}) {
    let s = raw.replace(/\u00a0/g, ' ');
    const am = s.match(APP_LINE), app = am ? am[1].trim() : '';
    if (am) s = s.slice(am[0].length);
    if (/고지서|납부\s*예정|청구\s*안내|납부하실/.test(s) && !/(결제|승인)\s*(완료|되었|\))|^\(결제\)/.test(s)) return null; // 내야 할 돈 안내는 기록 아님
    const wallet = WALLET.test(app) ? app : '';
    // 지갑 알림은 카드사를 모름. 단, 글 안에 'OO카드'가 따로 적혀 있으면(애플페이 단축어가 카드 이름을 붙임) 그 카드사
    const cardLine = wallet ? (s.match(/^\s*(.{1,12}카드)(?:\s.*)?$/m) || [])[1] : '';
    const issuer = wallet ? (cardLine ? findIssuer(cardLine) : { name: '', local: false }) : findIssuer((app ? app + '\n' : '') + s);
    const t = detectType(s, issuer);
    // 해외 승인(원화 금액 없이 외화만): 외화 숫자를 원으로 읽지 않는다
    const fx = !/[\d,]+\s*원/.test(s.replace(/[₩￦]\s?([\d,]+)/g, '$1원')) ? findFx(s) : null;
    const amt = fx ? fx.krw : findAmount(s, t);
    if (!t || !amt) return null;
    let { date, time } = findDate(s, now);
    const timeFound = !!time;
    if (!time && opt.push) time = `${pad(now.getHours())}:${pad(now.getMinutes())}`; // 알림 도착 시각
    let merchant = findMerchant(s, t, issuer.name);
    merchant = merchant.replace(/\s{2,}/g, ' ').slice(0, 30);
    if (GENERIC.test(merchant)) merchant = ''; // '결제 완료'·'[국민은행]' 같은 말은 가게가 아님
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
      t, amt, date, time, merchant, issuer: issuer.name, local: issuer.local, app, wallet,
      fx: fx ? { cur: fx.cur, amt: fx.amt, rate: fx.rate } : null,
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
