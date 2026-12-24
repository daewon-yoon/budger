/* 버저 말풍선 한 줄(12-24 시안 2): 달력을 안 가리고, 짧게 답해도 되는 것만 그 자리에서, 까닭을 읽어야 하는 건 펼친 뒤에 */
module.exports = async function ask(page, shot, step, sleep, reload) {
  const ev = (f, a) => page.evaluate(f, a);
  await ev(() => { const S = JSON.parse(localStorage.getItem('ggb.v1')), T = S.txs[0].date, b = { t: 'spend', time: '11:00', cat: 'cafe', acc: 'a_card', memo: '', forUs: false, share: 'full', status: 'inbox', src: 'sms', source: 'sms', created: 1, updated: 1, date: T, conf: 0.9 };
    S.txs = S.txs.filter((t) => t.status !== 'inbox'); S.txs.push({ ...b, id: 'as1', amt: 12500, merchant: '샘플카페이름이아주아주긴역삼본점' }, { ...b, id: 'as2', amt: 4400, merchant: '샘플약국', cat: 'health', time: '10:00' }, { ...b, id: 'as3', amt: 7700, merchant: '', time: '09:00' }, { ...b, id: 'as4', amt: 950000, merchant: '샘플가구', askBig: true, time: '08:00' });
    localStorage.setItem('ggb.v1', JSON.stringify(S)); }); page = (await reload()) || page; await sleep(1200); await shot('ask-1-line');
  const read = () => ev(() => { const e = document.querySelector('#bzAsk'); if (!e) return null; const r = e.getBoundingClientRect(), y = e.querySelector('.y')?.getBoundingClientRect(); return { h: Math.round(r.height), t: e.innerText.replace(/\s+/g, ' '), line: e.classList.contains('line'), yes: !!e.querySelector('.y[data-bask]'), fit: r.left >= 0 && r.right <= innerWidth && (!y || y.right <= r.right), id: JSON.parse(e.dataset.k || '{}').id, btn: [...e.querySelectorAll('button')].map((b) => b.getAttribute('aria-label') || b.innerText) }; });
  const seen = {}; let r = await read();
  step('말풍선은 한 줄(60px 안), 긴 이름도 안 넘침', r?.line && r.h <= 60 && r.fit && /더/.test(r.t), r);
  for (let i = 0; i < 12 && r; i++) { // 한 장씩: 답할 수 있으면 답하고, 아니면 펼쳐서 '맞아요' 쪽
    seen[r.id || i] = r; if (r.yes) { await sleep(420); await page.click('#bzAsk .y'); } else { await page.click('#bzAsk .y'); await sleep(450); const o = await read(); if (r.id) { seen[r.id].open = o; await shot('ask-2-open'); } if (r.id === 'as4') { await page.click('#bzAsk [data-act=ask-fold]'); await sleep(450); seen.fold = await read(); await page.click('#bzAsk .ba-open'); await sleep(450); } if (!/as/.test(r.id || '')) break; await page.click('#bzAsk [data-bask=no]'); }
    await sleep(700); if (await page.$('#sheet.on')) { await page.keyboard.press('Escape'); await sleep(700); } r = await read(); if (r && !r.line) { await page.click('#bzAsk [data-act=ask-fold]'); await sleep(450); r = await read(); } if (['as1', 'as2', 'as3', 'as4'].every((k) => seen[k])) break; }
  step('아는 가게는 한 줄에서 바로 맞아요', seen.as1?.yes && /맞아요\?/.test(seen.as1.t) && seen.as2?.yes, [seen.as1?.t, seen.as2?.t]);
  step('가게를 못 읽은 것·큰 결제는 보기로 펼쳐서', seen.as3 && !seen.as3.yes && /보기/.test(seen.as3.t) && seen.as4 && !seen.as4.yes && /접기/.test(seen.as4.open?.t || '') && !seen.as4.open.line, [seen.as3?.t, seen.as4?.t, seen.as4?.open?.t]);
  step('접으면 다시 한 줄', seen.fold?.line && seen.fold.h <= 60, seen.fold);
  const S = await ev(() => JSON.parse(localStorage.getItem('ggb.v1')).txs.filter((t) => /^as/.test(t.id)).map((t) => [t.id, t.status])); step('답한 대로 기록에 남음', S.find((x) => x[0] === 'as1')[1] === 'confirmed' && S.find((x) => x[0] === 'as2')[1] === 'confirmed', S);
  return page;
};
