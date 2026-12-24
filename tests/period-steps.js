/* 첫 화면 쓴 돈 = 달력 합계 = 전체 기록 합계 (12-24 시안 1): 월급날 기간·짝꿍이 쓴 우리 몫·우리 장부·지난 기간 넘기기·앞으로 나갈 돈 */
module.exports = async function periodSteps(page, shot, step, sleep, reload) {
  const ev = (f, a) => page.evaluate(f, a), keep = await ev(() => localStorage.getItem('ggb.v1'));
  const seed = async (pd, couple) => { await ev(([pd, couple]) => {
    const S = JSON.parse(localStorage.getItem('ggb.v1')), d0 = new Date(), ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, day = (n) => ymd(new Date(d0.getFullYear(), d0.getMonth(), d0.getDate() + n));
    const base = { t: 'spend', time: '12:00', cat: 'food', acc: 'a_card', memo: '', forUs: false, share: 'full', status: 'confirmed', src: 'sms', source: 'sms', created: 1, updated: 1 };
    S.txs = []; for (let i = -75; i <= 12; i++) S.txs.push({ ...base, id: 'pp' + i, amt: 1000 * (100 + i), merchant: '샘플' + i, date: day(i), forUs: i % 5 === 0 });
    S.txs.push({ ...base, id: 'ppr', t: 'refund', cat: 'refund', amt: 3000, merchant: '환불', date: day(-1) }, { ...base, id: 'ppi', t: 'in', cat: 'salary', amt: 2e6, merchant: '회사', date: day(-40) });
    S.ptx = {}; for (const [i, u] of [[-1, 1], [-2, 0], [-20, 1], [-34, 1], [3, 1]]) S.ptx['q' + i] = { ...base, id: 'q' + i, partner: true, amt: 20000, merchant: '짝꿍가게', date: day(i), forUs: !!u };
    S.me.mode = couple ? 'couple' : 'solo'; S.pprof = { name: '하나' }; S.recur = []; S.loans = []; S.budget = 0; S.baselineOff = true; S.payday = pd; S.monthBase = pd ? 'pay' : 'cal'; S.paydayShift = false; S.flowV = 9; S.quietOk = {};
    localStorage.setItem('ggb.v1', JSON.stringify(S)); }, [pd, couple]); const n = await reload(); if (n) page = n; };
  const num = (t) => +String(t || '').replace(/[^\d.]/g, '') * (/만/.test(t) ? 1e4 : 1);
  const read = () => ev(() => ({ v: +document.querySelector('.bbig .n').dataset.v, cap: document.querySelector('.bbig .cap').innerText, sub: document.querySelector('.bbig .s').innerText, name: document.querySelector('.bcal-h b').innerText, head: document.querySelector('.bcal-h .num').innerText, you: document.querySelector('.bcal-h small')?.innerText || '', yo: document.querySelectorAll('.bcal2 .c .yo').length,
    cells: [...document.querySelectorAll('.bcal2 .c:not(.e)')].map((c) => ({ d: c.dataset.calday, v: +((c.getAttribute('aria-label').match(/ (-?[\d,]+)원/) || [])[1] || '0').replace(/,/g, ''), f: /나갈 돈/.test(c.getAttribute('aria-label')), o: c.scrollWidth > c.clientWidth })), wide: document.documentElement.scrollWidth > innerWidth }));
  const sum = (r) => r.cells.filter((c) => !c.f).reduce((a, c) => a + c.v, 0), near = (a, b) => Math.abs(a - b) <= Math.max(600, b * 0.006);
  for (const [pd, couple] of [[0, false], [0, true], [10, true], [25, true], [31, false]]) {
    await seed(pd, couple); const r = await read(), L = `월급날 ${pd || '없음'} · ${couple ? '둘' : '혼자'}`; await shot(`period-${pd}-${couple ? 2 : 1}`);
    step(`${L}: 쓴 돈 = 칸 합계 = 머리 합계`, r.v > 0 && r.v === sum(r) && near(num(r.head), r.v) && !r.wide, { v: r.v, s: sum(r), h: r.head, n: r.name });
    step(`${L}: 짝꿍 우리 몫 표시`, couple ? /하나 .*포함/.test(r.you) && r.yo >= 1 : !r.you && !r.yo, [r.you, r.yo]);
    const fut = +((r.sub.match(/앞으로 ([\d,.]+만?)/) || [])[1] ? num(r.sub.match(/앞으로 ([\d,.]+만?)/)[1]) : 0), fs = r.cells.filter((c) => c.f).reduce((a, c) => a + c.v, 0);
    step(`${L}: '앞으로 예정' = 점선 칸 합계`, near(fut, fs), { fut, fs });
    // 넘기기: 기간이 빈틈·겹침 없이 이어지고, 돌아오면 처음 그대로. '지난달' 줄 = 넘겨 본 달력 합계
    const days = [r.cells.map((c) => c.d)]; let prev = null;
    for (let i = 0; i < 2; i++) { await page.click('.bcal-h [data-act="ym-1"]'); await sleep(350); const q = await read(); if (!i) prev = q; days.unshift(q.cells.map((c) => c.d)); }
    const flat = days.flat(), ok = flat.every((d, i) => !i || (new Date(d) - new Date(flat[i - 1])) === 864e5);
    const pl = num((r.sub.match(/은 ([\d,.]+만?)/) || [])[1]);
    step(`${L}: 이전 기간이 이어지고 지난달 줄과 같음`, ok && near(sum(prev), num(prev.head)) && near(pl, sum(prev)), { ok, pl, s: sum(prev), names: prev.name });
    for (let i = 0; i < 2; i++) { await page.click('.bcal-h [data-act="ym+1"]'); await sleep(350); }
    const back = await read(); step(`${L}: 돌아오면 그대로`, back.name === r.name && back.head === r.head, [r.name, back.name]);
    await page.click('.bcal2 [data-act=srch]'); await sleep(700); const lh = await ev(() => document.querySelector('.blist .bcal-h').innerText); if (pd === 10) await shot('period-list');
    step(`${L}: 전체 기록 머리도 같음`, lh.includes(r.head) && lh.includes(r.name), lh); await page.click('.blist [data-act=srch]'); await sleep(500);
    if (couple) {
      const yd = await ev(() => document.querySelector('.bcal2 .c .yo').closest('.c').dataset.calday), cv = r.cells.find((c) => c.d === yd).v; await page.click(`[data-calday="${yd}"]`); await sleep(700); if (pd === 10) await shot('period-day');
      const rc = await ev(() => ({ t: document.querySelector('.rcpt .tt').innerText, p: !!document.querySelector('.rcpt [data-partner]') })); step(`${L}: 하루 영수증 = 칸, 짝꿍 줄 보임`, num(rc.t) === cv && rc.p, [rc, cv]); await page.keyboard.press('Escape'); await sleep(600);
      await page.click('[data-act=lscope]'); await sleep(500); const u = await read(); if (pd === 10) await shot('period-us'); step(`${L}: 우리 장부도 쓴 돈 = 칸 합계`, u.v > 0 && u.v === sum(u) && u.v < r.v && /하나/.test(u.sub), { v: u.v, s: sum(u), c: u.cap, sub: u.sub }); await page.click('[data-act=lscope]'); await sleep(300);
    }
  }
  // 한 달 기준(설정): 월급날을 알아도 고르기 전엔 1일~말일. 고르면 쓴 돈·달력이 같이 바뀌고, 1일로 되돌려도 월급날은 남음
  const base = () => ev(() => { const s = JSON.parse(localStorage.getItem('ggb.v1')); return [s.monthBase, s.payday]; }), days = (r) => [r.cells[0].d.slice(8), r.cells.length];
  const mLen = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate(), isCal = (r) => r.cells[0].d.endsWith('-01') && r.cells.length === mLen && r.v === sum(r) && /^\d+월 쓴 돈/.test(r.cap);
  const act = async (a) => { await ev((a) => { const b = document.createElement('button'); b.dataset.act = a; b.style.display = 'none'; document.body.append(b); b.click(); b.remove(); }, a); await sleep(700); };
  const pday = (new Date().getDate() + 8) % 27 + 2; await seed(pday, false); await ev(() => { const s = JSON.parse(localStorage.getItem('ggb.v1')); delete s.monthBase; localStorage.setItem('ggb.v1', JSON.stringify(s)); }); { const n = await reload(); if (n) page = n; }
  let r = await read(); step('월급날이 있던 폰도 고르기 전엔 1일~말일', isCal(r), [r.cap, r.name, days(r)]);
  await act('payday'); await shot('period-set-cal'); step('기준 고르기: 기본은 1일부터, 날짜 칸은 숨음', await ev(() => document.querySelector('#mbSeg [data-base=cal]').getAttribute('aria-pressed') === 'true' && !document.querySelector('#pdDay').offsetParent));
  await page.click('#mbSeg [data-base=pay]'); await page.click('#pdShift'); await sleep(400); await shot('period-set-pay'); step('앞 영업일 스위치가 보임', await ev(() => { const r = document.querySelector('#pdShift .sw').getBoundingClientRect(); return r.width >= 44 && r.height >= 26; })); await page.click('#pdShift'); step('월급날부터를 고르면 전에 적은 날이 그대로', (await page.inputValue('#pdDay')) === String(pday));
  await page.fill('#pdDay', ''); await page.click('[data-act=payday-save]'); await sleep(300); step('날짜가 비면 저장하지 않고 물음', await ev(() => !!document.querySelector('#pdDay')?.offsetParent));
  await page.fill('#pdDay', String(pday)); await page.click('[data-act=payday-save]'); await sleep(700); r = await read(); step('월급날 기준: 쓴 돈·달력이 같이 월급날부터', +r.cells[0].d.slice(8) === pday && r.v === sum(r) && /부터 쓴 돈/.test(r.cap), [r.cap, r.name, days(r)]);
  await act('payday'); await page.click('#mbSeg [data-base=cal]'); await page.click('[data-act=payday-save]'); await sleep(700); r = await read(); const kb = await base(); step('1일로 되돌리면 달력 달, 월급날은 기억', isCal(r) && kb[0] === 'cal' && kb[1] === pday, [r.name, kb]);
  await seed(0, false); await act('payday'); await page.click('#mbSeg [data-base=pay]'); const want = new Date(Date.now() - 40 * 864e5).getDate(); step('월급 기록이 있으면 월급날을 미리 채움', +(await page.inputValue('#pdDay')) === want, want); await page.keyboard.press('Escape'); await sleep(500);
  await ev((k) => localStorage.setItem('ggb.v1', k), keep); return (await reload()) || page;
};
