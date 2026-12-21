/* 살아 있는 버저 (2026-12-22, 사용자: "다양하고 재밌게 · 말뿐 아니라 움직임으로 공감하고 대화 · 가만히 멈춰 있지 않게 · proactive + interactive · 호감 앤 큐티")
   리그(badger-rig.js)의 클립을 '언제' 트는지만 맡는다. 앱이 넘겨주는 것(host):
     actor()  지금 보이는 한 마리(BRig.B 핸들)        play(clip, who, ...args)  클립 틀기(끝나면 resolve)
     busy()   다른 클립이 도는 중인가                 rm()                      움직임 줄이기 켜짐
     ctx()    { todo: 확인할 거 수, mood: 'good'|'ok'|'worry', sheet: 시트 열림, hour }
     todoEl() 확인할 거 줄(있으면 그쪽을 봄)          petEl()                   쓰다듬을 수 있는 곳(타일)
     emoteSide() 머리 위가 말풍선으로 가려져 있으면 true → 기호를 왼쪽 옆에 띄움
     deco()   계절·날씨 꾸밈을 입힐 한 마리(타일)       decoOff()  꾸밈 끔
     onPet()  쓰다듬기 시작(누르기·길게 누르기 취소용)   dozeAfter  이만큼(ms) 안 만지면 졸기(기본 낮 60초·밤 28초)
   하는 일: 숨·깜빡임·눈으로 손가락 따라가기·폰 기울기에 버티기·흔들면 어질·쓰다듬기·혼자 놀기(매번 다르게)·졸기/깨기·먼저 알려 주기·일에 맞춰 공감(feel) */
