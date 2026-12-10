const fs = require('fs'), path = require('path');
const I = require('../importer.js');
let n = 0, bad = 0; const eq = (name, a, b) => { n++; const ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) { bad++; console.log('FAIL', name, JSON.stringify(a), '!=', JSON.stringify(b)); } };
const file = (f) => ({ arrayBuffer: async () => { const b = fs.readFileSync(path.join(__dirname, 'fixtures', f)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); } });
(async () => {
  let r = I.toRecords(await I.readFile(file('card.xlsx')), { year: 2026 });
  eq('카드 xlsx 건수', r.records.length, 3);
  eq('카드 첫 건', r.records[0], { date: '2026-12-01', time: '12:41', t: 'spend', amt: 12000, merchant: '회사앞국수', memo: '' });
  eq('카드 취소 = 환불', [r.records[2].t, r.records[2].amt], ['refund', 23000]);
  r = I.toRecords(await I.readFile(file('bank.csv')), { year: 2026 });
  eq('카카오뱅크 csv', r.records.map((x) => [x.t, x.amt, x.merchant]), [['in', 3400000, '(주)회사'], ['out', 30000, '홍길동'], ['spend', 8900, 'GS25 역삼점']]);
  r = I.toRecords(await I.readFile(file('bank.xls')), { year: 2026 });
  eq('국민 xls(HTML)', r.records.map((x) => [x.t, x.amt, x.merchant]), [['spend', 52300, '이마트 성수'], ['out', 100000, '엄마'], ['xfer', 800000, '신한카드'], ['in', 3400000, '(주)회사']]);
  eq('기간', [r.from, r.to], ['2026-12-05', '2026-12-25']);
  eq('날짜: 엑셀 숫자', I.parseDate('46357.5'), { date: '2026-12-01', time: '12:00' });
  eq('날짜: 연도 없음', I.parseDate('12/09 13:20', 2026), { date: '2026-12-09', time: '13:20' });
  eq('머리줄 없음', I.toRecords([['a', 'b'], ['1', '2']]).ok, false);
  console.log(bad ? `${bad}/${n} failed` : `all passed ${n}`); process.exit(bad ? 1 : 0);
})();
