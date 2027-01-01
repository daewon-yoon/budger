/* 카드 그림: 실제 플레이트를 SVG로 그린다 (12-26 오너 "카드 이미지도 svg나 이런걸로 최대한 비슷하게").
   - 사진 파일을 쓰지 않는다: 오프라인에서도 뜨고, 가볍고, 어느 크기에서도 또렷하다.
   - ART = 실물을 보고 그린 카드. 여기 없는 카드는 ISS(카드사 대표색 + 상품 이름)로 그린다. 실물을 모르는데 비슷하다고 하지 않는다.
   - 카드사·브랜드 이름은 앱 글꼴로 적는다. 카드번호·사람 이름·유효기간은 그리지 않는다.
   - 카드 더하기: 실물 사진을 옆에 두고 art 함수 하나 + ART에 [이름 규칙, 그림] 한 줄 + tests/cardart.test.js에 이름 한 줄.
   좌표: 172 x 108 (실물 85.6 x 54mm의 두 배). 색 규칙(노랑 둘)의 예외는 이 파일뿐 — 물건의 색이라서다. */
(function (root) {
  const W = 172, H = 108;
  const esc = (s) => String(s || '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  // bg: 바탕 색들(왼쪽 위 → 오른쪽 아래), ink: 글자색, art: 바탕 위 무늬(배열이면 그대로 이어 붙임)
  const ISS = [
    [/네이버/, { bg: ['#1c1d1f', '#0d0e0f'], ink: '#fff', tag: 'N pay', art: '<path d="M118 0h54v108H76z" fill="#03c75a"/>' }],
    [/카카오/, { bg: ['#ffe500', '#ffd900'], ink: '#191600', art: '<circle cx="146" cy="92" r="46" fill="#191600" opacity=".07"/>' }],
    [/토스/, { bg: ['#3a8bff', '#1b64da'], ink: '#fff', art: '<path d="M96 108C120 60 150 40 172 36v72z" fill="#fff" opacity=".12"/>' }],
    [/케이뱅크|K뱅크/i, { bg: ['#1a1f8f', '#0b0f5c'], ink: '#fff', art: '<path d="M172 0v108h-34L104 54l34-54z" fill="#ff5fa2" opacity=".85"/>' }],
    [/신한/, { bg: ['#2f6bff', '#0032c8'], ink: '#fff', art: '<circle cx="150" cy="20" r="62" fill="#fff" opacity=".1"/><circle cx="150" cy="20" r="36" fill="#fff" opacity=".12"/>' }],
    [/삼성/, { bg: ['#1f4fc4', '#0b1f66'], ink: '#fff', art: '<path d="M0 108L108 0h64v14L64 108z" fill="#fff" opacity=".08"/>' }],
    [/현대/, { bg: ['#2b2b2e', '#0e0e10'], ink: '#fff', art: '<path d="M0 78h172v1H0z" fill="#fff" opacity=".25"/>' }],
    [/KB|국민/i, { bg: ['#6b6157', '#453d36'], ink: '#fff', art: '<path d="M172 40v68H88z" fill="#ffbc00"/>' }],
    [/롯데|LOCA/i, { bg: ['#e8232e', '#a80f1d'], ink: '#fff', art: '<path d="M172 0v108h-58z" fill="#000" opacity=".16"/>' }],
    [/하나/, { bg: ['#00a19b', '#006a6b'], ink: '#fff', art: '<path d="M60 108c10-44 52-74 112-76v76z" fill="#fff" opacity=".13"/>' }],
    [/우리/, { bg: ['#2f9be6', '#0a5bab'], ink: '#fff', art: '<path d="M0 88c50-34 110-34 172-6v26H0z" fill="#fff" opacity=".18"/>' }],
    [/NH|농협/i, { bg: ['#0a9a4f', '#04683a'], ink: '#fff', art: '<path d="M172 60v48H84c22-34 52-48 88-48z" fill="#ffd400"/>' }],
    [/IBK|기업/i, { bg: ['#1f6fd6', '#083a8c'], ink: '#fff', art: '<path d="M120 0h20l-40 108H80z" fill="#fff" opacity=".14"/>' }],
    [/BC|비씨|바로/i, { bg: ['#f4465a', '#c01a33'], ink: '#fff', art: '<circle cx="172" cy="108" r="70" fill="#fff" opacity=".12"/>' }],
    [/새마을|MG/i, { bg: ['#1482c8', '#07507f'], ink: '#fff', art: '<circle cx="146" cy="84" r="40" fill="#7ac143" opacity=".85"/>' }],
    [/우체국/, { bg: ['#ee4a36', '#b9271c'], ink: '#fff', art: '<path d="M96 0h76v44z" fill="#fff" opacity=".14"/>' }],
    [/씨티|citi/i, { bg: ['#1d6fc2', '#0a3b75'], ink: '#fff', art: '<path d="M60 30c30-24 74-24 104 0" fill="none" stroke="#e8343a" stroke-width="5"/>' }],
  ];
  const PLAIN = { bg: ['#6a6a72', '#3c3c42'], ink: '#fff', art: '' };
  /* 실물을 보고 그린 카드: [이름 규칙, 그림]. 글자·칩까지 art가 다 그린다 */
  const ART = [];
  const chip = (x = 18, y = 42, c = '#e6cf94') => `<g transform="translate(${x} ${y})"><rect width="24" height="18" rx="4" fill="${c}"/><path d="M0 6h8v6H0M24 6h-8v6h8M8 0v18M16 0v18" fill="none" stroke="#000" stroke-opacity=".32" stroke-width=".9"/></g>`;
  /* ── 실물을 보고 그린 카드 (2026-12-26 카드고릴라 플레이트 사진 기준) ──
     v:true = 세로 카드(108 x 172). art(id)는 그 카드만의 그라데이션 이름에 id를 붙인다. 손글씨 캐릭터 그림(토심이 등)은 그리지 않는다 */
  const T = (x, y, s, t, o = {}) => `<text x="${x}" y="${y}" font-size="${s}" font-weight="${o.w || 600}"${o.c ? ` fill="${o.c}"` : ''}${o.a ? ` text-anchor="${o.a}"` : ''}${o.len ? ` textLength="${o.len}" lengthAdjust="spacingAndGlyphs"` : ''}${o.x ? ' ' + o.x : ''}>${esc(t)}</text>`;
  const R = (x, y, w, h, c, o = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" ${o}/>`;
  const C = (x, y, r, c, o = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" ${o}/>`;
  const P = (d, c, o = '') => `<path d="${d}" fill="${c}" ${o}/>`;
  const S = (d, c, w, o = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" ${o}/>`;
  const G = (tr, s) => `<g transform="${tr}">${s}</g>`;
  const rad = (id, cx, cy, r, c) => `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${cx}" cy="${cy}" r="${r}"><stop stop-color="${c}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`;
  const chipV = (x, y, c = '#cfd1d3') => G(`translate(${x} ${y})`, `<rect width="16.6" height="22.4" rx="3" fill="${c}" stroke="#55585c" stroke-width=".5"/>` + S('M0 7h16.6M0 15.4h16.6M5.6 0v7M11 0v7M5.6 15.4v7M11 15.4v7', '#6d7075', '.5'));
  const chipH = (x, y) => G(`translate(${x} ${y})`, '<rect width="22" height="16.6" rx="3" fill="#d5d6d8" stroke="#55585c" stroke-width=".5"/>' + S('M7 0v16.6M15 0v16.6M0 5.6h7M0 11h7M15 5.6h7M15 11h7', '#6d7075', '.5'));
  const MC = (x, y, r) => C(x, y, r, '#e60012') + C(x + r * 1.25, y, r, '#f79e1b') + P(`M${x + r * 0.625} ${y - r * 0.78}a${r} ${r} 0 0 1 0 ${r * 1.56}a${r} ${r} 0 0 1 0 ${-r * 1.56}z`, '#eb5a10');
  const PLANE = 'M0-9c1.2 0 1.7 1.5 1.7 3v3.6L9 2.4v2.2L1.7 2.2v4l2.4 2v1.5L0 8.6l-4.1 1.1V8.2l2.4-2v-4L-9 4.6V2.4l7.3-4.8V-6c0-1.5.5-3 1.7-3z';

  const FLY = [['11:05', 'LHR', '907'], ['11:20', 'CDG', '901'], ['12:10', 'JFK', '081'], ['12:25', 'LAX', '017'], ['12:30', 'BOS', '091'], ['12:45', 'MAD', '913'], ['13:00', 'SEA', '019'], ['13:10', 'BKK', '653'], ['13:25', 'HKG', '607']];
  const mileage = (id) => {
    const m = 'font-family="ui-monospace,Menlo,Roboto Mono,monospace"';
    return `<defs><pattern id="${id}d" width="1.1" height="1.1" patternUnits="userSpaceOnUse"><path d="M0 0h1.1M0 0v1.1" stroke="#000" stroke-width=".62"/></pattern></defs>`
      + C(8.4, 8.6, 2.2, 'none', 'stroke="#9a9a9a" stroke-width=".7"') + T(12.2, 10.3, 4.3, 'KOREAN AIR', { c: '#a5a5a5', w: 700, len: 25.6 }) + T(12.2, 17.4, 7, 'SKYPASS', { c: '#8f8f8f', w: 400, len: 34 })
      + R(93, 8.6, 2.6, 3.4, '#777') + C(94.3, 7, 1.1, '#777') + P('M96.6 6h2.4a3 3 0 0 1 0 6h-2.4z', '#777')
      + R(6.8, 24.3, 7.6, 7.6, '#f7c600', 'rx="1.2"') + G('translate(10.6 28.1) rotate(45) scale(.33)', P(PLANE, '#111')) + T(6.6, 40.6, 8.2, 'Departures', { w: 800, len: 44.6 }) + chipV(54.3, 18.8)
      + T(6.6, 50, 2.5, 'TIME', { w: 800 }) + T(45, 50, 2.5, 'DESTINATION', { w: 800, len: 14.6 }) + T(70.7, 50, 2.5, 'FLIGHT', { w: 800, len: 7.4 })
      + FLY.map(([t, d, n], i) => { const y = 60 + i * 10.85; return R(6.6, y - 8, 95.6, 8.2, '#1d1d1d') + T(6.6, y, 10.6, t, { w: 700, len: 31, x: m }) + T(45, y, 10.6, d, { w: 700, c: '#ffe100', len: 18.4, x: m }) + T(70.7, y, 10.6, 'KE', { w: 700, c: '#ffe100', len: 12, x: m }) + T(84, y, 10.6, n, { w: 700, len: 18.2, x: m }); }).join('')
      + R(0, 51.5, 108, 97, `url(#${id}d)`) + T(6, 164.4, 5.3, 'Samsung Card', { c: '#9b9b9b', len: 36 }) + T(102, 157.4, 5.9, '& MILEAGE', { a: 'end', w: 700, len: 31 }) + T(102, 164.6, 5.9, 'PLATINUM', { a: 'end', w: 700, len: 31 });
  };
  const marriott = (id) => `<defs><radialGradient id="${id}r" gradientUnits="userSpaceOnUse" cx="73.6" cy="133" r="2.7" spreadMethod="repeat"><stop stop-color="#5a6c9c" stop-opacity=".5"/><stop offset=".3" stop-color="#5a6c9c" stop-opacity="0"/><stop offset=".85" stop-color="#5a6c9c" stop-opacity="0"/><stop offset="1" stop-color="#5a6c9c" stop-opacity=".5"/></radialGradient></defs>${R(0, 0, 108, 172, `url(#${id}r)`)}`
    + T(5.8, 10.6, 5.6, 'Samsung Card', { w: 700, len: 36.5 }) + chipV(54, 19.2)
    + S('M0 152.4C14 142 28 118.6 35 117.6S30.5 133 26.8 146.4C35 142 43.5 130.6 48.5 131.2S43.5 141 46.3 146C52 149.5 64 141 71.9 135', '#d9dadd', 1.5, 'stroke-linecap="round" stroke-linejoin="round"') + C(73.6, 133.2, 2, 'none', 'stroke="#e6e6e8" stroke-width="1"')
    + T(74.2, 113.6, 4.3, 'MARRIOTT', { a: 'middle', w: 700, len: 27, c: '#e4e4e6' }) + T(55.6, 122, 8.6, 'BONVOY', { w: 800, len: 37.5, c: '#e4e4e6' }) + R(81, 122.6, 4.8, 0.9, '#e0a558')
    + '<rect x=".7" y=".7" width="106.6" height="170.6" rx="8" fill="none" stroke="#a9adb8" stroke-width="1"/>';
  const hilton = (id) => `<defs><pattern id="${id}p" width="34" height="8" patternUnits="userSpaceOnUse">${T(0, 3, 2.5, 'FOR THE STAY', { c: '#dedad6', len: 15.4 })}${T(17, 3, 2.5, 'FOR THE STAY', { c: '#dedad6', len: 15.4 })}${T(-6, 7, 2.5, 'FOR THE STAY', { c: '#dedad6', len: 15.4 })}${T(11, 7, 2.5, 'FOR THE STAY', { c: '#dedad6', len: 15.4 })}${T(28, 7, 2.5, 'FOR THE STAY', { c: '#dedad6', len: 15.4 })}</pattern></defs>${R(0, 0, 108, 172, `url(#${id}p)`)}`
    + '<rect x="6.9" y="19.5" width="41.6" height="16" fill="#f0eeeb" stroke="#a7a7a7" stroke-width=".8"/>' + T(27.7, 31.2, 12.5, 'Hilton', { a: 'middle', w: 700, c: '#9c9c9c', len: 35, x: 'font-family="Georgia,Noto Serif,serif"' }) + R(14.5, 33, 26.5, 5, '#f0eeeb') + T(27.7, 37.2, 4, 'HONORS', { a: 'middle', w: 700, c: '#9c9c9c', len: 24.5 })
    + chipV(55.4, 17.2, '#d8dadb') + T(6.6, 164.2, 5.8, '롯데카드', { c: '#9d9d9d', w: 700, len: 22 }) + R(75.3, 138.3, 26, 26, '#0a70b8') + T(75.6, 150.4, 5.4, 'AMERICAN', { w: 900, len: 24 }) + T(80.3, 156.2, 5.4, 'EXPRESS', { w: 900, len: 21 });
  const namuh = () => R(0, 0, 108, 15.3, '#7ba7d9') + R(0, 15.3, 108, 65.6, '#012b28') + R(0, 80.9, 108, 43, '#f07c82') + R(0, 123.9, 108, 48.1, '#aecd2a')
    + T(5.7, 10.2, 5, 'LOTTECARD', { w: 800, c: '#012b28', len: 38 }) + S('M74.5 11V8.2a1.9 1.9 0 0 1 3.8 0V11', '#012b28', 1.5) + T(81, 10.8, 6.4, 'namuh', { w: 800, c: '#012b28', len: 22.5 })
    + G('translate(1 73) skewX(-9)', T(-1, -1.5, 67, 'SHIFT', { w: 900, len: 102, x: 'stroke="#fff" stroke-width="4.5"' })) + T(6.5, 117, 42, 'NAMUH', { w: 900, c: '#012b28', len: 95, x: 'stroke="#012b28" stroke-width="4"' }) + chipV(54.7, 15.5, '#dcdcdc') + MC(76, 154.2, 11.2);
  const travlog = (id) => {
    const k = 'stroke="#1f1614" stroke-width=".9" paint-order="stroke"', o = (c, w) => T(28, 134, 23, 'travlog', { w: 900, c, len: 86, x: `stroke="${c}" stroke-width="${w}" stroke-linejoin="round"` });
    return `<defs><path id="${id}a" d="M74.4 99A25 25 0 1 0 72.4 52.8"/></defs>` + T(4.4, 10.2, 5.4, 'HANA CARD', { c: '#b9b3b0', len: 33 })
      + G('translate(71.5 11.5) rotate(-11)', R(-23.5, -9, 47, 18, '#f98079', 'rx="2.5"') + T(-19, 5.2, 14, 'I', { w: 900, c: '#fff0e6' }) + P('M-8 5C-15-1-14-6-10.7-6-9-6-8-4.5-8-4.5S-7-6-5.3-6C-2-6-1-1-8 5z', '#ffc4c4') + T(1, 5.2, 14, 'KOR', { w: 900, c: '#fff0e6', len: 21 }))
      + P('M39.5 70.5C18 63 1 47 1 31 1 15 19 11 27 21 34 9 56 14 56.5 33 57 48 46 60 39.5 70.5z', '#ff3db0')
      + G('translate(6.5 45) rotate(-14)', T(0, 0, 18, 'HANA', { w: 900, c: '#ff6f61', len: 47, x: k })) + G('translate(11 60.5) rotate(-20)', T(0, 0, 11.5, 'TRAVLOG', { w: 900, c: '#27d3b4', len: 45, x: k })) + P('M37 66.5c-5-3-5-7-2.3-7.2 1.5 0 2.2 1.2 2.2 1.2s.8-1.4 2.3-1.2c2.700.4 2 4.7-2.2 7.2z', '#ff9ad0', 'stroke="#1f1614" stroke-width=".5"')
      + G('translate(91 33) rotate(42) scale(1.55)', P(PLANE, '#8f6fdc', 'stroke="#1f1614" stroke-width=".5"')) + S('M79 31l5-4M81 35l4-3', '#8f6fdc', 0.7)
      + C(83, 75.5, 28, '#ffe900') + `<text font-size="10" font-weight="900" fill="#1f1614"><textPath href="#${id}a" textLength="95">BON VOYAGE</textPath></text>` + P('M60 57.5C74 57 88 65 89.5 71L83.5 80C80 70 70 62 60 57.5z', '#ff7a6e', 'stroke="#1f1614" stroke-width=".6"') + S('M83 80l-6 6 10 3 2.5-18M79 84l9 4', '#1f1614', 1.2)
      + P('M4 53c1 7 4 10 12 11-7 2-10 5-11 13-2-7-5-9-12-10 7-2 10-6 11-14z', '#2fd637')
      + G('translate(29 77.5) rotate(-10)', R(-27, -9, 54, 18, '#6fc6ea', 'stroke="#1f1614" stroke-width=".8"') + C(-17.5, 0, 7.5, 'none', 'stroke="#1f1614" stroke-width=".7"') + S('M-25 0h15M-17.5-7.5v15M-21-6.5c3 4 3 9 0 13M-14-6.5c-3 4-3 9 0 13', '#1f1614', 0.6) + T(-7, -1, 7, 'FOREIGN', { w: 800, c: '#1f1614', len: 32 }) + T(-7, 7, 7, 'EXCHANGE', { w: 800, c: '#1f1614', len: 32 }))
      + C(21, 111, 23.5, '#2fd637') + S('M21 87.5v47M-2 105c14-5 32-5 46 0M-1 121c14 4 30 4 44 0M10 90c-7 13-7 29 0 42M32 90c7 13 7 29 0 42', '#1f1614', 0.7) + R(2, 105.5, 37, 12.5, '#2fd637') + T(2, 116.5, 13, '$£€¥', { w: 800, c: '#1f1614', len: 36 })
      + C(63.5, 104, 21.8, '#25bfa8', 'stroke="#1f1614" stroke-width="1"') + `<defs><path id="${id}b" d="M47.5 107.5A16 16 0 0 1 79.5 107.5"/></defs><text font-size="5.8" font-weight="800" fill="#1f1614"><textPath href="#${id}b" textLength="48">HANA MONEY</textPath></text>` + T(63, 113.5, 21, 'M', { a: 'middle', w: 900, c: '#1f1614' })
      + G('rotate(-6 66 128)', o('#ff6aa8', 11) + o('#ffb02e', 8.5) + o('#ffe95e', 6) + o('#58b7f2', 3) + o('#fff', 1.4))
      + G('translate(30.5 153) rotate(7)', '<ellipse rx="30" ry="11.5" fill="#8c69d6"/>' + T(0, 6, 17, 'WORLD', { a: 'middle', w: 900, c: '#ffe900', len: 55, x: k })) + MC(76, 153.5, 11.2) + chipV(55, 18.8, '#e3e3e3');
  };
  // 원더카드: 바탕 빛 두 군데와 오른쪽 입체 무늬만 종류마다 다르다
  const wonder = (a, b, motif, v2 = true) => (id) => `<defs>${rad(id + 'a', 18, 4, 88, a)}${rad(id + 'b', 132, 116, 78, b)}<clipPath id="${id}c"><ellipse cx="172" cy="53" rx="64" ry="53"/></clipPath></defs>${R(0, 0, 172, 108, `url(#${id}a)`)}${R(0, 0, 172, 108, `url(#${id}b)`)}<g clip-path="url(#${id}c)">${motif}</g>` + chipH(19.6, 37) + G('translate(12.5 32) rotate(-90)', T(0, 0, 5, 'Hana Card', { c: '#fff', x: 'opacity=".3"' })) + T(102.5, 52.6, 8.2, 'ONE THE CARD', { a: 'end', w: 300, len: 55 }) + (v2 ? T(102.5, 61.8, 8.2, '2.0', { a: 'end', w: 300 }) : '');
  const rings = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
  const LIVING = C(172, 53, 64, '#fff') + '<ellipse cx="174" cy="55" rx="65" ry="53" fill="#c8a06c"/>' + rings(9, (i) => C(178 + i * 1.5, 64 + i * 1.2, 60 - i * 5.5, 'none', 'stroke="#14090f" stroke-width="2"')) + C(168, 38, 44.5, '#fff') + C(170, 39, 44.5, '#7a3fae') + rings(9, (i) => S(`M${127 + i * 1.5} ${40 + i * 3.6}Q${146 + i} ${12 + i * 6} 174 ${9 + i * 7}`, '#0d0613', 2.5));
  const DAILY = C(172, 54, 64, '#e6eef0') + rings(6, (i) => C(172, 54, 62 - i * 10, ['#b7c8cd', '#1a1012', '#a9bcc2', '#3a0d0c', '#d43c12', '#2a0605'][i], 'stroke="#f4f8f8" stroke-width="1.2"')) + S('M122 0v108M138 0v108M154 0v108M100 34h72M100 74h72', '#100a0c', 2.2);
  const FREE = rings(4, (i) => S(`M${108 + i * 21} 64a${64 - i * 20} ${62 - i * 19} 0 0 1 ${64 - i * 20} ${-62 + i * 19}`, ['#fff', '#0a72b5', '#9fd3b4', '#1b7a3a'][i], 9) + S(`M${116 + i * 19} 64a${60 - i * 19} ${44 - i * 13} 0 0 0 ${60 - i * 19} ${44 - i * 13}`, ['#0a72b5', '#8fc7a6', '#0b2f7a', '#8fc7a6'][i], 8));
  const LIFE = rings(6, (r) => rings(24, (i) => { const g = (90 + i * 7.5) * Math.PI / 180, q = 62 - r * 10, x = 172 + q * Math.cos(g), y = 54 - q * Math.sin(g) * 0.95; return `<path d="M${x.toFixed(1)} ${y.toFixed(1)}l${(2.5 - r * 0.2).toFixed(1)} ${(-9 + r * 1.3).toFixed(1)}" stroke="${['#eefcff', '#c5dfe5', '#8fbcc7', '#5f97a5', '#3c7382', '#285563'][r]}" stroke-width="${(4.2 - r * 0.6).toFixed(1)}" stroke-linecap="round"/>`; }));
  const die = (x, y, s, r) => G(`translate(${x} ${y}) scale(${s}) rotate(${r})`, P('M0-9l8 4v9l-8 5-8-5v-9z', '#fff', 'stroke="#c9d3da" stroke-width=".4"') + P('M0 0l8-5v9l-8 5z', '#dfe6ea') + C(-4, -1, 1, '#222') + C(-4, 4, 1, '#222') + C(0, -4.5, 1.2, '#222') + C(3, 1, 0.9, '#222') + C(5.5, 3, 0.9, '#222'));
  const house = (x, y, c, c2) => G(`translate(${x} ${y})`, P('M-7-4L0-9 7-5V5L-1 8-7 5z', c) + P('M-1 8V-3L3-7 7-4V5z', c2));
  const soltravel = () => R(0, 0, 108, 172, '#fbe4a8') + P('M0 0h108v132L36 161.5 0 152z', '#8fd3f6') + P('M0 0h86L0 31.5z', '#e4f4fc') + P('M0 31.5L88 0h16L0 37.5z', '#0b6fc0') + S('M0 38.3L106 0', '#15171a', 1)
    + P('M0 92l30 13 78-30v57L36 161.5 0 152z', '#e4f4fc') + P('M0 92l30 13-30 22z', '#c9dc55') + P('M0 92l13 5.5L0 107z', '#ffc928') + P('M68 108l40-16v36l-19 7z', '#ffc928') + P('M30 105l26-10 12 23-26 10z', '#c9dc55')
    + S('M0 127l30-22 78-30M0 152l34-23M42 128l17 23M57 113l31 21M68 108l21 26M68 108l40-16', '#15171a', 0.8) + P('M0 150.5L36 160l72-29v6.5L36 168.5 0 158z', '#0b6fc0') + P('M0 158l36 10.5v3L0 161z', '#15171a') + P('M36 168.5l72-31v2.5L42 168.5z', '#15171a') + P('M0 145l26 17-14 10H0z', '#f7b500', 'stroke="#15171a" stroke-width=".7"')
    + P('M43 36l21-17 44 17v21l-18 6-46-17z', '#c98300') + P('M43 34l21-17 44 17v18l-18 9-46-17z', '#fbb515', 'stroke="#d79000" stroke-width=".6"') + P('M50 34l15-12 40 14-14 17z', 'none', 'stroke="#ffd978" stroke-width=".8"') + C(93, 40, 5, 'none', 'stroke="#ffd978" stroke-width="1.2"')
    + '<ellipse cx="15.5" cy="51" rx="8.5" ry="4" fill="#dba400"/><ellipse cx="14" cy="48" rx="8.5" ry="4" fill="#ffd93b"/><ellipse cx="56" cy="1.5" rx="8" ry="3.6" fill="#ffd93b"/>'
    + P('M0 73V58c5-2 7 2 7 4 6-1 8 6 2 9z', '#fff') + P('M0 78c6-2 10 3 8 7l-8 1zM108 72c-7 0-7 6 0 8z', '#5f7f93')
    + G('translate(21 77) rotate(-21)', T(0, 0, 25, 'SOL', { w: 800, c: '#0c3c9c', len: 50 })) + G('translate(27 90) rotate(-21)', T(0, 0, 15, 'TRAVEL', { w: 800, len: 76 }))
    + die(25.5, 32, 1, 10) + die(85, 87, 0.95, -6) + C(18, 97, 8, '#f7a8cf') + C(14, 103, 6, '#f9bcd9') + C(27, 104, 8.5, '#fbc6df') + S('M18 104v13M27 111v11', '#a5672f', 1.7)
    + S('M36.5 93v28', '#fff', 2) + P('M37.5 93.5l16-5.5v9.5l-16 6z', '#0b66b5') + T(39, 101, 3.4, 'EXCHANGE', { w: 800, len: 13.5, x: 'transform="rotate(-20 39 101)"' }) + house(48.5, 112, '#f7e017', '#cdb400') + house(63, 110, '#ee1c25', '#b5121b') + house(103, 93, '#ee1c25', '#b5121b')
    + P('M31 149l5-3 1 2 22-9-1-2 7 1-4 6-1-2-22 9 1 2z', '#ee1c25') + G('translate(40 136) rotate(62) scale(1.7)', P(PLANE, '#15171a', 'opacity=".25" transform="translate(2 1)"') + P(PLANE, '#fff', 'stroke="#aab4bb" stroke-width=".4"')) + T(53, 126, 3.3, 'AIRPORT LOUNGE', { w: 800, c: '#15171a', len: 26, x: 'transform="rotate(-21 53 126)"' }) + T(81, 108, 4.2, 'ATM', { w: 800, c: '#15171a', x: 'transform="rotate(-21 81 108)"' })
    + P('M0 121c7-3 14 1 15 7 2 5-8 6-15 5z', '#fff') + T(4.6, 11.4, 6.6, 'ShinhanCard', { w: 800, c: '#15171a', len: 38.5 }) + T(4.6, 19, 6.4, 'Check', { w: 500, c: '#15171a', len: 17 }) + T(102.5, 11.6, 7.5, 'SOL', { a: 'end', w: 800, c: '#15171a', len: 11.5 }) + T(102.5, 18.6, 6.2, 'Travel', { a: 'end', w: 700, c: '#15171a', len: 17.5 }) + chipV(53.5, 18, '#c3c6c8');
  const ke060 = (id) => `<defs>${rad(id + 'a', 0, 72, 70, '#f2d79c')}${rad(id + 'b', 100, 62, 74, '#cf3565')}${rad(id + 'c', 70, 172, 92, '#46407f')}${rad(id + 'd', 0, 160, 74, '#2d6da8')}</defs>${['c', 'd', 'b', 'a'].map((k) => R(0, 0, 108, 172, `url(#${id}${k})`)).join('')}`
    + R(0, 21.5, 5.8, 128, '#39b3ea') + R(102.2, 21.5, 5.8, 128, '#39b3ea') + [[0, 0.8], [2.3, 1], [4.8, 1.2], [7.5, 1.3], [10.6, 1.5], [13, 0.8], [16, 5.3]].map(([y, h]) => R(16, y, 76, h, '#fff')).join('')
    + P('M25.5 31h6v33.5h-6zM32.5 46.5L43 31h8.3L38.5 49.3l-2 3-4 4zM39.5 50l3.6-4 9 18.5h-7.5z', '#fff') + P('M57 31h6.5v33.5H57zM64.5 31h8v5.6h-8zM73.5 31h9.5v5.6h-9.5zM64.5 44.5h6v6.2h-6zM71.5 44.5H76v6.2h-4.5zM64.5 58.5h7v6h-7zM72.5 58.5h4v6h-4zM77.5 58.5H83v6h-5.5z', '#fff') + chipV(54.8, 19.4, '#c9c4c2')
    + T(25, 76, 3.7, 'FLIGHT', { len: 13 }) + T(25, 82.6, 5.4, 'KE081', { w: 700, len: 18.3 }) + T(57.8, 76, 3.7, 'DESTINATION', { len: 25 }) + T(57.8, 82.6, 5.4, 'JFK', { w: 700, len: 9.5 }) + R(16, 92.3, 76, 0.7, '#fff') + R(16, 116.3, 76, 0.7, '#fff')
    + C(29.3, 104.6, 4, 'none', 'stroke="#fff" stroke-width="1"') + S('M26 106.5c2.5 1.5 3.5-3.5 6.5-3.5', '#fff', 1) + T(37, 107, 6.8, 'KOREAN AIR', { w: 700, len: 46 }) + T(25.3, 132, 5.3, 'SKY', { len: 10.5 }) + T(25.3, 138.3, 5.3, 'PRIORITY', { len: 25.5 }) + T(83, 137.7, 11.5, 'T2', { a: 'end', w: 500, len: 14 })
    + rings(30, (i) => { const x = 16 + i * 2.56, w = [0.7, 1.5, 0.6, 1.8, 1.1, 0.5][(i * 7) % 6]; return R(x.toFixed(1), x > 33 && x < 73 ? 158.5 : 150, w, 22, '#fff'); }) + '<rect x="35" y="150.3" width="37.5" height="8" rx="1.5" fill="#4a5a92" stroke="#fff" stroke-width=".7"/>' + T(53.8, 156.4, 5, 'Hyundai Card', { a: 'middle', w: 700, len: 31.5 });
  const nMark = (x, y, w, c) => G(`translate(${x} ${y}) scale(${w / 32})`, P('M0 0h10.5L21.5 16V0H32v32H21.5L10.5 16v16H0z', c));
  const npayCard = () => S('M22-6a33 25 0 0 0 64 0', '#000', 0.55) + '<ellipse cx="54" cy="39.4" rx="35.4" ry="8.2" fill="#000"/><circle cx="54" cy="117" r="35.4" fill="#000"/><ellipse cx="54" cy="74" rx="36.5" ry="15" transform="rotate(18 54 74)" fill="#03e05f" stroke="#000" stroke-width=".55"/><circle cx="54" cy="117" r="35.4" fill="none" stroke="#000" stroke-width=".55"/><ellipse cx="54" cy="168" rx="35.4" ry="11.5" fill="none" stroke="#000" stroke-width=".55"/>'
    + nMark(38, 101, 32, '#03e05f') + C(96.5, 13, 5.9, '#000') + nMark(93.9, 10.4, 5.2, '#03e05f') + G('translate(93.6 21) rotate(90)', T(0, 0, 10, 'pay', { w: 800, c: '#000', len: 18.5 })) + G('translate(5.8 6.5) rotate(90)', T(0, 0, 3.3, '< GLOBAL PREPAID', { w: 700, c: '#000', len: 31 })) + chipV(54.3, 18.4, '#e6e6e6');
  const npayHana = () => P('M0 0h16L0 14z', '#ff3f77') + chipV(54.3, 18.5, '#d5d9d6') + R(7.6, 152, 12.6, 12.6, '#d6e6da') + nMark(11, 155.4, 5.8, '#03c94a') + T(23.4, 161.8, 10, 'Pay', { w: 600, c: '#d6e6da', len: 17 });
  const mrlife = () => rings(48, (i) => { const a0 = i * 7.5, m = (a0 + 3.75) * Math.PI / 180, l = 0.5 + 0.5 * Math.cos(2 * m), k = a0 > 40 && a0 < 60 ? 0 : l, p = (a) => `${(54 + 130 * Math.cos(a * Math.PI / 180)).toFixed(1)} ${(84 + 130 * Math.sin(a * Math.PI / 180)).toFixed(1)}`; return P(`M54 84L${p(a0)}L${p(a0 + 8)}z`, `rgb(${Math.round(182 + 70 * k)} ${Math.round(8 + 14 * k)} 4)`); })
    + T(6, 28.7, 30, 'Mr.Life', { w: 800, c: '#141212', len: 96 }) + chipV(36.5, 131.5, '#e2e2e2') + T(101.5, 165, 6.4, 'ShinhanCard', { a: 'end', w: 700, c: '#f3d9d6', len: 38.5 });
  const alphaS = () => P('M26 6h76v26.2H32.2v40.3H102v72.5L82 165.5H6.3v-26.3H76V98.8H6.3V26z', '#ff5520') + chipV(55.5, 19, '#d3cfd2');
  const superC = () => '<rect x=".5" y=".5" width="107" height="171" rx="8" fill="none" stroke="#f0003c" stroke-width="1"/>' + P('M56 0h16v1.5q0 1.8-2 1.8H58q-2 0-2-1.8z', '#f0003c') + T(7.5, 12.5, 5.3, 'WOORI CARD', { w: 800, c: '#7fc3c6', len: 32, x: 'font-style="italic"' }) + T(102.5, 12.3, 5, '카드의정석2', { a: 'end', w: 700, c: '#e6ffff', len: 25.5 }) + chipV(55.7, 19.8, '#c9cbc6') + G('translate(-7 67) rotate(49)', T(0, 0, 50, 'SUPER', { w: 900, c: '#f0003c', len: 150, x: 'stroke="#f0003c" stroke-width="3"' }));
  const moving = () => rings(13, (r) => { const y = [58.5, 62.5, 66.5, 71.2, 77.3, 84.5, 92.5, 101, 109, 118.5, 129, 142.5, 157][r], sp = [1.4, 2.6, 4.2, 5.9, 7.8, 9.1, 9.6, 11.6, 13.5, 15.8, 18.5, 21.5, 25][r], n = [6, 5, 5, 5, 5, 5, 5, 4, 4, 3, 3, 2, 1][r], s = 0.25 + r * 0.3; return rings(2 * n + 1, (i) => { const k = i - n; return `<ellipse cx="${(54 + k * sp).toFixed(1)}" cy="${y}" rx="${s.toFixed(2)}" ry="${(s * 0.72).toFixed(2)}" fill="#fff" opacity="${Math.max(0.35, (0.45 + r * 0.05) - Math.abs(k) * 0.05 + (k ? 0 : 0.2)).toFixed(2)}"/>`; }); }) + T(6, 14.6, 10, 'MOVING', { w: 900, c: '#e2e2e2', len: 47, x: 'font-style="italic"' }) + T(102.5, 11, 5.4, 'Hana Card', { a: 'end', w: 600, len: 26 }) + chipV(54.6, 18.6, '#dcdcdc');
  const idSelect = (id) => `<defs><linearGradient id="${id}h"><stop stop-color="#c6c3ea"/><stop offset=".45" stop-color="#b8dff2"/><stop offset=".8" stop-color="#cfe6e0"/><stop offset="1" stop-color="#c9b9e6"/></linearGradient></defs>` + T(5.5, 10.3, 5.6, 'Samsung Card', { w: 700, c: '#cfd0d2', len: 36.5 }) + R(93, 8.2, 2.6, 3.2, '#cfd0d2') + C(94.3, 6.6, 1.2, '#cfd0d2') + P('M96.7 5.5h2.3a3 3 0 0 1 0 6h-2.3z', '#cfd0d2') + chipV(54, 18.5, '#a3a9ae')
    + [[67.5, 1, '#d7d9db'], [88, 0.8, `url(#${id}h)`], [100.5, 0.38, '#d7d9db'], [107, 0.04, '#d7d9db'], [112.5, -0.36, '#d7d9db'], [125, -0.8, '#d7d9db'], [145, -1, '#d7d9db']].map(([y, s, c]) => G(`translate(4.5 ${y}) scale(1 ${s})`, T(0, 0, 27.5, 'SELECT', { w: 900, c, len: 98, x: `stroke="${c}" stroke-width="1"` }))).join('');
  const kbankHide = (id) => `<defs><radialGradient id="${id}k" gradientUnits="userSpaceOnUse" cx="66" cy="84" r="46" gradientTransform="matrix(1 0 0 2.6 0 -134)"><stop stop-color="#e9eeea"/><stop offset=".3" stop-color="#c3cbc7"/><stop offset=".55" stop-color="#6b7773" stop-opacity=".8"/><stop offset="1" stop-color="#030d0d" stop-opacity="0"/></radialGradient></defs>${R(0, 0, 54, 172, `url(#${id}k)`)}` + T(6.8, 13.6, 8, 'Kbank', { w: 800, c: '#c9cccb', len: 24 }) + T(101, 12.8, 7, 'baro card', { a: 'end', w: 500, c: '#c9cccb', len: 30.5 }) + chipV(54.5, 20, '#d9d9d9');
  const goodday = () => T(7.6, 13, 6.6, 'KB국민카드', { w: 700, c: '#4a2a10', len: 41 }) + T(7.6, 24.2, 7, 'GOOD DAY', { w: 500, c: '#4a2a10', len: 40.5 }) + S('M10.3 44l-3.3 4 3.3 4', '#4a2a10', 1.6) + G('translate(16.5 36.5) scale(1.18 1.4)', chipH(0, 0)) + S('M49 48h84.5M147.5 48H162M136 48a6.6 6.6 0 0 1 13 0M142.5 39v-3.8M135 41.5l-2-2.5M150 41.5l2-2.5', '#d4470f', 1.5);
  const wesh = () => P('M0 119c22 18 86 18 108 0v23H0z', '#a5d0bb') + R(0, 141, 108, 31, '#c1ddd0') + T(5.5, 11.5, 7.2, 'KB국민카드', { w: 700, c: '#9fd2bb', len: 34.5 }) + S('M57 9l3.5-3.2L64 9', '#9fd2bb', 1.5) + chipV(53.5, 17, '#c9cbc8') + T(6.5, 152, 7.5, 'My', { w: 600, c: '#1b1b1b' }) + T(6.5, 161, 7.5, 'WE:SH', { w: 600, c: '#1b1b1b', len: 24 });
  const tree = (x, y, c = '#8db79a') => `<ellipse cx="${x}" cy="${y}" rx="4.5" ry="6" fill="${c}"/>` + S(`M${x} ${y}v10`, '#8a7a62', 1);
  const shop = (x, y, w, h, c, sign) => R(x, y, w, h, c) + R(x - 1, y - 3, w + 2, 4, sign) + R(x + 2, y + 4, w * 0.3, h - 4, '#fff8ea') + R(x + w * 0.55, y + 4, w * 0.32, h * 0.45, '#cfe0dc');
  const likit = () => P('M20 4h66l14 6 4 40-6 40 4 40-14 30-24 8-16-12-10-30-16-40-4-40z', '#f6f1ea') + P('M70 4h12l4 40-10 26 8 40-8 30 26 20V4z', '#dfe3c9') + S('M34 20l10 140M58 4l2 150M22 60h70M24 86h62M34 114h52M20 36h60', '#fff', 3)
    + tree(43, 20) + tree(55, 10) + tree(40, 34) + tree(97, 22) + tree(97, 78) + tree(101, 70) + shop(92, 33, 11, 14, '#c9b58f', '#7f6a4e') + shop(21, 63, 19, 11, '#efe4cc', '#9aa79a') + shop(51, 66, 13, 13, '#d9b98a', '#6c7f74') + shop(37, 84, 20, 22, '#c9a77a', '#a88860') + shop(60, 95, 19, 11, '#f0dcb4', '#e5a540') + shop(49, 111, 17, 14, '#e3b374', '#b5803f') + shop(39, 127, 16, 12, '#8d7a63', '#6d5c48') + shop(59, 50, 11, 8, '#e6cfa4', '#7d9a87')
    + R(39, 87, 3, 14, '#eba53a') + R(53, 87, 3, 14, '#eba53a') + S('M71 141q14-22 34 2M70 143h36', '#b3aaa0', 1.2) + P('M46 146h7l2 16h-10z', '#eab23c') + P('M53 152h9l-1 10h-9z', '#b7afa8')
    + P('M9 172c0-14 2-26 6-34l-4-18 2-1 6 18c5 2 8 8 9 16l2 19z', '#7fb79c') + C(17, 133, 3.2, '#7fb79c') + P('M12.5 130l2-3 2 2.3 1.5-3 1.2 3.2 3-1-1.5 3.5z', '#7fb79c')
    + '<rect x="3.8" y="3.8" width="30" height="30" rx="4" fill="#dfe3c9" stroke="#fff" stroke-width="1.2"/>' + S('M18.8 5v27M5 18.8h27', '#fff', 0.9) + T(12, 16.5, 13, 'L', { a: 'middle', w: 900 }) + T(26, 16.5, 13, 'O', { a: 'middle', w: 900 }) + T(12, 31, 13, 'C', { a: 'middle', w: 900 }) + T(26, 31, 13, 'A', { a: 'middle', w: 900 }) + R(74, 3, 34, 8, '#dfe3c9') + T(103.5, 9.6, 6.2, 'LIKIT 1.5', { a: 'end', w: 900, len: 26 }) + chipV(55, 17.6);
  const four = () => R(67, 32, 46, 45, '#fff', 'opacity=".25"') + R(82, 46.5, 16, 16, '#5a5bd0', 'opacity=".7"') + T(6, 11, 6.4, 'SAMSUNG CARD', { w: 800, len: 53 }) + chip(19.6, 37.5, '#d9b25a') + S('M157 8L141 36h24M157.5 8v37', '#fff', 1.5);

  ART.push(
    [/^(?!.*(신한|현대|하나|롯데)).*(&|앤|엔)\s*(MILEAGE|마일리지)/i, { v: true, bg: ['#050505', '#000'], art: mileage }],
    [/^(?!.*(신한|클래식|베스트|더 클래식)).*(메리어트|marriott)/i, { v: true, bg: ['#080c22', '#0d132e'], art: marriott }],
    [/^(?!.*(프리미엄|premium)).*(힐튼|hilton)/i, { v: true, bg: ['#f2f0ed', '#efece9'], art: hilton }],
    [/롯데.*나무|나무.*롯데|나무\s*카드/, { v: true, bg: ['#012b28', '#012b28'], art: namuh }],
    [/^(?!.*(신용|SKYPASS|PRESTIGE|카카오|플러스|\+)).*(트래블로그|travlog)/i, { v: true, bg: ['#231917', '#1b1210'], art: travlog }],
    [/^(?!.*(\+|플러스)).*원더.*(LIVING|리빙)/i, { bg: ['#000', '#000'], art: wonder('#7d49b8', '#ff8a4a', LIVING) }],
    [/^(?!.*(\+|플러스)).*원더.*(DAILY|데일리)/i, { bg: ['#000', '#000'], art: wonder('#a5e6fb', '#f02424', DAILY) }],
    [/^(?!.*(\+|플러스)).*원더.*(FREE|프리)/i, { bg: ['#000', '#000'], art: wonder('#3868b8', '#6fc78c', FREE) }],
    [/^(?!.*(\+|플러스)).*원더.*(LIFE|라이프)/i, { bg: ['#000', '#000'], art: wonder('#a5eaff', '#4f8fa0', LIFE) }],
    [/^(?!.*(J|신용|제이)).*(SOL|쏠)\s*트래블/i, { v: true, bg: ['#8fd3f6', '#8fd3f6'], art: soltravel }],
    [/대한항공.*060/, { v: true, bg: ['#d9ab86', '#6f6f9c'], art: ke060 }],
    [/네이버페이\s*머니\s*하나|하나.*네이버페이\s*머니/, { v: true, bg: ['#04de50', '#03d94c'], art: npayHana }],
    [/네이버페이\s*머니\s*카드/, { v: true, bg: ['#03e05f', '#03e05f'], art: npayCard }],
    [/Mr\.?\s*Life|미스터\s*라이프/i, { v: true, bg: ['#c00c04', '#c00c04'], art: mrlife }],
    [/^(?!.*BOLD).*알파벳\s*카드\s*S/i, { v: true, bg: ['#a4f7cb', '#84f5b4'], art: alphaS }],
    [/정석\s*2\s*SUPER/i, { v: true, bg: ['#0bf7ff', '#0bf7ff'], art: superC }],
    [/MOVING.*ALL\s*DAY/i, { v: true, bg: ['#0a0a0a', '#020202'], art: moving }],
    [/iD\s*SELECT\s*ALL/i, { v: true, bg: ['#fdfaf8', '#faf7f5'], art: idSelect }],
    [/케이뱅크\s*히든/, { v: true, bg: ['#020f0f', '#010908'], art: kbankHide }],
    [/굿데이\s*카드|굿데이$/, { bg: ['#e67f28', '#e67f28'], art: goodday }],
    [/^(?!.*토심).*My\s*WE:?SH/i, { v: true, bg: ['#fff1e2', '#fff1e2'], art: wesh }],
    [/LIKIT\s*1\.5/i, { v: true, bg: ['#dfe3c9', '#dfe3c9'], art: likit }],
    [/삼성\s*카드\s*4\s*V4/, { bg: ['#1fa3cf', '#6f7fe0', '#7768d6'], art: four }],
  );

  function nameLines(c) {
    const iS = String(c.issuer || '').replace(/카드$|은행$|뱅크$/, '');
    let n = String(c.name || '').replace(/\s*\([^)]*\)/g, '').replace(/™|®/g, '').trim();
    const cut = [c.issuer, iS && iS + '카드', iS].filter(Boolean).reduce((s, x) => s.replace(x, ' '), n).replace(/\s+/g, ' ').trim();
    n = cut.replace(/\s*(신용|체크)?카드$/, '').trim() || cut || n;
    if (n.length <= 13) return [n];
    const w = n.split(' '), L = ['', '']; if (w.length < 2) return [n.slice(0, 13), n.slice(13, 26)];
    for (const x of w) { const i = !L[1] && (L[0] + x).length <= 13 ? 0 : 1; L[i] = (L[i] + ' ' + x).trim(); }
    return L.map((s) => s.slice(0, 18)).filter(Boolean);
  }
  let seq = 0;
  function find(c) {
    const s = `${c?.issuer || ''} ${c?.name || ''}`;
    const hit = ART.find(([rx]) => rx.test(s)); if (hit) return { ...hit[1], real: true };
    return (ISS.find(([rx]) => rx.test(c?.name || '') && /네이버/.test(c?.name || '')) || ISS.find(([rx]) => rx.test(c?.issuer || '')) || ISS.find(([rx]) => rx.test(c?.name || '')) || [0, PLAIN])[1];
  }
  /* 카드 한 장. 번호·이름 자리는 비워 둔다 */
  function svg(c) {
    const d = find(c), id = 'ca' + (++seq), n = d.bg.length - 1 || 1, w = d.v ? H : W, h = d.v ? W : H;
    let front;
    if (d.real) front = `<g fill="#fff">${d.art(id)}</g>`;
    else {
      const L = nameLines(c || {}), issuer = d.tag || String(c?.issuer || ''), size = L.length > 1 ? 13 : L[0] && L[0].length > 9 ? 14.5 : 18;
      front = `${d.art}${chip(14, 36)}<g fill="${d.ink}" letter-spacing="-.3">${issuer ? `<text x="14" y="23" font-size="10.5" font-weight="700" opacity=".92">${esc(issuer)}</text>` : ''}${L.map((t, i) => `<text x="14" y="${(L.length > 1 ? 81 : 92) + i * 15}" font-size="${size}" font-weight="800">${esc(t)}</text>`).join('')}</g>`;
    }
    return `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1">${d.bg.map((x, i) => `<stop offset="${i / n}" stop-color="${x}"/>`).join('')}</linearGradient></defs><rect width="${w}" height="${h}" fill="url(#${id})"/>${front}</svg>`;
  }
  const api = { svg, find, nameLines, ART, ISS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.GGBCardArt = api;
})(typeof window !== 'undefined' ? window : globalThis);
