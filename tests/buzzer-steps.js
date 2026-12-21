/* 버저 버튼(답 먼저) 점검: 카드 하나 등록된 장부에서 누르기 → 답 → 금액 → 낼게요 → 10분 지나도 알림 없음 → "현금이었나요?" 카드 → 현금이었어요 → 기록 */
module.exports = async function buzzer(page, shot, step, sleep, reload) {
  const ev = (f, a) => page.evaluate(f, a);
  const rl = async () => { const n = await reload(); if (n) page = n; };
  await ev(() => { const S = JSON.parse(localStorage.getItem('ggb.v1')); S.accs ||= [];
    if (!S.accs.some((a) => a.id === 'bzcard')) S.accs.push({ id: 'bzcard', name: '점검카드', kind: 'card', owner: 'me', share: 'full', init: 0, product: 'shinhan-mrlife' });
    if (!S.accs.some((a) => a.kind === 'cash')) S.accs.push({ id: 'a_cash', name: '현금', kind: 'cash', owner: 'me', share: 'full', init: 0 });
    S.payWait = null; S.talkDay = ''; localStorage.setItem('ggb.v1', JSON.stringify(S)); });
  await rl();
  await ev(() => document.querySelector('#bzTile')?.click()); await sleep(900); await shot('b1-answer');
  const a1 = await ev(() => ({ head: document.querySelector('#pyHead')?.innerText.replace(/\s+/g, ' '), name: document.querySelector('.py-name')?.innerText, go: document.querySelector('[data-act="pay-go"]')?.innerText, top: !!document.querySelector('.pay-top'), keys: document.querySelectorAll('[data-pkey]').length }));
  step('버저 누르면 답 먼저(숫자판·묻기 줄 없음)', !!a1.name && /낼게요/.test(a1.go || '') && !a1.top && a1.keys === 0, a1);
  await ev(() => document.querySelector('[data-act="pay-keys"]')?.click()); await sleep(300);
  for (const k of ['8', '5', '00']) await ev((x) => document.querySelector(`[data-pkey="${x}"]`)?.click(), k);
  await sleep(300); await shot('b2-amount');
  const a2 = await ev(() => ({ amt: document.querySelector('#payAmt')?.innerText.replace(/\s+/g, ''), name: document.querySelector('.py-name')?.innerText, save: document.querySelector('.py-save')?.innerText || '' }));
  step('금액 넣으면 답이 그 금액으로', a2.amt === '8,500원' && !!a2.name, a2);
  await ev(() => document.querySelector('[data-act="pay-go"]')?.click()); await sleep(700); await shot('b3-go');
  const a3 = await ev(() => ({ t: document.querySelector('#sheet.on .paygo')?.innerText.replace(/\s+/g, ' '), wait: JSON.parse(localStorage.getItem('ggb.v1')).payWait }));
  step('낼게요 → 꺼내세요 + 기다리는 결제', /꺼내세요/.test(a3.t || '') && a3.wait && a3.wait.amt === 8500, { t: a3.t, wait: a3.wait && { amt: a3.wait.amt, place: a3.wait.place } });
  await ev(() => document.querySelector('[data-act="pay-done"]')?.click()); await sleep(500);
  // 11분 지난 걸로
  await ev(() => { const S = JSON.parse(localStorage.getItem('ggb.v1')); S.payWait.at -= 11 * 60e3; for (const t of S.txs) if ((t.created || 0) > S.payWait.at - 120e3) t.created = S.payWait.at - 120e3; localStorage.setItem('ggb.v1', JSON.stringify(S)); });
  await rl();
  await ev((() => { const x = document.createElement('button'); x.dataset.act = 'todo'; x.hidden = true; document.body.appendChild(x); x.click(); x.remove(); })); await sleep(900);
  let card = '';
  for (let i = 0; i < 8; i++) { card = await ev(() => document.querySelector('.dk-card')?.innerText.replace(/\s+/g, ' ') || ''); if (/현금이었나요/.test(card) || !card) break; await ev(() => document.querySelector('[data-dk="no"]')?.click()); await sleep(500); }
  await shot('b4-cash');
  step('10분 알림 없으면 "현금이었나요?" 카드', /현금이었나요/.test(card) && /8,500/.test(card), card);
  await ev(() => document.querySelector('[data-dk="yes"]')?.click()); await sleep(700);
  const t = await ev(() => { const S = JSON.parse(localStorage.getItem('ggb.v1')); const x = S.txs.filter((t) => t.amt === 8500 && t.acc === (S.accs.find((a) => a.kind === 'cash') || {}).id); return { n: x.length, wait: S.payWait }; });
  step('현금이었어요 → 현금 기록', t.n === 1 && !t.wait, t);
  await ev(() => document.querySelector('[data-act="deck-close"]')?.click() || document.querySelector('#scrim')?.click()); await sleep(500);
  return page;
};
