/* 적기: 장부 '적기' 버튼 → 해외승인 문자 붙여넣기 / 한 줄 / 외화 칸 채우기 (합성 문구만) */
module.exports = async (page, shot, step, sleep) => {
  const ev = (f, a) => page.evaluate(f, a), txs = () => ev(() => JSON.parse(localStorage.getItem('ggb.v1')).txs.filter((t) => !t.deleted));
  const find = async (m) => (await txs()).find((t) => (t.merchant || '').includes(m));
  const d = new Date(), md = `${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')}`;
  const open = async () => { await page.click('.bcal-in [data-act=paste]'); await sleep(700); };
  const esc = async () => { await page.keyboard.press('Escape'); await sleep(700); };
  await ev(() => document.querySelector('.bcal-in')?.scrollIntoView({ block: 'center' })); await sleep(400); await shot('add-0-book');
  const over = await ev(() => [...document.querySelectorAll('.bcal-f button')].filter((b) => b.scrollWidth > b.clientWidth + 1 || b.querySelector('span')?.getClientRects().length > 1).map((b) => b.innerText));
  step("장부에 '적기'가 보이고 글자가 안 잘림", await page.isVisible('.bcal-in [data-act=paste]') && !over.length, over);
  await open(); await shot('add-1-sheet');
  await page.fill('#pText', `SAMPLEYAKINIKU\nJPY 9,120 해외승인 홍*동\n나무 롯데카드 1*2* 일시불\n${md} 00:01`); await page.click('[data-act=parse]'); await sleep(500); await shot('add-2-parsed');
  await page.click('[data-act=parse-save]'); await sleep(900); let t = await find('SAMPLEYAKINIKU');
  step('해외승인 문자 붙여넣기 → 엔화 + 약 원화', t?.fx?.cur === 'JPY' && t.fx.amt === 9120 && t.amt > 20000, t); await esc();
  await open(); await page.fill('#pText', '점심 김밥 4,500'); await page.click('[data-act=parse]'); await sleep(900); t = (await txs()).find((x) => x.amt === 4500);
  step('한 줄로 적기', t?.status === 'confirmed' && /김밥/.test(t.merchant), t); await esc();
  await open(); await page.fill('#pText', '라멘 1,200엔'); await page.click('[data-act=parse]'); await sleep(900); t = await find('라멘');
  step('한 줄 외화는 원으로 안 읽음', t?.fx?.amt === 1200 && t.amt > 5000 && t.merchant === '라멘', t); await esc();
  await open(); await page.click('[data-act=paste-add]'); await sleep(700); await page.selectOption('#fCur', 'USD'); await sleep(500);
  await page.fill('#fAmt', '12.50'); await page.fill('#fMer', 'SAMPLE CAFE'); await sleep(200); await shot('add-3-fx');
  await page.click('[data-act=save-tx]'); await sleep(900); t = await find('SAMPLE CAFE');
  step('칸 채워 달러로 적기', t?.fx?.amt === 12.5 && t.amt > 10000 && /USD 12.5/.test(t.memo) && !('_cur' in t), t); await esc();
  await open(); await page.click('[data-act=paste-add]'); await sleep(700); await page.fill('#fAmt', '7000'); await page.fill('#fMer', '원화가게'); await page.click('[data-act=save-tx]'); await sleep(900); t = await find('원화가게');
  step('원화 칸 적기 그대로', t?.amt === 7000 && !t.fx, t); await esc();
  return page;
};
