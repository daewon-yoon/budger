/* 페이머니·지역화폐(12-26): 카드로 잘못 만들어진 '네이버페이 머니'가 충전해 둔 돈으로, 충전+통장 출금+결제가 한 번만, 'QR결제' 대답 */
module.exports = async function stored(page, shot, step, sleep, reload) {
  const ev = (f, a) => page.evaluate(f, a), db = () => ev(() => JSON.parse(localStorage.getItem('ggb.v1')));
  const set = async (f, a) => { await ev(({ f, a }) => { const s = JSON.parse(localStorage.getItem('ggb.v1')); new Function('s', 'a', f)(s, a); localStorage.setItem('ggb.v1', JSON.stringify(s)); }, { f, a }); await reload(); };
  const T = await ev(() => { const d = new Date(), p = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; });
  await set(`s.accs.push({ id: 'np', name: '네이버페이 머니', kind: 'card', owner: 'me', share: 'full', init: 0, added: Date.now(), fromShot: true, askProd: true }, { id: 'hc', name: '하나카드', kind: 'card', owner: 'me', share: 'full', init: 0, added: Date.now(), askProd: true });
    s.txs.push({ id: 'np1', t: 'spend', amt: 7700, date: a, time: '11:00', merchant: '샘플문구', cat: 'shop', acc: 'np', memo: '', share: 'full', status: 'confirmed', src: 'import', source: 'import', created: Date.now(), updated: Date.now() });`, T);
  let d = await db(), n = d.accs.find((a) => a.name === '네이버페이 머니');
  await page.click('#bzTile'); await sleep(900); await page.keyboard.press('Escape'); await sleep(600); d = await db(); n = d.accs.find((a) => a.name === '네이버페이 머니');
  step('캡처로 카드가 됐던 네이버페이 머니 → 페이머니', n && n.kind === 'pay' && !n.askProd && d.txs.find((t) => t.id === 'np1').acc === n.id && !d.accs.some((a) => a.id === 'np'), n);
  // 알림: 통장 출금 → 자동충전 → 결제
  const say = async (s) => { await page.click('#bzTile').catch(() => {}); await sleep(800); await page.fill('#bIn', s); await page.press('#bIn', 'Enter'); await sleep(900); };
  const md = `${T.slice(5, 7)}/${T.slice(8)}`, before = (await db()).txs.length;
  const paste = async (s) => { await ev((s) => { window.BudgerNative = { drain: () => '[]', perms: () => '{"noti":true}', clip: () => JSON.stringify({ text: s }) }; }, s); await page.click('#inForm [data-act=put]'); await sleep(1000); await page.keyboard.press('Escape'); await sleep(700); };
  await paste(`[Web발신]\n[KB]${md} 00:01\n123456**789\n네이버페이\n출금\n10,000\n잔액 200,000`);
  await paste(`[네이버페이]\n${md} 00:01 네이버페이 머니 10,000원 충전 완료`);
  await paste(`[네이버페이]\n${md} 00:02 결제완료\n샘플편의점 3,500원 네이버페이 머니`);
  d = await db(); const nw = d.txs.slice(before), live = nw.filter((t) => !t.deleted), ten = live.filter((t) => t.amt === 10000), sp = live.find((t) => t.amt === 3500);
  step('통장 출금 + 충전 알림 = 옮긴 돈 하나', ten.length === 1 && ten[0].t === 'xfer' && ten[0].to === n.id, nw);
  step('결제만 쓴 돈, 페이머니에서', sp && sp.t === 'spend' && sp.acc === n.id && live.filter((t) => t.t === 'spend' || t.t === 'out').length === 1, sp);
  step('카드로 안 물음', !(await ev(() => document.body.innerText)).includes("'네이버페이 머니' 어떤 카드"), 0);
  // 페이로 냈지만 돈은 카드에서: 어느 순서로 와도 하나, 통로는 남음
  const K = `[Web발신]\n신한카드(1234)승인 홍*동 12,300원(일시불)${md} 00:04 샘플영 누적1,234,500원`, N = `[네이버페이]\n${md} 00:04 샘플영\n샘플영에서 12,300원을 결제했어요`, sw = (x) => x.replace(/12,300/g, '15,600').replace(/샘플영/g, '샘플서점').replace(/00:04/g, '00:05').replace('1,234,500', '1,250,100');
  await paste(N); await paste(K); await paste(sw(K)); await paste(sw(N)); d = await db();
  const via = [12300, 15600].map((x) => d.txs.filter((t) => t.amt === x && !t.deleted));
  step('네이버페이 + 카드 알림 = 하나, 네이버페이로 낸 것도 남음', via.every((v) => v.length === 1 && v[0].payVia === '네이버페이' && v[0].payCard && d.accs.find((a) => a.id === v[0].acc)?.name === '신한카드'), via);
  // 잔액이 모자라 부족한 2,600원만 통장에서 빠지고 5,100원 결제. 카카오페이 계좌는 아직 없고 알림에 '머니'도 없음
  await paste(`[Web발신]\n[KB]${md} 00:08\n123456**789\n카카오페이\n출금\n2,600\n잔액 197,400`); await paste(`[카카오페이]\n${md} 00:08 샘플분식\n샘플분식에서 5,100원을 결제했어요`); d = await db();
  const kk = d.accs.find((a) => a.kind === 'pay' && a.name === '카카오페이머니'), o1 = d.txs.find((t) => t.amt === 2600 && !t.deleted), s1 = d.txs.find((t) => t.amt === 5100 && !t.deleted);
  step('부족한 금액 자동 출금은 옮긴 돈, 결제만 쓴 돈', kk && o1?.t === 'xfer' && o1.to === kk.id && s1?.t === 'spend' && s1.acc === kk.id, { kk, o1, s1 });
  // 결제보다 크게 충전: 만 원 단위도 아님. 결제 알림이 먼저 와도
  await paste(`[네이버페이]\n${md} 00:09 샘플김밥\n샘플김밥에서 6,300원을 결제했어요`); await paste(`[Web발신]\n[KB]${md} 00:09\n123456**789\n네이버페이\n출금\n15,000\n잔액 182,400`); d = await db();
  const o2 = d.txs.find((t) => t.amt === 15000 && !t.deleted), s2 = d.txs.find((t) => t.amt === 6300 && !t.deleted);
  step('결제보다 큰 자동충전도 옮긴 돈', o2?.t === 'xfer' && o2.to === n.id && s2?.t === 'spend' && s2.acc === n.id, { o2, s2 });
  // 앱을 열 때 둘이 한꺼번에(안드로이드 알림 묶음)
  const two = [N, K].map((x) => ({ text: x.replace(/12,300/g, '18,900').replace(/샘플영/g, '샘플약방').replace(/00:04/g, '00:06').replace('1,234,500', '1,269,000'), at: Date.now(), src: 'noti' }));
  await page.addInitScript((q) => { let left = q; window.BudgerNative = { drain: () => { const x = left; left = []; return JSON.stringify(sessionStorage.dr ? [] : (sessionStorage.dr = 1, x)); }, perms: () => '{"noti":true}' }; }, two);
  await reload(); await sleep(1500); d = await db(); const v3 = d.txs.filter((t) => t.amt === 18900 && !t.deleted);
  step('한꺼번에 와도 하나, 카드에서 + 통로', v3.length === 1 && d.accs.find((a) => a.id === v3[0].acc)?.name === '신한카드' && v3[0].payVia === '네이버페이' && v3[0].payCard, v3);
  // 버저가 카드 묻는 중에 'QR결제'
  await set(`s.chat = [{ id: 'q1', who: 'b', kind: 'cardreg', at: Date.now(), q: '', accId: 'hc', auto: true, picks: [] }];`);
  await say('QR결제'); await shot('stored-ask'); let tx = await ev(() => document.querySelector('.bsheet, #sheet').innerText);
  step("'QR결제' → 어디 돈인지 되물음", /돈은 어디서 나가요/.test(tx) && !/못 찾았어요/.test(tx), tx);
  await page.click('[data-act=bz-stored][data-n="카카오페이머니"]'); await sleep(900); await shot('stored-ok'); d = await db();
  step('고르면 그 카드 기록이 페이머니로', d.accs.some((a) => a.kind === 'pay' && a.name === '카카오페이머니') && !d.accs.some((a) => a.id === 'hc'), d.accs);
  await page.keyboard.press('Escape'); await sleep(700);
  await page.click('[data-tab=fin]').catch(() => {}); await sleep(900); await ev(() => document.querySelector('[data-act=accs][data-kind=pay]')?.scrollIntoView({ block: 'center' })); await sleep(300); await shot('stored-fin');
  step('재무 내 돈에 페이머니', await ev(() => !!document.querySelector('[data-act=accs][data-kind=pay]')), 0);
  await page.click('[data-act=accs][data-kind=pay]').catch(() => {}); await sleep(800); await page.click('#sheet [data-acc]').catch(() => {}); await sleep(900); await shot('stored-acc');
  step('계좌 고치기에 종류 여섯', await ev(() => document.querySelectorAll('button[data-akind]').length) === 6 && await ev(() => document.querySelector('button[data-akind=pay]').getAttribute('aria-pressed')) === 'true', 0);
  await page.keyboard.press('Escape'); await sleep(600);
};
