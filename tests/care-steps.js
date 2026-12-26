/* 챙길 날(v143): 달력의 노란 칸 = 생일·기념일·명절·목표·월급·세금, 노란 점선 = 나갈 돈. 많이 쓴 날은 칠하지 않음 */
module.exports = async (page, shot, step, sleep, reload) => {
  const ev = (f, a) => page.evaluate(f, a), rl = async () => { if (reload) page = await reload(); else { await page.reload(); await sleep(1800); } };
  const next = await ev(() => { // 다음 달 가운데에 챙길 날을, 이번 달에는 큰 지출 하루를 넣는다
    const S = JSON.parse(localStorage.getItem('ggb.v1')), p = (n) => String(n).padStart(2, '0'), n = new Date(); n.setDate(1); n.setMonth(n.getMonth() + 1);
    const ym = `${n.getFullYear()}-${p(n.getMonth() + 1)}`, last = new Date(n - 864e5), pd = `${last.getFullYear()}-${p(last.getMonth() + 1)}-${p(last.getDate())}`;
    S.events = [{ id: 'cw', title: '결혼기념일', date: '2020' + ym.slice(4) + '-09', kind: 'anniv', yearly: true, amt: 0, updated: 1 }, { id: 'cd', title: '지운 날', date: ym + '-08', kind: 'trip', amt: 0, deleted: true, updated: 1 }];
    S.goals = [{ id: 'cg', name: '제주 여행', target: 1e6, saved: 0, date: ym + '-17' }];
    S.payday = 20; S.paydayShift = false; S.monthBase = 'cal';
    S.recur = [{ id: 'cr1', rule: { freq: 'm', day: 5 }, last: pd, tpl: { t: 'spend', amt: 700000, merchant: '월세', cat: 'house' } }, { id: 'cr2', rule: { freq: 'm', day: 9 }, last: pd, tpl: { t: 'spend', amt: 17000, merchant: '넷플릭스', cat: 'sub' } }];
    S.loans = [{ id: 'cl', name: '전세대출', kind: 'jeonse', bal: 5e7, rate: 4, months: 24, method: 'bullet', day: 28, owner: 'me', last: pd }];
    localStorage.setItem('ggb.v1', JSON.stringify(S)); return ym;
  });
  await rl();
  const cells = () => ev(() => Object.fromEntries([...document.querySelectorAll('.bcal2 .c.care')].map((c) => [c.dataset.calday, c.querySelector('u').innerText])));
  const tinted = await ev(() => [...document.querySelectorAll('.bcal2 .c:not(.care):not(.e)')].filter((c) => { const v = getComputedStyle(c).backgroundColor.match(/\d+/g).map(Number); return Math.max(...v.slice(0, 3)) - Math.min(...v.slice(0, 3)) > 15; }).length);
  const nx = await ev(() => document.querySelector('.nxt[data-calday]')?.innerText || '');
  step('달력 아래 가장 먼저 올 챙길 날 한 줄', /일 뒤|오늘/.test(nx), nx);
  step('많이 쓴 날은 칠하지 않음', tinted === 0, tinted);
  await ev(() => document.querySelector('.bcal2 [data-act="ym+1"]').click()); await sleep(700); await shot('care-cal');
  const c = await cells(), want = { '09': '기념일', 17: '목표', 20: '월급' };
  step('챙길 날이 노란 칸 + 이름', Object.entries(want).every(([d, t]) => c[`${next}-${d}`] === t), c);
  step('지운 날은 없음', !c[next + '-08'], c);
  step('나갈 돈(월세·대출)은 칸이 아니라 점선', !c[next + '-05'] && !c[next + '-28'] && await ev((ds) => ds.every((d) => document.querySelector(`[data-calday="${d}"] .pr`)), [next + '-05', next + '-28']), c);
  const over = await ev(() => [...document.querySelectorAll('.bcal2 .c.care')].filter((c) => { const u = c.querySelector('u'), p = c.querySelector('.pr'), s = c.querySelector('span').getBoundingClientRect(), r = u.getBoundingClientRect(); return u.scrollWidth > u.clientWidth + 1 || (p && r.bottom > p.getBoundingClientRect().top + 1) || r.top < s.bottom - 2; }).map((c) => c.dataset.calday));
  step('칸 안에서 글자가 안 겹침', !over.length, over);
  await page.click(`[data-calday="${next}-09"]`); await sleep(600); await shot('care-day');
  step('누르면 하루 영수증에 무슨 날인지', /결혼기념일/.test(await ev(() => document.querySelector('#sheet .rcpt').innerText)), 0);
  await page.click('#sheet [data-act="ev-new"]'); await sleep(600);
  step('챙길 날 적기 = 그 날짜로 열림', await ev(() => document.querySelector('#eDate')?.value) === next + '-09', 0);
  await page.fill('#eDate', next + '-11'); await page.fill('#eTitle', '엄마 생신'); await page.click('[data-evkind=birthday]'); await sleep(300); await page.click('[data-act="ev-save"]'); await sleep(700);
  step('적은 날이 달력에 노란 칸으로', (await cells())[next + '-11'] === '생일', await cells());
  // 새해·설날·어버이날·추석·크리스마스는 넣지 않아도 그 달에 나옴(1년 넘겨 보기)
  const seen = {}; for (let i = 0; i < 12; i++) { for (const [d, t] of Object.entries(await cells())) seen[t] = d; await ev(() => document.querySelector('.bcal2 [data-act="ym+1"]').click()); await sleep(250); }
  step('명절과 해마다 오는 날', ['설날', '어버이', '추석', '성탄절'].every((t) => seen[t]), seen);
  return page;
};
