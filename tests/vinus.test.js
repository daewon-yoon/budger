const V = require('../vinus.js');
let fail = 0, n = 0;
const eq = (name, got, want) => { n++; const g = JSON.stringify(got), w = JSON.stringify(want); if (g !== w) { fail++; console.log('FAIL', name, 'got', g, 'want', w); } };
// 술 가게 알아보기
eq('와인앤모어', V.isShop('와인앤모어 청담점'), true);
eq('데일리샷', V.isShop('데일리샷'), true);
eq('맥주 바틀샵', V.isShop('부산 바틀샵'), true);
eq('와인바는 술이지만 가게 아님', [V.isDrink('라꾸쁘 와인바'), V.isShop('라꾸쁘 와인바')], [true, false]);
eq('스타벅스 아님', V.isDrink('스타벅스 역삼'), false);
// 맞추기
const txs = [
  { id: 'a', t: 'spend', amt: 89000, date: '2026-12-10', merchant: '와인앤모어 청담', cat: 'drink' },
  { id: 'b', t: 'spend', amt: 89000, date: '2026-12-01', merchant: '이마트', cat: 'groc' },
  { id: 'c', t: 'spend', amt: 45000, date: '2026-12-11', merchant: '쿠팡', cat: 'shop' },
];
const P = [
  { key: '2026-12-10|와인앤모어', date: '2026-12-10', place: '와인앤모어', total: 89000, bottles: [{ name: 'A', price: 89000 }] },
  { key: '2026-12-09|보틀벙커', date: '2026-12-09', place: '보틀벙커', total: 120000, bottles: [] },
  { key: '2026-12-12|', date: '2026-12-12', place: null, total: 44800, bottles: [] },
];
const r = V.match(P, txs, {});
eq('같은 날·같은 금액은 카드 내역과 묶음', r.links.find((l) => l.key === P[0].key)?.txId, 'a');
eq('1% 안쪽 금액·하루 차이도 묶음', r.links.find((l) => l.key === P[2].key)?.txId, 'c');
eq('장부에 없는 구매는 새로', r.fresh.map((p) => p.key), [P[1].key]);
eq('이미 처리한 건 다시 안 함', V.match(P, txs, { [P[1].key]: 120000 }).fresh.length, 0);
eq('금액이 바뀌면 다시 봄', V.match(P, txs, { [P[1].key]: 100000 }).fresh.length, 1);
eq('이미 묶인 거래는 다른 구매에 안 씀', V.match([P[0]], [{ ...txs[0], vinusRef: 'x' }, txs[1]], {}).links[0]?.txId, undefined);
// VinUS에서 만든 확인할 거 + 나중에 들어온 카드 문자 → 카드 쪽으로 옮기고 확인할 거는 지움
const inb = { id: 'v', t: 'spend', amt: 120000, date: '2026-12-09', merchant: '보틀벙커', source: 'vinus', status: 'inbox', vinusRef: P[1].key };
const card = { id: 'k', t: 'spend', amt: 120000, date: '2026-12-09', merchant: '롯데마트 보틀벙커', status: 'confirmed' };
eq('나중 카드 내역과 겹침', V.match([P[1]], [inb, card], { [P[1].key]: 120000 }).stale, [{ key: P[1].key, txId: 'k', dropId: 'v' }]);
// 보낼 본문은 필요한 칸만
const body = V.payload({ id: 'tx-1', amt: 89000, date: '2026-12-10', merchant: '와인앤모어', memo: '비밀 메모', acc: 'a_card' }, { store: null, items: [{ name: 'Chablis', qty: 2, unit_price: 44500, kind: 'wine', on: true }, { name: '카스', qty: 6, unit_price: 2000, kind: 'beer', on: false }] }, null);
eq('본문 칸', Object.keys(body).sort(), ['date', 'lines', 'photo', 'ref', 'store', 'total']);
eq('끈 줄은 안 감', body.lines.map((l) => l.name), ['Chablis']);
eq('연결 코드 모양', [V.validCode('eyJkIjp7InUiOiIxMjMifX0abc.AbCdEfGhIjKlMnOpQrStUvWxYz012'), V.validCode('hello')], [true, false]);
console.log(fail ? `${fail}/${n} failed` : `all ${n} passed`); process.exit(fail ? 1 : 0);
