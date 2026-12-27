/* 에뮬레이터에서 실제 앱(direct 디버그 빌드)을 돌려 본다. 결과: out/result.json, out/*.png
   - 합성 카드 알림(cmd notification post), 문자(adb emu sms send), 텍스트 공유(SEND 인텐트)
   - 웹뷰는 Playwright _android로 붙어 localStorage(장부)를 읽는다 */
const { _android } = require('playwright');
const { execSync } = require('child_process');
const fs = require('fs');
const PKG = 'io.github.daewonyoon.budger';
const sh = (c) => { try { return execSync(c, { encoding: 'utf8', timeout: 60000 }); } catch (e) { return 'ERR ' + e.message; } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const R = { steps: [], ok: true };
let PAGE = null; const step = (name, pass, info) => { R.steps.push({ name, pass, info }); if (!pass) R.ok = false; console.log(pass ? 'PASS' : 'FAIL', name, info ? JSON.stringify(info).slice(0, 300) : ''); };
(async () => {
  const [device] = await _android.devices();
  const shot = async (n) => { try { await device.screenshot({ path: `out/${n}.png` }); } catch (e) { console.log('shot', n, e.message); } };
  sh(`adb shell am start -W -n ${PKG}/.MainActivity`); await sleep(6000);
  let wv; try { wv = await device.webView({ pkg: PKG }, { timeout: 60000 }); } catch (e) { step('웹뷰 연결', false, e.message); await shot('00-fail'); fs.writeFileSync('out/result.json', JSON.stringify(R, null, 1)); await device.close(); return; }
  let page = await wv.page();
  await page.waitForLoadState('domcontentloaded'); await sleep(3000);
  step('앱 열림(웹 화면)', true, { url: page.url(), ua: await page.evaluate(() => navigator.userAgent) });
  await shot('01-open');
  // 첫 실행 건너뛰기: 솔로 장부로 시작
  await page.evaluate(() => { localStorage.setItem('ggb.v1', JSON.stringify({ onboarded: true, welcomed: true, me: { name: '테스트', mode: 'solo' } })); location.reload(); });
  await sleep(6000); page = await wv.page();
  // 가끔 첫 실행 화면이 닫히며 빈 장부로 덮어써서 시작 화면에 머묾(run 31) → 넘어갔는지 보고 다시
  for (let i = 0; i < 3 && !(await page.evaluate(() => { try { return JSON.parse(localStorage.getItem('ggb.v1')).onboarded === true; } catch (e) { return false; } })); i++) {
    await page.evaluate(() => { localStorage.setItem('ggb.v1', JSON.stringify({ onboarded: true, welcomed: true, me: { name: '테스트', mode: 'solo' } })); location.reload(); }); await sleep(6000); page = await wv.page();
  }
  step('첫 실행 넘김', await page.evaluate(() => JSON.parse(localStorage.getItem('ggb.v1') || '{}').onboarded === true));
  const perms = await page.evaluate(() => { try { return JSON.parse(window.BudgerNative.perms()); } catch (e) { return { err: String(e) }; } });
  step('알림 읽기 권한 켜짐', !!perms.noti, perms);
  step('문자 권한 켜짐(direct)', !!perms.sms, perms);
  await page.evaluate(() => { const sh = document.getElementById('sheet'); if (sh) new MutationObserver(() => { const t = document.querySelector('#sheet.on #sheetTitle')?.innerText; if (t) (window.__opens ||= []).push(t + ' @' + new Date().toISOString().slice(11, 19) + ' ' + (new Error().stack || '').split('\n').slice(1, 4).join('|')); }).observe(sh, { attributes: true, childList: true }); });
  await page.evaluate(() => document.addEventListener('click', (e) => (window.__clicks ||= []).push(`${e.target.closest('[data-act]')?.dataset.act || e.target.tagName} trusted:${e.isTrusted}`), true));
  await shot('02-ledger-empty');
  const txs = () => page.evaluate(() => { const S = JSON.parse(localStorage.getItem('ggb.v1') || '{}'); return (S.txs || []).filter((t) => !t.deleted).map((t) => ({ t: t.t, amt: t.amt, mer: t.merchant, st: t.status, src: t.src || t.source, fx: t.fx, memo: t.memo })); });
  const waitTx = async (pred, ms = 20000) => { const end = Date.now() + ms; let last = []; while (Date.now() < end) { try { page = await wv.page(); last = await txs(); if (last.some(pred)) return { ok: true, last }; } catch (e) {} await sleep(1500); } return { ok: false, last }; };

  // 1) 카드 앱 알림
  sh(`adb shell "cmd notification post -S bigtext -t '삼성카드 승인' card1 '홍*동 12,300원 일시불 12/19 14:00 GS25역삼점 누적 512,300원'"`);
  let r = await waitTx((t) => t.amt === 12300);
  step('카드 알림 → 장부', r.ok, r.last); await shot('03-noti-card');
  R.afterNoti = await page.evaluate(() => ({ sheet: document.querySelector('#sheet.on #sheetTitle')?.innerText || '', clicks: window.__clicks || [] })).catch((e) => String(e));
  // 2) 페이 앱 형식 알림
  sh(`adb shell "cmd notification post -S bigtext -t '(결제) 8,900원' pay1 '스타벅스 강남점 / 신용(일시불) / 12.19 14:05 / 누적이용금액 801,410원'"`);
  r = await waitTx((t) => t.amt === 8900);
  step('페이 알림 → 장부', r.ok, r.last);
  // 3) 광고 알림은 버림
  sh(`adb shell "cmd notification post -S bigtext -t '(광고) 이벤트' ad1 '지금 가입하면 최대 5,000원 적립! 수신거부 080'"`);
  await sleep(5000); r = { last: await txs() };
  step('광고 알림은 안 들어감', !r.last.some((t) => t.amt === 5000), r.last);
  // 4) 문자(SMS) 수신 — direct 빌드
  sh(`adb emu sms send 15888900 "[Web발신] 신한카드(1234)승인 홍*동 23,000원(일시불)12/19 14:10 교촌치킨 누적1,234,000원"`);
  r = await waitTx((t) => t.amt === 23000, 25000);
  step('카드 문자 → 장부', r.ok, r.last); await shot('04-sms');
  R.afterSms = await page.evaluate(() => ({ sheet: document.querySelector('#sheet.on #sheetTitle')?.innerText || '', clicks: window.__clicks || [], opens: window.__opens || [] })).catch((e) => String(e));
  // 5) 해외 승인 문자
  sh(`adb emu sms send 15888900 "[Web발신] 삼성1111해외승인 홍*동 USD 110.00 12/19 14:20 EXAMPLE,INC"`);
  r = await waitTx((t) => t.fx && t.fx.cur === 'USD' && t.fx.amt === 110, 25000);
  step('해외 승인 문자 → 외화+약 원화', r.ok, r.last.filter((t) => t.fx));
  // 6) 문자 공유(텍스트)로 넣기
  sh(`adb shell am start -a android.intent.action.SEND -t text/plain --es android.intent.extra.TEXT "'[Web발신] KB국민카드1234승인 홍*동 4,500원 일시불 12/19 14:30 이디야커피'" -n ${PKG}/.MainActivity`);
  await sleep(6000); page = await wv.page(); await shot('05-share');
  r = await waitTx((t) => t.amt === 4500, 15000);
  if (!r.ok) { // 확인 시트가 떠 있으면 저장 누르기
    try { const b = await page.$('[data-act="parse-save"], [data-act="save-tx"]'); if (b) { await b.click(); r = await waitTx((t) => t.amt === 4500, 8000); } } catch (e) {}
  }
  step('문자 공유 → 장부', r.ok, r.last);
  // 6.5) 미리 알림(몸 리듬): 20초 뒤로 맞추면 알림이 뜨고, 비운 것은 안 뜸
  try {
    const posted = () => sh('adb shell dumpsys notification --noredact').includes('시험 미리 알림');
    await page.evaluate(() => window.BudgerNative.remind(JSON.stringify([{ at: Date.now() + 15000, t: '지운 알림', s: '안 떠야 함' }]))); await sleep(500);
    await page.evaluate(() => window.BudgerNative.remind(JSON.stringify([{ at: Date.now() + 20000, t: '시험 미리 알림', s: '미리 챙겨 둘 게 있는지 봐요' }])));
    let on = false; for (let i = 0; i < 30 && !on; i++) { await sleep(3000); on = posted(); }
    const d = sh('adb shell dumpsys notification --noredact'); step('미리 알림이 때맞춰 뜸', on && !d.includes('지운 알림'), { on }); sh('adb shell cmd statusbar expand-notifications'); await sleep(1500); await shot('05-remind'); sh('adb shell cmd statusbar collapse'); await sleep(800);
  } catch (e) { step('미리 알림이 때맞춰 뜸', false, e.message); }
  // 7) 알림 점검 화면
  try { await page.evaluate(() => { const x = document.createElement('button'); x.dataset.act = 'noti-check'; document.body.appendChild(x); x.click(); }); await sleep(1500); await shot('06-noti-check');
    const txt = await page.evaluate(() => document.querySelector('#sheet')?.innerText || ''); step('알림 점검 화면', /알림 점검/.test(txt), txt.slice(0, 300)); } catch (e) { step('알림 점검 화면', false, e.message); }
  try { await page.evaluate(() => document.querySelector('#scrim')?.click()); await sleep(800); await page.evaluate(() => scrollTo(0, 0)); } catch (e) {}
  await shot('07-ledger-final');
  // 재설계 화면(v86~)
  try { page = await require('../basic-steps.js')(page, shot, step, sleep); } catch (e) { step('기본 기능 점검 실행', false, String(e).slice(0, 300)); }
  try { page = await require('../redesign-steps.js')(page, shot, step, sleep, async () => { await page.evaluate(() => location.reload()); await sleep(6000); page = await wv.page(); return page; }); } catch (e) { step('재설계 점검 실행', false, String(e).slice(0, 300)); }
  try { page = await require('../buzzer-steps.js')(page, shot, step, sleep, async () => { await page.evaluate(() => location.reload()); await sleep(6000); page = await wv.page(); return page; }); } catch (e) { step('버저 버튼 점검 실행', false, String(e).slice(0, 300)); }
  // 버저 센서 층 실험(숨은 스위치)
  try { R.exp = await require('./exp.js')(page, sh, step, sleep, PKG); } catch (e) { step('실험 점검 실행', false, String(e).slice(0, 300)); }
  try { page = await require('../owed-steps.js')(page, shot, step, sleep, async () => { await page.evaluate(() => location.reload()); await sleep(6000); page = await wv.page(); return page; }); } catch (e) { step('받을 돈·카테고리 점검 실행', false, String(e).slice(0, 300)); }
  try { page = await require('../calc-steps.js')(page, shot, step, sleep, async () => { await page.evaluate(() => location.reload()); await sleep(6000); page = await wv.page(); return page; }); } catch (e) { step('계산·인식 화면 점검 실행', false, String(e).slice(0, 300)); }
  R.txs = await txs().catch(() => []);
  // 버저 주소 링크(VinUS → 버저): 웹 창이 아니라 이 앱이 그 주소를 연다. 떠 있을 때 · 꺼져 있을 때, 남의 주소는 안 받음
  try {
    const code = 'e'.repeat(24) + '.' + 'e'.repeat(24), nav = (p) => p.evaluate(() => performance.getEntriesByType('navigation')[0].name), front = () => sh('adb shell dumpsys activity activities').match(/(?:topResumedActivity|mResumedActivity).*/)?.[0] || '';
    const view = (u) => sh(`adb shell am start -W -a android.intent.action.VIEW -c android.intent.category.BROWSABLE -d '${u}' -p ${PKG}`);
    let o = view(`https://mybudger.vercel.app/?vinus=${code}`); await sleep(6000); page = await wv.page(); let n = await nav(page);
    step('버저 링크 → 떠 있는 앱이 그 주소를 엶', n.includes('?vinus=' + code) && front().includes(PKG), { n, o });
    const no = view('https://example.com/?vinus=x'); step('남의 주소는 안 받음', /unable to resolve|Error/i.test(no), no);
    sh(`adb shell am force-stop ${PKG}`); await sleep(1500); o = view(`https://mybudger.vercel.app/?vinus=${code}`); await sleep(6000);
    wv = await device.webView({ pkg: PKG }, { timeout: 60000 }); page = await wv.page(); await page.waitForLoadState('domcontentloaded'); await sleep(2000); n = await nav(page);
    step('버저 링크 → 꺼진 앱도 그 주소로 켜짐', n.includes('?vinus=' + code) && front().includes(PKG), { n, o });
    // 코드 읽기는 배포된 app.js(v148부터)에 달려 있어서, 합치기 전 점검에서는 참고만
    R.vinus = await page.evaluate(() => ({ url: location.href, code: JSON.parse(localStorage.getItem('ggb.v1') || '{}').vinus?.code || '' })); await shot('08-vinus-link');
  } catch (e) { step('버저 링크 점검 실행', false, String(e).slice(0, 300)); }
  fs.writeFileSync('out/result.json', JSON.stringify(R, null, 1));
  await device.close();
})().catch((e) => { console.log('ERR', e); R.ok = false; R.err = String(e); fs.writeFileSync('out/result.json', JSON.stringify(R, null, 1)); process.exit(0); });
