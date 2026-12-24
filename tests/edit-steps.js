/* 버저에게 말로 고치기·지우기·되돌리기 (합성 기록만) */
module.exports = async (page, shot, step, sleep) => {
  const ev = (f, a) => page.evaluate(f, a), txs = () => ev(() => JSON.parse(localStorage.getItem('ggb.v1')).txs.filter((t) => !t.deleted));
  const find = async (m) => (await txs()).filter((t) => t.merchant === m), last = () => ev(() => [...document.querySelectorAll('.bchat > .a')].pop()?.innerText || '');
  const book = async (q) => { await page.keyboard.press('Escape'); await sleep(600); await page.fill('#inTxt', q); await page.press('#inTxt', 'Enter'); await sleep(900); };
  const chat = async (q) => { await page.fill('#bIn', q); await page.press('#bIn', 'Enter'); await sleep(700); };
  const undo = async () => { await page.click('.bchat > .a:last-child [data-edundo]'); await sleep(600); };
  await book('GS25 5,200원'); let t = await find('GS25');
  step('가게 이름의 숫자를 금액에 더하지 않음', t.length === 1 && t[0].amt === 5200, t);
  const n = (await txs()).length;
  await book('방금 거 5,500원이야'); t = await find('GS25'); await shot('edit-1-amt');
  step('장부 입력줄에서 금액 고치기, 새 기록 없음', t[0].amt === 5500 && (await txs()).length === n && /5,200원에서 5,500원으로/.test(await last()), await last());
  await undo(); t = await find('GS25'); step('되돌리기', t[0].amt === 5200 && /되돌렸어요/.test(await last()), t);
  await chat('GS25 카테고리 식비로 바꿔줘'); t = await find('GS25'); step('카테고리 고치기', t[0].cat === 'food', t);
  await undo(); t = await find('GS25'); const mm = await ev(() => JSON.parse(localStorage.getItem('ggb.v1')).mmap); step('카테고리 되돌리면 배운 것도 되돌림', t[0].cat === 'conv' && mm.GS25 !== 'food', [t, mm]);
  await chat('GS25 이름 씨유로 바꿔줘'); step('이름 고치기', (await find('씨유')).length === 1 && !(await find('GS25')).length, await last());
  await chat('어제로 바꿔줘'); t = await find('씨유'); const y = new Date(Date.now() - 864e5), ys = `${y.getFullYear()}-${String(y.getMonth() + 1).padStart(2, '0')}-${String(y.getDate()).padStart(2, '0')}`;
  step('이어서 말하면 방금 고친 기록', t[0].date === ys, t);
  await chat('씨유 지워줘'); step('지우기', !(await find('씨유')).length && /지웠어요/.test(await last()), await last()); await shot('edit-2-del');
  await undo(); step('지운 것 되돌리기', (await find('씨유')).length === 1, 0);
  await chat('시험빵집 3,000'); await chat('시험빵집 4,000'); await chat('시험떡집 1,000'); await chat('시험빵집 지워줘'); await shot('edit-3-pick');
  step('여럿이면 묻고, 마음대로 고르지 않음', (await find('시험빵집')).length === 2 && await page.locator('.bchat > .a:last-child [data-edpick]').count() === 2, await last());
  await page.click('.bchat > .a:last-child [data-edpick]'); await sleep(600); step('고른 것만 지움', (await find('시험빵집')).length === 1, await last());
  const k = (await txs()).length; await chat('마카롱 9,900원으로 고쳐줘'); step('없는 기록이면 새로 적지 않음', (await txs()).length === k && /못 찾았어요/.test(await last()), await last());
  await chat('예산 200만원으로 바꿔줘'); step('기록이 아닌 것도 새로 적지 않음', (await txs()).length === k, await last());
  // 말풍선의 질문이 대화창에서도 이어진다
  await page.keyboard.press('Escape'); await sleep(700); const bub = await ev(() => document.querySelector('#bzAsk .ba-q b')?.innerText || '');
  await page.click('#bzTile'); await sleep(900); await shot('edit-4-ask'); const inq = () => ev(() => document.querySelector('.bsheet .inchat .ba-q b')?.innerText || '');
  const q1 = await inq(); step('버저를 누르면 말풍선과 같은 질문이 대화창에', !!q1 && q1 === bub, [bub, q1]);
  await page.click('.bsheet .inchat [data-bask=yes]'); await sleep(700); await shot('edit-5-asked');
  step('대화창에서 답하면 문답이 남고 그 질문은 끝', await inq() !== q1 && (await ev(() => document.querySelector('.bchat')?.innerText || '')).includes(q1), [q1, await inq()]);
  await chat('이번 달 카페 얼마 썼어?'); step('내가 물으면 대답이 먼저, 질문은 한 줄로', !(await inq()), await inq());
  const wide = await ev(() => document.documentElement.scrollWidth > innerWidth); step('넘침 없음', !wide, wide);
  await page.keyboard.press('Escape'); await sleep(500); return page;
};
