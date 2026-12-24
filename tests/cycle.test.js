const C = require('../cycle.js'), assert = require('assert');
const T = '2026-12-24', base = { on: true, starts: [], len: 28, plen: 5 }, mk = (o) => ({ ...base, ...o });
// 기록이 없으면 아무것도 말하지 않음 / 한 번이면 기본값으로, 짐작임을 알림
assert.equal(C.info(base, T, T), null);
let c = mk({ starts: ['2026-12-01'] }), i = C.info(c, T, T);
assert.deepEqual([i.day, i.next, i.pms, i.phase, C.stats(c, T).guess], [24, '2026-12-29', true, 'lut', true]);
assert.deepEqual([i.ov, i.fertileFrom, i.fertileTo], ['2026-12-16', '2026-12-11', '2026-12-17']);
// 평균은 적힌 간격으로, 두 달 빠진 간격은 평균에 안 넣고 보고에 표시
c = mk({ starts: ['2026-07-01', '2026-09-01', '2026-10-01', '2026-10-31', '2026-11-30'] });
assert.deepEqual([C.stats(c, T).len, C.stats(c, T).n, C.stats(c, T).guess], [30, 3, false]);
assert.deepEqual([C.stats(c, T).mean, C.report(mk({ starts: ['2026-09-01', '2026-10-28', '2026-11-26'] }), T).rows.map((r) => r.skip)], [30, [true, false]]);
assert.equal(C.info(c, '2026-08-20', T), null, '빠진 달은 모른다고');
// 예정일이 지났는데 기록이 없으면 다음 주기로 넘기지 않는다
c = mk({ starts: ['2026-11-22'] }); i = C.info(c, T, T);
assert.deepEqual([i.phase, i.late, i.day, i.next, i.due], ['late', 4, 33, T, '2026-12-20']);
assert.equal(C.info(mk({ starts: ['2026-11-26'] }), T, T).late, 0, '오늘이 예정일');
assert.equal(C.info(c, '2026-12-25', T).phase, 'mens', '달력 예측은 오늘부터 다시');
assert.equal(C.mark(c, '2026-12-22', T).pred, undefined); assert.equal(C.mark(c, T, T).pred, true);
// 두 달 넘게 기록이 없으면 예측하지 않음
c = mk({ starts: ['2026-09-01'] }); assert.ok(C.staleOf(c, T)); assert.equal(C.info(c, T, T), null); assert.equal(C.info(c, '2027-01-10', T), null);
// 끝난 날: 실제 기간이 달력과 평균에
c = mk({ starts: ['2026-11-24', '2026-12-20'] }); let r = C.end(c, '2026-12-22', T); assert.deepEqual([r.days, r.start], [3, '2026-12-20']);
assert.equal(C.info(r.c, '2026-12-23', T).phase, 'foll'); assert.equal(C.info(c, '2026-12-23', T).phase, 'mens'); assert.equal(C.stats(r.c, T).plen, 3);
assert.equal(C.mark(r.c, '2026-12-20', T).edge, 's'); assert.equal(C.mark(r.c, '2026-12-22', T).edge, 'e');
assert.equal(C.end(mk({ starts: ['2026-11-01'] }), T, T).why, 'nostart'); assert.equal(C.end(c, '2026-12-25', T).why, 'future');
// 시작일: 열흘 안이면 옮김, 앞날·같은 날은 안 됨, 원래 값은 그대로
r = C.start(c, '2026-12-18', T); assert.deepEqual([r.moved, r.c.starts], ['2026-12-20', ['2026-11-24', '2026-12-18']]); assert.deepEqual(c.starts, ['2026-11-24', '2026-12-20']);
assert.equal(C.start(c, '2026-12-25', T).why, 'future'); assert.equal(C.start(c, '2026-12-20', T).why, 'same');
assert.deepEqual(C.unstart(C.end(c, '2026-12-22', T).c, '2026-12-20').ends, {});
// 하루 기록: 또 누르면 지움, 끝난 줄 안 다음 날 양을 적으면 하루 늘어남
r = C.log(c, T, 'p', 2, T); assert.equal(r.c.log[T].p, 2); assert.deepEqual(C.log(r.c, T, 'p', 2, T).c.log, {});
r = C.log(C.log(c, T, 's', 'head', T).c, T, 's', 'back', T); assert.deepEqual(r.c.log[T].s, ['head', 'back']);
let e = C.end(c, '2026-12-23', T).c; r = C.log(e, T, 'f', 1, T); assert.ok(r.grew); assert.equal(r.c.ends['2026-12-20'], T); assert.equal(C.log(c, '2026-12-25', 'f', 1, T).why, 'future');
// 들쭉날쭉하면 앞뒤 며칠
assert.equal(C.stats(mk({ starts: ['2026-08-20', '2026-09-14', '2026-10-19', '2026-11-16', '2026-12-20'] }), T).wobble >= 4, true);
// 예측 모델: 한 번 적은 값에 다 끌려가지 않고, 쌓이면 내 쪽으로, 빠뜨린 달·튄 달에 안 흔들림, 원래 긴 사람은 길게
const P = (g, b = 28) => C.predict(g, b), L = (g, b) => P(g, b).len;
assert.equal(L([]), 28); assert.equal(L([], 33), 33, '정한 기본 주기에서 시작');
assert.ok(L([34]) > 28 && L([34]) < 34); assert.equal(L([34, 34, 34, 34, 34]), 34);
assert.equal(L([57]), 28); assert.deepEqual(P([28, 57, 29, 28]).real, [28, 29, 28]); assert.equal(L([28, 27, 29, 28, 45]), 28);
assert.ok(L([45, 44, 46, 45]) >= 44, '마흔다섯 날 주기를 반으로 쪼개지 않음'); assert.ok(L([23, 22, 24, 23, 23]) <= 24);
assert.ok(P([28, 28, 28, 28, 28]).w < 4 && P([25, 35, 28, 38, 26]).w >= 5, '고르면 좁게, 들쭉날쭉하면 넓게');
assert.equal(C.stats(mk({ starts: ['2026-10-26', '2026-11-29'] }), T).mean, 34, '화면의 평균은 실제 평균');
// 배란: 주기 길이에 따라 다음 생리 12~14일 전
const ovd = (len) => { const i = C.info(mk({ starts: ['2026-12-20'], len }), T, T); return C.diff(i.ov, i.next); }; assert.deepEqual([22, 28, 35].map(ovd), [12, 13, 14]);
assert.equal(C.report(c, T).rows[0].len, 26);
// 말로
const say = (q) => C.say(q, T), op = (q) => { const x = say(q); return x && [x.op, x.date || x.what || ''].join(':'); };
for (const [q, w] of [['오늘 생리 시작', 'start:2026-12-24'], ['어제 생리 시작했어', 'start:2026-12-23'], ['생리 터졌어', 'start:2026-12-24'], ['12월 20일 생리 시작', 'start:2026-12-20'], ['12/20 생리 시작', 'start:2026-12-20'], ['3일 전에 생리 시작함', 'start:2026-12-21'], ['22일에 생리 시작했어', 'start:2026-12-22'], ['28일에 생리 시작했어', 'start:2026-11-28'],
  ['생리 끝났어', 'end:2026-12-24'], ['그제 생리 끝남', 'end:2026-12-22'], ['다음 생리 언제야?', 'ask:next'], ['생리 예정일', 'ask:next'], ['생리 아직 안 했어', 'ask:next'], ['배란일 언제야', 'ask:fert'], ['가임기 알려줘', 'ask:fert'], ['생리 기록 지워줘', 'open:'], ['생리 끝', 'end:2026-12-24']]) assert.equal(op(q), w, q);
