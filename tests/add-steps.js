/* 적기: 입력줄 하나로 해외승인 문자 붙여넣기 / 한 줄 / 외화 / 칸 채우기 (합성 문구만) */
module.exports = async (page, shot, step, sleep) => {
  const ev = (f, a) => page.evaluate(f, a), txs = () => ev(() => JSON.parse(localStorage.getItem('ggb.v1')).txs.filter((t) => !t.deleted));
  const find = async (m) => (await txs()).find((t) => (t.merchant || '').includes(m));
  const d = new Date(), md = `${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')}`;
  const open = async () => { await page.fill('#inTxt', ''); await page.click('#inForm [data-act=put]'); await sleep(600); await page.click('.putone [data-act=add]'); await sleep(700); }; // 넣기 → 칸 채워서 적기
  const esc = async () => { await page.keyboard.press('Escape'); await sleep(700); };
  await shot('add-0-book');
  const pos = await ev(() => ({ in: document.querySelector('#inForm')?.getBoundingClientRect().bottom, cal: document.querySelector('.bcal2')?.getBoundingClientRect().top, wide: document.documentElement.scrollWidth > innerWidth }));
  step('달력 위에 입력줄', pos.in > 0 && pos.in <= pos.cal && !pos.wide, pos);
  // 입력줄에 문자 붙여넣기 → 보내기 없이 바로 읽음
  await ev((v) => { const el = document.querySelector('#inTxt'); el.focus(); el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('paste', { bubbles: true })); }, `SAMPLERAMEN\nJPY 2,100 해외승인 홍*동\n나무 롯데카드 1*2* 일시불\n${md} 00:02`);
  await sleep(900); await shot('add-4-inline'); let u = await find('SAMPLERAMEN');
  step('입력줄에 붙여넣기 → 바로 기록, 버저 대화로', u?.fx?.amt === 2100 && u.status === 'confirmed' && await page.isVisible('.bsheet'), u); await esc();
  await page.fill('#inTxt', '떡볶이 6,000'); await shot('add-5-typing'); await page.press('#inTxt', 'Enter'); await sleep(900); u = await find('떡볶이');
  step('입력줄에 타이핑 → 기록, 칸 비움', u?.amt === 6000 && await page.inputValue('#inTxt') === '', u);
  await page.fill('#inTxt', '우동 800엔'); await page.click('#inForm .go'); await sleep(900); u = await find('우동');
  step('입력줄 외화', u?.fx?.amt === 800, u);
  await page.fill('#inTxt', '이번 달 카페 얼마 썼어?'); await page.press('#inTxt', 'Enter'); await sleep(900);
  step('묻는 말은 버저가 대답', await page.isVisible('.bsheet'), 0); await esc();
  await page.fill('#inTxt', '[Web발신]\n롯데카드 승인 내역을 확인하세요'); await page.press('#inTxt', 'Enter'); await sleep(900);
  step('못 읽은 문자는 칸 채워서 적기로', /칸 채워서 적기/.test(await ev(() => document.querySelector('.bchat')?.innerText || '')), 0); await esc();
  await page.fill('#inTxt', '점심 김밥 4,500'); await page.press('#inTxt', 'Enter'); await sleep(900); let t = (await txs()).find((x) => x.amt === 4500);
  step('한 줄로 적기', t?.status === 'confirmed' && /김밥/.test(t.merchant), t);
  await open(); await page.selectOption('#fCur', 'USD'); await sleep(500);
  await page.fill('#fAmt', '12.50'); await page.fill('#fMer', 'SAMPLE CAFE'); await sleep(200); await shot('add-3-fx');
  await page.click('[data-act=save-tx]'); await sleep(900); t = await find('SAMPLE CAFE');
  step('칸 채워 달러로 적기', t?.fx?.amt === 12.5 && t.amt > 10000 && /USD 12.5/.test(t.memo) && !('_cur' in t), t); await esc();
  await open(); await page.fill('#fAmt', '7000'); await page.fill('#fMer', '원화가게'); await page.click('[data-act=save-tx]'); await sleep(900); t = await find('원화가게');
  step('원화 칸 적기 그대로', t?.amt === 7000 && !t.fx, t); await esc();
  // 전체 기록에서도 같은 입력줄
  await page.click('[data-act=srch]'); await sleep(800); await page.fill('.askdock #inTxt', '목록라면 3,300'); await page.press('.askdock #inTxt', 'Enter'); await sleep(900); t = await find('목록라면');
  step('전체 기록의 입력줄도 같은 줄(적기)', t?.amt === 3300, t); await page.evaluate(() => scrollTo(0, 0)); await page.click('[data-act=srch]'); await sleep(700);
  // 앱에서 알림 읽기가 꺼져 있으면 입력줄 윗줄로 알리고, 켜고 돌아오면 사라진다
  await ev(() => { window.__n = false; window.BudgerNative = { drain: () => '[]', perms: () => JSON.stringify({ noti: window.__n }), openNotiSettings: () => { window.__n = true; } }; });
  await page.click('[data-act="ym-1"]'); await sleep(400); await page.click('[data-act="ym+1"]'); await sleep(500); await shot('add-6-notioff');
  const off = await ev(() => document.querySelector('#inForm .in-gap')?.innerText || ''); await page.click('#inForm .in-gap'); await ev(() => window.dispatchEvent(new Event('budger-native'))); await sleep(700);
  step('알림 읽기 꺼짐 → 장부에서 한 번에 켜기', /꺼져/.test(off) && await ev(() => !/꺼져/.test(document.querySelector('#inForm .in-gap')?.innerText || '')), off);
  await ev(() => { delete window.BudgerNative; });
  return page;
};
