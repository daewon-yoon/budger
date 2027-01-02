/* 처음 쓰는 사람 평가(27-01-02)에서 고친 다섯 가지: 첫 화면 단추, 안 되는 연결 숨기기, 1~2월 연말정산, 못 찾은 가게, 카드사별 카드.
   node tests/local-run.js first */
module.exports = async (p, shot, step, sleep, reload) => {
  const B = new URL(p.url()).origin, set = (o, cfg) => p.evaluate(([o, cfg]) => { localStorage.setItem('ggb.web', '1'); localStorage.setItem('ggb.v1', JSON.stringify({ onboarded: true, welcomed: true, me: { name: '지은', mode: 'solo' }, txs: [], ...o })); if (cfg) localStorage.setItem('ggb.cfg', JSON.stringify(cfg)); else localStorage.removeItem('ggb.cfg'); }, [o, cfg]);
  const S = () => p.evaluate(() => JSON.parse(localStorage.getItem('ggb.v1'))), txt = () => p.evaluate(() => document.querySelector('#sheet.on')?.innerText || ''), main = () => p.evaluate(() => document.querySelector('main').innerText);
  const say = async (t) => { const i = p.locator('#bIn:visible, #inTxt:visible').last(); await i.fill(t); await i.press('Enter'); await sleep(900); return p.evaluate(() => [...document.querySelectorAll('.bchat .a')].pop()?.innerText.replace(/\s+/g, ' ') || ''); };
  const at = (d) => p.clock.setFixedTime(new Date(d + 'T12:00:00+09:00')), tab = async (t) => { await p.locator(`[data-tab=${t}]:visible`).first().click(); await sleep(500); };

  // 1 첫 화면: 움직임이 도는 중에도 단추가 보이고 눌린다
  const q = await p.context().newPage(); await q.addInitScript(() => localStorage.clear()); await q.goto(B + '/landing.html'); await q.waitForTimeout(1200);
  const op = await q.evaluate(() => ['#cta', '.web'].map((s) => +getComputedStyle(document.querySelector(s)).opacity));
  const top = await q.evaluate(() => ['#cta', 'a.web'].map((s) => { const r = document.querySelector(s).getBoundingClientRect(); return document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)?.closest(s) != null; }));
  await q.screenshot({ path: require('path').join(__dirname, '..', 'out', 'local-first-landing.png') }); await q.close();
  step('첫 화면 단추가 1초 안에 보인다', op.every((x) => x > 0.9), op); step('움직이는 중에도 단추가 눌린다', top.every(Boolean), top);

  // 2 서버 키가 없으면 은행·카드 연결을 안 보여 준다
  await set({}); await reload(); await tab('fin'); let t = await main();
  step('꺼진 연결 숨김(재무)', !/은행·카드 연결/.test(t) && /캡처로 채우기/.test(t), t); await shot('first-fin');
  await tab('book'); await p.locator('[data-act=fill-more]').click(); await sleep(500); t = await txt(); step('꺼진 연결 숨김(다른 방법)', !/은행·카드 연결/.test(t) && /내역 파일/.test(t), t);
  await set({}, { supabaseUrl: 'https://x.invalid', supabaseAnonKey: 'x', codef: true }); await reload(); await tab('fin'); t = await main(); step('켜진 연결은 보임', /은행·카드 연결/.test(t), t);

  // 3 연말정산: 1~2월과 3월 10일까지는 지난해 돈으로
  const pay = (y) => ({ id: 'm' + y, t: 'spend', amt: 2000000, date: `${y}-${y === 2027 ? '01-02' : '06-10'}`, time: '10:00', merchant: '병원', cat: 'health', acc: 'a_card', status: 'confirmed', share: 'full', created: 1, updated: 1 });
  for (const d of ['2026-12-31', '2027-01-02', '2027-02-10', '2027-03-10']) {
    await at(d); await set({ tax: { gross: 40000000, children: 0, ans: { gross: true } }, txs: [pay(2026), pay(2027)] }); await reload(); await tab('fin'); await p.locator('[data-act=stl-open], [data-say*="연말정산"]').first().click().catch(() => {}); await sleep(900);
    t = await txt(); const more = p.locator('#sheet [data-act=stl-open]').first(); if (await more.count()) { await more.click(); await sleep(500); t = await txt(); }
    step(`연말정산 열림 ${d}`, /2026년 귀속/.test(t) && !/반영되지/.test(t), t); if (d === '2027-01-02') { step('1월엔 지난해라고 말함', /지난해/.test(t) && !/올해/.test(t), t); const all = await p.evaluate(() => document.querySelector('#sheet').textContent); step('지난해 병원비만 셈', /병원·약국 200만/.test(all), all.slice(0, 600)); await shot('first-tax'); }
  }
  await at('2027-03-11'); await set({ tax: { gross: 40000000, children: 0, ans: { gross: true } } }); await reload(); t = await say('연말정산 얼마나 받을까?'); step('3월 11일부터는 새해 기준을 기다림', /2027년 공제 기준/.test(t), t);

  // 4 못 찾은 가게·오늘
  await at('2027-01-02'); await set({ txs: [{ ...pay(2026), id: 'd', date: '2026-12-20', amt: 70000, merchant: '이마트', cat: 'groc' }] }); await reload(); await say('메가커피 2천원'); await say('어제 김밥 4000');
  for (const [s, yes, no] of [['쿠팡에서 얼마 썼어?', /'쿠팡'으로 찾은 기록은 없어요.*1월 전체는 6,000원/], ['커피에 얼마 썼어?', /1월 카페에 2,000원/], ['오늘 얼마 썼어?', /오늘 전체 2,000원/, /예산|몫/], ['어제 얼마 썼어?', /어제 전체 4,000원/], ['이번 달 얼마 썼어?', /1월 전체 6,000원/], ['12월에 얼마 썼어?', /12월 전체 70,000원/], ['이마트 얼마 썼어?', /1월에 이마트에서 쓴 기록은 없어요/], ['지난달 이마트 얼마', /이마트에서 70,000원/]]) { const a = await say(s); step(`묻기 ${s}`, yes.test(a) && !(no && no.test(a)), a); }
  await shot('first-ask');

  // 5 카드사별 카드
  const sms = { sh: '[Web발신]\n신한카드(1234)승인 홍*동 15,800원(일시불)01/02 10:31 올리브영강남 누적215,800원', kb: '[Web발신]\n[KB국민카드]홍*동님 5678승인 32,000원 일시불 01/01 19:22 교촌치킨 누적 532,000원', ss: '[Web발신]\n삼성카드 9012 승인 홍*동 45,000원 일시불 01/02 11:10 무신사', sh2: '[Web발신]\n신한카드(1234)승인 홍*동 4,500원(일시불)01/02 11:40 스타벅스 누적220,300원' };
  const by = async () => { const s = await S(); return s.txs.filter((x) => !x.deleted).map((x) => `${x.merchant}:${s.accs.find((a) => a.id === x.acc)?.name}`).sort().join(' '); };
  await set({}); await reload(); for (const k of ['sh', 'kb', 'ss', 'sh2']) await say(sms[k]);
  let r = await by(), s = await S(); step('문자마다 그 카드사 카드로', r === '교촌치킨:KB국민카드 무신사:삼성카드 스타벅스:신한카드 올리브영강남:신한카드', r); step('카드는 석 장, 빈 기본 카드 없음', s.accs.filter((a) => a.kind === 'card').map((a) => a.name).join() === '신한카드,KB국민카드,삼성카드', s.accs); step('누적도 카드마다', Object.values(s.cum || {}).every((c) => s.accs.find((a) => a.id === c.acc)?.name.includes(c.iss.slice(-2))), s.cum);
  await reload(); await tab('fin'); await shot('first-cards');
  await set({}); await reload(); await say('김밥 4000'); await say(sms.sh); r = await by(); step('손으로 적은 기본 카드는 그대로 두고 새 카드', r === '김밥:내 신용카드 올리브영강남:신한카드', r);
  const d0 = (await S()).accs; await set({ accs: d0.filter((a) => a.name !== '신한카드').map((a) => a.id === 'a_card' ? { ...a, name: '생활비 카드' } : a), txs: [{ ...pay(2026), id: 'o', issuer: '신한' }] }); await reload(); await say(sms.sh); r = await by(); step('이름 정한 카드에 신한 기록이 있으면 그 카드로', /올리브영강남:생활비 카드/.test(r), r);
  await set({ accs: d0.filter((a) => a.name !== '신한카드').map((a) => a.id === 'a_card' ? { ...a, name: '신한 Mr.Life' } : a) }); await reload(); await say(sms.sh); r = await by(); step('신한 카드가 이미 있으면 새로 안 만듦', r === '올리브영강남:신한 Mr.Life', r);
  await set({}); await reload(); await say('[Web발신]\n[신한은행] 01/02 10:10 출금 50,000원 홍길동 잔액 300,000원'); s = await S(); step('통장 출금은 카드를 안 만듦', s.accs.filter((a) => a.kind === 'card').map((a) => a.name).join() === '내 신용카드', s.accs);
  await p.clock.setFixedTime(new Date()); return p;
};
