/* 처음 쓰는 사람 평가(27-01-02)의 나머지: 잘못 적히던 말과 헷갈리던 화면(v156).
   node tests/local-run.js words */
module.exports = async (p, shot, step, sleep, reload) => {
  const set = (o) => p.evaluate((o) => { localStorage.setItem('ggb.web', '1'); localStorage.removeItem('ggb.cfg'); localStorage.setItem('ggb.v1', JSON.stringify({ onboarded: true, welcomed: true, me: { name: '지은', mode: 'solo' }, txs: [], ...o })); }, o);
  const S = () => p.evaluate(() => JSON.parse(localStorage.getItem('ggb.v1'))), txt = () => p.evaluate(() => document.querySelector('#sheet.on')?.innerText || ''), main = () => p.evaluate(() => document.querySelector('main').innerText);
  const live = async () => (await S()).txs.filter((t) => !t.deleted), list = async () => (await live()).map((t) => `${t.t} ${t.merchant} ${t.amt} ${t.date.slice(5)} ${t.cat}`).sort().join(', ');
  const say = async (t) => { const i = p.locator('#bIn:visible, #inTxt:visible').last(); await i.fill(t); await i.press('Enter'); await sleep(700); return p.evaluate(() => document.querySelector('#toast')?.innerText.replace(/\s+/g, ' ') || ''); };
  const tab = async (t) => { await p.locator(`[data-tab=${t}]:visible`).first().click(); await sleep(500); }, fresh = async (o = {}) => { await set(o); await reload(); };
  await p.clock.setFixedTime(new Date('2027-01-02T12:00:00+09:00'));

  // 말
  for (const [q, want] of [['커피 4500 편의점 2300', 'spend 커피 4500 01-02 cafe, spend 편의점 2300 01-02 conv'], ['모레 치과 5만원', 'spend 치과 50000 01-04 health'], ['-3000 할인', 'refund 할인 3000 01-02 refund'], ['영화 15,000 나눠냄 둘이서', 'spend 영화 7500 01-02 fun'],
    ['스벅 4500', 'spend 스벅 4500 01-02 cafe'], ['맥날 7000', 'spend 맥날 7000 01-02 food'], ['올영 12000', 'spend 올영 12000 01-02 beauty'], ['따릉이 1000', 'spend 따릉이 1000 01-02 trans'], ['술 3만', 'spend 술 30000 01-02 drink'], ['커피 4500 -500 할인', 'spend 커피 4000 01-02 cafe']]) { await fresh(); await say(q); const r = await list(); step(`적기 ${q}`, r === want, r); }
  await fresh(); let a = await say('모레 치과 5만원'); step('앞날은 나갈 돈이라고 말함', /1\.4|1월 4일|1\/4/.test(a) && /나갈 돈/.test(a), a); let t = await main(); step('앞날 돈은 쓴 돈에 안 셈', !/−5만/.test(t) && /5만/.test(t), t); await shot('words-plan');
  await p.clock.setFixedTime(new Date('2027-01-04T12:00:00+09:00')); await reload(); t = await main(); step('그날이 되면 쓴 돈', /−5만/.test(t), t); await p.clock.setFixedTime(new Date('2027-01-02T12:00:00+09:00'));

  // 되풀이
  await fresh(); a = await say('넷플릭스 17000 매달 5일'); let s = await S(); step('매달 5일 = 되풀이 하나, 오늘 기록 없음', s.recur.length === 1 && s.recur[0].rule.day === 5 && !(await live()).length, [s.recur, s.txs]); step('되풀이라고 말함', /매달 5일마다/.test(a), a); await shot('words-recur');
  await p.locator('#undo').click(); await sleep(400); s = await S(); step('되돌리면 되풀이도 없어짐', !s.recur.length, s.recur);
  await say('넷플릭스 17000 매달 5일'); await say('넷플릭스 18000 매달 6일'); s = await S(); step('같은 이름은 새로 안 만들고 고침', s.recur.length === 1 && s.recur[0].tpl.amt === 18000 && s.recur[0].rule.day === 6, s.recur);
  await p.clock.setFixedTime(new Date('2027-02-07T12:00:00+09:00')); await reload(); t = await list(); step('그날마다 저절로 적힘', t === 'spend 넷플릭스 18000 01-06 subs, spend 넷플릭스 18000 02-06 subs', t); await p.clock.setFixedTime(new Date('2027-01-02T12:00:00+09:00'));
  await fresh(); await say('월세 50만 매달 2일'); s = await S(); step('오늘이 그날이면 오늘 것도 적음', s.recur.length === 1 && (await live()).length === 1 && s.txs[0].recurId === s.recur[0].id, [s.recur, s.txs]); await reload(); step('다시 열어도 한 번만', (await live()).length === 1, await list());
  await fresh(); await p.evaluate(() => { const b = document.createElement('button'); b.dataset.act = 'badger'; b.hidden = true; document.body.append(b); b.click(); }); await sleep(900); await say('유튜브 구독 14900 매달 20일'); t = await txt(); step('대화에서도 되풀이를 보여 줌', /매달 20일 · 다음/.test(t) && /오늘 쓴 돈에는 안/.test(t), t); await shot('words-chat'); await say('모레 치과 5만원'); t = await txt(); step('대화에서도 앞날이라고 말함', /나갈 돈으로 달력에/.test(t), t);

  // 화면
  await fresh(); await say('김밥 8500'); t = await main(); step('달력은 1만 아래를 그대로', /8,500/.test(t) && !/(^|\s)0\.9(\s|$)/.test(t), t); await say('마트 39000'); await sleep(300); await shot('words-cal');
  await p.locator('[data-act=stats]').first().click(); await sleep(700); t = await p.evaluate(() => [...document.querySelectorAll('#sheet .cal .h')].map((x) => x.textContent).join('')); step('통계 달력도 월요일부터', t === '월화수목금토일', t);
  const pos = await p.evaluate(() => { const c = [...document.querySelectorAll('#sheet .cal > *')]; return c.findIndex((x) => x.classList.contains('c')) - 7; }); step('1월 1일(금)은 다섯째 칸', pos === 4, pos); await fresh({ txs: (await S()).txs });
  await tab('fin'); t = await main(); step('카드로 쓴 돈을 빚이라고 안 함', /나갈 카드값/.test(t) && !/빚/.test(t), t); await shot('words-fin');
  await fresh({ txs: [] }); await p.evaluate(() => { const b = document.createElement('button'); b.dataset.act = 'goals'; b.hidden = true; document.body.append(b); b.click(); }); await sleep(600); t = await txt(); step('혼자면 목표에 함께 없음', /목표/.test(t) && !/함께|\$\{/.test(t), t);
  await fresh(); await p.evaluate(() => { const b = document.createElement('button'); b.dataset.act = 'recur-new'; b.hidden = true; document.body.append(b); b.click(); }); await sleep(1200); t = await p.evaluate(() => document.querySelector('#sheet').textContent); step('혼자면 우리 통장 안 보임', !/우리 생활비통장/.test(t), t.slice(0, 500));

  // 처음
  await p.evaluate(() => { localStorage.clear(); localStorage.setItem('ggb.web', '1'); }); await reload(); await p.locator('[data-ob=start]').click(); await sleep(1800); step('시작하자마자 설치 안내가 안 가림', !(await p.locator('#sheet.on').count()), await txt()); t = await main(); step('처음 온 사람에게 지난달 의견 얘기 없음', !/의견/.test(t), t); await shot('words-start');
  await say('김밥 8500'); await sleep(1200); await shot('words-first'); step('첫 기록 뒤에도 안 가림', !(await p.locator('#sheet.on').count()), await txt());
  await reload(); step('다음에 열 때 설치 안내', /홈 화면에/.test(await txt()), await txt());
  for (const m of ['solo', 'couple']) { await p.evaluate(() => { localStorage.clear(); localStorage.setItem('ggb.web', '1'); }); await reload(); await p.locator('[data-ob=sample]').click(); await sleep(400); if (m === 'solo') { t = await p.evaluate(() => document.body.innerText); step('둘러보기는 이름·성별을 안 물음', !/내 이름|여성/.test(t), t); await shot('words-try'); } await p.locator(`[data-obmode=${m}]`).click(); await sleep(1500); s = await S(); step(`둘러보기 ${m}: 한 번 눌러 바로`, s.onboarded && s.sample && s.me.mode === m && !(await p.locator('#sheet.on').count()), [s.me, await txt()]); await shot('words-try-' + m); }
  await p.clock.setFixedTime(new Date()); return p;
};
