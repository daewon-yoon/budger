/* 모르는 것은 모른다고, 어디로 들어와도 같은 규칙 (합성 데이터만). 계산 경우의 수는 cases.test.js B14~B17 */
module.exports = async (page, shot, step, sleep, reload) => {
  const ev = (f, a) => page.evaluate(f, a), T = await ev(() => { const d = new Date(), p = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; });
  const get = () => ev(() => JSON.parse(localStorage.getItem('ggb.v1'))), txt = (s) => ev((s) => [...document.querySelectorAll(s)].map((e) => e.innerText.replace(/\s+/g, ' ')).join(' | '), s);
  const set = async (o) => { await ev((o) => { const S = JSON.parse(localStorage.getItem('ggb.v1')); localStorage.setItem('ggb.v1', JSON.stringify({ ...S, ...o })); }, o); await reload(); };
  const press = async (o) => { await ev((o) => { const b = document.createElement('button'); Object.assign(b.dataset, o); document.body.append(b); b.click(); b.remove(); }, o); await sleep(700); };
  const say = async (q) => { await press({ say: q }); return ev(() => [...document.querySelectorAll('.bchat .a')].pop()?.innerText.replace(/\s+/g, ' ') || ''); };
  const tx = (id, o) => ({ id, t: 'spend', time: '09:00', acc: 'a_card', cat: 'food', merchant: '시험식당', memo: '', forUs: false, share: 'full', status: 'confirmed', src: 'sms', source: 'sms', created: 1, updated: 1, date: T, ...o });
  const md = T.slice(5).replace('-', '/'), sms = (amt, shop) => `[Web발신]\n신한카드(1234)승인 홍*동 ${amt}원(일시불)${md} 08:30 ${shop}`;
  const share = async (t) => { await page.goto(new URL('/index.html?src=share&text=' + encodeURIComponent(t), page.url()).href); await sleep(2500); };
  const st = async (m) => (await get()).txs.filter((t) => t.merchant === m && !t.deleted).map((t) => t.status).join();

  await share(sms('32,000', '시험공유식당')); step('공유로 온 확실한 문자는 금액이 커도 바로 기록', await st('시험공유식당') === 'confirmed', await st('시험공유식당'));
  await page.keyboard.press('Escape'); await sleep(600); await page.fill('#inTxt', sms('32,000', '시험붙임식당')); await page.press('#inTxt', 'Enter'); await sleep(900);
  step('붙여넣어도 같음', await st('시험붙임식당') === 'confirmed', await st('시험붙임식당'));
  await set({ autoRules: { small: false, recur: true } }); await share(sms('5,000', '시험꺼짐식당')); step('스위치를 끄면 물어봄', await st('시험꺼짐식당') === 'inbox', await st('시험꺼짐식당'));

  await page.keyboard.press('Escape'); await sleep(400); await share(sms('6,000', '시험둘째식당')); const deck = await txt('#deck2');
  step('확인할 거는 한 장씩, 목록은 그 아래에서', /확인할 거/.test(deck) && /한꺼번에/.test(deck), deck); await shot('honest-deck'); await press({ act: 'inbox' }); await page.click('[data-act=ib-all]'); await sleep(800);
  step('목록에서 한꺼번에 확인', await st('시험꺼짐식당') === 'confirmed' && await st('시험둘째식당') === 'confirmed', 0); await page.keyboard.press('Escape'); await sleep(400);

  const accs = [{ id: 'a_bank', name: '시험통장', kind: 'bank', owner: 'me', init: 0 }, { id: 'a_card', name: '시험카드', kind: 'card', owner: 'me', init: 0 }, { id: 'a_save', name: '시험적금', kind: 'save', owner: 'me', init: 0 }];
  const recur = (last) => [{ id: 'r', rule: { freq: 'm', day: +T.slice(8) }, last, tpl: { t: 'xfer', amt: 300000, acc: 'a_bank', to: 'a_save', merchant: '시험적금' } }];
  const one = [tx('h1', { amt: 100000 })];
  await set({ autoRules: { small: true, recur: true }, accs, budget: 1000000, payday: null, txs: one, recur: [], loans: [] }); const b0 = await txt('.bbig');
  await set({ txs: [...one, tx('h2', { t: 'xfer', acc: 'a_bank', to: 'a_save', amt: 300000, recurId: 'r', merchant: '시험적금' })], recur: recur(T) }); const b1 = await txt('.bbig');
  step('매달 적금 이체가 나간 뒤에도 남은 돈에서 빠져 있음', /90만/.test(b0) && /60만/.test(b1), [b0, b1]);

  await press({ tab: 'fin' }); step('통장 잔액을 모르면 순자산 대신 물음', /잔액을 알려 주시면/.test(await txt('.fx-hero')), await txt('.fx-hero')); await shot('honest-ask');
  await press({ acc: 'a_bank' }); await page.fill('#aInit', '3,000,000'); await page.click('[data-act=acc-save]'); await sleep(800);
  const n1 = await txt('.fx-hero'); // 통장 300 + 적금 30 − 카드값 10
  await ev((o) => { const S = JSON.parse(localStorage.getItem('ggb.v1')); S.txs.push(o); localStorage.setItem('ggb.v1', JSON.stringify(S)); }, tx('h3', { t: 'out', acc: 'a_bank', amt: 700000, merchant: '시험옛출금', date: `${+T.slice(0, 4) - 1}-01-05`, created: Date.now() })); await reload(); await press({ tab: 'fin' });
  step('지난 내역을 나중에 넣어도 잔액이 안 흔들림', /320 ?만/.test(n1) && n1 === await txt('.fx-hero'), [n1, await txt('.fx-hero')]);

  // 월급날 = 오늘 → 어제 쓴 20만은 지난 기간이라 어디서도 안 세야 함
  const yd = await ev(() => { const d = new Date(), p = (n) => String(n).padStart(2, '0'); d.setDate(d.getDate() - 1); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; });
  await set({ monthBase: 'pay', payday: +T.slice(8), paydayShift: false, txs: [...one, tx('h4', { amt: 200000, date: yd })], recur: [] }); const big = await txt('.bbig'), br = await say('오늘 요약'), q = await say('얼마 썼어?');
  step('요약·얼마 썼어·첫 화면이 같은 숫자', /10만/.test(big) && !/NaN/.test(big) && /100,000원/.test(br) && /10% 썼어요/.test(br) && /100,000원/.test(q), [big, br, q]);
  const buy = await say('시험가방 5만원 사도 돼?'); step('사라 마라 하지 않고 남는 돈만', /남은 돈이 85만/.test(buy) && !/사도 돼요|빠듯/.test(buy), buy);
  const chips = await ev(() => [...document.querySelectorAll('.bsheet [data-say]')].map((e) => e.dataset.say)); step("늘 되묻던 '이거 사도 돼?' 단추 없음", chips.length > 2 && !chips.some((q) => /사도 돼/.test(q)), chips);
  await page.keyboard.press('Escape'); await sleep(400);
  await set({ cycle: { ...(await get()).cycle, on: true, starts: [T] } }); await press({ act: 'stats' }); const sts = await txt('#sheet');
  const cal = await ev(() => ({ n: document.querySelectorAll('#sheet .cal .c').length, dots: document.querySelectorAll('#sheet .cal .c i').length }));
  step("'어디에 썼나'의 달력: 1일~말일, 어느 기간인지 적음, 생리·PMS 점", new RegExp(`지출 달력 ${+T.slice(5, 7)}\\.1~${+T.slice(5, 7)}\\.${cal.n}`).test(sts) && /장부 달력은 월급날부터/.test(sts) && cal.dots > 0, [cal, sts.slice(0, 300)]);
  await ev(() => document.querySelector('#sheet .cal').scrollIntoView({ block: 'center' })); await shot('honest-stats');
  await page.keyboard.press('Escape'); await sleep(400);
  await set({ biz: { ...((await get()).biz || {}), on: true } }); const dock = await txt('.dock4'); step('메뉴는 사업자여도, 세금 철에도 그대로', /재무/.test(dock) && !/세금/.test(dock), dock);
  await press({ act: 'tax-go' }); step('세금은 재무 안에 그대로', /세금/.test(await txt('#finTax')), await txt('#finTax')); await shot('honest-tax');
  return page;
};
