/* 계산·인식 화면 점검(tests/TREE.md C 가지). 장부를 정해진 예시 기록으로 갈아 끼우고, 같은 숫자가 화면마다 같은지 본다:
   예전 기록 바로잡기(카드값·ATM·적금 이체) → 첫 화면 큰 숫자 = 달력 머리 = 전체 기록 머리 → 하루 영수증(입금만 있는 날)
   → 월급날 기준 기간·지난달 → 기록 시트(시간 칸·키보드) → 예산 미리 채움 → 적금 계좌 만기 */
module.exports = async function calc(page, shot, step, sleep, reload) {
  const ev = (f, a) => page.evaluate(f, a);
  const click = (sel) => ev((s) => { const x = document.querySelector(s); if (x) x.click(); return !!x; }, sel);
  const act = (a, extra) => ev(([a, extra]) => { const x = document.createElement('button'); x.dataset.act = a; Object.assign(x.dataset, extra || {}); x.hidden = true; document.body.appendChild(x); x.click(); x.remove(); }, [a, extra]);
  const closeSheet = async () => { await ev(() => document.querySelector('#scrim')?.click()); await sleep(700); await ev(() => scrollTo(0, 0)); };
  const st = () => ev(() => JSON.parse(localStorage.getItem('ggb.v1')));
  const num = (s) => +(String(s || '').replace(/[^\d−-]/g, '').replace('−', '-') || 0);
  const load = async (extra) => {
    await ev((extra) => {
      const d = new Date(), p = (n) => String(n).padStart(2, '0'), T = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
      const lm = new Date(d.getFullYear(), d.getMonth() - 1, 10), L = (day) => `${lm.getFullYear()}-${p(lm.getMonth() + 1)}-${p(day)}`;
      const l2 = new Date(d.getFullYear(), d.getMonth() - 2, 10), L2 = (day) => `${l2.getFullYear()}-${p(l2.getMonth() + 1)}-${p(day)}`;
      let n = 0; const tx = (o) => ({ id: 'ca' + n++, time: '12:00', acc: 'a_bank', memo: '', forUs: false, share: 'full', status: 'confirmed', src: 'sms', source: 'sms', created: Date.now(), updated: Date.now(), ...o });
      const txs = [
        tx({ t: 'spend', amt: 12000, date: T, cat: 'food', merchant: '김밥천국', acc: 'a_card' }),
        tx({ t: 'out', amt: 30000, date: T, cat: 'send', merchant: '홍길동' }),
        tx({ t: 'out', amt: 500000, date: T, cat: 'save', merchant: '청년적금' }),
        tx({ t: 'out', amt: 1234567, date: T, cat: 'etc', merchant: '신한카드', raw: '[Web발신]\n국민 출금 1,234,567원\n신한카드' }), // 예전 방식으로 들어온 카드값
        tx({ t: 'out', amt: 100000, date: T, cat: 'etc', merchant: '', raw: '[Web발신]\n농협 출금 100,000원 ATM출금' }),
        tx({ t: 'in', amt: 3200000, date: L(25), cat: 'salary', merchant: '급여' }), // 지난달: 입금만 있는 날
        tx({ t: 'spend', amt: 800000, date: L(12), cat: 'shop', merchant: '쿠팡', acc: 'a_card' }),
        tx({ t: 'spend', amt: 600000, date: L2(12), cat: 'shop', merchant: '쿠팡', acc: 'a_card' }),
        tx({ t: 'spend', amt: 700000, date: L2(20), cat: 'food', merchant: '마트', acc: 'a_card' }),
      ];
      localStorage.setItem('ggb.web', '1');
      localStorage.setItem('ggb.v1', JSON.stringify({ onboarded: true, welcomed: true, inviteAsked: true, pocketDay: { d: T, n: 2 }, me: { name: '테스트', mode: 'solo' }, accs: [
        { id: 'a_bank', name: '내 월급통장', kind: 'bank', owner: 'me', share: 'amount', init: 0 }, { id: 'a_card', name: '신한 Mr.Life', kind: 'card', owner: 'me', share: 'full', init: 0 },
        { id: 'a_cash', name: '현금', kind: 'cash', owner: 'me', share: 'full', init: 0 }], txs, ...(extra || {}) }));
    }, extra);
    if (reload) page = (await reload()) || page; else { await page.reload(); await sleep(3000); }
    await sleep(1500); await ev(() => scrollTo(0, 0));
  };
  await load();
  // C1 예전 기록 바로잡기
  let S = await st();
  const bill = S.txs.find((t) => t.id === 'ca3'), atm = S.txs.find((t) => t.id === 'ca4');
  step('C1 예전 카드값·ATM 기록 → 이체로 바로잡음(쓴 돈에서 빠짐)', bill?.t === 'xfer' && bill.to === 'a_card' && atm?.t === 'xfer' && atm.to === 'a_cash' && S.flowLog?.n >= 3, { bill: bill && [bill.t, bill.to], atm: atm && [atm.t, atm.to], log: S.flowLog });
  const chore = await ev(() => document.querySelector('.chores')?.innerText.replace(/\s+/g, ' ') || '');
  step('C1 바로잡은 걸 "버저가 해 둔 일"에서 알림', /쓴 돈 계산을 바로잡았어요/.test(chore), chore.slice(0, 120));
  // C2 같은 숫자: 첫 화면 = 달력 머리 = 전체 기록 머리
  const want = 12000 + 30000;
  const big = await ev(() => ({ v: +document.querySelector('.bbig .n')?.dataset.v, cap: document.querySelector('.bbig .cap')?.innerText, sub: document.querySelector('.bbig .s')?.innerText, cal: document.querySelector('.bcal2 .bcal-h .num')?.innerText }));
  await shot('c2-home');
  step('C2 첫 화면 쓴 돈 = 김밥+송금(저축·카드값·ATM 뺌)', big.v === want, big);
  step('C2 달력 머리 합계 = 첫 화면', num(big.cal) === -want || /4\.2만|42,000/.test(big.cal || ''), big.cal);
  step('C2 지난달 줄 = 지난 기간 쓴 돈(80만)', /지난달은 80만/.test(big.sub || ''), big.sub);
  await click('[data-act=srch]'); await sleep(800);
  const lh = await ev(() => document.querySelector('.blist .bcal-h .num')?.innerText);
  step('C2 전체 기록 머리 = 달력 머리', lh === big.cal, { lh, cal: big.cal });
  await click('.blist [data-act=srch]'); await sleep(600);
  // C3 하루 영수증: 입금만 있는 날
  const ls = await ev(() => { const d = new Date(), lm = new Date(d.getFullYear(), d.getMonth() - 1, 25); return `${lm.getFullYear()}-${String(lm.getMonth() + 1).padStart(2, '0')}-25`; });
  await ev((d) => { const x = document.createElement('button'); x.dataset.calday = d; x.hidden = true; document.body.appendChild(x); x.click(); x.remove(); }, ls); await sleep(900);
  const rc = await ev(() => ({ tt: document.querySelector('#sheet.on .rcpt .tt')?.innerText, sb: document.querySelector('#sheet.on .rcpt .sb')?.innerText }));
  await shot('c3-income-day');
  step('C3 입금만 있는 날 영수증 = +320만 (0 아님)', /^\+3,200,000/.test(rc.tt || ''), rc);
  await closeSheet();
  // C4 기록 시트: 시간 칸·키보드
  await act('add'); await sleep(900);
  await ev(() => document.querySelector('[data-txrow=when]').click()); await sleep(300);
  const tw = await ev(() => document.querySelector('#fTime')?.getBoundingClientRect().width || 0);
  step('C4 시간 칸이 잘리지 않음(132px 이상)', tw >= 132, tw);
  await ev(() => { document.documentElement.style.setProperty('--kb', '300px'); document.documentElement.classList.add('kb'); });
  await sleep(300);
  const kb = await ev(() => { const s = document.querySelector('#sheet'), a = document.querySelector('#sheet .sticky-act'); return { pos: a ? getComputedStyle(a).position : 'none', bottom: getComputedStyle(s).bottom }; });
  await shot('c4-keyboard');
  step('C4 키보드가 열리면 시트가 키보드 위로, 저장 줄은 입력칸을 덮지 않음', kb.bottom === '300px' && kb.pos !== 'sticky', kb);
  await ev(() => { document.documentElement.classList.remove('kb'); document.documentElement.style.setProperty('--kb', '0px'); });
  await closeSheet();
  // C5 예산 빈칸 아님
  await act('budget'); await sleep(800);
  const bv = await ev(() => document.querySelector('#bAll')?.value || '');
  step('C5 예산이 빈칸으로 시작하지 않음(지난 기간 평균)', num(bv) >= 800000, bv);
  await closeSheet();
  // C6 적금 계좌 + 만기
  await act('acc-new'); await sleep(800);
  const hasSave = await ev(() => !!document.querySelector('[data-akind=save]'));
  await click('[data-akind=save]'); await sleep(300);
  const mat = await ev(() => { const d = new Date(); d.setDate(d.getDate() + 10); const p = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; });
  await ev((m) => { document.querySelector('#aName').value = '청년적금'; document.querySelector('#aMat').value = m; document.querySelector('#aMon').value = '500,000'; }, mat);
  await click('[data-act=acc-save]'); await sleep(900);
  S = await st(); const sv = S.accs.find((a) => a.kind === 'save');
  step('C6 적금·예금 계좌 종류 + 만기일·매달 넣는 돈', hasSave && sv && sv.maturity === mat && sv.monthly === 500000, sv);
  await click('.dock4 [data-tab=fin]'); await sleep(1200); await ev(() => scrollTo(0, 0));
  const fin = await ev(() => document.querySelector('main')?.innerText.replace(/\s+/g, ' ') || '');
  await shot('c6-fin');
  step('C6 재무: 적금 타일 + 만기 10일 남음', /적금·예금/.test(fin) && /만기 · 10일 남음/.test(fin), fin.slice(0, 300));
  await click('.dock4 [data-tab=book]'); await sleep(900);
  // C7 월급날 기준: 큰 숫자 이름·지난 기간
  const d = new Date(); const pd = d.getDate() > 3 ? d.getDate() - 2 : 28; // 오늘이 새 기간 안에 들도록
  await load({ monthBase: 'pay', payday: pd, paydayShift: false });
  const b2 = await ev(() => ({ cap: document.querySelector('.bbig .cap')?.innerText, sub: document.querySelector('.bbig .s')?.innerText, v: +document.querySelector('.bbig .n')?.dataset.v }));
  await shot('c7-payday');
  step('C7 월급날 기준이면 "M/D부터 쓴 돈" + 지난 기간 이름', /부터 쓴 돈/.test(b2.cap || '') && (/지난 \d+\/\d+~\d+\/\d+은/.test(b2.sub || '') || !/지난달은/.test(b2.sub || '')), b2);
  return page;
};
