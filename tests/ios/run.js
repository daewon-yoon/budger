/* 아이폰(WebKit 엔진, iPhone 15 화면) 상호작용 점검: 문자 붙여넣기 → 장부, 캡처 올리기(폰 안 글자 읽기) → 장부 */
const { webkit, devices } = require('playwright');
const fs = require('fs');
const B = 'https://mybudger.vercel.app';
const R = { steps: [], ok: true };
const step = (name, pass, info) => { R.steps.push({ name, pass, info }); if (!pass) R.ok = false; console.log(pass ? 'PASS' : 'FAIL', name, info ? JSON.stringify(info).slice(0, 300) : ''); };
(async () => {
  const b = await webkit.launch();
  const c = await b.newContext({ ...devices['iPhone 15'] }); const p = await c.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  const act = (a) => p.evaluate((a) => { const x = document.createElement('button'); x.dataset.act = a; x.hidden = true; document.body.appendChild(x); x.click(); x.remove(); }, a);
  const txs = () => p.evaluate(() => (JSON.parse(localStorage.getItem('ggb.v1') || '{}').txs || []).filter((t) => !t.deleted && t.src !== 'sample' && !t.sample).map((t) => ({ t: t.t, amt: t.amt, mer: t.merchant, st: t.status, src: t.src || t.source, fx: t.fx })));
  await p.goto(B + '/'); await p.waitForTimeout(4000); await p.screenshot({ path: 'out/wk-01-landing.png' });
  step('첫 화면(받기) 열림', true, { title: await p.title() });
  await p.evaluate(() => { localStorage.setItem('ggb.web', '1'); localStorage.setItem('ggb.v1', JSON.stringify({ onboarded: true, welcomed: true, me: { name: '테스트', mode: 'solo' } })); });
  await p.goto(B + '/'); await p.waitForTimeout(3000); await p.screenshot({ path: 'out/wk-02-ledger.png' });
  // 문자 붙여넣기
  await act('paste'); await p.waitForTimeout(800);
  await p.fill('#pText', '[Web발신]\n신한카드(1234)승인 홍*동 12,500원(일시불)12/19 13:20 스타벅스강남 누적1,234,000원\n\n[Web발신]\n삼성1111해외승인 홍*동\nUSD 110.00\n12/19 22:19 EXAMPLE,INC');
  await act('parse'); await p.waitForTimeout(800); await p.screenshot({ path: 'out/wk-03-paste.png' });
  const out = await p.$eval('#pOut', (e) => e.innerText);
  step('문자 2건 읽기(국내+해외)', /12,500원/.test(out) && /EXAMPLE/.test(out), out.slice(0, 200));
  await act('parse-save'); await p.waitForTimeout(1200);
  let t = await txs(); step('붙여넣기 → 장부', t.some((x) => x.amt === 12500) && t.some((x) => x.fx?.cur === 'USD'), t);
  // 캡처 올리기: 카드사 이용내역처럼 생긴 그림을 폰 안에서 읽기
  await act('shot'); await p.waitForTimeout(800); await p.screenshot({ path: 'out/wk-04-shot.png' });
  const inp = await p.$('#shotFile');
  if (!inp) step('캡처 고르기 칸', false);
  else {
    await inp.setInputFiles('tests/ios/card-list.png'); 
    let txt = ''; for (let i = 0; i < 40; i++) { await p.waitForTimeout(2000); txt = await p.evaluate(() => document.querySelector('#sheet')?.innerText || ''); if (/건|원/.test(txt) && !/읽는 중|읽고 있/.test(txt)) break; }
    await p.screenshot({ path: 'out/wk-05-shot-read.png' });
    step('캡처 읽기(폰 안)', /35,000|8,900|4,500/.test(txt), txt.slice(0, 400));
    const go = await p.$('[data-act="import-go"]'); if (go) { await go.click(); await p.waitForTimeout(1500); }
    t = await txs(); step('캡처 → 장부', t.some((x) => x.amt === 35000) || t.some((x) => x.amt === 8900), t);
  }
  await p.evaluate(() => document.querySelector('#scrim')?.click()); await p.waitForTimeout(600); await p.evaluate(() => scrollTo(0, 0));
  await p.screenshot({ path: 'out/wk-06-ledger-final.png' });
  // 재설계 화면(v86~)
  try { await require('../basic-steps.js')(p, (n) => p.screenshot({ path: `out/wk-${n}.png` }), step, (ms) => p.waitForTimeout(ms)); } catch (e) { step('기본 기능 점검 실행', false, String(e).slice(0, 300)); }
  try { await require('../redesign-steps.js')(p, (n) => p.screenshot({ path: `out/wk-${n}.png` }), step, (ms) => p.waitForTimeout(ms), async () => { await p.reload(); await p.waitForTimeout(3000); return p; }); } catch (e) { step('재설계 점검 실행', false, String(e).slice(0, 300)); }
  try { await require('../buzzer-steps.js')(p, (n) => p.screenshot({ path: `out/wk-${n}.png` }), step, (ms) => p.waitForTimeout(ms), async () => { await p.reload(); await p.waitForTimeout(3000); return p; }); } catch (e) { step('버저 버튼 점검 실행', false, String(e).slice(0, 300)); }
  try { await require('../owed-steps.js')(p, (n) => p.screenshot({ path: `out/wk-${n}.png` }), step, (ms) => p.waitForTimeout(ms), async () => { await p.reload(); await p.waitForTimeout(3000); return p; }); } catch (e) { step('받을 돈·카테고리 점검 실행', false, String(e).slice(0, 300)); }
  try { await require('../calc-steps.js')(p, (n) => p.screenshot({ path: `out/wk-${n}.png` }), step, (ms) => p.waitForTimeout(ms), async () => { await p.reload(); await p.waitForTimeout(3000); return p; }); } catch (e) { step('계산·인식 화면 점검 실행', false, String(e).slice(0, 300)); }
  step('스크립트 오류 없음', !errs.length, errs);
  R.txs = await txs(); fs.writeFileSync('out/result.json', JSON.stringify(R, null, 1)); await b.close();
})().catch((e) => { R.ok = false; R.err = String(e); console.log(e); fs.writeFileSync('out/result.json', JSON.stringify(R, null, 1)); });
