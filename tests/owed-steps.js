/* 누구 몫 · 받을 돈 · 결제대행 · 큰 칸 점검(v114). 장부를 예시 기록으로 갈아 끼우고 본다(맨 마지막에 실행):
   예전 '회사 돈' 기록 옮기기 → 받을 돈 줄 → 회사 입금 닫기 카드 → 엔빵 알아채기 카드 → 결제대행 묻기 → 통계 큰 칸 → 기록 시트(누구 몫·나눠 냄·다른 칸·새 칸) → 지난 기록도 바꾸기 */
module.exports = async function owed(page, shot, step, sleep, reload) {
  const ev = (f, a) => page.evaluate(f, a);
  const clk = async (sel, txt) => { const ok = await ev(([sel, txt]) => { const x = [...document.querySelectorAll(sel)].find((e) => !txt || e.innerText.includes(txt)); if (x) x.click(); return !!x; }, [sel, txt || '']); await sleep(900); return ok; };
  const st = () => ev(() => JSON.parse(localStorage.getItem('ggb.v1')));
  await ev(() => { const d = new Date(); const ds = (o) => { const x = new Date(d); x.setDate(d.getDate() - o); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
    let n = 0; const tx = (o) => ({ id: 'ow' + n++, t: 'spend', time: '12:00', acc: 'a1', memo: '', forUs: false, share: 'full', status: 'confirmed', src: 'noti', source: 'noti', created: Date.now(), updated: Date.now(), ...o });
    const txs = [];
    for (let i = 0; i < 13; i++) txs.push(tx({ amt: 5600, date: ds((i % 12) + 1), cat: 'cafe', merchant: '스타벅스' }));
    for (let i = 0; i < 6; i++) txs.push(tx({ amt: 9000 + i * 500, date: ds(i * 2 + 1), cat: 'food', merchant: '김밥천국' }));
    txs.push(tx({ amt: 59800, date: ds(6), cat: 'work', merchant: 'KTX' }), tx({ amt: 29200, date: ds(5), cat: 'work', merchant: '카카오T' }));
    txs.push(tx({ amt: 120000, date: ds(3), time: '21:40', cat: 'food', merchant: '을지로 고깃집' }));
    for (const nm of ['김민수', '이지현', '박준호']) txs.push(tx({ t: 'in', amt: 30000, date: ds(2), cat: 'inetc', merchant: nm }));
    txs.push(tx({ t: 'in', amt: 89000, date: ds(1), cat: 'inetc', merchant: '버저랩' }), tx({ amt: 32000, date: ds(1), cat: 'etc', merchant: '나이스페이먼츠' }), tx({ t: 'in', amt: 3200000, date: ds(8), cat: 'salary', merchant: '급여' }));
    localStorage.setItem('ggb.web', '1');
    localStorage.setItem('ggb.v1', JSON.stringify({ onboarded: true, welcomed: true, inviteAsked: true, pocketDay: { d: ds(0), n: 2 }, me: { name: '테스트', mode: 'solo' }, txs, mmap: { KTX: 'work', '카카오T': 'work', '스타벅스': 'cafe' } })); });
  if (reload) page = (await reload()) || page; else { await page.reload(); await sleep(3000); }
  await sleep(1500);
  let S = await st();
  const mig = S.txs.filter((t) => t.back).map((t) => [t.merchant, t.cat, t.back.who, t.back.amt]);
  step("예전 '회사 돈' 기록 → 회사 몫 + 카테고리 다시 짐작", mig.length === 2 && mig.every((m) => m[1] === 'trans' && m[2] === 'work') && !S.mmap.KTX, mig);
  step('결제대행 이름은 가게로 안 배움', S.txs.some((t) => t.pg && t.cat === 'unk') && !Object.keys(S.mmap).some((k) => /나이스/.test(k)), S.txs.filter((t) => t.pg).map((t) => [t.merchant, t.cat]));
  const home = await ev(() => [document.querySelector('.bbig')?.innerText, document.querySelector('.owe')?.innerText].map((x) => (x || '').replace(/\s+/g, ' ')));
  await shot('o1-home');
  step('장부: 회사 몫은 쓴 돈에서 빠지고 받을 돈 한 줄', /28\.6/.test(home[0]) && /받을 돈/.test(home[1]) && /8\.9만/.test(home[1]), home);
  // 확인할 거 카드
  await ev((() => { const x = document.createElement('button'); x.dataset.act = 'todo'; x.hidden = true; document.body.appendChild(x); x.click(); x.remove(); })); await sleep(900); const seen = [];
  for (let i = 0; i < 8; i++) { const c = await ev(() => { const g = (s) => document.querySelector(s)?.innerText || ''; return document.querySelector('.dk-card') ? [g('.dk-card .amt'), g('.dk-card .nm'), g('[data-dk=yes]')] : null; }); if (!c) break; seen.push(c.join(' | ')); if (i < 3) await shot('o2-card' + i);
    await sleep(350); await clk(/알려 줄게요|받는 법|부를래요|상품|이름/.test(c[2]) ? '[data-dk=no]' : '[data-dk=yes]'); }
  await clk('[data-act=deck-close]');
  S = await st();
  const work = S.txs.filter((t) => t.back?.who === 'work'), sp = S.txs.find((t) => t.back?.who === 'split');
  step('회사 입금 89,000원이 대신 낸 2건을 닫음', seen.some((x) => /돌려받은 돈/.test(x)) && work.every((t) => t.back.got === t.back.amt) && S.txs.find((t) => t.merchant === '버저랩')?.backIn === true, seen);
  step('같은 금액 입금 3번 → 엔빵으로 알아챔(내 몫 3만)', !!sp && sp.back.n === 4 && sp.back.my === 30000 && sp.back.got === 90000 && S.txs.filter((t) => t.backIn === true).length === 4, sp && sp.back);
  const home2 = await ev(() => [document.querySelector('.bbig')?.innerText, !!document.querySelector('.owe')]);
  step('다 받으면 받을 돈 줄이 사라지고 쓴 돈은 내 몫만', /19\.6/.test(home2[0]) && !home2[1], home2);
  // 통계
  await clk('[data-act=stats]'); await shot('o3-stats');
  const stt = await ev(() => ({ big: document.querySelector('.st-big')?.innerText, rows: [...document.querySelectorAll('.stb-r')].map((r) => r.innerText.replace(/\s+/g, ' ')), out: document.querySelector('.st-out')?.innerText.replace(/\s+/g, ' ') }));
  step('통계: 큰 칸 막대 + 뺀 돈 한 줄', /19\.6/.test(stt.big || '') && stt.rows.length >= 2 && /먹기/.test(stt.rows[0]) && /회사/.test(stt.out || '') && /어딘지 모름/.test(stt.out || ''), stt);
  await clk('.stb-s [data-stcat]'); await shot('o4-cat');
  step('한 칸 자세히(많이 간 곳)', await ev(() => /많이 간 곳/.test(document.querySelector('#sheet')?.innerText || '')), '');
  await ev(() => document.querySelector('#scrim')?.click()); await sleep(700);
  // 기록 시트
  await clk('[data-act=srch]'); await clk('[data-tx]', '김밥천국'); await shot('o5-tx');
  const sheet = await ev(() => ({ guess: document.querySelector('[data-r=cat] .txr-v')?.innerText.replace(/\s+/g, ' '), quick: document.querySelectorAll('.cquick button').length, who: [...document.querySelectorAll('[data-who]')].map((b) => b.firstChild.textContent), save: (() => { const s = document.querySelector('[data-act=save-tx]').getBoundingClientRect(), d = document.querySelector('[data-act=del-tx]').getBoundingClientRect(); return Math.abs(s.top - d.top) < 4; })() }));
  step('기록 시트: 줄마다 지금 값 + 자주 쓰는 칸 + 누구 몫, 저장 버튼 한 줄', /식비/.test(sheet.guess || '') && sheet.quick === 5 && sheet.who.includes('회사') && sheet.who.includes('나눠 냄') && sheet.save, sheet);
  await clk('[data-txrow=who]'); await clk('[data-who=split]'); await clk('[data-splitn="3"]'); await shot('o6-split'); await clk('[data-act=split-ok]');
  await clk('[data-act=cat-grid]'); await page.fill('#catQ', '필라테스'); await sleep(400); await shot('o7-grid'); await clk('[data-act=cat-make]'); await clk('[data-act=save-tx]'); await sleep(600);
  S = await st(); const kb = S.txs.find((t) => t.merchant === '김밥천국' && t.back), nc = S.cats.find((c) => c.name === '필라테스');
  step('나눠 냄 3명 + 찾는 칸에서 새 칸 만들기', !!kb && kb.back.n === 3 && kb.back.amt > 0 && !!nc && nc.grp === 'me' && kb.cat === nc.id, [kb && kb.back, nc]);
  const past = await ev(() => document.querySelector('[data-act=past-yes]')?.innerText || ''); await shot('o8-past');
  await clk('[data-act=past-yes]'); S = await st();
  step('고친 뒤 같은 가게 지난 기록도 같이', /5건/.test(past) && S.txs.filter((t) => t.merchant === '김밥천국').every((t) => t.cat === nc.id), past);
  await ev(() => { const x = document.createElement('button'); x.dataset.act = 'owed'; x.hidden = true; document.body.appendChild(x); x.click(); x.remove(); }); await sleep(900); await shot('o9-owed');
  step('받을 돈 시트에 나눠 낸 것', await ev(() => /김밥천국/.test(document.querySelector('#sheet')?.innerText || '')), '');
  await ev(() => document.querySelector('#scrim')?.click()); await sleep(700); await ev(() => scrollTo(0, 0));
  return page;
};
