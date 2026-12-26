/* 카드 그림: 실제 플레이트를 SVG로 그린다 (12-26 오너 "카드 이미지도 svg나 이런걸로 최대한 비슷하게").
   - 사진 파일을 쓰지 않는다: 오프라인에서도 뜨고, 가볍고, 어느 크기에서도 또렷하다.
   - ART = 실물을 보고 그린 카드. 여기 없는 카드는 ISS(카드사 대표색 + 상품 이름)로 그린다. 실물을 모르는데 비슷하다고 하지 않는다.
   - 로고는 베끼지 않고 이름을 글자로만 적는다. 카드번호·이름·유효기간은 그리지 않는다.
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
  /* 실물을 보고 그린 카드: [이름 규칙, 그림]. art에는 상품 이름 글자까지 다 그린다(text:true) */
  const ART = [];
  const chip = (x = 18, y = 42, c = '#e6cf94') => `<g transform="translate(${x} ${y})"><rect width="24" height="18" rx="4" fill="${c}"/><path d="M0 6h8v6H0M24 6h-8v6h8M8 0v18M16 0v18" fill="none" stroke="#000" stroke-opacity=".32" stroke-width=".9"/></g>`;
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
    const d = find(c), id = 'ca' + (++seq), L = d.text ? [] : nameLines(c || {}), n = d.bg.length - 1 || 1;
    const issuer = d.text ? '' : d.tag || String(c?.issuer || '');
    const size = L.length > 1 ? 13 : L[0] && L[0].length > 9 ? 14.5 : 18;
    const words = L.map((t, i) => `<text x="14" y="${(L.length > 1 ? 81 : 92) + i * 15}" font-size="${size}" font-weight="800">${esc(t)}</text>`).join('');
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1">${d.bg.map((x, i) => `<stop offset="${i / n}" stop-color="${x}"/>`).join('')}</linearGradient></defs>
<rect width="${W}" height="${H}" fill="url(#${id})"/>${d.art || ''}${d.chip === false ? '' : chip(...(d.chip || [14, 36]))}<g fill="${d.ink || '#fff'}" letter-spacing="-.3">${issuer ? `<text x="14" y="23" font-size="10.5" font-weight="700" opacity=".92">${esc(issuer)}</text>` : ''}${words}</g></svg>`;
  }
  const api = { svg, find, nameLines, ART, ISS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.GGBCardArt = api;
})(typeof window !== 'undefined' ? window : globalThis);
