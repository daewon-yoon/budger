/* 카드 문자의 '누적'으로 빠진 결제 짚기 (합성 문자만). 계산 경우의 수는 cases.test.js B13 */
module.exports = async (page, shot, step, sleep, reload) => {
  const ev = (f, a) => page.evaluate(f, a), find = (m) => ev((m) => JSON.parse(localStorage.getItem('ggb.v1')).txs.filter((t) => !t.deleted && t.merchant === m), m);
  await ev(() => { const S = JSON.parse(localStorage.getItem('ggb.v1')); S.txs = S.txs.filter((t) => t.issuer); localStorage.setItem('ggb.v1', JSON.stringify(S)); }); await reload(); // 미리 깔린 손 기록은 빼고 본다
  // 카드 문자의 누적으로 빠진 결제 짚기: 문자 하나로는 말하지 않고, 두 문자 사이만 견준다
  const d = new Date(), md = `${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')}`, gap = () => ev(() => (document.body.innerText.match(/하나카드 약 [^\n]*빠졌어요/) || [''])[0]);
  const sms = async (amt, time, shop, cum) => { await page.keyboard.press('Escape'); await sleep(600); await page.fill('#inTxt', `[Web발신]\n하나(1*2*)승인 홍*동\n${amt}원 일시불\n${md} ${time}\n${shop}\n누적 ${cum}원`); await page.press('#inTxt', 'Enter'); await sleep(900); await page.keyboard.press('Escape'); await sleep(700); };
  await sms('12,000', '00:01', '시험국밥', '915,000'); step('누적 문자 하나로는 빠졌다고 안 함', !(await gap()) && (await find('시험국밥')).length === 1, await gap());
  await sms('5,000', '00:02', '시험만두', '920,000'); step('다 적혀 있으면 안 함', !(await gap()), await gap());
  await sms('3,000', '00:04', '시험찐빵', '943,000'); step('두 문자 사이에 빠진 2만 원만 짚음', /2만 ?원/.test(await gap()), await gap()); await shot('cum-gap');
  await page.fill('#inTxt', '어제 시험분식 20,000'); await page.press('#inTxt', 'Enter'); await sleep(900); await page.keyboard.press('Escape'); await sleep(700); step('다른 날 적은 건 그 사이로 안 침', /2만 ?원/.test(await gap()), await gap());
  await page.fill('#inTxt', '시험떡볶이 20,000'); await page.press('#inTxt', 'Enter'); await sleep(900); await page.keyboard.press('Escape'); await sleep(700); step('빠진 것을 손으로 적으면 사라짐', !(await gap()), await gap());
  return page;
};
