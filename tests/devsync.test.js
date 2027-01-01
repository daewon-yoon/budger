/* 내 기기끼리 맞추기(devsync.js): 가짜 서버 하나에 기기 여러 대를 붙여 같은 장부가 되는지 */
const assert = require('assert'), D = require('../devsync.js'), C = require('../core.js');
const clone = (x) => JSON.parse(JSON.stringify(x));
function server() {
  let seq = 0; const m = new Map();
  return { m, ahead: (ms) => { for (const r of m.values()) { r.updated += ms; r.seq = ++seq; } }, rpc: async (fn, a) => {
    if (fn === 'ggb_pull') return [...m.values()].filter((r) => r.hh === a.p_hh && r.seq > (a.p_since || 0)).sort((x, y) => x.seq - y.seq).slice(0, 50).map(clone); // 한 번에 다 안 주는 서버
    if (fn === 'ggb_push') { for (const r of a.p_rows) { const k = a.p_hh + r.id, o = m.get(k); if (r.data.length > 32000 || r.id.length > 80) continue; if (!o || o.updated <= r.updated) m.set(k, { ...clone(r), hh: a.p_hh, author: a.p_author, seq: ++seq }); } return a.p_rows.length; }
    if (fn === 'ggb_wipe') for (const [k, r] of m) if (r.hh === a.p_hh && r.author === a.p_author) m.delete(k);
  } };
}
const KEY = 'k'.repeat(43), seal = async (k, o) => JSON.stringify(o), open = async (k, s) => JSON.parse(s);
const base = (id) => ({ v: 1, me: { id, name: '', mode: 'couple', updated: 0 }, partner: { name: '' }, cats: [{ id: 'food', name: '식비' }], accs: [{ id: 'a_bank', name: '통장' }, { id: 'a_card', name: '카드' }], txs: [], goals: [], loans: [], recur: [], wish: [], events: [], mmap: {}, budget: 0, settle: { ratio: 50, history: [] }, hh: null, family: [{ n: '아이' }], cycle: { on: true, starts: ['2026-12-01'] }, chat: [{ q: '비밀대화' }], pin: 'pinhash', dev: D.fresh() });
let T = 1000; const tx = (id, amt, merchant, o = {}) => ({ id, t: 'spend', amt, merchant, date: '2026-12-30', time: '12:00', cat: 'food', acc: 'a_card', created: ++T, updated: T, status: 'confirmed', ...o });
const go = (s, d, o = {}) => D.run({ get: () => d.S, key: KEY, rpc: s.rpc, seal, open, dirty: true, findDup: (t, l) => C.findDuplicate(t, l), defAccs: ['a_bank', 'a_card'], ...o });
const view = (S) => JSON.parse(JSON.stringify(Object.fromEntries([...D.flat(S)].sort((a, b) => (a[0] < b[0] ? -1 : 1)))));
const same = (a, b, m) => assert.deepStrictEqual(view(a.S), view(b.S), m);
const wait = () => new Promise((r) => setTimeout(r, 3));
(async () => {
  { // PC(빈 기기)가 먼저, 폰이 나중에 로그인해도 폰 것이 남는다
    const s = server(), pc = { S: base('pcid') }, ph = { S: base('phid') };
    ph.S.me.name = '대원'; ph.S.me.sex = 'f'; ph.S.tax = { gross: 51234567 }; ph.S.sme = { age: 'sme답' }; ph.S.biz = { on: true, regNo: '123-45-67890' }; ph.S.settle = { ratio: 50, mode: 'income', incMe: 3456789, incYou: 1, incR: 60, history: [] }; ph.S.budget = 900000; ph.S.hh = { hh: 'x', key: 'y' }; ph.S.accs = [{ id: 'a_card', name: '하나카드' }];
    for (let i = 0; i < 130; i++) ph.S.txs.push(tx('t' + i, 1000 + i, '가게' + i, { nameImg: i ? undefined : 'data:img' })); ph.S.mmap = { 스타벅스: 'cafe' };
    await go(s, pc); await go(s, ph); await go(s, pc); await go(s, ph); await go(s, pc);
    same(pc, ph); assert.equal(pc.S.txs.length, 130); assert.equal(pc.S.budget, 900000); assert.equal(pc.S.me.id, 'phid'); assert.equal(pc.S.hh.hh, 'x');
    assert.equal(pc.S.me.sex, undefined, '성별은 그 기기에만'); assert.equal(ph.S.me.sex, 'f'); assert.equal(ph.S.biz.regNo, '123-45-67890'); assert.equal(ph.S.settle.incMe, 3456789); assert.equal(pc.S.settle.incR, 60); assert.equal(pc.S.biz.on, true); assert.equal(ph.S.txs[0].nameImg, 'data:img');
    const all = [...s.m.values()].map((r) => r.data).join(''); for (const w of ['비밀대화', 'pinhash', '아이', '2026-12-01', 'data:img', '"sex"', '51234567', 'sme답', '123-45-67890', '3456789']) assert(!all.includes(w), '보내면 안 되는 것: ' + w);
    // 양쪽에서 따로 고치기 → 둘 다 남음
    await wait(); pc.S.txs.push(tx('p1', 5000, 'PC에서')); ph.S.txs.push(tx('h1', 6000, '폰에서')); ph.S.mmap.이마트 = 'groc'; pc.S.mmap.쿠팡 = 'shop';
    await go(s, pc); await go(s, ph); await go(s, pc); same(pc, ph); assert.equal(pc.S.txs.length, 132); assert.deepEqual(Object.keys(pc.S.mmap).sort(), ['스타벅스', '이마트', '쿠팡'].sort());
    // 같은 기록을 둘 다 고침 → 나중에 고친 쪽, 객체는 그 자리에서 바뀜
    await wait(); const ref = ph.S.txs[3]; ph.S.txs[3].amt = 111; ph.S.txs[3].updated = Date.now(); await wait(); const pt = pc.S.txs.find((t) => t.id === ref.id); pt.amt = 222; pt.updated = Date.now();
    await go(s, ph); await go(s, pc); await go(s, ph); same(pc, ph); assert.equal(ref.amt, 222);
    // 지우기(표시)와 목록에서 아예 빼기(되돌리기) 둘 다 건너간다
    await wait(); ph.S.txs[5].deleted = true; ph.S.txs[5].updated = Date.now(); ph.S.txs.splice(7, 1); ph.S.accs.push({ id: 'n1', name: '새 통장' }); await go(s, ph); await go(s, pc); same(pc, ph); assert.equal(pc.S.txs.length, 131);
    // 짝꿍 연결 끊기(null)는 다른 기기로 번지지 않음
    ph.S.hh = null; await go(s, ph); await go(s, pc); assert.equal(pc.S.hh.hh, 'x'); assert.equal(ph.S.hh, null);
    // 바뀐 게 없으면 아무것도 안 올림
    const r = await go(s, pc); assert.equal(r.sent, 0); const q = s.m.size; const r2 = await go(s, pc, { overlap: true }); assert.equal(r2.sent + r2.n, 0); assert.equal(s.m.size, q);
  }
  { // 시계가 한 시간 빠른 기기가 고친 뒤에도 이쪽 고침이 올라간다
    const s = server(), a = { S: base('a') }, b = { S: base('b') }; a.S.txs.push(tx('x', 100, '가')); await go(s, a); await go(s, b);
    s.ahead(36e5); await go(s, a); await go(s, b); b.S.budget = 5; await go(s, b); await go(s, a); assert.equal(a.S.budget, 5);
  }
  { // 이미 기록이 있는 두 기기: 같은 결제는 하나로, 묻고 합치기 / 계정 것만 / 취소
    const mk = async () => { const s = server(), a = { S: base('a') }, b = { S: base('b') }; a.S.txs.push(tx('a1', 4500, '스타벅스'), tx('a2', 9000, '이마트'), tx('a3', 700, '다이소')); b.S.txs.push(tx('b1', 4500, '스타벅스'), tx('b2', 3300, 'GS25')); await go(s, a); return { s, a, b }; };
    let { s, a, b } = await mk(), ask = null; await go(s, b, { choose: async (n, m) => { ask = [n, m]; return 'merge'; } }); await go(s, a); assert.deepEqual(ask, [1, 3]); same(a, b); assert.equal(a.S.txs.length, 4);
    ({ s, a, b } = await mk()); await go(s, b, { choose: async () => 'replace' }); await go(s, a); same(a, b); assert.deepEqual(b.S.txs.map((t) => t.id).sort(), ['a1', 'a2', 'a3']);
    ({ s, a, b } = await mk()); const was = clone(b.S.txs), r = await go(s, b, { choose: async () => null }); assert(r.cancel); assert.deepEqual(b.S.txs, was); assert.equal(s.m.size, D.flat(a.S).size);
  }
  { // 고정 지출을 두 기기가 각자 적음: 정해진 id라 하나. 저쪽에서 지운 것이 되살아나지 않음
    const s = server(), a = { S: base('a') }, b = { S: base('b') }; a.S.recur = [{ id: 'r', last: '2026-12-01' }]; await go(s, a); await go(s, b);
    const A = tx('r_2026-12-30', 17000, '넷플릭스', { recurId: 'r' }), B = tx('r_2026-12-30', 17000, '넷플릭스', { recurId: 'r' }); a.S.txs.push(A); A.deleted = true; A.updated = Date.now(); await go(s, a); b.S.txs.push(B); await go(s, b); await go(s, a); same(a, b); assert.equal(b.S.txs.length, 1); assert(b.S.txs[0].deleted);
  }
  { // 서버 기록 지우기 → 다른 기기는 멈추고 기록은 그대로. 다시 켜면 이어짐
    const s = server(), a = { S: base('a') }, b = { S: base('b') }; a.S.txs.push(tx('x', 100, '가')); await go(s, a); await go(s, b); await D.wipe(KEY, s.rpc); assert([...s.m.values()].every((r) => r.data === ''));
    const r = await go(s, b); assert(r.off); assert.equal(b.S.txs.length, 1); a.S.dev = D.fresh(); await go(s, a, { turnOn: true }); b.S.dev = D.fresh(); const r2 = await go(s, b); assert(!r2.off); same(a, b);
  }
  { // 도중에 장부가 바뀌면(복원·전부 지우기) 손대지 않음, 올리는 중 고친 것은 다음에 올라감, 너무 큰 줄은 세어 알림
    const s = server(), a = { S: base('a') }; a.S.txs.push(tx('x', 100, '가')); const r = await go(s, a, { rpc: async (f, p) => { a.S = base('z'); return s.rpc(f, p); } }); assert(r.stale);
    const b = { S: base('b') }; b.S.txs.push(tx('y', 100, '나')); let once = 1; await go(s, b, { rpc: async (f, p) => { const o = await s.rpc(f, p); if (f === 'ggb_push' && once) { once = 0; b.S.txs[0].amt = 777; b.S.txs[0].updated = Date.now() + 1; } return o; } }); await go(s, b); const c = { S: base('c') }; await go(s, c); assert.equal(c.S.txs.find((t) => t.id === 'y').amt, 777);
    b.S.txs.push(tx('big', 1, 'x'.repeat(33000))); const r3 = await go(s, b); assert.equal(r3.big, 1);
  }
  { // 보관된 줄의 자리는 열쇠에서만 나온다
    assert.match(await D.place(KEY), /^[0-9a-f]{8}-[0-9a-f]{4}-4/); assert.notEqual(await D.place(KEY), await D.place(KEY + 'x'));
  }
  console.log('devsync ok');
})().catch((e) => { console.error(e); process.exit(1); });
