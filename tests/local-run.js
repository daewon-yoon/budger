/* 화면 점검을 이 저장소 코드 그대로(배포 전) 돌린다: 정적 서버 + Chromium(폰 크기).
   node tests/local-run.js [calc|basic|redesign|buzzer|owed|honest ...]   기본 = calc
   결과 그림: out/local-*.png. 기기 점검(emulator.yml·ios-sim.yml)은 배포된 주소를 보므로 합친 뒤에. */
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium, devices } = require('playwright');
const ROOT = path.join(__dirname, '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => {
  let f = decodeURIComponent(q.url.split('?')[0]); if (f.endsWith('/')) f += 'index.html';
  if (f.startsWith('/api/')) { r.writeHead(404); return r.end('{}'); }
  const p = path.join(ROOT, f); if (!p.startsWith(ROOT) || !fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
const want = process.argv.slice(2).length ? process.argv.slice(2) : ['calc'];
const R = { steps: [] }; let bad = 0;
const step = (name, pass, info) => { R.steps.push({ name, pass, info }); if (!pass) bad++; console.log(pass ? 'PASS' : 'FAIL', name, pass ? '' : JSON.stringify(info === undefined ? '' : info).slice(0, 400)); };
(async () => {
  await new Promise((ok) => srv.listen(0, ok)); const B = `http://localhost:${srv.address().port}`;
  fs.mkdirSync(path.join(ROOT, 'out'), { recursive: true });
  const b = await chromium.launch(); const c = await b.newContext({ ...devices['Pixel 7'], serviceWorkers: 'block' }); let p = await c.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(B + '/'); await p.evaluate(() => { localStorage.setItem('ggb.web', '1'); // 기기 점검이 앞에서 문자·캡처로 넣던 기록 몇 건(기본·재설계 점검은 기록이 있는 장부에서 시작)
    const d = new Date(), p = (n) => String(n).padStart(2, '0'), T = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
    const tx = (i, o) => ({ id: 'lr' + i, t: 'spend', time: '12:0' + i, acc: 'a_card', memo: '', forUs: false, share: 'full', status: 'confirmed', src: 'sms', source: 'sms', created: Date.now(), updated: Date.now(), date: T, ...o });
    localStorage.setItem('ggb.v1', JSON.stringify({ onboarded: true, welcomed: true, me: { name: '테스트', mode: 'solo' }, txs: [tx(0, { amt: 12500, merchant: '스타벅스강남', cat: 'cafe' }), tx(1, { amt: 35000, merchant: '쿠팡', cat: 'shop' }), tx(2, { amt: 3500, merchant: '어딘가상점', cat: 'etc', status: 'inbox' })] })); });
  await p.goto(B + '/index.html'); await p.waitForTimeout(2500);
  const sleep = (ms) => p.waitForTimeout(ms), shot = (n) => p.screenshot({ path: path.join(ROOT, 'out', `local-${n}.png`) });
  const reload = async () => { await p.reload(); await p.waitForTimeout(2500); return p; };
  for (const w of want) { try { p = (await require(`./${w}-steps.js`)(p, shot, step, sleep, reload)) || p; } catch (e) { step(`${w} 점검 실행`, false, String(e).slice(0, 300)); } }
  step('스크립트 오류 없음', !errs.length, errs);
  await b.close(); srv.close();
  console.log(bad ? `${bad} FAIL` : 'ALL PASS'); process.exit(bad ? 1 : 0);
})();
