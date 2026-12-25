// 색 규칙(v141): 앱 화면의 색은 검정·하양·회색 + 노랑 둘(#ffc21a, #6b4900)뿐. 전략은 docs/design/v2/color/STRATEGY.md
const fs = require('fs'), path = require('path');
const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const OK = ['#ffc21a', '#6b4900'];
let fail = 0;
const ok = (name, bad) => { if (bad.length) { fail++; console.log(`FAIL ${name}: ${bad.join(', ')}`); } else console.log(`PASS ${name}`); };
const full = (h) => (h.length === 4 ? '#' + [...h.slice(1)].map((c) => c + c).join('') : h.slice(0, 7)).toLowerCase();
const tinted = (h) => { const v = [1, 3, 5].map((i) => parseInt(full(h).slice(i, i + 2), 16)); return Math.max(...v) - Math.min(...v) > 15; }; // 이만큼 차이 나면 회색이 아니라 색
const extra = (src) => [...new Set((src.match(/#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3})\b/gi) || []).filter(tinted).map(full))].filter((h) => !OK.includes(h));
ok('index.html 스타일에 다른 색 없음', extra(read('index.html').match(/<style>[\s\S]*<\/style>/)[0]));
ok('카드 색 조각은 회색만', (() => { const a = read('app.js'), i = a.indexOf('const CARD_ART'); return (a.slice(i, a.indexOf('function ring(', i)).match(/#[0-9a-f]{6}\b/gi) || []).filter(tinted); })());
ok('짙은 노랑은 면으로만(글자색으로 안 씀, 밝은 노랑 칸 위 날짜는 예외)', (read('index.html').match(/[^{}]+\{[^}]*[;{]color:var\(--deep\)[^}]*\}/g) || []).filter((r) => !/\.l4>span/.test(r)));
console.log(fail ? `${fail} failed` : 'ALL OK');
process.exit(fail ? 1 : 0);
