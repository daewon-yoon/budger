/* 몸 리듬(v131): 시작·끝 한 번에, 달력, 하루 기록, 늦음, 말로 기록·되돌리기, 밖으로 안 나감 (합성 데이터만) */
module.exports = async (page, shot, step, sleep, reload) => {
  const ev = (f, a) => page.evaluate(f, a), keep = await ev(() => localStorage.getItem('ggb.v1'));
  const day = (n) => ev((n) => { const d = new Date(), p = (x) => String(x).padStart(2, '0'); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; }, n);
  const get = () => ev(() => JSON.parse(localStorage.getItem('ggb.v1')));
  const set = async (o) => { await ev((o) => { const S = JSON.parse(localStorage.getItem('ggb.v1')); localStorage.setItem('ggb.v1', JSON.stringify({ ...S, ...o })); }, o); await reload(); };
  const txt = (s) => ev((s) => [...document.querySelectorAll(s)].map((e) => e.innerText.replace(/\s+/g, ' ')).join(' | '), s);
  const press = async (o) => { await ev((o) => { const b = document.createElement('button'); Object.assign(b.dataset, o); document.body.append(b); b.click(); b.remove(); }, o); await sleep(700); };
  const tap = async (s) => { await page.click(s); await sleep(500); }, esc = async () => { await page.keyboard.press('Escape'); await sleep(500); };
  const T = await day(0), me = { name: '테스트', mode: 'solo', sex: 'f' }, cy = (o) => ({ on: true, starts: [], len: 28, plen: 5, shareCare: false, ...o });
  const sent = []; page.on('request', (r) => { if (r.method() === 'POST') sent.push(r.url() + ' ' + (r.postData() || '')); });

  await set({ me, cycle: cy(), chat: [], txs: (await get()).txs });
  step('시작일을 모르면 장부에서 물음', /마지막 생리는 언제/.test(await txt('.body-r')), await txt('.body-r'));
  await tap('.body-r'); step('빈 화면은 날짜 하나만 물음', /마지막 생리는 언제/.test(await txt('.cy-hero')) && !/내 주기/.test(await txt('#sheet')), 0); await shot('cycle-empty');
  const yd = await day(-1); if (yd.slice(0, 7) !== T.slice(0, 7)) await tap('[data-act=cy-prev]'); await tap(`[data-cyday="${yd}"]`);
  step('날을 고르면 큰 단추가 그날로', /시작했어요/.test(await txt('.cy-go')) && !/오늘/.test(await txt('.cy-go')), await txt('.cy-go')); await tap('.cy-go');
  step('시작일 기록 → 생리 2일째', /생리 2일째/.test(await txt('.cy-hero')) && /기본 주기/.test(await txt('.cy-nums')), await txt('.cy-hero'));

  const past = []; for (const n of [-142, -113, -86, -57, -28]) past.push(await day(n));
  const ends = {}; for (const [k, n] of [[-142, -138], [-113, -109], [-86, -81], [-57, -53], [-28, -24]]) ends[await day(k)] = await day(n);
  await set({ cycle: cy({ starts: [...past, await day(-2)], ends, log: { [await day(-28)]: { p: 2, s: ['head'] }, [await day(-27)]: { s: ['head', 'back'] } } }) });
  step('생리 중이면 장부에서 끝났어요 단추', /생리 3일째/.test(await txt('.body-r')) && /끝났어요/.test(await txt('.body-r')), await txt('.body-r'));
  await page.evaluate(() => document.querySelector('.body-r').scrollIntoView({ block: 'center' })); await sleep(300); await shot('cycle-book');
  await tap('.body-r [data-act=cycle]'); await shot('cycle-top'); step('생리 중엔 오늘 양·통증이 맨 위에, 아래엔 겹치지 않음', await ev(() => document.querySelectorAll('.cy-q [data-cylog]').length === 7 && document.querySelectorAll('.cy-day [data-cylog^=f]').length === 0), 0); await tap(`[data-cyday="${T}"]`);
  await tap('[data-cylog="f:2"]'); await tap('[data-cylog="p:0"]'); await tap('[data-act=cy-more]'); await tap('[data-cylog="s:head"]'); await tap('[data-cylog="s:tired"]'); await page.fill('#cyMemo', '시험메모'); await page.press('#cyMemo', 'Tab'); await sleep(400);
  let l = (await get()).cycle.log[T]; step('양·통증 없음·몸 여러 개·메모 저장', l.f === 2 && l.p === 0 && l.s.join() === 'head,tired' && l.n === '시험메모', l);
  await page.evaluate(() => document.querySelector('.cy-day').scrollIntoView({ block: 'start' })); await sleep(3200); await shot('cycle-day');
  await tap('[data-cylog="f:2"]'); l = (await get()).cycle.log[T]; step('또 누르면 지움', !('f' in l), l);
  await page.evaluate(() => document.querySelector('.cy-nums').scrollIntoView({ block: 'start' })); await sleep(300); await shot('cycle-report');
  step('내 주기: 막대 다섯·평균·자주 적은 것', await ev(() => document.querySelectorAll('.cy-bars > div').length) === 5 && /평균 주기 28일/.test(await txt('.cy-nums')) && /두통 3번/.test(await txt('#cySheet')), await txt('#cySheet'));
  await page.evaluate(() => { document.querySelector('#sheetBody').scrollTop = 0; }); await tap('.cy-go'); step('오늘 끝났어요 → 3일', (await get()).cycle.ends[await day(-2)] === T && /3일 했어요/.test(await txt('#toast')), await txt('#toast'));
  await tap('#undo'); step('되돌리기', !(await get()).cycle.ends[await day(-2)] && /끝났어요/.test(await txt('.cy-go')), 0);
  await tap('[data-act=cy-next]'); step('다음 달에 예상 표시', await ev(() => document.querySelectorAll('.cy-g .pred').length >= 3 && document.querySelectorAll('.cy-g .fert').length >= 3), 0); await shot('cycle-next');
  await ev(() => [...document.querySelectorAll('.cy-g .pred')].pop().click()); await sleep(400); step('앞날은 적을 수 없음', /아직 오지 않은 날/.test(await txt('.cy-day')) && !(await txt('.cy-two')), await txt('.cy-day'));
  step('화면이 옆으로 안 넘침', await ev(() => { const b = document.querySelector('#sheetBody'); return b.scrollWidth <= b.clientWidth + 1; }), 0); await esc();

  await set({ cycle: cy({ starts: [await day(-26)] }) }); step('이틀 전이면 장부에서 바로 시작했어요', /D-2/.test(await txt('.body-r')) && /시작했어요/.test(await txt('.body-r .btn')), await txt('.body-r'));
  await tap('.body-r [data-act=cycle]'); step('안드로이드 앱이 아니면 알림은 안 된다고 말함', /안드로이드 앱에서만/.test(await txt('#cySheet')) && !(await txt('[data-act=cy-rem]')), 0); await esc();
  await page.addInitScript(() => { window.BudgerNative = { remind: (j) => { window.__rem = JSON.parse(j); }, notiPostOn: () => !!window.__ok, askNotiPost: () => { window.__asked = 1; window.__ok = 1; setTimeout(() => window.dispatchEvent(new Event('budger-native')), 50); } }; }); await reload();
  await tap('.body-r [data-act=cycle]'); await tap('[data-act=cy-rem][data-n="1"]'); await tap('[data-act=cy-rem][data-n="0"]'); let rm = await ev(() => window.__rem);
  step('알림 고르면 앱에 날짜 둘, 아침 9시, 말에 생리 없음', rm.length === 2 && rm.every((x) => new Date(x.at).getHours() === 9 && !/생리/.test(x.t + x.s)) && /다음 알림/.test(await txt('#cySheet')) && await ev(() => window.__asked), rm);
  await page.evaluate(() => document.querySelector('[data-act=cy-rem]').scrollIntoView({ block: 'center' })); await sleep(300); await shot('cycle-rem'); await tap('[data-act=cy-on]'); step('몸 리듬을 끄면 알림도 비움', (await ev(() => window.__rem)).length === 0, 0); await esc();
  await page.addInitScript(() => { delete window.BudgerNative; });
  await set({ cycle: cy({ starts: [await day(-60), await day(-32)] }) });
  step('예정일이 지나면 며칠 지났는지 말함', /예정일이 4일 지났어요/.test(await txt('.body-r')), await txt('.body-r'));
  await tap('.body-r [data-act=cycle]'); await shot('cycle-late'); await esc(); await tap('.body-r [data-act=cy-start]'); step('장부에서 바로 시작했어요, 창은 안 열림', (await get()).cycle.starts.includes(T) && /생리 1일째/.test(await txt('.body-r')) && !(await ev(() => document.querySelector('#sheet').classList.contains('on'))), await txt('.body-r'));

  await set({ cycle: cy({ starts: [await day(-29)] }), chat: [] });
  const say = async (q) => { await page.fill('#inTxt', q); await page.press('#inTxt', 'Enter'); await sleep(900); const t = (await txt('.bsheet')); await shot('cycle-say'); await esc(); return t; };
  let r = await say('어제 생리 시작했어'); step('말로 시작 기록', (await get()).cycle.starts.includes(await day(-1)) && /생리 시작, 기록했어요/.test(r), r);
  await press({ act: 'badger' }).catch(() => {}); const id = (await get()).chat.filter((x) => x.kind === 'cycle').pop().id; await press({ cyundo: id }); step('말로 적은 것 되돌리기', !(await get()).cycle.starts.includes(await day(-1)), 0); await esc();
  r = await say('다음 생리 언제야?'); step('말로 물으면 답', /지났어요/.test(r) && /기본 주기 28일/.test(r), r);
  const n0 = (await get()).txs.length; await page.fill('#inTxt', '생리대 5,900'); await page.press('#inTxt', 'Enter'); await sleep(900); step('생리대는 쓴 돈으로', (await get()).txs.length === n0 + 1, 0); await esc();
  await set({ cycle: cy({ on: false }), chat: [] }); r = await say('오늘 생리 시작'); step('꺼져 있으면 적지 않고 말함', /꺼져 있어서 적지 않았어요/.test(r) && !(await get()).cycle.starts.length, r);
  step('몸 기록이 밖으로 안 나감', !sent.some((s) => /생리|시험메모|starts|head/.test(s)), sent.slice(0, 3));
  await ev((k) => localStorage.setItem('ggb.v1', k), keep); return (await reload()) || page;
};
