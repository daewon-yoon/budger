/* 내용물의 색: 가게·분류·통장 아이콘에만 (v154, 2027-01-02 오너 "너무 흑배경에 흰 글자만 보이는데" → "1번: 검은 바탕에 색만").
   바탕·글자·버튼·막대는 그대로 검정·하양·회색 + 노랑 둘(docs/design/v2/color/STRATEGY.md). 색 값은 이 파일과 cardart.js에만 둔다.
   - 분류 색 위에는 흰 아이콘이 올라가므로 흰색과 3:1 이상(tests/hue.test.js). 노랑은 누르기 색이라 분류에 안 쓴다.
   - 가게는 진짜 로고 그림이 아니라 그 브랜드의 대표색 + 짧은 글자. 확실한 곳만 적고, 없으면 분류 아이콘. */
(function (root) {
  const CAT = {
    food: '#dc5448', cafe: '#9c6a48', deliv: '#1a968e', groc: '#4f9144', conv: '#3d7fe6', drink: '#8f4460', shop: '#7c66dd', trans: '#3186b4', home: '#66789a', subs: '#4b69d8',
    health: '#2b9473', care: '#a8688c', beauty: '#cf5b87', fun: '#c8456b', trip: '#2a88b8', date: '#cf4f6e', club: '#8a6f3f', gift: '#c65f7d', edu: '#2e8489', kid: '#b0703a',
    send: '#5f7387', loan: '#7a6a8e', save: '#3f7f6b', work: '#56708a', etc: '#6a6a72', unk: '#6a6a72',
    salary: '#3a7d5d', allow: '#3a7d5d', side: '#3a7d5d', refund: '#3a7d5d', workin: '#56708a', inetc: '#3a7d5d', inmove: '#6a6a72',
  };
  const MINE = ['#b4574b', '#8a6f3f', '#4f8a5b', '#2e8489', '#3f78b5', '#6a68c4', '#9a5fa0', '#b85a78']; // 직접 만든 분류: id로 늘 같은 색
  const KIND = { bank: '#3d7fe6', save: '#3f7f6b', local: '#1a968e', pay: '#7c66dd', cash: '#4f9144' };
  const cat = (id) => CAT[id] || MINE[[...String(id || '')].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % MINE.length];
  const D = '#141414', W = '#ffffff';
  // [이름 규칙, 글자, 바탕, 글자색] 좁은 이름을 먼저
  const SHOP = [
    [/스타벅스|스벅|STARBUCKS/i, 'S', '#00704a', W], [/메가\s*(?:엠지씨|MGC)?\s*커피|메가엠지씨/i, 'M', '#ffd400', '#3b2417'], [/이디야/, 'E', '#1b2f6b', W], [/투썸/, 'T', '#c8102e', W], [/빽다방/, '빽', '#ffd200', '#0b2a6b'],
    [/파리바게[뜨트]/, 'PB', '#0a3a82', W], [/뚜레쥬르/, 'TJ', '#0b5d3b', W], [/맥도날드|맥날|MCDONALD/i, 'M', '#da291c', '#ffc72c'], [/버거킹/, 'BK', '#d62300', W], [/롯데리아/, 'L', '#da291c', W],
    [/GS\s?25|지에스25/i, 'GS', '#0a6fd6', W], [/^CU(?![A-Za-z])|씨유/, 'CU', '#652f8d', W], [/세븐일레븐|7-?ELEVEN/i, '7', '#00795c', W], [/이마트\s?24/, '24', '#ffb81c', D],
    [/이마트/, 'e', '#ffb81c', D], [/홈플러스/, 'H', '#d6001c', W], [/롯데마트/, 'L', '#da291c', W], [/코스트코|COSTCO/i, 'C', '#d3122f', W], [/다이소/, 'D', '#d9002f', W], [/올리브영|올영/, 'OY', '#8ccf2e', D],
    [/쿠팡\s?이츠/, 'eats', '#007fb8', W], [/쿠팡/, '쿠팡', '#d4362b', W], [/배달의\s?민족|^배민|우아한형제/, '배민', '#2ac1bc', D], [/요기요/, '요', '#e00048', W],
    [/카카오\s?T(?![A-Za-z])|카카오택시|카카오모빌리티/, 'T', '#fee500', D], [/CGV/i, 'CGV', '#d9122c', W], [/메가박스/, 'M', '#352263', W], [/롯데시네마/, 'LC', '#da291c', W], [/교보문고/, '교보', '#1f7a4c', W],
    [/넷플릭스|NETFLIX/i, 'N', '#c8070f', W], [/유튜브|YOUTUBE/i, 'YT', '#e00000', W],
  ];
  const shop = (name) => { const b = name && SHOP.find((x) => x[0].test(name)); return b ? { t: b[1], bg: b[2], ink: b[3] } : null; };
  const api = { cat, shop, kind: (k) => KIND[k] || '', CAT, MINE, KIND, SHOP };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.GGBHue = api;
})(typeof self !== 'undefined' ? self : this);
