// 내용물 색(v154): 색 위 글자·아이콘이 보이는지, 가게 이름을 헷갈리지 않는지
const fs = require('fs'), path = require('path'), H = require('../hue.js');
let fail = 0; const ok = (n, c, i) => { if (!c) fail++; console.log(c ? 'PASS' : 'FAIL', n, c ? '' : JSON.stringify(i)); };
const lum = (h) => { const v = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
const cr = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const low = [...Object.entries(H.CAT), ...Object.entries(H.KIND), ...H.MINE.map((c) => ['mine', c])].filter(([, c]) => cr(c, '#ffffff') < 3);
ok('분류·통장 색 위 흰 아이콘 3:1 이상', !low.length, low);
const lowS = H.SHOP.filter((b) => cr(b[2], b[3]) < 3).map((b) => b[1]); ok('가게 색 위 글자 3:1 이상', !lowS.length, lowS);
const t = (n) => (H.shop(n) || {}).t || '';
const want = { '스타벅스 역삼점': 'S', GS25강남: 'GS', 이마트24: '24', '이마트 성수점': 'e', 쿠팡이츠: 'eats', '쿠팡(주)': '쿠팡', 메가박스코엑스: 'M', CU역삼점: 'CU', 카카오T택시: 'T', 행복식당: '', CURSOR: '', 카카오TV: '', 메가스터디: '', '': '' };
for (const [n, w] of Object.entries(want)) ok(`가게 '${n}'`, t(n) === w, t(n));
const src = fs.readFileSync(path.join(__dirname, '../app.js'), 'utf8'), ids = [...src.slice(src.indexOf('const DEFAULT_CATS'), src.indexOf('const KEYWORDS')).matchAll(/\['(\w+)', '[^']+', '(?:in|out)'/g)].map((m) => m[1]);
ok('기본 분류마다 제 색', ids.length > 20 && ids.every((i) => H.CAT[i]), ids.filter((i) => !H.CAT[i]));
ok('직접 만든 분류는 늘 같은 색', H.cat('c_ab12') === H.cat('c_ab12') && H.MINE.includes(H.cat('c_ab12')));
console.log(fail ? `${fail} failed` : 'hue ALL OK'); process.exit(fail ? 1 : 0);
