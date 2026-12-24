/* 재설계 화면 점검(안드로이드 웹뷰·아이폰 WebKit 공용). 기록이 몇 건 들어간 장부에서:
   첫 화면 구성 → 달력 칸 → 하루 영수증 → 확인할 거 카드(밀기·버튼) → 전체 기록 찾기 → 짝꿍 초대 카드 → 우리 탭 */
module.exports = async function redesign(page, shot, step, sleep, reload) {
  const ev = (f, a) => page.evaluate(f, a);
  const click = (sel) => ev((s) => { const x = document.querySelector(s); if (x) x.click(); return !!x; }, sel);
  const closeSheet = async () => { await ev(() => document.querySelector('#scrim')?.click()); await sleep(700); await ev(() => scrollTo(0, 0)); };
  // 1 첫 화면
  const home = await ev(() => ({
    st: (document.querySelector('#bzAsk') || document.querySelector('.bbig .okc'))?.innerText.replace(/\s+/g, ' ') || '', big: document.querySelector('.bbig')?.innerText.replace(/\s+/g, ' ') || '',
    cells: document.querySelectorAll('.bcal2 .c:not(.e)').length, amts: document.querySelectorAll('.bcal2 .c em.num').length, today: !!document.querySelector('.bcal2 .c.td'),
    week: [...document.querySelectorAll('.bcal2 .g > b')].map((b) => b.innerText).join(''), dock: [...document.querySelectorAll('.dock4 .tb span')].map((s) => s.innerText), slot: !!document.querySelector('.dock4 .bzslot'),
    tile: (() => { const t = document.querySelector('#bzTile'), s = document.querySelector('.dock4 .bzslot'); if (!t || !s) return null; const a = t.getBoundingClientRect(), b = s.getBoundingClientRect(); return { dx: Math.round(a.left + a.width / 2 - (b.left + b.width / 2)), out: t.classList.contains('out') }; })(),
  }));
  await shot('r1-home');
  step('장부 첫 화면(버저 말풍선 또는 기록 끝·큰 숫자·월요일 달력·독)', !!home.st && !!home.big && home.cells >= 28 && home.amts >= 1 && home.today && home.week.startsWith('월') && home.slot && home.tile && Math.abs(home.tile.dx) <= 2 && !home.tile.out, home);
  // 2 하루 영수증
  const day = await ev(() => { const c = [...document.querySelectorAll('.bcal2 .c')].reverse().find((x) => x.querySelector('em.num')); c?.click(); return c?.dataset.calday; });
  await sleep(900); await shot('r2-day');
  const rc = await ev(() => ({ rows: [...document.querySelectorAll('#sheet.on .rcpt .r')].map((r) => r.innerText.replace(/\s+/g, ' ')), tt: document.querySelector('#sheet.on .rcpt .tt')?.innerText }));
  step('달력 칸 → 하루 영수증', rc.rows.length >= 1 && /\d/.test(rc.tt || ''), { day, ...rc });
  await closeSheet();
  // 3 확인할 거 카드: 하나는 밀어서, 나머지는 버튼
  const n0 = await ev(() => document.querySelectorAll('#bzAsk [data-bask]').length);
  if (n0) {
    // 말풍선에서 바로 답하기: 한 번 답하면 다음 질문(또는 사라짐)
    const q0 = await ev(() => document.querySelector('#bzAsk .ba-q')?.innerText || '');
    await sleep(400); await click('#bzAsk [data-bask=yes]'); await sleep(900);
    const q1 = await ev(() => document.querySelector('#bzAsk .ba-q')?.innerText || '');
    await shot('r3-bubble');
    step('버저 말풍선에서 바로 답하기', !!q0 && q1 !== q0, { q0, q1 });
    await click('#bzAsk [data-act=ask-open]'); await sleep(400); // 다음 질문은 한 줄로 접혀 있음(v127): 펼쳐야 남은 게 보임
    if (/새로 받아|업데이트/.test(await ev(() => document.querySelector('#bzAsk .ba-q')?.innerText || ''))) { await click('#bzAsk [data-bask=no]'); await sleep(900); await click('#bzAsk [data-act=ask-open]'); await sleep(400); } // 점검용 앱은 번호가 낮아 업데이트 안내가 늘 뜸 → '나중에'
    if (!(await ev(() => document.querySelectorAll('#bzAsk [data-bask]').length))) step('확인할 거 카드', true, '말풍선에서 다 답함 · 건너뜀'); else {
    await ev((() => { const x = document.createElement('button'); x.dataset.act = 'todo'; x.hidden = true; document.body.appendChild(x); x.click(); x.remove(); })); await sleep(900); await shot('r3-deck');
    const card = await ev(() => ({ h: document.querySelector('.dk-h')?.innerText.replace(/\s+/g, ' '), amt: document.querySelector('.dk-card .amt')?.innerText, nm: document.querySelector('.dk-card .nm')?.innerText }));
    await ev(() => { const c = document.querySelector('#dkCard'); if (!c) return; const r = c.getBoundingClientRect(), y = r.top + 100, x0 = r.left + 80; const pe = (t, x) => c.dispatchEvent(new PointerEvent(t, { bubbles: true, clientX: x, clientY: y, pointerId: 1, pointerType: 'touch' }));
      pe('pointerdown', x0); for (let i = 1; i <= 8; i++) pe('pointermove', x0 + i * 25); pe('pointerup', x0 + 200); });
    await sleep(1000);
    const after = await ev(() => document.querySelector('.dk-h')?.innerText.replace(/\s+/g, ' ') || (document.querySelector('.dk-end') ? 'end' : ''));
    step('확인할 거 카드 → 오른쪽으로 밀기', after !== card.h, { before: card, after });
    const NO = /새로 받아|업데이트/; // 앱 업데이트 안내 카드는 '나중에'
    for (let i = 0; i < 12; i++) { const nm = await ev(() => document.querySelector('.dk-card .nm')?.innerText || ''); const more = await click(NO.test(nm) ? '[data-dk=no]' : '[data-dk=yes]'); if (!more) break; await sleep(700); }
    const end = await ev(() => document.querySelector('.dk-end')?.innerText.replace(/\s+/g, ' ') || '');
    await shot('r4-deck-end');
    step('카드 다 넘기면 "다 확인했어요."', /다 확인했어요/.test(end), end);
    await click('[data-act=deck-close]'); await sleep(800); }
  } else step('확인할 거 카드', true, '확인할 거 없음 · 건너뜀');
  const st2 = await ev(() => ({ ok: document.querySelector('.bbig .okc')?.innerText || '', ask: document.querySelectorAll('#bzAsk [data-bask], #bzAsk [data-act=ask-open]').length }));
  step('다 답하면 말풍선이 사라지고 큰 숫자 위 "확인할 거 없음"', /확인할 거 없음/.test(st2.ok) && !st2.ask, st2);
  // 4 전체 기록·찾기
  await click('[data-act=srch]'); await sleep(800);
  const all = await ev(() => document.querySelectorAll('.tl .tx').length);
  const first = await ev(() => document.querySelector('.tl .tx b')?.innerText || '');
  await ev((q) => { const i = document.querySelector('#q'); i.value = q; i.dispatchEvent(new Event('input', { bubbles: true })); }, first.slice(0, 3)); await sleep(800);
  const found = await ev(() => ({ n: document.querySelectorAll('.tl .tx').length, ask: !!document.querySelector('.askbz') }));
  await shot('r5-search');
  step('전체 기록·찾기(폰 안)', all >= 1 && found.n >= 1 && found.ask, { all, q: first.slice(0, 3), ...found });
  await click('[data-act=srch]'); await sleep(600);
  // 5 짝꿍 초대: 기록 15건 넘긴 솔로
  await ev(() => { const S = JSON.parse(localStorage.getItem('ggb.v1')); const T = new Date(); for (let i = 0; i < 16; i++) { const d = new Date(T - (i + 1) * 864e5); const ds = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; S.txs.push({ id: 'rt' + i, t: 'spend', amt: 5050 + i * 700, date: ds, time: '12:00', merchant: '테스트식당' + i, cat: 'food', acc: (S.accs || [])[0]?.id || '', status: 'confirmed', src: 'noti', source: 'noti', share: 'private', created: Date.now() - 864e5, updated: Date.now() - 864e5 }); } S.talkDay = ''; S.inviteAsked = false; localStorage.setItem('ggb.v1', JSON.stringify(S)); });
  page = await reload(); await sleep(1500);
  const st3 = await ev(() => document.querySelector('#bzAsk')?.innerText.replace(/\s+/g, ' ') || '');
  await ev((() => { const x = document.createElement('button'); x.dataset.act = 'todo'; x.hidden = true; document.body.appendChild(x); x.click(); x.remove(); })); await sleep(900);
  const inv = await ev(() => [...document.querySelectorAll('.dk-card .nm')].map((x) => x.innerText).join(' '));
  let invOk = /짝꿍도 부를까요/.test(inv);
  if (!invOk) for (let i = 0; i < 8 && !invOk; i++) { const nm = await ev(() => document.querySelector('.dk-card .nm')?.innerText || ''); await click(/새로 받아|업데이트/.test(nm) ? '[data-dk=no]' : '[data-dk=yes]'); await sleep(600); invOk = /짝꿍도 부를까요/.test(await ev(() => document.querySelector('.dk-card .nm')?.innerText || '')); }
  await shot('r6-invite');
  step('짝꿍 초대 카드(기록 15건 넘으면 한 번)', invOk, { st: st3, inv });
  if (invOk) { await click('[data-dk=yes]'); await sleep(1200); }
  const mode = await ev(() => ({ mode: JSON.parse(localStorage.getItem('ggb.v1')).me.mode, sheet: document.querySelector('#sheet.on #sheetTitle')?.innerText || '' }));
  await shot('r7-connect');
  step('부를래요 → 둘이 쓰기 + 연결 시트', mode.mode !== 'solo' && !!mode.sheet, mode);
  await closeSheet();
  // 6 우리 탭
  await click('.dock4 [data-tab=us]'); await sleep(1200); await ev(() => scrollTo(0, 0));
  const us = await ev(() => ({ rc: [...document.querySelectorAll('.rc2 .n')].map((x) => x.innerText), settle: !!document.querySelector('[data-act=settle-now]'), seesaw: !!document.querySelector('.seesaw'), dock: [...document.querySelectorAll('.dock4 .tb span')].map((s) => s.innerText) }));
  await shot('r8-us');
  step('우리 탭(두 영수증·정산은 열 때만·시소 없음)', us.rc.length === 2 && /나/.test(us.rc[0]) && us.settle && !us.seesaw && us.dock.includes('우리'), us);
  await click('[data-act=settle-now]'); await sleep(900); await shot('r9-settle');
  const se = await ev(() => document.querySelector('#sheet.on')?.innerText.slice(0, 120) || '');
  step('정산 열기', !!se, se); await closeSheet();
  return page;
};
