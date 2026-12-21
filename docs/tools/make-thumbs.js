// 시안 HTML 화면을 찍어 docs/thumbs/<경로>.jpg 로 둔다(크기 줄이기는 make-index.py가 함).
// 사용: 저장소 루트에서 python3 -m http.server 8765 를 띄우고 node docs/tools/make-thumbs.js
// 원본이 썸네일보다 새로울 때만 다시 찍는다. 바깥 주소(CDN 등)는 막고 찍는다.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const DOCS = path.join(__dirname, '..'), OUT = path.join(DOCS, 'thumbs');
const BASE = process.env.BASE || 'http://localhost:8765/docs/';
const skip = new Set(['tools', 'thumbs', 'fonts']);
const files = [];
(function walk(d) {
  for (const f of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, f.name);
    if (f.isDirectory()) { if (!skip.has(f.name)) walk(p); continue; }
    const rel = path.relative(DOCS, p).split(path.sep).join('/');
    if (rel !== 'index.html' && rel.endsWith('.html')) files.push(rel);
  }
})(DOCS);
(async () => {
  const b = await chromium.launch();
  let made = 0;
  for (const rel of files) {
    const src = path.join(DOCS, rel), out = path.join(OUT, rel + '.jpg');
    if (fs.existsSync(out) && fs.statSync(out).mtimeMs >= fs.statSync(src).mtimeMs) continue;
    fs.mkdirSync(path.dirname(out), { recursive: true });
    const page = await b.newPage({ viewport: { width: 1280, height: 800 } });
    await page.route('**/*', (r) => (r.request().url().startsWith('http://localhost') ? r.continue() : r.abort()));
    try {
      await page.goto(BASE + encodeURI(rel), { waitUntil: 'domcontentloaded', timeout: 10000 });
      await page.waitForTimeout(1800);
      await page.screenshot({ path: out, type: 'jpeg', quality: 80, timeout: 10000 });
      made++;
    } catch (e) { console.error('skip', rel, e.message.split('\n')[0]); }
    await page.close();
  }
  await b.close();
  console.log('thumbs made', made, 'of', files.length);
})();
