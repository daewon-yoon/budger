/* 알림 형식 배우기 — 사람이 고친 알림을 '틀'로 바꿔 다음부터 그대로 읽는다.
   틀에는 형식만 남는다: 금액 ⟨A⟩, 가게·상대 ⟨M⟩, 가린 이름 ⟨P⟩, 다른 숫자 ⟨N⟩, 사전에 없는 낱말 ⟨W⟩.
   사전(결제 말·카드사 이름·조사)에 있는 말과 앱 이름 줄만 글자로 남으므로, 틀에는 금액·가게·이름·번호가 없다.
   내 폰 틀(S.notiTpl)은 바로 쓰고, '형식 나누기'를 켠 사람의 틀만 서버로 → 서로 다른 3명 이상이 같은 틀을 보내면 모두에게 배포.
   서버도 clean()으로 한 번 더 검사한다(api/notitpl.js). */
(function (root) {
  const MARK = { A: '⟨A⟩', M: '⟨M⟩', P: '⟨P⟩', N: '⟨N⟩', W: '⟨W⟩' };
  // 남겨도 되는 말 (결제 알림의 뼈대). 낱말은 이 줄기 + 조사·어미로만 남는다
  const STEMS = ('결제 승인 취소 완료 일시불 할부 개월 신용 체크 체크카드 카드 누적 이용 이용금액 금액 사용 잔액 잔고 입금 출금 이체 송금 충전 환불 '
    + '해외 국내 원 님 내 통장 계좌 자동이체 자동 납부 가맹점 인센티브 포인트 적립 결제금액 승인금액 사용금액 이용요금 요금 '
    + '보냈 받았 보내 받 되었 됐 했 했어요 되었습니다 되었어요 완료되었습니다 알림 안내 내역 거래 일시 시간 '
    + '신한 국민 KB 삼성 현대 롯데 하나 우리 BC 비씨 NH 농협 IBK 기업 씨티 SC 제일 카카오 카카오페이 카카오뱅크 토스 토스뱅크 케이뱅크 '
    + '새마을 신협 우체국 수협 부산 대구 경남 광주 전북 제주 네이버페이 페이코 PAYCO 페이 Pay pay 월렛 Wallet 지역화폐 온누리 경기 '
    + '은행 뱅크 스타뱅킹 SOL WON 페이북 모니모 Web 발신 Samsung Google Money 머니 페이머니 택시 이용 주문 상품').split(/\s+/);
  const STEM = new Set(STEMS);
  const JOSA = /^(이|가|을|를|은|는|에|에서|에게|께|으로|로|와|과|의|도|만|님|님이|님에게|님께|으로부터|했어요|했습니다|되었습니다|되었어요|됐어요|완료|됨|요|어요|습니다|해요|했|되|된)?$/;
  const okWord = (w, d = 0) => { if (STEM.has(w)) return true; for (let i = w.length - 1; i >= 1; i--) if (STEM.has(w.slice(0, i)) && (JOSA.test(w.slice(i)) || (d < 2 && okWord(w.slice(i), d + 1)))) return true; return false; };
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const amtForms = (n) => [n.toLocaleString('en-US'), String(n)];

  /* raw 알림 + 사람이 맞춘 {amt, merchant, t} → 틀 문자열(또는 null: 배울 수 없음) */
  function templateOf(raw, fix) {
    let s = String(raw || '').replace(/\r/g, '').trim(); if (!s || !fix || !(fix.amt > 0)) return null;
    const app = (s.match(/^\[[^\]\n]{1,20}\]\n/) || [''])[0]; s = s.slice(app.length);
    const slots = [];
    const put = (k) => { slots.push(k); return String.fromCharCode(0xE000 + slots.length - 1); }; // 숫자·글자가 아닌 자리 표시
    const m = String(fix.merchant || '').trim();
    if (m) {
      const re = new RegExp(`(^|[^가-힣A-Za-z0-9])${esc(m)}(?=$|[^가-힣A-Za-z0-9])`);
      if (!re.test(s)) return null; // 가게 이름이 글 안에 통째로 없으면 배우지 않는다
      s = s.replace(re, (_, pre) => pre + put('M'));
    }
    let hitA = false;
    for (const f of amtForms(fix.amt)) {
      const re = new RegExp(`(^|[^\\d,])[₩￦]?\\s?${esc(f)}(?![\\d,]*\\d)`);
      if (re.test(s)) { s = s.replace(re, (all, pre) => pre + (/\s$/.test(all.slice(pre.length).replace(/[\d,₩￦]+$/, '')) ? ' ' : '') + put('A')); hitA = true; break; }
    }
    if (!hitA) return null;
    s = s.replace(/[가-힣A-Za-z]\*+[가-힣A-Za-z]?/g, () => put('P'));
    s = s.replace(/[₩￦]?\d[\d,.*]*/g, () => put('N'));
    s = s.replace(/[가-힣A-Za-z]+/g, (w) => (okWord(w) ? w : put('W')));
    s = s.replace(/[\uE000-\uE0FF]/g, (c) => MARK[slots[c.charCodeAt(0) - 0xE000]]).replace(/[ \t]+/g, ' ');
    s = s.replace(/(⟨W⟩\s?){2,}/g, '⟨W⟩ '); // 사전에 없는 말이 이어지면 한 칸으로
    return { tpl: app + s.trim(), t: fix.t || 'spend' };
  }
  /* 틀 검사: 표시 말고는 사전 낱말·문장부호만. 숫자 없음. ⟨A⟩ 하나 */
  function clean(tpl) {
    if (typeof tpl !== 'string' || tpl.length > 400) return false;
    const [, app = '', body = tpl] = tpl.match(/^(\[[^\]\n]{1,20}\]\n)?([\s\S]*)$/) || [];
    if (/\d/.test(body.replace(/⟨[AMPNW]⟩/g, ''))) return false;
    if ((body.match(/⟨A⟩/g) || []).length !== 1 || (body.match(/⟨M⟩/g) || []).length > 1) return false;
    if (/\d{3,}/.test(app)) return false;
    return (body.replace(/⟨[AMPNW]⟩/g, ' ').match(/[가-힣A-Za-z]+/g) || []).every(okWord);
  }
  const cache = new Map();
  function compile(tpl) {
    if (cache.has(tpl)) return cache.get(tpl);
    let src = '', order = [];
    for (const part of tpl.split(/(⟨[AMPNW]⟩|\s+)/)) {
      if (!part) continue;
      if (/^\s+$/.test(part)) src += '\\s*';
      else if (part === '⟨A⟩') { src += '[₩￦]?\\s?([\\d,]+)'; order.push('A'); }
      else if (part === '⟨M⟩') { src += '(.+?)'; order.push('M'); }
      else if (part === '⟨P⟩') src += '[가-힣A-Za-z]\\*+[가-힣A-Za-z]?';
      else if (part === '⟨N⟩') src += '[₩￦]?\\d[\\d,.*]*';
      else if (part === '⟨W⟩') src += '[^\\n]+?';
      else src += esc(part);
    }
    const re = { re: new RegExp('^\\s*' + src + '\\s*$'), order }; cache.set(tpl, re); return re;
  }
  /* 글 하나를 틀들로 읽기 → {amt, merchant, t, tpl} 또는 null */
  function match(raw, tpls) {
    const s = String(raw || '').replace(/\r/g, '').trim();
    for (const x of tpls || []) {
      if (!x || !x.tpl) continue;
      const c = compile(x.tpl), m = s.match(c.re); if (!m) continue;
      const out = { t: x.t || 'spend', tpl: x.tpl, merchant: '' };
      c.order.forEach((k, i) => { const v = m[i + 1]; if (k === 'A') out.amt = +v.replace(/,/g, ''); else out.merchant = v.trim(); });
      if (out.amt > 0) return out;
    }
    return null;
  }
  const api = { templateOf, clean, match, compile, okWord };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.GGBNotiLearn = api;
})(typeof window !== 'undefined' ? window : globalThis);