window.BLife = (() => {
const RG = window.BRig;
const rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const now = () => Date.now();
let H = null, on = false, lastTouch = now(), lastIdle = '', dozing = false, noticed = 0, noticeAt = 0, idleT = 0, blinkT = 0, gazeT = 0, petting = false, hold = 0;
const prepped = new WeakSet();

/* ── 머리 위로 뜨는 작은 기호(하트·별·음표·!·?·z·땀). 색은 글자색 하나, 이모지 안 씀 ── */
const GLYPH = {
  heart: '<path d="M12 21C5 16 2 12.4 2 8.6A5.4 5.4 0 0 1 12 5.800A5.4 5.4 0 0 1 22 8.6C22 12.4 19 16 12 21z" fill="currentColor"/>',
  star: '<path d="M12 1c1.5 7 4 9.5 11 11c-7 1.5-9.5 4-11 11c-1.5-7-4-9.5-11-11c7-1.5 9.5-4 11-11z" fill="currentColor"/>',
  note: '<path d="M9 18.500V5l10-2v12.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><ellipse cx="6.3" cy="18.5" rx="3.2" ry="2.6" fill="currentColor"/><ellipse cx="16.3" cy="15.5" rx="3.2" ry="2.6" fill="currentColor"/>',
  bang: '<path d="M12 3v11" stroke="currentColor" stroke-width="3.6" stroke-linecap="round"/><circle cx="12" cy="20" r="2.2" fill="currentColor"/>',
  quest: '<path d="M7 8a5 5 0 1 1 7.5 4.300C12.8 13.3 12 14.2 12 16" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/><circle cx="12" cy="21" r="2" fill="currentColor"/>',
  z: '<path d="M6 6h12L6 18h12" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>',
  dot: '<circle cx="12" cy="12" r="4" fill="currentColor"/>',
};
function css() {
  if (document.getElementById('blifeCss')) return;
  const s = document.createElement('style'); s.id = 'blifeCss';
  s.textContent = '.bz-em{position:fixed;left:0;top:0;width:18px;height:18px;margin:-9px 0 0 -9px;color:#f4f4f5;pointer-events:none;z-index:60;will-change:transform,opacity;filter:drop-shadow(0 1px 0 rgba(11,11,12,.55))}.bz-em svg{display:block;width:100%;height:100%}.bsvg .gz,.bsvg .tl{transition:transform .22s cubic-bezier(.23,1,.32,1)}.bsvg .tl{transition-duration:.5s}.bzwait{display:grid;justify-items:center;gap:2px;padding:10px 0 6px;text-align:center}.bzwait .bw-b{display:block;width:132px;height:98px}.bzwait .bw-b .bsvg{display:block;width:100%;height:100%;overflow:visible}.bzwait p{margin:0}';
  document.head.appendChild(s);
}
/* kind 기호를 b 머리 위에서 n개 띄운다. spread: 좌우로 퍼지는 폭 */
function emote(kind, n = 1, b) {
  b = b || H?.actor(); if (!b || !b.root.isConnected || H?.rm()) return;
  const r = b.root.getBoundingClientRect(); if (!r.width) return;
  const aside = !!H?.emoteSide?.();
  for (let i = 0; i < n; i++) {
    const e = document.createElement('i'); e.className = 'bz-em'; e.setAttribute('aria-hidden', 'true');
    e.innerHTML = `<svg viewBox="0 0 24 24">${GLYPH[kind] || GLYPH.dot}</svg>`;
    const side = aside ? -0.1 - i * 0.12 : n === 1 ? (kind === 'bang' || kind === 'quest' ? 0.78 : 0.5) : (i + 0.5) / n, x = aside ? r.left - 12 - i * 9 : r.left + r.width * (0.18 + side * 0.64), y = aside ? r.top + r.height * 0.62 : r.top + 2, sz = kind === 'z' ? 13 + i * 3 : rnd(15, 20);
    e.style.width = e.style.height = sz + 'px'; document.body.appendChild(e);
    const dx = aside ? rnd(-14, -4) : rnd(-10, 10) + (side - 0.5) * 26, rise = aside ? rnd(20, 30) : kind === 'z' ? 30 + i * 12 : rnd(30, 46), rot = kind === 'bang' || kind === 'quest' ? 0 : rnd(-18, 18);
    const pop = kind === 'bang' || kind === 'quest';
    e.animate(pop
      ? [{ transform: `translate(${x}px,${y}px) scale(.3)`, opacity: 0 }, { transform: `translate(${x}px,${y - 16}px) scale(1.25)`, opacity: 1, offset: 0.22 }, { transform: `translate(${x}px,${y - 14}px) scale(1)`, opacity: 1, offset: 0.36 }, { transform: `translate(${x}px,${y - 14}px) scale(1)`, opacity: 1, offset: 0.8 }, { transform: `translate(${x}px,${y - 20}px) scale(.8)`, opacity: 0 }]
      : [{ transform: `translate(${x}px,${y}px) scale(.3) rotate(0deg)`, opacity: 0 }, { transform: `translate(${x + dx * 0.4}px,${y - rise * 0.45}px) scale(1.1) rotate(${rot * 0.5}deg)`, opacity: 1, offset: 0.3 }, { transform: `translate(${x + dx}px,${y - rise}px) scale(.85) rotate(${rot}deg)`, opacity: 0 }],
      { duration: pop ? 1150 : kind === 'z' ? 1700 : 1050, delay: i * (kind === 'z' ? 300 : 90), easing: 'cubic-bezier(.23,1,.32,1)', fill: 'both' }).onfinish = () => e.remove();
  }
}

/* ── 늘 하는 것: 숨 · 깜빡임 ── */
function prep(b) {
  if (!b || prepped.has(b)) return; prepped.add(b);
  if (b.br && !H.rm()) b.breath = b.br.animate([{ transform: 'scale(1,1)' }, { transform: 'scale(1.022,.978)' }, { transform: 'scale(1,1)' }], { duration: 3400, iterations: Infinity, easing: 'ease-in-out' });
}
function blink() {
  clearTimeout(blinkT);
  blinkT = setTimeout(() => {
    const b = H.actor();
    if (on && b && b.blk && !H.rm() && !dozing && document.visibilityState === 'visible') {
      const twice = Math.random() < 0.22, kf = twice ? [{ transform: 'scaleY(1)' }, { transform: 'scaleY(.08)', offset: 0.2 }, { transform: 'scaleY(1)', offset: 0.42 }, { transform: 'scaleY(.08)', offset: 0.62 }, { transform: 'scaleY(1)' }] : [{ transform: 'scaleY(1)' }, { transform: 'scaleY(.08)' }, { transform: 'scaleY(1)' }];
      b.blk.animate(kf, { duration: twice ? 420 : 170, easing: 'ease-in-out' });
    }
    blink();
  }, rnd(1900, 5200));
}

/* ── 눈으로 따라가기: 화면을 만지는 손가락 쪽을 본다. 떼면 잠시 뒤 정면 ── */
function gazeAt(x, y, keep = 1100) {
  const b = H.actor(); if (!b || !b.gz || H.rm() || dozing) return;
  const r = b.root.getBoundingClientRect(); if (!r.width) return;
  const dx = x - (r.left + r.width / 2), dy = y - (r.top + r.height * 0.45), d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 160);
  b.gz.style.transform = `translate(${(dx / d * 11 * k).toFixed(1)}px,${(dy / d * 8 * k).toFixed(1)}px)`;
  clearTimeout(gazeT); gazeT = setTimeout(gazeHome, keep);
}
function gazeHome() { const b = H.actor(); if (b && b.gz) b.gz.style.transform = ''; }

/* ── 혼자 놀기: 4~8초마다 하나. 같은 걸 연달아 하지 않고, 상황(기분·시간·확인할 거)에 따라 고른다 ── */
function pick(c) {
  const sleepy = c.hour >= 23 || c.hour < 6, P = [];
  const add = (k, w, fx) => { if (k !== lastIdle) P.push([k, w, fx]); };
  add('idle', 3); add('look', 2); add('sniff', 2); add('tilt', 1); add('wink', 1); add('stretch', 1); add('glance', 1.5);
  if (sleepy) { add('yawn', 4); } else { add('boo', 0.7); add('boop', 0.8); }
  if (c.mood === 'good') { add('hum', 2.5, () => emote('note', 2)); add('wiggle', 1.5); }
  if (c.mood === 'worry') { add('aww', 1.2); add('think', 1); }
  if (WX.season === 'summer') add('cool', 1.6);
  if (WX.weather) add('drip', 2.2);
  if (WX.weather === 'rain') add('shake', 1);
  let t = Math.random() * P.reduce((a, p) => a + p[1], 0);
  for (const p of P) { if ((t -= p[1]) <= 0) return p; }
  return P[0];
}
async function tick() {
  clearTimeout(idleT);
  if (!on) return;
  const wait = (ms) => { idleT = setTimeout(tick, ms); };
  const b = H.actor(), c = H.ctx();
  if (!b || H.rm() || document.visibilityState !== 'visible') return wait(4000);
  prep(b);
  if (H.busy() || petting || now() < hold) return wait(1400);
  // 한참 아무도 안 만지면 꾸벅꾸벅. 만지면 화들짝 깬다(wake)
  if (now() - lastTouch > (H.dozeAfter || (c.hour >= 23 || c.hour < 6 ? 28000 : 60000)) && !c.sheet) {
    if (!dozing) { dozing = true; gazeHome(); await H.play('yawn', b); if (!dozing) return wait(1200); }
    emote('z', 3, b); await H.play('doze', b); return wait(dozing ? 60 : 1200);
  }
  // 먼저 알려 주기: 확인할 거가 있으면 그쪽을 빼꼼 보고 '!' (한 번 열었을 때 최대 3번, 사이 25초 이상)
  if (c.todo > 0 && !c.sheet && noticed < 3 && now() - noticeAt > (noticed ? 25000 : 3500) && H.todoEl?.()) {
    noticed++; noticeAt = now(); lastIdle = 'notice';
    emote('bang', 1, b); await H.play(noticed === 1 ? 'perk' : 'peekUp', b);
    const el = H.todoEl(); if (el && !H.rm()) el.animate([{ transform: 'none' }, { transform: 'scale(1.025)' }, { transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.23,1,.32,1)' });
    return wait(rnd(3800, 6000));
  }
  if (WX.weather === 'snow' && b === H.deco?.()) {
    // 눈이 오면 머리에 조금씩 쌓이고(20초쯤), 쌓이면 부르르 턴다
    if (!WX.snowed && !WX.snowT) WX.snowT = now();
    if (!WX.snowed && now() - WX.snowT > 20000) { WX.snowed = 1; dress(); b.acc?.forEach((g) => g.classList.contains('a-snow') && g.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 1600 })); }
    else if (WX.snowed && now() - WX.snowT > 34000 && b.worn?.includes('snow')) { lastIdle = 'shake'; await H.play('shake', b); WX.snowed = 0; WX.snowT = now(); dress(); return wait(rnd(2600, 4200)); }
  }
  const [k, , fx] = pick(c); lastIdle = k;
  if (fx) fx();
  await H.play(k, b, ...(k === 'glance' ? [Math.random() < 0.5 ? -1 : 1] : []));
  wait(rnd(3200, 7000));
}
function touched(e) {
  lastTouch = now();
  if (dozing) { dozing = false; const b = H.actor(); hold = now() + 1600; setTimeout(() => { emote('bang', 1, b); H.play('startle', b); }, 40); }
  if (e && e.clientX != null) gazeAt(e.clientX, e.clientY);
}

/* ── 쓰다듬기: 타일 위에서 좌우로 세 번 이상 문지르면. 문지르는 동안 계속 좋아한다 ── */
function petWatch() {
  let st = null;
  document.addEventListener('pointerdown', (e) => { const el = H.petEl?.(); st = el && el.contains(e.target) ? { x: e.clientX, dir: 0, flips: 0, t: now() } : null; }, true);
  document.addEventListener('pointermove', (e) => {
    if (!st) return;
    const dx = e.clientX - st.x; if (Math.abs(dx) < 7) return;
    const dir = Math.sign(dx); if (st.dir && dir !== st.dir) st.flips++;
    st.dir = dir; st.x = e.clientX;
    if (st.flips >= 2 && !petting) petLoop();
    st.t = now();
  }, true);
  const end = () => { st = null; };
  document.addEventListener('pointerup', end, true); document.addEventListener('pointercancel', end, true);
  async function petLoop() {
    petting = true; H.onPet?.(); navigator.vibrate?.(8);
    const b = H.actor();
    while (st && now() - st.t < 900) { emote('heart', 2, b); await H.play('pet', b); }
    petting = false; hold = now() + 900;
    if (!H.rm()) { emote('heart', 3, b); H.play('love', b); }
  }
}

/* ── 폰 기울기: 기울이면 반대로 버텨 똑바로 서 있으려 한다. 세게 흔들면 어질어질 (허락을 묻지 않는 기기에서만) ── */
function tiltWatch() {
  if (typeof DeviceOrientationEvent === 'undefined' || typeof DeviceOrientationEvent.requestPermission === 'function') return;
  let last = 0, shakeAt = 0, base = null, at = 0;
  addEventListener('deviceorientation', (e) => {
    if (e.gamma == null || H.rm() || document.visibilityState !== 'visible') return;
    // 늘 비스듬히 쥐는 손버릇은 기준(base)으로 삼고, 거기서 '기울인 만큼'만 버틴다. 2~3초 지나면 다시 똑바로
    const t = now(), dt = Math.min(1000, t - at); at = t;
    base = base == null ? e.gamma : base + (e.gamma - base) * (1 - Math.exp(-dt / 2600));
    const g = clamp(-(e.gamma - base) * 0.6, -14, 14); if (Math.abs(g - last) < 1.2) return; last = g;
    const b = H.actor(); if (b && b.tl) b.tl.style.transform = Math.abs(g) < 2 ? '' : `rotate(${g.toFixed(1)}deg)`;
  });
  addEventListener('devicemotion', (e) => {
    const a = e.acceleration; if (!a || H.rm()) return;
    if (Math.hypot(a.x || 0, a.y || 0, a.z || 0) > 22 && now() - shakeAt > 6000 && !H.busy()) { shakeAt = now(); lastTouch = now(); dozing = false; H.play('dizzy'); }
  });
}

/* ── 계절·기념일·날씨 (사용자 12-22 "계절이나 눈비 크리스마스") ──
   꾸밈(wear)은 타일 속 한 마리에게만. 날짜로 정하고(철마다 2주만), 날씨(눈·비)가 오면 그 위에 얹는다.
   눈·비·꽃잎·낙엽은 타일 안에서 버저 앞으로 내린다(검은 몸 위에서도, 흰 타일 위에서도 보이게 흰 알갱이에 회색 테) */
/* 사용자 12-22: "크리스마스나 봄여름가을겨울은 2주 정도만". 일 년 내내 입고 있으면 꾸밈이 아니라 그냥 옷이 된다.
   그 철이 한창인 2주만(14일씩) 입고, 나머지 날은 맨몸(null). 날씨(눈·비)는 철과 상관없이 온 날만 */
const SEASON_DAYS = [   // [이름, 시작 월일, 끝 월일] 끝 날 포함
  ['xmas', 1213, 1226],     // 크리스마스 앞 2주
  ['newyear', 1231, 102],   // 새해 사흘(해를 넘김)
  ['winter', 110, 123],     // 한겨울
  ['spring', 328, 410],     // 벚꽃 철
  ['summer', 720, 802],     // 한여름
  ['autumn', 1020, 1102],   // 단풍 철
];
function seasonOf(d = new Date()) {
  const md = (d.getMonth() + 1) * 100 + d.getDate();
  for (const [k, a, z] of SEASON_DAYS) if (a <= z ? md >= a && md <= z : md >= a || md <= z) return k;
  return null;
}
const SEASON = {
  xmas: { wear: ['santa'], fall: 'snow', rate: 0.5 }, newyear: { wear: ['party'] }, winter: { wear: ['muff'] },
  spring: { wear: ['flower'], fall: 'petal', rate: 0.25 }, summer: { wear: [] }, autumn: { wear: ['leaf'], fall: 'leaf', rate: 0.2 },
};
let WX = { season: null, weather: null, snowed: 0 }, fallT = 0;
const NS = 'http://www.w3.org/2000/svg';
const FALL = {
  snow: () => { const e = document.createElementNS(NS, 'circle'); e.setAttribute('r', rnd(3.5, 7).toFixed(1)); e.setAttribute('fill', '#f4f4f5'); e.setAttribute('stroke', '#a1a1aa'); e.setAttribute('stroke-width', '1.6'); return [e, rnd(2600, 4200), rnd(-26, 26), 0]; },
  rain: () => { const e = document.createElementNS(NS, 'path'); e.setAttribute('d', 'M0 0l-5 20'); e.setAttribute('stroke', '#6fa3d8'); e.setAttribute('stroke-width', '4.5'); e.setAttribute('stroke-linecap', 'round'); return [e, rnd(620, 900), -34, 0]; },
  petal: () => { const e = document.createElementNS(NS, 'ellipse'); e.setAttribute('rx', '7'); e.setAttribute('ry', '4.5'); e.setAttribute('fill', '#f4f4f5'); e.setAttribute('stroke', '#a1a1aa'); e.setAttribute('stroke-width', '1.6'); return [e, rnd(3400, 5000), rnd(-60, 60), rnd(200, 520)]; },
  leaf: () => { const e = document.createElementNS(NS, 'path'); e.setAttribute('d', 'M0 -8C8 -4 8 6 0 10C-8 6 -8 -4 0 -8Z'); e.setAttribute('fill', '#ffc21a'); return [e, rnd(3200, 4600), rnd(-70, 70), rnd(240, 600)]; },
};
function fallLoop() {
  clearTimeout(fallT);
  const b = H?.deco?.(), kind = WX.weather || SEASON[WX.season]?.fall;
  if (!on || !b || !b.wx || !kind || H.rm()) { if (b?.wx) b.wx.replaceChildren(); return; }
  const heavy = !!WX.weather, rate = heavy ? (kind === 'rain' ? 7 : 2.6) : SEASON[WX.season]?.rate || 0.25; // 1초에 몇 개
  if (document.visibilityState === 'visible' && b.root.isConnected && b.wx.childElementCount < 26) {
    const [e, dur, drift, spin] = FALL[kind](), x = rnd(20, 240);
    b.wx.appendChild(e);
    e.animate([{ transform: `translate(${x}px,-20px) rotate(0deg)`, opacity: 0 }, { opacity: 1, offset: 0.1 }, { transform: `translate(${x + drift}px,230px) rotate(${spin}deg)`, opacity: 1 }], { duration: dur, easing: 'linear' }).onfinish = () => e.remove();
  }
  fallT = setTimeout(fallLoop, 1000 / rate * rnd(0.6, 1.4));
}
function dress() {
  const b = H?.deco?.(); if (!b || !b.wear) return;
  if (H.decoOff?.()) { b.wear(null); WX.snowed = 0; return; }
  const w = [...(SEASON[WX.season]?.wear || [])], top = w.includes('santa') || w.includes('party');
  if (WX.weather === 'rain' && !top && !w.includes('leaf')) w.push('leaf');   // 비 오면 나뭇잎 우산
  if (WX.snowed && !top && !w.includes('leaf')) w.push('snow');               // 눈이 머리에 쌓임
  b.wear(w);
}
/* 날짜·날씨가 바뀌면 부른다. weather: 'snow' | 'rain' | null. date를 주면 그 날짜의 계절로(놀이터용) */
function setScene({ weather, date } = {}) {
  if (weather !== undefined) { if (weather !== WX.weather) WX.snowed = 0; WX.weather = weather; }
  WX.season = H?.decoOff?.() ? null : seasonOf(date || new Date());
  if (H?.decoOff?.()) WX.weather = null;
  const b = H?.deco?.(); if (b?.wx) b.wx.replaceChildren();
  dress(); fallLoop();
}

/* ── 기다리는 동안(기능별): 화면에 .bzwait[data-kind]가 생기면 그 안에 작은 버저가 나와 그 일에 맞는 동작을 되풀이한다 ──
   앱은 BLife.waitHTML('scan', '읽는 중…')을 넣기만 하면 된다. 글은 <p>라 진행률을 textContent로 바꿔도 된다 */
const WAIT = { scan: 'scan', find: 'hunt', fetch: 'dig', count: 'count', mask: 'mask', think: 'think' };
let waitN = 0;
const waitHTML = (kind, text, id) => `<div class="bzwait" data-kind="${kind}" role="status"><span class="bw-b" aria-hidden="true"></span><p class="muted"${id ? ` id="${id}"` : ''}>${text}</p></div>`;
function waitScan() {
  document.querySelectorAll('.bzwait:not([data-on])').forEach((el) => {
    el.dataset.on = '1'; const hole = el.querySelector('.bw-b'); if (!hole || !RG) return;
    hole.innerHTML = RG.badgerSVG('bw' + (++waitN), { sticker: true, vb: '-80 -70 420 310' });
    const b = RG.B(hole); b.dust.forEach((d) => d.setAttribute('fill', '#71717a'));
    if (H?.rm()) { b.face(el.dataset.kind === 'mask' ? 'ec' : 'eo'); return; }
    prep(b);
    (async () => { await RG.sl(60); while (el.isConnected) { await RG.play(b, WAIT[el.dataset.kind] || 'think'); await RG.sl(140); } })();
  });
}
function waitWatch() {
  let q = false; const run = () => { q = false; waitScan(); };
  new MutationObserver(() => { if (!q) { q = true; requestAnimationFrame(run); } }).observe(document.body, { childList: true, subtree: true });
  waitScan();
}

/* ── 공감: 앱에서 일어난 일을 움직임으로. 말(토스트)과 같이 나가도 되고 혼자 나가도 된다 ── */
const FEEL = {
  spend: (d) => (d && d.big ? ['gulp'] : ['eat']),
  income: () => ['sparkle', () => emote('star', 3)],
  saved: () => ['cheer', () => emote('heart', 2)],        // 추천대로 내서 아꼈을 때
  done: () => ['wiggle', () => emote('star', 3)],         // 확인할 거를 다 끝냈을 때
  goal: () => ['flip', () => emote('star', 4)],
  over: () => ['deflate', null, 'aww'],                   // 예산을 넘겼을 때: 같이 시무룩 → 토닥
  del: () => ['shy'],
  undo: () => ['nod'],
  unknown: () => ['tilt', () => emote('quest')],          // 못 알아들었을 때
  thinking: () => ['think', () => emote('dot', 3)],
  answer: () => ['nod'],
  listen: () => ['listen'],
  thanks: () => ['love', () => emote('heart', 3)],
  hello: (d) => { const h = d?.hour ?? new Date().getHours(); return h >= 23 || h < 5 ? ['yawn', () => emote('z', 2)] : h < 10 ? ['stretch'] : d?.long ? ['startle', () => emote('bang')] : ['wink']; },
  tab: (d) => ['glance', null, null, [d?.dir || -1]],
  pay: () => ['perk'],
  ask: () => ['perk'],                                    // 버저가 먼저 말을 꺼낼 때(말풍선이 뜰 때)
  mismatch: () => ['dizzy', () => emote('quest')],
};
let feelAt = {};
async function feel(kind, d) {
  if (!H || !RG) return;
  const f = FEEL[kind]; if (!f) return;
  const gap = { listen: 4200, tab: 900, thinking: 2500 }[kind]; if (gap && now() - (feelAt[kind] || 0) < gap) return; feelAt[kind] = now();
  if ((kind === 'tab' || kind === 'listen') && H.busy()) return;       // 가벼운 반응은 다른 동작을 끊지 않는다
  lastTouch = now(); dozing = false; hold = now() + 1200;
  const [clip, fx, then, args = []] = f(d), b = d?.who || H.actor();
  if (fx) fx();
  await H.play(clip, b, ...args);
  if (then) await H.play(then, b);
}

function start(host) {
  if (on || !RG) return; H = host; on = true; css();
  const ev = (e) => touched(e.touches ? e.touches[0] : e);
  document.addEventListener('pointerdown', ev, { capture: true, passive: true });
  document.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse' || e.buttons) touched(e); else gazeAt(e.clientX, e.clientY, 1600); }, { capture: true, passive: true });
  let sy = scrollY, st = 0;
  addEventListener('scroll', () => { const y = scrollY, d = y - sy; sy = y; lastTouch = now(); if (dozing) touched(); if (Math.abs(d) < 3 || now() - st < 120) return; st = now(); const b = H.actor(); if (b && b.gz && !H.rm()) { b.gz.style.transform = `translate(0,${d > 0 ? 7 : -7}px)`; clearTimeout(gazeT); gazeT = setTimeout(gazeHome, 500); } }, { passive: true });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { lastTouch = now(); noticed = Math.min(noticed, 2); tick(); } });
  petWatch(); tiltWatch(); blink(); waitWatch(); setScene();
  idleT = setTimeout(tick, 2600);
}
return { start, feel, emote, gazeAt, setScene, seasonOf, SEASON_DAYS, waitHTML, get scene() { return { ...WX }; }, get dozing() { return dozing; } };
})();
