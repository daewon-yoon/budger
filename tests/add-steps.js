/* 적기: 장부 '적기' 버튼 → 해외승인 문자 붙여넣기 / 한 줄 / 외화 칸 채우기 (합성 문구만) */
module.exports = async (page, shot, step, sleep) => {
  const ev = (f, a) => page.evaluate(f, a), txs = () => ev(() => JSON.parse(localStorage.getItem('ggb.v1')).txs.filter((t) => !t.deleted));
  const find = async (m) => (await txs()).find((t) => (t.merchant || '').includes(m));
  const d = new Date(), md = `${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')}`;
  const open = async () => { await page.fill('#inTxt', ''); await page.click('#inForm .go'); await sleep(700); }; // 빈 칸이면 적기 창
  const esc = async () => { await page.keyboard.press('Escape'); await sleep(700); };
  await shot('add-0-book');
  const pos = await ev(() => ({ in: document.querySelector('#inForm')?.getBoundingClientRect().bottom, cal: document.querySelector('.bcal2')?.getBoundingClientRect().top, wide: document.documentElement.scrollWidth > innerWidth }));
  step('달력 위에 입력줄', pos.in > 0 && pos.in <= pos.cal && !pos.wide, pos);
  // 입력줄에 문자 붙여넣기 → 보내기 없이 바로 읽음
  await ev((v) => { const el = document.querySelector('#inTxt'); el.focus(); el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('paste', { bubbles: true })); }, `SAMPLERAMEN\nJPY 2,100 해외승인 홍*동\n나무 롯데카드 1*2* 일시불\n${md} 00:02`);
  await sleep(900); await shot('add-4-inline');
  const saveB = await page.$('[data-act=parse-save]'); if (saveB) await saveB.click(); await sleep(900); let u = await find('SAMPLERAMEN');
  step('입력줄에 붙여넣기 → 바로 읽음', u?.fx?.amt === 2100, u); await esc();
  await page.fill('#inTxt', '떡볶이 6,000'); await shot('add-5-typing'); await page.press('#inTxt', 'Enter'); await sleep(900); u = await find('떡볶이');
  step('입력줄에 타이핑 → 기록, 칸 비움', u?.amt === 6000 && await page.inputValue('#inTxt') === '', u);
  await page.fill('#inTxt', '우동 800엔'); await page.click('#inForm .go'); await sleep(900); u = await find('우동');
  step('입력줄 외화', u?.fx?.amt === 800, u);
  await page.fill('#inTxt', '이번 달 카페 얼마 썼어?'); await page.press('#inTxt', 'Enter'); await sleep(900);
  step('묻는 말은 버저가 대답', await page.isVisible('.bsheet'), 0); await esc();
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
