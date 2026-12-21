/* 버저 계절 꾸밈: 철마다 2주만, 나머지 날은 맨몸 (사용자 12-22 "2주 정도만") */
const assert = require('assert');
global.window = {};
require('../buzzer-life.js');
const { seasonOf, SEASON_DAYS } = window.BLife;
const at = (m, d, y = 2027) => seasonOf(new Date(y, m - 1, d));

// 경계: 시작 날·끝 날은 들어가고, 하루 앞뒤는 빠진다
const edge = { xmas: [[12, 12], [12, 13], [12, 26], [12, 27]], winter: [[1, 9], [1, 10], [1, 23], [1, 24]], spring: [[3, 27], [3, 28], [4, 10], [4, 11]],
  summer: [[7, 19], [7, 20], [8, 2], [8, 3]], autumn: [[10, 19], [10, 20], [11, 2], [11, 3]] };
for (const [k, [b, s, e, a]] of Object.entries(edge)) {
  assert.strictEqual(at(...b), null, k + ' 전날'); assert.strictEqual(at(...s), k, k + ' 첫날');
  assert.strictEqual(at(...e), k, k + ' 끝 날'); assert.strictEqual(at(...a), null, k + ' 다음 날');
}
// 새해는 해를 넘겨 사흘
assert.strictEqual(at(12, 30), null); assert.strictEqual(at(12, 31), 'newyear'); assert.strictEqual(at(1, 2), 'newyear'); assert.strictEqual(at(1, 3), null);

// 일 년을 다 세어 보면: 크리스마스와 네 철은 정확히 14일씩, 겹치는 날 없음, 대부분의 날은 맨몸
const n = {};
for (let d = new Date(2027, 0, 1); d.getFullYear() === 2027; d.setDate(d.getDate() + 1)) { const k = seasonOf(d) || 'none'; n[k] = (n[k] || 0) + 1; }
for (const k of ['xmas', 'winter', 'spring', 'summer', 'autumn']) assert.strictEqual(n[k], 14, k + ' ' + n[k] + '일');
assert.strictEqual(n.newyear, 3);
assert.strictEqual(n.none, 365 - 14 * 5 - 3);
assert.strictEqual(SEASON_DAYS.length, 6);
console.log('life ok', JSON.stringify(n));
