// 카드 이름 → 카드 그림: 실물을 보고 그린 카드가 제 이름에만 붙고, 비슷한 다른 카드에는 안 붙는지
const A = require('../cardart.js'), C = require('../cards.js');
let fail = 0; const ok = (n, v) => { if (!v) { fail++; console.log('FAIL', n); } };
const real = (issuer, name) => { const d = A.find({ issuer, name }); return d.real ? A.ART.findIndex(([, x]) => x.art === d.art) : -1; };
const SAME = [ // [카드사, DB 이름, 사용자가 붙일 만한 계좌 이름]
  ['삼성카드', '삼성카드 & MILEAGE PLATINUM (스카이패스)', '삼성 앤마일리지'], ['삼성카드', '메리어트 본보이 더 프레스티지 삼성카드', '삼성 메리어트'],
  ['롯데카드', '힐튼 아너스 아멕스 (롯데)', '롯데 힐튼'], ['롯데카드', '나무 롯데카드 (마스터)', '롯데 나무'], ['하나카드', '하나 트래블로그 체크카드', '하나 트래블로그'],
  ['하나카드', '하나 원더카드 LIVING', '하나 원더카드 2.0 리빙'], ['신한카드', '신한카드 SOL트래블 체크', '신한 쏠트래블'], ['현대카드', '대한항공카드 060 (현대)', '현대 대한항공 060'],
  ['네이버페이', '네이버페이 머니카드', '네이버페이 머니카드'], ['하나카드', '네이버페이 머니 하나 체크카드', '네이버페이 머니 하나 체크카드'], ['신한카드', 'Mr.Life', '신한카드 Mr.Life']];
const used = new Set();
for (const [i, n, mine] of SAME) { const k = real(i, n); ok(`${n} 그림 있음`, k >= 0); ok(`${mine} = ${n}`, real('', mine) === k); ok(`${n} 그림이 따로`, !used.has(k)); used.add(k); }
for (const [i, n] of [['롯데카드', '힐튼 아너스 아멕스 프리미엄'], ['하나카드', '트래블로그 PRESTIGE 신용카드'], ['하나카드', '카카오페이 트래블로그 체크카드'], ['신한카드', '신한카드 SOL트래블J 체크'], ['신한카드', '메리어트 본보이 더 베스트 신한카드'], ['하나카드', '원더카드 2.0 HAPPY+'], ['현대카드', '대한항공카드 120'], ['현대카드', '알파벳카드S BOLD'], ['삼성카드', '삼성카드 SFC 4']]) ok(`${n}은 다른 카드`, real(i, n) < 0);
for (const c of C.CATALOG) ok(`카탈로그 ${c.name} 실물 그림`, real(c.issuer, c.name) >= 0);
for (const c of [null, {}, { name: '<b>"x' }, { issuer: '없는카드사', name: '아주아주긴이름을가진카드하나둘셋넷다섯' }]) { const s = A.svg(c); ok('모르는 카드도 그림', /^<svg[\s\S]*<\/svg>$/.test(s) && !/undefined|NaN|<b>/.test(s)); }
for (const [, d] of A.ART) { const s = d.art('t'); ok('그림에 빈 값 없음', !/undefined|NaN/.test(s)); ok('15KB 안쪽', s.length < 15360); }
const ids = (A.svg({ name: 'Mr.Life' }) + A.svg({ name: '삼성 메리어트' }) + A.svg({ name: '삼성 메리어트' })).match(/ id="[^"]+"/g); ok('그라데이션 이름 안 겹침', new Set(ids).size === ids.length);
console.log(fail ? `${fail} failed` : 'cardart ALL OK'); process.exit(fail ? 1 : 0);
