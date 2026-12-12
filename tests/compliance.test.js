// node tests/compliance.test.js — 화면·AI 프롬프트 문구 검사 (specs/10 §0, rules compliance.bannedTerms)
// '세무사'는 '세무사 확인' 칩에만 허용. 상품 권유(IRP·연금저축·ISA) 문구 금지.
const fs = require('fs'), path = require('path'), T = require('../tax.js');
const C = T.RULES.compliance; let bad = 0;
const files = ['app.js', 'index.html', 'landing.html', 'privacy.html', 'biz.js', 'tax.js', 'advisor.js', 'tips.js', 'cards.js', 'api/badger.js', 'get/index.html'].filter((f) => fs.existsSync(path.join(__dirname, '..', f)));
for (const f of files) {
  let src = fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
  if (f === 'tax.js') src = src.replace(/"compliance":\s*\{[^}]*\}/, ''); // 금지어 목록 자체는 빼고
  src = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, ''); // 주석 제외
  const allowed = src; // 12-12 사용자: '세무사 확인' 칩도 없앰 → 예외 없음
  for (const w of C.bannedTerms) { const i = allowed.indexOf(w); if (i >= 0) { bad++; console.log(`FAIL ${f}: '${w}' … ${allowed.slice(Math.max(0, i - 30), i + 30).replace(/\s+/g, ' ')}`); } }
  for (const w of ['IRP', '연금저축', 'ISA']) { const re = new RegExp(`${w}[^\\n]{0,20}(넣|가입|들면|추천)`); const m = allowed.match(re); if (m) { bad++; console.log(`FAIL ${f}: 상품 권유 '${m[0]}'`); } }
}
console.log(bad ? `${bad} fail` : `ALL OK (${files.length} files)`); process.exit(bad ? 1 : 0);