assert.deepEqual([say('생리통 심해').v, say('생리통 조금').v, say('어제 생리통').date], [3, 1, '2026-12-23']);
for (const q of ['생리대 5,900원', '생리대 샀어', '생리통약 4500', '점심 김밥 4,500', '생리컵 3만원', '스타벅스 식비로 바꿔줘']) assert.equal(say(q), null, q);
assert.deepEqual([say('생리양 많아').k, say('생리 양 많아').v, say('생리 양 적어').v], ['f', 3, 1]);
// 미리 알림: 고른 날만, 지난 것·늦은 때는 없음
c = mk({ starts: ['2026-12-01'], rem: [7, 3, 1, 0] }); assert.deepEqual(C.reminders(c, T).map((r) => [r.n, r.on]), [[3, '2026-12-26'], [1, '2026-12-28'], [0, '2026-12-29']]);
assert.deepEqual(C.reminders({ ...c, starts: ['2026-11-22'] }, T), []); assert.deepEqual(C.reminders({ ...c, on: false }, T), []); assert.deepEqual(C.reminders({ ...c, rem: undefined }, T), []);
// 큰 단추 하나가 고른 날에 맞는 일을
c = mk({ starts: ['2026-11-24', '2026-12-20'], ends: { '2026-11-24': '2026-11-28' } });
assert.deepEqual([T, '2026-12-20', '2026-12-18', '2026-11-28', '2026-11-27', '2026-12-25'].map((d) => C.next1(c, d, T)), ['end', '', 'start', '', 'end', '']); assert.equal(C.next1(base, T, T), 'start');
console.log('cycle ok');
