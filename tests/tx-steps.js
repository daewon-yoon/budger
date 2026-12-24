/* 기록 고치기 여섯 줄(12-24 시안 3): 접힌 줄의 값도 저장되고, 예전 시트에 있던 일이 줄 안에 다 있다 */
module.exports = async function txSteps(page, shot, step, sleep, reload) {
  const ev = (f, a) => page.evaluate(f, a), db = () => ev(() => JSON.parse(localStorage.getItem('ggb.v1'))), get = async (id) => (await db()).txs.find((t) => t.id === id);
  const keep = await ev(() => localStorage.getItem('ggb.v1'));
  await ev(() => { const S = JSON.parse(localStorage.getItem('ggb.v1')), b = { t: 'spend', acc: 'a_card', forUs: false, share: 'full', status: 'confirmed', src: 'sms', source: 'sms', created: 1, updated: 1, date: S.txs[0].date, time: '18:53', cat: 'conv', memo: '' };
    S.me.mode = 'couple'; S.pprof = { name: '하나' }; S.biz = { ...(S.biz || {}), on: true }; S.payday = 0; S.txs = [{ ...b, id: 'tx1', amt: 52000, merchant: 'GS25', memo: '원래메모', install: 0 }, { ...b, id: 'tx2', amt: 3000, merchant: '샘플', time: '10:00' }, { ...b, id: 'tx3', t: 'in', cat: 'salary', acc: 'a_bank', amt: 2e6, merchant: '회사', time: '09:00' }]; localStorage.setItem('ggb.v1', JSON.stringify(S)); });
  page = (await reload()) || page; const row = async (k) => { await page.click(`[data-txrow=${k}]`); await sleep(350); }, val = (k) => ev((k) => document.querySelector(`[data-r=${k}] .txr-v`)?.innerText.replace(/\s+/g, ' ').trim(), k);
  const open = async (id) => { await ev((id) => { const x = document.createElement('button'); x.dataset.tx = id; x.hidden = true; document.body.appendChild(x); x.click(); x.remove(); }, id); await sleep(800); };
  const save = async () => { await page.click('[data-act=save-tx]'); await sleep(700); if (await page.$('#sheet.on')) { await page.keyboard.press('Escape'); await sleep(600); } };
  await open('tx1'); await shot('tx-1');
  const v = await ev(() => ({ rows: [...document.querySelectorAll('.txr-h')].map((x) => x.innerText.replace(/\s+/g, ' ')), vis: [...document.querySelectorAll('#sheet button, #sheet input')].filter((x) => x.getClientRects().length).length, h: document.querySelector('[data-act=save-tx]').getBoundingClientRect().bottom <= innerHeight }));
  step('여섯 줄에 지금 값, 저장까지 한 화면', v.rows.length === 6 && v.h && v.vis <= 13 && /편의점/.test(v.rows[0]) && /18:53/.test(v.rows[3]) && /원래메모/.test(v.rows[5]), v);
  await row('cat'); await shot('tx-2-cat'); await row('who'); step('누른 줄 하나만 펼침', await ev(() => document.querySelectorAll('.txr-b:not([hidden])').length) === 1, 0);
  await page.click('[data-who=us]'); await sleep(400); step('고르면 접히고 값이 바뀜', await val('who') === '우리' && await ev(() => !document.querySelector('.txr-b:not([hidden])')), await val('who'));
  await row('when'); await page.fill('#fTime', '07:05'); await row('more'); await shot('tx-3-more'); await page.fill('#fMemo', '새메모'); await page.click('[data-inst="3"]'); await sleep(400); await page.click('#fBiz'); await sleep(400); await row('more');
  step('시간·메모·할부·사업이 줄에 보임', /07:05/.test(await val('when')) && /새메모 · 할부 3개월 · 사업 경비/.test(await val('more')), [await val('when'), await val('more')]);
  await row('see'); await page.click('[data-share=amount]'); await sleep(400); await row('pay'); await page.click('[data-acc2]:not([aria-pressed=true])'); await sleep(400); const pay = await val('pay'); await page.fill('#fAmt', '61000');
  await save(); let t = await get('tx1');
  step('접힌 줄의 값까지 모두 저장, 임시 값은 안 남음', t.forUs !== undefined && t.time === '07:05' && t.memo === '새메모' && t.biz && t.share === 'amount' && t.acc !== 'a_card' && t.amt === 61000 && t.merchant === 'GS25' && !Object.keys(t).some((k) => k[0] === '_'), [t, pay]);
  await open('tx1'); await row('cat'); await page.click('.cquick [data-cat]:not([aria-pressed=true])'); await sleep(400); const cv = await val('cat'); await page.fill('#fMer', '스타벅스'); await page.press('#fMer', 'Tab'); await sleep(300);
  step('내가 고른 칸은 이름을 바꿔도 그대로', await val('cat') === cv || (await val('cat')).startsWith(cv.split(' ')[0]), [cv, await val('cat')]); await page.keyboard.press('Escape'); await sleep(600);
  await open('tx2'); await page.fill('#fMer', '스타벅스'); await page.press('#fMer', 'Tab'); await sleep(300); step('이름을 고치면 칸을 다시 짐작', /카페/.test(await val('cat')), await val('cat'));
  await page.fill('#fMer', '모르는가게이름'); await page.press('#fMer', 'Tab'); await sleep(300); step('모르는 이름이라고 맞던 칸을 기타로 안 되돌림', /카페/.test(await val('cat')), await val('cat'));
  await row('more'); await page.click('[data-act=isplit]'); await sleep(700); step('품목 나누기로 갈 수 있음', /품목 나누기/.test(await ev(() => document.querySelector('#sheetTitle').innerText)), 0); await page.click('[data-act=cats-back]'); await sleep(700);
  if (!await ev(() => !document.querySelector('[data-r=more] .txr-b').hidden)) await row('more'); await page.click('[data-ttype=xfer]'); await sleep(600); await shot('tx-4-xfer');
  step('쓴 돈이 아니면 종류 바꾸기(이체)', await ev(() => !!document.querySelector('#fTo') && !document.querySelector('[data-r=cat]') && /이체/.test(document.querySelector('#sheetTitle').innerText)), 0); await page.keyboard.press('Escape'); await sleep(600);
  await open('tx3'); await shot('tx-5-in'); step('입금: 들어온 곳', /들어온 곳/.test(await ev(() => document.querySelector('.txrows').innerText)) && !!(await val('who')), await val('who')); await save(); step('입금 그대로 저장', (await get('tx3')).amt === 2e6 && (await get('tx3')).cat === 'salary', 0);
  await ev(() => { const x = document.createElement('button'); x.dataset.act = 'add'; x.hidden = true; document.body.appendChild(x); x.click(); x.remove(); }); await sleep(800); await shot('tx-6-new');
  for (const k of ['in', 'out', 'xfer', 'charge', 'spend']) { await page.click(`[data-ttype=${k}]`); await sleep(350); const ok = await ev(() => document.querySelector('#fAmt') && [...document.querySelectorAll('.txr-v')].every((x) => x.innerText.trim()) && document.querySelector('#sheet').scrollWidth <= document.querySelector('#sheet').clientWidth); step(`새로 적기 ${k}: 모든 줄에 값`, ok, k); }
  await page.fill('#fMer', '처음보는집'); await page.fill('#fAmt', '4300'); await row('more'); await page.click('#fRep'); await sleep(400); await save(); const S = await db(), n = S.txs.find((x) => x.merchant === '처음보는집');
  step('새로 적기 + 매달 반복', n?.amt === 4300 && S.recur.some((r) => r.tpl.merchant === '처음보는집') && !Object.keys(n).some((k) => k[0] === '_'), n);
  await ev((k) => localStorage.setItem('ggb.v1', k), keep); return (await reload()) || page;
};
