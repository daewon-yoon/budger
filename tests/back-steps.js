/* 되살린 기능 셋(12-24): 케어 주간·몸 리듬 오늘, 전체 기록 거르기, DSR (합성 데이터만) */
module.exports = async (page, shot, step, sleep, reload) => {
  const ev = (f, a) => page.evaluate(f, a), keep = await ev(() => localStorage.getItem('ggb.v1'));
  const day = (n) => ev((n) => { const d = new Date(), p = (x) => String(x).padStart(2, '0'); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; }, n);
  const set = async (o) => { await ev((o) => { const S = JSON.parse(localStorage.getItem('ggb.v1')); localStorage.setItem('ggb.v1', JSON.stringify({ ...S, ...o })); }, o); await reload(); };
  const txt = (s) => ev((s) => [...document.querySelectorAll(s)].map((e) => e.innerText.replace(/\s+/g, ' ')).join(' | '), s);
  const press = async (o) => { await ev((o) => { const b = document.createElement('button'); Object.assign(b.dataset, o); document.body.append(b); b.click(); b.remove(); }, o); await sleep(700); };
  const T = await day(0), tx = (id, o) => ({ id, t: 'spend', time: '09:00', acc: 'a_card', cat: 'food', merchant: id, memo: '', forUs: false, share: 'full', status: 'confirmed', src: 'sms', source: 'sms', created: 1, updated: 1, date: T, ...o });
  const accs = [{ id: 'a_bank', name: '시험통장', kind: 'bank', owner: 'me', init: 0 }, { id: 'a_card', name: '시험카드', kind: 'card', owner: 'me', init: 0 }, { id: 'a_loc', name: '시험페이', kind: 'local', owner: 'me', init: 0 }];
  const txs = [tx('내점심', { amt: 9000 }), tx('우리장보기', { amt: 40000, forUs: true }), tx('시험월급', { t: 'in', acc: 'a_bank', cat: 'salary', amt: 2000000 }), tx('시험이체', { t: 'xfer', acc: 'a_bank', to: 'a_loc', amt: 50000 }), tx('시장', { acc: 'a_loc', amt: 7000 })];
  const base = { accs, txs, ptx: { q1: tx('짝꿍마트', { id: 'q1', partner: true, amt: 30000, forUs: true }) }, me: { name: '테스트', mode: 'couple', sex: 'f' }, payday: null, recur: [], loans: [], budget: 0, tax: { gross: 0, children: 0 }, cycle: { on: false, starts: [], len: 28, plen: 5 } };

  await set({ ...base, pprof: { name: '하나', care: { from: await day(-1), to: await day(6) } } });
  step('케어 주간이 상대 장부에 보임', /하나님 컨디션 케어 주간/.test(await txt('.body-r')) && !/생리/.test(await txt('.body-r')), await txt('.body-r')); await page.evaluate((s) => document.querySelector(s).scrollIntoView({ block: 'center' }), '.body-r'); await sleep(400); await shot('back-care');
  await set({ pprof: { name: '하나', care: { from: await day(2), to: await day(9) } } }); step('케어 주간이 아니면 안 보임', !(await txt('.body-r')), await txt('.body-r'));
  await set({ pprof: { name: '하나', care: null }, cycle: { on: true, starts: [await day(-25)], len: 28, plen: 5 } });
  step('내 몸 리듬 오늘: 며칠째·다음 생리·PMS', /26일차 · 다음 생리/.test(await txt('.body-r')) && /D-3/.test(await txt('.body-r')) && /PMS/.test(await txt('.body-r')), await txt('.body-r')); await page.evaluate((s) => document.querySelector(s).scrollIntoView({ block: 'center' }), '.body-r'); await sleep(400); await shot('back-rhythm');
  await page.click('.body-r'); await sleep(700); step('누르면 몸 리듬 열림', /몸 리듬 가계부/.test(await txt('#sheetTitle')), 0);
  const care = () => ev(() => { const p = JSON.parse(localStorage.getItem('ggb.v1')); return p.cycle.shareCare; });
  await page.click('[data-act=cy-care]'); await sleep(500); step('신호 스위치 켜짐', await care() === true, 0); await page.keyboard.press('Escape'); await sleep(500);
  await set({ cycle: { on: false, starts: [], len: 28, plen: 5 } }); step('몸 리듬을 끄면 안 보임', !(await txt('.body-r')), 0);

  await page.click('.bcal2 [data-act=srch]'); await sleep(800); const chips = await txt('.bf .chip'), list = () => txt('.blist .tl');
  step('있는 종류만 단추로', chips.includes('지출') && chips.includes('입금') && chips.includes('이체') && chips.includes('지역화폐') && !/출금|환불/.test(chips), chips); await page.evaluate((s) => document.querySelector(s).scrollIntoView({ block: 'center' }), '.bf'); await sleep(400); await shot('back-filter0');
  const tap = async (g, k) => { await page.click(`[data-bf=${g}][data-k=${k}]`); await sleep(400); };
  await tap('who', 'you'); let l = await list(); step('짝꿍이 낸 것만', /짝꿍마트/.test(l) && !/내점심|우리장보기/.test(l), l);
  await tap('who', 'us'); l = await list(); step('우리 것만', /짝꿍마트/.test(l) && /우리장보기/.test(l) && !/내점심/.test(l), l);
  await tap('kind', 'spend'); step('두 가지를 겹쳐 거름 + 합계', /2건 · 쓴 돈 70,000원/.test(await txt('.bf-n')), await txt('.bf-n')); await shot('back-filter');
  await tap('who', 'us'); await tap('kind', 'local'); l = await list(); step('지역화폐만', /시장/.test(l) && !/내점심|짝꿍마트/.test(l), l);
  await tap('kind', 'in'); step('입금만', /1건 · 들어온 돈 2,000,000원/.test(await txt('.bf-n')), await txt('.bf-n'));
  await page.fill('#q', '점심'); await sleep(400); step('찾기와 함께 걸리고, 없으면 그렇게 말함', /고른 조건에 맞는/.test(await list()), await list()); await page.fill('#q', ''); await sleep(300);
  await tap('kind', 'in'); l = await list(); step('다시 누르면 풀림', /내점심/.test(l) && !(await txt('.bf-n')), l);
  await tap('kind', 'in'); await page.click('.blist [data-act=srch]'); await sleep(600); await page.click('.bcal2 [data-act=srch]'); await sleep(700); step('달력에 다녀오면 풀려 있음', !(await txt('.bf-n')), 0);
  step('화면이 옆으로 안 넘침', await ev(() => document.documentElement.scrollWidth <= innerWidth), 0);

  const loan = (o) => ({ id: 'l1', name: '시험대출', kind: 'other', bal: 12000000, rate: 0, months: 24, method: 'equal', day: 25, owner: 'me', share: 'private', acc: 'a_bank', last: T, ...o });
  await set({ loans: [loan(), loan({ id: 'l2', name: '우리대출', owner: 'us' })] }); await press({ tab: 'fin' });
  step('소득을 모르면 DSR 대신 물음', /DSR 총급여를 알려/.test(await txt('.fx-list')) && !/%/.test(await txt('[data-act=gross-edit] em')), await txt('.fx-list'));
  await set({ tax: { gross: 60000000, children: 0 } }); await press({ tab: 'fin' }); step('재무 빚에 DSR', /DSR 1년에 600만.*약 10%/.test(await txt('.fx-list')), await txt('.fx-list'));
  await page.evaluate((s) => document.querySelector(s).scrollIntoView({ block: 'center' }), '[data-act=dsr]'); await sleep(400); await shot('back-dsr0'); await page.click('[data-act=dsr]'); await sleep(800); const d = await txt('.bsheet, #sheet'); step('누르면 계산 근거', /6,000,000원/.test(d) && /은행 40%/.test(d) && /1억 원 이하/.test(d) && /우리 대출은 뺐어요/.test(d), d); await shot('back-dsr');
  await ev((k) => localStorage.setItem('ggb.v1', k), keep); return (await reload()) || page;
};
