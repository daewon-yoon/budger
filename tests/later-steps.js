/* '나중에'(27-01-02 사용자): 버저가 묻는 것을 미뤄 두고, 장부 맨 위 '나중에 볼 거'에서 다시 답한다 */
module.exports = async function later(page, shot, step, sleep, reload) {
  const ev = (f, a) => page.evaluate(f, a);
  await ev(() => { const S = JSON.parse(localStorage.getItem('ggb.v1')), T = S.txs[0].date, b = { t: 'spend', time: '11:00', cat: 'cafe', acc: 'a_card', memo: '', forUs: false, share: 'full', status: 'inbox', src: 'sms', source: 'sms', created: 1, updated: 1, date: T, conf: 0.9 };
    S.txs = S.txs.filter((t) => t.status !== 'inbox'); S.later = {}; S.txs.push({ ...b, id: 'lt1', amt: 12500, merchant: '샘플카페이름이아주긴역삼본점' }, { ...b, id: 'lt2', amt: 4400, merchant: '샘플약국', cat: 'health', time: '10:00' }, { ...b, id: 'lt3', amt: 950000, merchant: '샘플가구', askBig: true, time: '08:00' });
    localStorage.setItem('ggb.v1', JSON.stringify(S)); }); page = (await reload()) || page; await sleep(1200); await shot('later-1-line');
  const q = () => ev(() => { const e = document.querySelector('#bzAsk'), r = e?.getBoundingClientRect(); return e?.dataset.k ? { ...JSON.parse(e.dataset.k), h: Math.round(r.height), nm: Math.round(e.querySelector('.ba-q b')?.getBoundingClientRect().width || 0), fit: [...e.querySelectorAll('button')].every((b) => b.getBoundingClientRect().right <= r.right) } : null; });
  const cap = () => ev(() => document.querySelector('.latc')?.innerText.replace(/\s+/g, ' ').trim() || ''), st = (id) => ev((i) => JSON.parse(localStorage.getItem('ggb.v1')).txs.find((t) => t.id === i).status, id);
  const a = await q(); step('한 줄 말풍선에 나중에가 들어가고 안 넘침', a && a.h <= 60 && a.fit && a.nm > 50 && !!(await page.$('#bzAsk [data-bask=later]')), a);
  await page.click('#bzAsk [data-bask=later]'); await sleep(700); const b = await q(); await shot('later-2-kept');
  step('나중에를 누르면 다음 질문으로, 기록은 그대로 확인 전', b && b.id !== a.id && (await st(a.id)) === 'inbox', [a, b]);
  step('장부 맨 위에 나중에 볼 거 1', /나중에 볼 거 1/.test(await cap()), await cap());
  await page.click('#bzAsk .ba-open'); await sleep(450); await shot('later-3-open');
  step('펼친 말풍선에도 나중에와 모두 나중에', await ev(() => { const e = document.querySelector('#bzAsk'), r = e.getBoundingClientRect(); return !!e.querySelector('.ba-later') && !!e.querySelector('[data-act=later-all]') && e.querySelector('.ba-top').scrollWidth <= Math.ceil(r.width); }));
  await page.click('#bzAsk [data-act=later-all]'); await sleep(700);
  step('모두 나중에면 말풍선이 쉼', !(await q()), await q()); const n = +(await cap()).replace(/\D/g, ''); step('남긴 것이 다 세어짐', n >= 3, await cap());
  page = (await reload()) || page; await sleep(1200); step('다시 열어도 안 묻고 남아 있음', !(await q()) && +(await cap()).replace(/\D/g, '') === n, [await q(), await cap()]); await shot('later-4-rest');
  await page.click('.latc'); await sleep(700); await shot('later-5-deck');
  const big = await ev(() => document.querySelector('.dk-h')?.innerText.replace(/\s+/g, ' ')); step('누르면 미뤄 둔 것을 한 장씩', new RegExp(`/ ?${n}`).test(big || ''), big);
  await sleep(300); const nm = await ev(() => document.querySelector('.dk-card .nm').innerText); await page.click('[data-dk=yes]'); await sleep(800);
  const done = await ev((m) => JSON.parse(localStorage.getItem('ggb.v1')).txs.find((t) => t.merchant === m)?.status, nm); step('여기서 답하면 기록됨', done === 'confirmed', [nm, done]);
  for (let i = 0; i < n + 2 && (await page.$('[data-dk=later]')); i++) { await sleep(300); await page.click('[data-dk=later]'); await sleep(400); }
  const end = await ev(() => document.querySelector('.dk-end')?.innerText || document.querySelector('.dk-card')?.innerText); await shot('later-6-end'); step('끝에서 남은 걸 말해 줌(다 확인했다고 안 함)', /나중에 볼 거에/.test(end) && !/다 확인/.test(end), end);
  await page.keyboard.press('Escape'); await sleep(700); step('답한 만큼 줄어듦', +(await cap()).replace(/\D/g, '') === n - 1, await cap());
  await page.click('#bzTile'); await sleep(900); await shot('later-7-chat'); step('버저 대화에서도 다시 열 수 있음', await ev(() => !!document.querySelector('.bsheet [data-act=todo-later]')));
  await page.keyboard.press('Escape'); await sleep(500); return page;
};
