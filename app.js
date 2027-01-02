/* Budger — 앱 본체 (로컬 우선, 공유 항목만 암호화 동기화) */
{
const KEY = 'ggb.v1';
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : 'id' + Date.now().toString(36) + Math.random().toString(36).slice(2));
const pad = (n) => String(n).padStart(2, '0');
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = () => ymd(new Date());
const nowHM = () => { const d = new Date(); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const parseD = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (s, n) => { const d = parseD(s); d.setDate(d.getDate() + n); return ymd(d); };
const diffDays = (a, b) => Math.round((parseD(b) - parseD(a)) / 864e5);
const ymOf = (s) => s.slice(0, 7);
const ymShift = (ym, n) => { const [y, m] = ym.split('-').map(Number); const d = new Date(y, m - 1 + n, 1); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; };
const won = (n) => Math.round(n).toLocaleString('ko-KR') + '원';
const wonShort = (n) => {
  n = Math.round(n);
  if (Math.abs(n) >= 1e8) return (n / 1e8).toFixed(1).replace(/\.0$/, '') + '억';
  if (Math.abs(n) >= 1e4) return (n / 1e4).toFixed(Math.abs(n) >= 1e5 ? 0 : 1).replace(/\.0$/, '') + '만';
  return n.toLocaleString('ko-KR');
};
const wonWord = (n) => {
  if (!n) return '';
  const e = Math.floor(n / 1e8), m = Math.floor((n % 1e8) / 1e4), r = n % 1e4;
  return [e && e + '억', m && m.toLocaleString() + '만', r && r.toLocaleString()].filter(Boolean).join(' ') + '원';
};
const DOW = ['일', '월', '화', '수', '목', '금', '토'];
const dayLabel = (s) => { const d = parseD(s); const t = today(); if (s === t) return '오늘'; if (s === addDays(t, -1)) return '어제'; return `${d.getMonth() + 1}월 ${d.getDate()}일 ${DOW[d.getDay()]}요일`; };

/* 아이콘: 1.8 스트로크 한 가지 규격 */
const P = {
  chat: '<path d="M5 5h14a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-7l-4 3.5V16H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z"/><path d="M8.5 10.5h7"/>',
  bell: '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15z"/><path d="M10 20.5a2.2 2.2 0 0 0 4 0"/>',
  home: '<path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1z"/>',
  list: '<path d="M8 6h12M8 12h12M8 18h12"/><circle cx="4" cy="6" r=".6"/><circle cx="4" cy="12" r=".6"/><circle cx="4" cy="18" r=".6"/>',
  inbox: '<path d="M4 13l2.5-7h11L20 13v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z"/><path d="M4 13h4.5l1 2h5l1-2H20"/>',
  bowl: '<path d="M4 11h16a8 8 0 0 1-16 0zM8 8c0-2 2-2 2-4M13 8c0-2 2-2 2-4"/>',
  cup: '<path d="M5 9h11v5a5 5 0 0 1-10 0zM16 10h1.5a2.5 2.5 0 0 1 0 5H16M8 4v2M12 4v2"/>',
  bag: '<path d="M5 8h14l-1 12H6zM9 8V6a3 3 0 0 1 6 0v2"/>',
  train: '<rect x="6" y="3" width="12" height="13" rx="3"/><path d="M6 10h12M9 20l1.5-4M15 20l-1.5-4"/>',
  house: '<path d="M4 11l8-7 8 7M6.5 9.5V20h11V9.5"/>',
  pill: '<path d="M10.5 3.5a5 5 0 0 1 7 7l-7 7a5 5 0 0 1-7-7z"/><path d="M7 10l7 7"/>',
  spark: '<path d="M12 3c.6 4.2 2.8 6.4 7 7-4.2.6-6.4 2.8-7 7-.6-4.2-2.8-6.4-7-7 4.2-.6 6.4-2.8 7-7z"/>',
  cloud: '<path d="M7 18a4 4 0 0 1-.5-8A5.5 5.5 0 0 1 17 9a4.5 4.5 0 0 1 .5 9z"/>',
  laptop: '<rect x="5" y="5" width="14" height="10" rx="1.5"/><path d="M3 19h18"/>',
  down: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  dots: '<circle cx="6" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="18" cy="12" r="1.2"/>',
  b_ledger: "<rect x=\"4.5\" y=\"3.5\" width=\"15\" height=\"17\" rx=\"3.5\"/><path d=\"M8.5 8.5h7M8.5 12h7M8.5 15.5h4\"/>",
  b_ledger_f: "<rect x=\"4.5\" y=\"3.5\" width=\"15\" height=\"17\" rx=\"3.5\" fill=\"currentColor\"/><path d=\"M8.5 8.5h7M8.5 12h7M8.5 15.5h4\" stroke=\"var(--bg)\"/>",
  b_money: "<path d=\"M4 19.5h16\"/><rect x=\"5\" y=\"11\" width=\"3.6\" height=\"5.5\" rx=\"1.3\"/><rect x=\"10.2\" y=\"7\" width=\"3.6\" height=\"9.5\" rx=\"1.3\"/><rect x=\"15.4\" y=\"4\" width=\"3.6\" height=\"12.5\" rx=\"1.3\"/>",
  b_money_f: "<path d=\"M4 19.5h16\"/><rect x=\"5\" y=\"11\" width=\"3.6\" height=\"5.5\" rx=\"1.3\" fill=\"currentColor\"/><rect x=\"10.2\" y=\"7\" width=\"3.6\" height=\"9.5\" rx=\"1.3\" fill=\"currentColor\"/><rect x=\"15.4\" y=\"4\" width=\"3.6\" height=\"12.5\" rx=\"1.3\" fill=\"currentColor\"/>",
  b_us: "<circle cx=\"9\" cy=\"12\" r=\"5.5\"/><circle cx=\"15\" cy=\"12\" r=\"5.5\"/>",
  b_us_f: "<circle cx=\"9\" cy=\"12\" r=\"5.5\" fill=\"currentColor\"/><circle cx=\"15\" cy=\"12\" r=\"5.5\"/>",
  b_inbox: "<path d=\"M3.5 13.5 6 6.5a2 2 0 0 1 1.9-1.3h8.2A2 2 0 0 1 18 6.5l2.5 7v4a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z\"/><path d=\"M3.5 13.5h4.5l1.2 2h5.6l1.2-2h4.5\"/>",
  b_bowl: "<path d=\"M4 11.5h16a8 8 0 0 1-16 0z\"/><path d=\"M9 8c0-1.6 1.4-1.6 1.4-3.2M13.6 8c0-1.6 1.4-1.6 1.4-3.2\"/>",
  b_cup: "<path d=\"M5.5 9h10v4.5a5 5 0 0 1-10 0z\"/><path d=\"M15.5 10.5h1.2a2.3 2.3 0 0 1 0 4.6h-1.4\"/>",
  b_cart: "<path d=\"M3.5 4.5h2.2l2 10.5h10.1l1.9-7.5H6.6\"/><circle cx=\"9.3\" cy=\"19\" r=\"1.2\"/><circle cx=\"16.3\" cy=\"19\" r=\"1.2\"/>",
  b_bus: "<rect x=\"5\" y=\"3.5\" width=\"14\" height=\"14\" rx=\"3.5\"/><path d=\"M5 11h14M8.5 20.5v-3M15.5 20.5v-3\"/><circle cx=\"8.6\" cy=\"14.3\" r=\".9\" fill=\"currentColor\"/><circle cx=\"15.4\" cy=\"14.3\" r=\".9\" fill=\"currentColor\"/>",
  b_film: "<rect x=\"3.5\" y=\"5.5\" width=\"17\" height=\"13\" rx=\"3\"/><path d=\"M3.5 9.5h17M8 5.5l2 4M13 5.5l2 4\"/>",
  b_spark: "<path d=\"M12 3.5c.6 4.4 2.1 5.9 6.5 6.5-4.4.6-5.9 2.1-6.5 6.5-.6-4.4-2.1-5.9-6.5-6.5 4.4-.6 5.9-2.1 6.5-6.5z\"/><path d=\"M18 16.5v3M16.5 18h3\"/>",
  b_home: "<path d=\"M4.5 10.5 12 4l7.5 6.5V18a2 2 0 0 1-2 2h-11a2 2 0 0 1-2-2z\"/><path d=\"M9.5 20v-5h5v5\"/>",
  b_card: "<rect x=\"3.5\" y=\"5.5\" width=\"17\" height=\"13\" rx=\"3\"/><path d=\"M3.5 10h17M7 15h3\"/>",
  b_target: "<circle cx=\"12\" cy=\"12\" r=\"8\"/><circle cx=\"12\" cy=\"12\" r=\"4.2\"/><circle cx=\"12\" cy=\"12\" r=\"1\" fill=\"currentColor\"/>",
  b_bank: "<path d=\"M4 9.5 12 5l8 4.5M5.5 10.5v6.5M10 10.5v6.5M14 10.5v6.5M18.5 10.5v6.5M4 19.5h16\"/>",
  b_plane: "<path d=\"M10.5 13.5 4 11l1.6-1.6 7 .6 3.9-3.9a1.9 1.9 0 0 1 2.7 2.7L15.3 12.7l.6 7-1.6 1.6-2.5-6.5\"/>",
  b_heart: "<path d=\"M12 19.5s-7-4.3-7-9.6A3.9 3.9 0 0 1 12 7.6a3.9 3.9 0 0 1 7 2.3c0 5.3-7 9.6-7 9.6z\"/>",
  b_plus: "<path d=\"M12 5.5v13M5.5 12h13\"/>",
  b_arrow: "<path d=\"M5 12h14M13.5 6.5 19 12l-5.5 5.5\"/>",
  b_back: "<path d=\"M15 5.5 8.5 12l6.5 6.5\"/>",
  b_del: "<path d=\"M9.3 5.5h9.2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H9.3a2 2 0 0 1-1.5-.7L3.5 12l4.3-5.8a2 2 0 0 1 1.5-.7z\"/><path d=\"M12 9.5l5 5M17 9.5l-5 5\"/>",
  b_link: "<path d=\"M10 14a4 4 0 0 0 5.7 0l2.8-2.8a4 4 0 0 0-5.7-5.7L11.5 6.8M14 10a4 4 0 0 0-5.7 0l-2.8 2.8a4 4 0 0 0 5.7 5.7l1.3-1.3\"/>",
  b_chev: "<path d=\"M7 9.5l5 5 5-5\"/>",
  plus: '<path d="M12 5v14M5 12h14"/>',
  up: '<path d="M12 19V5M6 11l6-6 6 6"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  us: '<circle cx="9" cy="12" r="6"/><circle cx="15" cy="12" r="6"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  half: '<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor" stroke="none"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  msg: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/>',
  card: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18M7 15h4"/>',
  bank: '<path d="M3 10 12 4l9 6M5 10v8M19 10v8M9.5 10v8M14.5 10v8M3 20h18"/>',
  cash: '<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/>',
  coin: '<circle cx="12" cy="12" r="8"/><path d="M9 9.5c.4-1 1.6-1.5 3-1.5 1.7 0 3 .8 3 2s-1.3 1.7-3 2-3 .8-3 2 1.3 2 3 2c1.4 0 2.6-.5 3-1.5M12 6.5v11"/>',
  out: '<path d="M12 19V5M6 11l6-6 6 6"/>',
  in: '<path d="M12 5v14M6 13l6 6 6-6"/>',
  swap: '<path d="M7 4 3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7"/>',
  spend: '<path d="M6 7h12l-1 13H7z"/><path d="M9 7a3 3 0 0 1 6 0"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  check: '<path d="m5 12 5 5L20 7"/>',
  left: '<path d="m15 18-6-6 6-6"/>',
  right: '<path d="m9 18 6-6-6-6"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  drop: '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>',
  gift: '<rect x="3" y="8" width="18" height="5" rx="1"/><path d="M5 13v8h14v-8M12 8v13M12 8S10.5 3 8 4s0 4 4 4zM12 8s1.5-5 4-4 0 4-4 4z"/>',
  cart: '<circle cx="9" cy="20" r="1.3"/><circle cx="18" cy="20" r="1.3"/><path d="M2 3h3l2.7 12.4a1 1 0 0 0 1 .8h9.6a1 1 0 0 0 1-.8L21 7H6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  alert: '<path d="M12 4 2.8 20h18.4z"/><path d="M12 10v4.5M12 17.2v.3"/>',
  tag: '<path d="M3.5 12.2V4.5a1 1 0 0 1 1-1h7.7l8.3 8.3a1.4 1.4 0 0 1 0 2l-6.2 6.2a1.4 1.4 0 0 1-2 0z"/><circle cx="8" cy="8" r="1.3"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  // 12-24 한 그림에 한 뜻: 예산·적금·대출·사업·가족·자동·캡처·정산에 제 그림을 줌
  pencil: '<path d="M4.5 19.5l1-4.2L16.2 4.6a1.7 1.7 0 0 1 2.4 0l.8.8a1.7 1.7 0 0 1 0 2.4L8.7 18.5z"/><path d="M14 6.8l3.2 3.2"/>',
  qr: '<rect x="4" y="4" width="6" height="6" rx="1.4"/><rect x="14" y="4" width="6" height="6" rx="1.4"/><rect x="4" y="14" width="6" height="6" rx="1.4"/><path d="M14 14h2.5v2.5M20 14v2M14 20h2M19.5 19.5v.5"/>', // 페이머니
  wallet: '<path d="M4 9V7.5A2.5 2.5 0 0 1 6.5 5H17v3"/><rect x="4" y="8" width="16.5" height="11.5" rx="2.5"/><path d="M20.5 12h-4a1.8 1.8 0 0 0 0 3.6h4"/>',
  safe: '<rect x="4" y="4" width="16" height="14.5" rx="2.5"/><circle cx="12" cy="11.2" r="3.2"/><path d="M12 8v1.5M7 18.5V21M17 18.5V21"/>',
  loan: '<path d="M7 3.5h7l4 4v13H7z"/><path d="M14 3.5v4h4M10 12h5M10 15.5h5"/>',
  brief: '<rect x="3.5" y="7.5" width="17" height="12" rx="2"/><path d="M9 7.5V6a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 6v1.5M3.5 12.5h17"/>',
  users: '<circle cx="9" cy="8.5" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M15.5 5.3a3.5 3.5 0 0 1 0 6.4M18 14.5a6.5 6.5 0 0 1 3.5 5.5"/>',
  auto: '<path d="M13 3 5.5 13.5h6L10.5 21 18.5 10h-6z"/>',
  photo: '<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><circle cx="8.7" cy="9.5" r="1.5"/><path d="M4 17l4.8-4.5 3.4 3 3.3-3.5 4.7 4.5"/>',
  scale: '<path d="M12 4.5V20M8 20h8M5 7h14M5 7l-2.5 6.5a2.7 2.7 0 0 0 5 0zM19 7l-2.5 6.5a2.7 2.7 0 0 0 5 0z"/>',
  store: '<path d="M5 11.5V20h14v-8.5M4.5 5h15L21 9a2.5 2.5 0 0 1-4.5 1.3 2.7 2.7 0 0 1-4.5 0 2.7 2.7 0 0 1-4.5 0A2.5 2.5 0 0 1 3 9z"/><path d="M10 20v-5h4v5"/>',
  bike: '<circle cx="6.5" cy="16.5" r="2.5"/><circle cx="17.5" cy="16.5" r="2.5"/><path d="M9 16.5h6l2-6.5h-4l-1.5-4H9M3 12.5h6"/>',
  copy: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>',
  share: '<path d="M12 3v13M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/>',
  phone: '<rect x="6" y="2" width="12" height="20" rx="3"/><path d="M11 18h2"/>',
  heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
  near: '<path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  refresh: '<path d="M20 11a8 8 0 0 0-14.9-3M4 4v4h4M4 13a8 8 0 0 0 14.9 3M20 20v-4h-4"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  sparkle: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>',
  receipt: '<path d="M6 3.5h12v17l-3-2-3 2-3-2-3 2z"/><path d="M9 8.5h6M9 12h6"/>',
  put: '<path d="M12 4v10M8 10.5l4 4 4-4"/><path d="M4 15v3.5A1.5 1.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5V15"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
};
const ic = (n, cls = '') => `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true">${P[n] || ''}</svg>`;

/* 기본 데이터 */
const CAT_COLORS = ['#e4572e', '#f29e4c', '#d4a017', '#5c9e31', '#2a9d8f', '#3a86ff', '#6c63ff', '#9b5de5', '#d6336c', '#8d6e63', '#607d8b', '#00897b', '#c2185b', '#1aa3c2', '#7cb342', '#f4511e', '#5e35b1'];
const DEFAULT_CATS = [
  ['food', '식비', 'out'], ['cafe', '카페', 'out'], ['deliv', '배달', 'out'], ['groc', '장보기', 'out'], ['conv', '편의점', 'out'], ['drink', '술', 'out'],
  ['shop', '쇼핑', 'out'], ['trans', '교통', 'out'], ['home', '주거·공과금', 'out'], ['subs', '통신·구독', 'out'],
  ['health', '병원·약국', 'out', 'private'], ['care', '위생·생리용품', 'out', 'private'], ['beauty', '뷰티', 'out'],
  ['fun', '문화·여가', 'out'], ['trip', '여행', 'out'], ['date', '데이트', 'out'], ['club', '모임비', 'out'], ['gift', '경조사·선물', 'out'], ['edu', '교육', 'out'], ['kid', '육아', 'out'],
  ['send', '송금', 'out'], ['loan', '대출 이자', 'out'], ['save', '저축·투자', 'out'], ['work', '회사 돈', 'out'], ['etc', '기타', 'out'],
  ['salary', '월급', 'in'], ['allow', '용돈', 'in'], ['side', '부수입', 'in'], ['refund', '환불', 'in'], ['workin', '회사 돈 받음', 'in'], ['inetc', '기타수입', 'in'],
];
const KEYWORDS = [
  ['club', /회비|모임통장|모임비|동호회|동창회/],
  ['trip', /여행|항공|AIRLINES?|AIR ?ASIA|대한항공|아시아나|제주항공|진에어|티웨이|에어부산|에어서울|이스타|야놀자|여기어때|에어비앤비|AIRBNB|아고다|AGODA|부킹닷컴|BOOKING\.COM|익스피디아|EXPEDIA|트립닷컴|TRIP\.COM|HOTELS?\.COM|호텔|리조트|펜션|모텔|게스트하우스|면세점|DUTY ?FREE|렌터카|렌트카|하나투어|모두투어|노랑풍선|마이리얼트립|클룩|KLOOK|KKDAY/i],
  // 순서가 중요: 구체적인 브랜드·업종 먼저, 넓은 말(마트·집·식당)은 뒤에
  ['subs', /멤버십|와우|구독|넷플릭스|NETFLIX|유튜브|YOUTUBE|멜론|스포티파이|SPOTIFY|티빙|TVING|웨이브|왓챠|쿠팡플레이|디즈니|밀리의서재|리디셀렉트|APPLE\.COM|애플|ITUNES|구글플레이|GOOGLE|OPENAI|CHATGPT|MICROSOFT|ADOBE|NOTION|SK텔레콤|SKT|\bKT\b|케이티|LG ?U\+|유플러스|엘지유플|브로드밴드|헬로비전|알뜰폰|통신/i],
  ['cafe', /스타벅스|스벅|투썸|메가MGC|메머커|파바(?:\s|$)|뚜쥬|배라(?:\s|$)|(?:^|\s)(?:아아|라떼|아메리카노)(?=\s|$)|STARBUCKS|커피|COFFEE|카페|CAFE|이디야|메가엠지씨|메가커피|투썸|빽다방|컴포즈|폴바셋|할리스|블루보틀|탐앤탐스|엔제리너스|파스쿠찌|커피빈|공차|쥬씨|스무디|배스킨|베스킨|던킨|크리스피|도넛|설빙|빙수|아이스크림|디저트|베이커리|빵|파리바게뜨|뚜레쥬르|성심당/i],
  ['drink', { test: (m) => GGBVinus.isDrink(m) || /(?:^|\s)(?:술|술값|소주|맥주|막걸리|와인|위스키|호프|포차|이자카야)(?=\s|$)/.test(m) }], // 와인샵·주류 가게·바 (vinus.js)
  ['deliv', /배달의민족|배민|우아한형제|요기요|위대한상상|쿠팡이츠|쿠이츠|땡겨요|배달/],
  ['conv', /GS25|지에스25|\bCU\b|씨유|세븐일레븐|7-ELEVEN|SEVEN[\s-]?ELEVEN|7-?11\b|FAMILY\s?MART|LAWSON|MINISTOP|이마트24|미니스톱|편의점/i],
  ['shop', /DON\s?QUIJOTE|DONKI|UNIQLO|MUJI|DUTY\s?FREE|면세점|쿠팡|11번가|G마켓|지마켓|옥션|무신사|29CM|지그재그|에이블리|올웨이즈|알리익스|ALIEXPRESS|테무|TEMU|네이버페이|스마트스토어|다이소|하이마트|전자랜드|삼성전자|LG전자|애플스토어|유니클로|자라|ZARA|H&M|탑텐|스파오|백화점|아울렛|몰$|쇼핑|이케아|IKEA|오늘의집/i],
  ['groc', /이마트|홈플러스|롯데마트|코스트코|트레이더스|(?<!하이)마트|컬리|오아시스|SSG|하나로|식자재|정육|청과|농산|수산|반찬|노브랜드/i],
  ['trans', /주유|에너비스|오일뱅크|S-?OIL|칼텍스|SK에너지|알뜰주유|셀프주유|\bJR\b|METRO|RAILWAY|TAXI|UBER|\bGRAB\b|AIRLINES?|나이스인프라|나이스파크|하이파킹|아마노|파킹|주차|택시|카카오T|카카오모빌리티|티머니|T-?money|교통|지하철|버스|코레일|KTX|SRT|에스알|철도|도로공사|하이패스|주유|SK에너지|GS칼텍스|S-OIL|에쓰오일|현대오일|알뜰주유|충전소|쏘카|그린카|타다|따릉이|킥보드|대한항공|아시아나|제주항공|진에어|티웨이|에어부산|항공/i],
  ['home', /관리비|전기|한국전력|한전|가스|수도|월세|임대료|도시가스|정수기|렌탈|코웨이|세탁|인테리어/],
  ['health', /병원|의원|약국|치과|한의원|내과|외과|피부과|안과|산부인과|이비인후과|소아과|정신건강|의료|메디컬|검진|동물병원|동물의료/],
  ['care', /생리대|탐폰|위생/],
  ['beauty', /올리브영|올영|미용실|헤어|HAIR|네일|화장품|시코르|세포라|아리따움|이니스프리|바버|왁싱|에스테틱|피부관리/i],
  ['fun', /CGV|메가박스|롯데시네마|영화|노래|PC방|피시방|볼링|당구|공연|티켓|인터파크|예스24티켓|멜론티켓|야놀자|여기어때|에어비앤비|AIRBNB|호텔|리조트|펜션|모텔|에버랜드|롯데월드|놀이|워터파크|아쿠아|동물원|박물관|미술관|전시|필라테스|요가|헬스|피트니스|짐$|GYM|골프|스크린|수영|클라이밍|게임|넥슨|STEAM|스팀|닌텐도|플레이스테이션/i],
  ['gift', /꽃|플라워|선물|축의|부의|기프트|GIFT/i],
  ['edu', /대학교|대학원|학교|교보|영풍|서점|문고|YES24|예스24|알라딘|도서|학원|클래스|인프런|패스트캠퍼스|과외|어학|토익/i],
  ['kid', /키즈|유아|아기|베이비|토이저러스|어린이|장난감|문구/],
  ['save', /적금|예금|청약|증권|투자|펀드|CMA|ISA|연금저축|저축/i],
  ['loan', /대출|원리금|대출이자|할부금융|캐피탈/],
  ['food', /RAMEN|SUSHI|RESTAURANT|MCDONALD|\bKFC\b|BURGER|점심|저녁|아침|식사|회식|밥|맥날|롯리(?:\s|$)|식당|김밥|분식|치킨|피자|버거|맥도날드|롯데리아|버거킹|맘스터치|서브웨이|국밥|고기|삼겹|갈비|보쌈|족발|초밥|스시|라멘|우동|짜장|짬뽕|반점|중국집|한식|중식|일식|양식|떡볶이|토스트|샌드위치|BHC|BBQ|교촌|굽네|본죽|죽$|도시락|한솥|푸드|국수|냉면|칼국수|순대|감자탕|해장국|설렁탕|곰탕|찌개|돈까스|돈가스|카레|쌀국수|파스타|샐러드|포케|덮밥|횟집|닭갈비|막창|곱창|양꼬치|마라|훠궈|샤브|뷔페|낙지|쭈꾸미|아구|[가-힣]집(?:\s|$)/i],
];

function defaultState() {
  return {
    v: 1,
    me: { id: uid(), name: '', mode: 'couple', updated: 0 },
    partner: { name: '' },
    onboarded: false,
    sample: false,
    cats: DEFAULT_CATS.map(([id, name, kind, share], i) => ({ id, name, kind, color: CAT_COLORS[i % CAT_COLORS.length], share: share || 'full', budget: 0 })),
    accs: [
      { id: 'a_bank', name: '내 월급통장', kind: 'bank', owner: 'me', share: 'amount', init: 0 },
      { id: 'a_card', name: '내 신용카드', kind: 'card', owner: 'me', share: 'full', init: 0 },
      { id: 'a_us', name: '우리 생활비통장', kind: 'bank', owner: 'us', share: 'full', init: 0 },
      { id: 'a_local', name: '지역화폐', kind: 'local', owner: 'me', share: 'full', init: 0, rate: 10 },
      { id: 'a_cash', name: '현금', kind: 'cash', owner: 'me', share: 'full', init: 0 },
    ],
    txs: [],
    ptx: {},
    pprof: null,
    goals: [],
    wish: [],
    mmap: {},
    budget: 0,
    settle: { ratio: 50, mode: 'ratio', incMe: 0, incYou: 0, catRatio: {}, history: [] },
    reacts: {},
    radarSeen: [],
    chat: [],
    tax: { gross: 0, children: 0 },
    loans: [],
    payday: 0,
    monthBase: 'cal', // 한 달을 세는 기준: 'cal' 1일~말일(기본) / 'pay' 월급날~다음 월급날 전날
    pin: null,
    cycle: { on: false, starts: [], len: 28, plen: 5, shareCare: false },
    recur: [],
    hh: null,
    sync: { pushed: 0, cursor: 0, last: 0 },
  };
}
let S;
function load() {
  try { S = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { S = null; }
  const d = defaultState();
  if (!S) { S = d; migrate(); return; }
  for (const k of Object.keys(d)) if (S[k] === undefined) S[k] = d[k];
  for (const c of d.cats) if (!S.cats.find((x) => x.id === c.id)) S.cats.push(c);
  migrate();
  // 한 번: 이미 들어온 기록의 가게 이름 정리 + '기타'로 떨어진 것 다시 분류 (사용자가 고친 분류는 그대로)
  if ((S.cleanV || 0) < 1) {
    for (const t of S.txs || []) {
      if (t.deleted || t.partner || !t.merchant) continue;
      const c = cleanMerchant(t.merchant);
      if (c !== t.merchant) { if (!t.rawMerchant) t.rawMerchant = t.merchant; t.merchant = c; t.updated = Date.now(); }
      if (t.cat === 'etc' && SPENDS.has(t.t) && !t.catEdited) { const g = guessCat(t.merchant, t.t); if (g !== 'etc') { t.cat = g; t.updated = Date.now(); } }
    }
    S.cleanV = 1;
  }
  fxApply();
  if ((S.fxFixV || 0) < 1 && window.SmsParser) {
    for (const t of S.txs || []) {
      if (t.deleted || t.partner || t.fx || !t.raw) continue;
      const p = SmsParser.parseOne(t.raw, new Date(t.created || Date.now())); if (!p?.fx) continue;
      if (!t.rawAmt) t.rawAmt = t.amt;
      t.amt = p.amt; t.fx = p.fx; t.memo = fxMemo(p.fx) + (t.memo ? ' · ' + t.memo : ''); t.updated = Date.now();
    }
    S.fxFixV = 1;
  }
  // 짐작 규칙 1: 연결 뒤 공개 범위를 한 번 묻고, 답 전에는 아무것도 안 보냄. 이미 주고받던 폰은 지금 규칙 그대로
  if (S.hh && S.shareAns === undefined && (S.sync?.pushed || 0) > 0) S.shareAns = 'rules';
  // 공유를 안 켰는데 자동 짐작으로 '우리'가 된 기록 되돌리기(한 번). 내가 직접 고른 가게(S.usmap)·직접 적은 기록은 그대로
  if ((S.usFixV || 0) < 1) {
    let n = 0;
    if (S.shareAns !== 'rules') for (const t of S.txs || []) {
      if (!t.forUs || t.deleted || t.partner || t.src === 'manual' || t.src === 'loan' || t.source === 'recurring') continue;
      const k = String(t.merchant || '').replace(/\s+/g, '');
      if (S.usmap && k in S.usmap) continue;
      t.forUs = false; t.share = defaultShare(t.cat, t.acc); t.updated = Date.now(); n++;
    }
    S.usFixV = 1; S.usFixN = n;
  }
  // 캡처로 들어온 기록 중 한글 이름이 영문 몇 글자로 깨진 것(예: PIE) → 확인할 거에서 이름 묻기(한 번)
  // 여행 카테고리 생김(12-20): 내가 고치지 않은 기록 중 여행 가게(항공·숙박·면세점…)는 여행으로(한 번)
  if ((S.tripV || 0) < 1) { for (const t of S.txs || []) if (!t.deleted && !t.partner && !t.catEdited && ['fun', 'trans', 'etc', 'shop'].includes(t.cat) && SPENDS.has(t.t) && t.merchant && guessCat(t.merchant, t.t) === 'trip') { t.cat = 'trip'; t.updated = Date.now(); } S.tripV = 1; }
  if ((S.nameFixV || 0) < 1) {
    for (const t of S.txs || []) if (!t.deleted && !t.partner && (t.src === 'import' || t.source === 'import') && !t.askName && (t.updated || 0) - (t.created || 0) < 60000 && acc(t.acc)?.kind === 'card' && nameDoubt(t.merchant, 'x')) { t.askName = true; t.nameRaw = t.merchant; t.nameIss = ''; t.status = 'inbox'; }
    S.nameFixV = 1;
  }
  // v115(12-20 사용자 "PIE도 그대로 있고"): v106 때 한 번 훑은 건 가져온 뒤 한 번이라도 바뀐 기록(주머니 나누기 등)을 건너뛰었다.
  // 실제로 확인된 오독(삼성 캡처 '민팃(주)' → PIE)은 묻지 않고 고치고, 그 밖의 의심 이름은 손으로 적지 않은 카드 기록이면 다시 묻는다
  if ((S.nameFixV || 0) < 2) {
    for (const t of S.txs || []) {
      if (t.deleted || t.partner || t.src === 'manual' || t.source === 'manual' || !t.merchant) continue;
      const c = String(t.merchant).replace(/\s|\(.*?\)|[().&'-]/g, '').toUpperCase(), fix = KNOWN_MISREAD[c];
      if (fix && String(t.merchant).replace(/\s/g, '') === c) { const k = merKey(t.merchant); delete S.mmap[k]; delete t.askName; delete t.nameImg; t.merchant = fix; t.cat = guessCat(fix, t.t); if (t.status === 'inbox' && t.nameRaw) t.status = 'confirmed'; t.updated = Date.now(); (S.nameFix ||= {})[':' + c] = fix; }
      else if (!t.askName && t.status === 'confirmed' && acc(t.acc)?.kind === 'card' && nameDoubt(t.merchant, 'x')) { t.askName = true; t.nameRaw = t.merchant; t.nameIss = ''; t.status = 'inbox'; }
    }
    for (const [c, fix] of Object.entries(KNOWN_MISREAD)) { (S.nameFix ||= {})[':' + c] ||= fix; if (S.nameOk) delete S.nameOk[c]; }
    S.nameFixV = 2;
  }
}
/* 외화 결제: 원화는 카드 청구 때 정해져서 기준 환율로 '약' 금액. 환율은 하루 한 번 받아 둔다(ECB 기준, 개인 정보 안 보냄) */
const fxMemo = (fx) => `${fx.cur} ${fx.amt.toLocaleString('en-US', { maximumFractionDigits: 2 })} · ${fx.settled ? '원화 확정' : `약 ${Math.round(fx.rate * 100) / 100}원 기준(청구 때 확정)`}`;
/* 해외 결제 원화 확정 안내: 같은 외화 금액의 원래 기록(45일 안)을 찾아 원화만 고친다. 고쳤으면 true(새 기록 안 만듦) */
function fxSettle(p, more = []) {
  if (!p.fxSettle) return false;
  const dn = (d) => Math.floor(Date.parse(d + 'T00:00:00Z') / 864e5), { cur, amt } = p.fxSettle, d0 = dn(p.date);
  const o = [...myTx(), ...inboxTx(), ...more].filter((t) => t.fx && !t.fx.settled && t.fx.cur === cur && Math.abs(t.fx.amt - amt) < 0.01 && d0 - dn(t.date) >= -1 && d0 - dn(t.date) <= 45)
    .sort((a, b) => (b.date + (b.time || '')).localeCompare(a.date + (a.time || '')))[0];
  if (!o) return false;
  o.amt = p.amt; o.fx = { ...o.fx, rate: Math.round((p.amt / amt) * 1000) / 1000, settled: true };
  if (o.memo == null && !o.id) return true; // 아직 저장 전(같이 붙여넣은 글): 원화만 고치면 됨
  o.memo = [fxMemo(o.fx), ...String(o.memo || '').split(' · ').filter((x) => x && !/^[A-Z]{3} [\d,.]+$|기준\(청구 때 확정\)|원화 확정/.test(x))].join(' · ');
  o.updated = Date.now(); return true;
}
function fxApply() { if (window.SmsParser?.FX && S.fxRates?.r) Object.assign(SmsParser.FX, S.fxRates.r); }
function fxRefresh() {
  if (S.fxRates && Date.now() - S.fxRates.at < 864e5) return;
  fetch('https://api.frankfurter.dev/v1/latest?base=KRW').then((r) => r.json()).then((j) => {
    const r = {}; for (const [k, v] of Object.entries(j.rates || {})) if (v > 0) r[k] = Math.round((1 / v) * 1e4) / 1e4;
    if (r.USD) { S.fxRates = { at: Date.now(), r }; fxApply(); save(false); }
  }).catch(() => {});
}
function migrate() {
  { const f = S.cats.find((c) => c.id === 'fun'); if (f && f.color === '#455a64') f.color = '#1aa3c2'; } // 문화·여가 기본색이 회색 '기타'와 비슷해 또렷한 하늘색으로 (직접 바꾼 색은 그대로)
  for (const t of S.txs) {
    if (!t.status) t.status = 'confirmed';
    if (!t.source) t.source = t.src === 'sms' ? 'paste' : t.src === 'recur' ? 'recurring' : 'manual';
  }
  for (const r of S.recur || []) {
    if (!r.rule) r.rule = { freq: 'm', day: r.day };
    if (!r.last) r.last = r.lastYm ? GGBCore.clampDay(r.lastYm, r.day) : today();
  }
  if (!S.settle.mode) Object.assign(S.settle, { mode: 'ratio', incMe: 0, incYou: 0, catRatio: {}, history: [] });
  S.reacts ||= {}; S.radarSeen ||= []; S.chat ||= []; S.tax ||= { gross: 0, children: 0 }; S.autoRules ||= { small: true, recur: true }; S.notify ||= { on: false, max: 5, day: '', count: 0 }; S.usmap ||= {}; S.events ||= []; if (S.cycle?.on && S.me?.sex !== 'f') { if (S.me && S.me.sex === undefined && S.onboarded) S.me.sex = 'f'; else S.cycle.on = false; } S.loans ||= []; S.assets ||= []; S.family ||= []; if (!S.cats.some((c) => c.id === 'loan')) S.cats.splice(S.cats.findIndex((c) => c.id === 'etc'), 0, { id: 'loan', name: '대출 이자', kind: 'out', color: '#455a64', share: 'full', budget: 0 }); for (const [id, name, kind] of [['trip', '여행', 'out'], ['club', '모임비', 'out'], ['work', '회사 돈', 'out'], ['workin', '회사 돈 받음', 'in']]) if (!S.cats.some((c) => c.id === id)) { const at = S.cats.findIndex((c) => c.id === (kind === 'in' ? 'inetc' : 'etc')); S.cats.splice(at < 0 ? S.cats.length : at, 0, { id, name, kind, color: CAT_COLORS[S.cats.length % CAT_COLORS.length], share: 'full', budget: 0 }); } if (!S.cats.some((c) => c.id === 'save')) S.cats.splice(S.cats.findIndex((c) => c.id === 'etc'), 0, { id: 'save', name: '저축·투자', kind: 'out', color: '#0a7049', share: 'full', budget: 0 });
  owedMigrate(); flowMigrate(); balMigrate(); storedMigrate();
}
let saveT;
function save(doSync = true) {
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('저장 공간이 부족해요. 백업 후 오래된 내역을 정리해 주세요'); }
  if (doSync) { clearTimeout(saveT); saveT = setTimeout(() => syncNow(false), 1500); }
  aiCatSoon();
  try { vnSoon(); } catch {} // 부팅 중(아직 정의 전)엔 건너뜀
  try { remindPush(); } catch {}
  try { devSoon(); } catch {}
}

/* 조회 헬퍼 */
const cat = (id) => S.cats.find((c) => c.id === id) || { id, name: id === 'hidden' ? '금액만 공유' : '기타', color: '#8a909c', share: 'full' };
const acc = (id) => S.accs.find((a) => a.id === id);
const liveAccs = () => S.accs.filter((a) => !a.archived && !(a.id === 'a_us' && !couple() && !accUsed(a))); // 혼자 쓰는데 빈 '우리 생활비통장'이 고르는 목록에 나오지 않게
const LV = { private: 0, amount: 1, full: 2 };
const stricter = (a, b) => (LV[a] <= LV[b] ? a : b);
const couple = () => S.me.mode !== 'solo';
const myName = () => S.me.name || '나';
const pName = () => S.pprof?.name || S.partner.name || (S.me.mode === 'dating' ? '연인' : '짝꿍');
const usName = () => (S.me.mode === 'dating' ? '데이트' : '우리');
const SPENDS = new Set(['spend', 'out']);
const TYPE = {
  spend: { l: '지출', i: 'spend' }, in: { l: '입금', i: 'in' }, out: { l: '출금', i: 'out' }, xfer: { l: '이체', i: 'swap' }, charge: { l: '지역화폐', i: 'coin' }, refund: { l: '환불', i: 'in' }, repay: { l: '원금 상환', i: 'bank' },
};
/* 가게 이름 정리: 문자·캡처 조각(괄호, @, 본인, 일시불, 승인 같은 말)을 걷어 낸다. 이름이 안 남으면 빈칸 */
const MER_NOISE = /\b(?:본인|가족|일시불|할부|\d+개월|승인|취소|체크|신용|누적|잔액|결제|사용|해외|국내|일반|[0-9*]{3,}|\d{1,2}\/\d{1,2}|\d{1,2}:\d{2})\b/g;
function cleanMerchant(m) {
  if (!m) return '';
  let x = String(m).replace(/\(주\)|㈜|주식회사|\(유\)|유한회사/g, ' ').replace(/\(\s*\)|\[\s*\]/g, ' ').replace(/[|@#*•·>~^_=]+/g, ' ');
  x = x.replace(/(본인|가족|일시불|할부|승인|취소|누적|체크카드|신용카드)/g, ' ').replace(MER_NOISE, ' ');
  x = x.replace(/^[\s)\]}.,:;\-–]+|[\s(\[{.,:;\-–]+$/g, '').replace(/\s{2,}/g, ' ').trim();
  x = x.replace(/^(?:씨유|CU)(?=\s|$)/i, 'CU').replace(/\(\s*([^)]*?)\s*\)/g, (a, b) => (b ? ` ${b}` : ' ')).replace(/\s{2,}/g, ' ').trim();
  return /[가-힣A-Za-z]{2,}/.test(x) ? x.slice(0, 30) : '';
}
function guessCat(merchant, t) { if (t !== 'in' && t !== 'refund' && isPG(merchant)) return 'unk'; return catAlive(guessCat0(merchant, t)); }
function guessCat0(merchant, t) {
  if (t === 'in') return /급여|월급|salary/i.test(merchant) ? 'salary' : 'inetc';
  if (t === 'refund') return 'refund';
  if (!merchant) return t === 'out' ? 'send' : 'etc';
  const key = merchant.replace(/\s+/g, '');
  if (S.mmap[key]) return S.mmap[key];
  for (const [c, re] of KEYWORDS) if (re.test(merchant)) return c;
  const ai = S.aicat?.[key]; if (ai?.c && ai.c !== 'etc') return ai.c;
  if (t === 'out') return /^[가-힣]{2,4}$/.test(merchant) ? 'send' : 'etc';
  return 'etc';
}
function defaultShare(catId, accId) {
  const c = cat(catId), a = acc(accId);
  return stricter(c.share || 'full', a?.share || 'full');
}
// 지출 부호: 지출/출금 +, 환불 -, 나머지 0
// 회사 돈(나중에 돌려받는 비용)은 내가 쓴 돈이 아님 → 쓴 돈·예산·통계에서 빼고, 통계 아래 한 줄로만
// 쓴 돈 규칙은 ledger.js 한 곳(저축·투자 칸 출금, 이체, 카드값, 내 계좌 간 이동, 원금 상환은 쓴 돈 아님) — tests/TREE.md
const spendVal = (t) => GGBLedger.spendVal(t, backAmt); // 내 몫만(회사·친구 몫은 backAmt)
const incVal = (t) => GGBLedger.incomeVal(t, inBack); // 들어온 돈(적금 만기·내 계좌에서 온 돈·돌려받은 몫 뺌)
const isSpendTx = (t) => GGBLedger.flowOf(t) === 'spend';
const myTx = () => S.txs.filter((t) => !t.deleted && t.status === 'confirmed');
const inboxTx = () => S.txs.filter((t) => !t.deleted && t.status === 'inbox');
const pTx = () => Object.values(S.ptx);
const inMonth = (arr, ym) => { const T = today(); return arr.filter((t) => ymOf(t.date) === ym && t.date <= T); }; // 앞날 기록은 나갈 돈이지 쓴 돈이 아님(달력과 같은 규칙)

function monthSums(ym) {
  const m = inMonth(myTx(), ym), p = inMonth(pTx(), ym);
  let me = 0, us = 0, you = 0, usMe = 0, usYou = 0, inc = 0;
  for (const t of m) { const v = spendVal(t); if (t.forUs) { us += v; usMe += v; } else me += v; inc += incVal(t); }
  for (const t of p) { const v = spendVal(t); if (t.forUs) { us += v; usYou += v; } else you += v; }
  return { me, us, you, usMe, usYou, inc, total: me + us + (couple() ? 0 : 0), mine: me + usMe };
}

/* 몸 리듬 */
const cycleInfo = (date = today()) => GGBCycle.info(S.cycle, date, today()); // 계산은 cycle.js(폰 안에서만)
const PHASE = { mens: '월경기', foll: '난포기', ovul: '배란기', lut: '황체기', late: '예정일 지남' };

/* 정산 */
function myRatio() {
  const st = S.settle;
  if (st.mode === 'half') return 50;
  if (st.mode === 'income' && !st.incMe && !st.incYou && st.incR != null) return st.incR; // 월소득은 적은 기기에만 있고, 다른 내 기기엔 나눈 비율만 온다
  if (st.mode === 'income') return GGBCore.incomeRatio(+st.incMe || 0, +st.incYou || 0);
  return st.ratio;
}
function settledFor(ym) {
  return (S.settle.history || []).filter((h) => h.ym === ym && !h.deleted).reduce((a, h) => a + (h.to === S.me.id ? h.amt : -h.amt), 0);
}
// 짝꿍 기록이 하나도 안 들어왔으면 정산 금액을 말하지 않는다(내 기록만으로 나누면 늘 '짝꿍이 보낼 돈'이 나옴)
const settleReady = () => pTx().length > 0;
const settleWait = () => (S.hh ? `${esc(pName())}님 기록이 아직 안 들어왔어요. 들어오면 정산을 계산할게요.` : `${esc(pName())}님과 연결하면 둘의 기록으로 정산을 계산해요.`);
function settlement(ym) {
  const items = [
    ...inMonth(myTx(), ym).filter((t) => t.forUs).map((t) => ({ amt: spendVal(t), paidByMe: true, cat: t.cat })),
    ...inMonth(pTx(), ym).filter((t) => t.forUs).map((t) => ({ amt: spendVal(t), paidByMe: false, cat: t.cat })),
  ].filter((x) => x.amt);
  const r = GGBCore.settle(items, { ratio: myRatio(), catRatio: S.settle.mode === 'cat' ? S.settle.catRatio : null, settled: settledFor(ym) });
  return { total: r.total, usMe: r.paidMe, usYou: r.paidYou, diff: r.diff, raw: r.raw, ratio: myRatio(), settled: settledFor(ym) };
}
function seesaw(st) {
  const W = 320, H = 120, cx = W / 2, py = 70;
  const deg = st.total ? Math.max(-11, Math.min(11, (st.diff / st.total) * 60)) : 0;
  return `<svg class="seesaw" viewBox="0 0 ${W} ${H}" role="img" aria-label="${st.diff > 0 ? '내가 더 냈어요' : st.diff < 0 ? pName() + '님이 더 냈어요' : '균형이 맞아요'}">
    <path d="M${cx - 18} ${H - 14} L${cx} ${py + 6} L${cx + 18} ${H - 14} Z" style="fill:var(--us)"/>
    <rect x="${cx - 60}" y="${H - 16}" width="120" height="4" rx="2" style="fill:var(--line)"/>
    <g class="plank" style="--deg:${-deg}deg;transform-origin:${cx}px ${py}px">
      <rect x="20" y="${py - 4}" width="${W - 40}" height="8" rx="4" style="fill:var(--ink)"/>
      <circle cx="44" cy="${py - 24}" r="18" style="fill:var(--me)"/><text x="44" y="${py - 19}" text-anchor="middle" class="sl" style="fill:var(--on-accent)">${esc(myName().slice(0, 2))}</text>
      <circle cx="${W - 44}" cy="${py - 24}" r="18" style="fill:var(--you)"/><text x="${W - 44}" y="${py - 19}" text-anchor="middle" class="sl" style="fill:var(--on-cool)">${esc(pName().slice(0, 2))}</text>
    </g></svg>`;
}

/* 계좌 잔액 */
function balances(upTo = today()) {
  return GGBLedger.balancesOf(S.accs, myTx(), { upTo, debit: (a) => GGBTax.cardType(a) === 'debit' });
}
// 잔액을 믿어도 되는 계좌인가: 사람이 잔액을 알려 줬거나(balAt), 옛날에 시작 금액을 적은 것. 통장은 기록만으로는 잔액을 알 수 없다
const balOff = (a) => GGBLedger.balGap(a, S.accs, myTx(), { debit: (x) => GGBTax.cardType(x) === 'debit' });
const balKnown = (a, b) => GGBLedger.balKnown(a, b[a.id] || 0);
// 예전에 '앱 밖 실제 잔액'만 적어 둔 계좌: 그 값을 적은 날의 잔액으로 삼는다(한 번만)
function balMigrate() {
  for (const a of S.accs) if (a.kind !== 'card' && a.realBal != null && !a.balAt) {
    const at = a.realAt || today(); if (+a.init) a.balPrev = { init: +a.init };
    a.balAmt = a.realBal; a.balAt = at; a.balT = '23:59'; a.balTs = new Date(at + 'T23:59:59').getTime(); delete a.realBal; delete a.realAt;
  }
}
const localSaved = (ym) => myTx().filter((t) => t.t === 'charge' && (!ym || ymOf(t.date) === ym)).reduce((a, t) => a + (t.bonus || 0), 0);
const wishSaved = () => S.wish.filter((w) => w.state === 'skip').reduce((a, w) => a + w.amt, 0);

/* ───────── 화면 상태 ───────── */
const UI = { tab: 'book', book: 'today', ym: ymOf(today()), scope: 'all', type: 'all', q: '', pview: false };
const root = $('#root');
/* 넓은 화면(PC, v149): 폰 화면을 늘리지 않고 왼쪽 메뉴 + 두 칸으로 편다. 내용·이름·누르는 것은 폰과 같고 자리만 다르다.
   장부 = 달력 | 그 달 기록, 재무·우리·설정도 두 칸, 시트는 오른쪽에서 열려 왼쪽이 계속 보인다. 모양은 index.html 스타일 맨 끝 '넓은 화면' 묶음 */
const WIDE_MQ = matchMedia('(min-width:1024px)'), wide = () => WIDE_MQ.matches;
const two = (l, r, cls = '') => `<div class="pc2 ${cls}"><div class="pcl">${l}</div><div class="pcr">${r}</div></div>`;
// 설정 글의 '이 폰'은 PC에서 사실과 다르다(기록은 그 PC에 저장됨)
const onPhone = () => /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const herePC = (h) => (onPhone() ? h : h.replace(/이 폰/g, '이 PC').replace(/폰 밖/g, 'PC 밖'));
// PC에서는 '이 폰' → '이 PC'. 안내 글만 바꾸고, 내가 적은 가게 이름·말·입력칸은 안 건드린다
function pcWords(el) {
  if (!el || onPhone() || !/이 폰|폰 밖/.test(el.textContent)) return;
  const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); for (let n; (n = w.nextNode());) if (/이 폰|폰 밖/.test(n.data) && !n.parentNode.closest('textarea,[data-tx],[data-ibedit],.bchat .me')) n.data = herePC(n.data);
}

/* 첫 방문(설치 안 한 브라우저, 아직 시작 전)이거나 ?get=1이면 받기 화면 한 장. '브라우저로 바로 쓰기'를 누르면 앱으로 */
function landingOn() {
  if (UI.noLanding) return false;
  const q = new URL(location.href).searchParams.has('get');
  if (q) return true;
  if (new URL(location.href).searchParams.get('auth') === '1') return false;
  return !S.onboarded && !isStandalone() && !localStorage.getItem('ggb.web') && !new URL(location.href).searchParams.has('join');
}
function renderLanding() {
  if ($('#landing')) return;
  root.innerHTML = `<iframe id="landing" class="landing" src="landing.html" title="Budger 받기"></iframe>`;
}
window.addEventListener('message', (e) => {
  if (e.origin !== location.origin || e.data !== 'budger-use-web') return;
  localStorage.setItem('ggb.web', '1'); UI.noLanding = true;
  const u = new URL(location.href); if (u.searchParams.has('get')) { u.searchParams.delete('get'); history.replaceState(null, '', u.pathname + u.search); }
  render();
});
function render() {
  widgetSoon();
  try { owedSweep(); } catch (e) { console.warn('owedSweep', e); }
  if (landingOn()) return renderLanding();
  if (!S.onboarded) return renderOnboard();
  if (S.pin && !sessionStorage.getItem('ggb.unlocked')) return lockScreen();
  const views = { book: viewBook, fin: viewFin, us: viewTogether, set: viewSet };
  if (!views[UI.tab] || (UI.tab === 'us' && !couple())) UI.tab = 'book';
  if (UI._lsTab !== UI.tab) { UI.lscope = 'me'; UI._lsTab = UI.tab; } if (UI.tab === 'book') UI.scope = 'all';
  const showMonth = UI.tab === 'book';
  const ymLabel = (() => { const [y, m] = UI.ym.split('-').map(Number); return (y === new Date().getFullYear() ? '' : y + '년 ') + m + '월'; })();
  const online = S.hh && GGBSync.online();
  const title = { badger: '', fin: couple() ? '내 재무' : '재무', us: usName(), set: '설정' }[UI.tab];
  const keepY = wide() && UI._lastTab === UI.tab && UI._lastYm === UI.ym ? $('.pcs')?.scrollTop || 0 : 0; UI._lastYm = UI.ym; // 오른쪽 목록은 따로 굴러서, 다시 그려도 보던 자리에
  root.innerHTML = `
  <div id="app" data-tab="${UI.tab}">
    <header class="top">
      ${showMonth ? `<h1 class="ttl"><span>${UI.lscope === 'us' ? esc(usName()) + ' 장부' : couple() ? '내 장부' : '장부'}</span></h1>`
        : UI.tab === 'set' ? wide() ? '<h1>설정</h1>' : `<h1>${UI.setSub && SET_SUBS[UI.setSub] ? `<button data-tab="set" aria-label="설정으로">${ic('left', 's')}</button><span>${SET_SUBS[UI.setSub]}</span>` : `<button data-tab="book" aria-label="뒤로">${ic('left', 's')}</button><span>설정</span>`}</h1>` : `<h1>${esc(title)}</h1>`}
      <div class="row" style="gap:6px">
      
      ${UI.tab !== 'set' ? `<button class="prof" data-tab="set" aria-label="설정">${esc((S.me.name || '나').slice(0, 1))}</button>` : ''}
      </div>
    </header>
    <main class="${UI._lastTab === undefined ? 'enter' : UI._lastTab !== UI.tab ? 'tabin enter' : ''}">${views[UI.tab]()}</main>
    ${dockHTML()}
  </div>`;
  pcWords(root);
  if (keepY) { const c = $('.pcs'); if (c) c.scrollTop = keepY; }
  afterRender();
}
const tabBtn = (id, l, i) => `<button class="tab" data-tab="${id}" ${UI.tab === id ? 'aria-current="page"' : ''}>${ic(i)}<span>${l}</span></button>`;




/* 사용자 눈의 카테고리 5개 (세부 카테고리는 내부 태그) */
const GROUPS = { fix: { l: '고정', c: 'var(--ink2)' }, life: { l: '생활', c: 'var(--local)' }, joy: { l: '즐거움', c: 'var(--me)' }, us: { l: '우리', c: 'var(--us)' }, future: { l: '미래', c: 'var(--pos)' } };
const G_FIX = new Set(['home', 'subs', 'edu', 'loan']), G_JOY = new Set(['cafe', 'shop', 'beauty', 'fun', 'gift', 'date', 'deliv']);
const groupOf = (t) => (t.forUs ? 'us' : t.cat === 'save' ? 'future' : t.recurId || G_FIX.has(t.cat) ? 'fix' : G_JOY.has(t.cat) ? 'joy' : 'life');
/* 나/우리 자동 분류 사전 (고치면 S.usmap으로 학습) */
const ME_RE = /생리대|탐폰|면도기|면도날|화장품|올리브영|립스틱|향수|네일|헤어|미용실|바버|개인|게임|스팀|닌텐도|플스|웹툰|피규어/i;
const US_RE = /장보기|마트|이마트|홈플러스|롯데마트|코스트코|트레이더스|쿠팡|컬리|관리비|가스|전기|수도|인터넷|정수기|월세|전세|대출이자|다이소|이케아|생활용품/i;
// 자동으로 들어온 기록(알림·캡처·파일·버저)은 공개 범위를 '버저 제안대로'로 고른 때만 '우리'로 짐작한다.
// 끔·안 정함·'우리 지출만'이면 내가 직접 고른 것(가게별 기억 S.usmap)만 따른다 — 공유 껐는데 '우리'가 되던 버그.
function guessForUs(merchant, fallback) {
  if (!couple()) return false;
  const k = String(merchant || '').replace(/\s+/g, '');
  if (k && S.usmap && k in S.usmap) return S.usmap[k];
  if (S.shareAns !== 'rules') return false;
  if (!merchant) return fallback;
  if (ME_RE.test(merchant)) return false;
  if (US_RE.test(merchant)) return true;
  return fallback;
}
/* 천 원 단위 말: 32,480 → "3만 2천 원" */
function wonK(n) {
  const a = Math.abs(n);
  if (a >= 1e8) { const r = Math.round(a / 1e4) * 1e4, e = Math.floor(r / 1e8), m = Math.round((r % 1e8) / 1e4); return `${e}억${m ? ' ' + m.toLocaleString('ko-KR') + '만' : ''} 원`; }
  if (a >= 1e7) return `${Math.round(a / 1e4).toLocaleString('ko-KR')}만 원`;
  const r = Math.round(a / 1000) * 1000;
  if (!r) return a ? '1천 원 미만' : '0원';
  const man = Math.floor(r / 1e4), ch = (r % 1e4) / 1000;
  return `${man ? man.toLocaleString('ko-KR') + '만' : ''}${man && ch ? ' ' : ''}${ch ? ch + '천' : ''} 원`;
}
/* B1 결제 직후 한 줄 */
function afterLine(list) {
  const sp = list.filter((t) => t && isSpendTx(t) && ymOf(t.date) === ymOf(today()));
  if (!sp.length || !S.budget) return '';
  const left = monthLeft();
  const head = sp.length === 1 ? `${sp[0].merchant || '지출'} ${won(sp[0].amt)}` : `${sp.length}건 ${won(sp.reduce((a, t) => a + t.amt, 0))}`;
  return left >= 0 ? `${head} · 이번 달 ${wonK(left)} 남음` : `${head} · 이번 달 ${wonK(-left)} 넘음`;
}
function monthLeft() { const p = monthPlan(); return p.free - p.todayS; }
function pingAfter(list) {
  const pa = payAfter(list), line = setAsideNow(list) || proofNow(list) || afterLine(list) || (pa && document.visibilityState !== 'visible' ? pa : ''); if (!line) return '';
  const n = S.notify; if (!n?.on || !('Notification' in window) || Notification.permission !== 'granted') return line;
  const h = new Date().getHours(); if (h >= 23 || h < 8) return line;
  const d = today(); if (n.day !== d) { n.day = d; n.count = 0; }
  if (n.count >= (n.max || 5) || document.visibilityState === 'visible') return line;
  // 잠금 화면엔 소리 없는 묶음 한 줄만: 금액·가게 숨김, '나만' 기록은 세지도 않음 (재설계 알림 예산)
  if (list.every((t) => t.share === 'private')) return line;
  const nDay = myTx().filter((t) => t.date === d && t.share !== 'private').length; if (!nDay) return line;
  n.count++; save(false);
  navigator.serviceWorker?.getRegistration().then((r) => r?.showNotification('Budger', { body: `오늘 ${nDay}건 적었어요`, icon: 'icons/icon-192.png', tag: 'day-bundle', renotify: false, silent: true })).catch(() => {});
  return line;
}


// 월급날 짐작: 최근 월급 기록 세 번 중 가장 늦은 날(주말·공휴일이면 앞당겨 들어오니까). 기록이 없으면 0
function paydayGuess() { const d = myTx().filter((t) => t.t === 'in' && t.cat === 'salary' && t.date <= today()).map((t) => t.date).sort().slice(-3).map((x) => +x.slice(8)); return d.length ? Math.max(...d) : 0; }
function sheetPayday() {
  const guess = S.payday ? 0 : paydayGuess(), day = S.payday || guess || 25, sh = S.paydayShift !== false, pay = !!payBase();
  const why = (ym) => { const raw = GGBCore.clampDay(ym, day), eff = GGBCore.paydayFor(ym, day, sh); if (eff === raw) return ''; const dw = DOW[parseD(eff).getDay()], rdw = DOW[parseD(raw).getDay()]; return `${+ym.slice(5)}월은 ${+eff.slice(8)}일(${dw}), ${+raw.slice(8)}일이 ${GGBCore.KR_HOLIDAYS.has(raw) ? '공휴일' : rdw + '요일'}이라서요`; };
  const ym = ymOf(today()), notes = [why(ym), why(ymShift(ym, 1))].filter(Boolean);
  openSheet(`<h3 id="sheetTitle">한 달 기준</h3>
    <div class="seg" id="mbSeg" role="group" aria-label="한 달 기준" style="margin:10px 0 16px">${[['cal', '1일부터'], ['pay', '월급날부터']].map(([k, l]) => `<button data-act="mb-pick" data-base="${k}" aria-pressed="${(k === 'pay') === pay}">${l}</button>`).join('')}</div>
    <p class="small muted" id="mbCal" style="margin:0 2px 14px"${pay ? ' hidden' : ''}>1일부터 말일까지를 한 달로 세요.</p>
    <div id="mbPay"${pay ? '' : ' hidden'}>
    <div class="row" style="align-items:baseline;gap:8px;margin:6px 0 14px"><span style="font:800 40px/1 var(--font);letter-spacing:-.03em">매달</span><input class="input" id="pdDay" inputmode="numeric" aria-label="월급날" value="${S.payday || guess || ''}" placeholder="25" style="width:90px;font:800 40px/1 var(--font);text-align:center;padding:6px"><span style="font:800 40px/1 var(--font)">일</span></div>
    ${guess ? '<p class="small muted" style="margin:-4px 2px 12px">월급 기록을 보고 채웠어요.</p>' : ''}
    <button class="row card" id="pdShift" role="switch" aria-checked="${sh}" style="width:100%;border:0;text-align:left;padding:14px 16px;margin-bottom:8px" onclick="this.setAttribute('aria-checked', this.getAttribute('aria-checked') !== 'true')"><span class="grow"><b style="display:block;font-size:15px">주말·공휴일이면 앞 영업일로</b><span class="small muted">${esc(notes[0] || '이번 달은 그대로예요')}</span></span><span class="sw"></span></button>
    <p class="small muted" style="margin:6px 2px 14px">월급날부터 다음 월급날 전날까지를 한 달로 세요. 월급이 미리 들어오면 그날부터 새 달이에요.</p>
    </div>
    <button class="btn primary block" data-act="payday-save">저장</button>`);
}
function exportCSV() {
  const q = (v) => { const x = String(v ?? ''); return /[",\n]/.test(x) ? `"${x.replace(/"/g, '""')}"` : x; };
  const rows = [['날짜', '시간', '종류', '금액', '내용', '분류', '세부', '계좌', '우리', '공개', '메모']];
  for (const t of myTx().sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || '')))) rows.push([t.date, t.time || '', TYPE[t.t]?.l || t.t, t.amt, t.merchant || '', SPENDS.has(t.t) ? GROUPS[groupOf(t)].l : TYPE[t.t]?.l || '', cat(t.cat).name, acc(t.acc)?.name || '', t.forUs ? 'Y' : '', t.share || '', t.memo || '']);
  const body = '﻿' + rows.map((r) => r.map(q).join(',')).join('\r\n'), name = `budger-${today()}.csv`;
  // 안드로이드 앱(웹뷰)은 blob 내려받기를 못 하니, 폰의 '공유'로 넘겨 파일·드라이브·메일에 저장
  if (window.BudgerNative && typeof window.BudgerNative.saveFile === 'function') { try { window.BudgerNative.saveFile(name, 'text/csv', body); toast('저장할 곳을 골라 주세요'); return; } catch (e) {} }
  const blob = new Blob([body], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000); toast('CSV 파일로 내보냈어요');
}
/* 앱 잠금 PIN: 해시만 저장, 기기 안에서만 */
async function pinHash(pin) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('budger:' + S.me.id + ':' + pin)); return btoa(String.fromCharCode(...new Uint8Array(b))); }
function sheetPin() {
  openSheet(`<h3 id="sheetTitle">앱 잠금</h3><p class="muted small" style="margin-top:-6px">앱을 열 때 숫자 4자리를 물어봐요. 잊으면 이 폰의 기록을 되살릴 수 없으니 백업해 두세요.</p>
    ${S.pin ? `<button class="btn block" data-act="pin-off">잠금 끄기</button>` : `<input class="input" id="pinIn" inputmode="numeric" maxlength="4" pattern="[0-9]*" placeholder="숫자 4자리" autocomplete="off" style="letter-spacing:.4em;text-align:center;font-size:22px"><button class="btn primary block" data-act="pin-on" style="margin-top:10px">잠금 켜기</button>`}`);
}
function lockScreen() {
  root.innerHTML = `<div class="lock"><img src="mascot/budger-default.svg" alt="" width="72" height="72"><h2>잠겨 있어요</h2><input class="input" id="unlock" inputmode="numeric" maxlength="4" autocomplete="off" aria-label="PIN" placeholder="••••"><p class="small muted" id="lockMsg"></p></div>`;
  const i = $('#unlock'); i.focus();
  i.addEventListener('input', async () => { if (i.value.length < 4) return; if (await pinHash(i.value) === S.pin) { sessionStorage.setItem('ggb.unlocked', '1'); render(); } else { i.value = ''; $('#lockMsg').textContent = '다시 입력해 주세요'; } });
}
/* 버저: 소환(버튼·당기기) 시트 */
function sheetBadger(prefill) {
  const msgs = S.chat.slice(-12).map((m) => m.who === 'me' ? `<p class="me">${esc(m.text)}</p>` : `<div class="a">${m.auto ? '<p class="muted" style="font-size:12px;margin:0 0 4px">묻기 전에 먼저 알려 드려요</p>' : ''}${badgerReply(m)}</div>`).join('');
  openSheet(`<div class="bsheet">
    <div class="bhead"><span class="mascot${RG ? ' rigm' : ''}">${RG ? RG.badgerSVG('sheetb', { sticker: true, vb: VB.join(' ') }) : (window.BADGER || {})[S.chat.length ? 'thinking' : 'default'] || ''}</span><h3 id="sheetTitle">버저</h3></div>
    <div class="bchat">${msgs || '<p class="quiet">카드 문자나 캡처를 넣거나, 쓴 돈을 말로 적거나, "방금 거 5,500원이야"처럼 고치거나, 물어보세요.</p>'}</div>
    ${chatAsk()}
    <div class="hints2">${[['뭘로 낼까?'], [couple() ? '우리 괜찮아?' : '이번 달 괜찮아?'], [couple() ? '누가 얼마?' : '뭐 놓친 거 없어?'], ['연말정산 얼마나 받을까?']].map(([q]) => `<button class="chip" data-say="${esc(q)}">${esc(q)}</button>`).join('')}</div>
    ${inBar('bForm', 'bIn', prefill, '적기 · 묻기')}
  </div>`);
  if (RG) { const m = $('.bhead .rigm'); if (m) { Sb = RG.B(m); Sb.shadow.style.display = 'none'; } }
  requestAnimationFrame(() => { const c = $('.bchat'); if (c) c.scrollTop = c.scrollHeight; sheetBody.scrollTop = sheetBody.scrollHeight; });
}
/* 기웃거리기: 할 말 있을 때만, 하루 1회, 무시하면 사라짐 */
function peekLine() {
  if (S.peekDay === today() || UI.peekGone) return null;
  const clp = clPeek(); if (clp) return clp;
  const pp = payPeek(); if (pp) return pp;
  const tp0 = taxPeek(); if (tp0) return tp0;
  if (window.GGBTips) { const tp = GGBTips.firstNotice(myTips(), today(), S.tipSeen || []); if (tp) { (S.tipSeen ||= []).push(tp.id); save(false); return { text: tp.head, act: 'tips' }; } }
  const cc = { items: completeness().items.filter((i) => !isLater(i)) };
  const q = cc.items.find((i) => i.kind === 'quiet'); if (q) return { text: q.text, say: '뭐 놓친 거 없어?' };
  const miss = cc.items.find((i) => i.kind === 'recur' || i.kind === 'loan' || i.kind === 'gap'); if (miss) return { text: miss.text, say: '뭐 놓친 거 없어?' };
  for (const L of (S.loans || []).filter((l) => !l.done)) { const dd = diffDays(today(), loanNext(L)); if (dd >= 0 && dd <= 3) return { text: `${L.name} 상환이 ${dd ? dd + '일 뒤' : '오늘'}예요 · ${wonK(loanRow(L).pay)}`, say: '대출 얼마 남았어?' }; }
  if (!S.budget && myTx().length >= 15) return { text: '기록이 꽤 쌓였어요. 한 달 예산을 정해 볼까요?', act: 'budget' };
  return null;
}
// 먼저 말하기(결제 추천 쪽): 결제 직후 비교 → 실적 임박. 내 카드·실적만, 행사·권유 없음
function payPeek() {
  if (!window.GGBAdvisor) return null;
  const T = today(), [y, m] = ymOf(T).split('-').map(Number), left = new Date(y, m, 0).getDate() - Number(T.slice(8));
  if (left > 7) return null;
  const wk = myTx().filter((t) => isSpendTx(t) && t.date > addDays(T, -7)).reduce((a, t) => a + spendVal(t), 0);
  for (const c of myCards()) {
    if (!c.card || !(c.card.prev > 0) || c.spent >= c.card.prev) continue;
    const need = c.card.prev - c.spent; if (need > Math.max(wk, 1)) continue;
    const big = need >= 1e4 ? `${Math.round(need / 1000) / 10}만` : won(need);
    return { small: '실적 임박', text: `${c.a.name || c.card.name} 실적까지`, big, sub: `${left}일 남았어요`, act: 'pay', sun: true };
  }
  return null;
}
// 결제 직후 비교: 버저 타일 위 말풍선 (하루 한 번, 6초 뒤 들어감, 누르면 그 결제로 추천 시트)
function payPeekShow() {
  const ap = S.afterPay; if (!ap || ap.day !== today() || ap.shown || document.visibilityState !== 'visible' || $('#sheet.on')) return;
  ap.shown = true; save(false);
  let el = $('#payPeek'); if (el) el.remove();
  el = document.createElement('button'); el.id = 'payPeek'; el.className = 'paypeek'; el.setAttribute('role', 'status');
  el.innerHTML = ap.kind === 'saved' ? `<span class="pp-hd" aria-hidden="true">${BZ_TILE}</span><span class="pp-l"><small>추천대로 냈어요</small><b>${esc(ap.name)}</b></span><span class="pp-r"><em class="num">${ap.more.toLocaleString('ko-KR')}</em><i>원 아꼈어요</i></span>`
    : `<span class="pp-hd" aria-hidden="true">${BZ_TILE}</span><span class="pp-l"><small>결제 직후</small><b>${esc(ap.name)}였으면</b></span><span class="pp-r"><em class="num">+${ap.more.toLocaleString('ko-KR')}</em><i>더 아꼈어요</i></span>`;
  const r = $('#bzTile')?.getBoundingClientRect(); el.style.bottom = (r ? innerHeight - r.top + 10 : 110) + 'px';
  document.body.appendChild(el);
  const hide = () => { if (!el.isConnected) return; if (RM()) { el.remove(); return; } el.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(16px)', opacity: 0 }], { duration: 260, easing: 'ease-in' }).onfinish = () => el.remove(); };
  if (!RM()) el.animate([{ transform: 'translateY(16px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 450, easing: 'cubic-bezier(.34,1.56,.64,1)' });
  bzPlay('look');
  let y0 = null;
  el.addEventListener('pointerdown', (e) => { y0 = e.clientY; });
  el.addEventListener('pointerup', (e) => { if (y0 != null && e.clientY - y0 > 24) { hide(); y0 = null; return; } y0 = null; const t = S.txs.find((x) => x.id === ap.txId); el.remove(); sheetPay(t ? { amt: t.amt, place: PLACE_OF_TX(t) } : null); });
  setTimeout(hide, 6000); bzAskOff(); setTimeout(() => { try { bzAsk(); } catch (e) {} }, 6500);
}
function peekHTML() {
  const p = peekLine(); if (!p) return '';
  return `<div class="peek" role="status"><button class="pk-face" ${p.act ? `data-act="${p.act}"` : `data-peeksay="${esc(p.say)}"`} aria-label="버저">${(window.BADGER || {}).peek || ''}</button><button class="pk-say" ${p.act ? `data-act="${p.act}"` : `data-peeksay="${esc(p.say)}"`}>${esc(p.text)}</button><button class="pk-x" data-act="peek-x" aria-label="닫기">${ic('x', 's')}</button></div>`;
}
/* ───── 재무: 순자산·대출·저축·세금·지역화폐 ───── */
const LOAN_KIND = { mortgage: '주택담보대출', jeonse: '전세대출', credit: '신용대출', student: '학자금대출', overdraft: '마이너스통장', other: '대출' };
const LOAN_METHOD = { annuity: '원리금균등', equal: '원금균등', bullet: '만기일시' };
const loanRow = (L) => GGBCore.loanSchedule({ bal: L.bal, rate: L.rate, months: Math.max(1, L.months), method: L.method })[0] || { int: 0, prin: 0, pay: 0, bal: 0 };
function loanNext(L) { return GGBCore.occurrenceAfter({ freq: 'm', day: L.day || 25 }, L.last || addDays(today(), -1)); }
function loanTotals(L) { const rows = GGBCore.loanSchedule({ bal: L.bal, rate: L.rate, months: Math.max(1, L.months), method: L.method }); return { int: rows.reduce((a, r) => a + r.int, 0), months: rows.length }; }
// 상환일이 지나면: 이자 = 고정 지출, 원금 = 부채 감소(지출 아님)
function materializeLoans() {
  let n = 0;
  for (const L of S.loans || []) {
    if (L.done || !(L.bal > 0)) continue;
    for (const date of GGBCore.dueDates({ freq: 'm', day: L.day || 25 }, L.last || today(), today())) {
      const r = loanRow(L); if (!r.pay) break;
      const now = Date.now(), base = { date, time: '09:00', acc: L.acc || accForKind('bank')?.id || '', forUs: L.owner === 'us', share: L.share || 'private', memo: '', created: now, updated: now, status: 'confirmed', source: 'recurring', loanId: L.id, src: 'loan' };
      const have = (id) => S.txs.some((x) => x.id === id), iid = `${L.id}_${date}_i`, pid = `${L.id}_${date}_p`; // 폰과 PC가 각자 적어도 같은 기록이 되게 정해진 id
      if (r.int && !have(iid)) S.txs.push({ ...base, id: iid, t: 'spend', amt: r.int, merchant: `${L.name} 이자`, cat: 'loan' });
      if (r.prin && !have(pid)) S.txs.push({ ...base, id: pid, t: 'repay', amt: r.prin, merchant: `${L.name} 원금`, cat: 'loan' });
      L.bal = r.bal; L.months = Math.max(0, L.months - 1); L.last = date; n++;
      if (L.bal <= 0) { L.done = true; break; }
    }
  }
  if (n) save(false);
}
/* 순자산: 아는 것만 더한다. 통장 잔액을 하나라도 모르면 ready=false → 숫자 대신 잔액을 묻는다(전엔 0원에서 쓴 돈만 빼서 −360만).
   재무 탭에 보이는 것(내 것)만. 함께 쓰는 통장·대출은 우리 탭에 있다 */
function netWorth() {
  const b = balances(), mine = liveAccs().filter((a) => !(couple() && a.owner === 'us')), w = mine.filter((a) => a.kind !== 'card' && accUsed(a));
  const known = w.filter((a) => balKnown(a, b)), banks = w.filter((a) => a.kind === 'bank'), blind = banks.find((a) => !balKnown(a, b));
  const sum = (l) => l.reduce((x, a) => x + (b[a.id] || 0), 0);
  const flow = sum(known.filter((a) => a.kind !== 'save'));
  const saved = sum(known.filter((a) => a.kind === 'save')); // 목표에 모은 돈은 통장 안에 있는 돈의 이름표라 또 더하지 않음
  const cardDue = GGBLedger.cardDue(mine.filter((a) => a.kind === 'card' && GGBTax.cardType(a) !== 'debit').map((a) => a.id), myTx(), today());
  const debt = (S.loans || []).filter((l) => !l.done && l.owner !== 'you' && !(couple() && l.owner === 'us')).reduce((x, l) => x + (l.bal || 0), 0);
  const own = (S.assets || []).reduce((x, a) => x + (a.value || 0), 0);
  const ask = blind || (!banks.length && mine.find((a) => a.kind === 'bank')) || null;
  return { flow, saved, debt, cardDue, own, net: flow + saved + own - debt - cardDue, ready: !!banks.length && !blind, askAcc: ask ? ask.id : '' };
}
const balAsk = (w, cls = 'btn primary') => `<button class="${cls}" ${w.askAcc ? `data-acc="${w.askAcc}"` : 'data-act="acc-new" data-kind="bank"'}>통장 잔액 넣기</button>`;
function whereCard() {
  const ym = ymOf(today());
  const all = [...inMonth(myTx(), ym), ...(couple() ? inMonth(pTx(), ym) : [])];
  const by = {}; for (const t of all) { const v = spendVal(t); if (!v || t.hidden) continue; by[t.cat] = (by[t.cat] || 0) + v; }
  const top = Object.entries(by).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).slice(0, 4);
  if (!top.length) return '';
  const max = top[0][1];
  return `<button class="where card2" data-act="stats" aria-label="이번 달 어디에 썼는지 자세히"><p class="cap">이번 달 어디에</p>
    ${top.map(([k, v]) => `<span class="wr">${hueTile(k)}<i style="--w:${Math.max(6, Math.round((v / max) * 100))}%"></i><b class="num">${wonMs(v)}</b></span>`).join('')}</button>`;
}
/* 달별 카테고리 통계 시트: 도넛(큰 5개 + 기타) · 목록(지난달 대비) · 버저 한 줄. 좌우로 밀어 달 넘기기, 누르면 그 카테고리 기록 */
// 도넛 색: 카테고리 고유 색(칩·아이콘과 같은 색). 어두운 시트 위에서 너무 어두우면 밝혀 쓰고, 한 도넛 안에서 겹치면 남는 색으로. 기타·비공개는 회색
const ST_OTHER = '#4a4a51', ST_HIDDEN = '#8a8a93';
const stLum = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255].map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0); };
const stMix = (h, t) => '#' + [0, 1, 2].map((i) => { const v = parseInt(h.slice(1 + i * 2, 3 + i * 2), 16); return Math.round(v + (255 - v) * t).toString(16).padStart(2, '0'); }).join('');
const stLift = (h) => { if (!/^#[0-9a-f]{6}$/i.test(h || '')) return ST_HIDDEN; const bg = stLum('#141416'); for (let t = 0; t <= 0.6; t += 0.05) { const c = stMix(h, t); if ((stLum(c) + 0.05) / (bg + 0.05) >= 3.2) return c; } return stMix(h, 0.6); };
function stColors(r) {
  const out = {}, used = new Set();
  for (const s of r.slices) {
    if (s.other) { s.keys.forEach((k) => (out[k] = ST_OTHER)); continue; }
    let c = s.key === 'hidden' ? ST_HIDDEN : (cat(s.key).color || '').toLowerCase();
    if (s.key !== 'hidden' && used.has(c)) c = CAT_COLORS.find((x) => !used.has(x)) || c;
    used.add(c); out[s.key] = s.key === 'hidden' ? c : stLift(c);
  }
  return out;
}
const stName = (k) => (k === 'hidden' ? '금액만 공유' : cat(k).name);
const josa = (w, a, b) => { const c = String(w || '').charCodeAt(String(w || '').length - 1); return c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 ? a : b; };
// 주머니: 전체 · 우리(함께 쓰는 돈, 짝꿍 것 포함) · 용돈(내 것 중 우리 아닌 것). 커플일 때만
const stPk = () => (couple() ? UI.stPk || 'all' : 'all');
const stTx = (ym) => { const pk = stPk(); const mine = inMonth(myTx(), ym), pt = couple() ? inMonth(pTx(), ym) : [];
  return pk === 'us' ? [...mine, ...pt].filter((t) => t.forUs) : pk === 'me' ? mine.filter((t) => !t.forUs) : [...mine, ...pt]; };
const stRows = (ym, upTo) => stTx(ym).filter((t) => !upTo || +t.date.slice(8) <= upTo).map((t) => ({ key: t.hidden ? 'hidden' : catAlive(t.cat), v: spendVal(t) })).filter((x) => x.v);
function stFirstYm() { let f = ymOf(today()); for (const t of [...myTx(), ...(couple() ? pTx() : [])]) if (t.date && ymOf(t.date) < f) f = ymOf(t.date); return f; }
// 이번 달은 지난달 같은 날짜까지와 비교, 지난 달은 그 전달 전체와
function catStats(ym) {
  const isNow = ym === ymOf(today());
  // 기록이 끊긴 달과는 견주지 않는다: 덜 들어온 것이 아낀 것처럼 보임
  const pm = ymShift(ym, -1), upTo = isNow ? new Date().getDate() : 0, days = (m, to) => stTx(m).filter((t) => !to || +t.date.slice(8) <= to).map((t) => t.date);
  const lastD = (m) => new Date(+m.slice(0, 4), +m.slice(5, 7), 0).getDate(), last = days(pm).length;
  const thin = last > 0 && (GGBLedger.hasHole(days(pm, upTo), `${pm}-01`, `${pm}-${pad(Math.min(lastD(pm), upTo || 31))}`) || GGBLedger.hasHole(days(ym, upTo), `${ym}-01`, `${ym}-${pad(upTo || lastD(ym))}`));
  const r = GGBCore.catMonth(stRows(ym), thin ? [] : stRows(pm, upTo)); r.thin = thin;
  r.vs = isNow ? '지난달 이맘때보다' : `${+ymShift(ym, -1).slice(5)}월보다`;
  return r;
}
function stLine(r) {
  const c = GGBCore.catComment(r); if (!c) return '';
  const W = GGBCore.wonSay;
  if (c.kind === 'up') { const n = stName(c.key); return r.rows.find((x) => x.key === c.key).pv ? `${n}${josa(n, '이', '가')} ${r.vs} ${W(c.d)} 늘었어요` : `${n}에 ${W(c.d)}을 새로 썼어요`; }
  if (c.kind === 'down') return `${r.vs} ${W(c.d)} 덜 썼어요`;
  return `${stName(c.key)}에 제일 많이 썼어요. 전체의 ${c.pct}%예요`;
}
const stDelta = (x, r) => (!r.prevTotal ? '' : !x.pv ? '새로' : Math.abs(x.d) < 1000 ? '비슷' : (x.d > 0 ? '+' : '−') + wonMs(Math.abs(x.d)));
function stDonut(r, col) {
  const R = 70, C = 2 * Math.PI * R, gap = r.slices.length > 1 ? 2.5 : 0;
  let off = 0;
  const segs = r.slices.map((s, i) => { const len = (s.v / r.total) * C; const h = `<circle class="seg" cx="90" cy="90" r="${R}" data-stcat="${esc(s.keys.join(','))}" style="stroke:${col[s.keys[0]]};stroke-dasharray:${Math.max(0.5, len - gap).toFixed(2)} ${C.toFixed(2)};stroke-dashoffset:${(-off).toFixed(2)}"/>`; off += len; return h; }).join('');
  const label = r.slices.map((s) => `${s.other ? '기타' : stName(s.key)} ${s.pct}%`).join(', ');
  return `<div class="st-dn"><svg viewBox="0 0 180 180" role="img" aria-label="${esc(label)}"><g transform="rotate(-90 90 90)">${segs}</g></svg><div class="ctr"><span>${{ all: couple() ? '쓴 돈 전체' : '쓴 돈', us: usName() + ' 돈', me: '내 용돈' }[stPk()]}</span><b>${bigNum(r.total)}</b></div></div>`;
}
function stHTML() {
  const ym = UI.st.ym, [y, m] = ym.split('-').map(Number), T = ymOf(today());
  const label = (y === new Date().getFullYear() ? '' : y + '년 ') + m + '월';
  const head = `<div class="st-h"><button data-act="st-prev" aria-label="이전 달" ${ym > stFirstYm() ? '' : 'disabled'}>${ic('left', 's')}</button><h3 id="sheetTitle">${label} 어디에 썼나</h3><button data-act="st-next" aria-label="다음 달" ${ym < T ? '' : 'disabled'}>${ic('right', 's')}</button></div>`;
  const r = catStats(ym), anim = UI.st.dir ? ` style="--sx:${UI.st.dir > 0 ? 28 : -28}px" data-in="1"` : '';
  const pk = couple() ? `<div class="chips st-pk" role="group" aria-label="주머니">${[['all', '전체'], ['us', usName()], ['me', '용돈']].map(([k, l]) => `<button class="chip" data-stpk="${k}" aria-pressed="${stPk() === k}">${esc(l)}</button>`).join('')}</div>` : '';
  const workLine = stOutLine(ym);
  if (!r.total) return `${head}${pk}<div class="st-sw"${anim}>${workLine}<div class="empty"><b>${m}월은 ${stPk() === 'all' ? '' : stPk() === 'us' ? usName() + ' ' : '용돈 '}지출 기록이 없어요</b>${ym > stFirstYm() ? '옆으로 밀면 지난달을 볼 수 있어요.' : ''}</div></div>`;
  const vs = r.prevTotal ? `<p class="st-vs">${r.vs} <b class="num">${r.total >= r.prevTotal ? '+' : '−'}${wonMs(Math.abs(r.total - r.prevTotal))}</b></p>` : r.thin ? '<p class="st-vs">기록이 빈 날이 많아 지난달과 견주지 않았어요</p>' : '';
  const line = stLine(r);
  const cap = { all: couple() ? '쓴 돈 전체' : '쓴 돈', us: usName() + ' 돈', me: '내 용돈' }[stPk()];
  const more = (() => { const keep = UI.ym; UI.ym = ym; const h = viewStats(); UI.ym = keep; return h; })();
  return `${head}${pk}<div class="st-sw"${anim}><p class="st-cap">${esc(cap)}</p><p class="st-big">${bigNum(r.total)}</p>${vs}${stBigHTML(r)}${line ? `<p class="st-say">${esc(line)}</p>` : ''}${workLine}</div>${more}`;
}
function stCatHTML() {
  const ym = UI.st.ym, m = +ym.slice(5), keys = UI.st.cat.split(','), set = new Set(keys);
  const arr = stTx(ym).filter((t) => spendVal(t) && set.has(t.hidden ? 'hidden' : catAlive(t.cat))).sort(sortTx);
  const name = keys.length > 1 ? '기타' : stName(keys[0]);
  const groups = {}; for (const t of arr) (groups[t.date] ||= []).push(t);
  return `<div class="st-h"><button data-act="st-back" aria-label="카테고리 통계로">${ic('left', 's')}</button><h3 id="sheetTitle">${m}월 ${esc(name)}</h3><span class="st-sum num">${won(arr.reduce((a, t) => a + spendVal(t), 0))}</span></div>
  ${keys.length > 1 ? `<p class="st-of">${keys.map((k) => esc(stName(k))).join(' · ')}</p>` : ''}
  ${stCatMore(keys, ym)}${arr.length ? '<h2 class="sec"><span>기록</span></h2>' : ''}
  ${arr.length ? Object.entries(groups).map(([d, ts]) => `<h2 class="sec"><span>${dayLabel(d)}</span><span class="num">−${won(ts.reduce((a, t) => a + spendVal(t), 0))}</span></h2><div class="grp">${ts.map(txRow).join('')}</div>`).join('') : '<div class="empty"><b>기록이 없어요</b></div>'}`;
}
function stRender(open) {
  const html = UI.st.cat ? stCatHTML() : stHTML();
  if (open || !sheet.classList.contains('on')) openSheet(html); else { sheetBody.innerHTML = html; sheetBody.scrollTop = 0; }
  UI.st.dir = 0;
  const el = sheetBody.querySelector('.st-sw'); if (!el) return;
  let x0 = 0, y0 = 0, on = false;
  el.addEventListener('touchstart', (e) => { const t = e.touches[0]; x0 = t.clientX; y0 = t.clientY; on = true; }, { passive: true });
  el.addEventListener('touchend', (e) => { if (!on) return; on = false; const t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0; if (Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(dy) * 1.5) stMove(dx < 0 ? 1 : -1); }, { passive: true });
}
function stMove(n) { const ym = ymShift(UI.st.ym, n); if (ym > ymOf(today()) || ym < stFirstYm()) return; UI.st = { ym, cat: null, dir: n }; stRender(); }
function sheetStats(ym) { UI.st = { ym: ym && ym <= ymOf(today()) ? ym : ymOf(today()), cat: null, dir: 0 }; stRender(true); }
/* 내 카드: 상품을 고른 카드마다 전월 실적·이번 달 혜택, 놓친 혜택 한 줄, 어디서 무슨 카드 */
function myCards() {
  const CC = window.GGBCards, ym = ymOf(today()), txs = myTx();
  return liveAccs().filter((a) => a.kind === 'card' && !(couple() && a.owner === 'us')).map((a) => { const card = cardOfAcc(a); return { accId: a.id, a, card, ...(card ? CC.month(card, a.id, txs, ym) : {}) }; });
}
/* 계좌 하나의 카드 혜택표: 고른 상품(정보가 90일 넘었고 새로 찾은 게 있으면 그것) → 직접 고친 것 → 버저가 찾은 것 */
const AUTO_PREP = new WeakMap();
function autoCard(a) {
  const au = a.auto; if (!au?.found || !au.b?.length) return null;
  if (!AUTO_PREP.has(au)) AUTO_PREP.set(au, window.GGBCards.prep({ id: 'auto_' + a.id, issuer: au.issuer || '', name: au.name || a.name, auto: true, asOf: au.asOf || au.m + '-01', src: au.src?.[0]?.u || '', tiers: au.tiers ? JSON.parse(JSON.stringify(au.tiers)) : null, excludes: [...(au.excludes || [])], b: JSON.parse(JSON.stringify(au.b)), verified: !!au.tiers }));
  return AUTO_PREP.get(au);
}
function cardOfAcc(a) {
  const CC = window.GGBCards, cat = a.product ? CC.byId(a.product) : null, au = autoCard(a);
  if (cat && !(au && CC.staleness(cat, today()).old)) return cat;
  if (a.customCard) return CC.prep({ id: 'custom', issuer: '', name: a.name, mine: true, asOf: today(), ...JSON.parse(JSON.stringify(a.customCard)) });
  return au || cat;
}
/* 카드 혜택 자동 채우기: 카드 이름(또는 앞면 사진에서 읽은 이름)만 있으면 서버가 검색해 혜택·전월 실적·월 한도·이번 달 행사를 채운다.
   달마다 한 번 다시 확인(같은 카드·같은 달은 서버 캐시라 여러 사람이 써도 검색 한 번). 사용자는 아무것도 적지 않는다 */
function cardQ(a) {
  if (a.cardQ?.name) return a.cardQ;
  const cc = a.product ? window.GGBCards.byId(a.product) : null;
  if (cc) return { issuer: cc.issuer, name: cc.name.replace(/\s*\(.*\)$/, '') };
  return window.GGBCards.query(a.name);
}
const CARD_BUSY = new Set();
async function cardAuto(a, { force = false } = {}) {
  const url = aiUrl(), m = ymOf(today()), q = cardQ(a);
  if (!a || a.kind !== 'card' || !url || !navigator.onLine || !q) return null;
  if (!force && a.auto?.m === m) return a.auto;
  if (CARD_BUSY.has(a.id)) return null;
  if (!S.aiMonth || S.aiMonth.ym !== m) S.aiMonth = { ym: m, n: 0 };
  // 이번 달 AI를 다 써도 부른다: 카드 DB에 있으면 서버가 상한 없이 답하고, 없으면 서버가 상한으로 막는다
  CARD_BUSY.add(a.id); a.autoTry = today();
  try {
    const u = new URL(url, location.href); u.search = new URLSearchParams({ op: 'cardinfo', issuer: q.issuer || '', name: q.name, m }).toString();
    const r = await fetch(u, { headers: { 'x-anon': fbState().anon } });
    const j = await r.json().catch(() => ({}));
    if (j.fallback || j.error || typeof j.found !== 'boolean') return null;
    if (!j.db) { S.aiMonth.n++; (S.aiLog ||= []).push({ at: Date.now(), body: `카드 이름 '${q.issuer} ${q.name}' → 혜택·이번 달 행사 찾기 (카드번호·쓴 돈은 안 보냄)` }); if (S.aiLog.length > 60) S.aiLog = S.aiLog.slice(-60); }
    const prev = a.auto;
    a.auto = { m, at: Date.now(), q, found: j.found, issuer: j.issuer, name: j.name, kind: j.kind, asOf: j.asOf, tiers: j.tiers, excludes: j.excludes, b: j.b || [], events: j.events || [], src: j.src || [] };
    if (!j.found && prev?.found) a.auto = { ...prev, m, at: Date.now(), events: [] }; // 이번 달 못 찾으면 지난 혜택표 유지
    if (j.found && !a.product) { const hit = window.GGBCards.findByName(`${j.issuer} ${j.name}`); if (hit) a.product = hit; }
    a.updated = Date.now(); save(false);
    return a.auto;
  } catch { return null; } finally { CARD_BUSY.delete(a.id); }
}
/* 카드 고르기: 서버 카드 DB 목록(카드사·이름만, 하루 캐시)과 앱 안 카탈로그에서 이름 칸에 맞는 후보를 보여 준다. 고르면 바로 혜택이 채워진다 */
let CARD_LIST = (() => { try { return JSON.parse(localStorage.getItem('ggb.cardlist') || 'null'); } catch { return null; } })();
async function cardListLoad() {
  if (CARD_LIST && Date.now() - CARD_LIST.at < 864e5) return CARD_LIST;
  const url = aiUrl(); if (!url || !navigator.onLine) return CARD_LIST;
  try {
    const u = new URL(url, location.href); u.search = 'op=cardlist';
    const j = await (await fetch(u)).json();
    if (Array.isArray(j.cards)) { CARD_LIST = { at: Date.now(), m: j.m, cards: j.cards }; try { localStorage.setItem('ggb.cardlist', JSON.stringify(CARD_LIST)); } catch {} }
  } catch {}
  return CARD_LIST;
}
const cardKey = (s) => String(s || '').toLowerCase().replace(/[\s·™®&+()\-_.]/g, '').replace(/카드$/, '');
function cardIssuerOf(s) { for (const [rx, full] of window.GGBCards.ISSUERS) if (rx.test(s || '')) return full; return ''; }
function cardPicks(text, n = 6) {
  const all = [...(CARD_LIST?.cards || []).map((c) => ({ issuer: c.i, name: c.n, kind: c.k === 'c' ? 'check' : 'credit', alias: c.a || [] })),
    ...(window.GGBCards?.CATALOG || []).map((c) => ({ issuer: c.issuer, name: c.name.replace(/\s*\(.*\)$/, ''), id: c.id, alias: [] }))];
  const seen = new Set(), uniq = all.filter((c) => { const k = cardKey(c.issuer + c.name); if (seen.has(k)) return false; seen.add(k); return true; });
  const iss = cardIssuerOf(text); let rest = String(text || '');
  if (iss) for (const [rx] of window.GGBCards.ISSUERS) rest = rest.replace(rx, '');
  const k = cardKey(rest.replace(/^\s*(뱅크|은행)/, ''));
  const sameIss = (c) => !iss || cardIssuerOf(c.issuer) === iss;
  if (!k) return iss ? uniq.filter(sameIss).slice(0, 12) : [];
  const hit = uniq.filter((c) => sameIss(c) && [c.name, ...c.alias].some((x) => cardKey(x).includes(k) || cardKey(c.issuer + x).includes(k)));
  if (hit.length) return hit.slice(0, n);
  // 띄어 말한 조각이 모두 들어 있으면 ("원더 리빙" → '원더카드 리빙')
  const toks = rest.replace(/^\s*(뱅크|은행)/, '').split(/\s+/).map(cardKey).filter((t) => t.length >= 2);
  return toks.length > 1 ? uniq.filter((c) => sameIss(c) && [c.name, ...c.alias].some((x) => { const kk = cardKey(c.issuer + x); return toks.every((t) => kk.includes(t)); })).slice(0, n) : [];
}
function cardPickHTML(text) {
  const ps = cardPicks(text);
  if (!ps.length) return '';
  const iss = cardIssuerOf(text), only = iss && ps.length > 1 && !cardKey(String(text).replace(/신한|삼성|현대|KB|국민|롯데|하나|우리|농협|NH|BC|비씨|카카오|토스|케이뱅크/gi, '').replace(/뱅크|은행/, ''));
  return `${only ? `<p class="small muted" style="margin:8px 2px 4px">${esc(iss)} 중 어떤 카드예요?</p>` : ''}<div class="chips" style="margin-top:8px">${ps.map((c) => `<button class="chip" data-act="card-pick" data-i="${esc(c.issuer)}" data-n="${esc(c.name)}" data-id="${esc(c.id || '')}">${esc(c.name.startsWith(c.issuer.replace(/카드$/, '')) ? c.name : `${c.issuer.replace(/카드$/, '')} ${c.name}`)}${c.kind === 'check' && !/체크/.test(c.name) ? ' <span class="muted">체크</span>' : ''}</button>`).join('')}</div>`;
}
async function cardPickGo(issuer, name, id) {
  const nm = $('#aName'); if (!nm) return;
  nm.value = (name.startsWith(issuer.replace(/카드$/, '')) ? name : `${issuer.replace(/카드$/, '')} ${name}`).slice(0, 20);
  if ($('#aProd')) $('#aProd').value = id || ''; if ($('#aQ')) $('#aQ').value = id ? '' : JSON.stringify({ issuer, name });
  const pk = $('#aPick'); if (pk) pk.innerHTML = '';
  if (id) { const bx = $('#aAuto'); if (bx) bx.innerHTML = cardAutoBox({ id: 'tmp', kind: 'card', name: nm.value, product: id }); return; }
  const tmp = { id: 'tmp', kind: 'card', name: nm.value, cardQ: { issuer, name } }, bx = $('#aAuto');
  const p = cardAuto(tmp); if (bx) bx.innerHTML = cardAutoBox(tmp);
  await p; if (bx && document.body.contains(bx)) bx.innerHTML = cardAutoBox(tmp);
  if (tmp.auto) PEND_AUTO = tmp.auto;
}
/* 버저와 말로 카드 등록 (12-21 사용자 "버저가 묻고, 스캔·카메라·카드명 말해서 티키타카로 등록, 캡처 단서로 역으로 묻고").
   "카드 등록", "메리어트 카드 있어", 카드 앞면 사진 → 버저가 DB 후보를 칩으로 묻고, 고르면 계좌를 만들거나(같은 카드사 이름만 있는 계좌가 하나면 거기에 붙여) 혜택을 바로 채운다.
   캡처·알림에 카드사 이름만 보이는 카드는 확인할 거에서 버저가 먼저 "어떤 카드예요?"라고 묻는다. 카드번호는 묻지도 저장하지도 않는다 */
const CARD_REG_WORDS = /(?:신용|체크)?카드|등록|추가|넣어\s*줘|넣을래|넣어|새로|발급\s*받았|받았|생겼|있어요|있어|있음|있는데|가지고\s*있|쓰고\s*있|바꿨|만들었|찍을게|사진|내\s|제\s|나\s|저\s|하나\s*더|할래|할게|하자|해\s*줘|하고\s*싶어|싶어|좀|이에요|예요|이야|요$|[?.!,~]/g;
function cardRegRest(q) { return String(q || '').replace(CARD_REG_WORDS, ' ').replace(/\s+/g, ' ').trim(); }
const onlyIssuer = (s) => { const iss = cardIssuerOf(s); if (!iss) return ''; let r = String(s); for (const [rx] of window.GGBCards.ISSUERS) r = r.replace(rx, ''); return cardKey(r.replace(/뱅크|은행/, '')) ? '' : iss; };
/* 카드사 이름만 있고 상품을 모르는 내 카드 (캡처·알림 단서로 생긴 '하나카드' 같은 것) */
const vagueCards = () => liveAccs().filter((a) => a.kind === 'card' && !a.partner && !a.product && !a.cardQ && !a.customCard && (a.askProd || a.askName || onlyIssuer(a.name)));
function cardRegPicks(q, a) {
  const rest = cardRegRest(q);
  const iss = a ? (onlyIssuer(a.name) || cardIssuerOf(a.name)) : '';
  const ps = cardPicks(rest ? (iss && !cardIssuerOf(rest) ? `${iss} ${rest}` : rest) : iss, 8).slice(0, 8);
  return ps.map((c) => ({ i: c.issuer, n: c.name, id: c.id || '', k: c.kind === 'check' ? 'c' : '' }));
}
function badgerCardAsk(accId) {
  const a = acc(accId); if (!a) return;
  const m = { id: uid(), who: 'b', kind: 'cardreg', at: Date.now(), q: '', accId, auto: true, picks: cardRegPicks(onlyIssuer(a.name) || a.name, a) };
  S.chat = S.chat.filter((x) => !(x.kind === 'cardreg' && x.accId === accId)); S.chat.push(m); save(false);
  sheetBadger();
  if (!CARD_LIST) cardListLoad().then(() => { m.picks = cardRegPicks(onlyIssuer(a.name) || a.name, a); save(false); if ($('.bsheet')) sheetBadger(); });
}
const pickLabel = (p) => { const iS = p.i.replace(/카드$/, ''); return p.n.includes(iS) ? p.n : `${iS} ${p.n}`; };
function cardRegReply(m) {
  const a = m.accId ? acc(m.accId) : null;
  if (a && a.kind !== 'card') return storedOkReply({ accId: a.id });
  if (m.accId && (!a || a.product || a.cardQ)) return `<p>${a ? `${esc(a.name)} 카드는 등록돼 있어요.` : '그 카드는 이제 없어요.'}</p>`;
  const nTx = a ? [...myTx(), ...inboxTx()].filter((t) => t.acc === a.id).length : 0;
  const rest = cardRegRest(m.q), iss = a ? (onlyIssuer(a.name) || cardIssuerOf(a.name)) : onlyIssuer(rest);
  const head = m.shot ? `<p>사진으로 보니 <b>${esc(m.shot)}</b> 같아요. 맞아요?</p>`
    : a && !rest ? `<p>${a.thumb ? `<img src="${esc(a.thumb)}" alt="" style="height:22px;border-radius:4px;vertical-align:middle;margin-right:6px">` : ''}캡처에서 <b>${esc(a.askName ? '이 그림의 카드' : a.name)}</b>를 봤어요${nTx ? ` (기록 ${nTx}건)` : ''}. 어떤 카드예요?</p>`
    : !rest ? '<p>어떤 카드예요? 이름 몇 글자만 말해 주세요. 예: "원더 리빙", "트래블로그". 카드 앞면을 찍어도 돼요.</p>'
    : m.picks?.length ? `<p>${iss && m.picks.length > 1 ? `${esc(iss)} 중 어떤 카드예요?` : '이 중에 있어요?'}</p>`
    : `<p>'${esc(rest)}'는 제 카드 목록에서 못 찾았어요. 이 이름으로 등록하면 혜택을 찾아볼게요.</p>`;
  const chips = (m.picks || []).map((p) => `<button class="chip" data-act="bz-card" data-i="${esc(p.i)}" data-n="${esc(p.n)}" data-id="${esc(p.id)}" data-ac="${esc(m.accId || '')}">${cardArt({ issuer: p.i, name: p.n }, 'mini')}${esc(pickLabel(p))}${p.k === 'c' && !/체크/.test(p.n) ? ' <span class="muted">체크</span>' : ''}</button>`).join('');
  const raw = !m.picks?.length && rest && !iss ? `<button class="chip" data-act="bz-card" data-i="${esc(cardIssuerOf(rest))}" data-n="${esc(rest.slice(0, 30))}" data-id="" data-ac="${esc(m.accId || '')}">'${esc(rest.slice(0, 20))}'로 등록</button>` : '';
  const shot = `<label class="chip" style="display:inline-flex;gap:6px;align-items:center">${ic('camera', 's')}카드 앞면 찍기<input type="file" accept="image/*" capture="environment" hidden data-bzcardshot="${esc(m.id)}"></label>`;
  return `${head}${m.status ? `<p class="small muted">${esc(m.status)}</p>` : ''}<div class="chips" style="margin-top:8px">${chips}${raw}${shot}${a && GGBLedger.payBrand(a.name) ? `<button class="chip" data-act="bz-stored" data-n="${esc(GGBLedger.payBrand(a.name).name)}" data-ac="${esc(a.id)}">카드 아니고 충전해 둔 돈</button>` : ''}</div>
    ${m.picks?.length ? '<p class="small muted" style="margin-top:6px">없으면 이름을 조금 더 말해 주세요. 카드번호는 묻지 않아요.</p>' : ''}`;
}
/* ── 페이머니·지역화폐 (12-26 사용자 "이런 페이시스템 쓰는게 있을텐데 지역화폐도 비슷한거 같고") ──
   네이버페이 머니 QR결제를 카드로 보고 "어떤 카드예요?"라고 묻던 것. 충전해 두고 쓰는 돈은 카드가 아니라 'pay'·'local' 계좌로 두고,
   충전은 옮긴 돈, 결제만 쓴 돈으로 센다. 어느 이름이 그런 돈인지는 ledger.js stored() 한 곳 */
const TOPUP_MEMO = '충전(쓴 돈은 결제로 셈)';
const bankIn = (raw) => { const B = liveAccs().filter((a) => a.kind === 'bank' && a.owner !== 'us'), m = String(raw || '').match(/([가-힣A-Za-z]{2,8})\s*(?:은행|뱅크)/); return ((m && B.find((a) => a.name.includes(m[1].replace(/^KB/, '').slice(0, 2)))) || B[0])?.id || ''; };
/* 그 페이머니·지역화폐 계좌(없으면 만듦). pend가 있으면 아직 저장 안 하고 거기에(캡처 미리보기) */
function storedAcc(st, pend) {
  const all = [...liveAccs(), ...(pend || [])].filter((a) => a.kind === st.kind && a.owner !== 'us'), key = (s) => String(s).replace(/\s+/g, '').slice(0, 4);
  const hit = st.kind === 'pay' ? all.find((a) => (st.key ? GGBLedger.payBrand(a.name)?.key === st.key : key(a.name) === key(st.name))) : all.find((a) => key(a.name) === key(st.name)) || all.find((a) => a.name === '지역화폐');
  if (hit) return hit.id;
  const a = { id: 'a_' + uid().slice(0, 8), name: st.name, kind: st.kind, owner: 'me', share: 'full', init: 0, added: Date.now() };
  (pend || S.accs).push(a); return a.id;
}
/* 카드로 잘못 만들어진 계좌를 충전해 둔 돈으로. 같은 게 이미 있으면 기록을 그리로 옮기고 하나로 */
function toStored(a, st) {
  const to = storedAcc(st), b = acc(to);
  if (b.added && !S.txs.some((t) => t.acc === to || t.to === to)) b.added = Math.min(b.added, a.added || b.added);
  for (const t of S.txs) { let ch = false; if (t.acc === a.id) { t.acc = to; if (st.kind === 'local') t.local = true; ch = true; } if (t.to === a.id) { t.to = to; ch = true; } if (ch) t.updated = Date.now(); }
  if (a.balAt && !b.balAt) for (const k of ['balAmt', 'balAt', 'balT', 'balTs']) b[k] = a[k];
  S.accs = S.accs.filter((x) => x.id !== a.id); if (S.lastAcc === a.id) S.lastAcc = to;
  topupSweep(); return b;
}
function storedMigrate() {
  for (const a of S.accs.filter((x) => x.kind === 'card' && !x.archived && x.owner !== 'us' && !x.product && !x.customCard && !x.askName)) {
    const st = GGBLedger.stored(a.name); if (st && (!a.cardQ || /QR|큐알/i.test(a.cardQ.name || ''))) toStored(a, st);
  }
  topupSweep();
}
/* 글 자체가 페이 충전인 기록('네이버페이 충전 10,000'): 쓴 돈이 아니라 옮긴 돈 */
function topupFix(t) {
  if (!(t.t === 'spend' || t.t === 'out') || !PAY_TOPUP.test(t.merchant || '') || /지역|상품권|충전소/.test(t.merchant || '')) return;
  const own = acc(t.acc)?.kind === 'pay' ? acc(t.acc) : liveAccs().find((a) => a.kind === 'pay' && a.owner !== 'us' && GGBLedger.payBrand(a.name)?.key === GGBLedger.payBrand(t.merchant)?.key);
  t.t = 'xfer'; t.to = own?.id || ''; if (own && t.acc === own.id) t.acc = bankIn(''); t.cat = 'etc'; t.forUs = false; t.memo = (t.memo ? t.memo + ' · ' : '') + TOPUP_MEMO;
}
/* 통장 출금 알림 ↔ 페이 충전·결제 맞추기. 어느 쪽이 먼저 와도 되게 기록이 들어올 때마다 */
function topupSweep() {
  const from = addDays(today(), -60);
  for (const x of GGBLedger.topups(S.txs.filter((t) => t.date >= from), S.accs)) {
    const t = S.txs.find((y) => y.id === x.id); if (!t) continue;
    if (x.del) { const o = S.txs.find((y) => y.id === x.del); if (o && t.acc) o.acc = t.acc; t.deleted = true; t.mergedTo = x.del; } // 충전 알림 쪽을 남기고, 어느 통장인지는 통장 알림에서
    else { const to = x.to || storedAcc(GGBLedger.stored(x.name)), p = x.pay && S.txs.find((y) => y.id === x.pay); if (p) { p.acc = to; p.updated = Date.now(); }
      t.t = x.t; t.to = to; t.cat = 'etc'; t.forUs = false; t.flowWhy = 'topup'; if (x.t === 'charge') t.bonus = Math.round((t.amt * (acc(to)?.rate || 0)) / 100); t.memo = (t.memo ? t.memo + ' · ' : '') + TOPUP_MEMO; }
    t.updated = Date.now();
  }
}
const STORED_SAY = /QR|큐알|머니|충전|잔액|선불|지역\s*화폐|온누리|카드\s*(?:가|는)?\s*(?:아니|아냐|아님|없)/i;
function storedSay(q, accId) {
  const a = accId ? acc(accId) : null, b = a && GGBLedger.payBrand(a.name);
  const st = GGBLedger.stored(q) || (GGBLedger.payBrand(q) && GGBLedger.stored(GGBLedger.payBrand(q).name)) || (a && GGBLedger.stored(a.name)) || (b && GGBLedger.stored(b.name));
  if (st) return storedPick(st.name, accId);
  S.chat.push({ id: uid(), who: 'b', kind: 'storedq', at: Date.now(), q, accId }); save(false); if ($('.bsheet')) sheetBadger();
}
function storedPick(name, accId) {
  const st = GGBLedger.stored(name); if (!st) return; const a = accId ? acc(accId) : null;
  const b = a && a.kind === 'card' ? toStored(a, st) : acc(storedAcc(st));
  S.chat = S.chat.filter((x) => !(['cardreg', 'storedq'].includes(x.kind) && x.accId === (accId || '')));
  S.chat.push({ id: uid(), who: 'b', kind: 'storedok', at: Date.now(), accId: b.id }); save(); render(); if ($('.bsheet')) sheetBadger();
}
function storedOkReply(m) {
  const a = acc(m.accId); if (!a) return '<p>충전해 두고 쓰는 돈으로 뒀어요.</p>';
  return `<p><b>${esc(a.name)}</b>, 카드가 아니라 충전해 두고 쓰는 돈으로 뒀어요. 충전은 옮긴 돈, 결제만 쓴 돈으로 세요.</p>
    <div class="chips" style="margin-top:8px"><button class="chip" data-acc="${esc(a.id)}">${balKnown(a, balances()) ? '자세히·고치기' : '지금 잔액 넣기'}</button></div>`;
}
function storedAskReply(m) {
  return `<p>QR은 내는 방법이라서요. 돈은 어디서 나가요?</p><div class="chips" style="margin-top:8px">${['네이버페이 머니', '카카오페이머니', '토스페이머니', '지역화폐'].map((n) => `<button class="chip" data-act="bz-stored" data-n="${n}" data-ac="${esc(m.accId || '')}">${n}</button>`).join('')}<button class="chip" data-say="카드 등록">카드에서 나가요</button></div>`;
}
async function bzCardReg(issuer, name, id, accId) {
  const ok = { id: uid(), who: 'b', kind: 'cardok', at: Date.now() };
  let a = accId ? acc(accId) : null, joined = false;
  if (!a) { const vs = vagueCards().filter((x) => { const xi = onlyIssuer(x.name) || cardIssuerOf(x.name); return xi && cardIssuerOf(issuer) === xi; }); if (vs.length === 1) { a = vs[0]; joined = true; } }
  else joined = true;
  const issS = issuer.replace(/카드$/, ''), bare = name.replace(issuer, '').trim() || name;
  const label = (bare.startsWith(issS) ? bare : `${issS} ${bare}`).trim().slice(0, 20).trim();
  if (!a) { a = { id: 'a_' + uid().slice(0, 8), name: label, kind: 'card', owner: 'me', share: 'full', init: 0, added: Date.now() }; S.accs.push(a); }
  else if (a.askName || onlyIssuer(a.name) || !a.name) a.name = label;
  if (id) { a.product = id; delete a.cardQ; } else a.cardQ = { issuer, name };
  if (/체크/.test(name)) a.cardType = 'debit';
  delete a.askProd; delete a.askName; a.updated = Date.now();
  ok.accId = a.id; ok.joined = joined; ok.nTx = joined ? [...myTx(), ...inboxTx()].filter((t) => t.acc === a.id).length : 0;
  S.chat = S.chat.filter((x) => !(x.kind === 'cardreg' && (x.accId === a.id || (!x.accId && x.at > Date.now() - 36e5))));
  S.chat.push(ok); save(); render(); if ($('.bsheet')) sheetBadger();
  if (!id) { const p = cardAuto(a, { force: true }); if ($('.bsheet')) sheetBadger(); await p; }
  if ($('.bsheet')) sheetBadger();
}
function cardOkReply(m) {
  const a = acc(m.accId); if (!a) return '<p>카드를 등록했어요.</p>';
  const busy = CARD_BUSY.has(a.id), card = cardOfAcc(a);
  const tiers = (card?.tiers || []).filter((t) => t.prev > 0), top = (card?.b || []).slice(0, 3);
  return `<p><b>${esc(a.name)}</b> 등록했어요.${m.joined && m.nTx ? ` 그동안 이 카드로 들어온 기록 ${m.nTx}건도 이 카드로 볼게요.` : ''}</p>
    ${busy ? `<p class="small muted">${ic('search', 's')} 혜택·실적을 찾는 중이에요…</p>`
      : card ? `<p class="small">${tiers.length ? `전월 ${esc(wonShort(tiers[0].prev))}부터` : '실적 조건 없음'}${top.length ? ` · ${top.map((r) => esc(String(r.label || '').replace(/\s*\(.*\)$/, ''))).join(' · ')}` : ''}</p>`
      : '<p class="small muted">혜택은 아직 못 찾았어요. 다음 달에 다시 찾아볼게요.</p>'}
    <div class="chips" style="margin-top:8px"><button class="chip" data-say="카드 하나 더 등록">다른 카드도 있어요</button><button class="chip" data-acc="${esc(a.id)}">자세히·고치기</button></div>`;
}
document.addEventListener('change', async (e) => {
  const inp = e.target.closest?.('[data-bzcardshot]'); if (!inp) return;
  const f = inp.files?.[0]; inp.value = ''; if (!f) return;
  const m = S.chat.find((x) => x.id === inp.dataset.bzcardshot); if (!m) return;
  const say = (t) => { m.status = t; if ($('.bsheet')) sheetBadger(); };
  const j = await cardIdentify(f, say); m.status = '';
  if (!j) { if ($('.bsheet')) sheetBadger(); return; }
  const cc = j.id ? GGBCards.byId(j.id) : null, iss = cc ? cc.issuer : j.issuer, nm = cc ? cc.name.replace(/\s*\(.*\)$/, '') : j.name;
  const more = cardPicks(`${iss} ${nm}`, 4).map((c) => ({ i: c.issuer, n: c.name, id: c.id || '', k: c.kind === 'check' ? 'c' : '' }));
  const first = { i: iss, n: nm, id: j.id || '', k: /체크/.test(nm) ? 'c' : '' };
  const r = { id: uid(), who: 'b', kind: 'cardreg', at: Date.now(), q: '', accId: m.accId || '', shot: pickLabel(first), picks: [first, ...more.filter((p) => cardKey(p.i + p.n) !== cardKey(first.i + first.n))].slice(0, 5) };
  S.chat.push(r); save(false); if ($('.bsheet')) sheetBadger();
});
document.addEventListener('input', (e) => {
  if (e.target.id !== 'aName' || sheet.dataset.akind !== 'card') return;
  const pk = $('#aPick'); if (!pk) return;
  if ($('#aQ')) $('#aQ').value = ''; if ($('#aProd')) $('#aProd').value = '';
  pk.innerHTML = cardPickHTML(e.target.value.trim());
});
let cardAutoT = 0;
function cardAutoSoon(ms = 6000) {
  try { if (!aiUrl()) return; } catch { return; }
  clearTimeout(cardAutoT); cardAutoT = setTimeout(async () => {
    const m = ymOf(today());
    const todo = liveAccs().filter((a) => a.kind === 'card' && !a.partner && a.auto?.m !== m && a.autoTry !== today() && cardQ(a)).slice(0, 6);
    let n = 0; for (const a of todo) if (await cardAuto(a)) n++;
    if (n && !$('#sheet')?.classList.contains('open')) render();
  }, ms);
}
/* 카드 화면에 보여 줄 혜택 요약 (자동으로 찾은 것 또는 카탈로그) */
function cardAutoBox(a) {
  const card = cardOfAcc(a), au = a.auto, q = cardQ(a), ev = (au?.events || []).filter((e) => !e.until || e.until >= today());
  if (CARD_BUSY.has(a.id)) return `<p class="small muted">${ic('search', 's')} ${esc(q ? `${q.issuer} ${q.name}` : '카드')} 혜택을 찾는 중이에요…</p>`;
  if (!card) {
    if (au && !au.found) return `<p class="small muted">'${esc(q?.name || a.name)}'(으)로는 카드를 못 찾았어요. 카드 앞면을 한 번 찍어 주세요.</p>`;
    if (!q) return `<p class="small muted">이름 칸에 몇 글자만 적고 위 후보에서 고르면 혜택·전월 실적·할인 한도가 바로 채워져요. 목록에 없으면 앞면을 찍어 주세요.</p>`;
    return `<p class="small muted">저장하면 버저가 ${esc(`${q.issuer} ${q.name}`.trim())} 혜택을 찾아 채워요. 매달 다시 확인해요.</p>`;
  }
  const tv = (card.tiers || []).filter((t) => t.prev > 0), caps = tv.map((t) => t.cap).filter((c) => c > 0);
  const t0 = card.tiers?.[0], cap = t0?.cap;
  const head = tv.length ? [`전월 ${manOf(tv[0].prev)}부터`, caps.length ? `월 한도 ${manOf(caps[0])}${caps.length > 1 ? `~${manOf(caps[caps.length - 1])}` : ''}` : ''].filter(Boolean).join(' · ')
    : [card.prev ? `전월 ${manOf(card.prev)}` : card.prev === 0 ? '실적 조건 없음' : '', cap ? `월 한도 ${manOf(cap)}` : cap === 0 ? '한도 없음' : ''].filter(Boolean).join(' · ');
  const when = (card.asOf || '').slice(0, 7).replace(/^(\d{4})-0?(\d+)$/, '$1년 $2월');
  const src = au?.src?.[0] && card.auto ? ` · <a href="${esc(au.src[0].u)}" target="_blank" rel="noopener" style="color:inherit">${esc(au.src[0].t || '출처')}</a>` : card.src && !card.mine ? ` · <a href="${esc(card.src)}" target="_blank" rel="noopener" style="color:inherit">출처</a>` : '';
  return `<div class="card" style="padding:12px 14px">${accArt(a, 'big')}<b style="display:block">${esc(card.name.includes(String(card.issuer || '').replace(/카드$/, '')) && card.issuer ? card.name : `${card.issuer} ${card.name}`.trim())}</b>${head ? `<span class="small muted">${esc(head)}</span>` : ''}
    <ul class="small" style="margin:8px 0 0;padding-left:18px">${card.b.slice(0, 6).map((r) => `<li>${esc(r.label)}</li>`).join('')}</ul>
    ${ev.length ? `<p class="small" style="margin:10px 0 2px"><b>이번 달 행사</b></p><ul class="small" style="margin:0;padding-left:18px">${ev.slice(0, 5).map((e) => `<li>${e.url ? `<a href="${esc(e.url)}" target="_blank" rel="noopener" style="color:inherit">${esc(e.title)}</a>` : esc(e.title)}${e.benefit ? ` · ${esc(e.benefit)}` : ''}${e.until ? ` <span class="muted">~${md(e.until)}</span>` : ''}${e.apply ? ' <span class="muted">(응모해야 받아요)</span>' : ''}</li>`).join('')}</ul>` : ''}
    <p class="small muted" style="margin:8px 0 0">${card.mine ? '직접 고친 혜택이에요' : `${when} 기준 · 버저가 매달 다시 확인해요`}${src}</p></div>`;
}
/* 설명서 대신 읽었어요(G): 6달 안 쓴 카드, 이번 달 놓친 혜택, 내 패턴으로 본 다음 달 조합. 새 카드 권유 없음 */
function cardManual(cards, withP, miss) {
  const CC = window.GGBCards, txs = myTx(), d180 = new Date(Date.now() - 180 * 864e5).toISOString().slice(0, 10), ym = ymOf(today());
  const idle = cards.filter((c) => { const mine = txs.filter((t) => t.acc === c.a.id); return mine.length ? mine.every((t) => t.date < d180) : !!(c.a.added && c.a.added < Date.now() - 180 * 864e5); });
  let combo = '';
  if (withP.length > 1) {
    const by = {}; for (const t of inMonth(txs, ym)) if (t.t === 'spend') by[t.cat] = (by[t.cat] || 0) + t.amt;
    const rows = Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k]) => { const b = CC.best(withP, { cat: k, amt: 10000, date: today(), merchant: '' }); return b ? `<p class="cb"><span>${esc(cat(k).name)}</span><i>›</i><b>${esc(b.a.name)}</b></p>` : ''; }).filter(Boolean);
    if (rows.length) combo = `<div class="rd"><small>내 결제 패턴으로 본 다음 달 조합</small>${rows.join('')}</div>`;
  }
  const L = [
    ...idle.slice(0, 2).map((c) => `<div class="rd"><small>6달 안 쓴 카드</small><b>${esc(c.a.name)}</b><span>연회비가 있는 카드면 정리해도 돼요</span></div>`),
    miss.sum >= 1000 ? `<div class="rd"><small>이번 달 놓친 혜택</small><b>다른 카드로 냈으면 <span class="num">+${manOf(miss.sum)}</span></b><span>가진 카드 안에서만 계산해요</span></div>` : '',
    combo,
  ].filter(Boolean);
  return L.length ? `<div class="manual"><p class="mh">설명서 대신 읽었어요</p>${L.join('')}</div>` : '';
}
function finCards() {
  const CC = window.GGBCards, cs = myCards(), ym = ymOf(today());
  if (!cs.length) return `<h2>내 카드</h2><button class="li card2" data-act="acc-new" style="width:100%">${ic('card')}<span class="t">쓰는 카드 등록<small>상품만 고르면 혜택과 전월 실적을 챙겨요</small></span>${ic('right', 's')}</button>`;
  const withP = cs.filter((c) => c.card);
  const miss = withP.length > 1 ? CC.missed(withP, myTx(), ym) : { sum: 0 };
  const earned = withP.reduce((x, c) => x + (c.earned || 0), 0);
  const row = (c) => {
    if (!c.card) return `<button class="li" data-acc="${c.a.id}">${ic('card')}<span class="t">${esc(c.a.name)}<small>카드 상품을 고르면 혜택을 챙겨요</small></span>${ic('right', 's')}</button>`;
    const perf = c.card.prev ? `실적 ${wonK(c.spent)}/${wonK(c.card.prev)}${c.toGo ? '' : ' ✓'}` : c.card.prev === 0 ? '실적 조건 없음' : '실적 조건 카드사 확인';
    const warn = c.met === false ? ' · 지난달 실적 미달이라 이번 달 혜택 없음' : '';
    return `<button class="li" data-acc="${c.a.id}">${ic('card')}<span class="t">${esc(c.a.name)}<small>${perf} · 이번 달 혜택 약 ${wonK(c.earned)}${warn}</small>${c.card.prev ? `<i class="bar"><i style="width:${Math.min(100, Math.round((c.spent / c.card.prev) * 100))}%"></i></i>` : ''}</span>${ic('right', 's')}</button>`;
  };
  // 어디서 무슨 카드: 이번 달 많이 쓴 분류 3개에 가장 좋은 카드
  let pick = '';
  if (withP.length > 1) {
    const by = {}; for (const t of inMonth(myTx(), ym)) if (t.t === 'spend') by[t.cat] = (by[t.cat] || 0) + t.amt;
    const tops = Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k]) => { const b = CC.best(withP, { cat: k, amt: 10000, date: today(), merchant: '' }); return b ? `<span class="chip">${esc(cat(k).name)} → ${esc(b.a.name)} ${Math.round(b.rate * 1000) / 10}%</span>` : ''; }).filter(Boolean);
    if (tops.length) pick = `<p class="small muted" style="margin:10px 2px 4px">어디서 무슨 카드</p><div class="chips">${tops.join('')}</div>`;
  }
  return `<h2>내 카드 <small><button class="btn ghost" data-act="acc-new">추가</button></small></h2>
    ${withP.length ? `<p class="line" style="margin:0 2px 8px">이번 달 받은 혜택 약 <b class="num">${wonK(earned)}</b>${miss.sum >= 1000 ? ` · 다른 카드로 냈으면 <b class="num">+${wonK(miss.sum)}</b>` : ''}</p>` : ''}
    <div class="list">${cs.map(row).join('')}</div>${pick}
    ${withP.some((c) => !c.card.mine) ? `<p class="small muted" style="margin:8px 2px 0">혜택은 ${CC.AS_OF} 공개 요약 기준 추정이에요. 한도·제외 가맹점은 카드사에서 확인하세요.</p>` : ''}`;
}
/* 세금: 직장인(연말정산) / 사업자(부가세·종소세·신고 일정) */
/* 사업용으로 켠 카드·통장의 기록은(한 건씩 끈 것 빼고) 사업 경비·매출로 */
const bizTx = () => myTx().map((t) => (t.biz === undefined && acc(t.acc)?.biz && t.t !== 'xfer' ? { ...t, biz: true } : t));
/* ───── 절세팁 (tips.js): 사람들이 실제로 쓰는 방법 중 내 데이터가 맞는 것만 ───── */
function tipsCtx() {
  const wed = (S.events || []).filter((e) => !e.deleted && e.kind === 'wedding').map((e) => e.date).sort().pop() || null;
  const y = today().slice(0, 4);
  return { today: today(), couple: couple(), me: { name: '나', gross: S.tax.gross || 0 }, partner: { name: pName(), gross: S.tax.pgross || 0 }, children: S.tax.children || 0, biz: S.biz, wedding: wed,
    family: S.family || [], txs: myTx().map((t) => ({ ...t, bizAcc: !!acc(t.acc)?.biz, accName: acc(t.acc)?.name || '' })), bizCost: S.biz?.on ? bizTx().filter((t) => t.t !== 'in' && t.date.slice(0, 4) === y).reduce((a, t) => a + t.amt, 0) : 0,
    assets: (S.assets || []).map((a) => (a.kind ? a : { ...a, ...assetKind(a.name) })), ptx: couple() ? pTx() : [], famChangedAt: S.famChangedAt || null, sme: S.sme || null,
    hasMortgage: (S.loans || []).some((l) => !l.done && (l.kind === 'mortgage' || /주택|아파트|담보|주담대/.test(l.name || ''))),
    bizNoProof: S.biz?.on && window.GGBBiz ? (() => { try { return GGBBiz.proofList(myTx(), acc, bizR(), y).need.length; } catch { return 0; } })() : 0 };
}
// 자산 이름으로 종류 짐작(집·주식·해외주식). 전세보증금은 집이 아님
function assetKind(name) {
  const n = String(name || '');
  if (/전세|보증금/.test(n)) return { kind: 'deposit' };
  if (/주식|증권|ETF|나스닥|NASDAQ|S&P|코스피|코스닥|테슬라|애플|엔비디아/i.test(n)) return { kind: 'stock', overseas: /해외|미국|나스닥|NASDAQ|S&P|테슬라|애플|엔비디아|일본|중국/i.test(n) };
  if (/집|아파트|주택|빌라|오피스텔|단독|상가|토지|땅/.test(n)) return { kind: 'house' };
  return {};
}
const myTips = () => (window.GGBTips ? GGBTips.select(tipsCtx()) : []);
function tipsEntry() {
  const L = myTips(); if (!L.length) return '';
  return `<button class="tipin" data-act="tips"><span class="row1"><b>절세팁 <span class="num">${L.length}</span></b><small>나한테 맞는 것만</small>${ic('right', 's')}</span><span class="stack"><i></i><i></i><span>${esc(L[0].head)}</span></span></button>`;
}
const TIP_FOOT = '<p class="tipfoot">버저는 알려 드리기만 해요. 신고는 홈택스에서.</p>';
function sheetTips() {
  const L = myTips(), by = {};
  for (const t of L) (by[GGBTips.groupOf(t)] ||= []).push(t);
  const ask = couple() && !S.tax.pgross ? `<div class="tipask"><span>${esc(pName())}님 총급여를 넣으면 카드·병원비를 누구 쪽으로 몰지 알려 드려요</span><input class="input" id="pgIn" inputmode="numeric" placeholder="예: 4000만"><button class="btn" data-act="pgross-save">넣기</button></div>` : '';
  const famRow = `<button class="li famrow" data-act="family">${ic('users')}<span class="t">가족 ${S.family.length ? `<span class="num">${S.family.length}</span>` : ''}<small>${S.family.length ? S.family.map((p) => esc(p.name)).join(', ') : '자녀·사위·며느리를 넣으면 증여 팁이 맞춰져요'} · 이 폰에만</small></span>${ic('right', 's')}</button>`;
  openSheet(`<h3 id="sheetTitle" class="bigtitle">절세팁 <small class="num">${L.length}</small></h3>${ask}<div class="list" style="margin-bottom:6px">${famRow}</div>
    ${L.length ? GGBTips.GROUPS.filter((g) => by[g]).map((g) => `<h2>${g}</h2>${by[g].map((t) => `<button class="tipcard" data-tip="${t.id}"><small>${esc(t.who)}</small><b>${esc(t.head)}</b>${t.mine ? `<span>${esc(t.mine)}</span>` : ''}</button>`).join('')}`).join('') : '<p class="quiet">아직 맞는 팁이 없어요. 총급여·결혼한 날·사업자 정보가 있으면 맞는 팁이 생겨요.</p>'}
    ${TIP_FOOT}`);
}
const TIP_BTN = [[/달력|마감일/, 'tip-cal', 'calendar', '달력에'], [/축의금 목록/, 'tip-gifts', 'list', '축의금 목록'], [/꼬리표|"가족 대출"|가족 대출/, 'tip-famloan', 'tag', '가족 대출'], [/묶음 내보내기|묶어 저장/, 'csv', 'down', '내보내기']];
const GIFT_TIPS = ['split-in-laws', 'ten-year-cycle', 'give-before-rise'];
function sheetTip(id) {
  if (GIFT_TIPS.includes(id) && !S.family.length && !S.famAsked) { S.famAsked = true; save(false); sheetFamily(id); return; }
  const t = myTips().find((x) => x.id === id) || (GGBTips.TIPS.find((x) => x.id === id) && { ...GGBTips.TIPS.find((x) => x.id === id), mine: '' }); if (!t) return;
  const src = (t.src || [])[0] || '', host = src ? (src.match(/\/\/([^/]+)/) || [])[1]?.replace(/^www\./, '') : '';
  const srcName = { 'hankyung.com': '한국경제', 'card-gorilla.com': '카드고릴라', 'valuetax.co.kr': '밸류택스', 'help.3o3.co.kr': '삼쩜삼 도움말' }[host] || host;
  openSheet(`<p class="small muted">${esc(t.group)} · ${esc(t.who)}</p><h3 id="sheetTitle" class="tiphead">${esc(t.head)}</h3>
    ${t.mine ? `<p class="tipmine">${esc(t.mine)}</p>` : ''}
    ${(t.how || []).length ? `<ol class="tiphow">${t.how.map((h, i) => { const b = TIP_BTN.find(([re]) => re.test(h)); return `<li><span class="n">${i + 1}</span><span class="grow">${esc(h)}</span>${b ? `<button class="tipbtn" data-act="${b[1]}" data-tipid="${t.id}">${ic(b[2], 's')}${b[3]}</button>` : ''}</li>`; }).join('')}</ol>` : ''}
    ${t.id === 'sme-worker-exemption' ? smeAsk() : ''}${tipCalc(t)}
    ${t.care ? `<p class="tipcare">${ic('alert', 's')}${esc(t.care)}</p>` : ''}
    <p class="tipsrc">${src ? `<a href="${esc(src)}" target="_blank" rel="noopener">${esc(srcName)}</a> · ` : ''}${GGBTips.AS_OF.slice(0, 7).replace('-', '.')}<button class="ib" data-act="tip-copy" data-tipid="${t.id}" aria-label="요약 복사">${ic('copy', 's')}</button></p>
    ${TIP_FOOT}`);
}
/* 중소기업 취업자 감면: 이 팁 안에서만 한 번 묻기(기획 specs/10 4.3). 답은 이 폰에만(나만) — AI·짝꿍 동기화 안 감 */
function smeAsk() {
  const a = S.sme || {}, chip = (k, v, l) => `<button class="chip" data-sme="${k}:${v}" aria-pressed="${a[k] === v}">${l}</button>`;
  const edit = S.sme ? `<div class="row" style="gap:8px;margin-top:8px"><button class="btn ghost" data-act="sme-clear">${ic('trash', 's')}답 지우기</button></div>` : '';
  if (a.co === 'unk') return `<div class="calc"><p>회사 인사팀에 물어보면 알려 줘요</p><div class="chips">${chip('co', 'sme', '중소기업')}${chip('co', 'no', '아니에요')}${chip('co', 'unk', '잘 몰라요')}</div>${edit}</div>`;
  const res = a.co === 'sme' && a.young === true ? '<p class="tipmine">맞아요. 내 데이터에 맞는 팁이에요</p>' : a.co === 'no' || a.young === false ? '<p class="small muted">이 팁은 해당이 안 돼요</p>' : '';
  return `<div class="calc"><p class="small muted">회사</p><div class="chips">${chip('co', 'sme', '중소기업')}${chip('co', 'no', '아니에요')}${chip('co', 'unk', '잘 몰라요')}</div>
    <p class="small muted" style="margin-top:8px">처음 취업할 때 나이</p><div class="chips">${chip('young', true, '만 34세 이하')}${chip('young', false, '그 이상')}</div>
    <p class="small muted">군 복무 기간은 빼고 세요. 답은 이 폰에만 있어요.</p>${res}${edit}</div>`;
}
/* 팁 안 계산기 (gift.js, 기기 안). 가족 금액은 서버·AI로 안 감 */
const manW = (n) => (n >= 1e8 ? `${Math.round(n / 1e6) / 100}억` : n >= 1e4 ? `${Math.round(n / 1e4).toLocaleString('ko-KR')}만` : won(n));
const REL = { child: '자녀', childSpouse: '사위·며느리', grandchild: '손주', parent: '부모', sibling: '형제자매', spouse: '배우자', other: '그 밖의 가족' };
function giftPeople() { const L = S.family.filter((p) => ['child', 'childSpouse', 'grandchild'].includes(p.rel)); return L.length ? L : null; }
function splitTable(total) {
  const G = window.GGBGift, ppl = giftPeople() || [{ rel: 'child', name: '자녀', adult: true }];
  const r = G.splitCompare(total, ppl, today()); if (!r) return '';
  return `<div class="calc-out"><p class="calc-big"><span>한 명에게 전부</span><b class="num">${manW(r.single.tax)}</b></p>
    ${ppl.length > 1 ? `<p class="calc-big good"><span>${ppl.length}명에게 나누면</span><b class="num">${manW(r.splitTax)}</b></p>
    <table class="calc-tbl">${r.rows.map((x) => `<tr><td>${esc(x.name)}<small>${REL[x.rel] || ''}</small></td><td class="num">${manW(x.amount)}</td><td class="num muted">세금 ${manW(x.tax)}</td></tr>`).join('')}</table>
    ${r.saved > 0 ? `<p class="calc-save">${manW(r.saved)} 덜 내요</p>` : ''}` : `<p class="small muted">가족에 사위·며느리·손주를 넣으면 나눠 줄 때를 같이 계산해요</p>`}
    <p class="small muted">지난 10년 증여 빼고 남은 공제 기준 · 신고 3% 공제 전</p></div>`;
}
function tipCalc(t) {
  const G = window.GGBGift; if (!G) return '';
  if (t.id === 'split-in-laws') return `<div class="calc"><label class="field"><span>줄 돈</span><input class="input num" id="gcAmt" inputmode="numeric" value="4억" aria-label="줄 돈"></label><div id="gcOut">${splitTable(4e8)}</div></div>`;
  if (t.id === 'ten-year-cycle') {
    const L = S.family.filter((p) => p.rel !== 'other'); if (!L.length) return `<div class="calc"><button class="btn block" data-act="family">${ic('users', 's')}가족 넣기</button></div>`;
    return `<div class="calc"><table class="calc-tbl">${L.map((p, i) => { const r = G.remaining(p, today()); return `<tr><td>${esc(p.name)}<small>${REL[p.rel]}</small></td><td><div class="gbar"><i style="width:${r.limit ? Math.min(100, (r.used / r.limit) * 100) : 0}%"></i></div><small class="num">남은 공제 ${manW(r.left)} / ${manW(r.limit)}</small></td><td>${r.nextOpen ? `<button class="tipbtn" data-act="tip-cal" data-tipid="ten-year-cycle" data-date="${r.nextOpen}" data-title="${esc(p.name)} 증여 공제 다시 열림">${ic('calendar', 's')}${r.nextOpen.slice(0, 7).replace('-', '.')}</button>` : '<small class="muted">지금 열림</small>'}</td></tr>`; }).join('')}</table>
      <p class="small muted">10년 창은 가장 오래된 증여 + 10년. 지난 증여는 가족에서 적어요</p></div>`;
  }
  if (t.id === 'file-on-time') { const m = (t.mine || '').match(/(\d{4})\.(\d{2})\.(\d{2})/); if (!m) return ''; const d = `${m[1]}-${m[2]}-${m[3]}`; return `<div class="calc"><p class="calc-big"><span>신고 마감</span><b class="num">${md(d)} · D-${diffDays(today(), d)}</b></p><button class="btn block" data-act="tip-cal" data-tipid="file-on-time" data-date="${d}" data-title="증여 신고 마감">${ic('calendar', 's')}달력에 마감일</button></div>`; }
  if (t.id === 'family-loan') return `<div class="calc"><div class="row" style="gap:8px"><label class="field grow"><span>빌린 돈</span><input class="input num" id="flAmt" inputmode="numeric" value="2억"></label><label class="field grow"><span>1년 이자</span><input class="input num" id="flInt" inputmode="numeric" value="0"></label></div><div id="flOut">${loanOut(2e8, 0)}</div></div>`;
  return '';
}
function loanOut(p, i) { const r = window.GGBGift.loanSafe(p, i); return `<p class="calc-big ${r.ok ? 'good' : ''}"><span>${r.ok ? '증여 아님' : '증여로 볼 수 있어요'}</span><b class="num">이자 이익 ${manW(Math.max(0, r.benefit))}/년</b></p><p class="small muted">연 1천만 원 미만이면 괜찮아요 · 무이자는 약 ${manW(r.zeroInterestMax)}까지</p>`; }
document.addEventListener('input', (e) => {
  const amt = (id) => { const v = GGBCore.parseAmount($('#' + id)?.value || ''); return v ? v.amt || v : 0; };
  if (e.target.id === 'gcAmt') { const n = amt('gcAmt'); if (n > 0) $('#gcOut').innerHTML = splitTable(n); }
  if (e.target.id === 'flAmt' || e.target.id === 'flInt') $('#flOut').innerHTML = loanOut(amt('flAmt'), amt('flInt'));
});
/* 가족 (이 폰에만, 나만 — 짝꿍 동기화·AI 안 감). 호칭이면 충분, 생년월일·주민번호 안 받음 */
let FM = null;
function sheetFamily(from) {
  FM ||= { rel: 'child', name: '', adult: true, married: false, weddingDate: '', gifts: [] };
  openSheet(`<h3 id="sheetTitle">가족</h3><p class="small muted">${from ? '증여 팁을 내 집에 맞추려면 받을 사람을 알려 주세요. ' : ''}이 폰에만 저장돼요. 짝꿍에게도, 버저 AI에게도 안 가요.</p>
    ${S.family.length ? `<div class="list">${S.family.map((p, i) => `<div class="li"><span class="t">${esc(p.name)}<small>${REL[p.rel]}${p.adult === false ? ' · 미성년' : ''}${p.married ? ' · 결혼' + (p.weddingDate ? ' ' + p.weddingDate.slice(0, 7).replace('-', '.') : '') : ''}${(p.gifts || []).length ? ` · 지난 증여 ${p.gifts.length}건 ${manW(p.gifts.reduce((a, g) => a + g.amount, 0))}` : ''}</small></span><button class="ib" data-famdel="${i}" aria-label="${esc(p.name)} 지우기">${ic('trash', 's')}</button></div>`).join('')}</div>` : ''}
    <h2>${S.family.length ? '더 넣기' : '누구에게 줄 생각이세요'}</h2>
    <div class="chips" role="group" aria-label="관계">${Object.entries(REL).map(([k, l]) => `<button class="chip" data-famrel="${k}" aria-pressed="${FM.rel === k}">${l}</button>`).join('')}</div>
    <label class="field"><span>호칭</span><input class="input" id="fmName" maxlength="12" value="${esc(FM.name)}" placeholder="예: 첫째, 큰사위"></label>
    <div class="chips"><button class="chip" data-famflag="adult" aria-pressed="${FM.adult}">성년</button><button class="chip" data-famflag="married" aria-pressed="${FM.married}">결혼</button></div>
    ${FM.rel === 'child' || FM.rel === 'grandchild' ? `<label class="field"><span>태어난 해 <span class="muted">(선택 · 연도만, 자녀 공제 팁에 써요)</span></span><input class="input num" id="fmBy" inputmode="numeric" maxlength="4" value="${esc(FM.birthYear || '')}" placeholder="예: 2019"></label>` : ''}
    ${FM.married ? `<label class="field"><span>결혼(혼인신고)한 날 <span class="muted">(선택)</span></span><input class="input" type="date" id="fmWed" value="${esc(FM.weddingDate)}"></label>` : ''}
    <details class="famgift"><summary>지난 10년 증여 <span class="muted">(선택)</span></summary><div class="row" style="gap:8px"><input class="input" type="date" id="fmGd"><input class="input num" id="fmGa" inputmode="numeric" placeholder="예: 3000만"></div></details>
    <div class="sticky-act" style="display:grid;grid-template-columns:1fr 2fr;gap:8px"><button class="btn" data-act="fam-done" data-from="${from || ''}">${from ? '나중에' : '닫기'}</button><button class="btn primary" data-act="fam-add" data-from="${from || ''}">넣기</button></div>`);
}
function famRead() { FM ||= { rel: 'child', name: '', adult: true, married: false, weddingDate: '', gifts: [] }; FM.name = ($('#fmName')?.value || '').trim(); if ($('#fmBy')) { const by = +$('#fmBy').value.replace(/\D/g, ''); FM.birthYear = by >= 1940 && by <= +today().slice(0, 4) ? by : ''; } if ($('#fmWed')) FM.weddingDate = $('#fmWed').value; }
function finTax(e) {
  const BZ = window.GGBBiz, on = !!S.biz?.on;
  const seg = `<div class="seg" role="group" aria-label="세금 종류" style="margin-bottom:10px"><button data-act="tax-emp" aria-pressed="${!on}">직장인</button><button data-act="tax-biz" aria-pressed="${on}">개인사업자</button></div>`;
  if (!on) return `<h2>세금</h2>${seg}<div class="list"><button class="li" data-say="연말정산 얼마나 받을까?">${ic('card')}<span class="t">카드 공제 문턱<small>${e ? (e.over ? `넘었어요 · 예상 공제 ${wonK(e.deduction)}` : stlPast() ? `지난해는 ${wonK(e.toGo)} 모자랐어요` : `${wonK(e.toGo)} 남았어요`) : '총급여를 알려 주면 계산해요'}</small></span>${ic('right', 's')}</button></div>`;
  const x = BZ.estimate(bizTx(), S.biz, today()), nx = BZ.schedule(S.biz, today())[0];
  const none = !x.ySales && !x.yCost;
  return `<h2>세금 <small><button class="btn ghost" data-act="biz-set">${S.biz.type === 'simple' ? '간이과세' : '일반과세'}</button></small></h2>${seg}
    ${nx ? `<p class="line" style="margin:0 2px 10px">다음 신고 <b>${md(nx.on)}</b> · D-${diffDays(today(), nx.on)} · ${esc(nx.t)}</p>` : ''}
    ${none ? `<p class="quiet">사업용 카드·통장을 지정하거나, 기록할 때 '사업 경비·매출'을 켜면 여기서 세금을 미리 봐요.</p>` : `<div class="list">
      <div class="li"><span class="t">부가세 ${esc(x.period.label)} 예상 <b class="num" style="float:right">${x.vat < 0 ? '환급 ' + wonK(-x.vat) : wonK(x.vat)}</b><small>매출 ${wonK(x.sales)} · 과세 경비 ${wonK(x.costVat)} · ${md(x.period.due)}까지${x.type === 'simple' && x.vat === 0 && x.sales < 48e6 ? ' · 연 매출 4,800만 원 미만이면 납부 면제' : ''}</small></span></div>
      <div class="li"><span class="t">종합소득세 ${x.year}년 예상 <b class="num" style="float:right">${wonK(x.totalIncomeTax)}</b><small>매출 ${wonK(x.ySales)} − 경비 ${wonK(x.yCost)} → 소득 약 ${wonK(x.profit)} · 지방소득세 포함 · 다른 공제 전${S.tax?.gross ? ' · 직장 소득과 합친 건 버저에게 물어보세요' : ''}</small></span></div></div>`}
    <div class="list" style="margin-top:8px"><button class="li" data-act="biz-set">${ic('card')}<span class="t">사업용 카드·통장, 과세 유형<small>${liveAccs().filter((a) => a.biz).map((a) => esc(a.name)).join(', ') || '아직 지정 안 함'}</small></span>${ic('right', 's')}</button></div>
    <p class="small muted" style="margin:8px 2px 0">${esc(BZ.DISCLAIMER)}</p>`;
}
function sheetBiz() {
  const BZ = window.GGBBiz; S.biz ||= { on: true, type: 'general', sector: 'retail' };
  openSheet(`<h3 id="sheetTitle">개인사업자 세금</h3>
    <h2>과세 유형</h2><div class="seg" role="group" aria-label="과세 유형">${[['general', '일반과세'], ['simple', '간이과세']].map(([k, l]) => `<button data-biztype="${k}" aria-pressed="${S.biz.type === k}">${l}</button>`).join('')}</div>
    ${S.biz.type === 'simple' ? `<h2>업종</h2><div class="chips">${Object.entries(BZ.SIMPLE_RATE).map(([k, [r, l]]) => `<button class="chip" data-bizsec="${k}" aria-pressed="${S.biz.sector === k}">${l} ${r * 100}%</button>`).join('')}</div>` : ''}
    <h2>사업용 카드·통장</h2><p class="small muted">켜 두면 그 카드·통장 기록은 자동으로 사업 경비·매출이 돼요. 한 건씩은 기록 고치기에서 바꿔요.</p>
    <div class="list">${liveAccs().filter((a) => a.kind !== 'local').map((a) => `<div class="li"><span class="t">${esc(a.name)}</span><button class="switch" role="switch" data-bizacc="${a.id}" aria-checked="${!!a.biz}" aria-label="${esc(a.name)} 사업용"></button></div>`).join('')}</div>
    <h2>사업자등록번호</h2><button class="li" data-act="regno" style="width:100%">${ic('card')}<span class="t">${S.biz.regNo ? esc(S.biz.regNo) : '넣어 두기'}<small>현금영수증 지출증빙 받을 때 보여 줘요 · 이 폰에만</small></span>${ic('right', 's')}</button>
    <p class="small muted">${esc(BZ.DISCLAIMER)}</p>`);
}
/* ───── 사업 경비 증빙 (12-20 사용자: "사업자 영수증 비용처리, proactive하게 혹은 사후 증빙처리") ─────
   결제 순간: 사업 경비로 3만 원 넘게 현금을 쓰면 '지출증빙 현금영수증' 한 줄 + 사업자번호 크게 보여 주기.
   사후: 증빙 모으기에서 빠진 건에 영수증 사진(이 폰 IndexedDB에만)·받음 표시·개인 지출로 빼기, 표(CSV)로 내보내기 */
const bizR = () => GGBTax.RULES.bizExpense || {};
function proofNow(list) {
  if (!S.biz?.on || !window.GGBBiz) return '';
  const t = list.find((x) => x && x.date === today() && GGBBiz.classifyExpense(x, acc(x.acc), bizR(), {})?.short);
  return t ? `사업 경비 ${won(t.amt)} · 현금영수증을 '지출증빙'으로 받으세요${S.biz.regNo ? ` (${S.biz.regNo})` : ''}` : '';
}
function sheetRegNo() {
  openSheet(`<h3 id="sheetTitle">지출증빙 받기</h3>
    ${S.biz?.regNo ? `<p class="regno num">${esc(S.biz.regNo)}</p><p class="center">계산할 때 이 화면을 보여 주고<br><b>"지출증빙으로 현금영수증 해 주세요"</b>라고 말해요.</p>`
    : `<p class="muted">사업자등록번호를 넣어 두면 계산대에서 이 화면만 보여 주면 돼요. 이 폰에만 저장돼요.</p>
       <div class="row" style="gap:8px;margin-top:10px"><input class="input grow" id="regIn" inputmode="numeric" placeholder="000-00-00000" aria-label="사업자등록번호"><button class="btn primary" data-act="regno-save">저장</button></div>`}
    <p class="small muted" style="margin-top:14px">카드는 사업용으로 등록한 카드면 결제만으로 증빙이 돼요. 3만 원 넘는 지출은 간이영수증만으론 적격증빙이 아니라서, 현금이면 꼭 지출증빙 현금영수증이나 세금계산서를 받아요. 경조사비는 청첩장·부고를 남겨요.</p>
    ${S.biz?.regNo ? '<button class="linkrow center" data-act="regno-edit">번호 바꾸기</button>' : ''}`);
}
let PRF_IMG = {};
async function proofThumbs(ids) { for (const id of ids) if (!PRF_IMG[id]) { const b = await idbGet('proof:' + id); if (b) PRF_IMG[id] = URL.createObjectURL(b); } }
function sheetProof() {
  const y = today().slice(0, 4), L = GGBBiz.proofList(myTx(), acc, bizR(), y);
  const row = ({ t, m }, act) => `<div class="li" style="align-items:flex-start">${t.proof === 'photo' && PRF_IMG[t.id] ? `<img class="prf-img" src="${PRF_IMG[t.id]}" alt="영수증 사진">` : ''}<span class="t">${esc(t.merchant || cat(t.cat).name)} <b class="num" style="float:right">${won(t.amt)}</b><small>${md(t.date)} · ${esc(acc(t.acc)?.name || '')} · ${esc(m.line)}</small>
    ${act ? `<span class="prf"><label class="btn">${ic('camera', 's')} 사진<input type="file" accept="image/*" capture="environment" hidden data-prfshot="${t.id}"></label><button class="btn" data-prfok="${t.id}">현금영수증 받음</button><button class="btn" data-prftax="${t.id}">세금계산서</button><button class="btn ghost" data-prfme="${t.id}">개인 지출</button></span>` : ''}</span></div>`;
  openSheet(`<h3 id="sheetTitle">증빙 모으기 <small class="muted">${y}년</small></h3>
    <p class="muted">사업 경비 ${manOf(L.sum)} 중 ${L.need.length ? `<b>증빙이 빠진 게 ${L.need.length}건</b>이에요.` : '빠진 증빙은 없어요.'}</p>
    ${L.need.length ? `<h2>증빙 부족</h2><div class="list">${L.need.map((r) => row(r, true)).join('')}</div>
      <p class="small muted">현금영수증을 못 받았으면 가게에 사후 발급을 부탁하거나, 가게가 국세청 번호로 자진발급했는지 홈택스에서 확인해 내 번호로 등록해요. 증빙은 신고 기한부터 5년 보관해요.</p>` : ''}
    ${L.weak.length ? `<h2>확인 필요</h2><div class="list">${L.weak.map((r) => row(r, /적격|보관/.test(r.m.proof))).join('')}</div>` : ''}
    ${L.ok.length ? `<h2>증빙 있음 <small class="muted">${L.ok.length}건</small></h2><div class="list">${L.ok.slice(0, 20).map((r) => row(r, false)).join('')}</div>` : ''}
    <div class="row" style="gap:8px;margin-top:14px"><button class="btn grow" data-act="proof-csv">${ic('share', 's')} 표로 내보내기</button><button class="btn grow" data-act="regno">지출증빙 받기 화면</button></div>
    <p class="disc">${esc(GGBBiz.DISCLAIMER)} 사진은 이 폰에만 있어요(동기화 안 됨).</p>`);
  const ids = [...L.need, ...L.weak, ...L.ok].filter((r) => r.t.proof === 'photo' && !PRF_IMG[r.t.id]).map((r) => r.t.id);
  if (ids.length) proofThumbs(ids).then(() => { if ($('#sheetTitle')?.textContent.startsWith('증빙 모으기')) sheetProof(); });
}
document.addEventListener('change', (e) => { const f = e.target.closest?.('[data-prfshot]'); if (f && f.files?.[0]) proofShot(f.dataset.prfshot, f.files[0]); });
async function proofShot(id, file) {
  const t = S.txs.find((x) => x.id === id); if (!t || !file) return;
  try {
    const img = await createImageBitmap(file), k = Math.min(1, 1400 / Math.max(img.width, img.height));
    const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.72));
    await idbSet('proof:' + id, blob); PRF_IMG[id] = URL.createObjectURL(blob);
    t.proof = 'photo'; t.updated = Date.now(); save(); sheetProof(); toast('영수증 사진을 이 폰에 붙였어요');
  } catch { toast('사진을 붙이지 못했어요'); }
}
/* ───── 연말정산 미리보기 (12-20 사용자: "올해 얼마 돌려받을까 궁금할 때, 내 정보 없으면 채우게 해서") ─────
   S.tax 에 답을 쌓고, 답 안 한 칸은 짐작(0 또는 원천징수 짐작)으로 계산. 숫자는 이 폰에만 */
// 연말정산은 다음 해 1~2월에 한다: 3월 10일(정산 반영)까지는 지난해 돈을 지난해 기준으로 본다
const stlYear = () => { const T = today(); return +T.slice(0, 4) - (T.slice(5) <= '03-10' ? 1 : 0); };
const stlPast = () => stlYear() < +today().slice(0, 4);
const stlW = (s) => (stlPast() ? String(s).replace(/올해/g, '지난해') : s);
const STL_Q = [
  { k: 'gross', lab: '올해 총급여(세전)', q: '올해 총급여(세전)는 얼마예요?', hint: '비과세(식대 등) 빼고, 연봉 계약서나 급여명세서 기준이에요.', type: 'won', ph: '예: 5000만', must: true },
  { k: 'withheld', lab: '올해 낸 소득세(명세서)', q: '올해 월급에서 떼인 소득세는 합쳐서 얼마예요?', hint: "급여명세서의 '소득세'(지방소득세 말고)를 1월부터 더한 값이에요. 12월분은 비슷하게 넣어도 돼요. 모르면 짐작으로 계산해요.", type: 'won', ph: '예: 240만' },
  { k: 'spouse', lab: '소득 없는 배우자', q: '소득 없는 배우자가 있어요?', hint: '배우자 연 소득이 100만 원(근로소득만이면 총급여 500만 원) 이하면 공제받아요.', type: 'yn' },
  { k: 'deps', lab: '배우자 말고 공제받는 가족', q: '배우자 말고 공제받는 가족은 몇 명이에요?', hint: '소득 없는 자녀(20세 이하), 부모님(60세 이상) 등. 다른 형제가 이미 공제받으면 빼요.', type: 'num' },
  { k: 'children', lab: '8살 넘은 자녀', q: '그중 8살 넘은 자녀는 몇 명이에요?', hint: '자녀 세액공제(첫째 25만, 둘째 30만, 셋째부터 40만)와 카드 공제 한도에 써요. 나이 요건은 국세청 안내로 확인해요.', type: 'num' },
  { k: 'rent', lab: '올해 월세', q: '올해 낸 월세는 합쳐서 얼마예요?', hint: '무주택 세대주, 총급여 8,000만 원 이하면 15~17% 세액공제예요.', type: 'won', ph: '예: 600만' },
  { k: 'sub', lab: '주택청약 납입', q: '올해 주택청약에 넣은 돈은요?', hint: '총급여 7,000만 원 이하 무주택 세대주면 300만 원까지 40% 소득공제예요.', type: 'won', ph: '예: 300만' },
  { k: 'insurance', lab: '보장성 보험료', q: '보장성 보험료(실손·종신 등)는 올해 얼마 냈어요?', hint: '100만 원까지 12% 세액공제예요.', type: 'won', ph: '예: 100만' },
  { k: 'pension', lab: '연금계좌 납입', q: '연금계좌(연금저축·퇴직연금 개인 납입)에 올해 낸 돈은요?', hint: '이미 낸 돈만 넣어요. 900만 원까지 12~15% 세액공제예요.', type: 'won', ph: '없으면 0' },
  { k: 'bizProfit', lab: '사업소득(매출 − 경비)', q: '직장 말고 사업소득도 있어요? 올해 매출에서 경비를 뺀 금액은요?', hint: '프리랜서(3.3%)·부업·개인사업 소득이에요. 있으면 2월 연말정산과 따로 5월 종합소득세에서 합쳐 다시 계산해요.', type: 'won', ph: '예: 1200만', skip: '없어요' },
  { k: 'prepaid', lab: '사업소득에서 미리 낸 세금', q: '사업소득에서 미리 낸 소득세는요?', hint: '11월 중간예납 고지액, 프리랜서면 떼인 3.3% 중 3%(소득세분)를 더해요.', type: 'won', ph: '없으면 0', when: () => stlBiz() > 0 },
  { k: 'donation', lab: '기부금', q: '올해 기부금은요?', hint: '종교단체·공익단체 기부금, 고향사랑기부금 등이에요.', type: 'won', ph: '없으면 0' },
];
function stlLedger() {
  const y = String(stlYear()), L = myTx().filter((t) => t.date.slice(0, 4) === y && SPENDS.has(t.t) && !t.biz);
  const sum = (f) => L.filter(f).reduce((a, t) => a + t.amt, 0);
  return { medical: sum((t) => t.cat === 'health'), edu: sum((t) => t.cat === 'edu' && !/학원|과외|학습지/.test(t.merchant || '')), rent: sum((t) => t.cat === 'home' && /월세|임대료/.test((t.merchant || '') + (t.memo || ''))) };
}
function stlBizLedger() { if (!window.GGBBiz) return 0; const B = bizTx(); if (!B.some((t) => t.biz)) return 0; return GGBBiz.estimate(B, S.biz || { type: 'general' }, stlPast() ? `${stlYear()}-12-31` : today()).profit; }
function stlBiz() { return (S.tax.ans || {}).bizProfit ? +S.tax.bizProfit || 0 : stlBizLedger(); }
function stlWedding() { const y = String(stlYear()); if (S.tax.wedding != null) return !!S.tax.wedding; return (S.events || []).some((e) => !e.deleted && e.kind === 'wedding' && (e.date || '').slice(0, 4) === y && +y >= 2024 && +y <= 2026); }
function stlInput() {
  const T = S.tax, led = stlLedger(), e = taxEst(stlYear()), has = (k) => T[k] != null && T[k] !== '';
  return { gross: T.gross || 0, withheld: has('withheld') ? T.withheld : null, spouse: !!T.spouse, deps: +T.deps || 0, kids: +T.children || 0, cardDed: e ? e.deduction : 0,
    rent: has('rent') ? T.rent : led.rent, sub: +T.sub || 0, insurance: +T.insurance || 0, pension: +T.pension || 0, donation: +T.donation || 0,
    medical: T.medical != null ? T.medical : led.medical, edu: T.edu != null ? T.edu : led.edu, wedding: stlWedding(), bizProfit: stlBiz(), prepaid: +T.prepaid || 0 };
}
const stlAnswered = (k) => (S.tax.ans || {})[k] || (k === 'gross' && S.tax.gross > 0) || (k === 'bizProfit' && stlBizLedger() > 0) || (STL_Q.find((x) => x.k === k)?.when && !STL_Q.find((x) => x.k === k).when());
function stlNext() { return (UI.stlK && STL_Q.find((x) => x.k === UI.stlK)) || STL_Q.find((x) => !stlAnswered(x.k)); }
function stlResult() { if (!S.tax.gross || GGBTax.RULES.year !== stlYear()) return null; return GGBTax.settle(stlInput()); }
function stlBig(r) { return r.total >= 0 ? `+${manOf(r.total)}` : `−${manOf(-r.total)}`; }
/* 세금 짐작 하나 (12-20 사용자: 세금 화면·글을 줄줄이 늘어놓지 말고 버저가 먼저 짚기)
   보이는 곳은 셋뿐: 확인할 거 카드(하루 말 걸기 1회 안), 버저 말풍선(peekLine), 버저에게 물으면 답 하나. 자세한 계산은 눌렀을 때 sheetYearEnd */
function taxInsights() {
  if (!S.tax) return [];
  const T = today(), mo = +T.slice(5, 7), r = stlResult(), biz = stlBiz(), nx = STL_Q.find((x) => !stlAnswered(x.k)), L = [];
  if (window.GGBBiz && (S.biz?.on || biz > 0)) { const P = GGBBiz.proofList(myTx(), acc, bizR(), T.slice(0, 4)); if (P.need.length) L.push({ k: 'proof', w: 60, big: `${P.need.length}건`, line: '증빙 빠진 사업 경비가 있어요', sub: `${manOf(P.need.reduce((a, x) => a + x.t.amt, 0))} · 지금 챙기면 경비로 넣기 쉬워요`, act: 'proof' }); }
  if (r?.may && r.may.total >= 300000) { const pct = Math.min(40, Math.max(5, Math.round((r.may.total / Math.max(1, r.may.bizProfit)) * 100))); L.push({ k: 'may', w: mo >= 3 && mo <= 5 ? 90 : 70, big: `+${manOf(r.may.total)}`, line: '5월 종합소득세로 더 낼 것 같아요', sub: `사업 수입이 들어올 때마다 ${pct}%씩 떼어 두면 돼요`, act: 'stl-open' }); }
  const hi = GGBTax.otherIncomeHealth(biz); if (S.tax.gross && hi > 0) L.push({ k: 'health', w: 65, big: `월 +${manOf(hi)}`, line: '건보료가 따로 더 나올 수 있어요', sub: `월급 말고 소득이 연 2,000만 원을 넘으면 ${stlPast() ? '올해' : '다음 해'} 11월부터예요`, act: 'stl-open' });
  const e = taxEst(); if (mo === 12 && e && e.over && (taxCtx().usage.credit || 0) > 0) L.push({ k: 'dec', w: 55, big: `${32 - +T.slice(8)}일 남음`, line: '올해 남은 날은 체크카드·현금영수증이 공제 두 배예요', sub: '카드 공제 문턱을 넘었어요', act: 'stl-open' });
  if (r) L.push({ k: 'ye', w: mo <= 2 ? 80 : 50, big: stlBig(r), line: r.total >= 0 ? '2월 연말정산에서 돌려받을 것 같아요' : '2월 연말정산에서 더 낼 것 같아요', sub: nx ? `${stlW(nx.lab)}만 알려 주면 더 정확해져요` : '', act: 'stl-open' });
  else if (!S.biz?.on) L.push({ k: 'ask', w: 10, big: '', line: '총급여만 알려 주면 연말정산을 미리 봐 드려요', sub: '', act: 'stl-open' });
  return L.sort((a, b) => b.w - a.w);
}
// 같은 이야기는 한 달에 한 번만 (where: peek|deck)
// 하루에 고른 건 그날 내내 같은 것(렌더마다 바뀌지 않게), 같은 이야기는 한 달에 한 번 (where: peek|deck). 말풍선은 카드와 다른 이야기를
function taxPick(where, avoid) {
  const d = today(), ym = ymOf(d), pk = (S.taxPk ||= {}), seen = (S.taxSaid ||= {}), all = taxInsights();
  if (pk[where]?.day === d && pk[where].k) { const same = all.find((x) => x.k === pk[where].k); if (same) return same; }
  if (pk[where]?.day === d && pk[where].done) return null;
  const x = all.find((y) => y.w >= 55 && y.k !== avoid && seen[where + ':' + y.k] !== ym); if (!x) return null;
  pk[where] = { day: d, k: x.k }; seen[where + ':' + x.k] = ym; save(false); return x;
}
/* 버저가 묻기 전에 먼저 답하는 때 (12-20 사용자: "내가 묻지 않아도 특정 타이밍에").
   달력: 12/24~31 연말 공제, 1/15~ 간소화 열림, 2/25~3/10 정산 반영, 5/1~10 종소세, 11/1~10 건보료·중간예납. 순간: 사업 수입 기록 직후 떼어 둘 몫.
   해마다 한 번씩 버저 대화에 먼저 답을 넣고, 말풍선 한 줄로 알려 줌(알림 켠 폰은 소리 없는 알림 하나) */
const TAX_WHEN = [['12-24', '12-31', 'dec', '올해 남은 날 공제 챙길 거 있어?', ['dec', 'ye']], ['01-15', '01-25', 'jan', '연말정산 얼마나 받을까?', ['ye']], ['02-25', '03-10', 'feb', '연말정산 얼마나 받을까?', ['ye']], ['05-01', '05-10', 'may', '5월 종합소득세 얼마 낼까?', ['may']], ['11-01', '11-10', 'nov', '건보료 더 나와?', ['health', 'may']]];
function taxMoment() {
  if (!S.onboarded || S.sample || !S.tax) return;
  const T = today(), md5 = T.slice(5), y = T.slice(0, 4), done = (S.taxMoments ||= {});
  const w = TAX_WHEN.find(([a, b]) => md5 >= a && md5 <= b); if (!w || done[w[2]] === y) return;
  const have = taxInsights().filter((x) => w[4].includes(x.k)); if (!have.length) return;
  done[w[2]] = y; taxSpeak(w[3], have[0]);
}
function taxSpeak(q, x) {
  S.chat.push({ id: uid(), who: 'b', kind: 'tax', q, auto: true, at: Date.now() }); S.bzNew = { day: today(), text: `${x.line}${x.big ? ` · ${x.big}` : ''}` }; save(false);
  const n = S.notify; if (n?.on && 'Notification' in window && Notification.permission === 'granted' && document.visibilityState !== 'visible') navigator.serviceWorker?.getRegistration().then((r) => r?.showNotification('Budger', { body: '버저가 세금 얘기 하나 먼저 해 둘게요', icon: 'icons/icon-192.png', tag: 'tax-moment', silent: true })).catch(() => {});
}
// 사업 수입이 들어온 순간: 그중 세금 몫(5월 종소세 + 일반과세면 부가세)
function setAsideRate() {
  const r = stlResult(); if (r?.may && r.may.bizProfit > 0) return Math.max(0, r.may.total) / r.may.bizProfit;
  if (!window.GGBBiz) return 0; const x = GGBBiz.estimate(bizTx(), S.biz || { type: 'general' }, today()); return x.profit > 0 ? x.totalIncomeTax / x.profit : 0;
}
function setAsideNow(list) {
  const t = list.find((v) => v && v.t === 'in' && (v.biz || acc(v.acc)?.biz) && v.date === today()); if (!t) return '';
  const vat = (S.biz?.type || 'general') === 'general' ? (t.amt * 10) / 110 : 0, inc = t.amt * setAsideRate(), keep = Math.round((vat + inc) / 1000) * 1000;
  if (keep < 10000) return '';
  return `${won(t.amt)} 중 ${manOf(keep)}은 세금 몫이에요${vat ? ' (부가세 포함)' : ''}. 따로 떼어 두세요`;
}
function taxPeek() { if (S.bzNew?.day === today()) return { text: `버저가 먼저: ${S.bzNew.text}`, act: 'bz-open' }; taxAsk(); const x = taxPick('peek', S.taxPk?.deck?.day === today() ? S.taxPk.deck.k : ''); return x ? { text: `${x.line}${x.big ? ` · ${x.big}` : ''}`, act: x.act } : null; }
function taxAsk() {
  if (S.talkDay === today() && S.talkWhat !== 'tax') return [];
  const x = taxPick('deck'); if (!x) return [];
  if (S.talkDay !== today()) { S.talkDay = today(); S.talkWhat = 'tax'; save(false); }
  return [{ kind: 'taxq', x }];
}
function sheetYearEnd() {
  S.tax ||= { gross: 0, children: 0 }; S.tax.ans ||= {};
  const y = stlYear(), R = GGBTax.RULES;
  if (R.year !== y) { openSheet(`<h3 id="sheetTitle">연말정산 미리보기</h3><p>${y}년 공제 기준이 아직 반영되지 않았어요. 추정치는 잠시 숨겨 둘게요.</p>`); return; }
  const r = stlResult(), nx = stlNext(), open = STL_Q.filter((x) => !stlAnswered(x.k)).length;
  const qCard = (x) => {
    const cur = S.tax[x.k === 'children' ? 'children' : x.k];
    const inp = x.type === 'yn' ? `<div class="row" style="gap:8px"><button class="btn grow" data-act="stl-ans" data-k="${x.k}" data-v="1">있어요</button><button class="btn grow" data-act="stl-ans" data-k="${x.k}" data-v="0">없어요</button></div>`
      : x.type === 'num' ? `<div class="row" style="gap:8px">${[0, 1, 2, 3].map((n) => `<button class="btn grow" data-act="stl-ans" data-k="${x.k}" data-v="${n}">${n}${n === 3 ? '+' : ''}명</button>`).join('')}</div>`
      : `${x.k === 'gross' && !cur && grossGuess() ? `<p class="small" style="margin:0 0 6px">기록된 월급으로 짐작하면 <b class="num">${manOf(grossGuess())}</b> 쯤이에요 · 맞으면 그대로 넣기</p>` : ''}<div class="row" style="gap:8px"><input class="input grow" id="stlIn" inputmode="numeric" value="${x.k === 'gross' && !cur && grossGuess() ? manOf(grossGuess()) : ''}" placeholder="${esc(cur ? wonShort(cur) + '원' : x.ph || '')}" aria-label="${esc(stlW(x.q))}" autofocus onkeydown="if(event.key==='Enter'){event.preventDefault();this.nextElementSibling.click()}"><button class="btn primary" data-act="stl-ans" data-k="${x.k}">넣기</button></div>`;
    return `<div class="stl-q"><p class="stl-qq">${esc(stlW(x.q))}</p><p class="small muted">${esc(stlW(x.hint))}</p>${inp}${x.must ? '' : `<button class="linkrow" data-act="stl-skip" data-k="${x.k}">${x.k === 'withheld' ? '모르겠어요 · 짐작으로' : x.skip || '없어요 · 건너뛰기'}</button>`}</div>`;
  };
  if (!r) { openSheet(`<h3 id="sheetTitle">연말정산 미리보기</h3><p class="muted">몇 가지만 알려 주면 ${stlPast() ? '이번 연말정산에서' : '올해'} 돌려받을지 더 낼지 계산해요. 숫자는 이 폰에만 저장돼요.</p>${qCard(STL_Q[0])}`); return; }
  const c = r.credits, w = (n) => won(n);
  const rows = [
    ['총급여', w(r.gross)], ['− 근로소득공제', w(r.earnedDed)], ['− 인적공제 ' + r.heads + '명', w(r.personal)], ['− 4대보험(요율로 계산)', w(r.social)],
    ...(r.sub ? [['− 주택청약', w(r.sub)]] : []), ...(r.card ? [['− 카드 소득공제', w(r.card)]] : []),
    ['= 과세표준', w(r.base)], [`산출세액 (세율 ${Math.round(r.rate * 100)}% 구간)`, w(r.calc)],
    ['− 근로소득세액공제', w(c.earned)], ...(c.kids ? [['− 자녀 세액공제', w(c.kids)]] : []), ...(c.wedding ? [['− 결혼 세액공제', w(c.wedding)]] : []),
    [c.std ? '− 표준세액공제' : '− 의료·교육·보험·기부·월세', w(c.special)], ...(c.pension ? [['− 연금계좌', w(c.pension)]] : []),
    ['= 결정세액', w(r.decided)], [`기납부 세액${r.guessW ? ' (짐작)' : ''}`, w(r.withheld)], ['+ 지방소득세 10%', w(r.local)],
  ];
  const brk = GGBTax.bracketTable();
  const led = stlLedger();
  openSheet(`<h3 id="sheetTitle">연말정산 미리보기 <small class="muted">${y}년 귀속</small></h3>
    <div class="stl-hero"><p class="small muted">${r.total >= 0 ? '돌려받을 돈 예상' : '더 낼 돈 예상'}</p><p class="stl-big num">${stlBig(r).replace(/원$/, '')}<small>원</small></p>
      <p class="small">${open ? `짐작이 ${open}개 섞여 있어요. 채울수록 정확해져요.` : '알려 준 정보로 계산했어요.'}${r.guessW ? ' 기납부 세액은 짐작이라 차이가 커요.' : ''}</p></div>
    ${r.may ? `<div class="stl-q"><p class="small muted">5월 종합소득세 · 사업소득 ${manOf(r.may.bizProfit)} 합산</p><p class="stl-big num" style="font-size:30px">${r.may.total > 0 ? '+' + manOf(r.may.total) : r.may.total < 0 ? '−' + manOf(-r.may.total) : '0'}<small>원</small></p>
      <p class="small">${r.may.total > 0 ? `연말정산과 별개로 5월에 더 낼 돈이에요. 사업 수입의 ${Math.min(40, Math.max(5, Math.round((r.may.total / Math.max(1, r.may.bizProfit)) * 100)))}%씩 떼어 두면 돼요.` : '5월에 사업소득을 합쳐도 더 낼 게 없을 것 같아요.'}</p>
      ${GGBTax.otherIncomeHealth(r.may.bizProfit) ? `<p class="small">월급 말고 소득이 2,000만 원을 넘어서 ${stlPast() ? '올해' : '다음 해'} 11월부터 건보료가 월 ${manOf(GGBTax.otherIncomeHealth(r.may.bizProfit))}쯤 더 나올 수 있어요.</p>` : ''}
      <details class="stl-more"><summary>계산 보기</summary><div class="stl-rows" style="margin-top:8px">${[['근로소득금액 + 사업소득', won(r.may.income)], ['= 과세표준', won(r.may.base)], [`산출세액 (세율 ${Math.round(r.may.rate * 100)}% 구간)`, won(r.may.calc)], ['= 결정세액', won(r.may.decided)], ['− 연말정산에서 정한 세액', won(r.may.yearEnd)], ...(r.may.prepaid ? [['− 미리 낸 세금', won(r.may.prepaid)]] : []), ['+ 지방소득세 10%', won(r.may.local)]].map(([k, v]) => `<p class="${k.startsWith('=') ? 'eq' : ''}"><span>${esc(k)}</span><b class="num">${v}</b></p>`).join('')}</div>
      <p class="small muted" style="margin-top:6px">근로소득세액공제는 세금 중 근로소득 몫에만 적용돼요. 사업 쪽 국민연금·건강보험과 사업 관련 공제는 빠진 추정이에요.</p></details></div>` : ''}
    ${nx ? qCard(nx) : ''}
    <details class="stl-more"><summary>계산 보기</summary><div class="stl-rows">${rows.map(([k, v]) => `<p class="${k.startsWith('=') ? 'eq' : ''}"><span>${esc(k)}</span><b class="num">${v}</b></p>`).join('')}</div>
    <p class="small muted">장부에서 가져옴: 병원·약국 ${manOf(led.medical)}${led.edu ? ` · 교육 ${manOf(led.edu)}` : ''}. 의료비는 총급여의 3%(${manOf(r.gross * 0.03)})를 넘은 몫부터 15%예요.</p>
    <p class="stl-sub">소득세 세율표 · 2026년</p>
    <table class="brk"><thead><tr><th>과세표준</th><th>세율</th><th>누진공제</th></tr></thead><tbody>${brk.map((b, i) => `<tr${i === r.bracket ? ' class="me"' : ''}><td>${b.from ? eok(b.from) + ' 초과' : ''}${b.to ? ` ~ ${eok(b.to)}` : ''}</td><td class="num">${Math.round(b.rate * 100)}%</td><td class="num">${b.minus ? manOf(b.minus) : '-'}</td></tr>`).join('')}</tbody></table>
    <p class="small muted">내 과세표준 ${manOf(r.base)}은 색칠한 줄이에요. 세액 = 과세표준 × 세율 − 누진공제.</p></details>
    <details class="stl-more"><summary>내 정보 고치기</summary><div class="list">${STL_Q.filter((x) => !x.when || x.when()).map((x) => `<button class="li" data-act="stl-edit" data-k="${x.k}"><span class="t">${esc(stlW(x.lab))}<small>${stlAnswered(x.k) ? esc(stlShow(x)) : '짐작 중 · 눌러서 채우기'}</small></span>${ic('right', 's')}</button>`).join('')}</div></details>
    <p class="disc">${esc(R.disclaimer)} 근로소득만 있는 경우를 가정했어요.</p>`);
}
const eok = (n) => (n >= 1e8 ? `${+(n / 1e8).toFixed(1)}억` : `${man(n)}만`);
function stlShow(x) { if (x.k === 'bizProfit' && stlBizLedger() > 0 && !(S.tax.ans || {}).bizProfit) return `${won(stlBizLedger())} · 장부의 사업 기록에서`; const v = S.tax[x.k]; if (x.type === 'yn') return v ? '있어요' : '없어요'; if (x.type === 'num') return `${+v || 0}명`; return won(+v || 0); }
function stlAnswer(k, raw) {
  S.tax.ans ||= {}; const x = STL_Q.find((q) => q.k === k); if (!x) return;
  let v;
  if (x.type === 'yn') v = raw === '1'; else if (x.type === 'num') v = +raw;
  else { const p = GGBCore.parseAmount(raw || ''); const n = p ? p.amt || 0 : 0; if (!n && !/^\s*0\s*$/.test(raw || '')) { toast('금액을 숫자로 적어 주세요'); return; } v = n && (k === 'gross' ? n < 100000 : n < 10000) ? n * 10000 : n; } // '600'처럼 만 원 단위로 적은 것
  UI.stlK = null;
  S.tax[k] = v; S.tax.ans[k] = true; save(false); sheetYearEnd(); render();
}
/* ───── 재무 (12-12 디자인: 답 하나 → 내 돈 → 카드 → 목표 → 빚 → 세금, 빈 섹션은 안 보임) ───── */
const man = (n) => { const v = Math.round(n / 1e4); return v.toLocaleString('ko-KR'); };
const manOf = (n) => (Math.abs(n) >= 1e4 ? `${man(n)}만` : won(n));
function accUsed(a) { return !!(+a.init || a.balAt || a.product || a.customCard || a.added || a.biz || S.txs.some((t) => !t.deleted && (t.acc === a.id || t.to === a.id))); }
// 카드 그림은 실물 색으로 그린다(cardart.js). 화면의 색 규칙은 버튼·글자·칸에만
function cardArt(c, cls = '') { return `<span class="fx-art${window.GGBCardArt.find(c).v ? ' v' : ''}${cls ? ' ' + cls : ''}" aria-hidden="true">${window.GGBCardArt.svg(c)}</span>`; }
const accArt = (a, cls) => { const q = cardOfAcc(a) || cardQ(a); return cardArt(q && { issuer: q.issuer || cardIssuerOf(a.name), name: q.name } || { name: a.name, issuer: cardIssuerOf(a.name) }, cls); };
function ring(pct, done) {
  const C = 94.2, off = C * (1 - Math.max(0, Math.min(1, pct)));
  return `<svg class="fx-ring" viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="15" stroke="var(--line)" stroke-width="4" fill="none"/>${done ? `<circle cx="18" cy="18" r="15" stroke="var(--ink)" stroke-width="4" fill="none"/><path d="M12.5 18.5l3.5 3.5 7-7.5" stroke="var(--ink)" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>` : `<circle cx="18" cy="18" r="15" stroke="var(--ink)" stroke-width="4" fill="none" stroke-dasharray="${C}" stroke-dashoffset="${off.toFixed(1)}" stroke-linecap="round" transform="rotate(-90 18 18)"/>`}</svg>`;
}
function viewFin() {
  const w = netWorth(), b = balances(), e = taxEst();
  const loans = (S.loans || []).filter((l) => !l.done && !(couple() && l.owner === 'us'));
  const mine = liveAccs().filter((a) => !(couple() && a.owner === 'us') && accUsed(a));
  const wallet = mine.filter((a) => a.kind !== 'card');
  const cards = myCards().filter((c) => accUsed(c.a));
  const goals = S.goals.filter((g) => !g.deleted);
  const taxOn = !!(S.tax?.gross || S.biz?.on);
  const empty = !mine.length && !loans.length && !goals.length && !(S.assets || []).length && !taxOn;
  const has = Math.max(0, w.flow) + w.saved + w.own, owe = w.debt + w.cardDue + Math.max(0, -w.flow);
  const hero = `<section class="fx-hero${empty ? ' dim' : ''}"><p class="fx-cap">순자산</p>
    ${empty ? `<p class="fx-big ghost">—<small>만</small></p><div class="fx-bar"><i class="e" style="flex:1"></i></div>`
    : `${!w.ready ? `<p class="fx-ask">통장 잔액을 알려 주시면<br>순자산을 셀 수 있어요</p>${balAsk(w, 'btn primary block')}` : `<button class="fx-big" data-act="exact">${UI.exact ? `${(w.net < 0 ? '−' : '') + Math.abs(w.net).toLocaleString('ko-KR')}<small>원</small>` : `${w.net < 0 ? '−' : ''}${man(Math.abs(w.net))}<small>만</small>`}</button>`}
      <div class="fx-bar"${w.ready ? '' : ' style="margin-top:16px"'}>${has ? `<i class="a" style="flex:${has}"></i>` : ''}${owe ? `<i class="d" style="flex:${owe}"></i>` : ''}${!has && !owe ? '<i class="e" style="flex:1"></i>' : ''}</div>
      <p class="fx-lg">${w.ready || has ? `<span><i class="a"></i>${w.ready ? '가진 것' : '아는 것'} ${manOf(has)}</span>` : ''}${owe - w.cardDue > 0 || !w.cardDue ? `<span><i class="d"></i>빚 ${manOf(owe - w.cardDue)}</span>` : ''}${w.cardDue ? `<span><i class="d"></i>나갈 카드값 ${manOf(w.cardDue)}</span>` : ''}<button class="fx-chip" data-act="asset-new" aria-label="집·보증금 같은 자산 넣기">+${ic('home', 's')}</button></p>`}
  </section>`;
  if (empty) return `${hero}
    <section class="fx-fill"><div class="fx-stack">${['bank', 'card', 'coin', 'cash'].map((i) => `<span>${ic(i)}</span>`).join('')}</div>
      <p class="fx-ft">버저가 채워 줄게요</p>
      ${linkShow() ? `<button class="btn primary block" data-act="link">${ic('card', 's')} 은행·카드 연결</button>` : `<button class="btn primary block" data-act="shot">${ic('photo', 's')} 캡처로 채우기</button>`}
      <button class="btn block" style="margin-top:10px" data-act="card-shot">${ic('card', 's')} 카드 추가</button>
      <button class="linkrow center" data-act="acc-new">통장·현금 직접 넣기</button></section>
    ${moreTiles(goals, loans, taxOn)}<div class="bbar-sp"></div>`;
  // 내 돈: 통장·지역화폐·현금 타일 (지역화폐는 여기 한 번만)
  const known = wallet.filter((a) => balKnown(a, b)), sum = (k) => known.filter((a) => a.kind === k).reduce((x, a) => x + (b[a.id] || 0), 0);
  const cnt = (k) => wallet.filter((a) => a.kind === k).length;
  const loc = wallet.filter((a) => a.kind === 'local'), rate = Math.max(0, ...loc.map((a) => +a.rate || 0));
  const saved = loc.reduce((x, a) => x + GGBCore.wallet(a, myTx(), today()).yearSaved, 0);
  const tile = (k, icn, label, extra = '') => cnt(k) ? `<button class="fx-w" data-act="accs" data-kind="${k}"><span class="tile hue" style="--hue:${GGBHue.kind(k)}">${ic(icn, 's')}</span>${known.some((a) => a.kind === k) ? `<b>${man(sum(k))}<small>만</small></b>` : '<b class="unk">잔액 모름</b>'}<em>${label}${extra}</em></button>` : '';
  const tiles = [tile('bank', 'bank', `통장 ${cnt('bank')}`), tile('save', 'safe', `적금·예금 ${cnt('save')}`), tile('local', 'coin', '', rate ? `<span class="sun">+${rate}%</span>` : '지역화폐'), tile('pay', 'qr', '페이머니'), tile('cash', 'cash', '현금')].filter(Boolean);
  const myMoney = tiles.length ? `<p class="fx-sec">내 돈 ${known.length ? `<span>${known.length < wallet.length ? '아는 것만 ' : ''}${manOf(known.reduce((x, a) => x + (b[a.id] || 0), 0))}</span>` : ''}</p><div class="fx-wal" style="grid-template-columns:${tiles.length === 1 ? '1fr' : tiles.length === 2 ? '1.3fr 1fr' : tiles.length === 3 ? '1.4fr 1fr 1fr' : tiles.length === 4 ? '1.3fr 1fr 1fr 1fr' : 'repeat(3,1fr)'}">${tiles.join('')}</div>${matRows(wallet, b)}
    ${(S.assets || []).length ? `<div class="fx-list" style="margin-top:8px">${S.assets.map((a, i) => `<button class="fx-r" data-asset="${i}"><span class="t">${ic('home', 's')}</span><span class="n"><b>${esc(a.name)}</b><small>직접 넣은 값</small></span><em>${manOf(a.value)}</em></button>`).join('')}</div>` : ''}` : '';
  // 카드: 실적 링
  const CC = window.GGBCards, ym = ymOf(today());
  const cardSpend = inMonth(myTx(), ym).filter((t) => acc(t.acc)?.kind === 'card' && SPENDS.has(t.t)).reduce((x, t) => x + t.amt, 0);
  const withP = cards.filter((c) => c.card), miss = withP.length > 1 ? CC.missed(withP, myTx(), ym) : { sum: 0 };
  const cardRow = (c) => {
    if (!c.card) return `<button class="fx-cd" data-acc="${c.a.id}">${accArt(c.a)}<span class="n"><b>${esc(c.a.name)}</b><small>${CARD_BUSY.has(c.a.id) ? '혜택 찾는 중…' : c.a.auto && !c.a.auto.found ? '이름으로 못 찾았어요 · 앞면을 찍어 주세요' : cardQ(c.a) ? '혜택을 곧 찾아 채워요' : '카드를 찍으면 혜택·실적을 챙겨요'}</small></span>${ic('right', 's')}</button>`;
    const prev = c.card.prev, pct = prev ? c.spent / prev : 1, done = !prev || !c.toGo;
    const sub = prev ? (c.toGo ? `이번 달 실적 ${manOf(c.toGo)} 남음` : `이번 달 실적 채움${c.prevUnknown ? '' : ` · 혜택 ${manOf(c.earned || 0)}`}`) : `혜택 ${manOf(c.earned || 0)}${prev === null ? ' · 실적은 카드사 확인' : ''}`;
    const evN = (c.a.auto?.events || []).filter((e) => !e.until || e.until >= today()).length;
    return `<button class="fx-cd" data-acc="${c.a.id}">${accArt(c.a)}<span class="n"><b>${esc(c.a.name)}</b><small>${sub}${c.met === false ? ' · 지난달 실적 미달' : c.prevUnknown ? ' · 지난달 실적 모름' : ''}${evN ? ` · 이번 달 행사 ${evN}` : ''}</small></span>${ring(pct, done)}</button>`;
  };
  const earnedAll = withP.filter((c) => !c.prevUnknown).reduce((x, c) => x + (c.earned || 0), 0);
  const cardSec = cards.length ? `<p class="fx-sec">카드 <span>카드로 쓴 돈 ${manOf(cardSpend)}</span></p>
    ${cards.length < 2 ? '' : `<div class="wallet"><span class="wcards" aria-hidden="true">${cards.slice(0, 3).map((c, i) => `<i style="--i:${i}">${accArt(c.a)}</i>`).join('')}</span><span class="wt"><b>카드 <span class="num">${cards.length}</span>${earnedAll > 0 ? ` · 받은 혜택 약 <span class="num">${manOf(earnedAll)}</span>` : ''}</b><small>가진 카드 안에서만 계산해요</small></span></div>`}
    <div class="fx-cards">${cards.map(cardRow).join('')}
    <button class="fx-add" data-act="card-shot">${ic('plus', 's')} 카드 추가</button></div>
    ${cardManual(cards, withP, miss)}` : '';
  // 목표: 막대 위를 걷는 저금통
  const goalSec = goals.length ? `<p class="fx-sec">목표</p>${goals.map((g) => { const r = g.target ? Math.min(1, (g.saved || 0) / g.target) : 0; return `<button class="fx-goal" data-act="goals"><span class="gt"><b>${esc(g.name)}</b><em>${g.target ? `${man(g.saved || 0)} / ${man(g.target)}만` : manOf(g.saved || 0)}</em></span>${g.target ? `<span class="track"><i style="width:${r * 100}%"></i><span class="pig" style="left:${Math.max(4, r * 100)}%"></span></span>` : ''}</button>`; }).join('')}` : '';
  // 빚
  const paidOff = (S.loans || []).filter((l) => l.done && !(couple() && l.owner === 'us'));
  const loanSec = loans.length || paidOff.length ? `<p class="fx-sec">빚 <span>${manOf(loans.reduce((x, l) => x + l.bal, 0))}</span></p><div class="fx-list">${loans.map((l) => { const r = loanRow(l), nx = loanNext(l); return `<button class="fx-r" data-loan="${l.id}"><span class="t">${ic('loan', 's')}</span><span class="n"><b>${esc(l.name)}</b><small>${md(nx)} · ${manOf(r.pay)}</small></span><em>${manOf(l.bal)}</em></button>`; }).join('')}${paidOff.map((l) => `<button class="fx-r" data-loan="${l.id}"><span class="t">${ic('check', 's')}</span><span class="n"><b>${esc(l.name)}</b><small>다 갚았어요${l.doneAt ? ' · ' + md(l.doneAt) : ''}</small></span><em>0원</em></button>`).join('')}${dsrRow(loans)}</div>` : '';
  // 세금
  const taxSec = taxOn ? `<p class="fx-sec" id="finTax">세금 <button class="fx-chip txt" data-act="tax-pick">${S.biz?.on ? '개인사업자' : '직장인'}</button></p>${finTax(taxEst(stlYear())).replace(/^<h2>세금[^]*?<\/h2>/, '').replace(/<div class="seg" role="group" aria-label="세금 종류"[^]*?<\/div>/, '')}<div class="list" style="margin-top:8px"><button class="li" data-act="gross-edit">${ic('receipt')}<span class="t">${stlW('올해')} 총급여(세전)<small>${S.tax.gross ? won(S.tax.gross) + ' · 이 폰에만' : '카드 공제·연말정산 계산에 써요 · 이 폰에만'}</small></span>${ic('right', 's')}</button></div>${tipsEntry()}` : '';
  if (wide()) return two(`${hero}${myMoney}${goalSec}${loanSec}`, `${cardSec}${taxSec}${moreTiles(goals, loans, taxOn, !mine.some((a) => a.kind !== 'card'), !cards.length)}`);
  return `${hero}${myMoney}${cardSec}${goalSec}${loanSec}${taxSec}${moreTiles(goals, loans, taxOn, !mine.some((a) => a.kind !== 'card'), !cards.length)}<div class="bbar-sp"></div>`;
}
/* 아직 없는 것만 작은 타일로 */
function moreTiles(goals, loans, taxOn, noWallet, noCard) {
  const t = [];
  if (noWallet) t.push(['acc-new', 'bank', '통장']);
  if (noCard) t.push(['card-shot', 'card', '카드']);
  if (!goals.length) t.push(['goals', 'target', '목표']);
  if (!loans.length) t.push(['loan-new', 'loan', '대출']);
  if (!taxOn) t.push(['tax-pick', 'receipt', '세금']);
  return t.length ? `<div class="fx-more">${t.map(([a, i, l]) => `<button data-act="${a}">${ic(i, 's')}<em>${l}</em></button>`).join('')}</div>` : '';
}
/* 적금·예금 만기: 30일 안이면 재무 '내 돈' 아래 한 줄 (만기일은 계좌 고치기에서) */
function matRows(list, b) {
  const rows = list.filter((a) => a.kind === 'save').map((a) => ({ a, i: GGBLedger.savingInfo(a, b[a.id] || 0, today()) })).filter((x) => x.i && x.i.maturity && x.i.daysLeft <= 30).sort((x, y) => x.i.daysLeft - y.i.daysLeft);
  return rows.length ? `<div class="fx-list" style="margin-top:8px">${rows.map(({ a, i }) => `<button class="fx-r" data-acc="${a.id}"><span class="t">${ic('safe', 's')}</span><span class="n"><b>${esc(a.name)}</b><small>${i.done ? `${md(i.maturity)} 만기 지났어요 · 돌아온 돈은 수입이 아니에요` : `${md(i.maturity)} 만기 · ${i.daysLeft}일 남음`}</small></span><em>${manOf(b[a.id] || 0)}</em></button>`).join('')}</div>` : '';
}
function sheetAccs(kind) {
  const b = balances(), L = liveAccs().filter((a) => a.kind === kind && !(couple() && a.owner === 'us'));
  openSheet(`<h3 id="sheetTitle">${{ bank: '통장', local: '지역화폐', pay: '페이머니', cash: '현금', save: '적금·예금' }[kind] || '계좌'}</h3>
    <div class="list">${L.map((a) => `<button class="li" data-acc="${a.id}"><span class="t">${esc(a.name)}<small>${kind === 'local' ? [a.rate ? `인센티브 ${a.rate}%` : '', (() => { const y = GGBCore.wallet(a, myTx(), today()).yearSaved; return y ? `올해 ${manOf(y)} 아낌` : ''; })()].filter(Boolean).join(' · ') : kind === 'save' ? [a.maturity ? `${md(a.maturity)} 만기` : '만기일을 적어 두면 미리 알려 줘요', a.monthly ? `매달 ${manOf(a.monthly)}` : ''].filter(Boolean).join(' · ') : a.biz ? '사업용' : ''}</small></span>${balKnown(a, b) ? `<b class="num">${won(b[a.id] || 0)}</b>` : '<span class="small muted">잔액 넣기</span>'}${ic('right', 's')}</button>`).join('')}</div>
    <button class="btn block" style="margin-top:12px" data-act="acc-new" data-kind="${kind}">추가</button>`);
}
function sheetTaxPick() {
  openSheet(`<h3 id="sheetTitle">세금</h3><p class="muted">어떤 세금을 챙길까요?</p>
    <div class="list"><button class="li" data-act="tax-emp-go">${ic('receipt')}<span class="t">직장인 · 연말정산<small>총급여를 알려 주면 카드 공제와 환급을 미리 봐요</small></span>${ic('right', 's')}</button>
    <button class="li" data-act="tax-biz-go">${ic('brief')}<span class="t">개인사업자 · 부가세·종소세<small>사업용 카드·통장을 고르면 자동으로 계산해요</small></span>${ic('right', 's')}</button></div>`);
}
/* 카드 찍기 → 맞는 상품 하나 → "이 카드" */
let CSHOT = null;
function sheetCardShot() {
  CSHOT = null;
  openSheet(`<h3 id="sheetTitle">카드 추가</h3>
    <label class="fx-cam"><input type="file" id="csFile" accept="image/*" capture="environment" hidden><span class="vf"><i class="c1"></i><i class="c2"></i><i class="c3"></i><i class="c4"></i>${ic('camera')}<b>카드 앞면 찍기</b></span></label>
    <div id="csOut"></div>
    <p class="fx-nonum">${ic('card', 's')} 번호는 안 읽어요. 숫자는 이 폰에서 검게 가린 뒤 이름·디자인만 보내요.</p>
    <button class="fx-alt" data-act="acc-new" data-kind="card"><span>목록에서 고르기</span>${ic('right', 's')}</button>`);
  $('#csFile').addEventListener('change', async (ev) => {
    const f = ev.target.files?.[0]; ev.target.value = ''; if (!f) return;
    const out = $('#csOut'); out.innerHTML = waitHTML('mask', '카드번호를 이 폰에서 가리는 중이에요…', 'csMsg');
    const j = await cardIdentify(f, (t) => { const m = $('#csMsg'); if (m) { m.textContent = t; const w = m.closest('.bzwait'); if (w) { if (/알아보는/.test(t)) waitKind(w, 'find'); else if (!/가리는/.test(t)) w.replaceWith(m); } } });
    if (!j || (!j.id && !j.name)) return;
    const cc = j.id ? GGBCards.byId(j.id) : null; CSHOT = j;
    const sub = cc ? [cc.prev ? `전월 ${manOf(cc.prev)}` : cc.prev === 0 ? '실적 조건 없음' : '', cc.b.slice(0, 2).map((x) => x.label).join(' · ')].filter(Boolean).join(' · ') : '혜택·실적·한도는 버저가 찾아 채워요';
    out.innerHTML = `<div class="fx-match">${cardArt(cc || j)}<span class="n"><b>${esc(cc ? `${cc.issuer} ${cc.name}` : `${j.issuer} ${j.name}`)}</b><small>${esc(sub)}</small></span><span class="ok">${ic('check', 's')}</span></div>
      ${j.conf && j.conf < 0.6 ? '<p class="small muted" style="margin:8px 4px 0">확실하지 않아요. 맞는지 봐 주세요.</p>' : ''}
      <button class="btn primary block" style="margin-top:14px" data-act="card-ok">${ic('check', 's')} 이 카드</button>`;
  });
}
/* DSR(12-24 되살림): 세전 소득 중 1년 원리금이 차지하는 비율. 내 대출만(우리 대출은 우리 탭). 소득을 모르면 숫자 대신 물음 */
function dsrRow(loans) {
  if (!loans.length) return '';
  const r = GGBCore.dsrOf(loans, S.tax.gross);
  return `<button class="fx-r" data-act="${r.pct == null ? 'gross-edit' : 'dsr'}"><span class="t">${ic('loan', 's')}</span><span class="n"><b>대출 갚는 비율 DSR</b><small>${r.pct == null ? '총급여를 알려 주면 계산해요' : `1년에 ${manOf(r.pay)} 갚아요`}</small></span>${r.pct == null ? ic('right', 's') : `<em>약 ${Math.round(r.pct)}%</em>`}</button>`;
}
function sheetDsr() {
  const loans = (S.loans || []).filter((l) => !l.done && !(couple() && l.owner === 'us')), r = GGBCore.dsrOf(loans, S.tax.gross), R = GGBTax.RULES.dsr; if (r.pct == null) return;
  const us = couple() && (S.loans || []).some((l) => !l.done && l.owner === 'us'), bullet = loans.some((l) => l.method === 'bullet');
  openSheet(`<h3 id="sheetTitle">대출 갚는 비율 DSR</h3>
    <section class="bbig"><p class="cap">세전 소득에서 1년 원리금이 차지하는 몫</p><p class="n num">약 ${Math.round(r.pct)}%</p></section>
    <dl class="why">${loans.map((l) => `<dt>${esc(l.name)}${l.method === 'bullet' ? ' <small>이자만</small>' : ''}</dt><dd>${won(GGBCore.loanYear(l))}</dd>`).join('')}<dt>1년 원리금</dt><dd>${won(r.pay)}</dd><dt>올해 총급여(세전)</dt><dd>${won(S.tax.gross)}</dd></dl>
    <p class="small muted" style="margin:14px 2px 0">대출 심사 기준은 은행 ${R.limits.bank * 100}%, 비은행 ${R.limits.nonBank * 100}%예요.${r.total <= R.appliesWhenTotalLoansOver ? ' 총대출이 1억 원 이하면 보통 적용하지 않아요.' : ''}${bullet ? ' 만기에 한 번에 갚는 대출은 이자만 셌는데, 심사에서는 원금도 나눠 세는 경우가 있어요.' : ''}${us ? ` ${esc(usName())} 대출은 뺐어요.` : ''} ${esc(R.disclaimer)} 기준일 ${R.asOf}.</p>
    <button class="btn block" data-act="gross-edit" style="margin-top:14px">총급여 고치기</button>`);
}
let LF = null;
function sheetLoan(id, draft) {
  const L = id ? { ...S.loans.find((l) => l.id === id) } : { id: 'l_' + uid().slice(0, 8), name: '', kind: 'mortgage', bal: 0, rate: 0, months: 360, method: 'annuity', day: 25, owner: 'me', share: 'private', acc: accForKind('bank')?.id || '', _new: true, ...(draft || {}) };
  if (!L.name) L.name = LOAN_KIND[L.kind] || '대출';
  LF = L;
  const r = L.bal && L.months && !L.done ? loanRow(L) : null, T = L.bal && L.months ? loanTotals(L) : null;
  openSheet(`<h3 id="sheetTitle">${L._new ? '대출 등록' : esc(L.name)}</h3>
    <label class="field"><span>이름</span><input class="input" id="lName" value="${esc(L.name)}" maxlength="20"></label>
    <div class="chips" style="margin-bottom:12px">${Object.entries(LOAN_KIND).map(([k, l]) => `<button class="chip" data-lkind="${k}" aria-pressed="${L.kind === k}">${l}</button>`).join('')}</div>
    <div class="row" style="gap:10px"><label class="field grow"><span>남은 원금</span><input class="input" id="lBal" inputmode="numeric" value="${L.bal ? L.bal.toLocaleString('ko-KR') : ''}" placeholder="예: 3억"></label>
    <label class="field" style="width:96px"><span>금리 %</span><input class="input" id="lRate" inputmode="decimal" value="${L.rate || ''}" placeholder="4.1"></label></div>
    <div class="row" style="gap:10px"><label class="field grow"><span>남은 기간(개월)</span><input class="input" id="lMonths" inputmode="numeric" value="${L.months || ''}"></label>
    <label class="field" style="width:96px"><span>상환일</span><input class="input" id="lDay" inputmode="numeric" value="${L.day || 25}"></label></div>
    <div class="seg" role="group" aria-label="상환 방식" style="margin-bottom:12px">${Object.entries(LOAN_METHOD).map(([k, l]) => `<button data-lmethod="${k}" aria-pressed="${L.method === k}">${l}</button>`).join('')}</div>
    ${couple() ? `<p class="small muted" style="margin:4px 2px 6px">누구의 대출인가요? 공개 범위도 함께 정해요.</p>
    <div class="seg" role="group" aria-label="소유" style="margin-bottom:8px">${[['me', '나'], ['us', usName()]].map(([k, l]) => `<button data-lowner="${k}" aria-pressed="${L.owner === k}">${l}</button>`).join('')}</div>
    <div class="seg" role="group" aria-label="공개 범위" style="margin-bottom:12px">${[['private', '나만'], ['amount', '금액만'], ['full', '공유']].map(([k, l]) => `<button data-lshare="${k}" aria-pressed="${L.share === k}">${l}</button>`).join('')}</div>` : ''}
    ${r ? `<div class="sum"><div><span>다음 달 납입</span><b class="num">${won(r.pay)}</b></div><div><span>이자</span><b class="num">${won(r.int)}</b></div><div><span>원금</span><b class="num">${won(r.prin)}</b></div></div>
      <p class="small muted" style="margin:8px 2px 0">완납까지 ${T.months}개월 · 남은 이자 합계 ${wonK(T.int)}. 이자는 고정 지출로, 원금은 빚이 줄어든 것으로 기록돼요.</p>
      ${(() => { const H = GGBTax.RULES.housingLoans; if (!H) return ''; if (L.kind === 'mortgage') { const m = H.mortgageInterestDeduction; return `<p class="small muted" style="margin:6px 2px 0">세금: 요건이 맞으면 주담대 이자는 연 최대 ${wonK(m.limits[0].limit)}까지 소득공제돼요 (기준시가 6억 이하, 무주택·1주택 세대주 등). <b>확인 필요</b></p>`; } if (L.kind === 'jeonse') { const j = H.leaseLoanRepaymentDeduction; return `<p class="small muted" style="margin:6px 2px 0">세금: 요건이 맞으면 전세대출 원리금 상환액의 ${j.rate * 100}%를 연 ${wonK(j.limit)}까지 소득공제받아요 (주택청약 공제와 합산). <b>확인 필요</b></p>`; } return ''; })()}
      <h2 style="margin-top:20px">중도상환 해 보면</h2>
      <div class="row" style="gap:8px"><input class="input grow" id="pAmt" inputmode="numeric" placeholder="갚을 금액 예: 3000만"><input class="input" id="pFee" inputmode="decimal" placeholder="수수료 %" style="width:96px"></div>
      <div class="row" style="gap:8px;margin-top:8px"><button class="btn grow" data-act="loan-prepay" data-pmode="term">기간 줄이기</button><button class="btn grow" data-act="loan-prepay" data-pmode="pay">월 납입 줄이기</button></div>
      <div id="pOut"></div>
      <h2 style="margin-top:20px">대환 비교</h2>
      <div class="row" style="gap:8px"><input class="input grow" id="rRate" inputmode="decimal" placeholder="새 금리 %"><input class="input grow" id="rFee" inputmode="numeric" placeholder="비용 합계(원)"><button class="btn" data-act="loan-refi">비교</button></div>
      <div id="rOut"></div>` : ''}
    ${L.done ? '' : `<button class="btn primary block" data-act="loan-save" style="margin-top:20px">${L._new ? '등록' : '저장'}</button>`}
    ${L._new ? '' : `<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px"><button class="btn" data-act="loan-done">${L.done ? '아직 갚는 중이에요' : '다 갚았어요'}</button><button class="btn" data-act="loan-del">${ic('trash', 's')}삭제</button></div>`}
    <p class="small muted" style="margin:12px 2px 0">계산은 이 폰 안에서만 해요. 상품 추천이나 제휴는 없어요.</p>`);
}
function readLoan() {
  const amt = (id) => { const v = GGBCore.parseAmount($(id)?.value || ''); return v ? v.amt : 0; };
  LF.name = $('#lName').value.trim() || LOAN_KIND[LF.kind]; LF.bal = amt('#lBal'); LF.rate = parseFloat($('#lRate').value) || 0;
  LF.months = parseInt($('#lMonths').value, 10) || 0; LF.day = Math.min(31, Math.max(1, parseInt($('#lDay').value, 10) || 25));
}

/* ───── 오늘의 답 (홈 = 살아 있는 답 하나 + 입력창 하나) ───── */
// 월급날 기준을 골랐을 때만 월급날, 아니면 0(달력 달). 월급날을 알아도 고르기 전엔 1일 기준(12-25 사용자)
const payBase = () => (S.monthBase === 'pay' && S.payday) || 0;
function period(ref = today()) {
  const pd = payBase() ? { day: S.payday, shift: S.paydayShift !== false, salary: myTx().filter((t) => t.t === 'in' && t.cat === 'salary').map((t) => t.date) } : null;
  return GGBLedger.periodOf(ref, pd, GGBCore.payPeriod);
}
// 첫 화면 큰 숫자와 같은 범위(내 기록 + 우리 몫)로 기간 쓴 돈. '지난달'도 같은 기간 규칙(월급날이면 지난 월급날부터)으로
function spentIn(start, end) { const inP = (t) => t.date >= start && t.date <= end; return [...myTx().filter(inP), ...(couple() ? pTx().filter((t) => t.forUs && inP(t)) : [])].reduce((a, t) => a + spendVal(t), 0); }
function monthPlan(ref = today()) {
  const P = period(ref), ym = ymOf(ref), start = P.start, end = P.end;
  const daysIn = diffDays(start, end) + 1;
  const daysLeft = diffDays(ref, end) + 1;
  const inP = (t) => t.date >= start && t.date <= end;
  const pool = [...myTx().filter(inP), ...(couple() ? pTx().filter((t) => t.forUs && inP(t)) : [])];
  // 매달 나가게 등록한 이체(적금 등)는 나가기 전에도 나간 뒤에도 남은 돈에서 빠진다(전엔 나가는 순간 남은 돈이 늘었음). 내 카드값·지역화폐·현금으로 옮긴 건 거기서 쓸 때 세므로 안 뺌
  const setAside = (t) => (t.t === 'xfer' && !['card', 'local', 'cash', 'pay'].includes(acc(t.to)?.kind) && !GGBLedger.RE.CARD_BILL.test(t.merchant || '') ? t.amt : 0);
  let before = 0, todayS = 0, futureFix = 0, futureSpend = 0, paid = 0, moved = 0; // futureSpend = 앞으로 나갈 돈 중 '쓴 돈'이 될 것(이체·원금 빼고)
  // 쓴 돈 = 지출만. 원금 상환은 쓴 돈이 아니지만 남은 돈에서는 빠짐(paid)
  for (const t of pool) { const v = spendVal(t), r = t.t === 'repay' ? t.amt : t.recurId && !t.partner ? setAside(t) : 0; if (t.date <= ref) { if (t.t === 'repay') paid += r; else moved += r; if (t.date < ref) before += v; else todayS += v; } else { futureFix += Math.max(0, v) + r; futureSpend += Math.max(0, v); } }
  for (const r of (S.recur || []).filter((r) => !r.off && r.tpl.t !== 'in')) {
    for (const d of GGBCore.dueDates(r.rule, r.last, end)) if (d > ref) { const v = Math.max(0, spendVal(r.tpl)); futureFix += v || (r.tpl.t === 'repay' ? r.tpl.amt : setAside(r.tpl)); futureSpend += v; }
  }
  for (const L of (S.loans || []).filter((l) => !l.done && l.bal > 0)) { const nd = loanNext(L); if (nd > ref && nd <= end) { const w = loanRow(L); futureFix += w.pay; futureSpend += w.int; } }
  const base = S.budget ? 0 : baseline(ym), M = S.budget || base, save = S.saveMonthly || 0;
  const free = M - before - paid - moved - futureFix - save;
  const perDay = free / daysLeft;
  const leftToday = perDay - todayS;
  const tomorrow = daysLeft > 1 ? (free - todayS) / (daysLeft - 1) : 0;
  return { ym, start, end, next: P.next, M, before, paid, moved, todayS, futureFix, futureSpend, save, free, perDay, leftToday, tomorrow, daysLeft, daysIn, spent: before + todayS, base: base > 0 };
}
/* 기준선: 예산을 안 정했어도 석 달 넘게 쌓이면 지난 석 달 평균 쓴 돈으로 '남은 돈'을 보여 줌(정할 필요 없음, 설정에서 정하면 그걸로) */
function baseline(ym) {
  if (S.baselineOff) return 0;
  const k = ym + ':' + S.txs.length; if (baseline.k === k) return baseline.v;
  const tx = myTx(), first = tx.reduce((a, t) => (!a || t.date < a ? t.date : a), '');
  let v = 0;
  if (first && first <= ymShift(ym, -3) + '-05') { const ms = [1, 2, 3].map((i) => inMonth(tx, ymShift(ym, -i)).reduce((a, t) => a + spendVal(t), 0)); const whole = [1, 2, 3].every((i) => { const m = ymShift(ym, -i), P = GGBLedger.calPeriod(m + '-01'); return !GGBLedger.hasHole(inMonth(tx, m).map((t) => t.date), P.start, P.end); }); // 기록이 끊긴 달이 있으면 평균을 기준으로 삼지 않음
    if (whole && ms.every((x) => x > 0)) v = Math.round(ms.reduce((a, b) => a + b, 0) / 3 / 1e4) * 1e4; }
  baseline.k = k; baseline.v = v; return v;
}
// 넘었을 때 길 한 줄: 판정 대신 방법 하나
function overPath(short, p) {
  const by = {};
  for (const t of inMonth(myTx(), p.ym)) { if (t.t !== 'spend' || t.recurId || t.loanId || G_FIX.has(t.cat)) continue; const c = t.cat; (by[c] ||= { sum: 0, n: 0 }); by[c].sum += t.amt; by[c].n++; }
  const pick = Object.entries(by).filter(([c]) => G_JOY.has(c) || c === 'food').sort((a, b) => b[1].sum - a[1].sum)[0];
  if (!pick) return `남은 날 ${wonK(short)} 덜 쓰면 맞춰져요`;
  const name = cat(pick[0]).name.split('·')[0], avg = pick[1].sum / pick[1].n, n = Math.ceil(short / Math.max(1, avg));
  return n <= 4 ? `${name} ${n === 1 ? '한' : n === 2 ? '두' : n === 3 ? '세' : '네'} 번 줄이면 맞춰져요` : `${name}에서 ${wonK(short)} 줄이면 맞춰져요`;
}
// 홈 보조 두 줄: 방금 / 곧 나갈 것
function homeLines(lead) {
  const since = Date.now() - 864e5;
  const recent = S.txs.filter((t) => !t.deleted && (t.status === 'confirmed' || t.status === 'inbox') && (t.created || 0) >= since && SPENDS.has(t.t)).sort((a, b) => (b.created || 0) - (a.created || 0))[0];
  const T = today(), until = addDays(T, 7), up = [];
  for (const r of (S.recur || []).filter((r) => !r.off && r.tpl.t !== 'in')) { const d = GGBCore.occurrenceAfter(r.rule, r.last); if (d > T && d <= until) up.push({ d, name: r.tpl.merchant || '고정 지출', amt: r.tpl.amt }); }
  for (const L of (S.loans || []).filter((l) => !l.done && l.bal > 0)) { const d = loanNext(L); if (d > T && d <= until) up.push({ d, name: L.name, amt: loanRow(L).pay }); }
  for (const t of myTx().filter((t) => t.date > T && t.date <= until && SPENDS.has(t.t))) up.push({ d: t.date, name: t.merchant || '예정 지출', amt: t.amt });
  const big = up.sort((a, b) => b.amt - a.amt)[0];
  return {
    recent: recent ? `<button class="sub" data-act="todo">방금: ${esc(recent.merchant || TYPE[recent.t].l)} ${won(recent.amt)} ${recent.status === 'confirmed' ? '✓' : '· 확인 전'}</button>` : '',
    next: big ? `${diffDays(T, big.d)}일 뒤 ${esc(big.name)} ${wonK(big.amt)}` : esc(lead),
  };
}
function completeness() {
  const r = GGBCore.completenessCheck({ today: today(), txs: S.txs.filter((t) => !t.deleted), recur: S.recur, loans: S.loans, accs: S.accs.map((a) => ({ id: a.id, name: a.name, realBal: a.balPrev && !a.archived ? balOff(a) : null })), quietOk: S.quietOk || {} });
  // '나중에'·'안 나갔어요'로 답한 건 그 날까지 다시 안 셈(전엔 답해도 남아서 버저 배지 1이 안 사라졌음, 사용자 12-21)
  const z = S.snz || {}, T = today(), items = r.items.filter((i) => !(z[snzKey(i)] >= T));
  return { missing: items.length, items };
}
/* '나중에'(27-01-02 사용자 "당장 안 하고 킵하고 나중에 다시"): 말풍선은 더 안 묻고, 장부 맨 위 '나중에 볼 거 N'에 남아 아무 때나 다시 답한다.
   답한 게 아니므로 확인할 거 셈(completeness)에서는 빼지 않는다. 세금 소식(taxq)은 알려 주기만 해서 '나중에'가 없다 */
function laterKeys(i) {
  if (i.kind === 'taxq') return [];
  if (i.kind === 'inboxg') return i.ids.map((id) => 'inbox:' + id);
  if (i.kind === 'owedold') return i.ids.map((id) => 'owedold:' + id);
  return [[i.kind, i.id || i.k || i.g?.key || '', i.kind === 'cashq' ? S.payWait?.at || '' : i.kind === 'apk' ? S.apkLatest?.n || '' : i.date || ''].filter(Boolean).join(':')];
}
const isLater = (i) => { const k = laterKeys(i); return !!k.length && k.every((x) => S.later?.[x]); };
const laterItems = () => (Object.keys(S.later || {}).length ? askItems(UI.askSplit).filter((i) => isLater(i) && deckCard(i)) : []);
function keepLater(i) {
  const m = (S.later ||= {}), old = Date.now() - 400 * 864e5; for (const k in m) if (m[k] < old) delete m[k];
  if (i.kind === 'pocket' && !isLater(i)) S.pocketDay = { d: today(), n: (S.pocketDay?.d === today() ? S.pocketDay.n : 0) + 1 }; // 하루 2장에 넣어 셈(미루자마자 다음 가게를 묻지 않게)
  for (const k of laterKeys(i)) m[k] = Date.now();
}
const laterCap = (kind, n) => { let c = 0; return (x) => isLater(kind === 'radar' || kind === 'loanq' ? { kind, g: x } : { kind, id: x.id, k: x.k }) || c++ < n; }; // 몇 장까지만 묻는 질문: 미뤄 둔 것이 새 질문 자리를 막지 않게
const snzKey = (i) => `${i.kind}:${i.id || ''}:${i.date || ''}`;
function snooze(i, days) { const z = (S.snz ||= {}), T = today(); for (const k in z) if (z[k] < T) delete z[k]; z[snzKey(i)] = days >= 3650 ? '9999-12-31' : addDays(T, days); }
function todayAnswer() {
  const T = today(), p = monthPlan(T), d = +T.slice(8);
  if (!p.M) return { kind: 'ask' };
  const left = p.free - p.todayS;
  const ratio = Math.max(0, Math.min(1, left / Math.max(1, p.M - p.save)));
  const pd = payBase() ? diffDays(T, p.next) : 0;
  const lead = payBase() ? (p.start === T ? '오늘 월급날이에요' : `월급날까지 ${pd}일`) : `이번 달 ${p.daysLeft - 1 ? p.daysLeft - 1 + '일 남음' : '오늘이 마지막 날'}`;
  if (couple() && p.daysLeft <= 3) {
    const st = settlement(p.ym);
    if (st.diff && Math.abs(st.diff) <= 5000) return { kind: 'settle', q: `${+p.ym.slice(5)}월 정산`, title: '퉁쳐도 돼요', line: `차이가 ${won(Math.abs(st.diff))}뿐이에요`, ratio, pose: 'sleep', p };
    if (st.diff) return { kind: 'settle', q: `${+p.ym.slice(5)}월 정산`, big: wonK(Math.abs(st.diff)), exact: won(Math.abs(st.diff)), line: st.diff > 0 ? `${pName()}님이 나에게 보내면 맞아요` : `내가 ${pName()}님에게 보내면 맞아요`, ratio, pose: 'default', p, act: 'settle-now' };
  }
  if (left < 0) return { kind: 'over', q: '이번 달 남은 돈', big: '−' + wonK(-left), exact: '−' + won(-left), line: lead, path: overPath(-left, p), ratio: 0, pose: 'blank', p, neg: true };
  return { kind: 'left', q: '이번 달 남은 돈', big: wonK(left), exact: won(left), line: lead, ratio, pose: 'default', p };
}
function missed() {
  const out = [];
  const n = inboxTx().length; if (n) out.push(`<button class="miss" data-act="todo">확인할 거 ${n}건</button>`);
  for (const g of cumGaps()) out.push(`<button class="miss" data-act="cum-shot" data-cumacc="${g.id}">${esc(g.name)} 약 ${wonK(g.gap)} 빠졌어요 · 이용내역 캡처 한 장</button>`);
  for (const L of (S.loans || []).filter((l) => !l.done)) { const dd = diffDays(today(), loanNext(L)); if (dd >= 0 && dd <= 3) out.push(`<button class="miss" data-loan="${L.id}">${esc(L.name)} 상환 ${dd ? 'D-' + dd : '오늘'} · ${wonK(loanRow(L).pay)}</button>`); }
  const due = S.wish.filter((w) => !w.state && Date.now() - w.added >= 864e5).length; if (due) out.push(`<button class="miss" data-act="wish">장바구니 ${due}개 결정할 때</button>`);
  const known = new Set([...(S.radarSeen || []), ...(S.recur || []).filter((r) => !r.off).map((r) => (r.tpl.merchant || '').replace(/\s+/g, '').toLowerCase())]);
  if (GGBCore.radar(myTx(), today(), known).length) out.push(`<button class="miss" data-tab="home">새 고정 지출 발견</button>`);
  return out.slice(0, 3);
}
const numHTML = (str) => esc(str).replace(/\s?원$/, '<small>원</small>');
function rollHTML(str, animate) { return animate ? numHTML(str).replace(/<small>.*<\/small>|./g, (c, i) => (c.startsWith('<') ? c : `<span class="d" style="animation-delay:${Math.min(i, 8) * 18}ms">${c === ' ' ? '&nbsp;' : c}</span>`)) : numHTML(str); }
function answerHero() {
  const a = todayAnswer();
  if (a.kind === 'ask') return `<section class="tide-a ask-first">
    <p class="q">하나만 물어볼게요</p>
    <h1 class="title">한 달에 얼마로<br>살고 싶어요?</h1>
    <label class="bigin"><input id="mIn" inputmode="numeric" placeholder="200" aria-label="한 달 예산 (만 원)"><span>만 원</span></label>
    <p class="lead">나머지는 버저가 알아서 맞춰요.</p>
    <button class="cta" data-act="monthly-save">시작</button>
  </section>`;
  const shown = UI.exact && a.exact ? a.exact : a.big;
  const changed = UI.lastBig && UI.lastBig !== shown && !a.title;
  const prev = UI.flashPrev && Date.now() - UI.flashAt < 8000 ? UI.flashPrev : '';
  UI.lastBig = shown;
  const cc = completeness();
  const nMonth = myTx().filter((t) => ymOf(t.date) === ymOf(today())).length;
  const status = cc.missing ? `<button class="status todo" data-say="뭐 놓친 거 없어?">확인할 거 ${cc.missing}건</button>` : `<p class="status">이번 달 ${nMonth}건, 다 들어왔어요 ✓</p>`;
  return `<section class="tide-a ${cc.missing && !a.title ? 'approx' : ''}" aria-live="polite">
    ${status}
    <p class="q">${esc(a.q)}</p>
    ${a.title ? `<h1 class="title">${esc(a.title)}</h1>` : `<button class="n num ${a.neg ? 'over' : ''}" style="--len:${shown.replace(/\s|원/g, '').length + (cc.missing ? 1 : 0)}" data-act="exact" aria-label="${esc(a.exact || shown)}">${cc.missing ? '<span class="about">약 </span>' : ''}${rollHTML(shown, changed)}</button>`}
    ${(() => { const hl = homeLines(a.line); return `<p class="lead">${prev && !a.neg ? `<s>${esc(prev)}</s>에서 줄었어요` : a.kind === 'left' || a.neg ? hl.next : esc(a.line)}</p>${a.path ? `<p class="path">${esc(a.path)}</p>` : ''}`; })()}
    ${a.act ? `<button class="link" data-act="${a.act}">정산하기</button>` : ''}
  </section>`;
}
function buyAnswer(amt, what) {
  const p = monthPlan(), e = taxEst(), loc = S.accs.find((a) => a.kind === 'local');
  const left = p.free - p.todayS, after = left - amt, day = Math.floor(Math.max(0, after) / Math.max(1, p.daysLeft) / 100) * 100;
  // 사라 마라 하지 않는다: 사면 남은 돈이 얼마가 되는지만
  const head = !p.M ? '한 달 예산을 알려 주면, 사고 나서 얼마 남는지 알려 드려요.' : after >= 0 ? `사면 이번 달 남은 돈이 ${wonK(after)}이 돼요.` : `사면 이번 달 ${p.base ? '석 달 평균' : '예산'}보다 ${wonK(-after)} 많아져요.`;
  const sub = !p.M ? '' : `지금은 ${left >= 0 ? `${wonK(left)} 남았어요` : `${wonK(-left)} 많아요`}${after >= 0 ? `. 사면 남은 ${p.daysLeft}일 동안 하루 ${wonK(day)}꼴이에요` : ''}.`;
  const pay = GGBTax.payAdvice(e, !!loc);
  return `<p><b>${esc(head)}</b></p>${sub ? `<p class="small">${esc(sub)}</p>` : ''}<p class="small muted">${esc(pay)}</p>
    <div class="act"><button class="btn" data-act="wish-quick" data-wname="${esc(what || '')}" data-wamt="${amt}">${ic('clock', 's')}장바구니에 담기</button></div>`;
}
function okAnswer() {
  const p = monthPlan(), left = p.free - p.todayS, el = p.daysIn - p.daysLeft + 1, lines = [];
  // 월말 예상: 고정 지출은 한 번만 세고 나머지만 날수로 늘린다. 첫 일주일은 날수가 적어 예상하지 않음
  const T = today(), inP = (t) => t.date >= p.start && t.date <= T;
  const pool = [...myTx().filter(inP), ...(couple() ? pTx().filter((t) => t.forUs && inP(t)) : [])];
  const proj = GGBLedger.projectSpend(pool.map((t) => ({ v: spendVal(t), fix: !!(t.recurId || t.loanId || t.installment || G_FIX.has(t.cat)) })), el, p.daysIn, p.futureSpend);
  const lim = p.base ? '지난 석 달 평균' : '예산', later = p.futureFix + p.save;
  const head = !p.M ? `지금까지 ${won(p.spent)} 썼어요.` : left >= 0 ? `${lim}까지 ${won(left)} 남았어요.` : p.spent > p.M ? `${lim}보다 ${won(p.spent - p.M)} 더 썼어요.` : `나갈 돈까지 치면 ${lim}보다 ${won(-left)} 많아요.`;
  if (p.M) lines.push(`지금까지 ${won(p.spent)} 썼어요.`);
  if (p.M && p.moved) lines.push(`매달 옮기는 돈 ${won(p.moved)}도 뺐어요.`);
  if (p.M && later) lines.push(`${md(p.end)}까지 나갈 돈${p.save ? '과 저축' : ''} ${won(later)}은 미리 뺐어요.`);
  if (proj != null) lines.push(`이 속도면 ${md(p.end)}까지 약 ${wonK(proj)} 쓰게 돼요.`);
  const pp = period(addDays(p.start, -1)), prevT = spentIn(pp.start, pp.end); // 첫 화면과 같은 기간 규칙
  if (prevT) lines.push(`${calMonth(pp) ? '지난달은' : `지난 ${md(pp.start)}~${md(pp.end)}은`} ${won(prevT)} 썼어요.`);
  for (const g of S.goals.filter((g) => !g.deleted && g.target).slice(0, 2)) lines.push(`${g.name} ${Math.round(((g.saved || 0) / g.target) * 100)}% 모았어요.`);
  if (couple() && settleReady()) { const st = settlement(ymOf(T)); lines.push(st.diff ? `정산은 ${won(Math.abs(st.diff))} 차이 나요.` : '정산은 딱 맞아요.'); }
  return `<p><b>${head}</b></p><ul class="brief">${lines.map((x) => `<li>${esc(x)}</li>`).join('')}</ul><p class="small muted">적힌 기록 기준이에요.</p>`;
}

/* ───── 버저 (첫 화면: 말하면 기록·세무·카드·비서) ───── */
const BADGER_EX = ['점심 12000 카드', '연말정산 얼마나 받을까?', '이번 달 카페 얼마 썼어?'];
const mascot = (k = 'default', cls = '') => `<span class="mascot ${cls}">${(window.BADGER || {})[k] || ''}</span>`;
function taxCtx(year = +today().slice(0, 4)) { // 연말정산 이야기는 stlYear(), 지금 결제에 대한 말은 올해
  return { year, gross: S.tax.gross || 0, children: S.tax.children || 0, usage: GGBTax.usage(myTx(), S.accs, year) };
}
function taxEst(year) { const c = taxCtx(year); return c.gross && GGBTax.RULES.year === c.year ? GGBTax.estimate(c.usage, c.gross, c.children) : null; }
function accForKind(kind, forUs) {
  const mine = liveAccs().filter((a) => a.kind === kind);
  return (forUs && mine.find((a) => a.owner === 'us')) || mine.find((a) => a.owner !== 'us') || mine[0];
}
/* 사람이 적은 한 줄들. 외화("라멘 1,200엔")는 숫자를 원으로 읽지 않고 기준 환율 '약' 원화 + fx로 */
function handNL(q, opt = {}) {
  const o = { today: today(), accs: S.accs, ...opt }, lines = String(q).split('\n').map((l) => l.trim()).filter(Boolean);
  const fx = lines.map((l) => /\d\s*(?:만|천)?\s*원/.test(l) ? null : SmsParser.findFx(l));
  if (!fx.some((f) => f && f.krw)) return GGBCore.parseNL(q, o);
  return lines.flatMap((l, i) => { const f = fx[i]; if (!f || !f.krw) return GGBCore.parseNL(l, o);
    return GGBCore.parseNL(l.replace(f.src, ` ${f.krw}원 `).replace(/\s+/g, ' '), o).map((d) => d.ok && d.amt === f.krw ? { ...d, fx: { cur: f.cur, amt: f.amt, rate: f.rate } } : d); });
}
function draftToTx(r) {
  let a = r.acc ? acc(r.acc) : r.payKind === 'pay' ? acc(storedAcc(GGBLedger.stored(r.payName) || { kind: 'pay', name: r.payName })) : r.payKind ? accForKind(r.payKind, r.forUs) : null;
  if (!a && r.t === 'in') a = accForKind('bank');
  if (!a) a = acc(S.lastAcc) || accForKind('card') || S.accs[0];
  const t = { id: uid(), t: r.t, amt: r.amt, date: r.date, time: r.date === today() ? nowHM() : '', merchant: r.merchant, memo: '', acc: a?.id || '', to: '', forUs: !!r.forUs, created: Date.now(), updated: Date.now(), src: 'badger', bonus: 0, ...(r.fx ? { fx: r.fx, memo: fxMemo(r.fx) } : {}) };
  if (r.t === 'charge' && a?.kind === 'pay') { t.t = 'xfer'; t.to = a.id; t.acc = accForKind('bank')?.id || ''; t.merchant = `${a.name} 충전`; t.cat = 'etc'; t.memo = TOPUP_MEMO; }
  else if (r.t === 'charge') { t.to = accForKind('local')?.id || ''; t.acc = accForKind('bank')?.id || t.acc; t.bonus = Math.round((t.amt * (acc(t.to)?.rate || 0)) / 100); t.merchant = t.merchant || `${acc(t.to)?.name || '지역화폐'} 충전`; t.cat = 'etc'; }
  if (r.off) t.memo = [t.memo, `${won(r.off)} 할인`].filter(Boolean).join(' · ');
  if (r.t === 'out' && r.to) { t.cat = 'send'; t.merchant = `${r.to}에게 보냄`; if (r.toPartner && couple()) t.memo = `${pName()}님에게 보냄`; }
  if (!t.cat) t.cat = guessCat(t.merchant, t.t);
  if (r.split > 2 || (r.split === 2 && !couple())) { const mine = Math.round(r.amt / r.split); t.memo = `${r.split}명 ${won(r.amt)} 중 내 몫`; t.amt = mine; t.forUs = false; t.splitOf = r.amt; }
  if (a?.kind === 'local') t.local = true;
  if (!r.forUs && t.t === 'spend') t.forUs = guessForUs(t.merchant, false);
  t.share = t.forUs ? 'full' : defaultShare(t.cat, t.acc);
  return t;
}
/* 읽은 줄 → 기록(txs) + 되풀이(recs). "넷플릭스 17000 매달 5일"은 그날부터 저절로 적히게 두고, 오늘 낸 것으로 치지 않는다 */
function nlTake(rs) {
  const recs = [], txs = [];
  for (const r of rs) {
    const t = draftToTx(r);
    if (r.repeat) {
      const tpl = { ...t, time: '' }; for (const k of ['id', 'created', 'updated', 'date', 'status', 'source']) delete tpl[k];
      const old = (S.recur || []).find((x) => !x.off && x.tpl.t === t.t && merKey(x.tpl.merchant) === merKey(t.merchant) && x.rule?.freq === r.repeat.freq);
      const R = old || { id: uid(), last: '', auto: false }; Object.assign(R, { rule: r.repeat, tpl, last: r.paid ? (t.date > (old?.last || '') ? t.date : old.last) : today() });
      if (!old) (S.recur ||= []).push(R); recs.push(R.id);
      if (!r.paid) continue;
      t.recurId = R.id; if (!S.txs.some((x) => x.id === `${R.id}_${t.date}`)) t.id = `${R.id}_${t.date}`;
    }
    txs.push(t);
  }
  return { txs, recs };
}
const recNext = (r) => GGBCore.occurrenceAfter(r.rule, r.last);
function nlLabel(txs, recs) {
  const r = recs.length === 1 && S.recur.find((x) => x.id === recs[0]), one = txs.length === 1 && txs[0], n = (t) => t.merchant || TYPE[t.t].l;
  if (r && txs.length <= 1) return `${n(r.tpl)} ${won(r.tpl.amt)}, ${ruleText(r.rule)}마다 적을게요${one ? '. 이번 것도 기록했어요' : `. 다음은 ${md(recNext(r))}`}`;
  if (recs.length) return `${txs.length ? `${txs.length}건 기록하고 ` : ''}되풀이 ${recs.length}건을 넣어 뒀어요`;
  if (one && one.date > today()) return `${n(one)} ${won(one.amt)}, ${md(one.date)} 나갈 돈으로 넣어 뒀어요`;
  return one ? `${n(one)} ${one.fx ? '약 ' : ''}${won(one.amt)} 기록했어요` : `${txs.length}건 기록했어요`;
}
// 기록하고 알림 한 줄. 되풀이·앞날은 무엇을 했는지가 먼저(다른 한마디에 가려지지 않게), 되돌리기는 되풀이까지
function nlSave(rs, source) {
  const was = JSON.stringify(S.recur || []), { txs, recs } = nlTake(rs); addToInbox(txs, source);
  const list = txs.map((t) => S.txs.find((x) => x.id === t.id)).filter(Boolean), label = nlLabel(list, recs);
  confirmMany(list, label, { first: !!recs.length || list.some((t) => t.date > today()), undo: recs.length ? () => { S.recur = JSON.parse(was); } : null });
  return { txs: list, recs };
}
function merchWord(q) {
  const w = q.replace(/이번\s*달|지난\s*달|저번\s*달|얼마(?:나)?|썼어|썼지|씀|나갔어|에서|에|\?/g, ' ').trim().split(/\s+/).filter((x) => x.length >= 2);
  const names = myTx().map((t) => (t.merchant || '').toLowerCase());
  return w.find((x) => names.some((n) => n.includes(x.toLowerCase()))) || '';
}
function classifyIntent(q) {
  const s = q.replace(/\s+/g, ' ');
  if (/사도\s*돼|살까|사고\s*싶|지를까|질러도|사면\s*(?:안|돼)/.test(s)) return GGBCore.parseAmount(s) ? 'buy' : 'buyask';
  if (FB_RE.test(s) && !GGBCore.parseAmount(s)) return 'feedback';
  if (/괜찮아|괜찮을까|어때\?*$|잘\s*하고|이대로/.test(s)) return 'ok';
  if (/누가\s*(?:누구|얼마)|누가\s*얼마/.test(s)) return 'settle';
  if (/놓친|할\s*일|뭐\s*없어/.test(s)) return 'todo';
  if (/오늘/.test(s) && /썼|씀|쓴\s*(?:돈|거|게)|나갔/.test(s) && !GGBCore.parseAmount(s)) return 'query'; // '오늘 얼마 썼어?'는 쓴 돈을 묻는 말
  if (/하루|오늘\s*얼마/.test(s) && !GGBCore.parseAmount(s)) return 'daily';
  if (/대출|주담대|전세\s*대출|마통|마이너스\s*통장|학자금|빚/.test(s) && /%|년|개월/.test(s) && GGBCore.parseLoan(s)?.bal) return 'loan';
  if (/대출|빚|주담대/.test(s) && /얼마|남았|언제|갚/.test(s)) return 'loanq';
  if (!/\?\s*$/.test(s) && GGBCore.parseRepeat(s) && GGBCore.parseAmount(s)) return 'record'; // "넷플릭스 구독 17000 매달 5일"
  if (/순자산|자산|재산/.test(s)) return 'worth';
  if (/공제|연말\s*정산|세금|13월|절세|환급|세무/.test(s)) return 'tax';
  if (/카드/.test(s) && /등록|추가|넣어|넣을|새로|발급|생겼|있어|있음|있는데|가지고|쓰고\s*있|바꿨|만들었|찍을게|사진/.test(s) && !/추천|뭘로|쓸까|골라|얼마/.test(s)) return 'cardreg';
  if (/카드\s*(?:추천|뭐|뭘|어떤|어느|쓸까|골라)|어떤\s*카드|무슨\s*카드|뭘로\s*(?:결제|계산|낼)|실적|혜택/.test(s)) return 'card';
  if (/얼마\s*(?:썼|씀|나갔|들었)|얼마야|합계|총\s*얼마/.test(s) && !GGBCore.parseAmount(s)) return 'query';
  if (/정산|얼마\s*보내|시소/.test(s) && !GGBCore.parseAmount(s)) return 'settle';
  if (/브리핑|요약|오늘\s*(?:어때|뭐)|구독|고정\s*지출/.test(s)) return 'brief';
  if (!GGBCore.parseAmount(s) && /이번\s*달|지난\s*달|저번\s*달|얼마/.test(s) && merchWord(s)) return 'query';
  if (GGBCore.parseAmount(s)) return 'record';
  return 'unknown';
}
/* 버저에게 말로 고치기·지우기(core parseEdit). 이미 있는 내 기록만, AI 없이 이 폰에서. 바꾼 건 대답의 '되돌리기'로 바로 되돌린다.
   하나로 좁혀지지 않으면 마음대로 고르지 않고 후보를 보여 준다 */
const ED_KEYS = ['amt', 'cat', 'merchant', 'date', 'acc', 'local', 'forUs', 'share', 'bonus', 'back', 'pg', 'catEdited', 'askName', 'nameImg', 'deleted'];
function editRead(q) {
  if (inLooksMsg(q)) return null;
  const txs = [...myTx(), ...inboxTx()], lb = S.chat.filter((x) => x.who === 'b').pop(), had = lb && Date.now() - lb.at < 30 * 6e4 ? lb.editId || (lb.ids?.length === 1 && lb.ids[0]) || '' : '';
  const newest = txs.reduce((a, t) => (!a || (t.created || 0) > (a.created || 0) ? t : a), null);
  const fresh = newest && newest.src !== 'import' && Date.now() - (newest.created || 0) < 10 * 6e4 && (!had || newest.created > lb.at) ? newest.id : '';
  const pd = !fresh && !had && $('#sheet.on .bsheet .inchat') ? askNow().it : null, pend = pd?.kind === 'inbox' ? pd.id : ''; // 대화창에서 묻고 있는 기록
  return GGBCore.parseEdit(q, { today: today(), txs, cats: S.cats.filter((c) => !c.into), accs: liveAccs(), lastId: fresh || had || pend });
}
function editSay(q, e) {
  $('#toast')?.classList.remove('on'); // 앞 기록의 '되돌리기'가 방금 고친 것까지 지우지 않게
  S.chat.push({ id: uid(), who: 'me', text: maskNums(q), at: Date.now() });
  const m = { id: uid(), who: 'b', kind: 'edit', at: Date.now(), op: e.op, field: e.field, value: e.value, why: e.why, pick: e.ids.slice(0, 4), more: e.ids.length > 4 };
  S.chat.push(m); if (S.chat.length > 80) S.chat = S.chat.slice(-80);
  if (!m.why && e.ids.length === 1) editDo(m, e.ids[0]); else { save(false); render(); }
  sheetBadger(); setTimeout(() => feel(m.done ? 'answer' : 'unknown'), 200);
}
function editDo(m, id) {
  const t = S.txs.find((x) => x.id === id && !x.deleted); if (!t || m.done) return;
  const was = {}; for (const k of ED_KEYS) was[k] = t[k] === undefined ? null : JSON.parse(JSON.stringify(t[k]));
  const k = merKey(t.merchant), f = m.field; let v = m.value, from = '', to = '', mk = '';
  if (m.op === 'del') t.deleted = true;
  else if (f === 'amt') { from = won(t.amt); t.amt = v; to = won(v); backFix(t); if (t.t === 'charge') t.bonus = Math.round((v * (acc(t.to)?.rate || 0)) / 100); }
  else if (f === 'date') { if (v > today()) v = today(); from = md(t.date); t.date = v; to = md(v); }
  else if (f === 'cat') {
    const kind = t.t === 'in' || t.t === 'refund' ? 'in' : 'out', c = S.cats.find((x) => v.includes(x.id) && x.kind === kind);
    if (!c || t.t === 'xfer' || t.t === 'charge') { m.why = 'kind'; save(false); return; }
    from = cat(t.cat).name; t.cat = c.id; to = c.name; mk = k; m.map = S.mmap[k] || ''; learnCat(t);
  } else if (f === 'merchant') { from = t.merchant || '이름 없음'; if (isPG(t.merchant)) t.pg = t.pg || t.merchant; t.merchant = v; to = v; delete t.askName; delete t.nameImg; if (!t.catEdited && ['etc', 'unk'].includes(t.cat)) t.cat = guessCat(v, t.t); }
  else if (f === 'forUs') { if (!couple() || !SPENDS.has(t.t)) { m.why = 'kind'; save(false); return; } from = t.forUs ? usName() + ' 돈' : '내 용돈'; t.forUs = v; if (v) t.share = 'full'; to = v ? usName() + ' 돈' : '내 용돈'; }
  else if (f === 'acc') { const a = liveAccs().find((x) => v.includes(x.id)); if (!a) return; from = acc(t.acc)?.name || '없음'; t.acc = a.id; if (a.kind === 'local') t.local = true; else delete t.local; to = a.name; }
  t.updated = Date.now();
  Object.assign(m, { done: true, editId: id, from, to, was, mk, stamp: t.updated, label: t.merchant || TYPE[t.t].l, same: m.op !== 'del' && from === to });
  save(); render();
}
function editUndo(m) {
  const t = S.txs.find((x) => x.id === m.editId); if (!t || !m.was || m.undone) return;
  if (t.updated !== m.stamp) { toast('그 뒤에 또 바뀌어서 여기서는 못 되돌려요'); return; }
  for (const k of ED_KEYS) if (m.was[k] === null) delete t[k]; else t[k] = m.was[k];
  if (m.mk) { if (m.map) S.mmap[m.mk] = m.map; else delete S.mmap[m.mk]; }
  t.updated = Date.now(); m.undone = true; delete m.was; save(); render(); sheetBadger();
}
const ro = (w) => (String(w || '').charCodeAt(String(w || '').length - 1) - 0xac00) % 28 === 8 ? '로' : josa(w, '으로', '로'); // '서울로'
function editReply(m) {
  const NAME = { amt: '금액', date: '날짜', cat: '카테고리', merchant: '이름', forUs: '누구 몫', acc: '결제 수단' }, t = m.editId && S.txs.find((x) => x.id === m.editId);
  if (m.undone) return `<p>되돌렸어요.</p>${t && !t.deleted ? recordCard(t) : ''}`;
  if (m.done) {
    const back = m.was && !m.same ? `<div class="act"><button class="btn" data-edundo="${m.id}">되돌리기</button></div>` : '';
    if (m.op === 'del') return `<p>${esc(m.label)} ${won(t?.amt || 0)}을 지웠어요.</p>${back}`;
    if (m.same) return `<p>이미 ${esc(m.to)}${ro(m.to)} 되어 있어요.</p>${t ? recordCard(t) : ''}`;
    return `<p>${NAME[m.field]}${josa(NAME[m.field], '을', '를')} ${esc(m.from)}에서 <b>${esc(m.to)}</b>${ro(m.to)} 고쳤어요.</p>${t && !t.deleted ? recordCard(t) : ''}${back}`;
  }
  const c = m.pick.map((id) => S.txs.find((x) => x.id === id && !x.deleted)).filter(Boolean);
  if (m.why === 'kind') return `<p>이 기록은 그렇게 바꿀 수 없어요.</p>${c[0] ? recordCard(c[0]) : ''}<p class="hint">기록을 누르면 직접 고칠 수 있어요</p>`;
  if (m.why === 'what') return `<p>무엇을 어떻게 고칠까요?</p><p class="small muted">"${esc(c[0]?.merchant || '김밥')} 5,500원으로 고쳐줘", "방금 거 식비야"처럼 말해 주세요.</p>${c.length === 1 ? recordCard(c[0]) : ''}`;
  if (m.why || !c.length) return `<p>${m.why === 'which' ? '어떤 기록이에요?' : '그런 기록을 못 찾았어요.'} 새로 적지는 않았어요.</p><p class="small muted">가게 이름이나 날짜, 금액을 같이 말해 주세요. 말로는 내가 적은 기록만 고칠 수 있어요.</p>`;
  return `<p>어느 기록을 ${m.op === 'del' ? '지울까요' : '고칠까요'}?</p><div class="chips">${c.map((t) => `<button class="chip" data-edpick="${m.id}" data-id="${t.id}">${md(t.date)} ${esc(t.merchant || cat(t.cat).name)} ${won(t.amt)}</button>`).join('')}</div>${m.more ? '<p class="small muted">여기 없으면 날짜나 금액도 같이 말해 주세요.</p>' : ''}`;
}
function badgerSay(q) {
  q = q.trim(); const cy = GGBCycle.say(q, today()); if (cy) { cySay(q, cy); return; }
  const ed = editRead(q); if (ed) { editSay(q, ed); return; }
  if (inLooksMsg(q) && !/\?\s*$/.test(q) && chatMsg(q)) return;
  q = maskNums(q); if (!q) return;
  S.chat.push({ id: uid(), who: 'me', text: q, at: Date.now() });
  const lastB = S.chat.filter((x) => x.who === 'b').pop();
  // 버저가 '어떤 카드예요?'라고 물은 바로 뒤의 짧은 말은 카드 이름 대답으로 (티키타카)
  const follow = lastB?.kind === 'cardreg' && Date.now() - lastB.at < 15 * 6e4 && !GGBCore.parseAmount(q) && classifyIntent(q) === 'unknown';
  let intent = follow ? 'cardreg' : classifyIntent(q);
  if (follow && STORED_SAY.test(q) && !/머니\s*카드|체크/.test(q)) { storedSay(q, lastB.accId || ''); return; }
  if (!follow && PAY_Q.test(q) && ['card', 'record', 'unknown'].includes(intent)) intent = 'pay';
  else if (intent === 'unknown' && SmsParser.findFx(q)?.krw) intent = 'record'; // "우동 800엔"
  const m = { id: uid(), who: 'b', kind: intent, at: Date.now(), q, ...(follow && lastB.accId ? { accId: lastB.accId } : {}) };
  if (intent === 'record') {
    const rs = handNL(q, { partnerWords: [pName(), '와이프', '아내', '남편', '신랑', '여보', '자기'].filter(Boolean) });
    const ok = rs.filter((r) => r.ok), bad = rs.filter((r) => !r.ok);
    const before = todayAnswer();
    m.ids = []; m.bad = bad.map((r) => r.raw);
    if (ok.length) {
      UI.flashPrev = before.big || ''; UI.flashAt = Date.now();
      S.chat.push(m); const { txs, recs } = nlSave(ok, 'badger');
      m.ids = txs.map((t) => t.id); if (recs.length) m.recs = recs;
      if (!bad.length) { save(false); if (sheet.classList.contains('on') && $('.bsheet')) sheetBadger(); return; }
    }
  }
  if (intent === 'pay') Object.assign(m, payAsk(q));
  if (intent === 'cardreg') { m.picks = cardRegPicks(q, m.accId ? acc(m.accId) : null); if (!CARD_LIST) cardListLoad().then(() => { m.picks = cardRegPicks(q); save(false); if ($('.bsheet')) sheetBadger(); }); }
  if (intent === 'loan') m.loan = GGBCore.parseLoan(q);
  if (intent === 'buy') { const a = GGBCore.parseAmount(q); m.amt = a.amt; m.what = (q.slice(0, a.start) + q.slice(a.end)).replace(/사도\s*돼\??|살까\??|사고\s*싶어|지를까\??|질러도\s*돼\??|이거|원|\?/g, ' ').replace(/\s+/g, ' ').trim(); }
  if (intent === 'query') {
    const A = GGBCore.parseAsk(q, today(), [pName()].filter(Boolean)), lastM = A.kind === 'last', P0 = period(), P = A.start ? A : lastM ? period(addDays(P0.start, -1)) : P0; // 말한 날이 없으면 첫 화면과 같은 기간·같은 범위(내 기록 + 우리 몫)
    const c = S.cats.filter((c) => c.name.split('·').some((w) => q.includes(w))).sort((a, b) => b.name.length - a.name.length)[0] || (/커피/.test(q) && S.cats.find((c) => c.id === 'cafe' && !c.into)) || null;
    const names = [...myTx(), ...(couple() ? pTx().filter((t) => t.forUs) : [])].map((t) => (t.merchant || '').toLowerCase());
    const mw = c ? '' : A.words.find((w) => names.some((n) => n.includes(w.toLowerCase()))) || '';
    const inP = (t) => t.date >= P.start && t.date <= (P.end < today() ? P.end : today());
    const all = [...myTx().filter(inP), ...(couple() ? pTx().filter((t) => t.forUs && inP(t)) : [])], arr = all.filter((t) => (!c || t.cat === c.id) && (!mw || (t.merchant || '').toLowerCase().includes(mw.toLowerCase()))), sum = (L) => L.reduce((a, t) => a + spendVal(t), 0);
    m.ym = ymOf(P.start); m.span = A.label || (calMonth(P) ? '' : lastM ? `${md(P.start)}~${md(P.end)}` : `${md(P.start)}부터`); m.cat = c?.id || ''; m.merch = mw; m.sum = sum(arr); m.n = arr.filter((t) => spendVal(t) > 0).length;
    if (!c && !mw && A.words[0]) { m.none = A.words[0]; } // 못 찾은 이름: 전체 금액을 그 가게 금액처럼 답하지 않게
  }
  if (intent !== 'unknown') { // 같은 질문을 또 누르면 예전 문답은 지우고 맨 아래 하나만 (쌓이지 않게)
    const meI = S.chat.length - 1;
    S.chat = S.chat.filter((x, i) => i === meI || x === m || !((x.who === 'me' && x.text === q) || (x.who === 'b' && x.q === q && x.kind === intent)));
  }
  if (!S.chat.includes(m)) S.chat.push(m);
  
  if (S.chat.length > 80) S.chat = S.chat.slice(-80);
  save(false); render(); sheetBadger();
  if (intent === 'unknown') askAI(m).then(() => { if (m.why && $('.bsheet')) sheetBadger(); setTimeout(() => feel(m.kind === 'ai' ? 'answer' : 'unknown'), 120); });
  else setTimeout(() => feel('answer'), 200);
}
function recordCard(t) {
  const c = cat(t.cat), a = acc(t.acc);
  const st = t.deleted || t.status === 'dismissed' ? 'gone' : t.status === 'confirmed' ? 'done' : 'wait';
  const line = st !== 'gone' ? GGBTax.diffLine(t, a, taxCtx()) : '';
  const sign = t.t === 'in' || t.t === 'refund' ? '+' : t.t === 'spend' || t.t === 'out' ? '−' : '';
  return `<div class="rcard ${st}" ${st !== 'gone' ? `data-ibedit="${t.id}"` : ''} role="${st !== 'gone' ? 'button' : 'group'}">
    <span class="cat" style="background:${esc(c.color)}">${t.t === 'out' && t.cat === 'send' ? ic('swap', 's') : t.t === 'charge' ? ic('coin', 's') : esc((c.name || '?')[0])}</span>
    <span class="t">${esc(t.merchant || TYPE[t.t].l)}<small>${t.forUs ? `<b class="us-tag">${esc(usName())}</b>` : esc(GROUPS[groupOf(t)].l)} · ${esc(dayLabel(t.date))} · ${esc(a?.name || '')}${t.memo ? ' · ' + esc(t.memo) : ''}</small></span>
    <span class="a num">${sign}${won(t.amt)}</span>
    ${st === 'wait' ? `<button class="x" data-ibno="${t.id}" aria-label="빼기">${ic('trash', 's')}</button>` : st === 'done' ? `<span class="ok" aria-label="기록됨">${ic('check', 's')}</span>` : '<span class="small muted">뺐어요</span>'}
    ${line ? `<em class="taxline">${esc(line)}</em>` : ''}
  </div>`;
}
function badgerReply(m) {
  const y = new Date().getFullYear();
  const disc = `<p class="disc">${y}년 귀속 기준 추정 · 출처 국세청 안내</p>`;
  switch (m.kind) {
    case 'record': {
      const txs = m.ids.map((id) => S.txs.find((t) => t.id === id)).filter(Boolean);
      const wait = txs.filter((t) => t.status === 'inbox' && !t.deleted);
      const rs = (m.recs || []).map((id) => (S.recur || []).find((r) => r.id === id)).filter(Boolean), plan = txs.length && txs.every((t) => t.status === 'confirmed' && !t.deleted && t.date > today());
      if (m.recs && !rs.length && !txs.length) return '<p>되돌렸어요.</p>';
      const head = rs.length ? (rs.every((r) => r.off) ? '되풀이를 멈췄어요.' : txs.length ? '기록하고, 다음부터는 그날 저절로 적을게요.' : '그날이 되면 저절로 적을게요. 오늘 쓴 돈에는 안 넣었어요.') : plan ? '나갈 돈으로 달력에 넣어 뒀어요. 그날부터 쓴 돈으로 세요.' : !txs.length ? '금액을 못 찾았어요. "점심 12000 카드"처럼 말해 주세요.' : wait.length ? `${txs.length}건 이렇게 읽었어요. 맞으면 기록할게요.` : txs.every((t) => t.status !== 'confirmed') ? '알겠어요, 뺐어요.' : '장부에 기록했어요.';
      return `<p>${head}</p>${txs.map(recordCard).join('')}${rs.map((r) => `<div class="rcard ${r.off ? 'gone' : 'done'}" data-act="recur" role="button"><span class="cat" style="background:${esc(cat(r.tpl.cat).color)}">${ic('refresh', 's')}</span><span class="t">${esc(r.tpl.merchant || cat(r.tpl.cat).name)}<small>${ruleText(r.rule)} · 다음 ${md(recNext(r))} · ${esc(acc(r.tpl.acc)?.name || '')}</small></span><span class="a num">${r.tpl.t === 'in' ? '+' : '−'}${won(r.tpl.amt)}</span></div>`).join('')}
        ${m.bad?.length ? `<p class="small muted">못 읽은 부분: ${m.bad.map(esc).join(', ')}</p>` : ''}
        ${wait.length ? `<div class="act"><button class="btn primary" data-bok="${m.id}">${ic('check', 's')}${wait.length > 1 ? wait.length + '건 ' : ''}기록</button><button class="btn" data-act="todo">나중에 볼게요</button></div><p class="hint">카드를 누르면 고칠 수 있어요</p>` : ''}`;
    }
    case 'tax': {
      const c = taxCtx(stlYear());
      if (GGBTax.RULES.year !== c.year) return `<p>${c.year}년 공제 기준이 아직 반영되지 않았어요. 추정치는 잠시 숨겨 둘게요.</p>`;
      if (!c.gross || UI.grossEdit) return `<p>${stlW('올해')} 총급여(세전)를 알려 주면 카드 공제 문턱을 계산해 드려요. 숫자는 이 폰에만 저장돼요.</p>
        <div class="row" style="gap:8px;margin-top:8px"><input class="input grow" id="grossIn" inputmode="numeric" value="${!c.gross && grossGuess() ? manOf(grossGuess()) : ''}" placeholder="${c.gross ? wonShort(c.gross) + '원' : '예: 5000만'}" aria-label="총급여" onkeydown="if(event.key==='Enter'){event.preventDefault();this.nextElementSibling.click()}"><button class="btn primary" data-act="gross-save">계산</button></div>${disc}`;
      const ask = /연말\s*정산|돌려|13월/.test(m.q || '') ? 'ye' : /5월|종소세|종합소득/.test(m.q || '') ? 'may' : /건보|건강보험/.test(m.q || '') ? 'health' : /남은 날|챙길/.test(m.q || '') ? 'dec' : /증빙|영수증|경비/.test(m.q || '') ? 'proof' : '';
      const xs = taxInsights().filter((x) => x.k !== 'ask').sort((a, b) => (b.k === ask) - (a.k === ask)), top = xs[0], also = xs.slice(1, 3);
      if (!top) return `<p>지금은 짚어 드릴 게 없어요.</p>${disc}`;
      return `<p>${top.big ? `<b class="num">${esc(top.big)}</b> ` : ''}${esc(top.line)}</p>${top.sub ? `<p class="small muted">${esc(top.sub)}</p>` : ''}
        ${also.map((x) => `<p class="small" style="margin-top:6px">그리고 ${esc(x.line)}${x.big ? ` · <b class="num">${esc(x.big)}</b>` : ''}</p>`).join('')}
        <div class="act"><button class="btn" data-act="${top.act === 'proof' ? 'proof' : 'stl-open'}">자세히</button></div>${disc}`;
    }
    case 'edit': return editReply(m);
    case 'cycle': return cyReply(m);
    case 'asked': return `<p>${esc(m.text)}</p>${m.why ? `<p class="small muted">${esc(m.why)}</p>` : ''}`;
    case 'cardreg': return cardRegReply(m);
    case 'cardok': return cardOkReply(m);
    case 'storedok': return storedOkReply(m);
    case 'storedq': return storedAskReply(m);
    case 'pay': return payReply(m);
    case 'msgfail': return '<p>금액을 찾지 못했어요.</p><p class="small muted">문자 전체를 붙여넣거나, 칸을 채워 적어 주세요.</p><div class="act"><button class="btn" data-act="add">칸 채워서 적기</button></div>';
    case 'msg': {
      const ts = m.ids.map((id) => S.txs.find((t) => t.id === id && !t.deleted)).filter(Boolean), wait = ts.filter((t) => t.status === 'inbox'), ask = wait.filter((t) => t.askDup).length, vague = wait.length - ask;
      const extra = [m.fx ? `해외 결제 ${m.fx}건 원화를 확정했어요` : '', m.dup ? `이미 있는 ${m.dup}건은 또 넣지 않았어요` : '', m.gone ? `승인 취소된 ${m.gone}건은 서로 지웠어요` : '', ask ? `${ask}건은 두 번 결제인지 확인할 거에서 물어볼게요` : '', vague && vague < ts.length ? `${vague}건은 확인할 거에 넣어 뒀어요` : ''].filter(Boolean);
      return `<p>${ts.length && vague === ts.length ? `${vague}건 읽었어요. 확인할 거에 넣어 뒀어요.` : ts.length ? `${ts.length}건 적었어요.` : esc(extra.shift() || '적을 결제가 없었어요') + '.'}</p>${ts.map(recordCard).join('')}${extra.map((x) => `<p class="small muted">${esc(x)}</p>`).join('')}`;
    }
    case 'card': {
      const e = taxEst(); const loc = S.accs.find((a) => a.kind === 'local');
      return `<p>${esc(GGBTax.payAdvice(e, !!loc))}</p>
        ${loc ? `<p class="small muted">${esc(loc.name)}는 충전 인센티브 ${loc.rate || 0}%예요. 대형마트·백화점·온라인몰에선 못 써요.</p>` : ''}
        ${(() => { const cs = myCards().filter((c) => c.card); return cs.length ? `<ul class="brief">${cs.map((c) => `<li>${esc(c.a.name)} ${c.card.prev ? (c.toGo ? `이번 달 실적까지 ${wonK(c.toGo)}` : '이번 달 실적 채움') : c.card.prev === 0 ? '실적 조건 없음' : '실적 조건은 카드사 확인'}${c.met === false ? ' · 지난달 실적 미달' : c.prevUnknown ? ' · 지난달 실적 모름' : ''}</li>`).join('')}</ul>` : '<p class="small muted">카드를 알려 주면 카드마다 실적과 혜택도 챙겨 드려요. 번호는 안 받아요.</p><div class="act"><button class="btn" data-act="card-shot">카드 추가</button></div>'; })()}${e ? disc : ''}`;
    }
    case 'query': {
      const c = m.cat ? cat(m.cat) : null; const [, mo] = m.ym.split('-').map(Number);
      const when = m.span || mo + '월';
      if (m.none) return `<p>'${esc(m.none)}'${ro(m.none)} 찾은 기록은 없어요.</p><p class="small muted">${esc(when)} 전체는 ${won(m.sum)}이에요.</p><div class="act"><button class="btn" data-act="findq" data-q="">기록 보기</button></div>`;
      if (!m.n && !m.sum) return `<p>${esc(when)}에 ${m.merch ? esc(m.merch) + '에서 ' : c ? esc(c.name) + '에 ' : ''}쓴 기록은 없어요.</p>`;
      return `<p>${esc(when)} ${m.merch ? esc(m.merch) + '에서' : c ? esc(c.name) + '에' : '전체'} <b class="num">${won(m.sum)}</b> 썼어요${m.n ? ` (${m.n}건)` : ''}.</p><p class="small muted">${couple() ? `내 기록과 ${esc(usName())} 돈 기준이에요.` : '내 기록 기준이에요.'}</p><div class="act"><button class="btn" data-act="findq" data-q="${esc(m.merch || (c ? c.name.split('·')[0] : ''))}">기록 보기</button></div>`;
    }
    case 'settle': {
      if (!couple()) return '<p>정산은 연인·부부 모드에서 할 수 있어요.</p>';
      if (!settleReady()) return `<p>${settleWait()}</p>${S.hh ? '' : `<div class="act"><button class="btn primary" data-act="connect">${esc(pName())}님과 연결</button></div>`}`;
      const st = settlement(ymOf(today()));
      if (st.diff && Math.abs(st.diff) <= 5000) return `<p><b>이번 달은 퉁쳐도 돼요.</b> 차이가 ${won(Math.abs(st.diff))}뿐이에요.</p><p class="small muted">공유된 기록 기준 · ${st.ratio}:${100 - st.ratio}</p>`;
      return `<p>${st.diff > 0 ? `${esc(pName())}님이 나에게 <b class="num">${won(st.diff)}</b> 보내면 맞아요.` : st.diff < 0 ? `내가 ${esc(pName())}님에게 <b class="num">${won(-st.diff)}</b> 보내면 맞아요.` : '이번 달은 딱 맞아요.'}</p><p class="small muted">공유된 기록 기준 · ${st.ratio}:${100 - st.ratio}</p>${st.diff ? '<div class="act"><button class="btn" data-act="settle-now">정산하기</button></div>' : ''}`;
    }
    case 'brief': return `<p>오늘 브리핑이에요.</p>${briefing()}`;
    case 'buy': return buyAnswer(m.amt, m.what);
    case 'daily': { const p = monthPlan(); if (!p.M) return '<p>한 달 예산을 먼저 알려 주세요.</p>'; return p.leftToday >= 0 ? `<p><b>오늘 몫은 ${wonK(p.leftToday)} 남았어요.</b></p><p class="small muted">남은 ${p.daysLeft}일로 나누면 하루 ${wonK(p.perDay)}이에요.</p>` : `<p><b>오늘은 하루 몫보다 ${wonK(-p.leftToday)} 더 썼어요.</b></p><p class="small muted">내일부터 하루 ${wonK(p.tomorrow)}이면 맞아요.</p>`; }
    case 'loan': { const L = m.loan; const ok = L.rate && L.months; const r = ok ? GGBCore.loanSchedule({ ...L, months: L.months })[0] : null;
      return `<p>${esc(LOAN_KIND[L.kind])} ${wonK(L.bal)}${L.rate ? ` · ${L.rate}%` : ''}${L.months ? ` · ${L.months}개월` : ''} · ${LOAN_METHOD[L.method]}로 읽었어요.</p>${r ? `<p>매달 <b class="num">${won(r.pay)}</b> (이자 ${won(r.int)} + 원금 ${won(r.prin)})</p>` : '<p class="small muted">금리와 기간도 알려 주면 상환표를 만들어요.</p>'}<div class="act"><button class="btn primary" data-loandraft="${esc(JSON.stringify(L))}">등록하기</button></div>`; }
    case 'loanq': { const ls = (S.loans || []).filter((l) => !l.done); if (!ls.length) return '<p>등록된 대출이 없어요. "주담대 3억 4.1% 30년"처럼 말해 주세요.</p>';
      return `<p>대출 잔액 <b class="num">${won(ls.reduce((a, l) => a + l.bal, 0))}</b>이에요.</p><ul class="brief">${ls.map((l) => `<li>${esc(l.name)} ${wonK(l.bal)} · 월 ${wonK(loanRow(l).pay)} · 완납까지 ${l.months}개월</li>`).join('')}</ul><div class="act"><button class="btn" data-tab="fin">재무에서 보기</button></div>`; }
    case 'worth': {
      const w = netWorth(), sg = (v) => (v < 0 ? '−' : '') + wonK(Math.abs(v));
      const rows = [['통장·현금', w.flow], ['적금·예금', w.saved], ['집·보증금 같은 자산', w.own], ['낼 카드값', -w.cardDue], ['대출', -w.debt]].filter(([, v]) => v).map(([k, v]) => `<li>${k} ${sg(v)}</li>`).join('');
      if (!w.ready) return `<p>통장 잔액을 몰라서 순자산은 아직 못 세요.</p>${rows ? `<p class="small muted">지금 아는 것만이에요.</p><ul class="brief">${rows}</ul>` : ''}<div class="act">${balAsk(w)}</div>`;
      return `<p>순자산은 약 <b class="num">${w.net < 0 ? '−' : ''}${won(Math.abs(w.net))}</b>이에요.</p><ul class="brief">${rows}</ul><p class="small muted">이 폰에 있는 내 것 기준이에요. 카드값은 이번 달 쓴 돈과 아직 안 나간 지난달 카드값이에요.</p>`;
    }
    case 'buyask': return '<p>얼마짜리예요? "에어팟 35만 사도 돼?"처럼 말해 주세요.</p>';
    case 'ok': return okAnswer();
    case 'todo': {
      const cc = completeness(), ms = missed().filter((x) => !/data-act="todo"/.test(x));
      if (!cc.missing && !ms.length) return `<p>확인할 거는 없어요.</p><p class="small muted">${notiOff() ? '알림 읽기가 꺼져 있어서, 그동안 쓴 돈은 저도 몰라요.' : '알림이나 문자로 안 온 결제는 저도 몰라요.'}</p>${notiOff() ? '<div class="act"><button class="btn" data-act="nat-noti">알림 읽기 켜기</button></div>' : ''}`;
      return `<p>${cc.missing ? `확인할 거 ${cc.missing}건이 있어요.` : '확인할 거는 없고, 이런 게 있어요.'}</p>
        ${cc.missing ? '<div class="act"><button class="btn primary" data-act="todo">한 장씩 보기</button></div>' : ''}
        ${ms.length ? `<div class="misses left">${ms.join('')}</div>` : ''}`;
    }
    case 'ai': case 'ai-wait': return aiReply(m);
    case 'feedback': return m.sent ? `<p>보냈어요. 고마워요. 매달 1일 '반영한 의견'에서 결과를 볼 수 있어요.</p>` : m.no ? '<p>알겠어요, 안 보낼게요.</p>' : `<p>의견으로 보낼까요? 거래 기록은 붙이지 않아요.</p><blockquote class="fbq">${esc(m.q)}</blockquote><div class="act"><button class="btn primary" data-fbsend="${m.id}">보내기</button><button class="btn" data-fbno="${m.id}">아니요</button></div>`;
    default:
      if (m.why) return `<p>${WHY_NOTE[m.why] || ''}</p><div class="chips">${BADGER_EX.slice(0, 3).map((x) => `<button class="chip" data-say="${esc(x)}">${esc(x)}</button>`).join('')}</div>`;
      return `<p>아직 그 말은 못 알아들었어요. 이렇게 말해 보세요.</p><div class="chips">${BADGER_EX.slice(0, 3).map((x) => `<button class="chip" data-say="${esc(x)}">${esc(x)}</button>`).join('')}</div>`;
  }
}
function briefing() {
  const T = today(), p = monthPlan(); // 첫 화면과 같은 기간·같은 범위
  const todayFix = (S.recur || []).filter((r) => !r.off && GGBCore.occurrenceAfter(r.rule, r.last) === T);
  const nIn = inboxTx().length, e = taxEst();
  const items = [
    `${spentCap(p)} <b class="num">${won(p.spent)}</b>`,
    todayFix.length ? `오늘 나갈 고정 지출 ${todayFix.map((r) => esc(r.tpl.merchant)).join(', ')} <b class="num">${won(todayFix.reduce((a, r) => a + r.tpl.amt, 0))}</b>` : '오늘 나갈 고정 지출은 없어요',
    nIn ? `확인할 거 <b>${nIn}건</b>` : '',
    S.budget ? `예산 ${won(S.budget)} 중 ${Math.round((p.spent / S.budget) * 100)}% 썼어요` : '',
    e ? (e.over ? '카드 공제 문턱 넘음 · 체크카드가 유리해요' : `카드 공제 문턱까지 ${wonShort(e.toGo)}원`) : '',
  ].filter(Boolean);
  return `<ul class="brief">${items.map((x) => `<li>${x}</li>`).join('')}</ul>${nIn ? '<div class="act"><button class="btn" data-act="todo">확인하러 가기</button></div>' : ''}`;
}
function viewBadger() {
  const a = todayAnswer();
  const last = UI.reply ? S.chat.find((m) => m.id === UI.reply) : null;
  const ms = missed();
  const flash = UI.flashAt && Date.now() - UI.flashAt < 2500;
  const pose = last ? 'thinking' : flash ? 'happy' : a.pose || 'default';
  const ratio = a.kind === 'ask' ? 0.35 : a.ratio;
  const H = a.neg ? 0 : last ? 24 : Math.round(12 + ratio * 44); // 화면 높이 % (12~56)
  const top = last ? `<section class="tide-a reply">
      <button class="back" data-act="reply-close" aria-label="오늘 답으로">${ic('left', 's')}</button>
      ${S.chat.filter((m) => m.who === 'me').slice(-1).map((m) => `<p class="me">${esc(m.text)}</p>`).join('')}
      <div class="a">${badgerReply(last)}</div>
    </section>` : answerHero();
  return `<div class="tide ${a.neg ? 'dry' : ''} ${a.kind === 'ask' ? 'first' : ''}" style="--h:${H}dvh">
    ${top}
    <div class="perch ${a.neg ? 'onbar' : ''} ${last ? 'low' : ''}" aria-hidden="true">${(window.BADGER || {})[pose] || ''}</div>
    <div class="water"></div>
    ${!last && a.kind !== 'ask' ? `<div class="hints">${[[couple() ? '우리 괜찮아?' : '이번 달 괜찮아?'], [couple() ? '누가 얼마?' : '하루 얼마 써도 돼?']].map(([q]) => `<button data-say="${esc(q)}">${esc(q)}</button>`).join('')}</div>` : ''}
  </div>`;
}

// 카드 공제 문턱 막대: 총급여 25%의 80%를 넘었고 아직 못 넘었을 때만 (알림 없음)
function dedBar() {
  const e = taxEst(); if (!e || e.over || !e.threshold || e.used < e.threshold * 0.8) return '';
  const pct = e.used / e.threshold, seg = [0, 1, 2, 3].map((i) => Math.max(0, Math.min(1, pct * 4 - i)));
  return `<button class="dedbar" data-act="tax-pick" aria-label="공제 문턱 ${Math.round(pct * 100)}%"><span class="row1"><span>공제 문턱</span><b class="num">${Math.round(pct * 100)}%</b></span><span class="segs">${seg.map((v) => `<i><i style="width:${v * 100}%"></i></i>`).join('')}</span><span class="row2"><span>${manOf(e.used)}</span><span>총급여 25% · ${manOf(e.threshold)}</span></span></button>`;
}
/* ───── 장부 첫 화면 (재설계 12-19, design/v2/redesign/merged-v2): ✓ 기록 끝 → 남은 돈(또는 쓴 돈) → 달력(칸에 금액, 앞날은 점선) → 다음 세금 날.
   전체 목록·찾기는 위에서 당기거나 달력 아래 '전체 기록' */
const calAmt = (v) => { const w = wonM(v); return w.u === '원' ? w.n : `${w.n}<small>${w.u}</small>`; }; // 1만 아래는 그대로(8,500), 위는 '만'을 붙여서
/* 장부가 보여 주는 기간: 첫 화면 큰 숫자와 달력·전체 기록이 같은 기간·같은 범위라 합계가 늘 같다(12-24 시안 1).
   설정 '한 달 기준'이 월급날이면 월급날부터 다음 월급날 전날까지, 아니면(기본) 달력 달. UI.bref = 넘겨 본 기간의 하루(null = 오늘이 든 기간) */
const bookPeriod = () => payBase() ? period(UI.bref || today()) : period(UI.ym === ymOf(today()) ? today() : UI.ym + '-01');
function bookGo(dir) {
  if (!payBase()) { UI.ym = ymShift(UI.ym, dir); return; }
  const p = bookPeriod(), n = period(addDays(dir < 0 ? p.start : p.end, dir)), now = n.start <= today() && today() <= n.end;
  UI.bref = now ? null : n.start; UI.ym = now ? ymOf(today()) : ymOf(n.start);
}
const dot = (d) => `${+d.slice(5, 7)}.${+d.slice(8)}`;
const bookName = (p) => { const Y = today().slice(0, 4); return calMonth(p) ? `${p.start.slice(0, 4) === Y ? '' : p.start.slice(0, 4) + '년 '}${+p.start.slice(5, 7)}월` : `${p.end.slice(0, 4) < Y ? p.start.slice(0, 4) + '년 ' : ''}${dot(p.start)} – ${dot(p.end)}`; };
// 기간 합계 + 그중 짝꿍이 쓴 '우리' 몫
function bookSum(p) { let v = 0, you = 0; const T = today(); for (const t of bookSrc()) if (t.date >= p.start && t.date <= p.end && t.date <= T) { const x = spendVal(t); v += x; if (t.partner) you += x; } return { v, you }; }
const bookHead = (p, more = '') => { const { v, you } = bookSum(p); return `<div class="bcal-h"><button data-act="ym-1" aria-label="이전 ${calMonth(p) ? '달' : '기간'}">${ic('left', 's')}</button><b>${bookName(p)}</b>${you ? `<small><i class="yo" aria-hidden="true"></i>${esc(pName())} ${wonMs(you)} 포함</small>` : ''}<span class="num">${v ? (v < 0 ? '+' : '−') + wonMs(Math.abs(v)) : more}</span><button data-act="ym+1" aria-label="다음 ${calMonth(p) ? '달' : '기간'}">${ic('right', 's')}</button></div>`; };
// 앞으로 나갈 돈(날짜별): 고정 지출·대출 상환·앞날짜 기록. 첫 화면 '앞으로 N 예정'(monthPlan)과 같은 규칙
function futureByDay(p) {
  const T = today(), end = p.end, out = {};
  if (end <= T) return out;
  const add = (d, v, n) => { if (d > T && d >= p.start && d <= end && v > 0) { const o = (out[d] ||= { v: 0, n: [] }); o.v += v; o.n.push(n); } };
  for (const r of (S.recur || []).filter((r) => !r.off && r.tpl.t !== 'in')) for (const d of GGBCore.dueDates(r.rule, r.last, end)) add(d, r.tpl.amt, r.tpl.merchant || '고정 지출');
  for (const L of (S.loans || []).filter((l) => !l.done && l.bal > 0)) add(loanNext(L), loanRow(L).pay, L.name);
  for (const t of bookSrc()) if (t.date > T) add(t.date, Math.max(0, spendVal(t)) + (t.t === 'repay' ? t.amt : 0), t.hidden ? '비공개' : t.merchant || '예정');
  return out;
}
// 다음 세금 날: 사업자면 신고 일정, 아니면 연말정산 간소화(1.15). 90일 안만
function nextTax() {
  const T = today(), y = +T.slice(0, 4);
  let x = null;
  if (S.biz?.on && window.GGBBiz) { const n = GGBBiz.schedule(S.biz, T)[0]; if (n) x = { on: n.on, t: n.t }; }
  else { const on = [`${y}-01-15`, `${y + 1}-01-15`].find((d) => d >= T); x = { on, t: '연말정산 간소화 · 미리보기' }; const e = taxEst(stlYear()); if (e && e.deduction > 0) x.amt = '공제액 ' + wonMs(e.deduction); }
  return x && diffDays(T, x.on) <= 90 ? x : null;
}
/* 챙길 날(사용자 12-26 "챙겨야할 중요일에 표시하는게 맞지않아?", "생일 기념일 크리스마스 어버이날 새해 명절 등"): 달력의 노란 칸.
   적어 둔 기념일·생일·여행·큰 지출, 명절·새해·어버이날·크리스마스, 목표 날, 월급날, 세금 날. 오늘부터 앞날만. 나갈 돈은 노란 점선(futureByDay), 많이 쓴 날은 칠하지 않는다 */
const EV_TAG = { anniv: '기념일', wedding: '결혼', birthday: '생일', trip: '여행', plan: '큰돈' };
function careDays(p, nx) {
  const T = today(), out = {}, years = [...new Set([p.start, p.end].map((x) => +x.slice(0, 4)))];
  const add = (d, tag, name, act) => { if (d && d >= T && d >= p.start && d <= p.end) (out[d] ||= []).push({ tag, name, act: act || '' }); };
  for (const e of S.events || []) if (!e.deleted && e.date) for (const d of e.yearly ? years.map((y) => y + e.date.slice(4)).filter((d) => d >= e.date) : [e.date]) add(d, EV_TAG[e.kind] || '챙길 날', e.title, `data-ev="${esc(e.id)}"`);
  for (const g of S.goals || []) if (!g.deleted) add(g.date, '목표', g.name, 'data-act="goals"');
  for (const y of years) for (const h of GGBCore.krDays(y)) add(h.on, h.tag, h.name);
  if (UI.lscope === 'us') return out;
  if (nx) add(nx.on, '세금', nx.t, 'data-act="tax-go"');
  if (S.payday) for (const ym of new Set([ymOf(p.start), ymOf(p.end), ymShift(ymOf(p.end), 1)])) add(GGBCore.paydayFor(ym, S.payday, S.paydayShift !== false), '월급', '월급날');
  return out;
}
// 달력 아래 한 줄: 30일 안에 가장 먼저 올 챙길 날(세금은 아래 줄이 따로 있음)
function careNext() {
  const T = today(), d = careDays({ start: T, end: addDays(T, 30) }), on = Object.keys(d).sort()[0]; if (!on) return '';
  const n = diffDays(T, on);
  return `<button class="nxt" data-calday="${on}"><b class="num">${+on.slice(5, 7)}.${+on.slice(8)}</b><span>${esc(d[on].map((x) => x.name).join(' · '))}</span><em>${n ? `${n}일 뒤` : '오늘'}</em>${ic('right', 's')}</button>`;
}
/* ───── 홈 화면 위젯 (안드로이드 앱만, 사용자 12-20: "쓴 돈·내역은 앱에서, 위젯은 빨리 적기·분류·뭘로 결제") ─────
   1) 뭘로 결제: 지금 시간대에 보통 가는 곳의 답 + 8곳 표(곳마다 가장 나은 카드)
   2) 분류할 거: '어딘지 모름' 기록 하나씩, 칩을 누르면 위젯에서 바로 분류(앱을 열 때 반영)
   3) 빨리 적기: 손으로 자주 적던 가게·금액을 한 번에(되돌리기 있음)
   숫자는 BudgerNative.widget으로 이 폰 안에만 건넴. 위젯에서 누른 답은 BudgerNative.widgetTake로 받아 반영 */
function widgetData() {
  if (S.pin) return { v: 2, at: Date.now(), locked: true };
  const T = today(), tx = myTx(), AD = window.GGBAdvisor;
  // 1. 뭘로 결제: 곳마다 금액 없이(보통 쓰는 금액으로) 계산한 답
  const hasCards = payKnows();
  const pay = [];
  if (AD && hasCards) for (const P of ['conv', 'cafe', 'food', 'groc', 'shop', 'deliv', 'fuel', 'health']) {
    try {
      const r = AD.advise(payInput(P, 0)), b = r.best; if (!r.place) continue;
      const name = b ? ((b.card && (b.card.name || acc(b.card.accId)?.name)) || (b.local && b.local.name) || b.head || '') : '';
      pay.push({ p: P, l: r.place.label, n: name || '아무 카드나', s: b ? Math.round(b.save || 0) : 0, w: b && b.why ? String(b.why.find((w) => !/^실적 /.test(w)) || b.why[0] || '') : '' });
    } catch (e) {}
  }
  // 시간대별 '보통 가는 곳'(위젯이 지금 시각에 맞춰 고름)
  const hours = []; for (let h = 0; h < 24; h++) { const d = new Date(); d.setHours(h, 30, 0, 0); const g = payGuess(d); hours.push(g.top[0] ? (g.sure ? g.top[0].id : '~' + g.top[0].id) : ''); }
  // 2. 분류할 거: 어딘지 모르는 쓴 기록, 최근 것부터 10건
  const unk = S.txs.filter((t) => !t.deleted && (t.status === 'confirmed' || t.status === 'inbox') && SPENDS.has(t.t) && ['unk', 'etc', ''].includes(catAlive(t.cat || '')) && !t.hidden)
    .sort(sortTx).slice(0, 10).map((t) => ({ id: t.id, m: t.merchant || (t.pg ? t.pg : '가게 모름'), a: t.amt, d: t.date === T ? (t.time || '오늘') : md(t.date) }));
  const qc = quickCats('out').filter((c) => !['unk', 'etc'].includes(c.id)).slice(0, 4).map((c) => ({ id: c.id, n: c.name.split('·')[0] }));
  // 3. 빨리 적기: 손으로 적은 기록 중 자주 간 가게(60일), 보통 금액·카테고리·계좌
  const from = addDays(T, -60), by = {};
  for (const t of tx) { if (t.date < from || t.t !== 'spend' || !(t.src === 'manual' || t.source === 'manual' || t.src === 'badger') || !t.merchant) continue; const k = t.merchant; (by[k] ||= { m: k, n: 0, amts: [], cat: t.cat, acc: t.acc }).n++; by[k].amts.push(t.amt); by[k].cat = t.cat; by[k].acc = t.acc; }
  const quick = Object.values(by).filter((x) => x.n >= 2).sort((a, b) => b.n - a.n).slice(0, 3).map((x) => { const s = [...x.amts].sort((a, b) => a - b); return { m: x.m, a: s[Math.floor(s.length / 2)], c: x.cat || '', acc: x.acc || '' }; });
  const cc = completeness(), todo = (cc.missing || 0) + extraAsks().length;
  return { v: 2, at: Date.now(), today: T, todo, hasCards, pay, hours, unk, unkN: S.txs.filter((t) => !t.deleted && (t.status === 'confirmed' || t.status === 'inbox') && SPENDS.has(t.t) && ['unk', 'etc', ''].includes(catAlive(t.cat || '')) && !t.hidden).length, qc, quick };
}
let widgetT = 0, widgetSig = '';
function widgetPush() {
  const B = window.BudgerNative; if (!B || typeof B.widget !== 'function' || !S.onboarded) return;
  try { const d = widgetData(), sig = JSON.stringify({ ...d, at: 0 }); if (sig === widgetSig) return; widgetSig = sig; B.widget(JSON.stringify(d)); } catch (e) {}
}
/* 미리 알림(몸 리듬): 안드로이드 앱에 날짜와 조용한 말만 건넨다. 남이 봐도 무슨 날인지 모르게 '생리'라고 쓰지 않는다 */
let remSig = null;
const remOk = () => typeof window.BudgerNative?.remind === 'function', REM_T = (n) => (n ? `${n}일 남았어요` : '오늘쯤이에요'), REM_S = '미리 챙겨 둘 게 있는지 봐요';
function remindPush() {
  if (!remOk()) return;
  try { const j = JSON.stringify(GGBCycle.reminders(S.cycle, today()).map((r) => { const d = parseD(r.on); d.setHours(9); return { at: d.getTime(), t: REM_T(r.n), s: REM_S }; })); if (j === remSig) return; window.BudgerNative.remind(j); remSig = j; } catch (e) {}
}
window.addEventListener('budger-native', () => { if (cyOpen()) sheetCycle(true); }); // 알림 허락 창에서 돌아온 뒤
function widgetSoon() { if (!window.BudgerNative || typeof window.BudgerNative.widget !== 'function') return; clearTimeout(widgetT); widgetT = setTimeout(widgetPush, 1200); }
// 위젯에서 누른 것 받아 오기: 분류 답 · 빨리 적기 · 되돌리기
function widgetTake() {
  const B = window.BudgerNative; if (!B || typeof B.widgetTake !== 'function' || !S.onboarded) return;
  let j = {}; try { j = JSON.parse(B.widgetTake() || '{}'); } catch { return; }
  let nc = 0, na = 0;
  for (const a of j.cats || []) { const t = S.txs.find((x) => x.id === a.id && !x.deleted); if (!t || !a.cat || !S.cats.some((c) => c.id === a.cat)) continue; t.cat = a.cat; t.updated = Date.now(); learnCat(t); nc++; }
  for (const a of j.adds || []) {
    if (!a.id || S.txs.some((x) => x.id === a.id) || !(a.amt > 0)) continue;
    const d = new Date(a.at || Date.now()), ac = acc(a.acc) ? a.acc : (S.lastAcc && acc(S.lastAcc) ? S.lastAcc : liveAccs()[0]?.id || '');
    S.txs.push({ id: a.id, t: 'spend', amt: Math.round(a.amt), date: ymd(d), time: `${pad(d.getHours())}:${pad(d.getMinutes())}`, merchant: a.m || '', cat: a.cat && S.cats.some((c) => c.id === a.cat) ? a.cat : guessCat(a.m || '', 'spend'), acc: ac, to: '', memo: '', forUs: acc(ac)?.owner === 'us', share: null, src: 'manual', source: 'widget', status: 'confirmed', bonus: 0, created: a.at || Date.now(), updated: Date.now() });
    na++;
  }
  for (const id of j.undos || []) { const t = S.txs.find((x) => x.id === id && x.source === 'widget'); if (t) { t.deleted = true; t.updated = Date.now(); na--; } }
  if (nc || (j.adds || []).length || (j.undos || []).length) { save(); render(); if (nc || na > 0) toast([na > 0 ? `위젯에서 ${na}건 적었어요` : '', nc ? `${nc}건 분류했어요` : ''].filter(Boolean).join(' · ')); }
}
window.addEventListener('budger-native', () => { try { widgetTake(); } catch (e) {} });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { try { widgetTake(); } catch (e) {} } });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { clearTimeout(widgetT); widgetPush(); } });
// 장부에서 바로 넣기: 달력 위 한 줄. '넣기'(복사한 문자·캡처, 없으면 한 칸에 적기·붙여넣기·사진) + 문자 붙여넣기 + 한 줄로 적기 + 버저에게 묻기를 한 칸에서
// (사용자 12-20 "설정까지 안 가도 되게", 12-24 "입력할 공간도 없네" → "캡처랑 대화창에 복붙하거나 타이핑해서 입력되게")
const inLooksMsg = (v) => /발신\]|승인|일시불|할부|누적|잔액|입금|출금|결제|취소|이체|송금|충전|\d\*|\d:\d\d/.test(v);
function inBar(form, id, v, ph, top = '', left = '') {
  return `<form class="bookin" id="${form}" autocomplete="off">${top}${left || `<button type="button" class="put" data-act="put" aria-label="넣기: 복사한 문자나 캡처, 없으면 한 칸에 적기·붙여넣기·사진">${ic('put', 's')}넣기</button>`}<textarea id="${id}" rows="1" enterkeyhint="send" placeholder="${ph}" aria-label="문자를 붙여넣거나, 쓴 돈을 적거나, 묻기">${esc(v || '')}</textarea><button type="submit" class="go${v ? ' on' : ''}" aria-label="보내기"${v ? '' : ' hidden'}>${ic('up')}</button></form>`;
}
/* 빠진 카드 내역 알림은 따로 카드로 띄우지 않고 입력줄 윗줄에 글로만. 넣는 단추는 입력줄의 '넣기' 하나뿐
   (사용자 12-24 "카메라 표시의 것들이 최대 3개나 나오는데 하나로 합치는건"). 누르면 그 카드로 맞춰 '넣기'와 같은 일을 한다 */
// 저절로 적는 길이 끊긴 것(알림 읽기 꺼짐)이 먼저: 설정 깊숙이 들어가지 않아도 여기서 한 번에 켠다
const notiOff = () => NATIVE() && nativePerms().noti === false;
const gapLine = () => notiOff() ? '<button type="button" class="in-gap" data-act="nat-noti"><b>알림 읽기가 꺼져 있어요</b><small>켜기</small></button>' : cumGaps().slice(0, 1).map((g) => `<button type="button" class="in-gap" data-act="cum-shot" data-cumacc="${g.id}"><b>${esc(g.name)} 약 <span class="num">${wonK(g.gap)}</span> 빠졌어요</b>${ic('right', 's')}</button>`).join('');
const bookIn = () => inBar('inForm', 'inTxt', UI.inTxt, '점심 김밥 4,500 · 묻기', gapLine());
/* 입력 채널은 둘뿐(사용자 12-24 "단순하고 명료하게 1~2개만, 대신 강력하게"): ① 저절로(알림·공유·연결) ② 이 입력줄(문자·글·사진).
   입력줄은 장부와 버저 대화 두 자리에 있지만 같은 것. 새 입력 화면을 따로 만들지 말고 이 줄이 알아듣게 할 것 */
/* 장부 입력줄: 한 줄로 적은 돈은 그 자리에서 기록만 하고, 문자·묻는 말은 버저 대화로 이어진다 */
function inSend(raw, date) { // date = 그날에 쓴 돈으로 물은 자리(sheetPut): 글에 날짜가 없으면 그날로
  const v = String(raw || '').trim(); if (!v) return;
  if (date != null) closeSheet(); else { UI.inTxt = ''; const el = $('#inTxt'); if (el) { el.value = ''; el.blur(); inBtn(el); } }
  const nl = !inLooksMsg(v) && !editRead(v) && (classifyIntent(v) === 'record' || SmsParser.findFx(v)) ? handNL(v, date ? { date } : {}).filter((x) => x.ok) : [];
  if (!nl.length) { badgerSay(v); return; }
  nlSave(nl, 'manual');
}
function chatSend(raw) { const v = String(raw || '').trim(); if (!v) return; badgerSay(v); setTimeout(() => $('#bIn')?.focus({ preventScroll: true }), 30); }
const isIn = (e) => e.target.id === 'inTxt' || e.target.id === 'bIn' || e.target.id === 'dIn', sendIn = (el) => el.id === 'dIn' ? inSend(el.value, sheet.dataset.putdate || '') : (el.id === 'bIn' ? chatSend : inSend)(el.value);
function inBtn(el) {
  el.style.height = 'auto'; el.style.height = Math.min(120, el.scrollHeight) + 'px';
  const on = !!el.value.trim(), b = el.form?.querySelector('.go'); if (!b || b.classList.contains('on') === on) return;
  b.classList.toggle('on', on); b.hidden = !on; // 보내기는 쓴 글이 있을 때만. 빈 줄에 두던 +(직접 적기)는 '넣기' 안으로(사용자 12-24)
}
document.addEventListener('input', (e) => { if (!isIn(e)) return; if (e.target.id === 'inTxt') UI.inTxt = e.target.value; inBtn(e.target); });
document.addEventListener('keydown', (e) => { if (isIn(e) && e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); sendIn(e.target); } });
// 카드 문자를 붙여넣으면 보내기를 안 눌러도 바로 읽는다
document.addEventListener('paste', (e) => { if (!isIn(e)) return;
  const imgs = [...(e.clipboardData?.files || [])].filter((f) => /^image\//.test(f.type)); if (imgs.length) { e.preventDefault(); sheetShot(); readShots(imgs); return; } // 캡처를 복사해 붙여도 됨
  setTimeout(() => { const v = e.target.value; if (inLooksMsg(v) && SmsParser.parseMessages(v).length) sendIn(e.target); }, 0); });
document.addEventListener('submit', (e) => { if (e.target.id !== 'inForm' && e.target.id !== 'bForm' && e.target.id !== 'dForm') return; e.preventDefault(); sendIn(e.target.querySelector('textarea')); });
/* '넣기' 단추 하나: 누른 그때만 클립보드를 본다(사용자 12-24 "글자복붙과 화면캡쳐를 한 기능으로", "넣기 + 카메라아이콘 다 뒤섞여있는데").
   결제 문자 → 붙여넣은 것과 같은 길(chatMsg), 캡처 → 캡처 읽기, 둘 다 아니면 한 칸 화면(sheetPut)으로. 결제가 아닌 글은 저장도 전송도 안 한다.
   클립보드는 안 비워지므로 방금 넣은 것을 또 읽지 않게 지문(숫자)만 폰에 남긴다 → 같은 게 들어 있으면 고르는 화면으로.
   '빠졌어요' 줄에서 오면(accId) 채울 것은 그 카드 내역이라 바로 사진 고르기 */
const clipPay = (v) => v.length <= 20000 && inLooksMsg(v) && !/인증\s*번호|인증\s*코드/.test(v) && (SmsParser.parseMessages(v).some((p) => !isAdNoti(p)) || (/승인|일시불|누적/.test(v) && /\d/.test(v) && !/광고/.test(v)));
const clipSig = (u) => { let h = 5381; for (let i = 0; i < u.length; i += u.length > 65536 ? 97 : 1) h = ((h * 33) ^ (typeof u === 'string' ? u.charCodeAt(i) : u[i])) >>> 0; return h + ':' + u.length; };
const b64File = (b64, name) => { const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); const type = u[0] === 0x89 ? 'image/png' : u[0] === 0xff ? 'image/jpeg' : 'image/webp'; return new File([u], `${name}.${type.split('/')[1]}`, { type }); };
async function clipRead() {
  const B = window.BudgerNative;
  if (B) { if (typeof B.clip !== 'function') return {}; const j = JSON.parse(B.clip() || '{}'); return j.img ? { file: b64File(j.img, 'clip') } : { text: j.text || '' }; } // 옛 앱은 고르는 화면으로
  if (!navigator.clipboard?.read) return {};
  let text = '';
  for (const it of await navigator.clipboard.read()) {
    const im = it.types.find((t) => /^image\//.test(t)); if (im) { const bl = await it.getType(im); return { file: new File([bl], 'clip.' + im.split('/')[1], { type: im }) }; }
    if (!text && it.types.includes('text/plain')) text = await (await it.getType('text/plain')).text();
  }
  return { text };
}
let PUTN = 0;
// 클립보드에 새 결제 문자·캡처가 있으면 넣는다. 돌려주는 값: done(넣음)·seen(이미 넣은 것)·stale(그 사이 또 누름)·none
async function clipTake(accId, no, draft = '') {
  let c = {}; try { c = await clipRead(); } catch {} // 허락 안 함·빈 클립보드 = 고르는 화면
  if (no !== PUTN) return 'stale'; // 답을 기다리는 사이 또 눌렀으면 나중 것만
  const text = String(c.text || '').trim(), sig = c.file ? clipSig(new Uint8Array(await c.file.arrayBuffer())) : text && clipPay(text) ? clipSig(text) : '';
  if (sig && sig !== S.clipSeen) {
    S.clipSeen = sig; save(false);
    if (c.file) { sheetShot(accId); readShots([c.file]); return 'done'; }
    if (chatMsg(text)) { const b = $('#bIn'); if (b && draft && !b.value) { b.value = draft; inBtn(b); } return 'done'; }
  }
  return sig ? 'seen' : 'none';
}
async function putIn(accId, date) {
  const draft = $('#bIn')?.value || '', got = await clipTake(accId, ++PUTN, draft);
  if (got === 'done' || got === 'stale') return;
  if (draft && !UI.inTxt) { UI.inTxt = draft; const el = $('#inTxt'); if (el) { el.value = draft; inBtn(el); } } // 대화창에 쓰던 글은 장부 입력줄에 남겨 둔다
  if (!accId) { sheetPut(got === 'seen' ? '복사한 건 이미 넣었어요' : '', date); return; }
  sheetShot(accId); $('#shotFile')?.click(); // 시트에 고르기 단추가 있어, 저절로 안 열리는 폰(아이폰)에서도 막히지 않는다
}
/* 어디서 눌러도 '넣기'는 같은 일: 말풍선 '썼어요 · 넣기'와 하루 영수증 '이날 넣기'도 여기로 온다.
   복사한 게 있으면 묻지 않고 넣고, 없을 때만 이 화면. 적기·붙여넣기·사진을 나누지 않고 한 칸에서 다 받는다
   (사용자 12-24 "적기 넣기 복붙이 따로 되지않게 해주고 물론 최대한 자동화가 포인트야").
   날짜를 물은 자리(date)면 그날을 이어받는다. 문자·캡처는 그 안에 적힌 날짜대로 */
function sheetPut(why, date) {
  const pick = `<label class="put" tabindex="0" role="button">${ic('photo', 's')}사진<input type="file" id="putFile" accept="image/*" ${oldApk() ? '' : 'multiple'} hidden></label>`;
  openSheet(`<div class="putone"><h3 id="sheetTitle">${date ? `${md(date)}에 쓴 돈` : '쓴 돈 넣기'}</h3>
    <p class="muted small">${why ? `${why}. ` : ''}${clipNative() ? '카드 문자나 캡처를 복사하고 돌아오면 저절로 들어가요.' : '카드 문자를 붙여넣으면 바로 들어가요.'}</p>
    ${inBar('dForm', 'dIn', '', '점심 김밥 4,500', '', pick)}
    <button type="button" class="putmore" data-act="add"${date ? ` data-date="${date}"` : ''}>칸 채워서 적기${ic('right', 's')}</button></div><div id="impOut"></div>`);
  sheet.dataset.putdate = date || '';
  $('.putone label').addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('#putFile').click(); } });
  watchPick($('#putFile'), (files) => { sheetShot(); readShots(files); });
}
/* 이 화면을 연 채 문자 앱에서 복사하고 돌아오면 다시 누르지 않아도 읽는다. '넣기'를 누른 뒤라 뜻이 분명할 때만이고, 화면이 닫혀 있으면 절대 안 본다.
   웹(아이폰·크롬)은 누르지 않고는 클립보드를 못 읽어 앱에서만 */
const clipNative = () => typeof window.BudgerNative?.clip === 'function';
let putBackT = 0;
function putBack() {
  if (document.visibilityState !== 'visible' || !clipNative() || !$('#sheet.on #dForm')) return;
  clearTimeout(putBackT); putBackT = setTimeout(() => { if ($('#sheet.on #dForm') && !$('#dIn').value.trim()) clipTake('', ++PUTN); }, 450);
}
document.addEventListener('visibilitychange', putBack); window.addEventListener('focus', putBack);
/* 버저 대화에 붙여넣은 카드·은행 문자: 알림과 같은 길(원화 확정·중복 확인·취소 짝)로 읽고, 읽은 기록을 대답으로 보여 준다.
   두 번 결제인지 애매한 것만 확인할 거에 남긴다 */
// 어디로 들어온 문자·알림이든 같은 규칙: 확실하면 바로 기록(되돌리기 있음), 애매하면 확인할 거. 해외 결제는 원화만 추정이고 결제는 확실(청구 때 fxSettle이 고침). x = 읽은 것, t = 기록
const sureTx = (x, t) => !t.deleted && S.autoRules?.small !== false && ((x.confidence ?? 1) >= 0.8 || (x.fx && x.issuer)) && !x.maybe && !x.askDup && !t.askBig && !t.askName && (t.t === 'xfer' || (!!(t.merchant || '').trim() && !isPG(t.merchant)));
function chatMsg(q) {
  const all = SmsParser.parseMessages(q);
  if (!all.length) { // 문자처럼 생겼는데 못 읽음: AI에 묻지 않고, 칸으로 적게 한다
    if (!/발신\]|승인|일시불|누적|잔액/.test(q)) return false;
    diagFail(q); S.chat.push({ id: uid(), who: 'me', text: maskNums(q).slice(0, 300), at: Date.now() }, { id: uid(), who: 'b', kind: 'msgfail', at: Date.now() }); save(false); sheetBadger(); return true;
  }
  const pool = [...myTx(), ...inboxTx()], keep = []; let fx = 0, dup = 0;
  for (const p of all) {
    if (isAdNoti(p)) continue; if (fxSettle(p, keep)) { fx++; continue; }
    const { d, v } = dupCheck(p, pool); if (d && v === 'same') { dupMerge(d, p); dup++; continue; }
    if (v === 'ask') p.askDup = true; keep.push(p); pool.push({ ...p, merchant: cleanMerchant(p.merchant) });
  }
  const read = new Map(), txs = keep.map((p) => { const t = toTx(p); if (p.askDup) t.askDup = true; read.set(t, p); return t; }), gone = cancelPairs(txs);
  S.chat.push({ id: uid(), who: 'me', text: maskNums(q).slice(0, 300), at: Date.now() }, { id: uid(), who: 'b', kind: 'msg', at: Date.now(), ids: txs.map((t) => t.id), fx, dup, gone });
  const sure = txs.filter((t) => sureTx(read.get(t), t)); addToInbox(txs, 'paste'); if (sure.length) confirmMany(sure, `${sure.length}건 기록했어요`);
  save(false); render(); sheetBadger(); return true;
}
/* 버저 대화 속 '뭘로 낼까?': 장소를 모르면 물어보고, 권할 카드 이름이 있을 때만 권한다 */
const PAY_WORDS = { conv: /편의점|\bCU\b|GS25|세븐|이마트24/i, cafe: /카페|커피|스타벅스|디저트/, deliv: /배달|배민|요기요/, groc: /마트|장\s*보|슈퍼/, shop: /온라인|쿠팡|인터넷|쇼핑/, fuel: /주유|기름/, health: /병원|약국/, food: /식당|밥|점심|저녁|음식|고기/ };
const PAY_Q = /뭘로|(?:어떤|무슨|어느)\s*카드|카드\s*(?:추천|뭐|뭘|어떤|어느|쓸까|골라)/;
// 추천에 쓸 게 있나: 혜택을 아는 카드, 또는 실제로 쓰는 지역화폐(처음부터 있는 빈 '지역화폐' 칸은 빼고)
const payKnows = () => { const b = balances(); return myCards().some((c) => c.card) || liveAccs().some((a) => a.kind === 'local' && !(couple() && a.owner === 'us') && (b[a.id] || 0) > 0); };
function payAsk(q) {
  const hit = Object.keys(PAY_WORDS).find((k) => PAY_WORDS[k].test(q)), g = hit ? null : payGuess();
  return { place: hit || (g.sure ? g.top[0].id : ''), guessed: !hit && g.sure, amt: GGBCore.parseAmount(q)?.amt || 0 };
}
function payReply(m) {
  const AD = GGBAdvisor, chips = (skip) => `<div class="chips">${AD.PLACES.filter((p) => p.id !== skip).map((p) => `<button class="chip" data-say="${esc(p.label)}에서 ${m.amt ? won(m.amt) + ' ' : ''}뭘로 낼까?">${esc(p.label)}</button>`).join('')}</div>`;
  if (!payKnows()) return `<p>아직 내 카드를 몰라요.</p><p class="small muted">카드를 알려 주면 여기서 골라 드려요. 번호는 안 받아요.</p><div class="act"><button class="btn primary" data-act="card-shot">카드 추가</button></div>`;
  if (!m.place) return `<p>어디서 내요?</p>${chips('')}`;
  const pl = AD.placeOf(m.place), r = AD.advise(payInput(m.place, m.amt || 0)), b = r.best, name = b && ((b.card && (b.card.name || acc(b.card.accId)?.name)) || (b.local && b.local.name)) || '';
  const more = m.guessed ? `<p class="small muted">이 시간대에 자주 간 곳으로 봤어요. 다른 곳이면 골라 주세요.</p>${chips(m.place)}` : '';
  if (!name) return `<p>${esc(pl.label)}${/[가-힣]$/.test(pl.label) && (pl.label.charCodeAt(pl.label.length - 1) - 0xac00) % 28 ? '은' : '는'} 뭘로 내도 비슷해요.</p>${more}`;
  return `<p>${esc(pl.label)}에선 <b>${esc(name)}</b></p>${b.save ? `<p class="small muted">${m.amt ? '' : `${won(r.amt)}쯤 쓰면 `}약 ${won(b.save)} 아껴요${b.why[0] ? ' · ' + esc(b.why[0]) : ''}</p>` : b.why[0] ? `<p class="small muted">${esc(b.why[0])}</p>` : ''}<div class="act"><button class="btn" data-act="pay-open" data-place="${m.place}" data-amt="${m.amt || ''}">자세히</button></div>${more}`;
}
// 쓴 돈의 기간 이름: 달력 달이면 '12월 쓴 돈', 월급날 기준이면 '12/21부터 쓴 돈'. 장부 첫 화면과 당긴 전체 장부가 같은 말·같은 숫자를 쓰게(12-21)
const calMonth = (p) => p.start.endsWith('-01') && ymShift(ymOf(p.start), 1) === ymOf(addDays(p.end, 1));
const spentCap = (p) => calMonth(p) ? `${+p.ym.slice(5)}월 쓴 돈` : `${md(p.start)}부터 쓴 돈`;
function bookBig(cc) {
  const T = today(), p = monthPlan(), left = p.free - p.todayS, mo = +p.ym.slice(5) + '월', about = cc.missing ? '<span class="about">약 </span>' : '';
  const fut = p.futureFix > 0 ? `앞으로 <u>${wonMs(p.futureFix)}</u> 예정` : '';
  let cap, v, sub;
  if (couple() && UI.lscope === 'us') { // 우리 장부는 둘이 '우리'로 쓴 돈만(달력과 같은 범위)
    const s = bookSum(p); cap = `${esc(usName())} ${spentCap(p)}`; v = s.v; sub = [`내가 ${wonMs(s.v - s.you)}`, `${esc(pName())} ${wonMs(s.you)}`]; p.M = 0;
  } else if (p.M) { cap = `${calMonth(p) ? mo : md(p.end) + '까지'} 남은 돈${p.base ? ' <small class="base">석 달 평균 기준</small>' : ''}`; v = left; sub = [`쓴 돈 ${wonMs(p.spent)}`, fut]; }
  else {
    cap = spentCap(p); v = p.spent;
    const pp = period(addDays(p.start, -1)), lm = spentIn(pp.start, pp.end);
    sub = [lm > 0 ? `${calMonth(pp) ? '지난달은' : `지난 ${md(pp.start)}~${md(pp.end)}은`} ${wonMs(lm)} 썼어요` : `${bookSrc().filter((t) => t.date >= p.start && t.date <= T).length}건`, fut];
  }
  if (!cc.missing && !extraAsks().length && myTx().length && !notiOff()) cap += ` <span class="okc">${ic('check', 's')}확인할 거 없음</span>`;
  const nl = laterItems().length; if (nl) cap += ` <button class="latc" data-act="todo-later">나중에 볼 거 <b class="num">${nl}</b>${ic('right', 's')}</button>`;
  const tog = couple() ? `<button class="scope" data-act="lscope" aria-label="장부 바꾸기">${UI.lscope === 'us' ? '◐ ' + esc(usName()) + ' 장부' : '● 내 장부'} ▾</button>` : '';
  return `<section class="bbig"${couple() && UI.lscope === 'us' ? '' : ' data-act="exact" role="button" aria-label="계산 근거 보기"'}>
    ${tog}<p class="cap">${cap}</p><p class="n ${p.M && left < 0 ? 'over' : ''}" data-roll="${p.M ? 'left' : 'spent'}" data-v="${v}">${about}${bigNum(v)}</p>
    <p class="s">${sub.filter(Boolean).join(' · ')}</p></section>`;
}
function viewBook() {
  const cc = completeness();
  const p = monthPlan(), left = p.free - p.todayS;
  const why = UI.exact && !(couple() && UI.lscope === 'us') ? `<dl class="why">${p.M ? `<dt>${p.base ? '지난 석 달 평균' : '한 달 예산'}</dt><dd>${won(p.M)}</dd>` : ''}<dt>쓴 돈 <small>이체·저축·카드값·환불 뺌</small></dt><dd>${p.M ? '−' : ''}${won(p.spent)}</dd>${p.paid ? `<dt>갚은 원금</dt><dd>−${won(p.paid)}</dd>` : ''}${p.moved ? `<dt>옮긴 돈(매달 이체)</dt><dd>−${won(p.moved)}</dd>` : ''}<dt>나갈 돈(고정·할부·대출·예정)</dt><dd>${p.M ? '−' : ''}${won(p.futureFix)}</dd>${p.save ? `<dt>저축 목표</dt><dd>−${won(p.save)}</dd>` : ''}${p.M ? `<dt>남은 돈</dt><dd>${won(left)}</dd>` : ''}<dt>기간</dt><dd>${md(p.start)} ~ ${md(p.end)}</dd></dl>` : '';
  UI._pk = peekLine(); const peek = ''; // 버저의 한마디도 아래 말풍선(bzAsk)에서
  const mv = OLD_HOST ? `<button class="todo-row" data-act="move-go"><span class="tile">${ic('link')}</span><span class="tn"><b>새 주소로 옮겨요</b><small>누르면 기록을 그대로 들고 mybudger.vercel.app로 가요</small></span>${ic('right', 's')}</button>` : '';
  if (!myTx().length && !S.sample && UI.lscope !== 'us') return wide() ? two(`${mv}${bookBig(cc)}${bookIn()}`, fillInHTML()) : `${mv}${bookBig(cc)}${peek}${bookIn()}${fillInHTML()}<div class="bbar-sp"></div>`;
  if (UI.srch && !wide()) return `${mv}${bookBig(cc)}${bookList(p)}`;
  const nx = nextTax();
  const tax = nx ? `<button class="nxt" data-act="tax-go"><b class="num">${+nx.on.slice(5, 7)}.${+nx.on.slice(8)}</b><span>${esc(nx.t)}</span>${nx.amt ? `<em class="num">${esc(nx.amt)}</em>` : ''}${ic('right', 's')}</button>` : '';
  if (wide()) return two(`${mv}${bookBig(cc)}${why}${owedRow()}${UI.lscope === 'us' ? '' : bookIn()}${bookCal(nx)}${bodyRows()}${careNext()}${tax}${choresHTML()}${dedBar()}`, bookList(p), 'pcbook');
  return `${mv}${bookBig(cc)}${why}${owedRow()}${UI.lscope === 'us' ? '' : bookIn()}${bookCal(nx)}${bodyRows()}${careNext()}${tax}${choresHTML()}${peek}${dedBar()}<div id="instSlot"></div><div class="bbar-sp"></div>`;
}
/* F '버저가 해 둔 일': 사람이 챙기기 귀찮던 것 (곧 나갈 고정 지출·할부 남은 돈·두 번 결제 같은 것·지역화폐 잔액). 있는 것만, 4줄까지 */
/* 달력 아래 몸 리듬 두 줄(12-24 되살림): 짝꿍이 직접 켠 케어 주간(날짜만 옴)과 내 몸 리듬 오늘. 내 것은 이 폰에서만 계산하고 보여 준다 */
function bodyRows() {
  { const p = bookPeriod(); if (p.start > today() || p.end < today()) return ''; }
  const T = today(), out = [], row = (tag, icon, t, s, more) => `<${tag} class="ch-r body-r"><span class="ch-i">${ic(icon, 's')}</span><span class="ch-t"><b>${t}</b><small>${s}</small></span>${more}</${tag.split(' ')[0]}>`;
  const ca = couple() && S.pprof?.care;
  if (ca && T >= ca.from && T <= ca.to) out.push(row('div', 'heart', `${esc(pName())}님 컨디션 케어 주간 · ${md(ca.from)}~${md(ca.to)}`, '따뜻한 차 한 잔, 집안일 하나를 먼저 맡아 볼까요?', ''));
  const cy = UI.lscope === 'us' ? null : cycleInfo();
  const two = (t, s, act, l) => `<div class="ch-r body-r two"><button class="ch-m" data-act="cycle"><span class="ch-i">${ic('drop', 's')}</span><span class="ch-t"><b>${t}</b><small>${s}</small></span></button><button class="btn" data-act="${act}">${l}</button></div>`;
  if (cy && cy.late !== null) out.push(two(cy.late ? `생리 예정일이 ${cy.late}일 지났어요` : '오늘쯤 생리 예정이에요', '시작하면 눌러 주세요 · 이 폰에만', 'cy-start', '시작했어요'));
  else if (cy && cy.phase === 'mens' && !cy.ended) out.push(two(`생리 ${cy.day}일째`, `보통 ${GGBCycle.stats(S.cycle, T).plen}일 · 이 폰에만`, 'cy-end', '끝났어요'));
  else if (cy && cy.phase !== 'mens' && diffDays(T, cy.next) <= 3) out.push(two(`${cy.day}일차 · 다음 생리 ${md(cy.next)}`, `D-${diffDays(T, cy.next)} · PMS 예상 기간, 사고 싶은 건 하루 두고 봐요`, 'cy-start', '시작했어요'));
  else if (cy) {
    const s = cy.phase === 'mens' ? '생리 마지막 날 · 이 폰에만' : cy.pms ? 'PMS 예상 기간 · 사고 싶은 건 하루 두고 봐요' : cy.fertile ? `가임기 ${md(cy.fertileFrom)}~${md(cy.fertileTo)}` : T < cy.fertileFrom ? `가임기는 ${md(cy.fertileFrom)}부터 · 이 폰에만` : '몸 리듬 · 이 폰에만';
    out.push(row('button data-act="cycle"', 'drop', `${cy.day}일차 · 다음 생리 ${md(cy.next)}`, s, `<em class="num">D-${diffDays(T, cy.next)}</em>`));
  } else if (UI.lscope !== 'us' && S.cycle.on) out.push(row('button data-act="cycle"', 'drop', '마지막 생리는 언제 시작했어요?', '날짜 하나면 다음 예정일을 알려 드려요 · 이 폰에만', ic('right', 's')));
  return out.length ? `<section class="chores" aria-label="몸 리듬">${out.join('')}</section>` : '';
}
function choresHTML() {
  { const p = bookPeriod(); if (UI.lscope === 'us' || p.start > today() || p.end < today()) return ''; }
  const T = today(), rows = [];
  const fl = S.flowLog; if (fl && !fl.seen) rows.push({ ic: 'swap', t: `쓴 돈 계산을 바로잡았어요 · ${fl.n}건`, s: '카드값·적금·투자 이체·ATM 인출·적금 만기는 쓴 돈·수입이 아니에요', v: wonMs(fl.amt), act: 'flowlog' });
  for (const o of (S.owedLog || []).filter((o) => o.d >= addDays(T, -1)).slice(-2).reverse()) rows.push({ ic: 'in', t: o.text, s: '받을 돈 · 버저가 알아서', v: '', act: 'owed' });
  const dup = inboxTx().filter((t) => t.askDup);
  if (dup.length) rows.push({ ic: 'copy', t: '두 번 결제된 것 같아요', s: dup.slice(0, 2).map((t) => `${t.merchant || '가게'} ${md(t.date)}`).join(' · '), v: won(dup[0].amt), act: 'todo' });
  const up = (S.recur || []).filter((r) => !r.off && r.tpl.t !== 'in').map((r) => ({ r, d: GGBCore.occurrenceAfter(r.rule, r.last) })).filter((x) => diffDays(T, x.d) >= 0 && diffDays(T, x.d) <= 7).sort((a, b) => a.d.localeCompare(b.d));
  if (up.length) rows.push({ ic: 'refresh', t: up.length === 1 ? `${up[0].r.tpl.merchant || '고정 지출'} · ${md(up[0].d)} 나가요` : `곧 나갈 고정 지출 ${up.length}개`, s: up.length === 1 ? '달력에 점선으로 미리 보여요' : up.map((x) => `${x.r.tpl.merchant || '고정'} ${md(x.d)}`).join(' · '), v: wonMs(up.reduce((a, x) => a + x.r.tpl.amt, 0)) });
  const inst = {}; for (const t of myTx()) if (t.installment && t.date > T) { const g = inst[t.installment.gid] ||= { m: t.merchant, left: 0, n: 0, per: t.amt, months: t.installment.months, last: t.date, day: +t.date.slice(8) }; g.left += t.amt; g.n++; if (t.date > g.last) g.last = t.date; }
  const ig = Object.values(inst).sort((a, b) => b.left - a.left);
  if (ig.length) { const g = ig[0]; rows.push({ ic: 'card', t: `할부 ${g.months - g.n}/${g.months} · 남은 돈${ig.length > 1 ? ` 외 ${ig.length - 1}건` : ''}`, s: `${g.m || '할부'} · 매달 ${g.day}일 ${wonMs(g.per)} · ${+g.last.slice(5, 7)}월에 끝`, v: wonMs(ig.reduce((a, x) => a + x.left, 0)) }); }
  // 실제로 쓰는 지역화폐만(충전이나 결제 기록이 있을 때)
  const locals = liveAccs().filter((a) => a.kind === 'local' && a.owner !== 'us' && myTx().some((t) => t.acc === a.id || t.to === a.id));
  if (locals.length) { const b = balances(), bal = locals.reduce((a, x) => a + (b[x.id] || 0), 0); rows.push({ ic: 'coin', t: `지역화폐 잔액${bal < 10000 ? ' · 얼마 안 남았어요' : ''}`, s: `충전 인센티브로 지금까지 ${wonMs(localSaved())} 아꼈어요`, v: wonMs(bal), act: 'fin' }); }
  if (!rows.length) return '';
  return `<section class="chores" aria-label="버저가 해 둔 일"><p class="ch-h">버저가 해 둔 일 <b class="num">${Math.min(4, rows.length)}</b></p>${rows.slice(0, 4).map((r) => `<${r.act ? `button ${r.act === 'fin' ? 'data-tab="fin"' : `data-act="${r.act}"`}` : 'div'} class="ch-r"><span class="ch-i">${ic(r.ic, 's')}</span><span class="ch-t"><b>${esc(r.t)}</b><small>${esc(r.s)}</small></span><em class="num">${esc(r.v)}</em></${r.act ? 'button' : 'div'}>`).join('')}</section>`;
}
/* 전체 기록 거르기(12-24 되살림): 누가 냈나·종류. 지금 목록에 있는 것만 단추로, 다시 누르면 풀림 */
const BF_KIND = [['spend', '지출', (t) => t.t === 'spend'], ['in', '입금', (t) => t.t === 'in'], ['out', '출금', (t) => t.t === 'out'], ['xfer', '이체', (t) => t.t === 'xfer' || t.t === 'repay'], ['local', '지역화폐', (t) => t.t === 'charge' || !!t.local || acc(t.acc)?.kind === 'local'], ['refund', '환불', (t) => t.t === 'refund']];
const bfWho = () => (couple() ? [['me', myName(), (t) => !t.partner], ...(UI.lscope === 'us' ? [] : [['us', usName(), (t) => t.forUs]]), ['you', pName(), (t) => t.partner]] : []);
function bookFilter(arr) {
  const F = (UI.bf ||= {}), W = bfWho();
  const who = W.filter(([k, , f]) => F.who === k || arr.some(f)), kind = BF_KIND.filter(([k, , f]) => F.kind === k || arr.some(f));
  const w = W.find(([k]) => k === F.who), x = BF_KIND.find(([k]) => k === F.kind);
  const out = arr.filter((t) => (!w || w[2](t)) && (!x || x[2](t)));
  const chip = (g, k, l) => `<button class="chip" data-bf="${g}" data-k="${k}" aria-pressed="${F[g] === k}">${esc(l)}</button>`;
  const a = who.length > 1 || w ? who.map(([k, l]) => chip('who', k, l)) : [], b = kind.length > 1 || x ? kind.map(([k, l]) => chip('kind', k, l)) : [];
  const v = out.filter((t) => t.date <= today()).reduce((s, t) => s + spendVal(t), 0), inc = out.filter((t) => t.date <= today()).reduce((s, t) => s + incVal(t), 0);
  return { out, on: !!(w || x), html: a.length || b.length ? `<div class="filters bf" role="group" aria-label="거르기">${a.join('')}${a.length && b.length ? '<i class="bf-l"></i>' : ''}${b.join('')}</div>${w || x ? `<p class="bf-n num">${out.length}건${v ? ` · 쓴 돈 ${won(v)}` : ''}${inc ? ` · 들어온 돈 ${won(inc)}` : ''}</p>` : ''}` : '' };
}
// 당겨서 여는 전체 장부: 찾기 + 목록 + 버저에게 묻기 (AI 없이 폰 안에서 찾음)
function bookList(p) {
  // 달력과 같은 틀(같은 머리 줄·같은 달·같은 합계), 칸 대신 줄로만 바뀜 (사용자 12-22 "달력과 왔다 갔다 할 때 일관성")
  const P = bookPeriod(), m = +(P.start <= today() && today() <= P.end ? today() : P.start).slice(5, 7);
  const find = `<label class="pullq" id="pullq">${ic('search', 's')}<input id="q" type="search" placeholder="가게·금액·메모" value="${esc(UI.q)}" enterkeyhint="search" aria-label="기록 찾기"></label>`;
  // 넓은 화면: 달력이 옆에 늘 있으니 머리 줄·달력 단추·아래 입력줄 없이 찾기와 줄만
  if (wide()) return `<section class="bcal2 blist" aria-label="${bookName(P)} 기록"><div class="bcal-f">${find}</div><div id="bres" class="pcs">${bookRes()}</div></section>`;
  return `<section class="bcal2 blist" aria-label="${bookName(P)} 기록">
    ${bookHead(P)}
    <div class="bcal-f"><button data-act="srch">${ic('calendar', 's')}<span>달력</span></button>${find}</div>
    <div id="bres">${bookRes()}</div></section>
    <div class="askdock">${inBar('inForm', 'inTxt', UI.inTxt, `적기 · 묻기 · ${m}월 카페 얼마?`)}</div>
    <div class="bbar-sp"></div>`;
}
// 찾은 결과만: 찾기 칸에 쓰는 동안 이 부분만 다시 그린다(칸까지 갈아 끼우면 PC에서 한글이 조합 중에 깨짐)
function bookRes() {
  const P = bookPeriod(); let arr = bookSrc().filter((t) => t.date >= P.start && t.date <= P.end);
  if (UI.q) { const q = UI.q.toLowerCase().replace(/[,원\s]/g, ''); arr = bookSrc().filter((t) => `${t.merchant} ${t.memo} ${cat(t.cat).name} ${acc(t.acc)?.name || ''} ${t.amt}`.toLowerCase().replace(/\s/g, '').includes(q)); }
  const bf = bookFilter(arr); arr = bf.out.sort(sortTx);
  const groups = {}; for (const t of arr) (groups[t.date] ||= []).push(t);
  const tl = Object.entries(groups).map(([d, ts]) => `<h2 class="sec" data-day="${d}"><span>${dayLabel(d)}</span><span class="num">${(() => { const v = ts.reduce((a, t) => a + spendVal(t), 0); return v ? '−' + won(v) : ''; })()}</span></h2><div class="grp">${ts.map(txRow).join('')}</div>`).join('')
    + (!arr.length ? `<div class="empty"><b>${bf.on ? '고른 조건에 맞는 기록이 없어요' : UI.q ? '찾는 기록이 없어요' : calMonth(P) ? '이 달은 기록이 없어요' : '이 기간엔 기록이 없어요'}</b></div>` : '');
  return `${bf.html}
    ${UI.q ? `<button class="askbz" data-say="${esc(UI.q)}">${ic('chat', 's')}<span>버저에게 묻기 · “${esc(UI.q)}”</span></button>` : ''}
    <div class="tl">${tl}</div>`;
}
/* 달력: 월요일 시작, 칸에 만 단위 금액, 오늘은 밝은 노랑 테두리, 챙길 날은 밝은 노랑 칸, 앞날은 나갈 돈 점선 상자 */
function bookCal(nx) {
  const P = bookPeriod(), n = diffDays(P.start, P.end) + 1, first = (parseD(P.start).getDay() + 6) % 7;
  const src = bookSrc().filter((t) => t.date >= P.start && t.date <= P.end);
  const T = today();
  // 오늘 뒤 날짜(앞으로 나갈 할부 등)는 쓴 돈이 아니라 점선(fut)으로만
  const by = {}, yo = new Set(), top = {}; for (const t of src) if (t.date <= T) { if (spendVal(t) > 0 && !t.hidden && !(top[t.date]?.v >= spendVal(t))) top[t.date] = { v: spendVal(t), n: t.merchant || cat(t.cat).name, c: t.cat }; by[t.date] = (by[t.date] || 0) + spendVal(t); if (t.partner && spendVal(t)) yo.add(t.date); }
  const fut = UI.lscope === 'us' ? {} : futureByDay(P);
  const cc = completeness(); const miss = new Set(cc.items.filter((i) => i.kind === 'quiet').map((i) => i.date));
  const care = careDays(P, nx);
  let cells = ''; for (let i = 0; i < first; i++) cells += '<span class="c e"></span>';
  for (let k = 0; k < n; k++) {
    const ds = addDays(P.start, k), m = +ds.slice(5, 7), d = +ds.slice(8), v = by[ds] || 0, f = fut[ds], future = ds > T, k1 = care[ds];
    const amt = v > 0 ? `<em class="num">${calAmt(v)}</em>` : f ? `<i class="pr num">${calAmt(f.v)}</i>` : '';
    cells += `<button class="c${ds === T ? ' td' : ''}${future ? ' f' : ''}${miss.has(ds) ? ' m' : ''}${k1 ? ' care' : ''}" data-calday="${ds}" aria-label="${m}월 ${d}일${v ? ' ' + won(v) : ''}${yo.has(ds) ? ` ${esc(pName())} 몫 포함` : ''}${f ? ' 나갈 돈 ' + won(f.v) : ''}${k1 ? ' 챙길 날 ' + esc(k1.map((x) => x.name).join(', ')) : ''}"><span class="num">${d === 1 && k ? `${m}.1` : d}${yo.has(ds) ? '<i class="yo"></i>' : ''}</span>${k1 ? `<u>${esc(k1[0].tag)}${k1.length > 1 ? '+' : ''}</u>` : ''}${top[ds] && !k1 ? `<small class="mer">${esc(top[ds].n)}</small>${hueTile(top[ds].c)}` : ''}${amt}</button>`;
  }
  const tot = Object.values(by).reduce((a, v) => a + v, 0), ftot = Object.values(fut).reduce((a, f) => a + f.v, 0);
  return `<section class="bcal2" aria-label="${bookName(P)} 달력">
    ${bookHead(P, ftot ? `<i class="pr">나갈 돈 ${wonMs(ftot)}</i>` : '')}
    <div class="g">${['월', '화', '수', '목', '금', '토', '일'].map((w) => `<b>${w}</b>`).join('')}${cells}</div>
    <div class="bcal-f"><button data-act="srch">${ic('list', 's')}<span>전체 기록 · 찾기</span></button>${tot ? `<button data-act="stats" data-ym="${UI.ym}">${ic('chart', 's')}<span>${calMonth(P) ? '' : +UI.ym.slice(5) + '월 '}어디에 썼나</span></button>` : ''}</div></section>`;
}
/* 하루 = 영수증 한 장 (A). 품목이 없으면 품목 줄은 숨김. 줄을 누르면 그 기록 */
function sheetDay(ds) {
  const list = bookSrc().filter((t) => t.date === ds).sort(sortTx);
  const fut = (UI.lscope === 'us' ? {} : futureByDay({ start: ds, end: ds }))[ds];
  const care = careDays({ start: ds, end: ds }, nextTax())[ds] || [];
  const tot = list.reduce((a, t) => a + spendVal(t), 0), inc = list.reduce((a, t) => a + incVal(t), 0);
  const dw = '일월화수목금토'[new Date(ds + 'T00:00:00').getDay()];
  const rows = list.map((t) => {
    const sign = t.t === 'in' || t.t === 'refund' ? '+' : SPENDS.has(t.t) ? '−' : '';
    const subs = [];
    for (const it of (t.items || []).slice(0, 4)) subs.push(`<div class="sb"><span>${esc(it.name || '')}${it.qty > 1 ? ' ×' + it.qty : ''}</span><em class="num">${it.amt ? won(it.amt).replace('원', '') : ''}</em></div>`);
    if (t.partner) subs.push(`<div class="sb"><span>${esc(pName())}이(가) 냈어요</span><em></em></div>`);
    if (t.save && t.save > 0) subs.push(`<div class="sb"><span>아낌</span><em class="num">${won(t.save).replace('원', '')}</em></div>`);
    if (t.memo) subs.push(`<div class="sb"><span>✎ ${esc(t.memo)}</span><em></em></div>`);
    return `<button class="r" data-tx="${esc(t.id)}" ${t.partner ? 'data-partner="1"' : ''}><span>${esc(t.hidden ? '금액만 공유' : t.merchant || cat(t.cat).name)}</span><em class="num">${sign}${won(t.amt).replace('원', '')}</em></button>${subs.join('')}`;
  }).join('');
  openSheet(`<div class="rcpt"><div class="slot" aria-hidden="true">${RG ? `<span class="rpk">${RG.badgerSVG('rpeek', { vb: '25 -5 210 210' })}</span>` : ''}<i></i></div><div class="paper">
    <div class="h"><span class="num">${+ds.slice(5, 7)}.${+ds.slice(8)} ${dw}</span><span>BUDGER</span></div>
    ${care.map((x) => (x.act ? `<button class="r care" ${x.act}><span>${esc(x.name)}</span>${ic('right', 's')}</button>` : `<div class="r care"><span>${esc(x.name)}</span></div>`)).join('')}
    ${ds > today() && !tot && !inc ? '' : `<div class="tt num">${tot ? (tot < 0 ? '+' : '−') + Math.abs(tot).toLocaleString('ko-KR') : inc ? '+' + inc.toLocaleString('ko-KR') : '0'}</div>`}${tot && inc ? `<div class="sb"><span>들어온 돈</span><em class="num">+${inc.toLocaleString('ko-KR')}</em></div>` : !tot && inc ? `<div class="sb"><span>쓴 돈 0 · 들어온 돈만 있는 날</span><em></em></div>` : ''}
    ${rows || `<p class="none">${ds > today() ? (care.length ? '' : '아직 오지 않은 날이에요') : '이날은 기록이 없어요'}</p>`}
    ${fut ? `<div class="dash"></div>${fut.n.map((n, i) => `<div class="r f"><span>${esc(n)} <small>예정</small></span><em class="num"></em></div>`).join('')}<div class="sb"><span>나갈 돈</span><em class="num">${fut.v.toLocaleString('ko-KR')}</em></div>` : ''}
  </div></div>
  <div class="rcpt-act"><button class="btn" data-act="put" data-date="${ds}">${ic('put', 's')}이날 넣기</button>${ds <= today() && !list.some((t) => !t.partner) ? `<button class="btn" data-quiet="${ds}">안 쓴 날 맞아요</button>` : ''}${ds > today() ? `<button class="btn" data-act="ev-new" data-date="${ds}">${ic('calendar', 's')}챙길 날 적기</button>` : ''}</div>`);
}
/* 버저 저금통: 늘 잉크 한 덩어리. 남은 비율만큼 옆으로 통통(아래 중심), 넘으면 홀쭉 + 눈 일자. 범위는 CSS 변수 --pig-min/--pig-max */
function piggy(r, over) {
  const k = r < 0 ? 0.5 : Math.max(0, Math.min(1, r));
  const eyes = over ? '<rect class="pw" x="33" y="39" width="8" height="2.6" rx="1.3"/><rect class="pw" x="59" y="39" width="8" height="2.6" rx="1.3"/>' : '<circle class="pw" cx="37" cy="40" r="2.6"/><circle class="pw" cx="63" cy="40" r="2.6"/>';
  return `<div class="piggy${over ? ' over' : ''}" role="img" aria-label="${r < 0 ? '버저' : over ? '생활비를 넘었어요' : `남은 돈 ${Math.round(k * 100)}%`}" style="--k:${over ? 0 : k.toFixed(3)}"><svg viewBox="0 0 100 80"><g class="pg">
    <circle class="pb" cx="27" cy="20" r="8"/><circle class="pb" cx="73" cy="20" r="8"/>
    <path class="pb" d="M10 66C10 34 28 14 50 14S90 34 90 66Z"/>
    <rect class="pw" x="45.5" y="14" width="9" height="36" rx="4.5"/><rect class="pw slot" x="46.5" y="16" width="7" height="9" rx="3"/><g class="eyes">${eyes}</g><ellipse class="pb" cx="50" cy="47" rx="3.4" ry="2.5"/>
    <rect class="pb" x="24" y="64" width="14" height="9" rx="4"/><rect class="pb" x="62" y="64" width="14" height="9" rx="4"/></g></svg></div>`;
}
// 내 장부 = 내 기록 전부 + 짝꿍이 쓴 '우리' 몫(첫 화면 쓴 돈·남은 돈과 같은 범위, monthPlan). 우리 장부 = 둘의 '우리' 기록만.
function bookSrc() { return couple() ? [...(UI.lscope === 'us' ? myTx().filter((t) => t.forUs) : myTx()), ...pTx().filter((t) => t.forUs)] : myTx(); }
function viewToday() {
  const T = today();
  const src = bookSrc(); const list = src.filter((t) => t.date === T).sort(sortTx);
  const nIn = inboxTx().length;
  if (!myTx().length && !S.sample && UI.lscope !== 'us') return fillInHTML();
  return `<h2 class="sec">오늘</h2>${list.length ? `<div class="grp">${list.map(txRow).join('')}</div>` : '<p class="quiet" style="margin:10px 8px 18px">오늘은 아직 기록이 없어요.</p>'}
  ${(() => { const y = src.filter((t) => t.date === addDays(T, -1)).sort(sortTx); return y.length ? `<h2 class="sec">어제</h2><div class="grp">${y.map(txRow).join('')}</div>` : ''; })()}`;
}
/* ───── 홈 ───── */
function venn(s) {
  const W = 360, H = 230, cy = 112;
  if (!couple()) {
    const budget = S.budget || 0, spent = s.me + s.us;
    const pct = budget ? Math.min(1.2, spent / budget) : 0;
    const R = 92, C = 2 * Math.PI * (R + 12);
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="이번 달 지출 ${won(spent)}">
      <circle cx="180" cy="${cy}" r="${R}" style="fill:var(--me);fill-opacity:.12;stroke:var(--me);stroke-width:1.5"/>
      <circle cx="180" cy="${cy}" r="${R + 12}" style="fill:none;stroke:var(--bg3);stroke-width:6"/>
      ${budget ? `<circle cx="180" cy="${cy}" r="${R + 12}" transform="rotate(-90 180 ${cy})" style="fill:none;stroke:${pct > 1 ? 'var(--me)' : 'var(--ink)'};stroke-width:6;stroke-linecap:round;stroke-dasharray:${Math.min(1, pct) * C} ${C}"/>` : ''}
      <text x="180" y="${cy - 8}" text-anchor="middle" class="lbl">${budget ? '예산의 ' + Math.round(pct * 100) + '% 사용' : '이번 달 쓴 돈'}</text>
      <text x="180" y="${cy + 18}" text-anchor="middle" class="amt big">${esc(wonShort(spent))}원</text>
    </svg>`;
  }
  const vMe = Math.max(0, s.me), vUs = Math.max(0, s.us), vYou = Math.max(0, s.you);
  const max = Math.max(vMe + vUs, vYou + vUs, 1);
  const rL = 52 + 46 * Math.sqrt((vMe + vUs) / max);
  const rR = 52 + 46 * Math.sqrt((vYou + vUs) / max);
  const share = vUs / Math.max(1, vUs + Math.min(vMe, vYou));
  const depth = 22 + Math.min(rL, rR) * 0.9 * share;
  const d = rL + rR - depth;
  const cxL = W / 2 - d / 2 - (rL - rR) / 4, cxR = cxL + d;
  const lensX = (cxL + rL + cxR - rR) / 2;
  const meX = Math.max(46, (cxL - rL + (cxR - rR)) / 2), youX = Math.min(W - 46, (cxL + rL + cxR + rR) / 2);
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="나 ${won(vMe)}, ${usName()} ${won(vUs)}, ${pName()} ${won(vYou)}">
    <defs><clipPath id="clL"><circle cx="${cxL}" cy="${cy}" r="${rL}"/></clipPath></defs>
    <g class="hit" data-scope="me"><circle cx="${cxL}" cy="${cy}" r="${rL}" style="fill:var(--me);fill-opacity:.13;stroke:var(--me);stroke-width:1.5"/></g>
    <g class="hit" data-scope="you"><circle cx="${cxR}" cy="${cy}" r="${rR}" style="fill:var(--you);fill-opacity:.13;stroke:var(--you);stroke-width:1.5"/></g>
    <g class="hit" data-scope="us"><circle cx="${cxR}" cy="${cy}" r="${rR}" clip-path="url(#clL)" style="fill:var(--us);fill-opacity:.32"/></g>
    <text x="${meX}" y="${cy - 6}" text-anchor="middle" class="lbl" pointer-events="none">${esc(myName())}</text>
    <text x="${meX}" y="${cy + 15}" text-anchor="middle" class="amt" pointer-events="none">${esc(wonShort(vMe))}</text>
    <text x="${lensX}" y="${cy - 6}" text-anchor="middle" class="lbl" pointer-events="none" style="fill:var(--us-ink)">${esc(usName())}</text>
    <text x="${lensX}" y="${cy + 15}" text-anchor="middle" class="amt" pointer-events="none">${esc(wonShort(vUs))}</text>
    <text x="${youX}" y="${cy - 6}" text-anchor="middle" class="lbl" pointer-events="none">${esc(pName())}</text>
    <text x="${youX}" y="${cy + 15}" text-anchor="middle" class="amt" pointer-events="none">${S.hh || pTx().length ? esc(wonShort(vYou)) : '–'}</text>
  </svg>`;
}

function viewHome() {
  const ym = UI.ym, s = monthSums(ym), prev = monthSums(ymShift(ym, -1));
  const isNow = ym === ymOf(today());
  const total = couple() ? s.me + s.us + s.you : s.me + s.us;
  const prevTotal = couple() ? prev.me + prev.us + prev.you : prev.me + prev.us;
  // 지난달 같은 날짜까지와 비교
  const dom = isNow ? new Date().getDate() : 31;
  const prevSame = [...inMonth(myTx(), ymShift(ym, -1)), ...(couple() ? inMonth(pTx(), ymShift(ym, -1)) : [])].filter((t) => +t.date.slice(8) <= dom).reduce((a, t) => a + spendVal(t), 0);
  const delta = total - (isNow ? prevSame : prevTotal);
  const budget = S.budget || 0;
  const daysIn = new Date(+ym.slice(0, 4), +ym.slice(5), 0).getDate();
  const left = budget - (s.me + s.us);
  const daysLeft = isNow ? daysIn - new Date().getDate() + 1 : 0;
  const todaySpend = myTx().filter((t) => t.date === today()).reduce((a, t) => a + spendVal(t), 0);
  const recent = [...myTx(), ...pTx()].filter((t) => ymOf(t.date) === ym).sort(sortTx).slice(0, 6);

  const nIn = inboxTx().length;
  return `
  ${nIn ? `<button class="inbox-pill" data-act="todo">${ic('msg', 's')}<span>확인할 거 <b class="num">${nIn}</b>건</span>${ic('right', 's')}</button>` : ''}
  <section class="hero calm" aria-label="이번 달">${piggy(budget ? Math.max(0, left) / budget : -1, budget && left < 0)}</section>
  <div class="total">
    <div><div class="muted small">${couple() ? '이번 달 함께 쓴 돈 전체' : '이번 달 쓴 돈'}</div><div class="v num">${won(total)}</div></div>
    ${prevTotal || prevSame ? `<div class="d ${delta > 0 ? 'up' : 'down'} num">${isNow ? '지난달 이맘때보다' : '지난달보다'}<br>${delta > 0 ? '+' : '−'}${won(Math.abs(delta))}</div>` : ''}
  </div>
  ${budget ? `<div class="bar" role="meter" aria-valuemin="0" aria-valuemax="${budget}" aria-valuenow="${s.me + s.us}"><i class="${s.me + s.us > budget ? 'over' : ''}" style="width:${Math.min(100, ((s.me + s.us) / budget) * 100)}%"></i></div>` : ''}
  <div class="kpis">
    <div class="kpi"><span>오늘</span><b>${wonShort(todaySpend)}원</b></div>
    <div class="kpi"><span>${budget ? (isNow ? '하루 예산' : '예산 남음') : '이번 달 수입'}</span><b>${budget ? (isNow && daysLeft > 0 ? wonShort(Math.max(0, left) / daysLeft) + '원' : wonShort(left) + '원') : wonShort(s.inc) + '원'}</b></div>
    <div class="kpi"><span>지역화폐로 아낌</span><b>${wonShort(localSaved(ym))}원</b></div>
  </div>
  <div class="feed">${homeNotes(ym)}</div>
  <h2>최근 내역 <small><button class="btn ghost" data-tab="list">전체 보기</button></small></h2>
  ${recent.length ? recent.map(txRow).join('') : `<div class="empty"><b>아직 기록이 없어요</b>장부의 입력줄에 쓴 돈을 적거나, 카드 문자를 붙여넣어 보세요.<div style="margin-top:12px"><button class="btn primary" data-act="paste">${ic('msg', 's')} 문자 붙여넣기</button></div></div>`}`;
}

function homeNotes(ym) {
  const out = [];
  if (!S.hh && couple() && !S.sample) {
    out.push(`<div class="note you"><div class="ic">${ic('link')}</div><div class="grow"><b>${esc(pName())}님과 연결해 보세요</b><p>초대 링크 하나로 연결돼요. 공유하기로 한 항목만, 암호화해서 보내요.</p><div class="act"><button class="btn" data-act="connect">연결하기</button></div></div></div>`);
  }
  if (couple()) {
    const st = settlement(ym);
    if (st.total > 0) {
      const who = st.diff > 0 ? `${esc(pName())}님이 나에게 <b class="num">${won(st.diff)}</b> 보내면 맞아요` : st.diff < 0 ? `내가 ${esc(pName())}님에게 <b class="num">${won(-st.diff)}</b> 보내면 맞아요` : st.settled ? '정산 완료! 시소가 수평이에요' : '이번 달은 딱 맞아요';
      out.push(`<div class="note us balance"><div class="grow">
        <div class="row"><b class="grow">균형 시소</b><span class="small muted">${st.ratio}:${100 - st.ratio}${S.settle.mode === 'income' ? ' 소득 비례' : S.settle.mode === 'cat' ? ' 카테고리별' : ''}</span></div>
        <button class="seesaw-btn" data-act="seesaw-nums" aria-label="숫자 보기">${seesaw(st)}</button>
        <p class="seesaw-nums" ${UI.nums ? '' : 'hidden'}>${usName()} 지출 ${won(st.total)} · 내가 ${won(st.usMe)} · ${esc(pName())} ${won(st.usYou)}${st.settled ? ` · 정산 ${won(Math.abs(st.settled))}` : ''}</p>
        <p>${who}</p>
        <div class="act">${st.diff ? '<button class="btn" data-act="settle-now">정산하기</button>' : ''}<button class="btn" data-act="settle">비율</button></div></div></div>`);
    }
  }
  const cy = cycleInfo();
  if (cy && ym === ymOf(today())) {
    const dn = diffDays(today(), cy.next);
    const pt = cy.pms
      ? `PMS 예상 기간이에요. 이럴 땐 배달·쇼핑 지출이 늘기 쉬워요. 사고 싶은 건 24시간 장바구니에 먼저 담아 볼까요?`
      : cy.phase === 'mens' ? '월경기예요. 따뜻한 것, 진통제, 위생용품 지출은 나만 보게 자동 기록돼요.'
      : cy.phase === 'ovul' || (today() >= cy.fertileFrom && today() <= cy.fertileTo) ? `가임기예요 (${md(cy.fertileFrom)}~${md(cy.fertileTo)}). 컨디션이 좋은 시기라 계획한 큰 지출을 하기 좋아요.`
      : '컨디션이 안정적인 시기예요.';
    out.push(`<div class="note me"><div class="ic">${ic('drop')}</div><div class="grow"><b>몸 리듬 ${cy.day}일차 · ${PHASE[cy.phase]}</b><p>${pt} 다음 생리 예정 ${md(cy.next)} (D-${dn})</p><div class="act"><button class="btn" data-act="cycle">기록하기</button>${cy.pms ? '<button class="btn" data-act="wish-add">장바구니에 담기</button>' : ''}</div></div></div>`);
  }
  if (S.pprof?.care && today() >= S.pprof.care.from && today() <= S.pprof.care.to) {
    out.push(`<div class="note you"><div class="ic">${ic('heart')}</div><div class="grow"><b>${esc(pName())}님의 컨디션 케어 주간</b><p>${md(S.pprof.care.from)}~${md(S.pprof.care.to)}. ${esc(pName())}님이 직접 공유한 신호예요. 따뜻한 차 한 잔이나 집안일 하나를 먼저 맡아 보는 건 어때요?</p></div></div>`);
  }
  const due = S.wish.filter((w) => !w.state && Date.now() - w.added >= 864e5);
  if (due.length) {
    const w = due[0];
    out.push(`<div class="note"><div class="ic">${ic('clock')}</div><div class="grow"><b>하루가 지났어요. 아직 사고 싶나요?</b><p>${esc(w.name)} · ${won(w.amt)}</p><div class="act"><button class="btn" data-act="wish-buy" data-id="${w.id}">살래요</button><button class="btn" data-act="wish-skip" data-id="${w.id}">안 살래요</button></div></div></div>`);
  }
  const b = balances();
  const locals = S.accs.filter((a) => a.kind === 'local');
  if (locals.length && ym === ymOf(today())) {
    const bal = locals.reduce((a, x) => a + (b[x.id] || 0), 0);
    out.push(`<div class="note local"><div class="ic">${ic('coin')}</div><div class="grow"><b>지역화폐 잔액 <span class="num">${won(bal)}</span></b><p>충전 인센티브로 지금까지 ${won(localSaved())} 아꼈어요.${bal < 10000 ? ' 잔액이 얼마 안 남았어요.' : ''}</p><div class="act"><button class="btn" data-act="charge">충전 기록</button></div></div></div>`);
  }
  if (ym === ymOf(today())) {
    const up = (S.recur || []).filter((r) => !r.off).map((r) => ({ r, date: GGBCore.occurrenceAfter(r.rule, r.last) })).filter((x) => diffDays(today(), x.date) >= 0 && diffDays(today(), x.date) <= 7).sort((a, b) => a.date.localeCompare(b.date));
    if (up.length) out.push(`<div class="note"><div class="ic">${ic('refresh')}</div><div class="grow"><b>곧 나갈 고정 지출 <span class="num">${won(up.reduce((a, x) => a + (x.r.tpl.t === 'in' ? 0 : x.r.tpl.amt), 0))}</span></b><p>${up.map((x) => `${esc(x.r.tpl.merchant || cat(x.r.tpl.cat).name)} ${md(x.date)}`).join(', ')}</p></div></div>`);
  }
  if (ym === ymOf(today())) {
    const known = new Set([...(S.radarSeen || []), ...(S.recur || []).filter((r) => !r.off).map((r) => (r.tpl.merchant || '').replace(/\s+/g, '').toLowerCase())]);
    const cand = GGBCore.radar(myTx(), today(), known)[0];
    if (cand) out.push(`<div class="note"><div class="ic">${ic('refresh')}</div><div class="grow"><b>${esc(cand.merchant)} ${won(cand.amt)}, 3개월째 나가요</b><p>매달 ${cand.day}일 고정 지출로 등록하면 다음부터 알아서 확인할 거에 넣어 드려요.</p><div class="act"><button class="btn" data-radar="${esc(cand.key)}" data-v="yes">등록</button><button class="btn" data-radar="${esc(cand.key)}" data-v="no">아니에요</button></div></div></div>`);
  }
  for (const g of S.goals.filter((g) => !g.deleted && g.date)) {
    const dd = diffDays(today(), g.date);
    if (dd >= 0 && dd <= 30) out.push(`<div class="note us"><div class="ic">${ic('gift')}</div><div class="grow"><b>${esc(g.name)} D-${dd}</b><p>${g.target ? `목표 ${won(g.target)} 중 ${won(g.saved || 0)} 모았어요.` : '미리 준비해 볼까요?'}</p></div></div>`);
  }
  return out.join('');
}
const md = (s) => { const d = parseD(s); return `${d.getMonth() + 1}/${d.getDate()}`; };
const sortTx = (a, b) => (b.date + (b.time || '')).localeCompare(a.date + (a.time || '')) || (b.created || 0) - (a.created || 0);

// 비용처리 메모 (개인사업자만, specs/10 §1): 점 + [사업용|개인|일부] · 계정 · 증빙, 애매하면 속 빈 점 + '확인 필요' + 요약 복사 아이콘
let ENT = null;
function entYear() { const y = today().slice(0, 4); if (ENT && ENT.at === S.txs.length + y) return ENT.v; const v = myTx().filter((t) => t.biz === true && (t.cat === 'food' || t.cat === 'deliv') && t.date.slice(0, 4) === y).reduce((a, t) => a + t.amt, 0); ENT = { at: S.txs.length + y, v }; return v; }
function bizMemo(t, a) {
  if (!S.biz?.on || !window.GGBBiz?.classifyExpense) return '';
  const m = GGBBiz.classifyExpense(t, a, GGBTax.RULES.bizExpense || {}, { entYear: entYear() }); if (!m) return '';
  return `<span class="bmemo${m.short ? ' short' : ''}"><i class="${m.check ? 'o' : ''}" aria-hidden="true"></i>${esc(m.line)}${m.check ? `<em class="chk2" data-taxcheck="${esc(t.id)}" role="button" tabindex="0" aria-label="요약 복사">${ic('copy', 's')}</em>` : ''}</span>`;
}
// 분류·가게 색은 아이콘 칸에만(hue.js). 옮긴 돈·금액만 공유는 회색
const hueTile = (id, style = '') => `<span class="tile hue" style="--hue:${GGBHue.cat(id)}${style}">${ic(catIc(id))}</span>`;
function txTile(t, hidden) {
  if (hidden || t.t === 'xfer' || t.t === 'repay') return `<span class="tile">${ic(hidden ? 'half' : tileIc(t))}`;
  if (t.t === 'charge') return `<span class="tile hue" style="--hue:${GGBHue.kind('local')}">${ic('coin')}`;
  const b = GGBHue.shop(t.merchant);
  return b ? `<span class="tile hue" style="--hue:${b.bg};--hi:${b.ink}"><b class="lg n${b.t.length}" aria-hidden="true">${b.t}</b>` : `<span class="tile hue" style="--hue:${GGBHue.cat(t.cat)}">${ic(tileIc(t))}`;
}
function txRow(t) {
  const mine = !t.partner;
  const hidden = t.hidden;
  const c = hidden ? { name: '금액만 공유', color: '#8a909c' } : cat(t.cat);
  const whoColor = t.forUs ? 'var(--us)' : mine ? 'var(--me)' : 'var(--you)';
  const a = mine ? acc(t.acc) : null;
  const who = t.whoName || pName(); // '눈으로 보기'에선 내 이름
  const title = hidden ? `${esc(who)}님이 금액만 공유한 ${TYPE[t.t]?.l || '지출'}` : esc(t.merchant || t.memo || c.name);
  const sub = [
    t.time,
    hidden ? '' : c.name,
    mine ? (a?.name || '') : who,
    t.t === 'charge' ? `+${wonShort(t.bonus || 0)} 인센티브` : '',
    t.installment ? `할부 ${t.installment.n}/${t.installment.months}` : '',
    t.recurId ? '매달' : '',
    t.back && !t.back.lost ? (t.back.who === 'work' ? '회사' : `${t.back.n}명 나눠 냄`) : '',
    mine && canceled(t) ? '취소됨' : '',
    t.refundOf ? '결제 취소' : '',
  ].filter(Boolean).map(esc).join(' · ');
  const visIc = mine ? (t.share === 'private' ? ic('lock') : t.share === 'amount' ? ic('half') : couple() ? ic('eye') : '') : '';
  const sign = t.t === 'in' || t.t === 'refund' ? '+' : t.t === 'xfer' || t.t === 'charge' || t.t === 'repay' ? '' : '−';
  const cls = t.t === 'in' || t.t === 'refund' ? 'in' : t.t === 'xfer' || t.t === 'charge' || t.t === 'repay' ? 'mute' : '';
  const initial = (c.name || '?').slice(0, 1);
  return `<button class="tx" data-tx="${esc(t.id)}" ${mine ? '' : 'data-partner="1"'}>
    ${txTile(t, hidden)}${couple() ? `<i class="who" style="background:${whoColor}"></i>` : ''}</span>
    <span class="t"><b>${title}</b><span>${visIc}${sub}</span>${mine && !hidden ? bizMemo(t, a) : ''}${mine && !hidden && (t.t === 'in' || t.t === 'out') && t.amt >= 1e7 && window.GGBTips && GGBTips.FAMILY.test(t.merchant || '') ? `<em class="tippill" data-tipopen="family-loan" role="button" tabindex="0">가족에게 빌린 돈이면 이렇게 해요 ${ic('right', 's')}</em>` : ''}</span>
    <span class="a ${cls}">${sign}${won(t.amt)}${backAmt(t) ? `<small>${t.back?.who === 'split' ? '내 몫 ' + won(t.amt - backAmt(t)) : backOpen(t) ? '받을 돈' : '돌려받음'}</small>` : inBack(t) ? '<small>돌려받은 돈</small>' : t.forUs ? `<small>${esc(usName())}</small>` : ''}</span>
  </button>`;
}

/* ───── 내역 ───── */
function viewList() {
  let arr = [...inMonth(myTx(), UI.ym), ...(couple() ? inMonth(pTx(), UI.ym) : [])];
  if (UI.scope === 'me') arr = arr.filter((t) => !t.partner && !t.forUs);
  if (UI.scope === 'us') arr = arr.filter((t) => t.forUs);
  if (UI.scope === 'you') arr = arr.filter((t) => t.partner && !t.forUs);
  if (UI.type !== 'all') arr = arr.filter((t) => (UI.type === 'local' ? t.t === 'charge' || acc(t.acc)?.kind === 'local' || t.local : t.t === UI.type));
  if (UI.q) { const q = UI.q.toLowerCase(); arr = arr.filter((t) => `${t.merchant} ${t.memo} ${cat(t.cat).name} ${acc(t.acc)?.name || ''}`.toLowerCase().includes(q)); }
  arr.sort(sortTx);
  const groups = {};
  for (const t of arr) (groups[t.date] ||= []).push(t);
  const scopes = couple() ? [['all', '전체'], ['me', myName()], ['us', usName()], ['you', pName()]] : [];
  const types = [['all', '모든 종류'], ['spend', '지출'], ['in', '입금'], ['out', '출금'], ['xfer', '이체'], ['local', '지역화폐'], ['refund', '환불']];
  const sum = arr.reduce((a, t) => a + spendVal(t), 0);
  return `
  <div class="search"><input class="input" id="q" type="search" placeholder="가게, 메모, 카테고리 검색" value="${esc(UI.q)}" enterkeyhint="search" aria-label="검색"><button class="btn" data-act="paste" aria-label="문자 붙여넣기">${ic('msg', 's')}</button></div>
  ${scopes.length ? `<div class="filters" role="group" aria-label="누구">${scopes.map(([k, l]) => `<button class="chip" data-scope="${k}" aria-pressed="${UI.scope === k}">${k !== 'all' ? `<i class="sw" style="background:var(--${k})"></i>` : ''}${esc(l)}</button>`).join('')}</div>` : ''}
  <div class="filters" role="group" aria-label="종류" style="margin-top:8px">${types.map(([k, l]) => `<button class="chip" data-type="${k}" aria-pressed="${UI.type === k}">${l}</button>`).join('')}</div>
  <div class="day" style="margin-top:16px"><span>${arr.length}건</span><span class="num">지출 ${won(sum)}</span></div>
  ${Object.keys(groups).length ? Object.entries(groups).map(([d, ts]) => `<div class="day"><span>${dayLabel(d)}</span><span class="num">${won(ts.reduce((a, t) => a + spendVal(t), 0))}</span></div><div class="grp">${ts.map(txRow).join('')}</div>`).join('')
    : `<div class="empty"><b>조건에 맞는 내역이 없어요</b>필터를 바꾸거나 다른 달을 골라 보세요.</div>`}`;
}

/* ───── 분석 ───── */
function viewStats() {
  const ym = UI.ym;
  const mine = inMonth(myTx(), ym), theirs = couple() ? inMonth(pTx(), ym) : [];
  const all = [...mine, ...theirs];
  const byCat = {};
  for (const t of all) { const v = spendVal(t); if (!v) continue; const k = t.hidden ? 'hidden' : t.cat; byCat[k] = (byCat[k] || 0) + v; }
  const cats = Object.entries(byCat).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
  const max = Math.max(1, ...cats.map(([k, v]) => Math.max(v, cat(k).budget || 0)));
  const s = monthSums(ym), p = monthSums(ymShift(ym, -1));
  const tot = s.me + s.us + (couple() ? s.you : 0), ptot = p.me + p.us + (couple() ? p.you : 0);
  // 달력
  const [y, m] = ym.split('-').map(Number);
  const first = (new Date(y, m - 1, 1).getDay() + 6) % 7, days = new Date(y, m, 0).getDate();
  const byDay = {}, whoDay = {};
  for (const t of all) { const d = +t.date.slice(8); byDay[d] = (byDay[d] || 0) + spendVal(t); (whoDay[d] ||= new Set()).add(t.forUs ? 'us' : t.partner ? 'you' : 'me'); }
  const lv = GGBCore.dayLevels(byDay); // 통계에서만: 많이 쓴 날일수록 진하게
  const cy = S.cycle.on ? cycleInfo() : null;
  let cal = [...DOW.slice(1), DOW[0]].map((d) => `<div class="h">${d}</div>`).join('') + '<div></div>'.repeat(first);
  for (let d = 1; d <= days; d++) {
    const v = Math.max(0, byDay[d] || 0);
    const ds = `${ym}-${pad(d)}`;
    const ph = S.cycle.on ? cycleInfo(ds) : null;
    cal += `<div class="c${ds === today() ? ' t' : ''}${lv[d] > 1 ? ' l' + lv[d] : ''}" title="${d}일 ${won(v)}"><b>${d}</b>${v ? `<span style="font-size:9.5px">${wonShort(v)}</span>` : ''}${ph && ph.phase === 'mens' ? '<i class="mens"></i>' : ph && ph.pms ? '<i class="pms"></i>' : ''}</div>`;
  }
  // 상위 가게
  const shops = {};
  for (const t of all) if (isSpendTx(t) && t.merchant && !t.hidden) shops[t.merchant] = (shops[t.merchant] || 0) + t.amt;
  const top = Object.entries(shops).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const whoBar = couple() ? (() => { const T = Math.max(1, s.me + s.us + s.you); return `<div class="bar" style="display:flex;height:12px"><i style="width:${(s.me / T) * 100}%;background:var(--me);border-radius:0"></i><i style="width:${(s.us / T) * 100}%;background:var(--us);border-radius:0"></i><i style="width:${(s.you / T) * 100}%;background:var(--you);border-radius:0"></i></div><div class="legend"><span><i style="background:var(--me)"></i>${esc(myName())} ${won(s.me)}</span><span><i style="background:var(--us)"></i>${usName()} ${won(s.us)}</span><span><i style="background:var(--you)"></i>${esc(pName())} ${won(s.you)}</span></div>`; })() : '';

  return `
  ${whoBar ? `<h2>누가 썼나</h2><div>${whoBar}</div>` : ''}
  ${(() => { const g = {}; for (const t of all) { const v = spendVal(t); if (v > 0) { const k = t.hidden ? 'life' : groupOf(t); g[k] = (g[k] || 0) + v; } } const T = Math.max(1, Object.values(g).reduce((a, b) => a + b, 0));
    return `<h2>고정·생활·즐거움</h2><div class="bar" style="display:flex;height:14px">${Object.keys(GROUPS).map((k) => g[k] ? `<i style="width:${(g[k] / T) * 100}%;background:${GROUPS[k].c};border-radius:0"></i>` : '').join('')}</div>
    <div class="legend">${Object.keys(GROUPS).filter((k) => g[k]).map((k) => `<span><i style="background:${GROUPS[k].c}"></i>${GROUPS[k].l} ${wonK(g[k])}</span>`).join('')}</div>`; })()}
  ${(() => { const bm = {}, ba = {}; for (const t of mine) { const v = spendVal(t); if (v <= 0) continue; const k = (t.merchant || '기타').replace(/\s*·.*$/, ''); bm[k] = (bm[k] || 0) + v; ba[t.acc] = (ba[t.acc] || 0) + v; }
    const top = Object.entries(bm).sort((a, b) => b[1] - a[1]).slice(0, 5), accs = Object.entries(ba).sort((a, b) => b[1] - a[1]);
    return top.length ? `<h2>${couple() ? '내가 ' : ''}많이 쓴 곳</h2><div class="rank">${top.map(([k, v]) => `<button data-q="${esc(k)}"><span>${esc(k)}</span><b class="num">${wonK(v)}</b></button>`).join('')}</div>
    <h2>${couple() ? '내 ' : ''}계좌·카드별</h2><div class="rank">${accs.map(([k, v]) => `<div><span>${esc(acc(k)?.name || '기타')}</span><b class="num">${wonK(v)}</b></div>`).join('')}</div>` : ''; })()}
  ${cats.some(([k]) => cat(k).budget) ? `<h2>예산과 비교 <small>세로선은 예산</small></h2>${cats.filter(([k]) => cat(k).budget).map(([k, v]) => { const c = cat(k); return `<div class="cbar"><span>${esc(c.name)}</span><span class="tr"><i style="width:${(v / max) * 100}%;background:var(--t1)"></i><u style="left:${(c.budget / max) * 100}%"></u></span><b class="${v > c.budget ? 'up' : ''}">${won(v)}</b></div>`; }).join('')}` : ''}
  <h2>지출 달력 <small>${m}.1~${m}.${days}${couple() ? ' · 짝꿍 기록 포함' : ''}</small></h2>${payBase() ? `<p class="small muted" style="margin:-4px 2px 10px">1일부터 말일까지예요. 장부 달력은 월급날부터라 합계가 다를 수 있어요.</p>` : ''}
  <div class="cal">${cal}</div>
  ${S.cycle.on ? '<div class="legend"><span><i class="mens"></i>생리 기간</span><span><i class="pms"></i>PMS 예상</span></div>' : ''}
  ${S.cycle.on ? cycleInsight() : ''}
  ${couple() && top.length ? `<h2>둘이 많이 쓴 곳</h2>${top.map(([n, v], i) => `<div class="cbar"><span style="grid-column:1/3">${i + 1}. ${esc(n)}</span><b>${won(v)}</b></div>`).join('')}` : ''}
  ${(() => { const k = [['지역화폐 인센티브', localSaved(ym)], ['24시간 장바구니로 참음', wishSaved()]].filter(([, v]) => v > 0); return k.length ? `<h2>아낀 돈</h2><div class="kpis" style="grid-template-columns:repeat(${k.length},minmax(0,1fr))">${k.map(([l, v]) => `<div class="kpi"><span>${l}</span><b>${won(v)}</b></div>`).join('')}</div>` : ''; })()}`;
}

function cycleInsight() {
  const sum = { mens: 0, foll: 0, ovul: 0, lut: 0, pms: 0 }, days = { mens: new Set(), foll: new Set(), ovul: new Set(), lut: new Set(), pms: new Set() };
  const from = addDays(today(), -120);
  const catPms = {}, catOther = {};
  for (let d = from; d <= today(); d = addDays(d, 1)) { const c = cycleInfo(d); if (c && c.phase !== 'late') { days[c.phase].add(d); if (c.pms) days.pms.add(d); } }
  for (const t of myTx()) {
    if (t.date < from || !isSpendTx(t)) continue;
    const c = cycleInfo(t.date); if (!c || c.phase === 'late') continue;
    sum[c.phase] += t.amt; if (c.pms) { sum.pms += t.amt; catPms[t.cat] = (catPms[t.cat] || 0) + t.amt; } else catOther[t.cat] = (catOther[t.cat] || 0) + t.amt;
  }
  const avg = (k) => (days[k].size ? sum[k] / days[k].size : 0);
  const base = ['mens', 'foll', 'ovul', 'lut'].reduce((a, k) => a + sum[k], 0) / Math.max(1, ['mens', 'foll', 'ovul', 'lut'].reduce((a, k) => a + days[k].size, 0));
  if (!base) return `<h2>몸 리듬과 소비</h2><div class="card small muted">생리 시작일을 기록하고 지출이 쌓이면, 주기마다 소비가 어떻게 달라지는지 보여 드려요.</div>`;
  const hi = ['mens', 'foll', 'ovul', 'lut'].sort((a, b) => avg(b) - avg(a))[0];
  const pmsUp = avg('pms') && base ? Math.round((avg('pms') / base - 1) * 100) : 0;
  const nonPmsDays = Math.max(1, [...days.mens, ...days.foll, ...days.ovul, ...days.lut].length - days.pms.size);
  const topPms = Object.entries(catPms).map(([k, v]) => [k, v / Math.max(1, days.pms.size) - (catOther[k] || 0) / nonPmsDays]).sort((a, b) => b[1] - a[1])[0];
  return `<h2>몸 리듬과 소비 <small>최근 4개월, 나만 보여요</small></h2>
  <div class="phase">${['mens', 'foll', 'ovul', 'lut'].map((k) => `<div class="${k === hi ? 'hi' : ''}">${PHASE[k]}<b>${wonShort(avg(k))}원</b>하루 평균</div>`).join('')}</div>
  <p class="small muted" style="margin:10px 2px 0">${pmsUp > 5 ? `PMS 예상 기간에는 평소보다 하루 <b style="color:var(--me-ink)">${pmsUp}%</b> 더 썼어요${topPms && topPms[1] > 0 ? `. 특히 <b>${esc(cat(topPms[0]).name)}</b> 지출이 늘었어요` : ''}.` : `주기에 따른 소비 차이가 크지 않아요. 가장 많이 쓴 시기는 ${PHASE[hi]}예요.`}</p>`;
}

/* ───── 우리/설정 ───── */
function viewTogether() {
  const ym = ymOf(today()), b = balances();
  const st = settlement(ym);
  // 재설계(merged-v2): 큰 숫자 하나 + 두 영수증(나·짝꿍 많이 쓴 곳 3) + 정산은 열 때만 + 기념일·공개 범위 줄. 시소 없음
  const top3 = (list) => { const by = {}; for (const t of list) { const v = spendVal(t); if (v > 0) { const k = cat(t.cat).name.split('·')[0]; by[k] = (by[k] || 0) + v; } } return Object.entries(by).sort((x, y) => y[1] - x[1]).slice(0, 3); };
  const mineUs = inMonth(myTx(), ym).filter((t) => t.forUs), yourUs = inMonth(pTx(), ym).filter((t) => t.forUs);
  const rc = (who, nm, v, list, none) => `<div class="rc2${who === '●' ? ' me' : ''}"><p class="n">${who} ${esc(nm)}</p><p class="v num">${bigNum(v)}</p>${list.length ? top3(list).map(([k, x]) => `<p class="r"><span>${esc(k)}</span><em class="num">${calAmt(x)}</em></p>`).join('') : `<p class="r z">${none}</p>`}</div>`;
  const ev = upcoming(60).find((e) => !e.goal);
  const nPriv = inMonth(myTx(), ym).filter((t) => t.share === 'private').length, nShare = inMonth(myTx(), ym).length - nPriv;
  const paid = `<section class="usbig"><p class="cap">${+ym.slice(5)}월 ${esc(usName())} 돈</p><p class="n num">${bigNum(st.total)}</p></section>
    <div class="rcs">${rc('●', '나', st.usMe, mineUs, '아직 없어요')}${rc('○', pName(), st.usYou, yourUs, S.hh ? '아직 없어요' : '연결하면 들어와요')}</div>
    <button class="ann on" data-act="settle-now"><b>정산</b><span>${settleReady() ? '열면 보여요' : S.hh ? '기록 기다리는 중' : '연결하면 계산해요'}</span>${ic('right', 's')}</button>
    ${(() => { const L = (S.asks || []).filter((x) => !x.deleted), todo = L.filter((x) => x.from === 'partner' && !x.ans).length, news = L.filter((x) => x.from === 'me' && x.ans && !x.seen).length; return `<button class="ann" data-act="asks"><b>궁금해요</b><span>${todo ? `${esc(pName())}님이 물었어요 <b class="num">${todo}</b>` : news ? `답이 왔어요 <b class="num">${news}</b>` : '서로 물어보기'}</span>${ic('right', 's')}</button>`; })()}
    ${ev ? `<button class="ann" data-ev="${ev.id}"><b class="num">${+ev.on.slice(5, 7)}.${+ev.on.slice(8)}</b>${esc(ev.title)} · 공유 달력${ic('right', 's')}</button>` : ''}
    <button class="ann" data-act="rules"><em class="wide">나만 보기 <b class="num">${nPriv}건</b> · ${esc(usName())} 공유 <b class="num">${nShare}건</b></em><em class="narrow">나만 <b class="num">${nPriv}</b> · ${esc(usName())} <b class="num">${nShare}</b></em><span>공개 범위</span>${ic('right', 's')}</button>`;
  const bal = '';
  // 우리 재무: 공동 계좌·함께 갚는 대출·함께 모으기
  const uAcc = liveAccs().filter((a) => a.owner === 'us'), uLoan = (S.loans || []).filter((l) => !l.done && l.owner === 'us'), goals = S.goals.filter((g) => !g.deleted);
  const fin = `<h2>${esc(usName())} 재무 <small><button class="btn ghost" data-act="us-add">추가</button></small></h2>
    ${uAcc.length || uLoan.length || goals.length ? `<div class="list">
      ${uAcc.map((a) => `<button class="li" data-acc="${a.id}">${ic(a.kind === 'card' ? 'card' : 'bank')}<span class="t">${esc(a.name)}<small>${a.kind === 'card' ? '이번 달 쓴 돈 ' + wonK(Math.max(0, inMonth(myTx(), ym).filter((t) => t.acc === a.id && t.date <= today()).reduce((x, t) => x + spendVal(t), 0))) : balKnown(a, b) ? '잔액 ' + won(b[a.id] || 0) : '잔액 모름'}</small></span></button>`).join('')}
      ${uLoan.map((l) => `<button class="li" data-loan="${l.id}">${ic('loan')}<span class="t">${esc(l.name)}<small>잔액 ${wonK(l.bal)} · 월 ${wonK(loanRow(l).pay)}</small></span>${ic('right', 's')}</button>`).join('')}
      ${goals.map((g) => `<button class="li" data-act="goals">${ic('target')}<span class="t">${esc(g.name)}<small>${wonK(g.saved || 0)}${g.target ? ` / ${wonK(g.target)}` : ''}</small></span></button>`).join('')}</div>`
    : `<p class="quiet">공동 통장·카드, 함께 갚는 대출, 함께 모으는 돈을 여기 모아요.</p>`}`;
  // 우리 장부: 둘의 '우리' 기록
  const arr = [...new Map([...myTx().filter((t) => t.forUs), ...pTx().filter((t) => t.forUs)].filter((t) => ymOf(t.date) === ym).map((t) => [t.id, t])).values()].sort(sortTx);
  const groups = {}; for (const t of arr) (groups[t.date] ||= []).push(t);
  const tl = Object.entries(groups).map(([d, ts]) => `<h2 class="sec" data-day="${d}"><span>${dayLabel(d)}</span><span class="num">${(() => { const v = ts.reduce((a, t) => a + spendVal(t), 0); return v ? '−' + won(v) : ''; })()}</span></h2><div class="grp">${ts.map(txRow).join('')}</div>`).join('');
  const conn = !S.hh ? `<button class="btn block" data-act="connect" style="margin-top:14px">${ic('us', 's')}${esc(pName())}님과 연결</button>` : '';
  const book = `<h2>${esc(usName())} 장부</h2>
  ${arr.length ? `<div class="tl">${tl}</div>` : `<p class="quiet">기록할 때 '${esc(usName())} 지출'을 켜면 여기 같이 쌓여요.</p>`}`;
  if (wide()) return two(`${paid}${conn}${fin}`, `${calendarHTML()}${book}`);
  return `${paid}${bal}
  ${conn}
  ${fin}
  ${calendarHTML()}
  ${book}
  <div class="bbar-sp"></div>`;
}
/* 설정(이름을 눌러 들어옴): 맨 위 내 카드 → 자주 바꾸는 돈 계획 → 묶음 5개(눌러 들어감) → 의견·약속·버전.
   전에는 32줄을 한 장에 늘어놓았고 '한 달 예산'과 '한 달 생활비'가 같은 걸 두 번 열었음(사용자 12-20 "나열만 된 거 아냐?") */
const SET_SUBS = { us: '함께 쓰기', fill: '기록 채우기', buzz: '버저와 알림', keep: '사생활과 데이터', apps: '연결과 앱' };
const setRow = (act, icon, t, sub, chev = true, extra = '') => `<button class="li" ${act.startsWith('vn:') ? `data-vn="${act.slice(3)}"` : `data-act="${act}"`}${extra}>${ic(icon)}<span class="t">${t}<small>${sub}</small></span>${chev ? ic('right', 's') : ''}</button>`;
const subRow = (k, icon, sub) => `<button class="li" data-tab="set" data-sub="${k}">${ic(icon)}<span class="t">${SET_SUBS[k]}<small>${sub}</small></span>${ic('right', 's')}</button>`;
function setSubHTML(k) {
  const on = (x) => (x ? '켜짐' : '꺼짐');
  if (k === 'us') {
    const sync = S.hh ? (GGBSync.online() ? `실시간 연결됨${S.sync.last ? ' · ' + new Date(S.sync.last).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' }) : ''}` : '서버 없이 코드로 주고받는 중') : '아직 연결 전';
    return `<div class="list">
      ${setRow('connect', 'us', `${esc(pName())}님과 연결`, esc(sync))}
      ${S.hh ? setRow('share-ask', 'eye', '무엇을 보여 줄까', { us: usName() + ' 지출만', rules: '버저 제안대로', none: '아직 다 나만' }[S.shareAns] || '아직 안 정함 · 다 나만') : ''}
      ${setRow('rules', 'half', '공개 범위 규칙', '카테고리·계좌마다 보여 줄 범위')}
      ${setRow('pview', 'eye', `${esc(pName())}님 눈으로 보기`, `${esc(pName())}님에게 보이는 화면 미리 보기`)}
      ${setRow('settle', 'scale', '정산 비율', `${esc(myName())} ${S.settle.ratio} : ${100 - S.settle.ratio} ${esc(pName())}`)}
    </div>
    <p class="small muted" style="margin:14px 2px 0">공유하기로 한 항목만 암호화해서 ${esc(pName())}님에게 전달되고, 서버는 내용을 읽을 수 없어요.</p>`;
  }
  if (k === 'fill') return `<h2>채우는 길</h2><div class="list">
      ${setRow('auto', 'auto', '문자·알림 자동 입력', '안드로이드 공유, 아이폰 단축어 설정법')}
      ${setRow('shot', 'photo', '캡처·사진으로 채우기', '카드·은행 앱 거래내역 캡처를 여러 장 한 번에')}
      ${setRow('import', 'down', '은행·카드 내역 파일', '엑셀·CSV로 지난 기록을 한 번에')}
      ${!linkShow() ? '' : setRow('link', 'card', '은행·카드 연결', (S.links || []).length ? S.links.map((l) => esc(l.name)).join(', ') : '은행·카드사에서 바로 가져오기')}
    </div>
    <h2>버저가 알아서</h2><div class="list">
      ${setRow('auto-small', 'check', '확실한 문자·알림은 바로 기록', S.autoRules.small ? '켜짐 · 되돌리기 가능, 애매하면 물어봐요' : '꺼짐 · 모두 확인할 거에서 물어봐요', false)}
      ${setRow('auto-recur', 'refresh', '고정 지출은 날짜에 자동 기록', S.autoRules.recur ? '켜짐' : '꺼짐 · 확인할 거에서 물어봐요', false)}
    </div>`;
  if (k === 'buzz') return `<div class="list">
      ${setRow('notify', 'bell', '결제 직후 한 줄 알림', S.notify.on ? `켜짐 · 하루 최대 ${S.notify.max}개 · 밤 11시~아침 8시엔 조용히` : '예: "점심 12,000원 · 이번 달 82만 원 남음"', false)}
      ${setRow('wish', 'clock', '24시간 장바구니', `사기 전에 하루 기다려 보기 · ${S.wish.filter((w) => !w.state).length}개 대기`)}
      ${setRow('bz-deco', 'cloud', '버저 계절·날씨', S.bzDeco === false ? '꺼짐' : `켜짐 · ${(S.wxCity === undefined ? '서울' : S.wxCity) ? (S.wxCity === undefined ? '서울' : S.wxCity) + ' 날씨' : '날씨는 끔'}`)}
      ${setRow('chat-clear', 'trash', '버저 대화 지우기', `대화 기록은 이 폰에만 있어요 · ${S.chat.length}개`, false)}
    </div>`;
  if (k === 'keep') return `<div class="list trustrows">
      ${setRow('trust', 'lock', '내 데이터 지키기', '버저가 보낸 것 · 문제 보내기 · 전부 지우기')}
      ${setRow('pin', 'lock', '앱 잠금', S.pin ? '켜짐 · 숫자 4자리' : '꺼짐')}
    </div>
    <h2>꺼내고 옮기기</h2><div class="list">
      ${setRow('account', 'phone', '폰·PC 같은 장부로', acctLine())}
      ${setRow('backup', 'copy', '백업과 복원', '로그인 없이 옮길 때 · 모든 기록을 텍스트로')}
      ${setRow('csv', 'share', 'CSV로 내보내기', '엑셀·구글 시트에서 열려요', false)}
      ${S.sample ? setRow('clear-sample', 'trash', '예시 데이터 지우고 시작하기', '둘러보기용 내역을 모두 지워요', false) : ''}
    </div>
    <p class="small muted" style="margin:14px 2px 0">기록은 이 폰에 저장돼요. ${gOn() ? "내 다른 기기로는 잠근 암호문으로만 오가요. 몸 리듬은 밖으로 나가지 않아요." : "'나만' 기록과 몸 리듬은 폰 밖으로 나가지 않아요."}</p>`;
  if (k === 'apps') return `<div class="list">
      ${isStandalone() ? '' : setRow('install', 'phone', '홈 화면에 앱으로 설치', '아이콘 눌러 바로 열기')}
      ${setRow('vn:open', 'link', 'VinUS 연결', vnOn() ? '연결됨 · 술 산 건 셀러로, VinUS 구매는 장부로' : '와인·위스키 산 걸 VinUS 셀러로')}
      ${S.me.sex === 'f' ? setRow('cycle', 'drop', '몸 리듬 가계부', S.cycle.on ? '켜짐 · 기록은 이 폰에만 있어요' : '생리·배란 주기와 소비를 함께 봐요') : ''}
    </div>`;
  return '';
}
function viewSet() {
  if (!wide()) return setMain();
  const k = UI.setSub && SET_SUBS[UI.setSub] && !(UI.setSub === 'us' && !couple()) ? UI.setSub : 'fill';
  UI.setSub = null; const main = setMain(); UI.setSub = k; // 왼쪽은 늘 첫 화면, 오른쪽에 고른 묶음
  return herePC(two(main.replace(`data-sub="${k}"`, `data-sub="${k}" aria-current="true"`), `<h2 class="pch">${SET_SUBS[k]}</h2>${setSubHTML(k)}`));
}
function setMain() {
  if (UI.setSub && SET_SUBS[UI.setSub] && !(UI.setSub === 'us' && !couple())) return setSubHTML(UI.setSub);
  UI.setSub = null;
  const mode = S.me.mode, nm = (S.me.name || '').trim();
  const modeL = { solo: '혼자 써요', dating: '연인과 써요', couple: '부부가 같이 써요' }[mode] || '';
  const pLine = couple() ? (S.hh ? ` · ${esc(pName())}님과 연결됨` : ` · ${esc(pName())}님과 연결 전`) : '';
  const me = `<section class="mecard">
    <button class="me-h" data-act="profile"><span class="me-av">${esc((nm || '나').slice(0, 1))}</span><span class="t"><b>${nm ? esc(nm) : '이름 정하기'}</b><small>${modeL}${pLine}</small></span>${ic('right', 's')}</button>
    <div class="seg" role="group" aria-label="누구와 쓰나요">${[['solo', '혼자'], ['dating', '연인'], ['couple', '부부']].map(([k, l]) => `<button data-mode="${k}" aria-pressed="${mode === k}">${l}</button>`).join('')}</div>
  </section>`;
  const nGoal = S.goals.filter((g) => !g.deleted).length, nRec = (S.recur || []).filter((r) => !r.off).length;
  const fillOn = [S.autoRules.small && '확실하면 바로 기록', (S.links || []).length && '계좌 연결 ' + S.links.length].filter(Boolean);
  const keepSub = [S.pin ? '앱 잠금 켜짐' : '앱 잠금 꺼짐', '백업', 'CSV', '전부 지우기'].join(' · ');
  return `${me}
  <div class="list" style="margin-top:12px">${setRow('account', 'phone', '폰·PC 같은 장부로', acctLine())}</div>
  <h2>돈 계획</h2><div class="list">
    ${setRow('budget', 'wallet', '한 달 예산', S.budget ? won(S.budget) : '정하지 않음 · 안 정해도 지난 석 달 평균으로 봐요')}
    ${setRow('payday', 'calendar', '한 달 기준', payBase() ? `월급날(${S.payday}일)부터` : '1일부터 말일까지')}
    ${setRow('recur', 'refresh', '고정 지출·수입', nRec ? nRec + '개' : '월세·구독·통신비 같은 것')}
    ${setRow('goals', 'target', '목표', nGoal ? nGoal + '개' : '아직 없어요')}
    ${setRow('cats', 'tag', '카테고리', '이름 바꾸기·새로 만들기·숨기기')}
  </div>
  <h2>더 보기</h2><div class="list">
    ${couple() ? subRow('us', 'us', `연결 · 보여 줄 범위 · 정산 ${S.settle.ratio}:${100 - S.settle.ratio}`) : ''}
    ${subRow('fill', 'down', fillOn.length ? '문자·캡처·파일 · ' + fillOn.join(' · ') : '문자·알림, 캡처, 파일, 계좌 연결')}
    ${subRow('buzz', 'bell', S.notify.on ? '결제 직후 알림 켜짐 · 장바구니' : '결제 직후 알림 · 장바구니')}
    ${subRow('keep', 'lock', keepSub)}
    ${subRow('apps', 'phone', [isStandalone() ? '' : '홈 화면 설치', vnOn() ? 'VinUS 연결됨' : 'VinUS', S.me.sex === 'f' ? '몸 리듬' : ''].filter(Boolean).join(' · '))}
  </div>
  <div class="list" style="margin-top:22px">
    ${setRow('feedback', 'msg', '의견 보내기', '불편한 거 한 줄 · 매달 1일 반영 기록')}
    <button class="li" data-act="promise"><span class="t">Budger 약속<small>계속 무료 · 광고·제휴·데이터 판매 없음</small></span>${ic('right', 's')}</button>
  </div>
  ${S.expUnlocked ? `<div class="list" style="margin-top:10px"><button class="li" data-act="exp-open">${ic('gear')}<span class="t">실험<small>${esc(expLine())}</small></span>${ic('right', 's')}</button></div>` : ''}
  <p class="small muted ver" data-act="ver-tap" role="button" style="margin:10px 2px 0;padding:10px 0;user-select:none">${verLine()}</p>`;
}
const visIcon = (s) => `<span class="muted" aria-label="${s === 'private' ? '나만' : s === 'amount' ? '금액만' : '공유'}">${ic(s === 'private' ? 'lock' : s === 'amount' ? 'half' : 'eye', 's')}</span>`;

/* ───── 온보딩 ───── */
let OB = { step: 0, mode: 'couple', name: '', pname: '', cycle: false };
function renderOnboard() {
  if (OB.step === 0) {
    root.innerHTML = `<div class="ob">
      <div class="ob-tile" aria-hidden="true"><span class="hole">${BZ_TILE}</span></div>
      <div class="row" style="gap:10px;margin-top:6px"><b style="font:800 22px var(--num);letter-spacing:-.02em">Budger</b><span class="muted small">버저</span></div>
      <div style="margin-top:auto;display:grid;gap:10px">
        <button class="btn primary block" data-act="google-in">구글로 시작하기</button>
        <button class="btn block" data-ob="start">로그인 없이 시작하기</button>
        <button class="btn block" data-ob="sample">예시 데이터로 둘러보기</button>
        <p class="small muted" style="text-align:center;margin:2px 0 0">같은 구글 계정이면 폰·PC·웹이 같은 장부예요</p>
      </div></div>`;
  } else if (OB.sample) {
    root.innerHTML = `<div class="ob">
      <h1 style="margin-top:4px">누구와 쓰는 장부를<br>둘러볼까요?</h1>
      <p class="lead">고르면 바로 열려요. 이름이나 성별은 안 물어요.</p>
      <div class="modes">${[['solo', '솔로', '혼자 쓰는 장부. 쓴 돈과 나갈 돈을 달력에서 봐요.', 'user'], ['dating', '연인', '데이트 비용을 함께 기록하고 나눠요.', 'heart'], ['couple', '부부', '생활비는 함께, 용돈은 따로. 공개 범위를 항목마다 정해요.', 'us']]
        .map(([k, l, d, i]) => `<button class="mode" data-obmode="${k}">${ic(i)}<span><b>${l}</b><small>${d}</small></span></button>`).join('')}</div></div>`;
  } else {
    root.innerHTML = `<div class="ob">
      <h1 style="margin-top:4px">누구와 쓰나요?</h1>
      <p class="lead">나중에 설정에서 언제든 바꿀 수 있어요.</p>
      <div class="modes">${[['solo', '솔로', '혼자 쓰는 장부. 쓴 돈과 나갈 돈을 달력에서 봐요.', 'user'], ['dating', '연인', '데이트 비용을 함께 기록하고 공평하게 나눠요.', 'heart'], ['couple', '부부', '생활비는 함께, 용돈은 따로. 공개 범위를 항목마다 정해요.', 'us']]
        .map(([k, l, d, i]) => `<button class="mode" data-obmode="${k}" aria-pressed="${OB.mode === k}">${ic(i)}<span><b>${l}</b><small>${d}</small></span></button>`).join('')}</div>
      <label class="field"><span>내 이름</span><input class="input" id="obName" value="${esc(OB.name)}" autocomplete="given-name" maxlength="12"></label>
      ${OB.mode !== 'solo' ? `<label class="field"><span>함께 쓸 사람 이름</span><input class="input" id="obP" value="${esc(OB.pname)}" maxlength="12"></label>` : ''}
      <div class="field"><span>성별 <span class="muted">(선택 · 이 폰에만)</span></span><div class="seg" role="group" aria-label="성별">${[['f', '여성'], ['m', '남성'], ['', '말 안 함']].map(([k, l]) => `<button data-obsex="${k}" aria-pressed="${(OB.sex || '') === k}">${l}</button>`).join('')}</div></div>
      ${OB.sex === 'f' ? `<div class="row card" style="margin-top:6px"><span class="grow"><b style="display:block">몸 리듬 가계부</b><span class="small muted">생리·배란 주기와 소비를 연결해서 봐요. 이 기록은 상대에게 공유되지 않아요.</span></span><button class="switch" role="switch" aria-checked="${OB.cycle}" data-ob="cycle" aria-label="몸 리듬 가계부"></button></div>` : ''}
      <div style="margin-top:auto;padding-top:20px"><button class="btn primary block" data-ob="done">완료</button></div></div>`;
  }
}

/* ───── 예시 데이터 ───── */
function makeSample() {
  const T = today(), out = [], pt = {};
  const rnd = (a, b) => Math.round((a + Math.random() * (b - a)) / 100) * 100;
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const shopsMe = [['스타벅스', 'cafe', 4500, 6800], ['GS25', 'conv', 2500, 9000], ['김밥천국', 'food', 7000, 12000], ['카카오T', 'trans', 6000, 18000], ['쿠팡', 'shop', 12000, 68000], ['올리브영', 'beauty', 9000, 42000], ['교보문고', 'edu', 14000, 28000], ['메가커피', 'cafe', 2000, 4500]];
  const shopsUs = [['이마트', 'groc', 32000, 118000], ['배달의민족', 'deliv', 18000, 36000], ['CGV', 'fun', 26000, 34000], ['다이소', 'shop', 5000, 23000], ['관리비', 'home', 180000, 230000], ['한우곱창', 'food', 48000, 92000]];
  const shopsP = [['투썸플레이스', 'cafe', 5000, 9000], ['무신사', 'shop', 39000, 129000], ['헬스장', 'fun', 70000, 70000], ['편의점', 'conv', 3000, 8000], ['지하철', 'trans', 1450, 1450]];
  for (let back = 75; back >= 0; back--) {
    const d = addDays(T, -back);
    if (Math.random() < 0.85) { const [m, c, a, b] = pick(shopsMe); out.push(mk({ date: d, merchant: m, cat: c, amt: rnd(a, b), acc: 'a_card' })); }
    if (Math.random() < 0.45) { const [m, c, a, b] = pick(shopsUs); out.push(mk({ date: d, merchant: m, cat: c, amt: rnd(a, b), acc: 'a_us', forUs: true })); }
    if (Math.random() < 0.25) out.push(mk({ date: d, merchant: pick(['행복식당', '동네정육점', '시장 반찬가게']), cat: pick(['food', 'groc']), amt: rnd(8000, 26000), acc: 'a_local' }));
    if (Math.random() < 0.7) { const [m, c, a, b] = pick(shopsP); const id = uid(); pt[id] = { id, partner: true, t: 'spend', date: d, time: '12:' + pad(Math.floor(Math.random() * 60)), merchant: m, cat: c, amt: rnd(a, b), forUs: false }; }
    if (Math.random() < 0.3) { const [m, c, a, b] = pick(shopsUs); const id = uid(); pt[id] = { id, partner: true, t: 'spend', date: d, time: '19:' + pad(Math.floor(Math.random() * 60)), merchant: m, cat: c, amt: rnd(a, b), forUs: true }; }
    if (Math.random() < 0.12) { const id = uid(); pt[id] = { id, partner: true, hidden: true, t: 'spend', date: d, amt: rnd(10000, 60000), forUs: false }; }
    if (d.slice(8) === '25') out.push(mk({ date: d, t: 'in', merchant: '(주)회사 급여', cat: 'salary', amt: 3400000, acc: 'a_bank', time: '09:00' }));
    if (d.slice(8) === '26') out.push(mk({ date: d, t: 'xfer', merchant: '생활비 이체', cat: 'etc', amt: 1200000, acc: 'a_bank', to: 'a_us', time: '10:00' }));
    if (d.slice(8) === '05' || d.slice(8) === '20') out.push(mk({ date: d, t: 'charge', merchant: '지역화폐 충전', cat: 'etc', amt: 100000, bonus: 10000, acc: 'a_bank', to: 'a_local', time: '08:40' }));
    if (Math.random() < 0.05) out.push(mk({ date: d, t: 'spend', merchant: '연세약국', cat: 'health', amt: rnd(4000, 15000), acc: 'a_card', share: 'private' }));
  }
  // 오늘은 가볍게: 첫 화면 답이 '써도 되는 돈'으로 보이도록
  { let k = 0; for (let i = out.length - 1; i >= 0; i--) if (out[i].date === T && SPENDS.has(out[i].t)) { if (k++ || out[i].amt > 15000) out.splice(i, 1); } }
  for (const id of Object.keys(pt)) if (pt[id].date === T) delete pt[id];
  S.txs = out; S.ptx = pt; S.sample = true;
  S.budget = 2600000;
  S.goals = [{ id: uid(), name: '제주 여행', target: 1500000, saved: 620000, date: addDays(T, 24), updated: Date.now() }, { id: uid(), name: '결혼기념일', target: 300000, saved: 120000, date: addDays(T, 12), updated: Date.now() }];
  S.wish = [{ id: uid(), name: '무선 청소기', amt: 389000, added: Date.now() - 26 * 3600e3 }];
  const nd = (n) => +addDays(T, n).slice(8);
  S.recur = [
    { id: uid(), rule: { freq: 'm', day: nd(3) }, last: addDays(T, 3 - 30), auto: false, tpl: { t: 'spend', amt: 17000, merchant: '넷플릭스', cat: 'subs', acc: 'a_card', forUs: true, share: 'full', memo: '', time: '09:00' } },
    { id: uid(), rule: { freq: 'm', day: nd(5) }, last: addDays(T, 5 - 30), auto: true, tpl: { t: 'spend', amt: 65000, merchant: 'SKT 통신비', cat: 'subs', acc: 'a_card', forUs: false, share: 'full', memo: '', time: '09:00' } },
  ];
  if (S.cycle.on) S.cycle.starts = [addDays(T, -64), addDays(T, -35), addDays(T, -6)];
  S.pprof = { name: S.partner.name || '', care: null };
  for (const p of SmsParser.parseMessages(`[Web발신]\n신한카드(1234)승인 12,500원(일시불)${md(new Date().getHours() < 9 ? addDays(T, -1) : T)} 08:12 스타벅스역삼 누적1,234,000원\n\n[경기지역화폐] 9,000원 결제 완료 (가맹점: 동네김밥) 잔액 38,000원`)) { const t = toTx(p); t.status = 'inbox'; t.source = 'paste'; S.txs.push(t); }
  function mk(o) {
    const t = { id: uid(), status: 'confirmed', source: 'manual', t: 'spend', time: `${pad(8 + Math.floor(Math.random() * 13))}:${pad(Math.floor(Math.random() * 60))}`, memo: '', created: Date.now(), updated: Date.now(), src: 'manual', forUs: false, ...o };
    if (!t.share) t.share = t.forUs ? 'full' : defaultShare(t.cat, t.acc);
    return t;
  }
}


/* ───── 기록 채워 넣기: 웹앱은 문자를 직접 못 읽으니, 한 번에 옮겨 오고 앞으로는 공유·단축어로 ───── */
/* 채워 넣기: 폰에서 제일 익숙한 '캡처' 하나만 크게. 나머지 방법은 '다른 방법' 한 줄 뒤로 */
function fillInHTML() {
  return `<section class="fillin fill1"><h2>지난 기록부터<br>채워 넣어요</h2><p>카드·은행 앱 거래내역을 캡처해서 여러 장 골라 주세요. ${aiUrl() ? '글자는 먼저 이 폰 안에서 읽고, 화면 합계와 안 맞을 때만 버저 AI가 한 번 더 봐요.' : '글자는 이 폰 안에서 읽어요.'}</p>
    <button class="btn primary block fill-shot" data-act="shot">${ic('photo', 's')}캡처로 채우기</button>
    <button class="fill-more" data-act="fill-more">다른 방법</button>${gacct() ? '' : `<button class="fill-more" data-act="account">${wide() ? '폰에 쓰던 기록이 있어요' : '다른 기기에 기록이 있어요'}</button>`}</section>`;
}
function sheetFillMore() {
  openSheet(`<h3 id="sheetTitle">다른 방법으로 채우기</h3><div class="list">
      ${linkShow() ? `<button class="li" data-act="link">${ic('card')}<span class="t">은행·카드 연결<small>한 번 연결하면 3달 치, 그 뒤로는 알아서</small></span>${ic('right', 's')}</button>` : ''}
      <button class="li" data-act="import">${ic('down')}<span class="t">내역 파일<small>엑셀·CSV</small></span>${ic('right', 's')}</button>
      <button class="li" data-act="auto">${ic('auto')}<span class="t">앞으로는 자동으로<small>안드로이드 자동 기록 앱 · 아이폰 단축어</small></span>${ic('right', 's')}</button>
    </div>`);
}
let IMP = null;
function sheetImport() {
  IMP = null;
  const def = S.accs.find((a) => a.kind === 'card' && a.owner !== 'us') || S.accs[0];
  openSheet(`<h3 id="sheetTitle" class="bigtitle">내역 파일로<br>한 번에 채우기</h3>
    <p class="muted">${herePC('파일은 이 폰 안에서만 읽어요. 서버로 보내지 않아요.')}</p>
    <label class="imp-file"><input type="file" id="impFile" accept=".csv,.xls,.xlsx,.txt,text/csv,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet">${ic('down', 's')} 파일 고르기 (엑셀·CSV)</label>
    <h2>어느 계좌·카드 내역인가요?</h2>
    <div class="chips" role="group" aria-label="계좌">${liveAccs().filter((a) => couple() || a.owner !== 'us').map((a) => `<button class="chip" data-impacc="${a.id}" aria-pressed="${a.id === def?.id}">${esc(a.name)}</button>`).join('')}</div>
    <div id="impOut"></div>
    <h2>파일 받는 곳</h2>
    <ul class="steps small">
      <li><b>카드사 앱</b> › 이용내역 › 기간 선택 › 엑셀 저장(또는 이메일로 받기)</li>
      <li><b>은행 앱·인터넷뱅킹</b> › 거래내역 조회 › 엑셀(파일) 저장</li>
      <li><b>토스·카카오뱅크</b> › 계좌 › 거래내역 › 내보내기(엑셀)</li>
    </ul>
    <p class="small muted">암호가 걸린 파일은 열 수 없어요. 엑셀에서 암호를 풀고 저장한 뒤 골라 주세요.</p>`);
  sheet.dataset.impacc = def?.id || '';
  $('#impFile').addEventListener('change', (e) => readImport(e.target.files[0]));
}
let IMPD = [], SHOT = [];
function shotOff() { const sc = SHOT.filter((x) => x.total && !x.more && !(x.count && x.count > x.rows)); if (!sc.length) return false; const total = sc.reduce((a, x) => a + x.total, 0), sum = sc.reduce((a, x) => a + x.sum, 0); return Math.abs(total - sum) > 10; }
function shotHint() {
  const unv = SHOT.some((x) => x.unverified && !x.total && !x.more) ? `<p class="shot-more">${ic('alert', 's')} 화면 합계를 못 찾아서 맞는지 확인하지 못했어요. '확인할 거'로 넣을게요. 줄을 눌러 고쳐 주세요</p>` : '';
  const sc = SHOT.filter((x) => x.total || x.more); if (!sc.length) return unv;
  const total = sc.reduce((a, x) => a + x.total, 0), sum = sc.reduce((a, x) => a + x.sum, 0), more = sc.some((x) => x.more);
  const cnt = sc.reduce((a, x) => a + x.count, 0), rows = sc.reduce((a, x) => a + x.rows, 0);
  const nc = sc.reduce((a, x) => a + (x.canceled || 0), 0), cnote = nc ? ` · 취소된 ${nc}건은 뺐어요` : '';
  const loc = sc.every((x) => x.local) ? ' · 폰 안에서만 읽었어요' : '';
  // 잘린 화면이 아닌데 합계가 다르면: 잘못 읽은 줄이 있다는 뜻 → 경고하고, 넣어도 '확인할 거'로
  if (shotOff()) return `<p class="shot-more">${ic('alert', 's')} 화면 합계는 ${won(total)}인데 읽은 줄 합계는 ${won(sum)}이에요. 잘못 읽은 줄이 있을 수 있어서 '확인할 거'로 넣을게요. 줄을 눌러 고쳐 주세요</p>`;
  if (!more && (!total || Math.abs(total - sum) <= 10)) return `<p class="small muted">${ic('check', 's')} 화면 합계 ${won(total)}과 맞아요${cnote}${loc}</p>`;
  const left = cnt > rows ? Math.ceil((cnt - rows) / Math.max(1, rows)) : 1;
  return `<p class="shot-more">${ic('phone', 's')} 아래로 이어지는 화면 ${left}장 더 캡처해 주세요${cnt ? ` · ${cnt}건 중 ${rows}건 읽음` : ''}</p>`;
}
/* 시각이 둘 다 있으면 10분 안이어야 같은 결제 (같은 날 같은 가게 다른 결제를 '금액 다름'으로 묶지 않게) */
function sameMoment(a, b) { if (!a.time || !b.time || a.date !== b.date) return !a.time || !b.time; const m = (s) => +s.slice(0, 2) * 60 + +s.slice(3, 5); return Math.abs(m(a.time) - m(b.time)) <= 10; }
/* 캡처에 카드 상품 이름이 보이면(‘나무 롯데카드(*812)’, ‘VISA’ + 화면 카드사) 그 카드를 내 카드로 등록 (12-20 사용자 "카드 종류도 파악될 경우가 있잖아").
   카탈로그 상품과 이름이 딱 맞으면 상품까지 연결(혜택·실적·결제 추천에 바로), 아니면 이름만 두고 확인할 거로 한 번 '이 카드 상품 맞아요?' */
let NEWACC = [];
function newCardAcc(label, iss, thumb, ask) {
  const brandOnly = /^(VISA|AMEX|MASTER|JCB|UNIONPAY|UPI)$/i.test(label);
  const issS = String(iss || '').replace(/카드$/, '');
  if (brandOnly && !issS) return null;
  const name = (brandOnly ? `${issS} ${label.toUpperCase()}` : label).slice(0, 20);
  const n = name.replace(/\s/g, '').toLowerCase();
  const prod = (window.GGBCards?.CATALOG || []).find((c) => { const pn = String(c.name).replace(/\s|카드$/g, '').toLowerCase(); return pn.length >= 3 && n.includes(pn) && (!issS || c.issuer.includes(issS) || n.includes(c.issuer.replace(/카드$/, '').toLowerCase())); });
  const a = { id: 'a_' + uid().slice(0, 8), name, kind: 'card', owner: 'me', share: 'full', init: 0, added: Date.now(), fromShot: true, ...(prod ? { product: prod.id } : { askProd: true }), ...(thumb ? { thumb } : {}), ...(ask ? { askName: true } : {}), ...(/체크/.test(name) ? { cardType: 'debit' } : {}) };
  NEWACC.push(a); return a.id;
}
function toTxs(records, accId) {
    NEWACC = [];
    const have = [...myTx(), ...inboxTx()];
    const txs = [], diff = [], seen = new Map(), usedH = new Set(); let dup = 0;
    // 캡처에 카드 이름이 있으면 그 이름이 들어간 내 카드 계좌로 (VISA·AMEX·'나무 롯데카드' 등, 끝자리 숫자는 안 씀)
    const cardAcc = (c, iss, thumb, ask) => { if (!c) return null; const st = !ask && GGBLedger.stored(c); if (st) return storedAcc(st, NEWACC); const k = c.toLowerCase().replace(/\s/g, ''); return [...liveAccs(), ...NEWACC].find((a) => a.kind === 'card' && (couple() || a.owner !== 'us') && a.name.toLowerCase().replace(/\s/g, '').includes(k))?.id || newCardAcc(c, iss, thumb, ask); };
    for (const x0 of records) { let x = { ...x0, merchant: cleanMerchant(x0.merchant) };
      if (GGBCore.isDuplicate(x, have)) { dup++; continue; }
      // 문자·알림으로 먼저 들어온 해외 결제(기준 환율 '약' 원화)와 같은 외화 금액이면 새로 넣지 않고 '금액 다름'(캡처의 청구 원화로 고치기)
      if (x.fx) { const h = have.find((y) => !y.deleted && !usedH.has(y.id) && y.fx && y.fx.cur === x.fx.cur && Math.abs(y.fx.amt - x.fx.amt) < 0.01 && Math.abs(diffDays(y.date, x.date)) <= 3);
        if (h) { if (h.amt === x.amt || !x.fx.settled) dup++; else { usedH.add(h.id); diff.push({ h, x }); } continue; } }
      // 이번에 고른 캡처끼리: 한 화면 안의 같은 거래 여러 번은 그대로, 다른 캡처에 겹쳐 찍힌 같은 줄(날짜·시각·금액·가게)만 하나로
      const k = `${x.date}|${x.time || ''}|${x.amt}|${x.merchant}`, s0 = seen.get(k);
      if (s0 != null && s0 !== (x._shot ?? -1)) { dup++; continue; } seen.set(k, x._shot ?? -1);
      // 같은 날(±1일)·같은 카드·비슷한 가게인데 금액만 다름 → 새로 넣지 않고 '금액 다름'으로
      // 장부 기록 하나에는 캡처 한 줄만 맞춘다 (같은 날 같은 가게 두 번째 결제가 첫 결제를 덮지 않게). 이번 캡처끼리는 비교 안 함
      const h = have.find((y) => !y.deleted && !usedH.has(y.id) && y.t === x.t && y.acc === accId && y.amt !== x.amt && Math.abs(diffDays(y.date, x.date)) <= 1 && x.merchant && GGBCore.merSimilar(y.merchant, x.merchant) && sameMoment(y, x)
        && !records.some((z) => z !== x0 && z.amt === y.amt && z.date === y.date && GGBCore.merSimilar(cleanMerchant(z.merchant), y.merchant)));
      if (h) { usedH.add(h.id); diff.push({ h, x }); continue; }
      // 카드 이름이 없으면 화면의 카드사(하나·삼성·신한…)와 이름이 맞는 내 카드가 하나뿐일 때 그 카드로
      const issAcc = () => { const k = String(x.issuer || '').replace(/카드$/, '').slice(0, 2); if (!k) return null; const L = liveAccs().filter((a) => a.kind === 'card' && (couple() || a.owner !== 'us') && a.name.includes(k)); return L.length === 1 ? L[0].id : null; };
      const ca = !x.card ? issAcc() : cardAcc(x.card, x.issuer, x.cardThumb, x.cardAsk) || issAcc();
      const ICON_CAT = { '주차·교통': 'trans', '주유': 'trans', '식당': 'food', '카페': 'cafe', '마트': 'groc', '편의점': 'conv', '쇼핑': 'shop', '온라인': 'shop', '여행·숙박': 'trip', '병원': 'health', '배달': 'deliv' };
      const issK = String(x.issuer || '').replace(/카드$/, '');
      // 예전에 고쳐 준 깨진 이름이면 그 이름으로, 처음 보는 깨진 이름이면 확인할 거에서 묻기
      const rawK = issK + ':' + String(x.merchant || '').replace(/\s+/g, ''), fixN = S.nameFix?.[rawK] || S.nameFix?.[':' + rawK.split(':').slice(1).join(':')];
      const doubt = !fixN && (x.nameDoubt || nameDoubt(x.merchant, x.issuer));
      if (fixN) x = { ...x, merchant: fixN };
      let cat0 = x.t === 'xfer' ? 'etc' : guessCat(x.merchant, x.t);
      // 이름만으론 '기타'일 때: 카드사 화면의 업종 아이콘(AI가 본 것 → 내 기록으로 배운 아이콘 표 순)
      if (cat0 === 'etc' && x.t === 'spend') cat0 = ICON_CAT[x.icon] || iconCatOf(x.iconSig, issK) || 'etc';
      const t = { id: uid(), t: x.t, amt: x.amt, date: x.date, time: x.time || '', merchant: x.merchant, memo: x.memo || '', cat: cat0, acc: ca || accId, to: '', src: 'import', appr: x.appr || '', created: Date.now(), updated: Date.now(), ...(x.fx ? { fx: x.fx } : {}), ...(ca ? { _cardAcc: true } : {}) };
      topupFix(t); if (acc(t.acc)?.kind === 'local') t.local = true;
      if (t.t === 'spend' && t.amt >= 5e6) t.askBig = true;
      if (doubt) { t.askName = true; t.nameRaw = String(x.merchant || ''); t.nameIss = issK; if (x.nameImg) t.nameImg = x.nameImg; }
      if (x.iconSig) { t._icon = { sig: x.iconSig, iss: issK }; if (x.t === 'spend' && GGBCatSure(x.merchant)) iconLearn(x.iconSig, issK, t.cat); } // 큰 결제(사업 결제일 수 있음) → 확인할 거에서 한 번 묻기
      linkCancel(t, [...have, ...txs]); refineTx(t);
      if (t.t === 'xfer' && !t.flowWhy) t.memo = (t.memo ? t.memo + ' · ' : '') + '카드값·저축(지출 아님)';
      t.forUs = guessForUs(t.merchant, acc(t.acc)?.owner === 'us');
      t.share = t.forUs ? 'full' : defaultShare(t.cat, t.acc);
      if (x.inst > 1) { t.memo = (t.memo ? t.memo + ' · ' : '') + `${x.inst}개월 할부`; t.install = x.inst; }
      txs.push(t);
    }
    return { txs, dup, diff };
}
function previewRecords(records) {
  const out = $('#impOut'); if (!out) return;
  const r = { records, from: records.map((x) => x.date).sort()[0], to: records.map((x) => x.date).sort().pop() };
    const { txs, dup, diff } = toTxs(records, sheet.dataset.impacc || S.accs[0]?.id);
    IMP = txs; IMPD = diff;
    const sp = txs.filter((t) => t.t === 'spend').reduce((a, t) => a + t.amt, 0), inc = txs.filter((t) => t.t === 'in').reduce((a, t) => a + t.amt, 0);
    out.innerHTML = `<p class="imp-sum">${md(r.from)} ~ ${md(r.to)} · <b class="num">${txs.length}건</b></p>
      <p class="small muted">쓴 돈 ${wonK(sp)} · 들어온 돈 ${wonK(inc)}</p>
      <div class="recon"><span><b class="num">${txs.length}</b>새 결제</span><span><b class="num">${dup}</b>이미 있음</span><span class="${diff.length ? 'warn' : ''}"><b class="num">${diff.length}</b>금액 다름</span></div>
      ${diff.map((d, i) => `<div class="li recon-diff"><span class="t">${esc(d.h.merchant)} <small>${md(d.h.date)} · 장부 ${won(d.h.amt)} → 캡처 ${won(d.x.amt)}</small></span><button class="btn" data-act="imp-fix" data-i="${i}">캡처대로</button></div>`).join('')}
      ${NEWACC.length ? `<p class="small muted" style="margin:6px 2px">${NEWACC.every((a) => a.kind === 'card') ? '새 카드 ' : ''}${NEWACC.map((a) => `<b>${esc(a.name)}</b>${a.product ? ' (상품 맞춤)' : ''}`).join(', ')}를 ${NEWACC.every((a) => a.kind === 'card') ? '내 카드로 등록' : '재무에 추가'}해요</p>` : ''}
      ${shotHint()}
      ${txs.slice(0, 5).map(txRow).join('')}${txs.length > 5 ? `<p class="small muted">외 ${txs.length - 5}건</p>` : ''}
      ${txs.length ? `<button class="btn primary block" data-act="import-go" style="margin-top:12px">${txs.length}건 장부에 넣기</button>` : ''}`;
}
async function readImport(file) {
  const out = $('#impOut'); if (!file || !out) return;
  out.innerHTML = waitHTML('scan', '읽는 중…');
  try {
    const rows = await GGBImport.readFile(file);
    const r = GGBImport.toRecords(rows, { year: +today().slice(0, 4) });
    if (!r.ok) { out.innerHTML = `<p class="result">${r.reason === 'header' ? '날짜·금액 칸을 못 찾았어요. 은행·카드 앱에서 받은 원본 파일인지 확인해 주세요.' : '읽을 거래가 없어요.'}</p>`; return; }
    previewRecords(r.records);
  } catch (e) {
    out.innerHTML = `<p class="result">${e.message === 'old-xls' ? '예전 엑셀(.xls) 형식이에요. 엑셀이나 구글 시트에서 열어 .xlsx나 CSV로 저장한 뒤 골라 주세요.' : '이 파일은 못 읽었어요. 엑셀(.xlsx)이나 CSV로 저장해서 다시 골라 주세요.'}</p>`;
  }
}

/* ───── 앱답게 v3: 만 단위, 히어로 카드, 걷는 버저, 독, 먹이 주기 시트 ───── */
// 만 단위 숫자: 212만, 39.6만, 1.2억. 1만 미만은 원 단위 숫자.
function wonM(n) {
  const a = Math.abs(Math.round(n || 0)), s = n < 0 ? '−' : '';
  if (a >= 1e8) return { n: s + (+(a / 1e8).toFixed(a >= 1e9 ? 0 : 1)).toString(), u: '억' };
  if (a >= 1e4) return { n: s + (+(a / 1e4).toFixed(a >= 1e6 ? 0 : 1)).toString(), u: '만' };
  return { n: s + a.toLocaleString('ko-KR'), u: '원' };
}
const wonMs = (n) => { const w = wonM(n); return w.n + w.u; };
const bigNum = (n) => { const w = wonM(n); return `<span class="num">${w.n}</span><small>${w.u}</small>`; };
const CAT_IC = { food: 'b_bowl', cafe: 'b_cup', deliv: 'bike', groc: 'b_cart', conv: 'store', shop: 'bag', trans: 'b_bus', home: 'b_home', subs: 'phone', health: 'pill', care: 'drop', beauty: 'b_spark', fun: 'b_film', date: 'b_heart', gift: 'gift', edu: 'laptop', kid: 'user', send: 'b_arrow', loan: 'loan', save: 'safe', etc: 'dots', salary: 'down', allow: 'down', side: 'down', refund: 'down', inetc: 'down' };
const FEED_CATS = [['food', '식비'], ['cafe', '카페'], ['groc', '장보기'], ['trans', '교통'], ['beauty', '뷰티'], ['health', '병원'], ['home', '주거'], ['etc', '기타']];
const tileIc = (t) => (t.t === 'xfer' || t.t === 'repay' ? 'swap' : t.t === 'charge' ? 'coin' : catIc(t.cat));

function bookHero() {
  const cc = completeness(), p = monthPlan();
  const left = p.free - p.todayS;
  const head = p.M ? `<p class="cap">남은 돈</p><p class="big ${left < 0 ? 'over' : ''}" data-roll="left" data-v="${left}">${bigNum(left)}</p><p class="spent">쓴 돈 ${cc.missing ? '약 ' : ''}${wonMs(p.spent)}</p>`
    : `<p class="cap">이번 달 쓴 돈</p><p class="big" data-roll="spent" data-v="${p.spent}">${bigNum(p.spent)}</p><p class="spent">${myTx().length ? `${myTx().filter((t) => t.date >= p.start && t.date <= p.end).length}건 기록` : '아직 비어 있어요'}</p>`;
  const chip = cc.missing ? '' : myTx().length ? '<span class="chk ok" aria-label="다 기록했어요">' + ic('check', 's') + '</span>' : '';
  // 날짜 칸: 기록된 날 = 채움, 오늘 = 높게, 빠진 날 = 해바라기 테두리
  const days = []; for (let d = p.start; d <= p.end; d = addDays(d, 1)) days.push(d);
  const rec = new Set(myTx().map((t) => t.date));
  const miss = new Set(cc.items.filter((i) => i.kind === 'quiet').map((i) => i.date));
  const T = today(); const ti = Math.max(0, days.indexOf(T));
  const k = p.M ? Math.max(0, Math.min(1, left / p.M)) : 0.5;
  const pos = ((ti + 0.5) / Math.max(1, days.length)) * 100;
  return `<section class="hero2" data-act="exact" role="button" aria-label="계산 근거 보기">
    ${head}${chip}
    <div class="track" aria-hidden="true">
      <div class="days">${days.map((d) => `<i class="${d === T ? 't' : miss.has(d) ? 'm' : rec.has(d) && d < T ? 'f' : ''}"></i>`).join('')}</div>
    </div>
  </section>`;
}
const BZ_TILE = `<svg class="bb" viewBox="-10 20 280 200"><g class="body"><g class="ft l"><rect x="66" y="190" width="34" height="22" rx="11" fill="#0b0b0c"/></g><g class="ft r"><rect x="160" y="190" width="34" height="22" rx="11" fill="#0b0b0c"/></g><circle cx="62" cy="62" r="18" fill="#0b0b0c"/><circle cx="198" cy="62" r="18" fill="#0b0b0c"/><path d="M10 200 C10 104 60 44 130 44 C200 44 250 104 250 200Z" fill="#0b0b0c"/><path class="slot" d="M130 44 C142 44 148 60 148 84 L146 132 C146 146 140 156 130 156 C120 156 114 146 114 132 L112 84 C112 60 118 44 130 44Z" fill="#f4f4f5"/><ellipse cx="130" cy="150" rx="11" ry="8" fill="#0b0b0c"/><g class="eyes"><circle cx="96" cy="118" r="7" fill="#f4f4f5"/><circle cx="164" cy="118" r="7" fill="#f4f4f5"/></g></g></svg>`;
const BZ_FREE = `<svg viewBox="-30 0 320 240"><g class="body"><g stroke="#f4f4f5" stroke-width="22" stroke-linejoin="round" fill="#f4f4f5"><rect x="66" y="190" width="34" height="22" rx="11"/><rect x="160" y="190" width="34" height="22" rx="11"/><circle cx="62" cy="62" r="18"/><circle cx="198" cy="62" r="18"/><path d="M10 200 C10 104 60 44 130 44 C200 44 250 104 250 200Z"/><rect x="70" y="150" width="120" height="50"/></g><g class="ft l"><rect x="66" y="190" width="34" height="22" rx="11" fill="#0b0b0c"/></g><g class="ft r"><rect x="160" y="190" width="34" height="22" rx="11" fill="#0b0b0c"/></g><circle cx="62" cy="62" r="18" fill="#0b0b0c"/><circle cx="198" cy="62" r="18" fill="#0b0b0c"/><path d="M10 200 C10 104 60 44 130 44 C200 44 250 104 250 200Z" fill="#0b0b0c"/><path class="slot" d="M130 44 C142 44 148 60 148 84 L146 132 C146 146 140 156 130 156 C120 156 114 146 114 132 L112 84 C112 60 118 44 130 44Z" fill="#f4f4f5"/><ellipse cx="130" cy="150" rx="11" ry="8" fill="#0b0b0c"/><g class="eyes"><circle cx="96" cy="118" r="7" fill="#f4f4f5"/><circle cx="164" cy="118" r="7" fill="#f4f4f5"/></g></g></svg>`;
// 독(재설계): 장부 · 우리 · 재무 · [버저]. 세금은 메뉴에 두지 않는다(재무 안에 있고, 때가 되면 버저가 먼저 말함). 버저 타일(#bzTile)은 body에 있고 가운데 빈칸(.bzslot) 위에 놓인다
function dockHTML() {
  const b = (id, i, l) => `<button class="tb tab" data-tab="${id}" ${UI.tab === id ? 'aria-current="page"' : ''} aria-label="${l}">${ic(UI.tab === id ? i + '_f' : i)}<span>${l}</span></button>`;
  // 넓은 화면: 왼쪽 메뉴. 이름은 폰의 독과 같고, 설정만 프로필 대신 맨 아래에
  if (wide()) return `<nav class="pcnav" aria-label="메뉴"><div class="pcb"><img src="icons/icon.svg" alt="" width="34" height="34"><b>Budger</b></div>${b('book', 'b_ledger', '장부')}${couple() ? b('us', 'b_us', '우리') : ''}${b('fin', 'b_money', '재무')}<button class="tb tab pcset" data-tab="set" ${UI.tab === 'set' ? 'aria-current="page"' : ''}><i class="prof">${esc((S.me.name || '나').slice(0, 1))}</i><span>설정</span></button></nav>`;
  // 버저는 맨 오른쪽 끝(사용자 12-19: 오른손 엄지가 바로 닿게)
  const items = [b('book', 'b_ledger', '장부'), ...(couple() ? [b('us', 'b_us', '우리')] : []), b('fin', 'b_money', '재무'), '<span class="bzslot" aria-hidden="true"></span>'];
  return `<nav class="tabs dock dock4" aria-label="메뉴" style="grid-template-columns:${items.map((x) => (x.includes("bzslot") ? "88px" : "1fr")).join(' ')}">${items.join('')}</nav>`;
}
function placeTile() { if (wide()) { const t = $('#bzTile'); if (t) { t.style.left = innerWidth - t.offsetWidth - 28 + 'px'; t.style.bottom = '24px'; } return; } const s = $('.dock .bzslot'), t = $('#bzTile'), d = $('.dock4'); if (!s || !t) return; const r = s.getBoundingClientRect(); t.style.left = Math.round(r.left + r.width / 2 - t.offsetWidth / 2) + 'px'; if (d) { const q = d.getBoundingClientRect(); t.style.bottom = Math.round(innerHeight - q.bottom + (q.height - t.offsetHeight) / 2) + 'px'; } }
addEventListener('resize', () => placeTile());
WIDE_MQ.addEventListener('change', () => { if (root.querySelector('#app')) { bzAskOff(); render(); } });
/* PC에서 넣기: 끌어다 놓기·아무 데나 붙여넣기. 새 길이 아니라 '넣기'와 같은 일(캡처 → readShots, 문자 → chatMsg, 내역 파일 → readImport) */
const canDrop = () => S.onboarded && !!$('#app') && !(S.pin && !sessionStorage.getItem('ggb.unlocked'));
const isImg = (f) => /^image\//.test(f.type), isBook = (f) => /\.(csv|xlsx?|txt)$/i.test(f.name);
function takeFiles(list) {
  const fs = [...list], imgs = fs.filter(isImg), book = fs.find(isBook);
  if (imgs.length) { sheetShot(); readShots(imgs); } else if (book) { sheetImport(); readImport(book); } else toast('캡처 사진이나 엑셀·CSV 파일을 놓아 주세요');
}
{ const has = (e) => [...(e.dataTransfer?.types || [])].includes('Files'); let n = 0;
  const off = () => { n = 0; $('#dropHint')?.remove(); };
  addEventListener('dragenter', (e) => { if (!has(e) || !canDrop()) return; n++; if (!$('#dropHint')) { const d = document.createElement('div'); d.id = 'dropHint'; d.className = 'drophint'; d.innerHTML = '<b>여기에 놓으세요</b><span>카드 캡처 · 엑셀 · CSV</span>'; document.body.appendChild(d); } });
  addEventListener('dragleave', (e) => { if (has(e) && --n <= 0) off(); });
  addEventListener('dragover', (e) => { if (has(e)) e.preventDefault(); });
  addEventListener('drop', (e) => { if (!has(e)) return; e.preventDefault(); off(); if (canDrop()) takeFiles(e.dataTransfer.files); });
  document.addEventListener('paste', (e) => {
    if (!canDrop() || e.target.closest?.('input,textarea,[contenteditable]') || sheet.classList.contains('on')) return;
    const fs = [...(e.clipboardData?.files || [])]; if (fs.some((f) => isImg(f) || isBook(f))) { e.preventDefault(); takeFiles(fs); return; }
    const v = (e.clipboardData?.getData('text/plain') || '').trim(); if (v && clipPay(v)) { e.preventDefault(); chatMsg(v); }
  }); }
/* 먹이 주기: 숫자 패드 + 분류 아이콘 */
let FD = null;
function sheetFeed() {
  FD = { amt: '', cat: 'food', forUs: false };
  openSheet(`<div class="feedsheet">
    <div class="mouth" aria-hidden="true">${(window.BADGER || {}).happy || ''}</div>
    <p class="amt" id="fdAmt" aria-live="polite"><span class="num">0</span><small>원</small></p>
    <input id="fdMer" class="fdmer" maxlength="30" placeholder="어디서? (안 적어도 돼요)" aria-label="어디서">
    <div class="cats8" role="group" aria-label="분류">${FEED_CATS.map(([id, l]) => `<button data-fdcat="${id}" aria-pressed="${id === FD.cat}">${ic(CAT_IC[id])}<small>${esc(((S.cats.find((c) => c.id === id) || {}).name || l).split('·')[0])}</small></button>`).join('')}</div>
    ${couple() ? `<div class="who2" role="group" aria-label="누구 돈"><button data-fdus="0" aria-pressed="true"><i class="pdot"></i>나</button><button data-fdus="1" aria-pressed="false"><i class="pdot us"></i>${esc(usName())}</button></div>` : ''}
    <div class="keys">${['1', '2', '3', '4', '5', '6', '7', '8', '9', '00', '0', 'del'].map((k) => `<button data-key="${k}" aria-label="${k === 'del' ? '지우기' : k}">${k === 'del' ? ic('left') : k}</button>`).join('')}</div>
    <button class="go" data-act="feed-go">버저에게 주기</button>
    <button class="linkrow center" data-act="badger">말로 적기 · 버저와 이야기</button>
  </div>`);
}
function feedKey(k) {
  if (!FD) return;
  if (k === 'del') FD.amt = FD.amt.slice(0, -1); else if ((FD.amt + k).length <= 10) FD.amt = (FD.amt + k).replace(/^0+/, '');
  const el = $('#fdAmt .num'); if (el) el.textContent = FD.amt ? Number(FD.amt).toLocaleString('ko-KR') : '0';
}
function feedGo() {
  const amt = Number(FD?.amt || 0); if (!amt) { toast('금액을 눌러 주세요'); return; }
  const mer = ($('#fdMer')?.value || '').trim();
  const now = new Date(); const accId = (S.accs.find((a) => a.kind === 'card' && a.owner !== 'us') || S.accs[0])?.id;
  const t = { id: uid(), t: 'spend', amt, date: today(), time: `${pad(now.getHours())}:${pad(now.getMinutes())}`, merchant: mer || cat(FD.cat).name, memo: '', cat: mer ? (guessCat(mer, 'spend') !== 'etc' ? guessCat(mer, 'spend') : FD.cat) : FD.cat, acc: FD.forUs ? (S.accs.find((a) => a.owner === 'us')?.id || accId) : accId, to: '', forUs: !!FD.forUs, status: 'confirmed', source: 'manual', src: 'manual', created: Date.now(), updated: Date.now() };
  t.share = t.forUs ? 'full' : defaultShare(t.cat, t.acc);
  S.txs.push(t); FD = null; UI.ate = Date.now(); UI.ateTx = t; save(); closeSheet(); render();
  toast(pingAfter([t]) || `${wonMs(amt)} 기록했어요`, () => { t.deleted = true; save(); render(); });
  if (!S.instFirstRec && myTx().length === 1) { S.instFirstRec = true; save(false); setTimeout(() => instAsk('첫 기록 했어요. 홈 화면에 두면 다음엔 한 번에 열려요.'), 1000); }
}


/* ───── 버저 버튼 = 결제 추천 (specs/08·09, 화면 design/v2/pay) ─────
   숫자 패드는 질문: 금액을 치면 기록이 아니라 "뭘로 낼까" 답이 바뀐다. 계산은 advisor.js(기기 안), AI·네트워크 없음. */
let PY = null;
const PIC = { conv: '<path d="M4 9.5h16l-1.5 10h-13z"/><path d="M8.5 9.5 12 4l3.5 5.5"/>', cafe: '<path d="M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z"/><path d="M16 10.5h1.5a2.5 2.5 0 0 1 0 5H16"/>', food: '<path d="M4 11.5h16a8 8 0 0 1-16 0z"/><path d="M9 8c0-1.6 1.4-1.6 1.4-3.2M13.6 8c0-1.6 1.4-1.6 1.4-3.2"/>', groc: '<path d="M3.5 4.5h2.2l2 10.5h10.1l1.9-7.5H6.6"/><circle cx="9.3" cy="19" r="1.2"/><circle cx="16.3" cy="19" r="1.2"/>', shop: '<rect x="3.5" y="5" width="17" height="12" rx="2"/><path d="M8 20h8"/>', fuel: '<path d="M5 20V5.5A1.5 1.5 0 0 1 6.5 4h6A1.5 1.5 0 0 1 14 5.5V20M4 20h11M14 9h2.5a1.5 1.5 0 0 1 1.5 1.5V16a1.5 1.5 0 0 0 3 0V8l-2.5-2.5"/><path d="M7.5 8h4"/>', deliv: '<circle cx="7" cy="17" r="2.5"/><circle cx="17.5" cy="17" r="2.5"/><path d="M9.5 17h5.5l2-6h-4l-1.5-4H9M3 13h6"/>', health: '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8.5v7M8.5 12h7"/>' };
const pic = (id) => `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PIC[id] || ''}</svg>`;
const PLACE_OF_TX = (t) => (t.cat === 'trans' && /주유|오일|에너지|에너비스|S-?OIL|칼텍스/i.test(t.merchant || '') ? 'fuel' : ['conv', 'cafe', 'food', 'groc', 'shop', 'deliv', 'health'].includes(t.cat) ? t.cat : null);
// A 상황 추측: 최근 30일 같은 시간대(±1시간)·평일/주말 기록으로 장소와 금액을 미리
function payGuess(now = new Date()) {
  const h = now.getHours(), wk = now.getDay() % 6 === 0, from = addDays(today(), -30), cnt = {}, amts = {};
  for (const t of myTx()) {
    if (t.t !== 'spend' || t.date < from || !t.time) continue;
    const p = PLACE_OF_TX(t); if (!p) continue;
    const th = parseInt(t.time, 10), tw = new Date(t.date + 'T00:00:00').getDay() % 6 === 0;
    (amts[p] = amts[p] || []).push(t.amt);
    if (Math.abs(th - h) > 1 || tw !== wk) continue;
    cnt[p] = (cnt[p] || 0) + 1;
  }
  const tot = Object.values(cnt).reduce((a, b) => a + b, 0);
  const top = Object.entries(cnt).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([id, n]) => ({ id, p: n / tot }));
  const med = (a) => { if (!a || a.length < 3) return 0; const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
  const typical = Object.fromEntries(Object.entries(amts).map(([k, v]) => [k, Math.round(med(v) / 500) * 500]));
  const sure = tot >= 3 && top[0] && top[0].p >= 0.35;
  return { top: tot >= 3 ? top : [], typical, sure, why: sure ? `${h < 11 ? '아침' : h < 14 ? '점심시간' : h < 18 ? '오후' : h < 22 ? '저녁' : '밤'} ${GGBAdvisor.placeOf(top[0].id).label}으로 봤어요` : '' };
}
function payInput(place, amt) {
  const AD = window.GGBAdvisor, txs = myTx(), T = today(), from60 = addDays(T, -60);
  const [y, m] = ymOf(T).split('-').map(Number), last = new Date(y, m, 0).getDate();
  const cards = myCards().filter((c) => c.card).map((c) => ({ accId: c.accId, name: c.a.name || c.card.name, card: c.card, spent: c.spent || 0, prevSpent: c.prevUnknown ? c.card.prev || 0 : c.prevSpent || 0, prevUnknown: !!c.prevUnknown, met: c.met, earned: c.earned || 0, used: c.used, cnt: c.cnt, total: c.total, debit: GGBTax.cardType(c.a) === 'debit',
    uses: txs.filter((t) => t.acc === c.accId && t.date >= from60).length, vel: AD.velocity(c.accId, txs, T), nextB: (() => { const tg = c.target || c.card.prev || 0; return tg ? Math.max(0, AD.nextBenefit(c.card, c.accId, txs, ymOf(T), tg) - AD.nextBenefit(c.card, c.accId, txs, ymOf(T), tg - 1)) : 0; })() }));
  for (const a of liveAccs().filter((x) => x.kind === 'pay' && !(couple() && x.owner === 'us'))) { // 쓰고 있는 페이머니도 한 수단: 통로가 주는 혜택을 알 때만
    const card = AD.railCard(GGBLedger.payBrand(a.name)?.key, a.name); if (card) cards.push({ accId: a.id, name: a.name, card, spent: 0, prevSpent: 0, met: true, earned: 0, used: {}, cnt: {}, total: 0, debit: true, uses: txs.filter((t) => t.acc === a.id && t.date >= from60).length, vel: 0, nextB: 0 });
  }
  const locals = liveAccs().filter((a) => a.kind === 'local' && !(couple() && a.owner === 'us')).map((a) => ({ accId: a.id, name: a.name, bal: Math.max(0, balances()[a.id] || 0), rate: +a.rate || 0 }));
  const e = taxEst();
  return { today: T, time: nowHM(), daysLeft: last - Number(T.slice(8)), place, amt, merchant: (PY && PY.merchant) || '', cards, locals, coupons: (S.coupons || []).filter((k) => !k.used), wallets: S.wallets || [], taxOver: !!(e && e.over), typical: (PY && PY.guess && PY.guess.typical[place]) || 0, placeGuessed: !!(PY && PY.guessed) };
}
/* 버저 버튼 = 결제 직전의 답 (12-19 개선안). 누르면 짐작한 장소로 답부터, 금액은 선택, 버튼 하나에 일 하나.
   묻기는 장부 찾기, 적기는 하루 영수증·확인할 거, 확인은 장부 맨 위에서 — 여기엔 안 둔다 */
const PAY_PKG = [['com.samsung.android.spay', '삼성 월렛', /삼성\s?(월렛|페이)|samsung\s?(wallet|pay)/i], ['com.naverfin.payapp', '네이버페이', /네이버\s?페이/], ['com.kakaopay.app', '카카오페이', /카카오\s?페이/], ['viva.republica.toss', '토스', /토스/], ['com.lottemembers.android', '엘페이', /엘페이|L\.?pay/i]];
function payWallet() {
  const B = window.BudgerNative; if (!B || typeof B.openPay !== 'function') return null;
  let have = []; try { have = JSON.parse(B.payApps() || '[]'); } catch {}
  const from = addDays(today(), -60), cnt = {};
  for (const t of myTx()) { if (t.date < from || !t.raw) continue; const h = String(t.raw).split('\n')[0]; for (const [pkg, , re] of PAY_PKG) if (re.test(h)) cnt[pkg] = (cnt[pkg] || 0) + 1; }
  const best = Object.entries(cnt).filter(([k]) => have.includes(k)).sort((x, y) => y[1] - x[1])[0];
  const pkg = best ? best[0] : have.length === 1 ? have[0] : PAY_PKG.find(([k]) => have.includes(k))?.[0];
  const w = PAY_PKG.find(([k]) => k === pkg); return w ? { pkg, name: w[1] } : null;
}
function sheetPay(pre) {
  const g = payGuess(), cs = myCards().filter((c) => c.card);
  PY = { amt: pre?.amt ? String(pre.amt) : '', place: '', guess: g, guessed: false, keys: !!pre?.amt, cands: [] };
  // 0 카드를 모를 때: 최근 기록에서 본 카드를 보여 주고 맞추기로
  if (!payKnows()) {
    const seen = myCards().filter((c) => !c.card && c.cnt).sort((x, y) => (y.cnt || 0) - (x.cnt || 0)).slice(0, 3);
    openSheet(`<div class="paysheet py0"><p class="py-ctx">아직 내 카드를 몰라요</p>
      <p class="py-q">${seen.length ? '최근 알림에서<br>이 카드들을 봤어요' : '카드를 알려 주면<br>여기서 골라 드려요'}</p>
      ${seen.length ? `<div class="py-seen">${seen.map((c) => `<div>${accArt(c.a)}<b class="grow">${esc(c.a.name)}</b><span class="num">${c.cnt}건</span></div>`).join('')}</div>` : ''}
      <div class="py-foot"><button class="btn primary block" data-act="card-shot">카드 추가</button><p class="small muted center">번호는 안 받아요 · 상품 이름만</p></div></div>`);
    return;
  }
  if (pre?.place) PY.place = pre.place;
  else if (g.sure) { PY.place = g.top[0].id; PY.guessed = true; }
  else { PY.cands = (g.top.length ? g.top.map((x) => x.id) : ['conv', 'cafe', 'food']).slice(0, 3); PY.place = PY.cands[0]; }
  openSheet(`<div class="paysheet py1">
    <div id="pyHead"></div>
    <div id="payAns" class="py-ans" aria-live="polite"></div>
    <div id="pyKeys"></div>
    <div class="py-foot" id="pyGo"></div>
  </div>`);
  payHead(); payRender(); payWifi();
}
/* 와이파이로 장소: 직접 받는 앱에서 위치 권한이 있을 때만. 매장 종류만 폰 안에서 쓰고 저장·전송 안 함 */
const WIFI_PLACE = { 편의점: 'conv', 카페: 'cafe', 베이커리: 'cafe', 디저트: 'cafe', 패스트푸드: 'food', 마트: 'groc' };
function payWifi() {
  const B = window.BudgerNative; if (!PY || !B || typeof B.wifiPlace !== 'function' || apkSrc() === 'play') return;
  let now = null; try { now = clueOf(JSON.parse(typeof B.shopClues === 'function' ? B.shopClues() : `{"wf":${B.wifiNow ? B.wifiNow() : '[]'}}`), Date.now()); } catch {}
  const wg = shopGuess(now);
  if (wg && wg.place) { PY.place = wg.place; PY.merchant = wg.merchant; PY.cands = []; PY.guessed = true; PY.guess = { ...PY.guess, why: `${wg.merchant} · ${wg.why.length ? (() => { const w = wg.why.join('·'), c = w.charCodeAt(w.length - 1) - 0xac00; return w + (c >= 0 && c % 28 ? '이' : '가'); })() + ' 지난번 결제 때와 같아요' : '지난번 여기서 결제했어요'}` }; payHead(); payRender(); return; }
  let j = {}; try { j = JSON.parse(B.wifiPlace() || '{}'); } catch {}
  if (j.err === 'fine-off') { if (!S.wifiAsk) { const h = $('#pyHead'); h && h.insertAdjacentHTML('beforeend', `<button class="py-wifi" data-act="pay-wifi-on">${ic('near', 's')}와이파이로 가게 알아보기</button>`); } return; }
  const id = (j.kinds || []).map((k) => WIFI_PLACE[k]).find(Boolean); if (!id) return;
  PY.place = id; PY.cands = []; PY.guessed = true; PY.guess = { ...PY.guess, why: `와이파이로 봤어요 · ${GGBAdvisor.placeOf(id).label}` }; payHead(); payRender();
}
window.__budgerLoc = () => payWifi();
// 앱 아이콘·위젯에서 바로: pay(버저 결제 추천) · add(적기) · todo(확인할 거)
window.__budgerOpen = (w) => { if (!S.onboarded || (S.pin && !sessionStorage.getItem('ggb.unlocked'))) return; try { widgetTake(); } catch {} w = String(w || ''); const [w0, arg] = w.split('.'); if (w0 === 'pay' && arg && GGBAdvisor.placeOf(arg)) { closeSheet(); sheetPay({ place: arg }); return; } if (w0 === 'tx' && arg) { const t = S.txs.find((x) => x.id === arg && !x.deleted); closeSheet(); if (t) sheetTx(t); return; } if (w === 'pay') { closeSheet(); sheetPay(); } else if (w === 'add') { closeSheet(); sheetTx(null, {}); } else if (w === 'cycle') { closeSheet(); CY = null; sheetCycle(); } else if (w === 'todo') { closeSheet(); UI.tab = 'book'; render(); sheetDeck(); } else if (w === 'srch') { closeSheet(); UI.tab = 'book'; UI.srch = true; UI.q = ''; render(); } };
function payHead() {
  const h = $('#pyHead'); if (!h || !PY) return;
  const P = GGBAdvisor.placeOf(PY.place);
  if (PY.cands.length) {
    h.innerHTML = `<p class="py-q">어디서 내요?</p><p class="py-ctx">${PY.guess.top.length ? '이 시간대에 여러 곳이 섞여 있어요' : '아직 이 시간대 기록이 적어요'}</p>
      <div class="py-chips" role="group" aria-label="어디서">${PY.cands.map((id) => `<button data-pplace="${id}" aria-pressed="${id === PY.place}">${esc(GGBAdvisor.placeOf(id).label)}</button>`).join('')}${PY.cands.length < GGBAdvisor.PLACES.length ? '<button data-act="pay-other" aria-pressed="false">다른 곳</button>' : ''}</div>`;
  } else {
    h.innerHTML = `<p class="py-ctx">${esc(PY.guessed && PY.guess.why ? PY.guess.why : (P ? P.label : '여기'))} · ${nowHM()}<button class="py-chg" data-act="pay-other">바꾸기</button></p>`;
  }
  const k = $('#pyKeys');
  if (k) k.innerHTML = PY.keys ? `<p class="pay-amt" id="payAmt" aria-live="polite"><span class="num">${PY.amt ? Number(PY.amt).toLocaleString('ko-KR') : '0'}</span><small>원</small></p>
      <div class="keys">${['1', '2', '3', '4', '5', '6', '7', '8', '9', '00', '0', 'del'].map((k2) => `<button data-pkey="${k2}" aria-label="${k2 === 'del' ? '지우기' : k2}">${k2 === 'del' ? ic('left') : k2}</button>`).join('')}</div>`
    : `<div class="py-in"><button class="py-amtin" data-act="pay-keys">${ic('plus', 's')}금액 넣으면 얼마 아끼는지</button></div>`;
}
function payKey(k) {
  if (!PY) return;
  if (k === 'del') PY.amt = PY.amt.slice(0, -1); else if ((PY.amt + k).length <= 9) PY.amt = (PY.amt + k).replace(/^0+/, '');
  const el = $('#payAmt .num'); if (el) el.textContent = PY.amt ? Number(PY.amt).toLocaleString('ko-KR') : '0';
  payRender();
}
function payRender() {
  const box = $('#payAns'); if (!box || !PY) return;
  const cs = myCards().filter((c) => c.card), go = $('#pyGo');
  const r = GGBAdvisor.advise(payInput(PY.place || '', Number(PY.amt) || 0));
  PY.res = r;
  const b = r.best;
  if (!b || (!b.card && !b.local && !b.coupon)) { PY.res = null; box.innerHTML = `<p class="py-if">${esc(r.place?.label || '여기')}이면</p><p class="py-name">뭘로 내도 비슷해요</p><p class="py-why">지금 아는 카드로는 차이가 없어요</p>`; if (go) go.innerHTML = `<button class="btn primary block" data-act="pay-done">알겠어요</button>`; return; }
  const c = b.card, art = c ? cardArt(cs.find((y) => y.accId === c.accId)?.card) : `<span class="fx-art loc" aria-hidden="true"></span>`;
  const name = (c && (c.name || acc(c.accId)?.name)) || (b.local && b.local.name) || b.head || '이 카드';
  const save = b.save ? `<b class="num py-save">−${b.save.toLocaleString('ko-KR')}<small>아껴요</small></b>` : '';
  const bar = PY.amt && c && c.prev > 0 ? (() => { const done = c.spent + (c.counted || 0), a2 = Math.min(1, c.spent / c.prev), w = Math.min(1 - a2, (c.counted || 0) / c.prev); const m1 = (n) => String(Math.round(n / 1e4)); return `<span class="pay-bar" aria-hidden="true"><i style="width:${a2 * 100}%"></i><i class="new" style="left:${a2 * 100}%;width:${w * 100}%"></i></span><span class="pay-meta"><span>실적 ${m1(done)} / ${m1(c.prev)}만</span><span>${done >= c.prev ? `${ic('check', 's')} 채웠어요` : `${manOf(c.prev - done)} 남음`}</span></span>`; })() : '';
  const why = [...b.why.filter((w) => !/^실적 /.test(w)), ...b.why.filter((w) => /^실적 /.test(w))].slice(0, 1);
  const steps = b.steps.length > 1 ? `<ol class="pay-steps">${b.steps.map((s2) => `<li>${esc(s2.line)}</li>`).join('')}</ol>` : '';
  // 대안은 이름과 금액이 다 있을 때만
  const alt = r.alt && r.alt.head && r.alt.save > 0 ? `<div class="pay-alt">${r.alt.card ? cardArt(cs.find((y) => y.accId === r.alt.card.accId)?.card) : `<span class="fx-art loc" aria-hidden="true"></span>`}<span class="grow">${esc(r.alt.head)}</span><b class="num">−${r.alt.save.toLocaleString('ko-KR')}</b></div>` : '';
  const loc = !b.local ? liveAccs().find((a) => a.kind === 'local' && !(couple() && a.owner === 'us') && (balances()[a.id] || 0) > 0) : null;
  const locLine = loc ? `<div class="py-loc">${ic('coin', 's')}<span class="grow">${esc(loc.name)}</span><small>${r.place && r.place.local === false ? '이 가게 안 돼요' : '여기선 카드가 나아요'}</small></div>` : '';
  const foot = [c && c.asOf ? `${c.asOf.slice(0, 7)} 공개 자료 기준` : '', r.guessedAmt && !PY.amt ? `${manOf(r.amt)}쯤 쓴다고 보고 계산했어요` : '', ...b.tags].filter(Boolean);
  box.innerHTML = `<p class="py-if">${esc(r.place?.label || '여기')}이면</p>
    <div class="py-best">${art}<b class="py-name">${esc(name)}</b>${save}</div>
    ${why.length ? `<p class="py-why">${esc(why[0])}</p>` : ''}${steps}${bar}${alt}${locLine}
    ${r.excluded.length ? `<p class="pay-foot">${esc(r.notes[0])}</p>` : ''}<p class="pay-foot">${esc(foot.join(' · '))}${c && c.src ? ` · <a href="${esc(c.src)}" target="_blank" rel="noopener">원본</a>` : ''}</p>`;
  if (go) go.innerHTML = `<button class="btn primary block" data-act="pay-go">${esc(name)}${/[가-힣]$/.test(name) && (name.charCodeAt(name.length - 1) - 0xac00) % 28 && (name.charCodeAt(name.length - 1) - 0xac00) % 28 !== 8 ? '으로' : '로'} 낼게요</button>`;
}
function payGo() {
  const r = PY && PY.res, b = r && r.best; if (!b) return;
  const accId = (b.card && b.card.accId) || (b.local && b.local.accId) || '';
  const name = (b.card && (b.card.name || acc(b.card.accId)?.name)) || (b.local && b.local.name) || b.head || '이 카드';
  S.lastAdvice = { at: Date.now(), spot: (PY && PY.spot) || '', merchant: (PY && PY.merchant) || '', amt: r.amt, place: r.place.id, accId, save: b.save };
  // 기다리는 결제: 알림이 오면 맞춰 두고, 10분 안 오면 확인할 거 "현금이었나요?"
  S.payWait = { at: Date.now(), date: today(), time: nowHM(), amt: Number(PY.amt) || 0, place: r.place.id, accId, name, save: Number(PY.amt) ? b.save : 0 };
  save(false);
  const w = payWallet();
  const c = b.card ? myCards().find((x) => x.accId === b.card.accId) : null;
  openSheet(`<div class="paygo">
    <div class="paygo-art">${c ? cardArt(c.card) : `<span class="fx-art loc" aria-hidden="true"></span>`}</div>
    <p class="py-q">${esc(name)} 꺼내세요</p>
    ${b.steps.length > 1 ? `<ol class="pay-steps big">${b.steps.map((s2) => `<li>${esc(s2.line)}</li>`).join('')}</ol>` : ''}
    <p class="muted">결제 알림이 오면 버저가 맞춰 둘게요</p>
    <div class="py-foot">${w ? `<button class="btn primary block" data-act="pay-wallet" data-pkg="${esc(w.pkg)}">${esc(w.name)} 열기</button>` : ''}<button class="btn ${w ? 'ghost' : 'primary'} block" data-act="pay-done">닫기</button></div>
  </div>`);
  bzPlay('bounce');
}
// 기다리는 결제 풀기: 그 뒤로 자동으로 들어온 지출이 있으면 끝 (맞으면 '아꼈어요' 한 줄)
function payWaitMatch(txs) {
  const W = S.payWait; if (!W) return null;
  const t = (txs || []).find((x) => SPENDS.has(x.t) && x.src !== 'manual' && x.source !== 'manual' && (x.created || 0) >= W.at - 60e3);
  if (!t) return null;
  S.payWait = null; save(false);
  return { t, same: !!W.accId && t.acc === W.accId, W };
}
function cashAsk() {
  const W = S.payWait; if (!W) return false;
  if (Date.now() - W.at > 2 * 864e5) { S.payWait = null; save(false); return false; }
  if (Date.now() - W.at < 10 * 60e3) return false;
  // 그 사이 앱이 닫혀 있어 못 맞춘 경우: 이미 들어온 기록으로 한 번 더 맞춰 봄
  if (payWaitMatch(myTx())) return false;
  return true;
}
// 결제 뒤 비교: 오늘 카드 결제가 새로 들어오면 (차이 500원 이상, 하루 1번)
/* 근처 가게: 위치 한 번(약 100m로 반올림) → /api/place(카카오 로컬) → 2~3곳. 이 자리에서 실제로 결제한 가게를 기억해 맨 앞에 */
const placeUrl = () => { const c = window.GGB_CONFIG || {}; return /\.vercel\.app$/.test(location.hostname) ? '/api/place' : c.aiOrigin ? c.aiOrigin.replace(/\/$/, '') + '/api/place' : ''; };
async function payNear() {
  const out = $('#nearOut'); if (!out || !PY) return;
  const url = placeUrl(); if (!url || !navigator.geolocation) { out.innerHTML = '<small class="muted">지금은 근처 가게를 못 찾아요</small>'; return; }
  out.innerHTML = '<small class="muted">위치 확인 중…</small>';
  const pos = await new Promise((res) => navigator.geolocation.getCurrentPosition((p) => res(p), () => res(null), { enableHighAccuracy: false, timeout: 8000, maximumAge: 60000 }));
  if (!pos) { out.innerHTML = '<small class="muted">위치를 못 받았어요. 아래에서 골라 주세요</small>'; return; }
  const x = Math.round(pos.coords.longitude * 1000) / 1000, y = Math.round(pos.coords.latitude * 1000) / 1000, spot = `${y},${x}`;
  PY.spot = spot;
  let list = [];
  try { const j = await (await fetch(`${url}?x=${x}&y=${y}`)).json(); if (j.off) { out.innerHTML = '<small class="muted">근처 가게 찾기는 곧 켜져요</small>'; return; } list = j.places || []; } catch { out.innerHTML = '<small class="muted">근처 가게를 못 불러왔어요</small>'; return; }
  const mem = (S.placeMem || {})[spot];
  if (mem) list = [{ name: mem.name, place: mem.place, mem: true }, ...list.filter((p) => p.name !== mem.name)];
  PY.near = list.slice(0, 3);
  out.innerHTML = PY.near.length ? PY.near.map((p, i) => `<button class="nchip" data-pnear="${i}" aria-pressed="false">${pic(p.place)}<span>${esc(p.name)}</span>${p.mem ? '<small>지난번</small>' : ''}</button>`).join('') : '<small class="muted">근처에 가게가 안 보여요. 아래에서 골라 주세요</small>';
}
function placeLearn(txs) {
  const L = S.lastAdvice; if (!L || !L.spot || Date.now() - L.at > 30 * 60e3) return;
  const t = (txs || []).find((x) => x.t === 'spend' && x.src !== 'manual' && x.date === today()); if (!t || !t.merchant) return;
  (S.placeMem ||= {})[L.spot] = { name: t.merchant, place: PLACE_OF_TX(t) || L.place, at: today(), card: t.acc, ok: L.accId ? L.accId === t.acc : null };
  const keys = Object.keys(S.placeMem); if (keys.length > 200) delete S.placeMem[keys.sort((a, b) => (S.placeMem[a].at || '').localeCompare(S.placeMem[b].at || ''))[0]];
  L.spot = ''; save(false);
}
function payAfter(txs) {
  placeLearn(txs);
  const m = payWaitMatch(txs);
  if (!window.GGBAdvisor || S.afterPayDay === today()) return '';
  if (m && m.same && m.W.save > 0) { S.afterPayDay = today(); S.afterPay = { day: today(), kind: 'saved', name: m.W.name, more: m.W.save, txId: m.t.id }; save(false); setTimeout(payPeekShow, 700); return `${m.W.name}로 ${m.W.save.toLocaleString('ko-KR')}원 아꼈어요`; }
  const cs = payInput('food', 0).cards;
  for (const t of txs || []) {
    if (t.t !== 'spend' || t.date !== today() || t.src === 'manual') continue;
    const a = GGBAdvisor.afterPay(t, cs, { today: today() });
    if (a) { S.afterPayDay = today(); S.afterPay = { day: today(), name: a.name, more: a.more, txId: t.id }; save(false); setTimeout(payPeekShow, 700); return `${a.name}였으면 ${a.more.toLocaleString('ko-KR')}원 더 아꼈어요`; }
  }
  return '';
}


/* 캡처·사진으로 채우기: 글자 인식은 이 폰 안에서 (tesseract.js, 한국어) */
let OCRW = null;
async function ocrWorker(onp) {
  if (OCRW) return OCRW;
  if (!window.Tesseract) await new Promise((res, rej) => { const sc = document.createElement('script'); sc.src = 'ocr/tesseract.min.js'; sc.onload = res; sc.onerror = rej; document.head.appendChild(sc); });
  const base = new URL('ocr/', location.href).href;
  OCRW = await Tesseract.createWorker(['kor', 'eng'], 1, { workerPath: base + 'worker.min.js', corePath: base + 'core/', langPath: base + 'lang', gzip: true, logger: (m) => onp && m.status === 'recognizing text' && onp(m.progress) });
  return OCRW;
}
function sheetShot(accId) {
  IMP = null;
  const def = (accId && acc(accId)) || S.accs.find((a) => a.kind === 'card' && a.owner !== 'us') || S.accs.find((a) => a.owner !== 'us') || S.accs[0];
  openSheet(`<h3 id="sheetTitle" class="bigtitle">캡처·사진으로<br>채우기</h3>
    <p class="muted">다른 앱의 거래내역 캡처, 영수증 사진 여러 장을 한 번에 골라요. 글자는 먼저 이 폰 안에서 읽고, 화면 합계와 안 맞을 때만 캡처를 버저 AI로 보내요(보낸 기록은 내 데이터 지키기에).</p>
    <label class="imp-file"><input type="file" id="shotFile" accept="image/*" ${oldApk() ? '' : 'multiple'}>${ic('photo', 's')} 캡처·사진 고르기</label>
    <h2>어느 계좌·카드 내역인가요?</h2>
    <div class="chips" role="group" aria-label="계좌">${liveAccs().filter((a) => couple() || a.owner !== 'us').map((a) => `<button class="chip" data-impacc="${a.id}" aria-pressed="${a.id === def?.id}">${esc(a.name)}</button>`).join('')}</div>
    <div id="impOut"></div>
    ${window.BudgerNative && typeof window.BudgerNative.ocr === 'function' ? '' : '<p class="small muted">처음 한 번은 글자 인식 파일(약 9MB)을 받아요. 와이파이에서 하면 좋아요.</p>'}`);
  sheet.dataset.impacc = def?.id || '';
  watchPick($('#shotFile'), (files) => readShots(files));
}
/* 카드·은행 앱에서 캡처를 '공유 → Budger'로 보내면(안드로이드 앱 28+): 폰 안에서 받아 캡처 시트로 바로 읽기 */
function takeSharedShots() {
  const B = window.BudgerNative, q = new URL(location.href).searchParams;
  if (q.get('src') !== 'shareimg' || !B || typeof B.sharedCount !== 'function' || !S.onboarded) return;
  history.replaceState(null, '', location.pathname);
  const n = Math.min(20, +B.sharedCount() || 0), files = [];
  for (let k = 0; k < n; k++) {
    const b64 = B.sharedImage(k); if (!b64) continue;
    files.push(b64File(b64, `shared-${k + 1}`));
  }
  try { B.clearShared(); } catch {}
  if (!files.length) { toast('공유한 사진을 못 열었어요. 캡처로 채우기에서 골라 주세요'); return; }
  sheetShot(); setTimeout(() => readShots(files), 60);
}
/* 안드로이드 앱 14 전 빌드는 '여러 장 고르기' 결과를 웹으로 못 넘겨서(고른 뒤 아무 일 없음) 한 장씩 고르게 한다 */
function apkVer() { const m = navigator.userAgent.match(/BudgerApp\/(\d+)/); return m ? +m[1] : 0; }
function oldApk() { const v = apkVer(); return v > 0 && v < 14; }
/* 안드로이드 앱 최신 빌드 번호 (GitHub 릴리스 android-N, 하루 한 번만 묻는다). Play 테스트 앱은 자동으로 안 올라가서 옛 빌드에 머물 수 있다 */
const APK_DIRECT = 'https://github.com/daewon-yoon/budger/releases/latest/download/budger.apk';
function apkLatest() {
  const c = S.apkLatest; if (c && Date.now() - c.at < 864e5) return c.n || 0;
  S.apkLatest = { n: c?.n || 0, at: Date.now() };
  fetch('https://api.github.com/repos/daewon-yoon/budger/releases/latest').then((r) => r.json()).then((j) => { const n = +String(j.tag_name || '').replace(/\D/g, ''); if (n) { S.apkLatest = { n, at: Date.now() }; save(false); if (UI.tab === 'book') render(); } }).catch(() => {});
  return c?.n || 0;
}
function apkStale() { const v = apkVer(); if (!v) return false; const L = apkLatest(); return v < 14 || (L && v < L); }
// '나중에'를 누르면 그 최신 번호가 바뀔 때까지(더 새 빌드가 나올 때까지) 다시 안 물음
function apkAsk() { return apkStale() && !(S.apkSkip && S.apkSkip >= (S.apkLatest?.n || 0) && S.apkSkipAt && Date.now() - S.apkSkipAt < 7 * 864e5); }
/* 어디서 깔았나: 새 빌드는 UA에 BudgerSrc/play|other. 옛 빌드는 모름 → Play 먼저, APK는 보조 */
function apkSrc() { const m = navigator.userAgent.match(/BudgerSrc\/(\w+)/); return m ? m[1] : ''; }
const PLAY_STORE = 'https://play.google.com/store/apps/details?id=io.github.daewonyoon.budger';
function apkUpdRow() { if (!apkStale()) return ''; const v = apkVer(), L = S.apkLatest?.n || 0, play = apkSrc() !== 'other';
  return `<button class="todo-row" data-act="apk-update"><span class="tile dsh">${ic('down')}</span><span class="tn"><b>${play ? 'Play 스토어에서 업데이트해 주세요' : '앱을 새로 받아 주세요'}</b><small>${v < 14 ? '예전 빌드' : `지금 ${v}번 빌드`}${L ? ` · 최신 ${L}번` : ''} · 사진 올리기·결제 알림 인식이 고쳐졌어요</small></span>${ic('right', 's')}</button>`; }
function sheetApkUpdate() {
  const v = apkVer(), L = S.apkLatest?.n || 0, src = apkSrc();
  const apkPart = `<ol class="steps">
      <li><b>먼저 백업</b>: 아래 버튼으로 모든 기록을 복사해 둬요. 앱을 지우면 이 폰의 기록도 같이 지워지거든요.</li>
      <li><b>새 앱 받기</b>를 눌러 설치해요. "업데이트할 수 없어요"가 뜨면 지금 앱을 지우고 다시 설치해요.</li>
      <li>새 앱을 열고 <b>설정 › 백업과 복원</b>에 붙여 넣어요. 알림 읽기도 다시 켜 주세요.</li>
    </ol>
    <button class="btn block" data-act="backup-copy">${ic('copy', 's')}1. 전체 백업 복사</button>
    <a class="btn ${src === 'other' ? 'primary' : ''} block" style="margin-top:10px" href="${APK_DIRECT}" target="_blank" rel="noopener">2. 새 앱 받기 (APK)</a>`;
  // 앱 안에서는 market:// 로 Play 앱을 바로 연다(https 주소는 브라우저로 갈 때가 있음). 업데이트가 안 보이면 Play가 목록을 아직 안 새로 고친 것 → 테스트 페이지에서 '업데이트' 버튼이 바로 보임
  const playPart = `<p>Play 스토어에서 받은 앱이면 <b>업데이트</b>만 누르면 돼요. 기록은 그대로 남아요.</p>
    <a class="btn primary block" href="${apkVer() ? PLAY_STORE.replace('https://play.google.com/store/apps/', 'market://') : PLAY_STORE}" target="_blank" rel="noopener">Play 스토어에서 업데이트</a>
    <a class="btn block" style="margin-top:10px" href="https://play.google.com/apps/testing/io.github.daewonyoon.budger" target="_blank" rel="noopener">'열기'만 보이면 여기서 받기</a>`;
  openSheet(`<h3 id="sheetTitle" class="bigtitle">앱 업데이트</h3>
    <p class="muted">지금 앱은 ${v < 14 ? '예전 빌드(14번 이전)' : `${v}번 빌드`}예요${L ? `, 최신은 ${L}번이에요` : ''}. 예전 빌드는 사진이 앱으로 안 넘어오고, 카드사 앱 몇 곳의 결제 알림만 읽어요.</p>
    ${src === 'other' ? apkPart : src === 'play' ? playPart : `${playPart}<details style="margin-top:14px"><summary class="small muted">Play 말고 GitHub에서 받은 앱이라면</summary>${apkPart}</details>`}
    <p class="small muted" style="margin-top:10px">짝꿍과 공유한 항목은 다시 연결하면 돌아와요.</p>`);
}
/* 알림 점검 (새 앱만): 알림 읽기가 살아 있는지 + 금액은 있는데 결제로 안 본 알림(이 폰에 하루만) */
function sheetNotiCheck() {
  const pm = nativePerms(), B = window.BudgerNative || {};
  const ago = (ms) => { if (!ms) return '아직 없음'; const m = Math.round((Date.now() - ms) / 60000); return m < 1 ? '방금' : m < 60 ? `${m}분 전` : m < 1440 ? `${Math.round(m / 60)}시간 전` : `${Math.round(m / 1440)}일 전`; };
  let drops = []; try { drops = typeof B.drops === 'function' ? JSON.parse(B.drops() || '[]') : null; } catch (e) { drops = []; }
  UI.drops = drops || [];
  openSheet(`<h3 id="sheetTitle">알림 점검</h3>
    <div class="list">
      <div class="li"><span class="t">알림 읽기<small>${pm.noti ? '켜짐' : '꺼짐 — 아래 버튼으로 켜 주세요'}</small></span></div>
      ${drops ? `<div class="li"><span class="t">마지막으로 본 알림<small>${ago(pm.seen)}</small></span></div><div class="li"><span class="t">마지막 결제 알림<small>${ago(pm.pay)}</small></span></div>` : ''}
    </div>
    ${pm.noti ? '' : `<button class="btn primary block" data-act="nat-noti">알림 읽기 켜기</button>`}
    ${drops == null ? `<p class="result">이 앱은 예전 빌드라 점검을 못 해요. 새 앱을 받아 주세요.</p><button class="btn primary block" data-act="apk-update">앱 새로 받기</button>`
      : `<h2>금액은 있는데 결제로 안 본 알림 <small class="muted">(이 폰에만 하루)</small></h2>
      ${drops.length ? `<div class="list">${drops.slice().reverse().map((d, i) => `<div class="li"><span class="t" style="white-space:pre-line">${esc(String(d.text).slice(0, 140))}<small>${ago(d.at)}</small></span><button class="btn" data-dropok="${drops.length - 1 - i}">결제예요</button></div>`).join('')}</div>
        <p class="small muted">'결제예요'를 누르면 장부의 확인할 거로 들어가요.</p>` : '<p class="small muted">없어요. 결제했는데 안 들어왔다면, 그 알림이 금액(원)을 안 보여 주는 형식일 수 있어요. 알림을 캡처해서 의견으로 보내 주세요.</p>'}`}`);
}
/* 사진을 골랐는데 앱으로 안 넘어오면(고르기 창은 닫혔는데 change가 안 옴) 조용히 끝내지 말고 화면에 알린다 */
function watchPick(inp, onFiles) {
  let waiting = false, t = 0;
  inp.addEventListener('click', () => { waiting = true; const out = $('#impOut'); if (out) out.innerHTML = ''; });
  inp.addEventListener('change', (e) => { waiting = false; clearTimeout(t); const f = [...e.target.files]; e.target.value = ''; if (f.length) onFiles(f); else noPick(); });
  const back = () => { if (!waiting || document.visibilityState === 'hidden') return; clearTimeout(t); t = setTimeout(() => { if (waiting) { waiting = false; noPick(); } }, 2500); };
  window.addEventListener('focus', back); document.addEventListener('visibilitychange', back);
}
function noPick() {
  const out = $('#impOut'); if (!out) return;
  const v = apkVer();
  out.innerHTML = `<p class="result">고른 사진이 넘어오지 않았어요.${v >= 14 ? ` 지금 앱은 ${v}번 빌드예요.` : ''} ${oldApk() ? '이 빌드는 사진을 넘기지 못하는 문제가 있어요. 새 앱으로 바꾸기 전까지는 한 장씩 고르거나 크롬에서 mybudger.vercel.app 을 열어 올려 주세요.' : '사진첩 대신 파일 앱에서 골라 보거나, 크롬에서 mybudger.vercel.app 을 열어 올려 주세요.'}</p>`;
}
/* 캡처 읽다 멈춘 이유를 그대로 보여 준다 (예전엔 무슨 오류든 '글자 인식 파일' 문구 하나였음) */
function shotErrMsg(e, file) {
  const s = e instanceof Event ? 'load' : String((e && (e.name + ' ' + e.message)) || e);
  if (s === 'load' || /network|fetch|load|importScripts|NetworkError/i.test(s)) return '글자 인식 파일을 못 받았어요. 인터넷 연결을 확인하고 다시 골라 주세요.';
  if (/decode|InvalidState|bitmap|image/i.test(s)) return `이 사진을 열지 못했어요${file && file.type ? ` (${esc(file.type)})` : ''}. 화면 캡처(PNG·JPG)로 골라 주세요.`;
  return `캡처를 읽다 멈췄어요: ${esc(s.slice(0, 120))}`;
}
/* 기기 안 글자 인식: 안드로이드 앱이면 폰의 ML Kit(한국어), 아니면 tesseract.js(한국어+영어). 둘 다 무료, 사진은 폰 밖으로 안 나감 */
const NOCR = {};
window.__budgerOcr = (id, json) => { const f = NOCR[id]; if (f) { delete NOCR[id]; f(json); } };
async function ocrCanvas(c) {
  const id = uid(), b64 = c.toDataURL('image/jpeg', 0.92).split(',')[1];
  const j = await new Promise((res) => { NOCR[id] = res; try { window.BudgerNative.ocr(id, b64); } catch (e) { res(null); } setTimeout(() => { if (NOCR[id]) { delete NOCR[id]; res(null); } }, 8000); });
  try { return j ? ((typeof j === 'string' ? JSON.parse(j) : j).lines || []).sort((a, b) => a.y0 - b.y0) : []; } catch { return []; }
}
async function nativeOcr(file) {
  if (!window.BudgerNative || typeof window.BudgerNative.ocr !== 'function') return null;
  const bmp = await createImageBitmap(file);
  // 긴 캡처는 세로로 잘라(겹침 160px) 읽고, 겹친 부분은 한 번만 쓴다
  const W = Math.min(bmp.width, 1080), k = W / bmp.width, H = Math.round(bmp.height * k), step = Math.round(W * 2), ov = 160, lines = [];
  for (let y = 0; y < H; y += step - ov) {
    const h = Math.min(step, H - y), c = document.createElement('canvas'); c.width = W; c.height = h;
    c.getContext('2d').drawImage(bmp, 0, y / k, bmp.width, h / k, 0, 0, W, h);
    const id = uid(), b64 = c.toDataURL('image/jpeg', 0.92).split(',')[1];
    const j = await new Promise((res) => { NOCR[id] = res; try { window.BudgerNative.ocr(id, b64); } catch (e) { res(null); } setTimeout(() => { if (NOCR[id]) { delete NOCR[id]; res(null); } }, 20000); });
    if (!j) return null;
    const got = (typeof j === 'string' ? JSON.parse(j) : j).lines || [];
    const lo = y === 0 ? -1 : ov / 2, hi = y + h >= H ? 1e9 : h - ov / 2;
    for (const l of got) { const cy = (l.y0 + l.y1) / 2; if (cy > lo && cy <= hi) lines.push({ ...l, y0: l.y0 + y, y1: l.y1 + y }); }
    if (y + h >= H) break;
  }
  return { lines, engine: 'mlkit' };
}
async function localOcr(file, onp) {
  const n = await nativeOcr(file).catch(() => null); if (n && n.lines.length) return n;
  const w = await ocrWorker(onp);
  // 흑백·대비 조금 올리고, 폭이 좁으면 1080까지 키워서 읽는다 (작은 회색 글씨·콤마가 덜 깨짐)
  const bmp = await createImageBitmap(file), k = bmp.width < 1000 ? 1080 / bmp.width : 1, c = document.createElement('canvas');
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  const g = c.getContext('2d'); g.filter = 'grayscale(1) contrast(1.15)'; g.drawImage(bmp, 0, 0, c.width, c.height);
  const { data } = await w.recognize(c, {}, { text: true, blocks: true });
  const lines = []; for (const b of data.blocks || []) for (const p of b.paragraphs || []) for (const l of p.lines || []) lines.push({ text: l.text.trim(), x0: l.bbox.x0, y0: l.bbox.y0, x1: l.bbox.x1, y1: l.bbox.y1 });
  return { lines, text: data.text || '', engine: 'tesseract' };
}
/* 카드 그림(썸네일)으로 같은 카드끼리 묶기 (12-20 사용자 "삼성카드도 카드 모양 보이지 않니"):
   줄마다 오른쪽 끝(금액 아래)의 작은 사각형을 6×4 칸 평균 색으로 재서, 꽉 찬 그림이면 서명으로 비교. 그림은 이 폰에서만 씀 */
function iconSig(bmp, left, top, w, h) {
  try {
    if (top < 0 || top + h > bmp.height) return null;
    const c = document.createElement('canvas'); c.width = 24; c.height = 24; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(bmp, left, top, w, h, 0, 0, 24, 24);
    const d = g.getImageData(0, 0, 24, 24).data; let ink = 0; for (let i = 0; i < d.length; i += 4) if ((d[i] + d[i + 1] + d[i + 2]) / 3 < 230) ink++;
    if (ink < 24 * 24 * 0.12) return null; // 아이콘 없음
    const sig = []; for (let gy = 0; gy < 4; gy++) for (let gx = 0; gx < 4; gx++) { let r = 0, gg = 0, b = 0; for (let yy = gy * 6; yy < gy * 6 + 6; yy++) for (let xx = gx * 6; xx < gx * 6 + 6; xx++) { const i = (yy * 24 + xx) * 4; r += d[i]; gg += d[i + 1]; b += d[i + 2]; } sig.push(Math.round(r / 36), Math.round(gg / 36), Math.round(b / 36)); }
    return sig;
  } catch { return null; }
}
const sigDist = (a, b) => (a && b && a.length === b.length ? Math.sqrt(a.reduce((s2, v, i) => s2 + (v - b[i]) ** 2, 0) / a.length) : 999);
/* 아이콘 → 분류: 같은 카드사 화면에서 같은 아이콘이었던 내 기록의 분류(가게 이름으로 확실했던 것·내가 고친 것) 표 */
// 가게 이름 규칙(키워드·내가 고친 분류)으로 확실한 분류인가 = 아이콘을 배워도 되는가
const GGBCatSure = (m) => { if (!m) return false; const key = m.replace(/\s+/g, ''); return !!(S.mmap || {})[key] || KEYWORDS.some(([, re]) => re.test(m)); };
function iconCatOf(sig, iss) {
  if (!sig) return ''; let best = null, bd = 15;
  for (const e of S.iconCat || []) { if (e.iss !== iss) continue; const dd = sigDist(e.sig, sig); if (dd < bd) { bd = dd; best = e; } }
  if (!best) return ''; const v = Object.entries(best.v).sort((a, b) => b[1] - a[1]); return v[0] && v[0][1] >= 2 && v[0][0] !== 'etc' && (!v[1] || v[0][1] >= v[1][1] * 2) ? v[0][0] : '';
}
function iconLearn(sig, iss, cat) {
  if (!sig || !cat || cat === 'etc') return; S.iconCat ||= [];
  let e = S.iconCat.find((x) => x.iss === iss && sigDist(x.sig, sig) < 10); if (!e) { e = { iss, sig, v: {} }; S.iconCat.push(e); if (S.iconCat.length > 300) S.iconCat.shift(); }
  e.v[cat] = (e.v[cat] || 0) + 1;
}
/* 한글 가게 이름이 글자 인식에서 영문 몇 글자로 깨지는 경우(예: 'OO(주)' → 'PIE'): 한국 카드사 화면인데 이름이 라틴 2~5자뿐이고
   아는 가게·브랜드가 아니면 '의심'. 그 줄 이름 부분을 작게 잘라 두고, 확인할 거에서 캡처 그대로 보여 주며 한 번 묻는다 */
const KNOWN_MISREAD = { PIE: '민팃' }; // 사용자 폰에서 실제로 확인된 캡처 오독만 넣는다(짐작으로 늘리지 말 것)
const nameDoubt = (m, iss) => { const c = String(m || '').replace(/\s|\(.*?\)|[().&'-]/g, ''); return !!iss && /^[A-Z]{2,5}$/.test(c) && !GGBCatSure(m) && !S.nameOk?.[c.toUpperCase()]; };
async function shotThumbs(file, sp) {
  try {
    const rows = sp.rows.filter((x) => x.y != null); if (!rows.length) return;
    const bmp = await createImageBitmap(file), k = bmp.width < 1000 ? 1080 / bmp.width : Math.min(1, 1080 / bmp.width) === 1 ? 1 : 1080 / bmp.width;
    const W = bmp.width, sx = (v) => v / (k || 1);
    const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true });
    const groups = [];
    for (const x of rows) {
      // 왼쪽 업종 아이콘(카드사 화면의 주차·식당·마트… 그림): 서명만 재서 내 기록으로 배운 분류를 짐작에 씀
      { const it = iconSig(bmp, W * 0.02, sx(x.y) - W * 0.03, W * 0.13, W * 0.13); if (it) x.iconSig = it; }
      if (nameDoubt(x.merchant, sp.issuer)) {
        try {
          const t0 = Math.max(0, sx(x.y) - W * 0.035);
          // 폰 글자 인식으로 그 줄만 크게(2.5배) 다시 읽기: 한글이 나오면 그 이름으로
          if (window.BudgerNative && typeof window.BudgerNative.ocr === 'function') {
            const bc = document.createElement('canvas'), sc = 2.5 * Math.min(1, 1080 / W); bc.width = Math.round(W * 0.66 * sc); bc.height = Math.round(W * 0.075 * sc);
            const bg = bc.getContext('2d'); bg.fillStyle = '#fff'; bg.fillRect(0, 0, bc.width, bc.height); bg.drawImage(bmp, W * 0.14, t0, W * 0.66, W * 0.075, 0, 0, bc.width, bc.height);
            const ls = await ocrCanvas(bc), hit = ls.map((l) => cleanMerchant(l.text)).find((t) => /[가-힣]{2,}/.test(t));
            if (hit) { sp.reread = (sp.reread || 0) + 1; x.merchant = hit; }
          }
          if (nameDoubt(x.merchant, sp.issuer)) { const nc = document.createElement('canvas'); nc.width = 360; nc.height = 63; nc.getContext('2d').drawImage(bmp, W * 0.14, t0, W * 0.80, W * 0.14, 0, 0, 360, 63); x.nameImg = nc.toDataURL('image/jpeg', 0.6); x.nameDoubt = true; }
        } catch {}
      }
      const top = sx(x.y) + W * 0.015, h = W * 0.15, left = W * 0.83, w = W * 0.14;
      if (top + h > bmp.height) continue;
      c.width = 42; c.height = 45; g.drawImage(bmp, left, top, w, h, 0, 0, 42, 45);
      const d = g.getImageData(0, 0, 42, 45).data;
      // 꽉 찬 그림인지: 흰 바탕(밝기 235↑)이 아닌 점이 35% 넘고, 가운데 세로줄에도 그림이 있어야(글자 줄은 듬성듬성)
      let fill = 0; for (let i = 0; i < d.length; i += 4) if ((d[i] + d[i + 1] + d[i + 2]) / 3 < 225) fill++;
      if (fill / (42 * 45) < 0.35) continue;
      // 그림 상자(어두운 점이 있는 범위)를 찾아 그 안을 6×4 칸 평균 색으로
      let x0 = 42, x1 = 0, y0 = 45, y1 = 0; for (let yy = 0; yy < 45; yy++) for (let xx = 0; xx < 42; xx++) { const i = (yy * 42 + xx) * 4; if ((d[i] + d[i + 1] + d[i + 2]) / 3 < 225) { x0 = Math.min(x0, xx); x1 = Math.max(x1, xx); y0 = Math.min(y0, yy); y1 = Math.max(y1, yy); } }
      if (x1 - x0 < 8 || y1 - y0 < 12) continue;
      const sig = []; for (let gy = 0; gy < 6; gy++) for (let gx = 0; gx < 4; gx++) { let r = 0, gg = 0, b = 0, n = 0; for (let yy = y0 + Math.floor(gy * (y1 - y0) / 6); yy < y0 + Math.floor((gy + 1) * (y1 - y0) / 6); yy++) for (let xx = x0 + Math.floor(gx * (x1 - x0) / 4); xx < x0 + Math.floor((gx + 1) * (x1 - x0) / 4); xx++) { const i = (yy * 42 + xx) * 4; r += d[i]; gg += d[i + 1]; b += d[i + 2]; n++; } sig.push(r / (n || 1), gg / (n || 1), b / (n || 1)); }
      const dist = (a) => Math.sqrt(a.reduce((s2, v, i) => s2 + (v - sig[i]) ** 2, 0) / sig.length);
      let gp = groups.find((q) => dist(q.sig) < 28);
      if (!gp) { const t = document.createElement('canvas'); t.width = 40; t.height = 56; t.getContext('2d').drawImage(bmp, left + (x0 / 42) * w, top + (y0 / 45) * h, ((x1 - x0) / 42) * w, ((y1 - y0) / 45) * h, 0, 0, 40, 56); gp = { sig, rows: [], thumb: t.toDataURL('image/jpeg', 0.7) }; groups.push(gp); }
      gp.rows.push(x); x._g = gp;
    }
    // 묶음마다 카드 이름: 줄에 적힌 이름(VISA·AMEX·'나무 OO카드')이 있으면 그것, 없으면 '카드사 카드 (그림 N)'으로 두고 나중에 묻기
    const iss = String(sp.issuer || '').replace(/카드$/, '');
    let unnamed = 0;
    for (const gp of groups) {
      const cnt = {}; for (const x of gp.rows) if (x.card) cnt[x.card] = (cnt[x.card] || 0) + 1;
      const best = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0];
      const label = best ? best[0] : (groups.length > 1 || iss ? `${iss || '내'} 카드 (그림 ${++unnamed})` : '');
      for (const x of gp.rows) { if (!x.card && label) x.card = label; x.cardThumb = gp.thumb; if (!best) x.cardAsk = true; }
    }
  } catch {}
}
async function readShots(files) {
  const out = $('#impOut'); if (!files.length || !out) return; SHOT = [];
  const all = []; let viaAi = 0, viaLocal = 0;
  try {
    for (let i = 0; i < files.length; i++) {
      out.innerHTML = waitHTML('scan', `글자 읽는 중 ${i + 1}/${files.length}…`);
      // 1) 폰 안에서 읽고 카드사 화면 구조로 해석 → 2) 읽은 줄 합계가 화면 총액과 맞으면 끝 → 3) 안 맞을 때만 AI
      const loc = await localOcr(files[i], (p) => { const el = $('#impOut p'); if (el) el.textContent = `글자 읽는 중 ${i + 1}/${files.length} · ${Math.round(p * 100)}%`; });
      const sp = loc.lines.length ? GGBShot.parse({ lines: loc.lines }, { today: today() }) : { rows: [] };
      if (window.__shotDebug) window.__shotDebug({ engine: loc.engine, lines: loc.lines.length, sp, raw: loc.lines });
      const iss = sp.issuer || '';
      if (sp.rows && sp.rows.length) await shotThumbs(files[i], sp);
      (S.shotLog ||= []).push({ at: Date.now(), eng: loc.engine, reread: sp.reread || 0, doubt: sp.rows.filter((x) => x.nameDoubt).length, lines: loc.lines.length, rows: sp.rows.length, total: sp.screenTotal || 0, sum: sp.sum || 0, complete: !!sp.complete, more: !!sp.more, iss, cards: [...new Set(sp.rows.map((x) => x.card).filter(Boolean))].length }); if (S.shotLog.length > 30) S.shotLog.shift(); // 문제 보내기용 숫자(가게 이름·그림 없음)
      if (sp.complete && sp.rows.length) { viaLocal++; all.push(...shotRecs(sp).map((x) => ({ ...x, issuer: iss, _shot: i }))); continue; }
      // 아래가 잘린 화면(더보기·건수 > 읽은 줄)은 AI도 못 보니 부르지 않고 다음 캡처를 부탁한다
      const cut = sp.rows.length && (sp.more || (sp.screenCount && sp.screenCount > sp.rows.length));
      if (cut) { viaLocal++; all.push(...shotRecs(sp).map((x) => ({ ...x, issuer: iss, _shot: i }))); SHOT[SHOT.length - 1].unverified = true; continue; }
      out.innerHTML = waitHTML('find', `글자 읽는 중 ${i + 1}/${files.length}… 합계가 안 맞아 AI로 한 번 더`);
      const v = await aiVision(files[i]);
      if (v && v.length) {
        // AI는 카드 그림을 못 보니, 폰에서 읽은 같은 날짜·금액 줄의 카드(그림 묶음)를 옮겨 준다
        const lr = (sp.rows || []).filter((y) => y.card || y.iconSig); for (const x of v) if (!x.card) { const m = lr.find((y) => y.date === x.date && (y.amt === x.amt + (x.disc || 0) || y.amt === x.amt || (y.fx && x.fx && y.fx.amt === x.fx.amt))); if (m) { x.card = m.card; x.cardThumb = m.cardThumb; x.cardAsk = m.cardAsk; } }
        for (const x of v) if (!x.iconSig) { const m = (sp.rows || []).find((y) => y.iconSig && y.date === x.date && (y.amt === x.amt || (y.fx && x.fx && y.fx.amt === x.fx.amt))); if (m) x.iconSig = m.iconSig; }
        viaAi++; all.push(...v.map((x) => ({ ...x, issuer: x.issuer || iss, _shot: i }))); continue; }
      if (sp.rows.length) { viaLocal++; all.push(...shotRecs(sp).map((x) => ({ ...x, issuer: iss, _shot: i }))); SHOT[SHOT.length - 1].unverified = true; continue; }
      const text = loc.text || loc.lines.map((l) => l.text).join('\n');
      const sms = SmsParser.parseMessages(text);
      const ocr = GGBImport.parseOcr(text, today());
      const smsLike = /Web\s*발신|승인|일시불|할부/.test(text);
      const recs = smsLike && sms.length >= ocr.length ? sms.map((p) => ({ date: p.date, time: p.time || '', t: p.t, amt: p.amt, merchant: p.merchant || '', memo: '' })) : ocr;
      all.push(...recs); if (recs.length) SHOT.push({ total: 0, count: 0, rows: recs.length, sum: 0, more: false, canceled: 0, local: true, unverified: true });
    }
  } catch (e) { out.innerHTML = `<p class="result">${shotErrMsg(e, files[0])}</p>`; return; }
  if (!all.length) { out.innerHTML = '<p class="result">금액을 못 찾았어요. 날짜와 금액이 보이게 캡처해 주세요.</p>'; return; }
  S.shotStat ||= { local: 0, ai: 0 }; S.shotStat.local += viaLocal; S.shotStat.ai += viaAi; save(false);
  previewRecords(all);
}
/* 기기 안 해석 결과 → 미리보기 줄 (취소된 줄·원화 없는 외화 줄은 빼고, 합계 표시는 SHOT로) */
/* 캡처 한 줄 → 기록 후보 (기기 안·AI 공통, 12-20 실제 캡처 5장 점검)
   - 할인 줄이 붙으면 낸 돈 = 이용금액 − 할인(전액 할인은 0원이라 뺌)
   - 원화 없는 외화 줄(매출전표 미접수)은 기준 환율로 '약' 원화, 나중에 청구 원화가 오면 고침
   - 카드 이름(끝자리 숫자 없이)은 그대로 넘겨 그 카드 계좌로 */
function shotRec(x) {
  let amt = x.amt, est = false;
  if ((amt == null || amt === 0) && x.fx && x.fx.amt > 0 && x.t !== 'refund') { const r = SmsParser.FX[x.fx.cur] || 0; if (r) { amt = Math.round(x.fx.amt * r); est = true; } }
  if (!(amt > 0)) return null;
  const disc = x.discount > 0 ? Math.min(x.discount, amt) : 0;
  if (disc >= amt) return null; // 전액 할인 = 낸 돈 없음
  const fx = x.fx && x.fx.amt > 0 ? { cur: x.fx.cur, amt: x.fx.amt, rate: Math.round(((amt) / x.fx.amt) * 1000) / 1000, ...(est ? {} : { settled: true }) } : null;
  return { date: x.date, time: x.time || '', t: x.t, amt: amt - disc, merchant: x.merchant || '', inst: x.inst || 0, dateGuess: !!x.dateGuess, fx, cardThumb: x.cardThumb || '', cardAsk: !!x.cardAsk, nameImg: x.nameImg || '', nameDoubt: !!x.nameDoubt, iconSig: x.iconSig || null, icon: x.icon || '', card: String(x.card || '').replace(/\(\s*\*+\d*\s*\)/g, '').replace(/[*|]/g, ' ').replace(/(?<!그림 )\d{2,}/g, '').replace(/\s+/g, ' ').trim().slice(0, 24),
    memo: [disc ? `할인 ${won(disc)} 뺀 금액` : '', fx ? `${fx.cur} ${fx.amt}${est ? ' · 약(청구 전)' : ''}` : '', x.card ? `카드: ${String(x.card).replace(/\(\s*\*+\d*\s*\)|\d{3,}/g, '').trim()}` : '', x.dateGuess ? '날짜 확인' : ''].filter(Boolean).join(' · ') };
}
function shotRecs(sp) {
  const live = sp.rows.filter((x) => !x.canceled);
  SHOT.push({ total: sp.screenTotal || 0, count: sp.screenCount || 0, rows: sp.rows.length, sum: sp.sum, more: sp.more, canceled: sp.rows.length - live.length, local: true });
  return live.map(shotRec).filter(Boolean);
}

/* ───── 계좌·카드 연결 (CODEF, 서버 함수 /api/codef). 연결 번호만 이 폰에 저장 ───── */
const LINK_ORGS = {
  card: [['0306', '신한카드'], ['0301', 'KB국민카드'], ['0303', '삼성카드'], ['0302', '현대카드'], ['0311', '롯데카드'], ['0313', '하나카드'], ['0309', '우리카드'], ['0305', 'BC카드'], ['0304', 'NH농협카드']],
  bank: [['0004', 'KB국민은행'], ['0088', '신한은행'], ['0020', '우리은행'], ['0081', '하나은행'], ['0011', 'NH농협은행'], ['0003', 'IBK기업은행'], ['0090', '카카오뱅크'], ['0092', '토스뱅크']],
};
const codefUrl = () => { const c = window.GGB_CONFIG || {}; return /\.vercel\.app$/.test(location.hostname) ? '/api/codef' : c.aiOrigin ? c.aiOrigin.replace(/\/$/, '') + '/api/codef' : ''; };
// 서버에 연결 키가 있을 때만 '은행·카드 연결'을 보여 준다: 안 되는 연결이 카드사 비밀번호부터 받지 않게
const linkOn = () => !!codefUrl() && !!(window.GGB_CONFIG || {}).codef;
const linkShow = () => linkOn() || !!(S.links || []).length;
async function codef(body) {
  const r = await fetch(codefUrl(), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  return r.json();
}
let LK = { kind: 'card', org: '0306' };
function sheetLink() {
  S.links ||= [];
  const on = linkOn();
  openSheet(`<h3 id="sheetTitle" class="bigtitle">은행·카드<br>연결하기</h3>
    ${S.links.length ? `<div class="list">${S.links.map((l) => `<div class="li"><span class="t">${esc(l.name)}<small>${l.err ? esc(l.err) : '자동'} · ${l.last ? `마지막 ${new Date(l.last).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit' })}` : '아직 안 가져옴'}</small></span><button class="btn line" data-linkdel="${l.id}" aria-label="${esc(l.name)} 연결 끊기">${ic('trash', 's')}</button></div>`).join('')}</div>` : ''}
    ${on ? `<div class="seg" role="group" aria-label="종류"><button data-lkkind="card" aria-pressed="${LK.kind === 'card'}">카드</button><button data-lkkind="bank" aria-pressed="${LK.kind === 'bank'}">은행</button></div>
    <div class="chips" role="group" aria-label="기관">${LINK_ORGS[LK.kind].map(([c, n]) => `<button class="chip" data-lkorg="${c}" aria-pressed="${LK.org === c}">${n}</button>`).join('')}</div>
    <label class="field"><span>${LK.kind === 'card' ? '카드사' : '은행'} 홈페이지 아이디</span><input class="input" id="lkId" autocomplete="off" autocapitalize="off"></label>
    <label class="field"><span>비밀번호</span><input class="input" id="lkPw" type="password" autocomplete="off"></label>
    <p class="small muted">아이디·비밀번호는 연결 한 번에만 쓰고 어디에도 저장하지 않아요. 연결 번호만 이 폰에 남아요. 계좌번호는 앱으로 오지 않아요.</p>
    <button class="btn primary block" data-act="link-go">연결하고 3달 치 가져오기</button>
    <div id="impOut"></div>`
    : `<p class="muted">은행·카드사와 직접 연결하는 기능은 준비 중이에요. 서버 연결이 끝나면 여기서 켜져요. 그동안은 내역 파일이나 캡처로 채워 주세요.</p>
    <div class="list"><button class="li" data-act="import">${ic('down')}<span class="t">은행·카드 내역 파일</span>${ic('right', 's')}</button><button class="li" data-act="shot">${ic('photo')}<span class="t">캡처·사진으로</span>${ic('right', 's')}</button></div>`}`);
}
/* 연결한 카드·은행은 자동: 연결 직후 3달 치, 그 뒤로는 앱을 열 때마다 마지막 이후분 (버튼 없음) */
async function linkPull(l) {
  const end = today(); const start = l.last ? addDays(new Date(l.last).toISOString().slice(0, 10), -3) : addDays(end, -92);
  const r = await codef({ op: 'fetch', kind: l.kind, org: l.org, connectedId: S.linkCid, start: start.replace(/-/g, ''), end: end.replace(/-/g, '') }).catch(() => ({ error: 'net', message: '연결 서비스에 닿지 않아요' }));
  if (r.error) { l.err = r.message || '가져오지 못했어요'; save(false); return { n: 0, err: l.err }; }
  delete l.err; l.last = Date.now();
  const { txs } = toTxs(r.records || [], l.acc);
  for (const t of txs) { t.status = 'confirmed'; t.source = 'link'; if (acc(t.acc)?.biz && t.t !== 'xfer') t.biz = true; S.txs.push(t); }
  save(); return { n: txs.length };
}
function idb() { return new Promise((res, rej) => { const q = indexedDB.open('budger', 1); q.onupgradeneeded = () => q.result.createObjectStore('kv'); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); }); }
async function idbSet(k, v) { const db = await idb(); return new Promise((res) => { const t = db.transaction('kv', 'readwrite'); t.objectStore('kv').put(v, k); t.oncomplete = res; t.onerror = res; }); }
async function idbTake(k) { const db = await idb(); return new Promise((res) => { const t = db.transaction('kv', 'readwrite'); const st = t.objectStore('kv'); const g = st.get(k); g.onsuccess = () => { st.delete(k); }; t.oncomplete = () => res(g.result); t.onerror = () => res(null); }); }
async function bgSyncSetup() {
  try {
    if (!('indexedDB' in window) || !S.linkCid || !(S.links || []).length) return;
    await idbSet('link', { url: codefUrl(), cid: S.linkCid, links: S.links.map((l) => ({ id: l.id, kind: l.kind, org: l.org, last: l.last })) });
    const reg = await navigator.serviceWorker?.ready; if (!reg?.periodicSync) return;
    const st = await navigator.permissions.query({ name: 'periodic-background-sync' }).catch(() => null);
    if (st?.state === 'granted') await reg.periodicSync.register('budger-pull', { minInterval: 6 * 3600e3 });
  } catch (e) {}
}
async function mergeBgDrops() {
  try {
    const drops = await idbTake('drops'); if (!drops?.length) return 0;
    let n = 0;
    for (const d of drops) { const l = (S.links || []).find((x) => x.id === d.id); if (!l) continue; const { txs } = toTxs(d.records || [], l.acc); for (const t of txs) { t.status = 'confirmed'; t.source = 'link'; S.txs.push(t); } n += txs.length; if (d.at > (l.last || 0)) l.last = d.at; }
    if (n) save(); return n;
  } catch (e) { return 0; }
}
let PULLING = false;
async function autoPull(force) {
  if (PULLING || !codefUrl() || !S.linkCid || !(S.links || []).length || !navigator.onLine) return;
  if (!force && Date.now() - (S.linkTry || 0) < 20 * 60e3) return;
  PULLING = true; S.linkTry = Date.now(); save(false);
  let n = 0; const errs = [];
  try { for (const l of S.links) { const r = await linkPull(l); n += r.n; if (r.err) errs.push(l.name); } } finally { PULLING = false; }
  n += await mergeBgDrops();
  if (n) { UI.ate = Date.now(); render(); toast(`${(S.links.length === 1 ? S.links[0].name : '카드·은행')}에서 ${n}건 가져왔어요`); }
  else if (errs.length && force) toast(`${errs.join(', ')}에서 가져오지 못했어요`);
  bgSyncSetup();
}
async function linkGo() {
  const id = $('#lkId')?.value.trim(), pw = $('#lkPw')?.value; const out = $('#impOut');
  if (!id || !pw) { toast('아이디와 비밀번호를 적어 주세요'); return; }
  out.innerHTML = waitHTML('fetch', '연결하는 중…');
  const r = await codef({ op: 'connect', kind: LK.kind, org: LK.org, id, pw, connectedId: S.linkCid || '' }).catch(() => ({ error: 'net', message: '연결 서비스에 닿지 않아요' }));
  $('#lkPw').value = '';
  if (r.error) { out.innerHTML = `<p class="result">${esc(r.message || '연결하지 못했어요')}</p>`; return; }
  S.linkCid = r.connectedId;
  const name = LINK_ORGS[LK.kind].find(([c]) => c === LK.org)?.[1] || '';
  // 같은 이름의 내 계좌가 있으면 그쪽으로, 없으면 새로 만든다
  let a = S.accs.find((x) => x.name.includes(name.replace(/카드|은행/, '')) && x.kind === (LK.kind === 'card' ? 'card' : 'bank'));
  if (!a) { a = { id: uid(), name, kind: LK.kind === 'card' ? 'card' : 'bank', owner: 'me', share: 'full' }; S.accs.push(a); }
  const l = { id: uid(), kind: LK.kind, org: LK.org, name, acc: a.id, last: 0 };
  S.links = (S.links || []).filter((x) => !(x.kind === l.kind && x.org === l.org)); S.links.push(l); save(false);
  out.innerHTML = waitHTML('fetch', '3달 치 가져오는 중…');
  const res = await linkPull(l);
  closeSheet(); UI.tab = 'book'; UI.ate = Date.now(); render();
  toast(res.err ? `연결했어요. 가져오기는 잠시 뒤 다시 해 볼게요` : `${name} 3달 치 ${res.n}건 가져왔어요. 앞으로는 열 때마다 알아서 가져와요`);
  bgSyncSetup();
}

/* ───── 공유 달력: 기념일·생일·여행·큰 지출 예정 (우리 탭 맨 위) ───── */
const EV_KIND = { anniv: '기념일', wedding: '결혼·혼인신고', birthday: '생일', trip: '여행', plan: '큰 지출' };
function nextOcc(e, from) {
  if (!e.yearly) return e.date;
  let d = from.slice(0, 4) + e.date.slice(4);
  if (d < from) d = (+from.slice(0, 4) + 1) + e.date.slice(4);
  return d;
}
function upcoming(days) {
  const T = today(), end = addDays(T, days);
  const ev = (S.events || []).filter((e) => !e.deleted).map((e) => ({ ...e, on: nextOcc(e, T) }));
  const gl = (S.goals || []).filter((g) => !g.deleted && g.date).map((g) => ({ id: 'g' + g.id, title: g.name, kind: 'goal', on: g.date, amt: Math.max(0, (g.target || 0) - (g.saved || 0)), goal: true }));
  return [...ev, ...gl].filter((e) => e.on >= T && e.on <= end).sort((a, b) => (a.on < b.on ? -1 : 1));
}
function calendarHTML() {
  const list = upcoming(120);
  const dd = (d) => { const n = diffDays(today(), d); return n === 0 ? '오늘' : `D-${n}`; };
  return `<section class="ucal">
    <div class="cal-h"><h2>${couple() ? '우리 달력' : '내 달력'}</h2><button class="btn" data-act="ev-new">${ic('plus', 's')}추가</button></div>
    ${list.length ? `<ul class="evs">${list.slice(0, 8).map((e) => `<li><button ${e.goal ? 'data-act="goals"' : `data-ev="${e.id}"`}><span class="d">${md(e.on)}<small>${dd(e.on)}</small></span><span class="t">${esc(e.title)}<small>${e.goal ? '모으는 돈' : EV_KIND[e.kind] || ''}${e.amt ? ` · ${e.goal ? '남은 ' : '예상 '}${wonK(e.amt)}` : ''}${e.yearly ? ' · 매년' : ''}</small></span></button></li>`).join('')}</ul>` : `<p class="quiet">기념일이나 여행을 적어 두면 ${couple() ? '둘 다' : ''} 여기서 미리 봐요.</p>`}
  </section>`;
}
let EF = null;
function sheetEvent(id) {
  const e = (S.events || []).find((x) => x.id === id);
  EF = e ? { ...e } : EF && EF._keep ? EF : { id: uid(), title: '', date: today(), kind: 'anniv', yearly: true, amt: 0, _new: true };
  delete EF._keep;
  openSheet(`<h3 id="sheetTitle">${EF._new ? '날 추가' : '날 고치기'}</h3>
    <div class="chips" role="group" aria-label="종류">${Object.entries(EV_KIND).map(([k, l]) => `<button class="chip" data-evkind="${k}" aria-pressed="${EF.kind === k}">${l}</button>`).join('')}</div>
    <label class="field"><span>이름</span><input class="input" id="eTitle" maxlength="30" value="${esc(EF.title)}" placeholder="${EF.kind === 'birthday' ? '예: 짝꿍 생일' : EF.kind === 'trip' ? '예: 제주 여행' : EF.kind === 'plan' ? '예: 자동차 보험' : '예: 결혼기념일'}"></label>
    <label class="field"><span>날짜</span><input class="input" id="eDate" type="date" value="${esc(EF.date)}"></label>
    <label class="field"><span>예상 금액 <span class="muted">(선택)</span></span><input class="input num" id="eAmt" inputmode="numeric" value="${EF.amt ? EF.amt.toLocaleString('ko-KR') : ''}" placeholder="예: 30만"></label>
    <button class="row card" id="eYear" role="switch" aria-checked="${!!EF.yearly}" style="width:100%;border:0;text-align:left;padding:14px 16px;margin-top:4px"><span class="grow"><b style="display:block;font-size:15px">매년 반복</b></span><span class="sw"></span></button>
    ${couple() ? `<p class="small muted">${esc(pName())}님과 연결돼 있으면 둘 다 봐요.</p>` : ''}
    <div class="act" style="display:grid;gap:10px;margin-top:14px"><button class="btn primary block" data-act="ev-save">저장</button>${EF._new ? '' : '<button class="btn block" data-act="ev-del">지우기</button>'}</div>`);
}
function readEvent() { EF.title = $('#eTitle')?.value.trim() || ''; EF.date = $('#eDate')?.value || EF.date; EF.amt = GGBCore.parseAmount($('#eAmt')?.value || '')?.amt || 0; }

/* ───── 믿음·의견 (specs/05): AI 하루 상한, 보낸 기록, 기기, 전부 지우기, 의견, 반영 기록 ───── */
const AI_MONTH_MAX = 100;
const BODY_RE = /생리|배란|월경|임신|피임|가임/;
const FB_RE = /불편|버그|이상해|건의|의견\s*(?:있|보내|줄)|있었으면\s*좋겠|헷갈려|짜증/;
const aiUrl = () => (window.GGB_CONFIG || {}).aiUrl || '';
/* 서버에서 공개 설정(Supabase 주소·공개 키)을 받아 둔다. 저장소에는 키를 두지 않는다 */
let CFG_READY = Promise.resolve();
(function loadPublicCfg() {
  const c = window.GGB_CONFIG; if (!c || c.supabaseUrl) return;
  try { const k = JSON.parse(localStorage.getItem('ggb.cfg') || 'null'); if (k?.supabaseUrl) Object.assign(c, k); } catch {}
  const base = /\.vercel\.app$/.test(location.hostname) ? '' : (c.aiOrigin || '').replace(/\/$/, '');
  if (!base && !/\.vercel\.app$/.test(location.hostname)) return;
  CFG_READY = fetch(base + '/api/config').then((r) => r.json()).then((j) => { if (j?.supabaseUrl && j.supabaseAnonKey) { c.supabaseUrl = j.supabaseUrl; c.supabaseAnonKey = j.supabaseAnonKey; c.codef = !!j.codef; localStorage.setItem('ggb.cfg', JSON.stringify(j)); } }).catch(() => {});
})();
function fbState() { S.fb ||= { anon: '', sent: [], liked: [] }; if (!S.fb.anon) S.fb.anon = crypto.randomUUID ? crypto.randomUUID() : uid() + uid(); return S.fb; }
// 카드·계좌번호처럼 보이는 10자리 이상 숫자는 가린다
const maskNums = (s) => s.replace(/\d[\d\s-]{8,}\d/g, (m) => (m.replace(/\D/g, '').length >= 10 ? '[숫자 가림]' : m));
// AI에 가는 건 합계뿐. '나만' 항목은 합계에서도 뺀다. 가맹점·메모·몸 리듬은 없음.
function aiCtx() {
  const ym = ymOf(today()), g = {}; let spent = 0;
  for (const t of inMonth(myTx(), ym)) { if (t.share === 'private') continue; const v = spendVal(t); if (v > 0) { spent += v; const k = GROUPS[groupOf(t)].l; g[k] = (g[k] || 0) + v; } }
  return { month: ym, spent, budget: S.budget || 0, groups: g };
}
async function askAI(m) {
  const url = aiUrl(); const d = today();
  if (!url || !navigator.onLine) return;
  if (BODY_RE.test(m.q)) { m.why = 'body'; return; }
  if (!S.aiMonth || S.aiMonth.ym !== ymOf(d)) S.aiMonth = { ym: ymOf(d), n: 0 };
  if (S.aiMonth.n >= AI_MONTH_MAX) { m.why = 'cap'; return; }
  const body = JSON.stringify({ q: maskNums(m.q).slice(0, 300), ctx: aiCtx(), anon: fbState().anon });
  S.aiMonth.n++; (S.aiLog ||= []).push({ at: Date.now(), body }); if (S.aiLog.length > 60) S.aiLog = S.aiLog.slice(-60);
  m.kind = 'ai-wait'; save(false); if ($('.bsheet')) sheetBadger();
  (async () => { for (let i = 0; i < 8 && m.kind === 'ai-wait' && $('.bsheet'); i++) { await feel('thinking'); await sleep(250); } })();
  try {
    const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body });
    const j = await r.json().catch(() => ({}));
    if (j.output) { m.kind = 'ai'; m.text = String(j.output).slice(0, 1200); } else { m.kind = 'unknown'; m.why = j.fallback === 'cap' ? (j.scope === 'total' ? 'total' : 'cap') : 'err'; if (j.fallback === 'cap' && j.scope !== 'total') S.aiMonth.n = AI_MONTH_MAX; }
  } catch { m.kind = 'unknown'; m.why = 'err'; }
  save(false); if (sheet.classList.contains('on') && $('.bsheet')) sheetBadger();
}
/* AI 정리·분류: 규칙으로 못 고른 '기타' 지출의 가게 이름만 모아 한 번에 보낸다.
   결과는 가게별로 S.aicat에 캐시(다시 안 보냄). 사용자가 고친 분류(mmap·catEdited)가 늘 이긴다. */
var aiCatT, aiCatBusy = false;
const merKey = (m) => String(m || '').replace(/\s+/g, '');
function aiCatTodo() {
  S.aicat ||= {}; if (S.sample) return [];
  const seen = new Set(), out = [];
  for (const t of S.txs) {
    if (t.deleted || t.partner || !SPENDS.has(t.t) || t.cat !== 'etc' || t.catEdited || t.cat === 'care') continue;
    const m = t.merchant || ''; const k = merKey(m);
    if (!k || S.aicat[k] || S.mmap[k] || seen.has(k) || BODY_RE.test(m)) continue;
    seen.add(k); out.push(m); if (out.length >= 40) break;
  }
  return out;
}
function aiCatSoon(ms = 2500) {
  try { if (!aiUrl() || aiCatBusy) return; } catch { return; } // 부팅 중(아직 정의 전)엔 건너뜀
  clearTimeout(aiCatT); aiCatT = setTimeout(aiCatRun, ms);
}
function aiCatApply() {
  let n = 0;
  for (const t of S.txs) {
    if (t.deleted || t.partner || !SPENDS.has(t.t) || t.catEdited) continue;
    const a = S.aicat[merKey(t.merchant)]; if (!a) continue;
    if (a.n && a.n !== t.merchant) { if (!t.rawMerchant) t.rawMerchant = t.merchant; t.merchant = a.n; t.updated = Date.now(); }
    if (t.cat === 'etc' && a.c && a.c !== 'etc' && !S.mmap[merKey(t.merchant)]) { t.cat = a.c; t.share = defaultShare(a.c, t.acc); t.updated = Date.now(); n++; }
  }
  return n;
}
async function aiCatRun() {
  const url = aiUrl(); if (!url || !navigator.onLine || aiCatBusy) return;
  const items = aiCatTodo(); if (!items.length) return;
  const d = today(); if (!S.aiMonth || S.aiMonth.ym !== ymOf(d)) S.aiMonth = { ym: ymOf(d), n: 0 };
  if (S.aiMonth.n >= AI_MONTH_MAX) return;
  const body = JSON.stringify({ op: 'cat', items: items.map((m) => ({ m: maskNums(m) })), anon: fbState().anon });
  aiCatBusy = true;
  try {
    const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body });
    const j = await r.json().catch(() => ({}));
    if (!Array.isArray(j.out)) return; // 꺼짐·상한·오류: 다음에 다시
    S.aiMonth.n++; (S.aiLog ||= []).push({ at: Date.now(), body }); if (S.aiLog.length > 60) S.aiLog = S.aiLog.slice(-60);
    items.forEach((m, i) => { const o = j.out.find((x) => x.i === i); const c = o?.c || 'etc', n = o?.n && o.n !== m ? o.n : ''; S.aicat[merKey(m)] = { c, n }; if (n && !S.aicat[merKey(n)]) S.aicat[merKey(n)] = { c, n: '' }; });
    const n = aiCatApply();
    aiCatBusy = false; save(false); if (n) { render(); toast(`버저가 ${n}건 분류했어요`); }
    if (aiCatTodo().length) aiCatSoon(1500);
  } catch { /* 네트워크: 다음 저장 때 다시 */ } finally { aiCatBusy = false; }
}
/* 캡처를 AI에게: 긴 변 1280px JPEG로 줄여 보낸다. 실패하면 null → 기기 안 글자 인식으로 */
/* 캡처를 AI에게. 보통 캡처는 긴 변 1280px로 줄여 한 장, 세로로 아주 긴 캡처(폭의 2.4배 넘게)는
   줄이면 글자가 깨지므로 폭을 그대로(최대 900px) 두고 세로로 잘라 여러 장(겹침 120px)으로 보낸다. 장마다 AI 1번. */
function shotSlices(bmp) {
  const cut = (sx, sy, sw, sh, k) => { const c = document.createElement('canvas'); c.width = Math.round(sw * k); c.height = Math.round(sh * k); c.getContext('2d').drawImage(bmp, sx, sy, sw, sh, 0, 0, c.width, c.height); return c; };
  if (bmp.height / bmp.width <= 2.4) { const k = Math.min(1, 1280 / Math.max(bmp.width, bmp.height)); return [cut(0, 0, bmp.width, bmp.height, k)]; }
  const k = Math.min(1, 900 / bmp.width), ch = Math.round((bmp.width * 2.3)), ov = Math.round(120 / k), out = [];
  for (let y = 0; y < bmp.height; y += ch - ov) { const h = Math.min(ch, bmp.height - y); if (h < ov * 1.5 && out.length) break; out.push(cut(0, y, bmp.width, h, k)); if (y + h >= bmp.height) break; }
  return out.slice(0, 8);
}
async function aiVision(file) {
  const url = aiUrl(); if (!url || !navigator.onLine) return null;
  const d = today(); if (!S.aiMonth || S.aiMonth.ym !== ymOf(d)) S.aiMonth = { ym: ymOf(d), n: 0 };
  try {
    const parts = shotSlices(await createImageBitmap(file));
    if (S.aiMonth.n + parts.length > AI_MONTH_MAX) return null;
    const res = await Promise.all(parts.map(async (c) => {
      const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ op: 'vision', img: c.toDataURL('image/jpeg', 0.85), today: d, anon: fbState().anon }) });
      const j = await r.json().catch(() => ({})); return Array.isArray(j.records) ? j : null;
    }));
    if (res.every((j) => !j)) return null;
    const ok = res.filter(Boolean);
    S.aiMonth.n += ok.length; (S.aiLog ||= []).push({ at: Date.now(), body: `캡처 이미지 1장${parts.length > 1 ? ` (긴 캡처라 ${parts.length}조각)` : ''} (${parts[0].width}×${parts.reduce((a, c) => a + c.height, 0)}) → 거래 ${ok.reduce((a, j) => a + j.records.length, 0)}건 읽음` }); if (S.aiLog.length > 60) S.aiLog = S.aiLog.slice(-60);
    save(false);
    // 조각이 겹친 줄은 한 번만 (앞 조각 끝 = 다음 조각 처음)
    const key = (x) => `${x.date}|${x.time || ''}|${x.amt ?? (x.fx ? x.fx.amt : '')}|${String(x.merchant || '').replace(/\s/g, '')}`;
    let recs = []; for (const j of ok) { const prev = new Set(recs.slice(-8).map(key)); recs.push(...j.records.filter((x) => !prev.has(key(x)))); }
    // 취소선이 그어진 줄(원거래가 취소됨)은 0원: 장부에 넣지 않고 합계에서도 뺀다
    const live = recs.filter((x) => !x.canceled), nCanceled = recs.length - live.length;
    const rowsSum = live.reduce((a, x) => a + (x.amt || 0) * (x.t === 'refund' ? -1 : 1), 0);
    SHOT.push({ total: Math.max(0, ...ok.map((j) => j.screenTotal || 0)), count: Math.max(0, ...ok.map((j) => j.screenCount || 0)), rows: recs.length, sum: rowsSum, more: !!ok[ok.length - 1].more, canceled: nCanceled });
    // 승인 뒤 바로 취소된 짝(±1.1 USD 같은 카드 확인 결제): 같은 외화·원화, 가게 이름 앞부분 같고 하루 안이면 둘 다 뺌. 짝 없는 외화만 있는 취소 줄도 뺌
    const word = (m) => (String(m || '').toLowerCase().split(/[^a-z가-힣]+/).filter((v) => v.length >= 2).sort((p, q) => q.length - p.length)[0] || '').slice(0, 6);
    for (const x of live) { if (x.t !== 'refund' || x._gone) continue;
      const o = live.find((y) => y !== x && !y._gone && y.t === 'spend' && word(y.merchant) === word(x.merchant) && Math.abs(diffDays(y.date, x.date)) <= 1 && ((x.amt && x.amt === y.amt) || (x.fx && y.fx && x.fx.cur === y.fx.cur && x.fx.amt === y.fx.amt)));
      if (o) { o._gone = x._gone = true; } else if (!x.amt) x._gone = true; }
    const iss0 = (ok.find((j) => j.issuer) || {}).issuer || '';
    return live.filter((x) => !x._gone).map(shotRec).filter(Boolean).map((r) => ({ ...r, issuer: iss0 }));
  } catch { return null; }
}
function aiReply(m) {
  if (m.kind === 'ai-wait') return '<p class="muted">생각하는 중이에요…</p>';
  if (m.kind === 'ai') { const left = AI_MONTH_MAX - (S.aiMonth?.n || 0); return `<p>${esc(m.text).replace(/\n/g, '<br>')}</p><p class="disc">AI 답이에요${left <= 20 ? ` · 이번 달 ${left}번 남았어요` : ''}. 보낸 내용은 설정 › 내 데이터 지키기에서 볼 수 있어요.</p>`; }
  return '';
}
const WHY_NOTE = { cap: '이번 달 AI 100번을 다 썼어요. 다음 달 1일까지는 기기 안 계산으로 답할게요.', total: '오늘은 버저가 많이 바빠서 기기 안 계산으로 답할게요.', body: '몸 리듬 이야기는 기기 밖으로 보내지 않아요.', err: '지금은 연결이 안 돼서 기기 안 계산으로만 답해요.' };

/* 의견 */
const SCREENS = [['book', '장부'], ['fin', '재무'], ['us', '우리'], ['badger', '버저'], ['set', '설정'], ['etc', '기타']];
async function fbSend(text, screen) {
  const f = fbState(); const e = { id: uid(), text: text.slice(0, 500), screen, at: Date.now(), status: 'queued' };
  f.sent.push(e); save(false); await fbFlush(); return e;
}
async function fbFlush() {
  const f = fbState(); if (!GGBSync.online() || !navigator.onLine) return;
  for (const e of f.sent.filter((x) => x.status === 'queued')) {
    try { const sid = await GGBSync.rpc('ggb_fb_send', { p_anon: f.anon, p_screen: e.screen, p_body: e.text }); e.sid = sid; e.status = 'received'; } catch { break; }
  }
  save(false);
}
function sheetFeedback(scr) {
  const f = fbState(); UI.fbScr = scr || UI.fbScr || (UI.tab === 'set' ? 'set' : UI.tab);
  const cl = UI.cl || {}; const lastYm = Object.keys(cl).sort().pop(); const n = lastYm ? (cl[lastYm].items || []).length : 0;
  openSheet(`<h3 id="sheetTitle" class="bigtitle">불편한 거<br>한 줄이면 돼요</h3>
    <form id="fbForm" class="fbform" autocomplete="off"><input id="fbIn" class="input" maxlength="500" placeholder="어느 화면이든, 한 줄로" aria-label="의견"><button class="send" type="submit" aria-label="보내기">${ic('out')}</button></form>
    <div class="chips fbscr" role="group" aria-label="어느 화면">${SCREENS.map(([k, l]) => `<button class="chip" data-fbscr="${k}" aria-pressed="${UI.fbScr === k}">${l}</button>`).join('')}</div>
    <p class="small muted">이메일·이름은 받지 않고, 거래 기록도 붙이지 않아요.</p>
    <h2>이번 달 후보 · 공감 많은 순</h2><div id="fbList" class="fblist">${GGBSync.online() ? '<p class="small muted">불러오는 중…</p>' : fbMine()}</div>
    ${n ? `<button class="li linkrow" data-act="changelog">${+lastYm.slice(5)}월에 반영한 의견 ${n}개 ${ic('right', 's')}</button>` : '<p class="small muted">반영 기록은 매달 1일에 올라와요.</p>'}`);
  if (GGBSync.online()) fbLoad();
}
function fbMine() {
  const f = fbState(); if (!f.sent.length) return '<p class="small muted">서버 연결 전이라 후보 목록은 아직 없어요. 보낸 의견은 이 폰에 모아 뒀다가 연결되면 전해요.</p>';
  return f.sent.slice().reverse().map((e) => `<div class="fbrow"><span>${esc(e.text)}</span><small>${e.status === 'queued' ? '보낼 준비' : FB_STATUS[e.status] || '받음'}</small></div>`).join('');
}
const FB_STATUS = { received: '받음', review: '검토 중', done: '반영', hold: '보류' };
async function fbLoad() {
  const f = fbState();
  try {
    const rows = (await GGBSync.rpc('ggb_fb_list', { p_anon: f.anon })) || [];
    UI.fbRows = rows; const el = $('#fbList'); if (!el) return;
    el.innerHTML = rows.length ? rows.map((r) => `<div class="fbrow"><span>${esc(r.body)}</span><button class="heart" data-fblike="${r.id}" aria-pressed="${!!r.liked}" aria-label="공감">${r.liked ? '♥' : '♡'} <b class="num">${r.likes}</b></button></div>`).join('') : '<p class="small muted">이번 달 첫 의견을 남겨 주세요.</p>';
  } catch { const el = $('#fbList'); if (el) el.innerHTML = fbMine(); }
}
async function fbLike(id) {
  const f = fbState(); const r = (UI.fbRows || []).find((x) => String(x.id) === String(id)); if (!r) return;
  r.liked = !r.liked; r.likes += r.liked ? 1 : -1; fbLoadPaint();
  try { await GGBSync.rpc('ggb_fb_like', { p_anon: f.anon, p_id: +id }); } catch { r.liked = !r.liked; r.likes += r.liked ? 1 : -1; fbLoadPaint(); toast('지금은 공감을 보낼 수 없어요'); }
}
function fbLoadPaint() { const el = $('#fbList'); if (el) el.innerHTML = (UI.fbRows || []).map((r) => `<div class="fbrow"><span>${esc(r.body)}</span><button class="heart" data-fblike="${r.id}" aria-pressed="${!!r.liked}" aria-label="공감">${r.liked ? '♥' : '♡'} <b class="num">${r.likes}</b></button></div>`).join(''); }

/* 반영 기록 (changelog.json, 매달 1일) */
async function loadChangelog() { try { const r = await fetch('changelog.json', { cache: 'no-cache' }); UI.cl = (await r.json()).months || {}; if (UI.tab === 'book') render(); } catch { UI.cl = UI.cl || {}; } }
function clPeek() {
  const cl = UI.cl || {}; const prev = ymShift(ymOf(today()), -1); const e = cl[prev];
  if (!e || S.clSeen === prev || +today().slice(8) > 7) return null;
  const mine = myReflected(e).length;
  if (!mine && ymOf(ymd(new Date(S.firstSeen || Date.now()))) > prev) return null; // 그달에 안 쓰던 사람에게는 남의 이야기
  return { text: mine ? '보내 준 의견이 반영됐어요' : `지난달 의견 ${(e.items || []).length}개 반영했어요`, act: 'changelog' };
}
const myReflected = (e) => { const sids = new Set(fbState().sent.map((x) => String(x.sid))); return (e.items || []).filter((i) => (i.fb || []).some((id) => sids.has(String(id)))); };
function sheetChangelog() {
  const cl = UI.cl || {}; S.clSeen = ymShift(ymOf(today()), -1); save(false);
  const months = Object.keys(cl).sort().reverse();
  openSheet(`<h3 id="sheetTitle" class="bigtitle">반영한 의견</h3><p class="muted">매달 말 공감 많은 의견과 기본 기능 먼저 고쳐, 1일에 올려요.</p>
    ${months.length ? months.map((ym) => { const e = cl[ym], mine = new Set(myReflected(e)); return `<h2>${+ym.slice(5)}월 · ${(e.items || []).length}개</h2><ul class="cl">${(e.items || []).map((i) => `<li>${esc(i.title)}${mine.has(i) ? ' <b class="mine">내 의견</b>' : ''}${i.from ? `<small>${esc(i.from)}</small>` : ''}</li>`).join('')}</ul>${(e.held || []).length ? `<p class="small muted">보류: ${e.held.map((h) => `${esc(h.title)}(${esc(h.reason)})`).join(', ')}</p>` : ''}`; }).join('') : '<p class="small muted">아직 기록이 없어요.</p>'}`);
}


/* ───── 문제 보내기(진단): 사용자가 켠 폰만. 개발자 공개키로 이 폰에서 잠가 보내고, 서버는 못 읽는다(7일 뒤 지워짐).
   보내는 것: 앱·빌드 정보, 알림 점검 목록, 확인할 거·고친 기록·읽기 실패한 문자의 원문(카드·계좌번호·이름 가림). 몸 리듬·가족·'나만'·병원·위생 기록은 안 보냄 ───── */
const DIAG = { code: "diag_Zoa_QwZJfWoDrPIwsnQHRAFt", pub: {"kty": "RSA", "n": "mDTXyWhepEipihehkJsH_YLPVCUoQ-ixmEiIuP-8wN6YaofaXR22fgpkb0eY6gYZTMB4FLnR-tab2JIgYtAAsuCdU7wX8Ar5xk1pn8oIeWPlU5xOeY9TRENXK_pIhJd4PMJBNL-RQBrRYr26So0d7XGHkoCyk16Z8nElwVN17LzHy5_GhFMkoBvTvIwmYVgi6rtNuK6woDj1zU3aDBIooGHK0fpxx6uqekM-itfPB0ZwvYVtb3qzKC_2_24U73wLoGavdbBCO2XWtB66p4_ejkdnjsu9EVvyBeGAXOM5lSfm4JNS9rRpAUddjQDEVUKKAaBTBmw9DI5TjctUtoCip1M58H0YxXO-gHFbYrUAir1LQFXN85ntBozFsfMgc2mGXLmcRErz2iUUsUFKiLcLpAKJAYaV9KRR9E4jsoookiNy_BXcyKED-zT4IzBo8xqNTea1LUpPaQP7n3lgdi8PCgQcFU7dyw2KMW_LIXkz1ucmCFphaD3Iy7138k0J-7NP", "e": "AQAB"} };
const maskTxt = (t) => String(t || '')
  .replace(/\d[\d\- ]{7,}\d/g, (m) => m.replace(/\d/g, '*'))           // 긴 번호(카드·계좌·전화)
  .replace(/([가-힣A-Za-z]{1,8}카드|삼성|신한|현대|롯데|하나|우리|국민|KB|NH|BC|IBK)\s?\(?(\d{4})\)?/g, '$1****') // 카드 끝 4자리
  .replace(/([가-힣])[가-힣*](?=[가-힣*]?\s*님)/g, '$1*')             // 사람 이름(…님)
  .replace(/승인\s*번호\s*[:：]?\s*\d+/g, '승인번호 ****').slice(0, 1200);
const diagSkip = (t) => t.share === 'private' || ['health', 'care'].includes(t.cat) || t.partner;
// 실패·오류는 켜짐과 상관없이 이 폰에만 가려서 남김(최근 20개). 보내는 건 '문제 보내기'를 켠 폰만
function diagFail(text) { S.diag ||= {}; (S.diag.fails ||= []).push({ at: Date.now(), text: maskTxt(text) }); S.diag.fails = S.diag.fails.slice(-20); }
function diagErr(msg, src) {
  try { if (typeof S === 'undefined' || !S) return; S.diag ||= {}; const m = maskTxt(String(msg || '')).slice(0, 160);
    const L = (S.diag.errs ||= []), last = L[L.length - 1];
    if (last && last.m === m && last.s === src) { last.n = (last.n || 1) + 1; last.at = Date.now(); } else L.push({ at: Date.now(), m, s: src, web: SWV || '' });
    S.diag.errs = L.slice(-20); clearTimeout(diagErr.t); diagErr.t = setTimeout(() => { try { save(false); } catch {} }, 1500);
  } catch {}
}
window.addEventListener('error', (e) => { const f = String(e.filename || '').split('/').pop(); if (f && !/\.js$/.test(f)) return; diagErr(e.message, `${f}:${e.lineno || 0}`); });
window.addEventListener('unhandledrejection', (e) => { const r = e.reason; diagErr('promise: ' + (r?.message || r), (String(r?.stack || '').match(/([\w.-]+\.js):(\d+)/) || []).slice(1).join(':')); });
function diagAsk() {
  if (S.diag?.on || S.diagAsked || S.sample || !inboxUrl()) return false;
  const n = (S.diag?.fails || []).length + (S.diag?.errs || []).length; if (!n) return false;
  if (isLater({ kind: 'diag' })) return true;
  if (S.talkDay === today()) return S.talkWhat === 'diag';
  S.talkDay = today(); S.talkWhat = 'diag'; save(false); return true;
}
/* ───── 숨은 실험 스위치 (직접 받는 APK): 버저 센서 층이 될지 재기만. 설정 맨 아래 버전 줄을 7번 누르면 열림 ───── */
function expState() { try { const B = window.BudgerNative; return B && typeof B.expState === 'function' ? JSON.parse(B.expState() || '{}') : {}; } catch { return {}; } }
// 실험·문제 보내기가 지금 켜져 있는지 한 줄 (폰에서 바로 확인)
function expLine() {
  const st = expState(), ev = st.ev || [], last = ev.length ? ev[ev.length - 1].at || ev[ev.length - 1].t : 0;
  const tm = last ? new Date(last) : null, lastTxt = tm && !isNaN(tm) ? ` · 마지막 측정 ${tm.getMonth() + 1}/${tm.getDate()} ${String(tm.getHours()).padStart(2, '0')}:${String(tm.getMinutes()).padStart(2, '0')}` : ' · 아직 측정 없음';
  const sent = S.diag?.sentAt || S.diag?.last; const sentTxt = sent ? ` (마지막 보냄 ${new Date(sent).getMonth() + 1}/${new Date(sent).getDate()} ${String(new Date(sent).getHours()).padStart(2, '0')}:${String(new Date(sent).getMinutes()).padStart(2, '0')})` : '';
  const native = !!(window.BudgerNative && typeof window.BudgerNative.expState === 'function');
  return `${native ? `실험 ${st.on ? '켜짐' : '꺼짐'}${st.on ? lastTxt : ''} · ` : ''}문제 보내기 ${S.diag?.on ? '켜짐' + (sentTxt || ' (아직 못 보냄)') + (S.diag.lastErr ? ` · 마지막 실패: ${S.diag.lastErr}` : '') : '꺼짐'}`;
}
function expStats(ev) {
  const pay = ev.filter((e) => e.k === 'pay'), hit = pay.filter((e) => e.lagMs != null), ok2 = hit.filter((e) => e.lagMs <= 2000);
  const dw = ev.filter((e) => e.k === 'geo' && e.ev === 'dwell'), dok = dw.filter((e) => e.afterEnterMs != null && e.afterEnterMs <= 300000);
  const wf = ev.filter((e) => e.k === 'wifi' && !e.err), wk = wf.filter((e) => (e.kinds || []).length);
  const med = (a) => { if (!a.length) return '—'; const x = [...a].sort((p, q) => p - q); return (x[Math.floor(x.length / 2)] / 1000).toFixed(1) + '초'; };
  return [
    ['결제 앱 감지', `결제 알림 ${pay.length}번 중 앱 열림 잡힘 ${hit.length}번, 2초 안 ${ok2.length}번 · 가운데 ${med(hit.map((e) => e.lagMs))}`],
    ['단골 지오펜스', `들어감 ${ev.filter((e) => e.k === 'geo' && e.ev === 'enter').length}번 · 머무름 발화 ${dw.length}번, 들어가고 5분 안 ${dok.length}번`],
    ['와이파이 매장', `${wf.length}번 재서 매장 이름 보임 ${wk.length}번${wk.length ? ' · ' + [...new Set(wk.flatMap((e) => e.kinds))].join(', ') : ''}`],
    ['단골 지오펜스', (() => { const f = ev.filter((e) => e.k === 'fence'), set = f.filter((e) => e.ev === 'set').slice(-1)[0], dw = f.filter((e) => e.ev === 'dwell' && !e.quiet), ap = f.filter((e) => e.ev === 'app');
      return `${set ? set.n + '곳' : '아직 없음'} · 머무름 알림 ${dw.filter((e) => e.told).length}번 · 결제 앱 열림 알림 ${ap.length}번(가운데 ${med(ap.map((e) => e.lagMs))})${f.some((e) => e.err) ? ' · 오류 ' + f.filter((e) => e.err).slice(-1)[0].err : ''}`; })()],
    ['가게 지문', (() => { const x = fpEvalSum(); return x.n ? `결제 ${x.n}번 중 짐작 ${x.guessed}번, 맞힘 ${x.ok}번 · 위치 있음 ${x.withLoc} · 와이파이 있음 ${x.withWf}` : `쌓인 지문 ${(S.shopFp || []).length}개 · 같은 가게에 두 번째 결제부터 맞혀 봐요`; })()],
  ];
}
function sheetExp() {
  const st = expState(), B = window.BudgerNative;
  if (!B || typeof B.expState !== 'function') { openSheet(`<h3 id="sheetTitle">실험</h3><p class="muted">센서 실험은 직접 받는 안드로이드 앱의 새 버전에서만 돼요.</p><div class="list"><button class="li" data-act="diag">${ic('lock')}<span class="t">문제 보내기<small>${S.diag?.on ? '켜짐' : '꺼짐'}</small></span>${ic('right', 's')}</button></div>`); return; }
  const ev = st.ev || [];
  openSheet(`<h3 id="sheetTitle">실험 (센서 층 재기)</h3>
    <p class="exp-now"><b>${st.on ? '● 켜져 있어요' : '○ 꺼져 있어요'}</b><small>${esc(expLine())}</small></p>
    <p class="muted small" style="margin-top:-4px">화면 기능은 없고 재기만 해요. 결제 앱 이름·걸린 시간, 단골 자리 발화 시각, 와이파이 '매장 종류'만 이 폰에 남아요(위치 좌표·와이파이 이름 원문은 안 남김). '문제 보내기'를 켜 두면 잠가서 개발자에게 가요.</p>
    <div class="list"><div class="li"><span class="t">실험 켜기</span><button class="switch" role="switch" data-act="exp-toggle" aria-checked="${!!st.on}" aria-label="실험 켜기"></button></div>
      <button class="li" data-act="exp-usage">${ic('phone')}<span class="t">사용 정보 접근<small>${st.usage ? '켜짐' : '꺼짐 · 결제 앱이 열린 시각을 보려면 켜기'}</small></span>${ic('right', 's')}</button>
      <button class="li" data-act="exp-loc">${ic('near')}<span class="t">정확한 위치 · 항상 허용<small>${st.fine ? (st.bg ? '켜짐' : '앱 쓸 때만 · 지오펜스는 "항상 허용" 필요') : '꺼짐'}</small></span>${ic('right', 's')}</button>
      <button class="li" data-act="exp-noti">${ic('bell')}<span class="t">알림 허용<small>${B.notiPostOn && B.notiPostOn() ? '켜짐' : '꺼짐 · 단골 가게 알림을 받으려면 켜기'}</small></span>${ic('right', 's')}</button>
      <button class="li" data-act="exp-geo">${ic('target')}<span class="t">여기를 단골로<small>반경 100m · 2분 머무르면 기록</small></span>${ic('right', 's')}</button>
      <button class="li" data-act="exp-wifi">${ic('search')}<span class="t">지금 와이파이 재기<small>가게 안에서 눌러 주세요</small></span>${ic('right', 's')}</button></div>
    <h2>지금까지</h2><div class="list">${expStats(ev).map(([k, v]) => `<div class="li"><span class="t">${esc(k)}<small>${esc(v)}</small></span></div>`).join('')}</div>
    <p class="small muted">기록 ${ev.length}건 <button class="btn ghost" data-act="exp-clear">비우기</button></p>`);
}
function diagPayload() {
  const pm = (() => { try { return nativePerms(); } catch { return {}; } })(), B = window.BudgerNative || {};
  let drops = []; try { drops = typeof B.drops === 'function' ? JSON.parse(B.drops() || '[]') : []; } catch {}
  const since = S.diag?.last || 0;
  const recs = S.txs.filter((t) => !t.deleted && !diagSkip(t) && (t.raw || t.fx || t.src === 'import' || t.source === 'import') && (t.status === 'inbox' || (t.updated || 0) - (t.created || 0) > 60000 || t.fx || (t.created || 0) > since - 7 * 864e5))
    .slice(-80).map((t) => ({ t: t.t, amt: t.amt, date: t.date, time: t.time, mer: t.merchant, cat: t.cat, st: t.status, src: t.src || t.source, acc: acc(t.acc)?.kind || '', big: t.askBig || undefined, edited: (t.updated || 0) - (t.created || 0) > 60000, fx: t.fx || undefined, memo: t.memo || undefined, raw: maskTxt(t.raw) }));
  return { v: 1, dev: (S.diag.dev ||= uid().slice(0, 8)), at: new Date().toISOString(), web: SWV || '', app: apkVer(), src: apkSrc(), ua: navigator.userAgent.replace(/\([^)]*\)/, '(…)').slice(0, 160),
    perms: pm, exp: expState().on ? expState().ev.slice(-120) : undefined, fpEval: S.fpEval?.length ? fpEvalSum() : undefined, counts: { txs: S.txs.length, inbox: inboxTx().length, mode: S.me.mode, linked: !!S.hh, shareAns: S.shareAns || '', forUs: S.txs.filter((t) => t.forUs && !t.deleted && !t.partner).length, usFix: S.usFixN || 0, pushed: S.sync?.pushed ? 1 : 0 }, shots: (S.shotLog || []).slice(-20), shotStat: S.shotStat || undefined, drops: drops.slice(-30).map((d) => ({ at: d.at, text: maskTxt(d.text) })), fails: S.diag.fails || [], errs: S.diag.errs || [], recs };
}
const b64e = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
async function diagSeal(text) {
  const pub = await crypto.subtle.importKey('jwk', { ...DIAG.pub, alg: 'RSA-OAEP-256', ext: true }, { name: 'RSA-OAEP', hash: 'SHA-256' }, false, ['wrapKey']);
  const k = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt']);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, new TextEncoder().encode(text));
  return { wk: b64e(await crypto.subtle.wrapKey('raw', k, pub, { name: 'RSA-OAEP' })), iv: b64e(iv), ct: b64e(ct) };
}
async function diagSend(force) {
  if (!S.diag?.on) return false;
  if (!inboxUrl()) { S.diag.lastErr = '보낼 주소 없음'; save(false); return false; }
  if (!force && Date.now() - (S.diag.last || 0) < 6 * 3600e3) return false;
  const body = JSON.stringify(diagPayload());
  let bytes = new TextEncoder().encode(body), gz = false;
  try { if (window.CompressionStream) { bytes = new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer()); gz = true; } } catch {}
  const id = uid().slice(0, 8), CH = 3000, n = Math.ceil(bytes.length / CH);
  try {
    for (let i = 0; i < n; i++) { const s = await diagSeal(JSON.stringify({ id, i, n, gz, b: b64e(bytes.slice(i * CH, (i + 1) * CH)) }));
      const r = await fetch(inboxUrl() + '?op=put', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code: DIAG.code, ...s }) }); if (!r.ok) throw new Error(r.status); }
    S.diag.last = Date.now(); S.diag.lastErr = ''; S.diag.fails = []; S.diag.errs = []; (S.aiLog ||= []).push({ at: Date.now(), body: `문제 보내기(진단) ${Math.round(body.length / 1024)}KB — 개발자만 열 수 있게 잠가서 보냄` }); save(false); return true;
  } catch (e) { S.diag.lastErr = String(e?.message || e || '네트워크').slice(0, 40); save(false); return false; }
}
function sheetDiag() {
  const on = !!S.diag?.on;
  openSheet(`<h3 id="sheetTitle" class="bigtitle">문제 보내기</h3>
    <p class="muted">켜 두면 인식이 틀린 문자·알림을 개발자가 보고 고칠 수 있어요. 이 폰에서 개발자만 열 수 있게 잠가서 보내고, 서버는 내용을 못 읽어요. 받은 뒤 지우고, 안 가져가도 7일 뒤 지워져요.</p>
    <div class="row card"><span class="grow"><b style="display:block">문제 보내기</b><span class="small muted">${on ? `켜짐 · 6시간에 한 번까지${S.diag.last ? ` · 마지막 ${new Date(S.diag.last).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit' })}` : ''}` : '꺼짐'}</span></span><button class="switch" role="switch" aria-checked="${on}" data-act="diag-toggle" aria-label="문제 보내기"></button></div>
    <h2>보내는 것</h2><p class="small muted">앱·빌드 정보와 권한 상태, 알림 점검 목록, 확인할 거·고친 기록·읽지 못한 문자의 원문. 카드·계좌·전화번호, 카드 끝자리, 사람 이름은 가려요.</p>
    <h2>안 보내는 것</h2><p class="small muted">몸 리듬, 가족 정보, '나만' 기록, 병원·위생 기록, 짝꿍 기록.</p>
    ${on ? `<button class="btn primary block" data-act="diag-now">지금 보내기</button>` : ''}
    <details style="margin-top:12px"><summary class="small muted">보낼 내용 그대로 보기</summary><pre class="ailog" style="max-height:50vh;overflow:auto">${esc(JSON.stringify(on ? diagPayload() : { 안내: '켜면 여기에 보낼 내용이 보여요' }, null, 1))}</pre></details>`);
}
/* 내 데이터 지키기 */
function sheetTrust() {
  const ym = ymOf(today()); const nAi = (S.aiLog || []).filter((l) => ymOf(new Date(l.at).toISOString().slice(0, 10)) === ym).length;
  openSheet(`<h3 id="sheetTitle" class="bigtitle">내 기록은<br>이 폰에 있어요</h3>
    <div class="trustfig" aria-label="기록은 폰에, ${gOn() ? '내 기기끼리 맞출 것과 ' : ''}공유한 것만 잠가서 서버로">
      <div class="tf-phone"><b>내 폰</b><span>기록 전부</span><span>몸 리듬</span><span>'나만' 항목</span><i class="tf-bz">${(window.BADGER || {}).sleep || ''}</i></div>
      <div class="tf-arrow"><span>→</span><small>${gOn() ? '내 기기끼리,<br>잠가서' : '공유한 것만<br>잠가서'}</small></div>
      <div class="tf-server"><b>서버</b><i></i><i></i><i></i><small>읽을 수 없는 암호문</small></div>
    </div>
    <div class="list">
      <button class="li" data-act="ailog"><span class="t">버저가 보낸 것</span><small class="muted">이번 달 ${nAi}번</small>${ic('right', 's')}</button>
      <button class="li" data-act="pin"><span class="t">잠금</span><small class="muted">${S.pin ? '켜짐' : '꺼짐'}</small>${ic('right', 's')}</button>
      <button class="li" data-act="devices"><span class="t">내 기기</span><small class="muted">${gOn() ? '폰·PC 맞추는 중' : S.hh ? '연결됨' : '이 폰만'}</small>${ic('right', 's')}</button>
      <button class="li" data-act="csv"><span class="t">CSV로 내보내기</span>${ic('right', 's')}</button>
      <button class="li" data-act="diag"><span class="t">문제 보내기</span><small class="muted">${S.diag?.on ? '켜짐' : '꺼짐'}</small>${ic('right', 's')}</button>
      <button class="li" data-act="wipe"><span class="t">전부 지우기</span>${ic('right', 's')}</button>
    </div>
    <p class="small muted">카드번호·계좌번호·비밀번호는 저장하지 않아요. 분석·추적 도구도 없어요.</p>`);
}
function sheetAiLog() {
  const L = (S.aiLog || []).slice().reverse();
  openSheet(`<p class="small muted" style="margin:0">버저가 보낸 것</p><h3 id="sheetTitle" class="bigtitle">글자 그대로</h3><p class="muted">가게 이름과 캡처는 정리·분류할 때만 보내요. 알림은 폰 안에서만 읽고, 결제가 아닌 알림은 바로 버려요. 메모와 몸 리듬은 보내지 않아요. 이번 달 ${S.aiMonth?.ym === ymOf(today()) ? S.aiMonth.n : 0}/${AI_MONTH_MAX}번 썼어요.</p>
    ${L.length ? L.map((l) => `<h2>${new Date(l.at).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</h2><pre class="ailog">${esc(l.body)}</pre>`).join('') : `<p class="quiet">아직 보낸 게 없어요. ${aiUrl() ? '' : '지금은 버저가 전부 기기 안에서 계산해요.'}</p>`}`);
}
function sheetDevices() {
  openSheet(`<h3 id="sheetTitle">내 기기</h3>
    <div class="list"><div class="li"><span class="t">이 폰<small>지금 쓰는 중 · 기록 전부가 여기 있어요</small></span></div>
    <button class="li" data-act="account"><span class="t">폰·PC 같은 장부<small>${esc(acctLine())}</small></span>${ic('right', 's')}</button>
    ${S.hh ? `<div class="li"><span class="t">공유 연결${couple() ? ` · ${esc(pName())}님` : ''}<small>공유하기로 한 것만 암호문으로 오가요</small></span></div>` : ''}</div>
    ${S.hh ? `<p class="muted">연결을 끊으면 이 폰의 공유 키를 지워요. 다시 잇려면 새 초대 링크가 필요해요. 이 폰의 기록은 그대로예요.</p><button class="btn block" data-act="unlink">이 폰에서 연결 끊기</button>` : `<p class="muted">아직 다른 기기와 연결하지 않았어요.</p>`}`);
}
/* ───── 구글 로그인 = 폰·PC·웹이 같은 장부 (auth.js, devsync.js) ─────
   계정은 기록(S)과 따로 둔다: 'ggb.goog' = { key, email, name }. 맞춘 자리는 S.dev(기록과 늘 같이 저장돼 어긋나지 않게) */
const gacct = () => { try { return JSON.parse(localStorage.getItem('ggb.goog') || 'null'); } catch { return null; } };
const gOn = () => !!(S.dev?.on && gacct()?.key);
const here = () => herePC('이 폰');
let devT = 0, devBusy = false, devDirty = true, devDeep = true, devErr = false, devBig = 0;
const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
function devSoon() { devDirty = true; if (!gOn()) return; clearTimeout(devT); devT = setTimeout(() => devSync(), 1500); }
const typing = () => { const a = document.activeElement; return !!a && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable); };
let drawLate = false;
function devDraw() { if (typing()) { drawLate = true; return; } drawLate = false; render(); }
document.addEventListener('focusout', () => setTimeout(() => { if (drawLate && !typing()) devDraw(); }, 250));
/* 이 기기와 계정의 장부를 맞춘다. o.choose = 처음 이을 때 이 기기에만 있는 기록을 어떻게 할지 묻기 */
async function devSync(o = {}) {
  if (!gOn() || devBusy || S.sample || !window.GGBDev || !GGBSync.online()) return null;
  if (!S.dev.joined && !o.choose && !o.turnOn) return null; // 처음 잇는 건 계정 화면에서만(합칠지 묻고)
  if (S.settle.mode === 'income' && (S.settle.incMe || S.settle.incYou)) S.settle.incR = myRatio();
  devBusy = true; const dirty = devDirty; devDirty = false; const hh0 = S.hh?.hh, me0 = S.me.id; let r = null;
  try {
    r = await GGBDev.run({ get: () => S, key: gacct().key, rpc: GGBSync.rpc, seal: GGBAuth.seal, open: GGBAuth.open, dirty, overlap: devDeep, ...o,
      findDup: (t, l) => GGBCore.findDuplicate(t, l), defAccs: ['a_bank', 'a_card', 'a_us', 'a_local', 'a_cash'],
      saved: (n) => {
        if (n && (S.hh?.hh !== hh0 || S.me.id !== me0) && !S.dev.moved) { S.ptx = {}; S.pprof = null; S.sync = { pushed: 0, cursor: 0, last: 0 }; S.dev.moved = true; }
        persist();
      } });
    if (S.dev?.moved) { delete S.dev.moved; persist(); syncNow(false); }
    devErr = false;
    if (r.off) { S.dev = null; persist(); render(); toast('다른 기기에서 서버 기록을 지워서 맞추기를 멈췄어요. 여기 기록은 그대로예요'); return r; }
    if (r.stale || r.cancel) { devDirty = true; return r; }
    devDeep = false; devBig = r.big;
    if (r.n) { devDraw(); try { remindPush(); } catch {} }
  } catch (e) { devErr = true; devDirty = devDirty || dirty; devDeep = true; r = { err: true }; } finally { devBusy = false; }
  if (devDirty && !r.err && !r.cancel) devSoon();
  return r;
}
setInterval(() => { if (document.visibilityState === 'visible') devSync(); }, 20000);
document.addEventListener('visibilitychange', () => { devDeep = true; clearTimeout(devT); devSync(); }); // 열 때 받고, 닫기 직전에 밀린 것을 올린다
// 같은 브라우저에 창을 둘 띄웠을 때: 저쪽 창이 저장하면 이 창도 그 기록으로(옛 기록으로 덮어쓰지 않게)
window.addEventListener('storage', (e) => {
  if (e.key !== KEY) return;
  if (e.newValue === null) { location.reload(); return; }
  if (!S.onboarded || typing() || $('#sheet.on')) return;
  try { const o = JSON.parse(e.newValue); if (o && Array.isArray(o.txs)) { S = o; load2(); render(); } } catch {}
});
/* 다른 장부(백업·옛 주소)로 바꿔 넣기. 맞춘 자리는 그 장부 것이 아니라서 처음부터 다시 잇는다 */
function adopt(o) { const on = !!S.dev?.on; S = o; load2(); S.dev = on && gacct()?.key ? GGBDev.fresh() : null; devDirty = true; save(false); if (S.dev) devSync({ choose: async () => 'merge' }); }
async function googleStart(why) {
  if (!GGBAuth.ready()) await Promise.race([CFG_READY, new Promise((r) => setTimeout(r, 4000))]);
  const nat = window.BudgerNative; if (/BudgerApp\//.test(navigator.userAgent) && !(nat && typeof nat.authScheme === 'function')) { toast('구글 로그인은 새 앱에서 돼요. 앱을 업데이트해 주세요'); return; }
  try { await GGBAuth.start({ why }); } catch (e) { toast(e.message || '지금은 로그인할 수 없어요'); }
}
/* 구글에서 돌아왔을 때 (?auth=1&code=… 또는 안드로이드 앱 budger://auth) */
async function authReturn() {
  const u = new URL(location.href); if (u.searchParams.get('auth') !== '1') return;
  const code = u.searchParams.get('code'), err = u.searchParams.get('error_description') || u.searchParams.get('error');
  history.replaceState(null, '', u.pathname); localStorage.setItem('ggb.web', '1'); UI.noLanding = true; render();
  if (!code) { toast(err ? '로그인하지 못했어요: ' + String(err).slice(0, 60) : '로그인을 마치지 못했어요'); return; }
  await Promise.race([CFG_READY, new Promise((r) => setTimeout(r, 4000))]);
  let g, key = null; try { const res = await GGBAuth.finish(code); g = res.user; if (res.why === 'del') return acctDel(res); key = await GGBAuth.driveKey(res.providerToken); } catch (e) { toast(e.message || '로그인하지 못했어요'); return; }
  if (!key) { openSheet(`<h3 id="sheetTitle" class="bigtitle">한 가지만<br>더 허락해 주세요</h3><p class="muted">기록을 여는 열쇠를 내 구글 드라이브의 Budger 전용 숨은 칸에 둬요. 다시 로그인하면서 드라이브 칸에 체크해 주세요. 다른 파일은 볼 수 없어요.</p><button class="btn primary block" data-act="google-in" style="margin-top:16px">다시 로그인</button>`); return; }
  const old = gacct(); localStorage.setItem('ggb.goog', JSON.stringify({ key, email: g.email, name: g.name || g.given }));
  if (S.sample) { clearSample(); if (S.me.name === '버저') S.me.name = ''; }
  if (!S.me.name && g.given) { S.me.name = g.given.slice(0, 12); OB.name = S.me.name; S.me.updated = Date.now(); }
  if (!S.dev || old?.key !== key) S.dev = GGBDev.fresh(); S.dev.on = true; persist();
  await devJoin();
}
/* 계정 지우기: 다시 로그인해 본인인 것을 확인하고 돌아온 자리. 계정(이메일·이름) → 서버 기록 → 드라이브 열쇠 순서. 기기 안 기록은 안 건드린다 */
async function acctDel(res) {
  const g = gacct();
  if (!g?.key || (g.email || '') !== (res.user.email || '')) { GGBAuth.bye(res.token); toast('다른 계정으로 로그인했어요. 지운 것은 없어요'); return; }
  try { await GGBAuth.removeAccount(res.token); } catch (e) { GGBAuth.bye(res.token); toast(e.message?.startsWith('계정') ? e.message : '서버에 닿지 않아요. 잠시 뒤 다시 해 주세요'); return; }
  for (let i = 0; i < 40 && devBusy; i++) await new Promise((k) => setTimeout(k, 250));
  try { await GGBDev.wipe(g.key, GGBSync.rpc); } catch { // 기록을 못 지웠으면 열쇠를 남겨 두어 다시 지울 수 있게
    S.dev = null; save(false); render(); openSheet(`<h3 id="sheetTitle" class="bigtitle">이메일과 이름은<br>지웠어요</h3><p class="muted">서버 기록은 아직 못 지웠어요. 한 번 더 눌러 주세요.</p><button class="btn primary block" data-act="dev-del" style="margin-top:16px">서버 기록 지우기</button>`); return;
  }
  const k = await GGBAuth.dropKey(res.providerToken);
  S.dev = null; localStorage.removeItem('ggb.goog'); save(false); render();
  openSheet(`<h3 id="sheetTitle" class="bigtitle">계정을 지웠어요</h3><p class="muted">이메일과 이름, 서버 기록${k ? ', 드라이브의 열쇠를' : '을'} 지웠어요. ${here()} 기록은 그대로예요.</p>
    ${k ? '' : '<p class="muted">드라이브의 열쇠는 못 지웠어요. 구글 드라이브 설정의 앱 관리에서 Budger의 숨겨진 데이터를 지워 주세요.</p>'}
    <button class="btn primary block" data-act="sheet-close" style="margin-top:16px">닫기</button>`);
}
/* 처음 잇기: 이 기기에만 있는 기록이 있으면 합칠지 묻고, 끝나면 한 장으로 알린다 */
async function devJoin() {
  const choose = (n, m) => new Promise((ok) => {
    let a = null; openSheet(`<h3 id="sheetTitle" class="bigtitle">${here()} 기록 ${n}건도<br>합칠까요?</h3><p class="muted">계정에는 기록 ${m}건이 있어요. 합치면 폰과 PC에서 모두 보여요. 같은 결제는 하나로 세요.</p>
      <div style="display:grid;gap:10px;margin-top:18px"><button class="btn primary block" data-join="merge">합치기</button><button class="btn block" data-join="replace">계정 기록만 쓰기</button></div>
      <p class="small muted" style="margin-top:14px">'계정 기록만 쓰기'를 누르면 ${here()}에만 있던 ${n}건은 지워져요.</p>`, () => ok(a));
    $$('[data-join]', sheetBody).forEach((b) => { b.onclick = () => { if (b.dataset.join === 'replace' && !confirm(`${here()}에만 있던 기록 ${n}건을 지울까요? 되돌릴 수 없어요.`)) return; a = b.dataset.join; closeSheet(); }; });
  });
  toast('기록을 맞추는 중이에요'); let r; for (let i = 0; i < 40 && devBusy; i++) await new Promise((k) => setTimeout(k, 250));
  r = await devSync({ choose, turnOn: true });
  if (!r || r.err) { render(); toast('서버에 닿지 않아요. 계정에서 다시 눌러 주세요'); return; }
  if (r.cancel || r.stale) { S.dev = null; persist(); render(); toast('아직 맞추지 않았어요. 설정의 구글 계정에서 켤 수 있어요'); return; }
  const wasNew = !S.onboarded;
  if (wasNew && r.had) { S.onboarded = true; S.welcomed = true; }
  if (!S.onboarded) { OB.step = 1; OB.name = S.me.name; }
  save(false); render();
  const n = myTx().length;
  openSheet(`<h3 id="sheetTitle" class="bigtitle">${r.had ? '이제 어디서 열어도<br>같은 장부예요' : '로그인했어요'}</h3>
    <p class="muted">${r.had ? `계정의 기록을 ${here()}에 가져왔어요. 지금 ${n.toLocaleString('ko-KR')}건이에요.` : '폰·PC·웹에서 같은 구글 계정으로 로그인하면 이 장부가 그대로 보여요.'}</p>
    <ul class="small muted" style="padding-left:18px;line-height:1.7"><li>한쪽에서 적거나 고치면 다른 쪽에도 저절로 바뀌어요.</li><li>폰이 읽은 카드 알림은 폰에서 버저를 열 때 올라가요.</li><li>서버는 내용을 못 읽어요. 여는 열쇠는 내 구글 드라이브에만 있어요.</li><li>몸 리듬·가족·소득·세금 답과 영수증 사진은 적은 기기에만 있어요.</li></ul>
    <button class="btn primary block" data-act="sheet-close" style="margin-top:16px">좋아요</button>`);
}
function acctLine() { const g = gacct(); if (!g?.key) return '구글로 로그인하면 기록이 저절로 맞춰져요'; return (g.email || '로그인됨') + (gOn() && S.dev.joined ? ' · 맞추는 중' : ' · 멈춤'); }
function sheetAccount() {
  const g = gacct();
  if (!g?.key) {
    openSheet(`<h3 id="sheetTitle" class="bigtitle">폰·PC·웹을<br>같은 장부로</h3>
      <p class="muted">같은 구글 계정으로 로그인한 기기끼리 기록이 저절로 맞춰져요. 앱을 지웠다 다시 깔거나 폰을 바꿔도 그대로 와요.</p>
      <button class="btn primary block" data-act="google-in" style="margin-top:14px">${ic('user', 's')}구글로 로그인</button>`);
    return;
  }
  const on = gOn() && S.dev.joined, last = S.dev?.last ? new Date(S.dev.last).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '아직';
  openSheet(`<h3 id="sheetTitle">구글 계정</h3>
    <div class="list"><div class="li"><span class="t">${esc(g.name || '로그인됨')}<small>${esc(g.email || '')}</small></span></div>
    <div class="li"><span class="t">내 기기끼리 맞추기<small>${on ? (devErr ? '지금은 서버에 닿지 않아요 · ' : '') + `마지막 ${last}` : '멈춤'}${on && devBig ? ` · 너무 길어서 못 올린 것 ${devBig}개` : ''}</small></span><button class="switch" role="switch" data-act="dev-toggle" aria-checked="${on}" aria-label="내 기기끼리 맞추기"></button></div></div>
    ${on ? `<button class="btn block" data-act="dev-now">지금 맞추기</button>` : ''}
    <div class="list" style="margin-top:18px">
      <button class="li" data-act="dev-del"><span class="t">서버 기록 지우기<small>모든 기기가 맞추기를 멈춰요. 기기 안 기록은 그대로예요</small></span></button>
      <button class="li" data-act="google-out"><span class="t">로그아웃<small>${here()} 기록은 그대로, 맞추기만 멈춰요</small></span></button>
      <button class="li" data-act="acct-del"><span class="t">계정 지우기<small>이메일·이름과 서버 기록, 드라이브의 열쇠까지 지워요</small></span></button>
    </div>
    <p class="small muted">서버에는 잠긴 암호문만 있어요. 여는 열쇠는 내 구글 드라이브의 Budger 전용 숨은 칸에 있어요.</p>`);
}
async function accountAct(a) {
  if (a === 'google-in') return googleStart('set');
  if (a === 'dev-toggle') { if (gOn() && S.dev.joined) { S.dev = null; save(false); sheetAccount(); render(); return; } S.dev = GGBDev.fresh(); persist(); return devJoin(); }
  if (a === 'dev-now') { devDeep = true; devDirty = true; const r = await devSync(); toast(!r || r.err ? '지금은 서버에 닿지 않아요' : '맞췄어요'); if ($('#sheet.on') && gacct()) sheetAccount(); return; }
  if (a === 'dev-del') { if (!confirm('서버에 있는 기록을 지울까요? 모든 기기가 맞추기를 멈추고, 기기 안 기록은 그대로예요.')) return; try { await GGBDev.wipe(gacct().key, GGBSync.rpc); S.dev = null; save(false); toast('서버 기록을 지웠어요'); sheetAccount(); render(); } catch { toast('서버에 닿지 않아요'); } return; }
  if (a === 'acct-del') { if (!confirm(`계정을 지울까요? 이메일과 이름, 서버 기록, 드라이브의 열쇠를 지워요. 되돌릴 수 없어요. ${here()} 기록은 그대로예요.\n\n본인인지 보려고 구글 로그인을 한 번 더 해요.`)) return; return googleStart('del'); }
  if (a === 'google-out') { if (!confirm(`로그아웃할까요? ${here()} 기록은 그대로예요.`)) return; await devSync(); S.dev = null; localStorage.removeItem('ggb.goog'); save(false); closeSheet(); render(); toast('로그아웃했어요'); }
}
function sheetWipe(step) {
  openSheet(`<h3 id="sheetTitle" class="bigtitle">전부 지우기</h3>
    <p>이 폰의 기록 전부${S.hh || gacct() ? '와 서버에 있는 내 암호문을' : '를'} 지워요. 되돌릴 수 없어요.${gacct() ? ' 다른 기기 안에 있는 기록은 그대로 남고, 맞추기만 멈춰요. 로그인 계정(이메일·이름)도 지우려면 설정의 구글 계정에서 계정 지우기를 먼저 해 주세요.' : ''}</p>
    <p class="muted">먼저 CSV로 받아 두면 나중에 볼 수 있어요.</p>
    <div class="act" style="display:grid;gap:10px;margin-top:18px"><button class="btn block" data-act="csv">CSV로 받기</button>
    ${step ? '<button class="btn block primary" data-act="wipe-final">정말 지울게요</button>' : '<button class="btn block" data-act="wipe-go">지우기</button>'}</div>`);
}
async function wipeAll() {
  const f = fbState();
  if (GGBSync.online()) {
    try { await GGBSync.rpc('ggb_wipe', { p_hh: S.hh?.hh || null, p_author: S.me.id, p_anon: f.anon }); if (gacct()?.key) await GGBDev.wipe(gacct().key, GGBSync.rpc); }
    catch { toast('서버에 닿지 않아 지우지 못했어요. 연결된 뒤 다시 해 주세요'); return; }
  }
  S.dev = null; localStorage.removeItem('ggb.goog');
  localStorage.removeItem('ggb.v1'); sessionStorage.clear();
  location.replace(location.pathname);
}
function sheetPromise() {
  openSheet(`<h3 id="sheetTitle" class="bigtitle">Budger는 계속<br>무료예요.</h3>
    <p class="promise">광고 없음<br>제휴 없음<br>데이터 판매 없음</p>
    <div class="pr-bz" aria-hidden="true">${(window.BADGER || {}).default || ''}</div>
    <p class="muted">서비스가 멈춰도 기록은 이 폰에 남아요.</p>`);
}

/* ───── 시트 ───── */
const sheet = $('#sheet'), scrim = $('#scrim'), sheetBody = $('#sheetBody');
let sheetOnClose = null;
function openSheet(html, onClose) {
  sheetBody.innerHTML = html; pcWords(sheetBody);
  sheetOnClose = onClose || null;
  sheet.style.transform = '';
  try { bzAskOff(); } catch (e) {}
  requestAnimationFrame(() => { sheet.classList.add('on'); scrim.classList.add('on'); });
  sheetBody.scrollTop = 0;
  const f = sheetBody.querySelector('[autofocus]');
  // 아이폰 Safari는 키보드가 시트를 덮고 화면을 밀어 올림 → 긴 입력칸(문자 붙여넣기)은 저절로 포커스하지 않는다
  if (f && !(f.tagName === 'TEXTAREA' && /iPhone|iPad|iPod/.test(navigator.userAgent))) setTimeout(() => f.focus({ preventScroll: true }), 380);
}
function closeSheet() {
  sheet.classList.remove('on'); scrim.classList.remove('on');
  sheet.style.transform = '';
  if (sheetOnClose) { const f = sheetOnClose; sheetOnClose = null; f(); }
  setTimeout(() => { try { bzAsk(); } catch (e) {} }, 380);
}
/* 폰의 뒤로 버튼 = 한 단계 뒤로 (사용자 12-21 "팝업 닫기 어려움"). 전엔 앱 웹뷰에 뒤로 갈 곳이 없어 바로 앱이 꺼졌음.
   기록 한 칸(문지기)을 늘 넣어 두고, 뒤로가 그 칸을 빼면: 시트 닫기 → 전체 기록이면 달력 → 다른 탭이면 장부. 아무것도 없으면 한 번 더 눌러 나감.
   닫을 때마다 history.back()을 부르는 방식은 닫자마자 다른 시트를 여는 흐름에서 순서가 꼬여 페이지를 떠났음 → 문지기 칸은 손댈 때만 다시 넣는다 */
let GUARD = false;
function backGuard() { if (GUARD) return; try { history.pushState(history.state, '', location.href); GUARD = true; } catch (e) {} }
document.addEventListener('pointerdown', backGuard, true);
window.addEventListener('popstate', () => {
  if (!GUARD) return; GUARD = false;
  if (sheet.classList.contains('on')) { closeSheet(); return; }
  if (!S.onboarded) return;
  if (UI.tab === 'book' && UI.srch) { bookSwap(false); return; }
  if (UI.tab === 'set' && UI.setSub) { UI.setSub = null; render(); scrollTo(0, 0); return; }
  if (UI.tab !== 'book') { UI.tab = 'book'; render(); scrollTo(0, 0); return; }
  if (apkVer()) toast('한 번 더 누르면 앱이 닫혀요');
});
scrim.addEventListener('click', (e) => {
  closeSheet();
  // 넓은 화면은 시트가 오른쪽에만 있어 달력이 그대로 보인다: 다른 날을 누르면 닫고 또 누를 것 없이 그날로
  const c = wide() && document.elementsFromPoint(e.clientX, e.clientY).map((x) => x.closest('[data-calday]')).find(Boolean); if (c) sheetDay(c.dataset.calday);
});
$('#sheetX')?.addEventListener('click', () => closeSheet());
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && sheet.classList.contains('on')) closeSheet(); });
// 손잡이 끌어서 닫기
{
  const grab = $('#grab'); let y0 = 0, dy = 0, t0 = 0, drag = false;
  grab.addEventListener('pointerdown', (e) => { drag = true; y0 = e.clientY; t0 = performance.now(); dy = 0; sheet.style.transition = 'none'; grab.setPointerCapture(e.pointerId); });
  grab.addEventListener('pointermove', (e) => { if (!drag) return; dy = Math.max(0, e.clientY - y0); sheet.style.transform = `translateY(${dy}px)`; });
  const end = () => {
    if (!drag) return; drag = false; sheet.style.transition = '';
    const v = dy / Math.max(1, performance.now() - t0);
    if (dy > 120 || v > 0.6) closeSheet(); else sheet.style.transform = '';
  };
  grab.addEventListener('pointerup', end); grab.addEventListener('pointercancel', end);
  // 내용이 맨 위일 때는 시트 어디서든 아래로 끌어 닫기(손잡이만 되던 것 12-21). 가로로 미는 카드·입력칸·가로 스크롤은 제외
  let ty0 = null, tx0 = 0, tt0 = 0, tdy = 0, tdrag = false;
  sheet.addEventListener('touchstart', (e) => {
    ty0 = null; tdrag = false;
    if (e.target.closest('#grab,input,textarea,select,[contenteditable],input[type=range],.nodrag') || sheetBody.scrollTop > 0) return;
    for (let el = e.target; el && el !== sheet; el = el.parentElement) if (el.scrollWidth > el.clientWidth + 2 && /auto|scroll/.test(getComputedStyle(el).overflowX)) return;
    ty0 = e.touches[0].clientY; tx0 = e.touches[0].clientX; tt0 = performance.now(); tdy = 0;
  }, { passive: true });
  sheet.addEventListener('touchmove', (e) => {
    if (ty0 == null) return;
    const dy = e.touches[0].clientY - ty0, dx = e.touches[0].clientX - tx0;
    if (!tdrag) { if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy)) { ty0 = null; return; } if (dy < -4 || sheetBody.scrollTop > 0) { ty0 = null; return; } if (dy > 10) { tdrag = true; sheet.style.transition = 'none'; } else return; }
    tdy = Math.max(0, dy - 10); sheet.style.transform = `translateY(${tdy}px)`; if (e.cancelable) e.preventDefault();
  }, { passive: false });
  const tend = () => {
    if (!tdrag) { ty0 = null; return; } tdrag = false; ty0 = null; sheet.style.transition = '';
    const v = tdy / Math.max(1, performance.now() - tt0);
    if (tdy > 110 || v > 0.6) closeSheet(); else sheet.style.transform = '';
  };
  sheet.addEventListener('touchend', tend); sheet.addEventListener('touchcancel', tend);
}

let toastT;
function toast(msg, undo) {
  const el = $('#toast');
  el.innerHTML = `<span>${esc(herePC(msg))}</span>${undo ? '<button id="undo">되돌리기</button>' : ''}`;
  el.classList.add('on');
  if (undo) $('#undo').onclick = () => { undo(); el.classList.remove('on'); };
  clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), undo ? 5000 : 2600);
}

/* 기록 시트 */
let F = null; // 편집 중 거래
function sheetTx(t, opts = {}) {
  const isNew = !t;
  const ty = opts.t || 'spend';
  const lastAcc = ty === 'spend' && S.lastAcc && acc(S.lastAcc) ? S.lastAcc
    : (S.accs.find((a) => a.kind === (ty === 'spend' ? 'card' : 'bank') && a.owner === 'me') || S.accs[0])?.id;
  F = t ? { ...t } : { id: uid(), t: opts.t || 'spend', amt: opts.amt || 0, date: opts.date || today(), time: nowHM(), cat: opts.cat || '', acc: opts.acc || lastAcc, to: '', merchant: opts.merchant || '', memo: '', forUs: acc(lastAcc)?.owner === 'us', share: null, src: 'manual', bonus: 0 };
  if (F.t === 'charge') { F.to = F.to || S.accs.find((a) => a.kind === 'local')?.id || ''; F.acc = F.acc && acc(F.acc)?.kind !== 'local' ? F.acc : S.accs.find((a) => a.kind === 'bank')?.id; }
  F._new = isNew;
  F._shareTouched = !!t; if (opts.cat) F._catTouched = true;
  drawTxSheet();
}
function drawTxSheet() {
  const t = F;
  const kind = t.t === 'in' || t.t === 'refund' ? 'in' : 'out';
  const use = {}; for (const x of S.txs.slice(-300)) use[x.cat] = (use[x.cat] || 0) + 1;
  const cats = S.cats.filter((c) => c.kind === kind && !c.into && ((!c.off && !c.sys) || c.id === t.cat)).map((c, i) => [c, i]).sort((a, b) => (use[b[0].id] || 0) - (use[a[0].id] || 0) || a[1] - b[1]).map(([c]) => c);
  if (!t.cat || !cats.find((c) => c.id === t.cat)) t.cat = t.merchant ? guessCat(t.merchant, t.t) : cats[0].id;
  if (!t._shareTouched) t.share = t.forUs ? 'full' : defaultShare(t.cat, t.acc);
  if (S.biz?.on && !t._bizTouched && t._new) t.biz = !!acc(t.acc)?.biz;
  const a = acc(t.acc);
  const localAcc = S.accs.find((x) => x.id === t.to) || S.accs.find((x) => x.kind === 'local');
  const accOpts = (sel, filter = () => true) => liveAccs().filter(filter).map((x) => `<option value="${x.id}" ${x.id === sel ? 'selected' : ''}>${esc(x.name)}</option>`).join('');
  const cy = cycleInfo();
  const nudge = t._new && t.t === 'spend' && cy?.pms && ['shop', 'deliv', 'beauty'].includes(t.cat);
  const plain = t.t !== 'charge' && t.t !== 'xfer', types = (t) => `<div class="types" role="group" aria-label="종류">${['spend', 'in', 'out', 'xfer', 'charge'].map((k) => `<button data-ttype="${k}" aria-pressed="${t.t === k || (k === 'in' && t.t === 'refund')}">${ic(TYPE[k].i, 's')}${TYPE[k].l}</button>`).join('')}</div>`;
  openSheet(`
  <h3 id="sheetTitle" class="tx-t">${t._new ? '기록하기' : '기록 고치기'}${t._new || t.t === 'spend' ? '' : ` · ${TYPE[t.t]?.l || ''}`}</h3>
  ${t._new ? types(t) : ''}
  ${plain ? `<input class="tx-mer" id="fMer" aria-label="${t.t === 'in' ? '어디서 들어왔나요' : '어디에 썼나요'}" value="${esc(t.merchant)}" placeholder="${t.t === 'in' ? '어디서 들어왔나요' : '어디에 썼나요'}" maxlength="30" autocomplete="off">` : ''}
  <div class="amtin tx-amt"><input id="fAmt" inputmode="${fxOn(t) ? 'decimal' : 'numeric'}" autocomplete="off" placeholder="0" value="${fxOn(t) ? esc(t._fxV || '') : t.amt ? t.amt.toLocaleString() : ''}" aria-label="금액" ${t._new ? 'autofocus' : ''}>${t._new && t.t === 'spend' ? `<label class="cur"><select id="fCur" aria-label="돈 단위">${FXCUR.map(([k, l]) => `<option value="${k}" ${(t._cur || '') === k ? 'selected' : ''}>${l}</option>`).join('')}</select><i aria-hidden="true">▾</i></label>` : '<span>원</span>'}</div>
  <div class="amtword" id="fWord">${fxOn(t) ? fxWord(t) : wonWord(t.amt)}</div>
  ${t.t === 'charge' ? `
    <div class="field"><span>어디서 충전했나요</span><select class="input" id="fAcc">${accOpts(t.acc, (x) => x.kind !== 'local')}</select></div>
    <div class="field"><span>충전한 지역화폐</span><select class="input" id="fTo">${accOpts(t.to, (x) => x.kind === 'local')}</select></div>
    <div class="note local" style="margin-top:4px"><div class="ic">${ic('coin')}</div><div><b>인센티브 <span id="fBonus" class="num">${won(Math.round((t.amt * (localAcc?.rate || 0)) / 100))}</span></b><p>${esc(localAcc?.name || '지역화폐')} 충전 인센티브 ${localAcc?.rate || 0}%를 아낀 돈으로 쌓아요.</p></div></div>`
  : t.t === 'xfer' ? `
    <div class="field"><span>보내는 계좌</span><select class="input" id="fAcc">${accOpts(t.acc)}</select></div>
    <div class="field"><span>받는 계좌</span><select class="input" id="fTo"><option value="">내 계좌 아님 (다른 사람)</option>${accOpts(t.to)}</select></div>` : ''}
  <div class="txrows">
    ${plain ? txRowHTML('cat', '무엇', catFieldHTML(t, kind)) + txRowHTML('who', '누구 몫', whoFieldHTML(t)) + txRowHTML('pay', t.t === 'in' || t.t === 'refund' ? '들어온 곳' : '결제', `<div class="chips" id="fAccs">${S.accs.filter((x) => x.id === t.acc || liveAccs().includes(x)).map((x) => `<button class="chip" data-acc2="${x.id}" aria-pressed="${t.acc === x.id}">${ic(x.kind === 'card' ? 'card' : x.kind === 'local' ? 'coin' : x.kind === 'pay' ? 'qr' : x.kind === 'cash' ? 'cash' : x.kind === 'save' ? 'target' : 'bank', 's')}${esc(x.name)}</button>`).join('')}</div>`) : ''}
    ${txRowHTML('when', '언제', `<div class="row" style="gap:8px"><label class="field grow" style="margin:6px 0"><span>날짜</span><input class="input" type="date" id="fDate" value="${t.date}"></label><label class="field ftime" style="margin:6px 0"><span>시간</span><input class="input" type="time" id="fTime" value="${t.time || ''}"></label></div>`)}
    ${couple() && plain ? txRowHTML('see', `${esc(pName() === '짝꿍' ? '짝꿍' : pName())}에게`, `<div class="visrow">${[['full', 'eye', '공유', '모두 보여요'], ['amount', 'half', '금액만', '어디 썼는지는 숨겨요'], ['private', 'lock', '나만', '존재도 몰라요']].map(([k, i, l, d]) => `<button data-share="${k}" aria-pressed="${t.share === k}"><b>${ic(i, 's')}${l}</b><small>${d}</small></button>`).join('')}</div>`) : ''}
    ${txRowHTML('more', '더 보기', `<label class="field"><span>메모</span><input class="input" id="fMemo" value="${esc(t.memo)}" placeholder="선택" maxlength="60"></label>
      ${['in', 'out', 'xfer'].includes(t.t) ? `<div class="chips" style="margin:-4px 0 10px">${['증여', '가족 대출'].map((g) => `<button class="chip" data-memotag="${g}" aria-pressed="${(t.memo || '').split('·').map((x) => x.trim()).includes(g)}">${ic('tag', 's')}${g}</button>`).join('')}</div>` : ''}
      ${t.t === 'spend' && acc(t.acc)?.kind === 'card' ? `<div class="field"><span>할부</span><div class="chips">${[0, 2, 3, 6, 10, 12].map((n) => `<button class="chip" data-inst="${n}" aria-pressed="${(t.install || 0) === n}">${n ? n + '개월' : '일시불'}</button>`).join('')}</div>${t.install ? `<div class="small muted" style="margin-top:2px">한 달에 ${won(Math.round(t.amt / t.install))}씩 ${t.install}번 나가요</div>` : ''}</div>` : ''}
      ${t._new && t.t !== 'charge' ? `<div class="row card" style="padding:12px 14px;margin-bottom:10px"><span class="grow"><b style="display:block;font-size:15px">매달 반복</b><span class="small muted">월세·구독·용돈처럼 매달 같은 날 자동으로 기록해요</span></span><button class="switch" role="switch" id="fRep" aria-checked="${!!t.repeat}" aria-label="매달 반복"></button></div>` : ''}
      ${S.biz?.on && ['spend', 'out', 'in'].includes(t.t) ? `<div class="row card" style="padding:12px 14px;margin-bottom:10px"><span class="grow"><b style="display:block;font-size:15px">${t.t === 'in' ? '사업 매출' : '사업 경비'}</b><span class="small muted">${t.t === 'in' ? '부가세 포함 금액 그대로 적어요' : '부가세·종합소득세 예상에 들어가요'}</span></span><button class="switch" role="switch" id="fBiz" aria-checked="${!!t.biz}" aria-label="사업"></button></div>` : ''}
      ${t._new ? '' : `${plain ? `<button class="btn block" data-act="isplit">${ic('list', 's')}품목 나누기</button>` : ''}<div class="field"><span>종류 <small class="muted">쓴 돈이 아니면 바꿔요</small></span>${types(t)}</div>`}`)}
  </div>
  ${!t._new && vnDrinkTx(t) ? `<button class="row card" data-vn="tx" style="padding:12px 14px;margin-bottom:10px;width:100%;text-align:left"><span class="grow"><b style="display:block;font-size:15px">${t.vinus ? 'VinUS에 보냈어요' : t.vinusRef ? 'VinUS 셀러에 있는 구매예요' : 'VinUS 셀러에 담기'}</b><span class="small muted">${t.vinus ? '다시 보내면 VinUS에서 덮어써요' : t.vinusRef ? esc(t.memo || '') : '영수증을 찍으면 품목까지 채워져요'}</span></span>${ic('right', 's')}</button>` : ''}
  ${nudge ? `<div class="nudge"><b>잠깐만요.</b> PMS 예상 기간엔 쇼핑·배달이 평소보다 늘기 쉬워요. 바로 사지 말고 24시간 장바구니에 담아 둘까요?</div>` : ''}
  <div class="sticky-act" style="display:grid;grid-template-columns:${t._new ? (t.t === 'spend' ? '1fr 2fr' : '1fr') : '54px 1fr'};gap:8px">
    ${t._new ? (t.t === 'spend' ? `<button class="btn" data-act="to-wish">${ic('clock', 's')}담아두기</button>` : '') : `<button class="btn tx-del" data-act="del-tx" aria-label="삭제">${ic('trash')}</button>`}
    <button class="btn primary" data-act="save-tx">${t._new ? '기록' : '저장'}</button>
  </div>`);
  bindTxSheet(); txRowSync();
}
/* 기록 시트의 줄(12-24 시안 3): 이름·금액 아래 줄마다 지금 값만 보이고, 누른 줄 하나만 펼친다. 접힌 줄의 칸도 화면에 그대로 있어 저장 때 함께 읽는다 */
function txRowHTML(k, label, body) {
  if (!body.trim()) return '';
  const on = F._row === k;
  return `<div class="txr${on ? ' on' : ''}" data-r="${k}"><button class="txr-h" data-txrow="${k}" aria-expanded="${on}"><span>${label}</span><b class="txr-v"></b><i>${ic('b_chev', 's')}</i></button><div class="txr-b" ${on ? '' : 'hidden'}>${body}</div></div>`;
}
function txRowVal(k, t) {
  const c = cat(t.cat), b = t.back && !t.back.lost ? t.back : null, a = acc(t.acc), sm = (x) => (x ? `<small>${x}</small>` : '');
  if (k === 'cat') { const w = catWhy(t); return `${ic(catIc(t.cat), 's')}<span>${esc(c.name)}</span>${sm(w ? (/짐작/.test(w) ? '이름으로 짐작' : esc(w)) : '')}`; }
  if (k === 'who') return b ? (b.who === 'work' ? `<span>회사</span>${sm('돌려받음')}` : `<span>${b.n}명이 나눠 냄</span>${sm(`내 몫 ${won(Math.max(0, t.amt - b.amt))}`)}`) : `<span>${t.forUs ? esc(usName()) : couple() ? (SPENDS.has(t.t) ? '내 용돈' : '내 돈') : '내 돈'}</span>`;
  if (k === 'pay') return `<span>${esc(a?.name || '고르기')}</span>${sm(t.payVia && t.payCard && a?.kind === 'card' ? `${esc(t.payVia)}로 냄` : '')}`;
  if (k === 'when') { const d = parseD(t.date); return `<span>${d.getFullYear() === parseD(today()).getFullYear() ? '' : d.getFullYear() + '년 '}${d.getMonth() + 1}월 ${d.getDate()}일 ${'일월화수목금토'[d.getDay()]}</span>${sm(esc(t.time || ''))}`; }
  if (k === 'see') return `<span>${{ full: '모두 보여요', amount: '금액만', private: '나만' }[t.share] || '모두 보여요'}</span>`;
  const set = [t.memo ? esc(t.memo) : '', t.install > 1 ? `할부 ${t.install}개월` : t.installment ? `할부 ${t.installment.n}/${t.installment.months}` : '', t.repeat || t.recurId ? '매달 반복' : '', t.biz ? (t.t === 'in' ? '사업 매출' : '사업 경비') : ''].filter(Boolean);
  return set.length ? `<span>${set.join(' · ')}</span>` : `<small>${['메모', t.t === 'spend' && a?.kind === 'card' ? '할부' : '', t._new && t.t !== 'charge' ? '매달 반복' : '', t._new ? '' : t.t === 'spend' ? '품목 나누기 · 종류' : '종류'].filter(Boolean).join(' · ')}</small>`;
}
function txRowSync() { if (!$('#fAmt')) return; for (const r of $$('.txr')) { const v = r.querySelector('.txr-v'); if (v) v.innerHTML = txRowVal(r.dataset.r, F); } }
function txRowOpen(k) {
  readTx(); F._row = F._row === k ? '' : k;
  for (const r of $$('.txr')) { const on = r.dataset.r === F._row; r.classList.toggle('on', on); r.querySelector('.txr-b').hidden = !on; r.querySelector('.txr-h').setAttribute('aria-expanded', String(on)); }
  txRowSync();
  if (F._row) requestAnimationFrame(() => { // 펼친 칸이 아래 저장 단추에 가리면 그만큼만 올린다
    const b = $('.txr.on'), a = $('#sheet .sticky-act'); if (!b || !a) return; const over = b.getBoundingClientRect().bottom - a.getBoundingClientRect().top + 8; if (over > 0) sheetBody.scrollBy({ top: over, behavior: RM() ? 'auto' : 'smooth' });
  });
}
/* 직접 적기의 돈 단위: 엔·달러로 적으면 문자로 온 해외승인과 똑같이 fx + 기준 환율 '약' 원화로 남긴다(나중에 원화 확정 안내·캡처와도 맞춰짐) */
const FXCUR = [['', '원'], ['JPY', '엔'], ['USD', '달러'], ['EUR', '유로'], ['CNY', '위안'], ['TWD', '대만 달러'], ['HKD', '홍콩 달러'], ['VND', '동'], ['THB', '바트'], ['PHP', '페소'], ['SGD', '싱가포르 달러'], ['MYR', '링깃'], ['IDR', '루피아'], ['GBP', '파운드'], ['AUD', '호주 달러'], ['CAD', '캐나다 달러'], ['NZD', '뉴질랜드 달러'], ['CHF', '스위스 프랑']];
const fxOn = (t) => !!(t._new && t.t === 'spend' && t._cur);
const fxWord = (t) => t.amt ? `약 ${won(t.amt)} · 진짜 원화는 카드 청구 때 정해져요` : '';
function fxRead(raw) {
  F._fxV = String(raw || '').replace(/[^\d.]/g, '').replace(/(\..*)\./g, '$1');
  const v = parseFloat(F._fxV) || 0, rate = SmsParser.FX[F._cur] || 0;
  F.amt = Math.round(v * rate); F.fx = v ? { cur: F._cur, amt: v, rate } : null;
}
function readTx() {
  const v = (id) => $('#' + id)?.value;
  if (fxOn(F)) fxRead(v('fAmt')); else { F.amt = parseInt((v('fAmt') || '').replace(/[^\d]/g, ''), 10) || 0; if (F._new) delete F.fx; }
  if ($('#fMer')) F.merchant = v('fMer').trim();
  if ($('#fAcc')) F.acc = v('fAcc');
  if ($('#fTo')) F.to = v('fTo');
  F.date = v('fDate') || today(); F.time = v('fTime') || '';
  F.memo = (v('fMemo') || '').trim();
}
function bindTxSheet() {
  const amt = $('#fAmt');
  $('#fCur')?.addEventListener('change', (e) => { const raw = amt.value; readTx(); F._cur = e.target.value; if (F._cur) fxRead(raw); else { delete F.fx; F.amt = Math.round(parseFloat(raw.replace(/,/g, '')) || 0); } drawTxSheetKeepFocus(); });
  amt?.addEventListener('input', () => {
    if (fxOn(F)) { fxRead(amt.value); amt.value = F._fxV; $('#fWord').textContent = fxWord(F); return; }
    const n = parseInt(amt.value.replace(/[^\d]/g, ''), 10) || 0;
    amt.value = n ? n.toLocaleString() : '';
    $('#fWord').textContent = wonWord(n);
    F.amt = n; if (F.back) txRowSync();
    if ($('#fBonus')) { const la = acc($('#fTo').value); $('#fBonus').textContent = won(Math.round((n * (la?.rate || 0)) / 100)); }
  });
  $('#fMer')?.addEventListener('change', () => {
    F.merchant = $('#fMer').value.trim();
    const g = guessCat(F.merchant, F.t), weak = (c) => ['etc', 'unk', ''].includes(c || '');
    // 내가 고른 칸은 안 바꾼다. 모르는 가게라고 이미 맞는 칸을 '기타'로 되돌리지도 않는다
    if (g && g !== F.cat && !F._catTouched && (!weak(g) || F._new) && S.cats.some((c) => c.id === g && !c.into)) {
      F.cat = g;
      $$('[data-cat]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.cat === g)); // 입력 중인 다른 칸은 다시 그리지 않는다
      if (!F._shareTouched && !F.forUs) { F.share = defaultShare(F.cat, F.acc); $$('[data-share]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.share === F.share)); }
    }
    txRowSync();
  });
  for (const id of ['fDate', 'fTime', 'fMemo']) $('#' + id)?.addEventListener('change', () => { readTx(); txRowSync(); });
  $('#fTo')?.addEventListener('change', () => { readTx(); drawTxSheet(); });
}
function drawTxSheetKeepFocus() { const y = sheetBody.scrollTop; drawTxSheet(); sheetBody.scrollTop = y; }
function saveTx() {
  readTx();
  if (F.recurId && !F._rc) {
    const orig = S.txs.find((x) => x.id === F.id), r = S.recur.find((x) => x.id === F.recurId);
    if (orig && r && !r.off && ['amt', 'merchant', 'acc', 'cat', 'forUs'].some((k) => orig[k] !== F[k])) {
      $('.rc-choice')?.remove();
        const box = document.createElement('div'); box.className = 'rc-choice';
      box.innerHTML = `<p>어떻게 바꿀까요?</p><button class="btn" data-rc="once">이번 달만</button><button class="btn line" data-rc="all">앞으로 계속</button>`;
      sheet.appendChild(box); return;
    }
  }
  if (!F.amt) { toast('금액을 입력해 주세요'); $('#fAmt')?.focus(); return; }
  if (F.t === 'xfer' && F.acc === F.to) { toast('보내는 계좌와 받는 계좌가 같아요'); return; }
  if (F.t === 'charge') { const la = acc(F.to); F.bonus = Math.round((F.amt * (la?.rate || 0)) / 100); F.cat = 'etc'; F.merchant = F.merchant || `${la?.name || '지역화폐'} 충전`; F.forUs = false; F.share = F.share || 'full'; }
  if (F.t === 'xfer') { F.merchant = F.merchant || `${acc(F.acc)?.name || ''} → ${acc(F.to)?.name || '다른 계좌'}`; F.forUs = false; if (!F.to) F.t = 'out'; }
  if (F._rc === 'all') { const r = S.recur.find((x) => x.id === F.recurId); if (r) for (const k of ['amt', 'merchant', 'acc', 'cat', 'forUs', 'share', 'memo']) r.tpl[k] = F[k]; }
  backFix(F); const orig0 = F._new ? null : S.txs.find((x) => x.id === F.id), fromCat = orig0 ? orig0.cat : null;
  if (F.merchant && SPENDS.has(F.t) && (F.back?.who === 'work') !== (orig0?.back?.who === 'work') && F.backTouched) { const k = merKey(F.merchant); if (F.back?.who === 'work') S.backmap[k] = (S.backmap[k] || 0) + 1; else delete S.backmap[k]; }
  if (orig0 && isPG(orig0.merchant) && F.merchant && !isPG(F.merchant) && SPENDS.has(F.t)) { F.pg = orig0.pg || orig0.merchant; if (F.cat === 'unk') { const g = guessCat(F.merchant, F.t); F.cat = g === 'send' ? 'etc' : g; } (S.pgmap ||= {})[pgKey(F.pg, F.amt)] = { name: F.merchant, cat: F.cat }; }
  const t = { ...F }; if (fxOn(F) && F.fx) t.memo = [fxMemo(F.fx), t.memo].filter(Boolean).join(' · '); delete t._cur; delete t._fxV; delete t._new; delete t._shareTouched; delete t._usTouched; delete t._rc; delete t._bizTouched; delete t._row; delete t._catTouched; if (!t.biz) delete t.biz;
  t.updated = Date.now(); t.created = t.created || Date.now();
  learnCat(t);
  if (acc(t.acc)?.kind === 'local') t.local = true;
  const fromInbox = t.status === 'inbox';
  if (!t.status) { t.status = 'inbox'; t.source = 'manual'; }
  const i = S.txs.findIndex((x) => x.id === t.id);
  if (i >= 0) S.txs[i] = t; else { S.txs.push(t); UI.ate = Date.now(); UI.ateTx = t; }
  S.lastAcc = t.t === 'spend' ? t.acc : S.lastAcc;
  if (t.repeat && !t.recurId) {
    const rule = t.repeat === 'w' ? { freq: 'w', dow: parseD(t.date).getDay() } : t.repeat === 'y' ? { freq: 'y', md: t.date.slice(5) } : { freq: 'm', day: +t.date.slice(8) };
    const r = { id: uid(), rule, last: t.date, auto: false, tpl: { ...t } };
    for (const k of ['repeat', 'id', 'raw', 'status', 'source', 'installment', 'created', 'updated']) delete r.tpl[k];
    S.recur.push(r); t.recurId = r.id;
  }
  delete t.repeat;
  const was = F._new;
  if (t.status === 'inbox') confirmTx(S.txs.find((x) => x.id === t.id));
  localHints(t);
  save(); closeSheet(); render();
  if (fromInbox && $('#sheet')) setTimeout(() => { const L = inboxTx(), was = isLater({ kind: 'inbox', id: t.id }); if (was ? L.length : L.some((x) => !isLater({ kind: 'inbox', id: x.id }))) sheetDeck(was); }, 350);
  const after = (fromInbox || was) ? pingAfter([t]) : '';
  { const o = S.txs.find((x) => x.id === t.id); if (o && o.nameRaw) { if (t.merchant && t.merchant !== o.nameRaw) { (S.nameFix ||= {})[(o.nameIss || '') + ':' + o.nameRaw.replace(/\s+/g, '')] = t.merchant; for (const y of S.txs) if (y !== o && y.nameRaw === o.nameRaw && y.nameIss === o.nameIss && y.askName) { y.merchant = t.merchant; delete y.askName; delete y.nameImg; y.updated = Date.now(); } } delete o.askName; delete o.nameImg; save(false); } }
  if (t.merchant && couple() && F._usTouched) { S.usmap ||= {}; S.usmap[t.merchant.replace(/\s+/g, '')] = !!t.forUs; save(false); }
  const ask = fromCat && fromCat !== t.cat && !fromInbox;
  if (!ask || after) toast(after || (fromInbox ? '확인했어요' : was ? `${won(t.amt - backAmt(t))} 기록했어요${backOpen(t) ? ` · 받을 돈 ${won(backOpen(t))}` : ''}` : '고쳤어요'));
  if (ask) setTimeout(() => { if (!catPastAsk(t, fromCat)) toast('고쳤어요'); }, 380);
}

/* 확정: 할부는 회차별 기록으로 펼친다 */
function confirmTx(t) {
  t.status = 'confirmed'; t.updated = Date.now();
  if (t.install > 1 && !t.installment && (t.t === 'spend')) {
    const gid = uid();
    const parts = GGBCore.splitInstallment(t.amt, t.install, t.date);
    const i = S.txs.indexOf(t);
    const kids = parts.map((pp) => ({ ...t, id: pp.n === 1 ? t.id : uid(), amt: pp.amt, date: pp.date, installment: { gid, total: t.amt, months: t.install, startMonth: t.date.slice(0, 7), n: pp.n }, install: 0, created: Date.now(), updated: Date.now() }));
    S.txs.splice(i, 1, ...kids);
  }
  learnCat(t);
}
function confirmMany(list, label, o = {}) {
  const snap = JSON.stringify(S.txs);
  for (const t of list) confirmTx(t);
  save(); render();
  const after = pingAfter(list);
  toast((o.first && label) || after || label || `${list.length}건 확인했어요`, () => { S.txs = JSON.parse(snap); o.undo?.(); save(); render(); if (sheet.classList.contains('on') && $('#inboxList')) sheetInbox(); });
}

/* 지역화폐 안내 */
function localHints(t) {
  const a = acc(t.acc);
  if (a?.kind === 'local' && t.t === 'spend' && (GGBCore.LOCAL_BLOCKED.test(t.merchant || '') || ['shop'].includes(t.cat) && /온라인|쿠팡|마켓/.test(t.merchant || ''))) {
    setTimeout(() => toast('보통 지역화폐를 쓸 수 없는 업종이에요. 저장은 해 뒀어요'), 900);
  }
  if (t.t === 'charge') {
    const la = acc(t.to);
    if (la) { const w = GGBCore.wallet(la, myTx().concat(S.txs.find((x) => x.id === t.id) ? [] : [t]), today()); if (w.overMonth) setTimeout(() => toast(`이번 달 충전 한도(${won(la.monthLimit)})를 넘었어요. 저장은 해 뒀어요`), 900); else if (w.overHold) setTimeout(() => toast(`보유 한도(${won(la.holdLimit)})를 넘었어요`), 900); }
  }
  const local = S.accs.find((x) => x.kind === 'local' && x.rate);
  if (local && t.t === 'spend' && a?.kind === 'card' && ['food', 'edu', 'health', 'cafe'].includes(t.cat) && !GGBCore.LOCAL_BLOCKED.test(t.merchant || '') && S.hintYm !== ymOf(today())) {
    S.hintYm = ymOf(today());
    setTimeout(() => toast(`${local.name}로 냈으면 ${won(Math.round((t.amt * local.rate) / 100))} 아꼈어요`), 900);
  }
}

/* 확인할 거 */
const SRC_IC = { paste: 'copy', share: 'down', shortcut: 'auto', sms: 'bell', noti: 'bell', recurring: 'refresh', receipt: 'copy', partner: 'us', manual: 'plus' };
const SRC_L = { paste: '붙여넣기', share: '문자 공유', shortcut: '단축어', recurring: '고정 지출', receipt: '영수증', partner: '상대', manual: '직접', vinus: 'VinUS' };
/* 확인할 거를 여는 단추는 어디서든 이 덱(v128). 목록(sheetInbox)은 덱 아래 '한꺼번에'에서만 — 들어가는 길이 하나라 어디서 눌러도 같은 화면 */
/* ───── 확인할 거 = 짐작 카드 한 장씩 (재설계 C). 오른쪽으로 밀면 맞아요, 왼쪽은 아니에요. 두 번 결제 의심은 지우지 않고 물음 ───── */
let DK = null;
function askItems(noGroup) {
  const raw = [...completeness().items.filter((i) => i.kind !== 'gap' || i.id), ...extraAsks()];
  // 처음 한꺼번에 넣으면 같은 가게가 여러 장: '처음 보는 가게'인 것끼리는 가게별 한 장으로 (12-20)
  const plain = (t) => t && !t.askDup && !t.askBig && !t.fx && (t.merchant || '').trim() && (t.conf || 1) >= 0.8 && !GGBCore.isDuplicate(t, [...myTx(), ...inboxTx()].filter((x) => x.id !== t.id));
  const groups = {}, items = [];
  for (const it of raw) {
    if (it.kind !== 'inbox') { items.push(it); continue; }
    const t = S.txs.find((x) => x.id === it.id);
    if (noGroup || !plain(t)) { items.push(it); continue; }
    const k = cleanMerchant(t.merchant).trim() + '|' + t.t + (isLater(it) ? '|later' : '');
    if (groups[k]) groups[k].ids.push(t.id); else { groups[k] = { kind: 'inboxg', ids: [t.id] }; items.push(groups[k]); }
  }
  for (let i = 0; i < items.length; i++) if (items[i].kind === 'inboxg' && items[i].ids.length === 1) items[i] = { kind: 'inbox', id: items[i].ids[0] };
  return items;
}
function sheetDeck(later) { // 새로 물을 것 먼저. 그게 없거나 '나중에 볼 거'로 열면 미뤄 둔 것
  const all = askItems(UI.askSplit), fresh = all.filter((i) => !isLater(i) && deckCard(i)), items = !later && fresh.length ? fresh : all.filter((i) => isLater(i) && deckCard(i));
  DK = { items, i: 0, done: 0, kept: 0, later: !!items.length && isLater(items[0]) };
  if (!items.length) { toast('확인할 거 없어요'); return; }
  openSheet('<div class="deck2" id="deck2"></div>');
  deckDraw();
}
// 짐작 규칙 2: 같은 금액이 석 달 은행·캐피탈로 나가면 "대출 갚는 중이에요?". 답 전에는 빚 합계에 안 넣음(대출로 등록할 때만 들어감)
const LOANISH = /은행|캐피탈|저축은행|카드론|대출|론\b|금융|파이낸스|크레디트/;
function loanGuesses() {
  const known = new Set([...(S.loanAsked || []), ...(S.recur || []).filter((r) => !r.off).map((r) => (r.tpl.merchant || '').replace(/\s+/g, '').toLowerCase())]);
  return GGBCore.radar(myTx(), today(), known).filter((r) => LOANISH.test(r.merchant) && !/적금|보험|월세|관리비|청약|펀드/.test(r.merchant) && r.amt >= 5e4 && !(S.loans || []).some((L) => !L.done && Math.abs(loanRow(L).pay - r.amt) <= r.amt * 0.05)).filter(laterCap('loanq', 2));
}
// 짝꿍 초대: 혼자 시작해 기록이 쌓인 뒤 한 번만. '아니에요'면 다시 안 물음. 하루 한 번 말 걸기 예산(S.talkDay) 안에서만
function inviteAsk() {
  if (S.hh || S.inviteAsked || myTx().length < 15 || S.sample) return false;
  if (isLater({ kind: 'invite' })) return true;
  if (S.talkDay === today()) return S.talkWhat === 'invite';
  S.talkDay = today(); S.talkWhat = 'invite'; save(false); return true;
}
// 석 달째 같은 날 같은 금액 → 고정 지출? (빚 같은 건 loanq가 따로 물음). 재설계 뒤 예전 홈 카드가 안 불리던 것 (12-20)
function radarAsks() {
  const known = new Set([...(S.radarSeen || []), ...(S.recur || []).filter((r) => !r.off).map((r) => (r.tpl.merchant || '').replace(/\s+/g, '').toLowerCase())]);
  return GGBCore.radar(myTx(), today(), known).filter((r) => !(S.radarSeen || []).includes(r.key) && !(LOANISH.test(r.merchant) && r.amt >= 5e4)).filter(laterCap('radar', 3));
}
const wishDue = () => (S.wish || []).filter((w) => !w.state && Date.now() - w.added >= 864e5);
// 카드 상품을 모르는 내 카드(캡처 단서로 생긴 것, 카드사 이름만 있는 것): 버저가 먼저 묻는다. '나중에'면 '나중에 볼 거'에 남는다
const cardProdAsks = () => vagueCards().filter((a) => !a.deleted && !(a.prodAskAt && diffDays(a.prodAskAt, today()) < 14) && (a.askProd || a.askName || [...myTx(), ...inboxTx()].some((t) => t.acc === a.id))).filter(laterCap('cardprod', 2)).map((a) => ({ kind: 'cardprod', id: a.id }));
/* 우리/용돈 나누기: 자주 가는 가게부터 한 장씩(하루 2장). 정하면 S.usmap에 남아 앞으로 이 가게는 알아서 나뉜다 */
function pocketAsks() {
  if (!couple() || !S.onboarded || S.sample) return [];
  const T = today();
  const since = addDays(T, -60), m = {};
  for (const t of myTx()) { if (t.date < since || !SPENDS.has(t.t) || !t.merchant || t.back) continue; const k = t.merchant.replace(/\s+/g, ''); if ((S.usmap && k in S.usmap) || S.pocketAsked?.[k]) continue; (m[k] ||= { k, name: t.merchant, n: 0, sum: 0 }).n++; m[k].sum += t.amt; }
  return Object.values(m).filter((x) => x.n >= 2).sort((a, b) => b.n - a.n || b.sum - a.sum).filter(laterCap('pocket', 2 - (S.pocketDay?.d === T ? S.pocketDay.n : 0))).map((x) => ({ kind: 'pocket', ...x }));
}
function extraAsks() { return [...owedAsks(), ...cardProdAsks(), ...pocketAsks(), ...(cashAsk() ? [{ kind: 'cashq' }] : []), ...radarAsks().map((g) => ({ kind: 'radar', g })), ...wishDue().filter(laterCap('wish', 2)).map((w) => ({ kind: 'wish', id: w.id })), ...(apkAsk() ? [{ kind: 'apk' }] : []), ...loanGuesses().map((g) => ({ kind: 'loanq', g })), ...(diagAsk() ? [{ kind: 'diag' }] : []), ...(inviteAsk() ? [{ kind: 'invite' }] : []), ...taxAsk()]; }
function deckCard(it) {
  const SRC = { noti: '결제 알림', sms: '문자', share: '공유', paste: '붙여넣기', shot: '캡처', file: '내역 파일', shortcut: '단축어', codef: '카드사', recurring: '고정 지출' };
  if (it.kind === 'inbox') {
    const t = S.txs.find((x) => x.id === it.id); if (!t) return null;
    const dup = t.askDup || GGBCore.isDuplicate(t, [...myTx(), ...inboxTx()].filter((x) => x.id !== t.id));
    if (t.askName && !dup) return { amt: t.amt.toLocaleString('ko-KR'), thumb: t.nameImg || '', thumbWide: true, name: t.merchant ? `'${t.merchant}' 맞나요?` : '가게 이름이 뭐예요?', sub: [acc(t.acc)?.name || '', cat(t.cat).name, `${md(t.date)}${t.time ? ' ' + t.time : ''}`, '캡처'].filter(Boolean).join(' · '), why: t.nameImg ? '캡처의 이 줄을 글자 인식이 영문으로 잘못 읽은 것 같아요. 고쳐 주면 다음 캡처부터 알아서 바꿔요' : '한글 가게 이름이 영문으로 잘못 읽힌 것 같아요. 고쳐 주면 다음부터 알아서 바꿔요', yes: '이름 고치기', no: '이대로 맞아요' };
    if (t.askBig && !dup) return { amt: t.amt.toLocaleString('ko-KR'), name: t.merchant || '큰 결제', sub: [acc(t.acc)?.name || '', `${md(t.date)}${t.time ? ' ' + t.time : ''}`, SRC[t.source] || '자동'].filter(Boolean).join(' · '), why: '큰 결제예요. 사업에 쓴 돈이면 사업 경비로 표시해 둘게요(세금 정리에 들어가요)', yes: '사업 결제', no: '내 돈', edit: t.id };
    const why = dup ? '같은 가게·금액 결제가 이미 있어요. 두 번 결제했나요?' : isPG(t.merchant) ? '결제대행 이름이라 가게를 몰라요. 고치기에서 가게 이름을 적어 주세요' : !(t.merchant || '').trim() ? '가게를 못 읽었어요' : t.fx ? `${t.fx.cur} ${t.fx.amt} · 원화는 청구 때 확정` : (t.conf || 1) < 0.8 ? '알림은 왔는데 결제인지 몰라요' : '처음 보는 가게예요';
    return { amt: (t.t === 'in' || t.t === 'refund' ? '+' : '') + t.amt.toLocaleString('ko-KR'), name: t.merchant || TYPE[t.t]?.l || '기록', sub: [acc(t.acc)?.name || '', cat(t.cat).name, `${md(t.date)}${t.time ? ' ' + t.time : ''}`, SRC[t.source] || '자동'].filter(Boolean).join(' · '), why, yes: dup ? '둘 다 맞아요' : '맞아요', no: dup ? '하나는 중복' : '아니에요', edit: t.id };
  }
  if (['splitq', 'backin', 'pgq', 'sentq', 'owedold'].includes(it.kind)) return owedCard(it);
  if (it.kind === 'pocket') return { amt: '', name: it.name, sub: `최근 두 달 ${it.n}번 · ${won(it.sum)}`, why: S.hh && S.shareAns === 'us' ? `${usName()} 돈으로 두면 ${pName()}님에게도 보여요` : '정해 두면 앞으로 이 가게는 알아서 나눠요. 보여 주기는 따로예요', yes: `${usName()} 돈`, no: '내 용돈' };
  if (it.kind === 'cardprod') { const a = acc(it.id); if (!a) return null; const n = [...myTx(), ...inboxTx()].filter((t) => t.acc === a.id).length; return { amt: '', thumb: a.thumb || '', name: a.askName ? '이 카드는 어떤 카드예요?' : onlyIssuer(a.name) ? `${a.name} 중 어떤 카드예요?` : `'${a.name}' 어떤 카드예요?`, sub: `캡처·알림에서 찾은 카드${a.askName ? ' (그림)' : ''} · 기록 ${n}건`, why: '이름 몇 글자나 카드 앞면 사진이면 돼요. 알려 주면 실적·혜택을 채우고 결제할 때 추천에 써요', yes: '버저에게 알려 주기', no: '나중에' }; }
  if (it.kind === 'apk') { const v = apkVer(), L = S.apkLatest?.n || 0, play = apkSrc() !== 'other'; return { amt: L ? L + '번' : '새 버전', name: play ? 'Play 스토어에서 업데이트해 주세요' : '앱을 새로 받아 주세요', sub: `${v < 14 ? '예전 빌드' : `지금 ${v}번 빌드`}${L ? ` · 최신 ${L}번` : ''}`, why: v < 29 ? '지금 앱은 해외 결제 문자를 못 읽어요. 새 앱은 저절로 적어요.' : '사진 올리기·결제 알림 인식이 고쳐졌어요.', yes: '받는 법', no: '나중에' }; }
  if (it.kind === 'inboxg') { const ts = it.ids.map((id) => S.txs.find((x) => x.id === id)).filter(Boolean); if (!ts.length) return null; const t = ts[0], ds = ts.map((x) => x.date).sort();
    return { amt: (t.t === 'in' || t.t === 'refund' ? '+' : '') + ts.reduce((a, x) => a + x.amt, 0).toLocaleString('ko-KR'), name: `${t.merchant} · ${ts.length}건`, sub: [acc(t.acc)?.name || '', cat(t.cat).name, `${md(ds[0])}~${md(ds[ds.length - 1])}`].filter(Boolean).join(' · '), why: '처음 보는 가게라 한 번에 물어요', yes: '다 맞아요', no: '하나씩 볼게요' }; }
  if (it.kind === 'radar') return { amt: it.g.amt.toLocaleString('ko-KR'), name: `${it.g.merchant} · 매달 ${it.g.day}일쯤`, sub: '석 달째 같은 금액이 나가요', why: '고정 지출로 두면 나갈 날을 달력에 미리 보여 드리고, 안 나가면 알려 드려요.', yes: '고정 지출이에요', no: '아니에요' };
  if (it.kind === 'wish') { const w = (S.wish || []).find((x) => x.id === it.id); return w ? { amt: w.amt ? w.amt.toLocaleString('ko-KR') : '', name: `${w.name}, 아직 사고 싶나요?`, sub: `${(() => { const n = diffDays(ymd(new Date(w.added)), today()); return n <= 1 ? '어제' : n + '일 전에'; })()} 장바구니에 담았어요`, why: '안 사면 아낀 돈으로 쌓여요.', yes: '살래요', no: '안 살래요' } : null; }
  if (it.kind === 'cashq') { const W = S.payWait; if (!W) return null; const P = GGBAdvisor.placeOf(W.place); return { amt: W.amt ? W.amt.toLocaleString('ko-KR') : '얼마?', name: `${P ? P.label : '그 가게'}, 현금이었나요?`, sub: `${W.date === today() ? '' : md(W.date) + ' '}${W.time}에 물어본 결제, 알림이 없어요`, why: '', yes: '현금이었어요', no: '안 샀어요' }; }
  if (it.kind === 'diag') { const n = (S.diag?.fails || []).length + (S.diag?.errs || []).length; return { amt: n + '건', name: '못 읽거나 멈춘 게 있었어요', sub: '고칠 수 있게 개발자에게 보낼까요?', why: '번호·카드 끝자리·이름은 가리고 잠가서 보내요. 나만·건강·짝꿍 기록은 안 보내요. 설정에서 언제든 꺼요.', yes: '보낼게요', no: '안 보낼래요' }; }
  if (it.kind === 'taxq') return { amt: it.x.big || '세금', name: it.x.line, sub: it.x.sub, why: '', yes: '자세히', no: '알겠어요' };
  if (it.kind === 'invite') return { amt: '둘이', name: '짝꿍도 부를까요?', sub: '링크 하나면 돼요', why: '연결해도 내 기록은 고르기 전까지 나만 봐요.', yes: '부를래요', no: '아니에요' };
  if (it.kind === 'loanq') return { amt: it.g.amt.toLocaleString('ko-KR'), name: `${it.g.merchant} · 매달 ${it.g.day}일쯤`, sub: '석 달째 같은 금액이 나가요', why: '대출 갚는 중이에요? 적금·월세·보험일 수도 있어서 답하기 전엔 빚에 넣지 않아요.', yes: '대출이에요', no: '아니에요' };
  if (it.kind === 'quiet') return { amt: '', name: `${md(it.date)} 기록이 없어요`, sub: '그날 쓴 돈이 없었나요?', why: '', yes: '안 썼어요', no: '썼어요 · 넣기' };
  if (it.kind === 'recur') { const r = (S.recur || []).find((x) => x.id === it.id); return r ? { amt: r.tpl.amt.toLocaleString('ko-KR'), name: r.tpl.merchant || '고정 지출', sub: `${md(it.date)} 나갈 날이 지났어요`, why: '알림이 안 왔어요. 나갔나요?', yes: '나갔어요', no: '안 나갔어요' } : null; }
  if (it.kind === 'loan') { const L = (S.loans || []).find((x) => x.id === it.id); return L ? { amt: loanRow(L).pay.toLocaleString('ko-KR'), name: `${L.name} 상환`, sub: `${md(it.date)} 상환 기록이 없어요`, why: '', yes: '갚았어요', no: '나중에' } : null; }
  if (it.kind === 'gap') { const a = acc(it.id); return a ? { amt: Math.abs(it.amt).toLocaleString('ko-KR'), name: `${a.name} 잔액이 ${it.amt < 0 ? '비어요' : '남아요'}`, sub: '적힌 기록과 알려 준 잔액이 달라요', why: it.amt < 0 ? '빠진 지출이 있을 수 있어요. 적어 넣으면 저절로 맞춰져요' : '빠진 입금이 있을 수 있어요. 적어 넣으면 저절로 맞춰져요', yes: '통장 보기', no: '그냥 둘게요' } : null; }
  return null;
}
function deckDraw() {
  const box = $('#deck2'); if (!box || !DK || DK.bubble) return;
  while (DK.i < DK.items.length && !deckCard(DK.items[DK.i])) DK.i++;
  if (DK.i >= DK.items.length) { const nl = laterItems().length; box.innerHTML = `<div class="dk-end"><p class="huge">${nl ? '여기까지요.' : '다 확인했어요.'}</p><p>${[DK.done ? `${DK.done}장 답했어요` : '', nl ? `${nl}개는 나중에 볼 거에 있어요` : ''].filter(Boolean).join(' · ') || '확인할 거 없어요'}</p>${nl && !DK.kept ? '<button class="btn block" style="margin-bottom:8px" data-act="todo-later">나중에 볼 거 보기</button>' : ''}<button class="btn primary block" data-act="deck-close">닫기</button></div>`; render(); return; }
  const c = deckCard(DK.items[DK.i]), n = DK.items.length; DK.shownAt = Date.now();
  box.innerHTML = `<p class="dk-h"><span>${DK.later ? '나중에 볼 거' : '확인할 거'}</span><b class="num">${DK.i + 1}</b><span class="num">/ ${n}</span></p>
    <div class="dk-stack">${DK.i + 1 < n ? '<div class="dk-back"></div>' : ''}<div class="dk-card" id="dkCard"><span class="stamp y">${esc(c.yes)}</span><span class="stamp n">${esc(c.no)}</span>
      ${c.thumb ? `<img class="dk-thumb${c.thumbWide ? ' wide' : ''}" src="${esc(c.thumb)}" alt="${c.thumbWide ? '캡처의 그 줄' : '카드 그림'}">` : ''}${c.amt && c.amt !== '0' ? `<p class="amt num">${esc(c.amt)}</p>` : ''}<p class="nm">${esc(c.name)}</p><p class="sb">${esc(c.sub)}</p>${c.why ? `<p class="why">${esc(c.why)}</p>` : ''}
      ${c.edit ? `<button class="ed" data-ibedit="${c.edit}">${ic('pencil', 's')}고치기</button>` : ''}</div></div>
    <div class="dk-yn"><button data-dk="no">← ${esc(c.no)}</button><button class="y" data-dk="yes">${esc(c.yes)} →</button></div>${canLater(DK.items[DK.i], c) ? '<button class="btn ghost block" style="margin-top:8px" data-dk="later">나중에 할게요</button>' : ''}${inboxTx().length > 1 ? `<button class="btn ghost block" style="margin-top:8px" data-act="inbox">기록 ${inboxTx().length}건 목록으로 한꺼번에</button>` : ''}`;
  deckBind();
}
const canLater = (it, c) => c.no !== '나중에' && !!laterKeys(it).length; // 왼쪽 답이 이미 '나중에'인 질문엔 하나 더 두지 않음
function deckLater() {
  if (!DK || (!DK.bubble && !$('#deck2')) || Date.now() - (DK.shownAt || 0) < 250) return;
  const it = DK.items[DK.i]; if (!it) return;
  keepLater(it); save(); DK.kept = (DK.kept || 0) + 1; DK.i++; deckDraw(); render();
}
function deckAct(yes) {
  if (!DK || (!DK.bubble && !$('#deck2'))) return; // 덱을 닫은 뒤 늦게 온 밀기·누르기
  if (Date.now() - (DK.shownAt || 0) < 250) return; // 두 번 누름이 다음 카드까지 확인하지 않게 (사용자 테스트 12-20)
  const it = DK.items[DK.i]; if (!it) return;
  if (!yes && deckCard(it)?.no === '나중에') return deckLater();
  if (it.kind === 'inboxg') {
    if (yes) { for (const id of it.ids) { const t = S.txs.find((x) => x.id === id); if (t && t.status === 'inbox') confirmTx(t); } save(); render(); }
    else { if (DK.bubble) { UI.askSplit = true; DK = null; render(); return; } DK.items.splice(DK.i, 1, ...it.ids.map((id) => ({ kind: 'inbox', id }))); deckDraw(); return; }
  } else if (it.kind === 'inbox') {
    const t = S.txs.find((x) => x.id === it.id);
    if (t && t.askName && !(t.askDup || GGBCore.isDuplicate(t, [...myTx(), ...inboxTx()].filter((x) => x.id !== t.id)))) {
      if (yes) { closeSheet(); setTimeout(() => sheetTx(t), 250); return; }
      const c = String(t.nameRaw || '').replace(/\s|\(.*?\)|[.&'-]/g, '').toUpperCase(); if (c) (S.nameOk ||= {})[c] = 1;
      delete t.askName; delete t.nameImg; confirmTx(t); t.updated = Date.now(); save(); render();
    } else if (t && t.askBig && !(t.askDup || GGBCore.isDuplicate(t, [...myTx(), ...inboxTx()].filter((x) => x.id !== t.id)))) { t.biz = !!yes; delete t.askBig; confirmTx(t); t.updated = Date.now(); save(); render(); }
    else if (t) { if (yes) confirmTx(t); else t.status = 'dismissed'; t.updated = Date.now(); save(); render(); } // 카드마다 토스트 안 띄움(카드를 가림). 끝에 몇 장 했는지 한 번
  } else if (it.kind === 'quiet') { if (yes) { (S.quietOk ||= {})[it.date] = true; save(false); } else { closeSheet(); putIn('', it.date); return; } }
  else if (it.kind === 'recur' && yes) { const r = S.recur.find((x) => x.id === it.id); if (r) { S.txs.push({ ...r.tpl, id: uid(), date: it.date, recurId: r.id, created: Date.now(), updated: Date.now(), source: 'recurring', status: 'confirmed' }); save(); } }
  else if (it.kind === 'recur') { snooze(it, 3650); save(false); } // 안 나갔어요 = 그 날은 끝
  else if (it.kind === 'gap' && !yes) { const a = acc(it.id); if (a) delete a.balPrev; save(false); }
  else if (['splitq', 'backin', 'pgq', 'sentq', 'owedold'].includes(it.kind)) { if (owedAct(it, yes)) return; SWEEP = 'x'; }
  else if (it.kind === 'apk') { S.apkSkip = S.apkLatest?.n || 1; S.apkSkipAt = Date.now(); save(false); if (yes) { closeSheet(); sheetApkUpdate(); return; } }
  else if (it.kind === 'pocket') {
    const us = !!yes; (S.usmap ||= {})[it.k] = us; (S.pocketAsked ||= {})[it.k] = 1;
    const T = today(); S.pocketDay = { d: T, n: (S.pocketDay?.d === T ? S.pocketDay.n : 0) + 1 };
    for (const t of S.txs) if (!t.deleted && !t.partner && t.merchant && t.merchant.replace(/\s+/g, '') === it.k && t.forUs !== us) { t.forUs = us; t.share = us ? 'full' : defaultShare(t.cat, t.acc); t.updated = Date.now(); }
    save(); render();
  }
  else if (it.kind === 'cardprod') { const a = acc(it.id); if (a) { a.prodAskAt = today(); save(false); if (yes) { closeSheet(); setTimeout(() => badgerCardAsk(a.id), 250); return; } } }
  else if (it.kind === 'radar') { const c = it.g; if (yes) { const tpl = { t: c.t, amt: c.amt, merchant: c.merchant, cat: c.cat, acc: c.acc, forUs: false, share: defaultShare(c.cat, c.acc), memo: '', time: '' }; (S.recur ||= []).push({ id: uid(), rule: { freq: 'm', day: c.day }, last: c.lastDate, auto: false, tpl }); } else (S.radarSeen ||= []).push(c.key); save(false); }
  else if (it.kind === 'wish') { const w = (S.wish || []).find((x) => x.id === it.id); if (w) { w.state = yes ? 'buy' : 'skip'; w.decided = Date.now(); save(false); if (yes) { closeSheet(); setTimeout(() => sheetTx(null, { amt: w.amt, cat: 'shop' }), 300); return; } } }
  else if (it.kind === 'cashq') { const W = S.payWait; S.payWait = null; save(false);
    if (yes && W) { const cash = liveAccs().find((a) => a.kind === 'cash' && a.owner !== 'us'), P = GGBAdvisor.placeOf(W.place);
      if (W.amt && cash) { S.txs.push({ id: uid(), t: 'spend', amt: W.amt, date: W.date, time: W.time, cat: P ? P.cat : '', acc: cash.id, to: '', merchant: '', memo: '', share: null, src: 'manual', source: 'manual', bonus: 0, created: Date.now(), updated: Date.now(), status: 'confirmed' }); save(); }
      else { closeSheet(); sheetTx(null, { date: W.date, amt: W.amt, cat: P ? P.cat : '', acc: cash?.id }); return; } } }
  else if (it.kind === 'diag') { S.diagAsked = true; if (yes) { S.diag ||= {}; S.diag.on = true; diagSend(true); } save(false); }
  else if (it.kind === 'taxq') { S.taxPk.deck.done = true; S.taxPk.deck.k = ''; save(false); if (yes) { closeSheet(); setTimeout(it.x.act === 'proof' ? sheetProof : sheetYearEnd, 250); return; } }
  else if (it.kind === 'invite') { S.inviteAsked = true; save(false); if (yes) { closeSheet(); if (S.me.mode === 'solo') { S.me.mode = 'couple'; S.me.updated = Date.now(); save(); render(); } sheetConnect(); return; } }
  else if (it.kind === 'loanq') { (S.loanAsked ||= []).push(it.g.key); save(false); if (yes) { closeSheet(); sheetLoan(null, { name: it.g.merchant, kind: 'credit', day: it.g.day, acc: it.g.acc || '' }); return; } }
  else if (it.kind === 'loan' && yes) { closeSheet(); sheetLoan(it.id); return; }
  else if (it.kind === 'gap' && yes) { closeSheet(); sheetAcc(it.id); return; }
  DK.done++; DK.i++; deckDraw(); render(); // 뒤 장부의 '확인할 거 N'도 바로 줄게
}
/* 버저 말풍선 = 알림 한 곳 (사용자 12-22 "맨 위보다 아래로 몰아서 버저의 말풍선이자 알람으로, 버저랑 대화하듯이").
   확인할 거를 한 장씩 버저 머리 위에서 묻고 바로 답함. ✕는 이번에 연 동안만 숨김 */
let ASKSIG = '';
function bzAskOff() { $('#bzAsk')?.remove(); ASKSIG = ''; document.body.style.removeProperty('--ask-h'); }
// 지금 물어볼 것 하나: 말풍선과 버저 대화창이 같은 질문을 쓴다. 그 탭에 맞는 질문을 먼저
function askNow() {
  const TAB = { fin: ['cardprod', 'loanq', 'loan', 'gap', 'taxq', 'apk', 'diag'], us: ['pocket', 'splitq', 'backin', 'pgq', 'sentq', 'owedold', 'invite'] }[UI.tab] || [];
  const items = askItems(UI.askSplit).filter((x) => !isLater(x)).map((x, i) => [TAB.includes(x.kind) ? 0 : 1, i, x]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((x) => x[2]);
  let it = null, c = null; for (const x of items) { c = deckCard(x); if (c) { it = x; break; } }
  return { it, c, items };
}
const askBody = (it, c) => `<p class="ba-q">${c.amt && c.amt !== '0' ? `<em class="num">${esc(c.amt)}</em>` : ''}<b>${esc(c.name)}</b></p>${c.sub ? `<p class="ba-s">${esc(c.sub)}</p>` : ''}${c.why ? `<p class="ba-w">${esc(c.why)}</p>` : ''}
    <div class="ba-yn"><button data-bask="no">${esc(c.no)}</button><button class="y" data-bask="yes">${esc(c.yes)}</button>${c.edit ? `<button class="ba-ed" data-ibedit="${c.edit}" aria-label="고치기">${ic('pencil', 's')}</button>` : ''}</div>${canLater(it, c) ? '<button class="ba-later" data-bask="later">나중에 할게요</button>' : ''}`;
/* 말풍선은 평소 한 줄(12-24 시안 2: 달력을 가리지 않게). 이름과 한마디만 보고 답해도 되는 것만 그 자리에서 답하고,
   두 번 결제·큰 결제·못 읽은 이름·앱 받기처럼 까닭을 읽어야 하는 건 '보기'로 펼친 뒤에 답한다 */
function askLine(it, c) {
  const t = it.kind === 'inbox' ? S.txs.find((x) => x.id === it.id) : null;
  if (t) return c.yes === '맞아요' && c.why === '처음 보는 가게예요' && t.cat !== 'unk' ? { s: `${cat(t.cat).name} 맞아요?`, yes: c.yes } : { s: c.why };
  if (it.kind === 'recur') return { s: `${md(it.date)} 나갔나요?`, yes: c.yes };
  if (it.kind === 'quiet') return { s: c.sub, yes: c.yes };
  return { s: c.sub };
}
/* 대화창 맨 아래에 말풍선의 질문이 이어진다(사용자 12-24 "그래"). 내가 방금 말을 걸었으면 그 대답을 안 가리게 한 줄로만 */
function chatAsk() {
  if (!S.onboarded) return ''; const { it, c, items } = askNow();
  if (!it) { const k = laterItems().length; return k ? `<button class="bqmini" data-act="todo-later"><span>나중에 볼 거 <b class="num">${k}</b>개 있어요</span>${ic('right', 's')}</button>` : ''; }
  const n = items.length, last = S.chat[S.chat.length - 1];
  if (last && last.at > (UI.bzAskAt || 0)) return `<button class="bqmini" data-act="ask-chat"><span>확인할 거 <b class="num">${n}</b>개 있어요</span>${ic('right', 's')}</button>`;
  return `<div class="bzask inchat" data-k="${esc(JSON.stringify(it))}" data-at="${Date.now()}"><div class="ba-top"><small>${n > 1 ? `확인할 거 <b class="num">${n}</b>개` : '하나만 물어볼게요'}</small>${n > 1 ? '<button class="ba-all" data-act="todo">한 번에 보기</button>' : ''}</div>${askBody(it, c)}</div>`;
}
function bzAsk() {
  // 장부·재무·우리 어디서나 같은 말풍선(사용자 12-22 "재무나 우리 탭에도"). 그 탭에 맞는 질문을 먼저. 전체 기록(목록) 화면은 아래 묻기 칸이 있어 쉼
  const ok = S.onboarded && ['book', 'fin', 'us'].includes(UI.tab) && !(UI.tab === 'book' && UI.srch && !wide()) && !$('#sheet.on') && !UI.bzOut && !$('#payPeek') && !(S.pin && !sessionStorage.getItem('ggb.unlocked'));
  if (!ok) return bzAskOff();
  const { it, c, items } = askNow();
  const pk = !it && UI.tab === 'book' ? UI._pk : null; // 물어볼 게 없으면 버저의 한마디(하루 한 번)
  if (!it && !pk) return bzAskOff();
  if (!it || UI.askTab !== UI.tab) { UI.askOpen = false; UI.askTab = UI.tab; } // 펼친 건 그 탭에서 답하는 동안만
  const n = items.length, line = !!(it && !UI.askOpen);
  const sig = JSON.stringify(it ? [it, n, c.name, c.amt, line] : ['pk', pk.text, pk.big || '']);
  let el = $('#bzAsk');
  if (!el) { el = document.createElement('div'); el.id = 'bzAsk'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
  const r = $('#bzTile')?.getBoundingClientRect(); el.style.bottom = (r ? innerHeight - r.top + 12 : 112) + 'px';
  if (sig === ASKSIG && el.innerHTML) return; const fresh = !ASKSIG; ASKSIG = sig;
  if (fresh) setTimeout(() => feel('ask'), 120); // 말을 꺼낼 때 번쩍
  el.className = 'bzask' + (line ? ' line' : it ? '' : ' say');
  if (line) {
    const L = askLine(it, c), amt = /^\+?[\d,]+$/.test(c.amt || '') && c.amt !== '0' ? c.amt : '';
    el.innerHTML = `<button class="ba-open" data-act="ask-open" aria-expanded="false" aria-label="${esc(c.name)} ${esc(amt)}, 펼쳐 보기">${ic('b_chev', 's')}<span><span class="ba-q"><b>${esc(c.name)}</b>${amt ? `<em class="num">${esc(amt)}</em>` : ''}</span><small><span>${esc(L.s || '')}</span>${n > 1 ? `<i class="num">${n - 1}개 더</i>` : ''}</small></span></button>${laterKeys(it).length ? '<button class="ba-lt" data-bask="later">나중에</button>' : ''}${L.yes ? `<button class="y" data-bask="yes">${esc(L.yes)}</button>` : '<button class="y" data-act="ask-open">보기</button>'}`;
  } else if (it) el.innerHTML = `<div class="ba-top"><small>${n > 1 ? `확인할 거 <b class="num">${n}</b>개` : '하나만 물어볼게요'}</small>${n > 1 ? '<button class="ba-all" data-act="later-all">모두 나중에</button><button class="ba-all" data-act="todo">한 번에 보기</button>' : ''}<button class="ba-all" data-act="ask-fold" aria-expanded="true">접기</button></div>${askBody(it, c)}`;
  else el.innerHTML = `<button class="ba-say" ${pk.act ? `data-act="${pk.act}"` : `data-peeksay="${esc(pk.say)}"`}>${pk.big ? `<span class="ba-l"><small>${esc(pk.small)}</small><b>${esc(pk.text)}</b></span><span class="ba-r"><em class="num${pk.sun ? ' sun' : ''}">${esc(pk.big)}</em><i>${esc(pk.sub)}</i></span>` : `<b>${esc(pk.text)}</b>`}</button><button class="ba-x" data-act="peek-x" aria-label="닫기">${ic('x', 's')}</button>`;
  el.dataset.k = it ? JSON.stringify(it) : ''; el.dataset.at = Date.now();
  // 말풍선에 가린 맨 아래 내용도 끝까지 올릴 수 있게 그만큼 여백
  requestAnimationFrame(() => { if (el.isConnected) document.body.style.setProperty('--ask-h', (el.offsetHeight + 10) + 'px'); });
  if (!RM()) el.animate(fresh ? [{ transform: 'translateY(14px) scale(.96)', opacity: 0 }, { transform: 'none', opacity: 1 }] : [{ opacity: 0.2, transform: 'translateX(10px)' }, { opacity: 1, transform: 'none' }], { duration: fresh ? 420 : 260, easing: 'cubic-bezier(.34,1.4,.64,1)' });
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-bask]'); if (!b) return; e.stopPropagation();
  const el = b.closest('[data-k]'), chat = !!b.closest('.bsheet'); let it = null; try { it = JSON.parse(el?.dataset.k || 'null'); } catch {} if (!it) return;
  if (Date.now() - (+el.dataset.at || 0) < 350) return; // 두 번 누름이 다음 질문까지 답하지 않게
  const c = chat && deckCard(it), split = it.kind === 'inboxg' && b.dataset.bask === 'no';
  DK = { items: [it], i: 0, done: 0, shownAt: 0, bubble: true };
  navigator.vibrate?.(8); bzPlay(b.dataset.bask === 'yes' ? 'nod' : 'look');
  const later = b.dataset.bask === 'later';
  try { if (later) deckLater(); else deckAct(b.dataset.bask === 'yes'); } finally { DK = null; }
  if (later && !chat) toast("장부 맨 위 '나중에 볼 거'에 뒀어요");
  if (c && $('#sheet.on .bsheet')) { // 대화창에서 답했으면 문답을 대화로 남기고 다음 질문으로
    if (!split) S.chat.push({ id: uid(), who: 'b', kind: 'asked', at: Date.now(), text: [c.name, c.amt && c.amt !== '0' ? c.amt : ''].filter(Boolean).join(' '), why: c.why || '', ...(it.kind === 'inbox' ? { editId: it.id } : {}) }, { id: uid(), who: 'me', text: b.textContent, at: Date.now() });
    if (S.chat.length > 80) S.chat = S.chat.slice(-80);
    save(false); UI.bzAskAt = Date.now() + 1; sheetBadger();
  }
  bzAsk();
}, true);
function deckBind() {
  const c = $('#dkCard'); if (!c) return;
  let x0 = 0, y0 = 0, dx = 0, on = false, lock = null;
  c.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; on = true; x0 = e.clientX; y0 = e.clientY; dx = 0; lock = null; c.style.transition = 'none'; });
  c.addEventListener('pointermove', (e) => {
    if (!on) return; const mx = e.clientX - x0, my = e.clientY - y0;
    if (lock === null && (Math.abs(mx) > 8 || Math.abs(my) > 8)) lock = Math.abs(mx) > Math.abs(my) ? 'x' : 'y';
    if (lock !== 'x') return; dx = mx; c.style.transform = `translateX(${dx}px) rotate(${dx / 24}deg)`; c.dataset.dir = dx > 0 ? 'y' : 'n';
  });
  const end = () => {
    if (!on) return; on = false; c.style.transition = '';
    if (lock === 'x' && Math.abs(dx) > 90) deckFly(dx > 0); else { c.style.transform = ''; delete c.dataset.dir; }
  };
  c.addEventListener('pointerup', end); c.addEventListener('pointercancel', end);
}
function deckFly(yes) {
  const c = $('#dkCard'); if (!c) return deckAct(yes);
  c.dataset.dir = yes ? 'y' : 'n'; c.style.transition = 'transform .26s cubic-bezier(.4,0,1,1)'; c.style.transform = `translateX(${yes ? 130 : -130}%) rotate(${yes ? 10 : -10}deg)`;
  setTimeout(() => deckAct(yes), RM() ? 0 : 220);
}
function sheetInbox() {
  const list = inboxTx().sort(sortTx);
  const conf = myTx();
  openSheet(`<h3 id="sheetTitle">확인할 거 ${list.length}건</h3>
    <p class="muted small" style="margin-top:-6px">오른쪽으로 밀면 확인, 왼쪽으로 밀면 버려요. 눌러서 고칠 수도 있어요. 확인하기 전에는 통계와 정산에 들어가지 않아요.</p>
    <div id="inboxList" class="parsed">${list.map((t) => {
      const dup = GGBCore.isDuplicate(t, conf);
      const c = cat(t.cat);
      return `<div class="icard" data-ib="${t.id}">
        <div class="icard-in">
          <span class="cat" style="background:${esc(c.color)}">${ic(SRC_IC[t.source] || 'bell', 's')}</span>
          <button class="t" data-ibedit="${t.id}"><b>${esc(t.merchant || TYPE[t.t]?.l || '')} · <span class="num">${won(t.amt)}</span></b><span>${esc(TYPE[t.t]?.l || '')} · ${md(t.date)} ${esc(t.time || '')} · ${esc(c.name)} · ${esc(acc(t.acc)?.name || '')}${t.install > 1 ? ` · ${t.install}개월` : ''}</span><span>${ic(t.share === 'private' ? 'lock' : t.share === 'amount' ? 'half' : 'eye', 's')} ${couple() ? (t.share === 'private' ? '나만' : t.share === 'amount' ? '금액만 공유' : '공유') + ' 제안 · ' : ''}${esc(SRC_L[t.source] || '')}${dup ? ' · <b class="dup">중복 의심</b>' : ''}</span></button>
          <span class="iact"><button class="btn" data-ibno="${t.id}" aria-label="버리기">${ic('trash', 's')}</button><button class="btn primary" data-ibok="${t.id}" aria-label="확인">${ic('check', 's')}</button></span>
        </div></div>`;
    }).join('') || '<div class="empty"><b>모두 확인했어요</b>새 문자를 붙여넣거나 공유하면 여기로 와요.</div>'}</div>
    ${list.filter((t) => (t.merchant || '').trim()).length > 1 ? `<div class="sticky-act"><button class="btn primary block" data-act="ib-all">${list.some((t) => !(t.merchant || '').trim()) ? '가게 있는 것만 ' : '전부 '}확인 (${list.filter((t) => (t.merchant || '').trim()).length})</button></div>` : ''}`);
  bindSwipes();
}
function bindSwipes() {
  for (const card of $$('.icard')) {
    const inner = card.firstElementChild; let x0 = 0, y0 = 0, dx = 0, on = false, lock = null;
    card.addEventListener('pointerdown', (e) => { if (e.target.closest('.iact')) return; on = true; x0 = e.clientX; y0 = e.clientY; dx = 0; lock = null; inner.style.transition = 'none'; });
    card.addEventListener('pointermove', (e) => {
      if (!on) return;
      const mx = e.clientX - x0, my = e.clientY - y0;
      if (lock === null && (Math.abs(mx) > 8 || Math.abs(my) > 8)) lock = Math.abs(mx) > Math.abs(my) ? 'x' : 'y';
      if (lock !== 'x') return;
      dx = mx; inner.style.transform = `translateX(${dx}px)`;
      card.dataset.dir = dx > 0 ? 'ok' : 'no';
    });
    const end = () => {
      if (!on) return; on = false; inner.style.transition = '';
      if (lock === 'x' && Math.abs(dx) > 90) {
        inner.style.transform = `translateX(${dx > 0 ? 110 : -110}%)`;
        card.dataset.swiped = '1';
        setTimeout(() => (dx > 0 ? inboxOk(card.dataset.ib) : inboxNo(card.dataset.ib)), 180);
      } else { inner.style.transform = ''; delete card.dataset.dir; }
    };
    card.addEventListener('pointerup', end); card.addEventListener('pointercancel', end);
  }
}
function inboxOk(id) { const t = S.txs.find((x) => x.id === id); if (!t) return; confirmMany([t], `${t.merchant || TYPE[t.t].l} ${won(t.amt)} 확인했어요`); sheetInbox(); }
function inboxNo(id) {
  const t = S.txs.find((x) => x.id === id); if (!t) return;
  t.status = 'dismissed'; t.updated = Date.now(); save(); render(); sheetInbox();
  toast('버렸어요', () => { t.status = 'inbox'; save(); render(); sheetInbox(); });
}
const PAY_TOPUP = /(토스|카카오|네이버|페이코|쿠페이|쿠팡|스마일|SSG|삼성|애플)\s*(페이|머니|캐시)?.*충전|(페이|머니)\s*충전|충전\s*\(?(토스|카카오|네이버)/i;
function addToInbox(list, source) {
  for (const t of list) {
    // 간편결제 머니 충전은 지출이 아니라 내 돈을 옮긴 것 (실제 결제가 따로 잡히므로 이중 계산 방지)
    topupFix(t);
    refineTx(t);
    if (acc(t.acc)?.biz && t.biz === undefined && t.t !== 'xfer') t.biz = true;
    t.status = 'inbox'; t.source = source; S.txs.push(t);
  }
  topupSweep(); save(false); render();
}

/* 중복 판단을 모든 경로(알림·공유·붙여넣기)에서 하나로 (12-20):
   같은 글자 그대로 = 같은 문자 두 번 → 하나만 / 승인번호가 같음 → 하나만 / 카드사 앱 + 지갑·문자처럼 길이 다름 → 하나로 합침
   같은 길(같은 앱이나 둘 다 문자)인데 글이 다르거나 누적 금액이 다름 = 2분 안에 같은 가게에서 진짜 두 번 낸 것일 수 있음 → 지우지 않고 '두 번 결제했나요?'로 물음 */
const rawKey = (r) => String(r || '').replace(/\s+/g, '');
const chanOf = (r) => { const m = String(r || '').match(/^\[([^\]\n]{1,30})\]\s*\n/); return m && !/발신$/.test(m[1]) ? 'app:' + m[1] : 'sms'; };
function dupCheck(x, pool) {
  const d = GGBCore.findDuplicate({ ...x, merchant: cleanMerchant(x.merchant) }, pool); if (!d) return { d: null, v: '' };
  if (x.fx && d.fx && (x.fx.cur !== d.fx.cur || Math.abs(x.fx.amt - d.fx.amt) >= 0.01)) return { d: null, v: '' }; // 외화가 다르면 다른 결제
  if (x.raw && d.raw && rawKey(x.raw) === rawKey(d.raw)) return { d, v: 'same' };
  if (x.appr && d.appr) return { d, v: 'same' };
  if (x.wallet || d.wallet) return { d, v: 'same' };
  if (x.cum && d.cum && x.cum !== d.cum) return { d, v: 'ask' };
  if (x.raw && d.raw && chanOf(x.raw) === chanOf(d.raw)) return { d, v: 'ask' };
  return { d, v: 'same' };
}
/* 같은 결제가 지갑·페이 알림과 카드 알림으로 둘 다 왔을 때, 남긴 기록 d에 x가 아는 것을 보탠다: 돈이 나간 곳은 카드 쪽, 통로(payVia)는 페이 쪽 */
function dupMerge(d, x) {
  if (!d.id) { const y = d._x; if (y && x.payVia && !y.payVia && !y.money && y.issuer && !y.local) y.payVia = x.payVia; return false; } // 이번에 같이 들어온, 아직 기록이 아닌 것
  if (!x.wallet && x.issuer && (d.wallet || (d.payVia && !d.payCard && !x.payVia && !x.money))) { if (d.payVia) d.payCard = true; cardForIssuer(x); d.acc = accForIssuer(x); d.wallet = ''; d.issuer = x.issuer; }
  else if (x.payVia && !d.payVia && acc(d.acc)?.kind === 'card') { d.payVia = x.payVia; d.payCard = true; }
  else return false;
  d.updated = Date.now(); return true;
}
function accForIssuer(p) {
  if (p.local) { const L = liveAccs().filter((a) => a.kind === 'local'); return (L.find((a) => a.name.includes(p.issuer.slice(0, 2))) || L.find((a) => a.name === '지역화폐') || L[0])?.id; }
  if (p.money) return storedAcc(GGBLedger.stored(p.money + ' 머니') || { kind: 'pay', name: p.money + ' 머니' });
  const kindPref = p.t === 'spend' || p.t === 'refund' ? 'card' : 'bank';
  // '우리'는 우리은행·우리카드일 때만 (둘이 쓰는 '우리 생활비통장'과 헷갈리지 않게), 혼자 쓰면 '우리' 계좌는 안 고름
  const nameHit = (a) => { if (!p.issuer) return false; const k = p.issuer.replace('KB', '').slice(0, 2); return k === '우리' ? /우리(은행|카드|WON)/.test(a.name) : a.name.includes(k); };
  const ok = (a) => !a.archived && (couple() || a.owner !== 'us');
  // 글에 '체크'/'신용'이 있으면 같은 카드사 카드 중 그 종류를 먼저 (체크카드·신용카드가 한 카드로 섞이지 않게)
  const ct = p.cardType === 'check' ? 'debit' : p.cardType === 'credit' ? 'credit' : '';
  const typeHit = (a) => ct && a.kind === 'card' && GGBTax.cardType(a) === ct;
  return ((ct && S.accs.find((a) => ok(a) && nameHit(a) && typeHit(a)))
    || S.accs.find((a) => ok(a) && nameHit(a) && a.kind === kindPref)
    || S.accs.find((a) => ok(a) && nameHit(a) && a.kind !== 'save')
    || (kindPref === 'card' && issuerUsed(p))
    || S.accs.find((a) => a.kind === kindPref && a.owner === 'me') || S.accs.find(ok) || S.accs[0])?.id;
}
/* 처음 보는 카드사의 결제 문자·알림이면 그 카드사 카드를 만든다(27-01-02: 신한·국민·삼성 문자가 모두 '내 신용카드'로 섞임).
   아직 안 쓴 기본 카드가 있으면 그 이름을 바꿔 쓴다. 이미 이름을 정한 카드에 그 카드사 기록이 있으면 그 카드로 */
const blankCard = (a) => a.id === 'a_card' && a.name === '내 신용카드' && !a.product && !a.cardQ && !a.customCard;
const issuerUsed = (p) => p.issuer ? S.txs.filter((t) => !t.deleted && t.issuer === p.issuer).map((t) => ({ a: acc(t.acc), at: t.created || 0 })).filter((x) => x.a && x.a.kind === 'card' && !x.a.archived && !blankCard(x.a)).sort((x, y) => y.at - x.at)[0]?.a : null;
function cardForIssuer(p) {
  if (p.t !== 'spend' || p.local || p.money || p.wallet || !p.issuer || /페이$|^토스$/.test(p.issuer) || !/카드|체크|승인|일시불|할부/.test(p.raw || '')) return;
  const full = cardIssuerOf(p.issuer); if (!full || issuerUsed(p)) return;
  const mine = liveAccs().filter((a) => couple() || a.owner !== 'us'), isIt = (a) => cardIssuerOf((cardOfAcc(a) || cardQ(a) || {}).issuer) === full || cardIssuerOf(a.name) === full;
  if (mine.some((a) => a.kind === 'card' && isIt(a)) || (p.cardType === 'check' && mine.some((a) => a.kind === 'bank' && isIt(a)))) return;
  const name = /카드$/.test(full) ? full : `${p.issuer} 카드`, b = mine.find(blankCard), debit = p.cardType === 'check' ? { cardType: 'debit' } : {};
  if (b && !S.txs.some((t) => !t.deleted && (t.acc === b.id || t.to === b.id)) && !(S.recur || []).some((r) => r.tpl?.acc === b.id)) Object.assign(b, { name, updated: Date.now() }, debit);
  else S.accs.push({ id: 'a_' + uid().slice(0, 8), name, kind: 'card', owner: 'me', share: 'full', init: 0, updated: Date.now(), ...debit });
}
function toTx(p) {
  cardForIssuer(p);
  if (p.cum) noteCum([p]);
  let t = p.t === 'refund' ? 'refund' : p.t;
  const accId = accForIssuer(p);
  p = { ...p, merchant: cleanMerchant(p.merchant) };
  const tx = { id: uid(), t, amt: p.amt, date: p.date, time: p.time, merchant: p.merchant, memo: [p.fx ? fxMemo(p.fx) : '', p.install ? `${p.install}개월 할부` : ''].filter(Boolean).join(' · '), ...(p.fx ? { fx: p.fx } : {}), cat: guessCat(p.merchant, t), acc: accId, to: '', forUs: acc(accId)?.owner === 'us', src: 'sms', raw: p.raw, install: p.install, appr: p.appr || '', wallet: p.wallet || '', issuer: p.issuer || '', created: Date.now(), updated: Date.now() };
  if (p.payVia) { tx.payVia = p.payVia; if (p.issuer && p.issuer !== p.payVia) tx.payCard = true; } // 통로(페이)와 돈이 나간 곳(카드)을 따로
  if (t === 'xfer' && p.money) { tx.to = storedAcc(GGBLedger.stored(p.money + ' 머니') || { kind: 'pay', name: p.money + ' 머니' }); tx.acc = bankIn(p.raw); tx.cat = 'etc'; tx.flowWhy = 'charged'; tx.memo = TOPUP_MEMO; }
  if (t === 'charge') { const la = acc(accId); tx.flowWhy = 'charged'; tx.to = la?.id; tx.acc = bankIn(p.raw); tx.bonus = p.bonus || Math.round((p.amt * (la?.rate || 0)) / 100); tx.cat = 'etc'; tx.merchant = tx.merchant || `${p.issuer} 충전`; }
  if (p.local) tx.local = true;
  if ((S.famLoan || []).includes(tx.merchant)) tx.memo = (tx.memo ? tx.memo + ' · ' : '') + '가족 대출';
  linkCancel(tx); refineTx(tx);
  tx.forUs = tx.t === 'xfer' ? false : guessForUs(tx.merchant, tx.forUs);
  tx.share = tx.forUs ? 'full' : defaultShare(tx.cat, tx.acc);
  return tx;
}
/* 취소 문자·내역이면 원래 결제와 잇는다: 같은 분류로 두어 분류 합계가 0이 되고, 원래 결제엔 '취소됨' 표시 */
function linkCancel(tx, pool) {
  if (tx.t !== 'refund') return;
  const P = pool || [...myTx(), ...inboxTx()];
  const g = GGBLedger.installCancel(tx, P, GGBCore.merSimilar);
  if (g) { // 할부 전액 취소: 나간 회차만큼만 환불, 남은 회차는 지움 (tests/TREE.md B6)
    for (const f of g.future) { f.deleted = true; f.canceledBy = tx.id; f.updated = Date.now(); }
    for (const x of g.past) { x.canceledBy = tx.id; x.updated = Date.now(); }
    const o = g.past[0] || g.future[0];
    tx.refundOf = o.id; tx.installCancel = { total: g.total, kept: g.pastSum, dropped: g.future.length }; tx.amt = g.pastSum;
    tx.memo = (tx.memo ? tx.memo + ' · ' : '') + `할부 ${won(g.total)} 취소 · 낸 회차만 환불, 남은 ${g.future.length}회차 지움`;
    if (o.cat && o.cat !== 'refund') tx.cat = o.cat; if (!tx.merchant) tx.merchant = o.merchant; if (o.acc) tx.acc = o.acc; tx.forUs = !!o.forUs;
    return;
  }
  const o = GGBCore.findCancelTarget(tx, P); if (!o) return;
  tx.refundOf = o.id; o.canceledBy = tx.id; o.updated = Date.now();
  if (o.cat && o.cat !== 'refund') tx.cat = o.cat;
  if (!tx.merchant) tx.merchant = o.merchant;
  if (o.acc) tx.acc = o.acc;
  tx.forUs = !!o.forUs;
}
const canceled = (t) => t.canceledBy && S.txs.some((x) => x.id === t.canceledBy && !x.deleted);
/* 동기화 */
function payloadOf(t) {
  if (t.share === 'amount') return { t: t.t, amt: t.amt, date: t.date, forUs: !!t.forUs, hidden: true };
  return { t: t.t, amt: t.amt, date: t.date, time: t.time, cat: t.cat, merchant: t.merchant, memo: t.memo, forUs: !!t.forUs, local: !!t.local, bonus: t.bonus || 0, accName: acc(t.acc)?.name || '', installment: t.installment || null, ...(t.back && !t.back.lost ? { back: { who: t.back.who, amt: t.back.amt } } : {}) };
}
function careSignal() {
  if (!S.cycle.on || !S.cycle.shareCare) return null;
  const c = cycleInfo(); if (!c) return null;
  const near = c.late !== null ? c.due : diffDays(c.last, today()) <= 2 ? c.last : c.next; // 예정일(또는 시작일)이 되자마자 다음 달로 넘어가 상대 화면에서 사라지지 않게
  return { from: addDays(near, -5), to: addDays(near, 2) };
}
function outgoing(all) {
  const since = all ? 0 : S.sync.pushed;
  const items = [];
  for (const t of S.txs) {
    if (!S.shareAns) break; // 답하기 전에는 기록을 하나도 안 보냄('아직 나만'은 아래에서 전부 지움 표시)
    if (t.updated <= since) continue;
    const hide = t.deleted || t.status !== 'confirmed' || t.share === 'private' || t.share === 'gift' || S.shareAns === 'none' || (S.shareAns === 'us' && !t.forUs);
    items.push({ id: 'tx:' + t.id, kind: 'tx', updated: t.updated, deleted: hide, payload: hide ? null : payloadOf(t) });
  }
  for (const g of S.goals) if (g.updated > since && (!g.author || g.author === S.me.id || g.edited)) items.push({ id: 'goal:' + g.id, kind: 'goal', updated: g.updated, deleted: !!g.deleted, payload: { name: g.name, target: g.target, saved: g.saved, date: g.date } });
  for (const e of S.events || []) if (!e.private && e.updated > since && (!e.author || e.author === S.me.id || e.edited)) items.push({ id: 'ev:' + e.id, kind: 'ev', updated: e.updated, deleted: !!e.deleted, payload: { title: e.title, date: e.date, kind: e.kind, yearly: !!e.yearly, amt: e.amt || 0 } });
  for (const a of S.asks || []) if (a.updated > since && a.edited) items.push({ id: 'ask:' + a.id, kind: 'ask', updated: a.updated, deleted: !!a.deleted, payload: { q: a.q, from: a.from === 'me' ? S.me.id : 'partner', ans: a.ans || '', at: a.at } });
  for (const h of S.settle.history || []) if (h.updated > since) items.push({ id: 'settle:' + h.id, kind: 'settle', updated: h.updated, deleted: !!h.deleted, payload: { ym: h.ym, amt: h.amt, pays: h.from === S.me.id } });
  const prof = { name: S.me.name, mode: S.me.mode, care: careSignal(), ratio: myRatio() };
  const sig = JSON.stringify(prof);
  const other = S.dev?.joined && !S.cycle.on && !S.sync.profSig; // 몸 리듬은 기기끼리 안 오가서, 그 기록이 없는 쪽(PC)이 프로필을 보내면 짝꿍 화면의 케어 주간이 지워진다 → 원래 보내던 기기만 보냄
  if (!other && (all || sig !== S.sync.profSig)) items.push({ id: 'prof:' + S.me.id, kind: 'prof', updated: Date.now(), deleted: false, payload: prof, _sig: sig });
  return items;
}
function applyIncoming(items) {
  let n = 0; const own = new Set(items.length ? S.txs.map((t) => t.id) : []);
  for (const it of items) {
    if (it.author === S.me.id || (it.kind === 'tx' && own.has(it.id.slice(3)))) continue; // 내 다른 기기가 올린 내 기록
    const id = it.id.split(':').slice(1).join(':');
    if (it.kind === 'tx') {
      if (it.deleted) { if (S.ptx[id]) { delete S.ptx[id]; n++; } }
      else { S.ptx[id] = { id, partner: true, ...it.payload, updated: it.updated }; if (it.payload.hidden) S.ptx[id].cat = 'hidden'; n++; }
    } else if (it.kind === 'settle') {
      const ex = S.settle.history.find((h) => h.id === id);
      const h = { id, ym: it.payload?.ym, amt: it.payload?.amt, from: it.payload?.pays ? 'partner' : S.me.id, to: it.payload?.pays ? S.me.id : 'partner', at: it.updated, updated: it.updated, deleted: it.deleted };
      if (ex) { if (it.updated > ex.updated) Object.assign(ex, it.deleted ? { deleted: true, updated: it.updated } : h); } else if (!it.deleted) S.settle.history.push(h);
      n++;
    } else if (it.kind === 'prof') {
      S.pprof = it.payload; n++;
    } else if (it.kind === 'ev') {
      const e = (S.events ||= []).find((x) => x.id === id);
      if (!e) { if (!it.deleted) S.events.push({ id, ...it.payload, updated: it.updated, author: it.author }); }
      else if (it.updated > (e.updated || 0)) Object.assign(e, it.payload, { updated: it.updated, deleted: it.deleted, author: it.author, edited: false });
      n++;
    } else if (it.kind === 'ask') { // 궁금해요: 묻는 쪽(from = 물은 사람 id)과 답하는 쪽 둘 다 고침
      const a = (S.asks ||= []).find((x) => x.id === id), from = it.payload?.from === S.me.id ? 'me' : 'partner';
      if (!a) { if (!it.deleted) S.asks.push({ id, q: it.payload.q, ans: it.payload.ans || '', at: it.payload.at, from, updated: it.updated, edited: false }); }
      else if (it.updated > (a.updated || 0)) Object.assign(a, { ans: it.payload?.ans ?? a.ans, updated: it.updated, deleted: it.deleted, edited: false, seen: false });
      n++;
    } else if (it.kind === 'goal') {
      const g = S.goals.find((x) => x.id === id);
      if (!g) { if (!it.deleted) S.goals.push({ id, ...it.payload, updated: it.updated, author: it.author }); }
      else if (it.updated > (g.updated || 0)) Object.assign(g, it.payload, { updated: it.updated, deleted: it.deleted, author: it.author, edited: false });
      n++;
    }
  }
  return n;
}
let syncing = false;
async function syncNow(manual) {
  if (!S.hh || !GGBSync.online() || syncing || S.sample) { if (manual && S.hh && !GGBSync.online()) sheetBundle(); return; }
  syncing = true;
  try {
    const items = outgoing(false);
    const start = Date.now();
    await GGBSync.push(S.hh, S.me.id, items);
    const prof = items.find((i) => i.kind === 'prof'); if (prof) S.sync.profSig = prof._sig;
    S.sync.pushed = start - 1;
    const r = await GGBSync.pull(S.hh, S.sync.cursor);
    const n = applyIncoming(r.items);
    S.sync.cursor = r.cursor; S.sync.last = Date.now();
    save(false);
    if (n || manual) render();
    if (manual) toast(n ? `${pName()}님 기록 ${n}건을 받았어요` : '최신 상태예요');
  } catch (e) {
    if (manual) toast('연결이 잠시 안 돼요. 기록은 폰에 안전하게 있어요');
  } finally { syncing = false; }
}
setInterval(() => { if (document.visibilityState === 'visible') syncNow(false); }, 20000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { syncNow(false); try { const n = (S.chat || []).length; taxMoment(); if (S.chat.length !== n) render(); } catch {} } });

function appUrl() { return location.origin + location.pathname.replace(/index\.html$/, ''); }
function sheetConnect() {
  if (!S.hh) {
    openSheet(`<h3 id="sheetTitle">${esc(pName())}님과 연결</h3>
      <p class="muted" style="margin-top:-4px">한 사람이 초대 링크를 만들고, 다른 사람이 그 링크를 열면 끝이에요. 링크 안에 두 사람만 아는 암호 열쇠가 들어 있어서, 서버도 내용을 볼 수 없어요.</p>
      <div style="display:grid;gap:10px;margin-top:16px">
        <button class="btn primary block" data-act="hh-new">${ic('us', 's')}초대 링크 만들기</button>
        <div class="field" style="margin:6px 0 0"><span>받은 초대 링크나 코드가 있나요</span><input class="input" id="joinCode" placeholder="링크 또는 코드 붙여넣기" autocomplete="off" autocapitalize="none" autocorrect="off"></div>
        <button class="btn block" data-act="hh-join">연결하기</button>
      </div>`);
    return;
  }
  const link = appUrl() + '?join=' + GGBSync.inviteCode(S.hh);
  openSheet(`<h3 id="sheetTitle">연결 정보</h3>
    <p class="muted" style="margin-top:-4px">${GGBSync.online() ? `서버를 거쳐 자동으로 주고받아요. 마지막 동기화 ${S.sync.last ? new Date(S.sync.last).toLocaleString('ko-KR') : '전'}.` : '서버 없이 쓰는 중이에요. 공유할 때마다 꾸러미 코드를 카톡 등으로 보내 주세요.'}</p>
    <div class="field"><span>초대 링크 (${esc(pName())}님에게만 보내세요)</span><div class="code" id="inv">${esc(link)}</div></div>
    <div class="row" style="gap:8px"><button class="btn grow" data-copy="${esc(link)}">${ic('copy', 's')}복사</button><button class="btn grow" data-shareurl="${esc(link)}">${ic('share', 's')}보내기</button></div>
    <div style="display:grid;gap:8px;margin-top:18px">
      ${GGBSync.online() ? `<button class="btn primary block" data-act="sync-now">${ic('swap', 's')}지금 동기화</button>` : `<button class="btn primary block" data-act="bundle">꾸러미로 주고받기</button>`}
      <button class="btn ghost block" data-act="hh-leave">연결 끊기</button>
    </div>`);
}
async function sheetBundle() {
  openSheet(`<h3 id="sheetTitle">꾸러미로 주고받기</h3>
    <p class="muted" style="margin-top:-4px">내가 공유하기로 한 기록만 암호화한 코드예요. ${esc(pName())}님에게 보내고, 받은 코드는 아래에 붙여넣으세요.</p>
    <div class="field"><span>내 꾸러미</span><div class="code" id="bOut">만드는 중…</div></div>
    <div class="row" style="gap:8px"><button class="btn grow" id="bCopy">${ic('copy', 's')}복사</button><button class="btn grow" id="bShare">${ic('share', 's')}보내기</button></div>
    <div class="field" style="margin-top:18px"><span>받은 꾸러미</span><textarea class="input" id="bIn" placeholder="GGB1.로 시작하는 코드" style="min-height:90px"></textarea></div>
    <button class="btn primary block" data-act="bundle-in">받기</button>`);
  const code = await GGBSync.packBundle(S.hh, S.me.id, outgoing(true).map(({ _sig, ...x }) => x));
  $('#bOut').textContent = code;
  $('#bCopy').onclick = () => copy(code);
  $('#bShare').onclick = () => shareText(code);
}
async function copy(s) {
  try { await navigator.clipboard.writeText(s); toast('복사했어요'); return; } catch (e) {}
  // 앱(웹뷰)에서 막히면 예전 방식으로
  try { const ta = document.createElement('textarea'); ta.value = s; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0'; document.body.appendChild(ta); ta.select(); const ok = document.execCommand('copy'); ta.remove(); if (ok) { toast('복사했어요'); return; } } catch (e) {}
  toast('복사가 막혔어요. 길게 눌러 직접 복사해 주세요');
}
async function shareText(s, url) {
  if (navigator.share) { try { await navigator.share(url ? { url, text: s } : { text: s }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  copy(url || s);
}

/* 공개 범위 규칙 / 미리보기 */
function sheetRules() {
  const row = (label, sub, key, val) => `<div class="li"><span class="t">${esc(label)}${sub ? `<small>${esc(sub)}</small>` : ''}</span><span class="vis" role="group" aria-label="${esc(label)} 공개 범위">${[['full', 'eye', '공유'], ['amount', 'half', '금액만'], ['private', 'lock', '나만']].map(([k, i, l]) => `<button data-rule="${key}" data-v="${k}" aria-pressed="${val === k}" aria-label="${l}">${ic(i)}</button>`).join('')}</span></div>`;
  openSheet(`<h3 id="sheetTitle">공개 범위 규칙</h3>
    <p class="muted small" style="margin-top:-6px">새 기록은 카테고리와 결제 수단 중 더 엄격한 쪽을 따라요. 기록할 때 언제든 바꿀 수 있어요.</p>
    <div class="legend" style="margin:0 0 12px"><span>${ic('eye', 's')} 공유: 모두 보여요</span><span>${ic('half', 's')} 금액만: 날짜와 금액만</span><span>${ic('lock', 's')} 나만: 존재도 몰라요</span></div>
    <h2 style="margin-top:6px">결제 수단</h2><div class="list">${liveAccs().map((a) => row(a.name, a.owner === 'us' ? usName() + ' 공동' : '', 'acc:' + a.id, a.share)).join('')}</div>
    <h2>카테고리</h2><div class="list">${S.cats.filter((c) => c.kind === 'out').map((c) => row(c.name, '', 'cat:' + c.id, c.share)).join('')}</div>
    <h2>수입</h2><div class="list">${S.cats.filter((c) => c.kind === 'in').map((c) => row(c.name, '', 'cat:' + c.id, c.share)).join('')}</div>
    <button class="btn block" style="margin-top:16px" data-act="rules-apply">이번 달 기록에도 적용하기</button>`);
}
function sheetPreview() {
  const ym = ymOf(today());
  const arr = inMonth(myTx(), ym).sort(sortTx);
  const shown = arr.filter((t) => t.share !== 'private');
  const hiddenN = arr.length - shown.length;
  const amt = shown.filter((t) => t.share === 'amount').length;
  openSheet(`<h3 id="sheetTitle">${esc(pName())}님에게 보이는 이번 달</h3>
    <div class="note you" style="margin-bottom:10px"><div class="ic">${ic('eye')}</div><div><b>${shown.length}건 보임 · ${amt}건은 금액만 · ${hiddenN}건 숨김</b><p>숨긴 기록은 ${esc(pName())}님 폰에 존재 자체가 전달되지 않아요.</p></div></div>
    ${shown.map((t) => txRow(t.share === 'amount' ? { ...t, hidden: true, partner: true, whoName: myName() } : { ...t, partner: true, whoName: myName() })).join('') || '<div class="empty"><b>보이는 기록이 없어요</b></div>'}`);
}

/* 기타 시트 */
function sheetAcc(id, preset = {}) {
  const a = id ? { ...acc(id) } : { id: 'a_' + uid().slice(0, 8), name: '', kind: 'card', owner: 'me', share: 'full', init: 0, rate: 0, _new: true, ...preset };
  const CC = window.GGBCards, bNow = a._new ? {} : balances(), nowBal = a.kind === 'card' ? (a.init ? +a.init : '') : !a._new && balKnown(a, bNow) ? Math.round(bNow[a.id] || 0) : '';
  openSheet(`<h3 id="sheetTitle">${a._new ? '계좌 추가' : '계좌 고치기'}</h3>
    <div class="types" style="grid-template-columns:repeat(3,minmax(0,1fr))" role="group" aria-label="종류">${[['bank', '통장', 'bank'], ['save', '적금·예금', 'safe'], ['card', '카드', 'card'], ['local', '지역화폐', 'coin'], ['pay', '페이머니', 'qr'], ['cash', '현금', 'cash']].map(([k, l, i]) => `<button data-akind="${k}" aria-pressed="${a.kind === k}">${ic(i, 's')}${l}</button>`).join('')}</div>
    <label class="field"><span>이름</span><input class="input" id="aName" value="${esc(a.name)}" placeholder="${a.kind === 'card' ? '카드 이름 몇 글자 (예: 원더, 트래블로그)' : '예: 국민 월급통장, 경기지역화폐'}" maxlength="20" autocomplete="off"></label>
    <div id="aPick">${a.kind === 'card' && !cardQ(a) && !a.product ? cardPickHTML(a.name) : ''}</div>
    <label class="field"><span id="aInitL">${a.kind === 'card' ? '시작 금액 (보통 0)' : '현재 잔액'}</span><input class="input" id="aInit" inputmode="numeric" value="${nowBal === '' ? '' : nowBal.toLocaleString()}" placeholder="${a.kind === 'card' ? '0' : '앱에 보이는 잔액'}"></label>
    ${a.kind !== 'card' && a.balAt ? `<p class="small muted" id="aBalAt" style="margin:-6px 0 12px">${md(a.balAt)}에 알려 준 잔액에서 그 뒤 기록을 더하고 뺀 값이에요. 다르면 고쳐 주세요.</p>` : ''}
    <div class="field" id="aShotF" ${a.kind === 'card' ? '' : 'hidden'}><label class="btn block" style="display:flex;gap:8px;justify-content:center;align-items:center">${ic('camera', 's')}카드 앞면 찍기<input type="file" id="aShot" accept="image/*" capture="environment" hidden></label><span class="small muted" id="aShotMsg" style="display:block;margin-top:6px">카드 이름·디자인으로 찾아요. 카드번호 숫자는 이 폰에서 검게 가린 뒤 보내고, 사진은 저장하지 않아요.</span></div>
    <input type="hidden" id="aProd" value="${esc(a.product || '')}"><input type="hidden" id="aQ" value="${esc(a.cardQ ? JSON.stringify(a.cardQ) : '')}">
    <div class="field" id="aProdF" ${a.kind === 'card' ? '' : 'hidden'}><span>카드 혜택</span><div id="aAuto">${cardAutoBox(a)}</div></div>
    ${(() => { const cu = a.customCard || { prev: '', cap: '', b: [] }; const outs = S.cats.filter((c) => c.kind === 'out' && !['loan', 'save', 'send', 'etc'].includes(c.id)); const row = (i) => { const r = cu.b[i] || {}; return `<div class="row" style="gap:8px;margin-bottom:6px"><select class="input grow" id="aCc${i}"><option value="">혜택 ${i + 1}: 분류 고르기</option><option value="*" ${r.cats?.[0] === '*' ? 'selected' : ''}>어디서나</option>${outs.map((c) => `<option value="${c.id}" ${r.cats?.[0] === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select><input class="input" style="width:80px" id="aCr${i}" inputmode="decimal" placeholder="%" value="${r.rate ? Math.round(r.rate * 1000) / 10 : ''}"></div>`; };
      return `<details class="field" id="aCustF" ${a.kind === 'card' ? '' : 'hidden'}><summary class="small muted">버저가 찾은 혜택이 틀리면 직접 고쳐요</summary>
      <div class="row" style="gap:8px;margin:8px 0"><label class="field grow" style="margin:0"><span>전월 실적 (원)</span><input class="input" id="aCprev" inputmode="numeric" value="${cu.prev ? (+cu.prev).toLocaleString() : ''}" placeholder="예: 30만, 없으면 0"></label><label class="field grow" style="margin:0"><span>월 할인 한도 (원)</span><input class="input" id="aCcap" inputmode="numeric" value="${cu.cap ? (+cu.cap).toLocaleString() : ''}" placeholder="모르면 비움"></label></div>
      ${[0, 1, 2].map(row).join('')}</details>`; })()}
    ${S.biz?.on ? `<div class="row card" style="padding:12px 14px;margin-top:8px"><span class="grow"><b style="display:block;font-size:15px">사업용</b><span class="small muted">여기서 쓴 돈은 경비, 들어온 돈은 매출로 잡아요</span></span><button class="switch" role="switch" id="aBiz" aria-checked="${!!a.biz}" aria-label="사업용"></button></div>` : ''}
    <div class="row" id="aSaveF" style="gap:8px" ${a.kind === 'save' ? '' : 'hidden'}><label class="field grow"><span>만기일</span><input class="input" type="date" id="aMat" value="${esc(a.maturity || '')}"></label><label class="field grow"><span>매달 넣는 돈 (적금)</span><input class="input" id="aMon" inputmode="numeric" value="${a.monthly ? (+a.monthly).toLocaleString() : ''}" placeholder="예금이면 비움"></label></div>
    <label class="field" id="aRateF" ${a.kind === 'local' ? '' : 'hidden'}><span>충전 인센티브 (%)</span><input class="input" id="aRate" inputmode="decimal" value="${a.rate || ''}" placeholder="예: 10"></label>
    ${couple() ? `<div class="row card" style="padding:12px 14px;margin-top:8px"><span class="grow"><b style="display:block;font-size:15px">${usName()} 공동 계좌</b><span class="small muted">여기서 쓴 돈은 자동으로 ${usName()} 지출이 돼요</span></span><button class="switch" role="switch" id="aUs" aria-checked="${a.owner === 'us'}" aria-label="공동 계좌"></button></div>` : ''}
    <div class="sticky-act" style="display:grid;grid-template-columns:${a._new ? '1fr' : '1fr 2fr'};gap:8px">${a._new ? '' : `<button class="btn" data-act="acc-del" data-id="${a.id}">삭제</button>`}<button class="btn primary" data-act="acc-save" data-id="${a.id}">저장</button></div>`);
  sheet.dataset.akind = a.kind; sheet.dataset.abal = String(nowBal);
  const ra = acc(a.id);
  if (ra && ra.kind === 'card' && ra.auto?.m !== ymOf(today()) && cardQ(ra)) { const p = cardAuto(ra); const bx = $('#aAuto'); if (bx) bx.innerHTML = cardAutoBox(ra); p.then(() => { const b2 = $('#aAuto'); if (b2) b2.innerHTML = cardAutoBox(ra); }); }
  $('#aShot')?.addEventListener('change', (e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) cardShot(f); });
  if (!CARD_LIST || Date.now() - CARD_LIST.at > 864e5) cardListLoad().then(() => { const pk = $('#aPick'), nm = $('#aName'); if (pk && nm && sheet.dataset.akind === 'card' && !$('#aQ')?.value && !$('#aProd')?.value && !(ra && (cardQ(ra) || ra.product))) pk.innerHTML = cardPickHTML(nm.value.trim()); });
}
/* '현재 잔액' 칸: 적은 값이 지금 잔액. 안 고쳤으면 그대로. 전에 알던 잔액과 1만 원 넘게 다르면 '확인할 거'가 된다 */
function setBal(a, raw, shown, isNew) {
  const v = String(raw || '').replace(/[^\d-]/g, ''), n = parseInt(v, 10), wipe = () => { for (const k of ['balAmt', 'balAt', 'balT', 'balTs', 'balPrev']) delete a[k]; };
  if (a.kind === 'card') { a.init = n || 0; wipe(); return; }
  if (!isNew && v === String(shown || '')) return;
  if (!v || Number.isNaN(n)) { a.init = 0; wipe(); return; }
  const had = !isNew && shown !== '', prev = a.balAt ? { balAmt: a.balAmt, balAt: a.balAt, balT: a.balT, balTs: a.balTs } : { init: +a.init || 0 };
  wipe(); Object.assign(a, { balAmt: n, balAt: today(), balT: nowHM(), balTs: Date.now() }); if (had) a.balPrev = prev;
}
/* 계좌 종류를 바꾸면 그 종류에 맞는 칸만 */
function accKindUI(k) {
  const show = (id, on) => { const el = $('#' + id); if (el) el.hidden = !on; };
  show('aRateF', k === 'local'); show('aSaveF', k === 'save'); show('aProdF', k === 'card'); show('aCustF', k === 'card'); show('aShotF', k === 'card'); show('aBalAt', k !== 'card');
  const l = $('#aInitL'); if (l) l.textContent = k === 'card' ? '시작 금액 (보통 0)' : '현재 잔액';
  const bi = $('#aInit'); if (bi) bi.placeholder = k === 'card' ? '0' : '앱에 보이는 잔액';
  const n = $('#aName'); if (n) n.placeholder = { bank: '예: 국민 월급통장', card: '예: 신한 Mr.Life', local: '예: 경기지역화폐', pay: '예: 네이버페이 머니', cash: '예: 지갑 현금', save: '예: 신한 청년적금' }[k] || '';
}
/* 카드 앞면 사진 → 카드 상품. 숫자(4개 이상 이어진 것)는 이 폰의 글자 인식으로 찾아 검게 칠한 뒤에만 보낸다 */
async function cardIdentify(file, say) {
  const url = aiUrl(); if (!url || !navigator.onLine) { say('지금은 AI를 쓸 수 없어요. 목록에서 골라 주세요.'); return null; }
  const d = today(); if (!S.aiMonth || S.aiMonth.ym !== ymOf(d)) S.aiMonth = { ym: ymOf(d), n: 0 };
  if (S.aiMonth.n >= AI_MONTH_MAX) { say('이번 달 AI를 다 썼어요. 목록에서 골라 주세요.'); return null; }
  try {
    say('카드번호를 이 폰에서 가리는 중이에요…');
    const bmp = await createImageBitmap(file); const k = Math.min(1, 1024 / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    const g = c.getContext('2d'); g.drawImage(bmp, 0, 0, c.width, c.height);
    const w = await ocrWorker(); const { data } = await w.recognize(c, {}, { blocks: true });
    const words = []; const walk = (n) => { if (!n) return; if (n.words) words.push(...n.words); for (const k2 of ['blocks', 'paragraphs', 'lines']) (n[k2] || []).forEach(walk); };
    walk(data);
    let hid = 0; g.fillStyle = '#000';
    for (const wd of words) { const dg = (wd.text || '').replace(/\D/g, ''); if (dg.length >= 3) { const b = wd.bbox; g.fillRect(b.x0 - 10, b.y0 - 10, b.x1 - b.x0 + 20, b.y1 - b.y0 + 20); hid++; } }
    // 줄 전체에 숫자가 8개 넘게 흩어져 있으면(띄어 쓴 카드번호) 그 줄도 통째로
    const lines = []; const wl = (n) => { if (!n) return; if (n.lines) lines.push(...n.lines); for (const k2 of ['blocks', 'paragraphs']) (n[k2] || []).forEach(wl); }; wl(data);
    for (const ln of lines) if ((ln.text || '').replace(/\D/g, '').length >= 8) { const b = ln.bbox; g.fillRect(b.x0 - 6, b.y0 - 6, b.x1 - b.x0 + 12, b.y1 - b.y0 + 12); hid++; }
    say('카드를 알아보는 중이에요…');
    const img = c.toDataURL('image/jpeg', 0.8);
    const catalog = (window.GGBCards?.CATALOG || []).map((x) => ({ id: x.id, issuer: x.issuer, name: x.name }));
    const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ op: 'cardid', img, catalog, anon: fbState().anon }) });
    const j = await r.json().catch(() => ({}));
    if (j.fallback || j.error) { say('지금은 알아보지 못했어요. 목록에서 골라 주세요.'); return null; }
    S.aiMonth.n++; (S.aiLog ||= []).push({ at: Date.now(), body: `카드 앞면 사진 1장 (${c.width}×${c.height}, 숫자 ${hid}곳 가림) → 카드 상품 찾기` }); if (S.aiLog.length > 60) S.aiLog = S.aiLog.slice(-60); save(false);
    if (!j.id && !j.name) { say('카드를 알아보지 못했어요. 앞면이 잘 보이게 다시 찍거나 목록에서 골라 주세요.'); return null; }
    say(''); return j;
  } catch (e) { say('사진을 읽지 못했어요. 목록에서 골라 주세요.'); return null; }
}
let PEND_AUTO = null; // 저장 전 시트에서 미리 찾은 혜택
async function cardShot(file) {
  const msg = $('#aShotMsg'); const say = (t) => { if (msg && t) msg.textContent = t; };
  const j = await cardIdentify(file, say); if (!j) return;
  const nm = $('#aName');
  if (j.id && $('#aProd')) {
    $('#aProd').value = j.id; const cc = GGBCards.byId(j.id);
    if (nm && (!nm.value.trim() || /^(내 신용카드|새 계좌)$/.test(nm.value.trim()))) nm.value = `${cc.issuer.replace(/카드$/, '')} ${cc.name}`.slice(0, 20);
    say(`${cc.issuer} ${cc.name}${j.conf < 0.6 ? '인 것 같아요. 맞는지 봐 주세요.' : '예요. 혜택과 실적을 챙길게요.'}`);
  } else {
    if (nm) nm.value = `${j.issuer.replace(/카드$/, '')} ${j.name}`.trim().slice(0, 20);
    if ($('#aProd')) $('#aProd').value = ''; if ($('#aQ')) $('#aQ').value = JSON.stringify({ issuer: j.issuer, name: j.name });
    say(`${j.issuer} ${j.name}${j.conf < 0.6 ? '인 것 같아요. 맞는지 봐 주세요.' : '예요.'}`);
    const tmp = { id: 'tmp', kind: 'card', name: nm?.value || j.name, cardQ: { issuer: j.issuer, name: j.name } }, bx = $('#aAuto');
    const p = cardAuto(tmp); if (bx) bx.innerHTML = cardAutoBox(tmp);
    await p; if (bx && document.body.contains(bx)) bx.innerHTML = cardAutoBox(tmp);
    if (tmp.auto) PEND_AUTO = tmp.auto;
  }
}
/* ───── 몸 리듬(v131, 해피문데이의 기본 기능을 기준으로): 큰 답 하나 → 달력에서 날 고르기 → 그날 기록 → 내 주기. 전부 이 폰에만 ───── */
let CY = null; // 보고 있는 달·고른 날·더 적기
const CY_LOG = { f: ['양', [[1, '적음'], [2, '보통'], [3, '많음']]], p: ['통증', [[0, '없음'], [1, '약함'], [2, '보통'], [3, '심함']]], m: ['기분', [[1, '좋아요'], [2, '그냥'], [3, '예민해요'], [4, '우울해요'], [5, '불안해요']]],
  s: ['몸', [['head', '두통'], ['back', '허리'], ['chest', '가슴'], ['bloat', '더부룩'], ['swell', '붓기'], ['skin', '뾰루지'], ['tired', '피곤'], ['eat', '식욕'], ['bowel', '배탈·변비'], ['disch', '분비물']]], x: ['관계', [[1, '피임했어요'], [2, '피임 안 했어요']]] };
const CY_SX = Object.fromEntries(CY_LOG.s[1]);
const cyOpen = () => $('#cySheet') && sheet.classList.contains('on');
function cySet(c, msg) {
  const was = S.cycle; S.cycle = c; save(); render(); if (cyOpen()) sheetCycle(true);
  if (msg) toast(msg, () => { S.cycle = was; save(); render(); if (cyOpen()) sheetCycle(true); });
}
const cyMsg = { future: '아직 오지 않은 날이에요', nostart: '시작한 날을 먼저 적어 주세요', same: '이미 적혀 있어요' };
function cyStart(d) {
  const r = GGBCycle.start(S.cycle, d, today()); if (r.why) { toast(cyMsg[r.why]); return; }
  if (CY) { CY.d = d; CY.ym = ymOf(d); }
  cySet(r.c, r.moved ? `시작한 날을 ${md(r.moved)}에서 ${md(d)}로 옮겼어요` : `${md(d)} 생리 시작, 기록했어요`);
}
function cyEnd(d) {
  const r = GGBCycle.end(S.cycle, d, today()); if (r.why) { toast(cyMsg[r.why]); return; }
  if (CY) { CY.d = d; CY.ym = ymOf(d); }
  cySet(r.c, `${md(d)}에 끝, ${r.days}일 했어요`);
}
function cyLog(d, k, v) { const r = GGBCycle.log(S.cycle, d, k, v, today()); if (r.why) { toast(cyMsg[r.why]); return; } cySet(r.c, r.grew ? `생리 기간이 ${md(d)}까지 늘었어요` : ''); }
document.addEventListener('change', (e) => {
  if (e.target.id === 'cyMemo') cyLog(CY.d, 'n', e.target.value.trim());
  else if (e.target.id === 'cyLen' || e.target.id === 'cyP') { const len = e.target.id === 'cyLen', n = Math.round(+e.target.value), ok = len ? n >= 15 && n <= 60 : n >= 1 && n <= 14;
    if (ok) cySet({ ...S.cycle, [len ? 'len' : 'plen']: n }, ''); else { e.target.value = S.cycle[len ? 'len' : 'plen']; toast(len ? '15일에서 60일 사이로 적어 주세요' : '1일에서 14일 사이로 적어 주세요'); } }
});
const cyChips = (g, d) => { const e = (S.cycle.log || {})[d] || {}; return `<div class="chips">${CY_LOG[g][1].map(([v, l]) => `<button class="chip" data-cylog="${g}:${v}" data-cyon="${d}" aria-pressed="${g === 's' ? (e.s || []).includes(v) : e[g] === v}">${l}</button>`).join('')}</div>`; };
function cyHero(ci, st) {
  const T = today(), hero = (cap, n, unit, s) => `<div class="cy-hero"><p class="cap">${cap}</p><p class="n">${n}${unit ? `<small>${unit}</small>` : ''}</p><p class="s">${s}</p></div>`, k = GGBCycle.next1(S.cycle, CY.d, T), go = k ? `<button class="btn primary block cy-go" data-act="${k === 'end' ? 'cy-dend' : 'cy-dstart'}">${CY.d === T ? '오늘' : md(CY.d)} ${k === 'end' ? '끝났어요' : '시작했어요'}</button>` : '';
  if (!ci) return `<div class="cy-hero"><p class="q">${S.cycle.starts.length ? '기록이 두 달 넘게 비었어요.<br>' : ''}마지막 생리는 언제<br>시작했어요?</p><p class="s">아래 달력에서 날을 누르고 단추를 누르면 끝이에요.</p></div>${go}`;
  const quick = `<div class="cy-q">${['f', 'p'].map((g) => `<div><span>오늘 ${CY_LOG[g][0]}</span>${cyChips(g, T)}</div>`).join('')}</div>`;
  const near = st.wobble ? `${md(addDays(ci.next, -st.wobble))}~${md(addDays(ci.next, st.wobble))} 사이` : `${md(ci.next)}쯤`, base = st.guess ? ` · 아직 기본 주기 ${st.len}일로 셌어요` : '';
  if (ci.late !== null) return hero(ci.late ? '예정일이 지났어요' : '다음 생리', ci.late || '오늘', ci.late ? '일' : '쯤', `${md(ci.due)} ${ci.late ? '예정이었어요' : '예정이에요'}${st.wobble ? ` · 앞뒤로 ${st.wobble}일쯤 다를 수 있어요` : ''}${base}`) + go;
  if (ci.phase === 'mens') return hero('생리', ci.day, '일째', ci.ended ? `다음 생리는 ${near}${base}` : `${st.pguess ? '기본' : '보통'} ${st.plen}일 · 다음 생리는 ${near}`) + go + quick;
  return hero('다음 생리까지', diffDays(T, ci.next), '일', `${near} · 오늘 ${ci.day}일차 ${PHASE[ci.phase]}${ci.pms ? ' · PMS 예상' : ''}${base}`) + go;
}
function cyCal() {
  const T = today(), [y, m] = CY.ym.split('-').map(Number), n = new Date(y, m, 0).getDate(), first = (new Date(y, m - 1, 1).getDay() + 6) % 7, log = S.cycle.log || {};
  const M = (d) => GGBCycle.mark(S.cycle, d, T); let cells = '<i></i>'.repeat(first);
  for (let d = 1; d <= n; d++) {
    const ds = `${CY.ym}-${pad(d)}`, k = M(ds), w = (first + d - 1) % 7, l = k.rec && (k.edge === 's' || !w || d === 1 || !M(addDays(ds, -1)).rec), r = k.rec && (w === 6 || d === n || !M(addDays(ds, 1)).rec);
    const name = k.rec ? '생리' : k.pred ? '생리 예상' : k.ov ? '배란 예상' : k.fert ? '가임기' : '';
    cells += `<button data-cyday="${ds}" class="${[k.rec && 'rec', l && 'l', r && 'r', k.pred && 'pred', k.fert && 'fert', k.ov && 'ov', log[ds] && 'lg', ds === T && 'td', ds > T && 'f', ds === CY.d && 'on'].filter(Boolean).join(' ')}" aria-pressed="${ds === CY.d}" aria-label="${m}월 ${d}일${name ? ' ' + name : ''}${log[ds] ? ' 기록 있음' : ''}"><span>${d}${log[ds] ? '<i></i>' : ''}</span></button>`;
  }
  return `<div class="cy-h"><button data-act="cy-prev" aria-label="지난달">${ic('left', 's')}</button><b>${y}년 ${m}월</b><button data-act="cy-next" aria-label="다음 달" ${CY.ym >= ymShift(ymOf(T), 6) ? 'disabled' : ''}>${ic('right', 's')}</button></div>
    <div class="cy-g">${['월', '화', '수', '목', '금', '토', '일'].map((w) => `<b>${w}</b>`).join('')}${cells}</div>
    <div class="cy-lg"><span><i class="a"></i>생리</span><span><i class="b"></i>예상</span><span><i class="c"></i>가임기</span><span><i class="d"></i>배란 예상</span></div>`;
}
function cyDay() {
  const d = CY.d, T = today(), i = cycleInfo(d), e = (S.cycle.log || {})[d] || {}, k = GGBCycle.mark(S.cycle, d, T), dw = '일월화수목금토'[parseD(d).getDay()];
  const head = `<h4>${d === T ? '오늘' : `${md(d)} ${dw}`}${i ? `<small>${i.phase === 'late' ? `${i.day}일차` : `${i.day}일차 · ${k.pred ? '생리 예상' : k.ov ? '배란 예상일' : k.fert ? '가임기' : PHASE[i.phase]}`}</small>` : ''}</h4>`;
  if (d > T) return `<section class="cy-day">${head}<p class="small muted" style="margin:0">아직 오지 않은 날이라 예상만 보여요.</p></section>`;
  const rowOf = (g) => `<div class="cy-r"><p>${CY_LOG[g][0]}</p>${cyChips(g, d)}</div>`, atTop = d === T && i && i.phase === 'mens'; // 생리 중인 오늘의 양·통증은 큰 단추 바로 아래에
  const more = CY.more || e.m || e.s || e.x || e.n;
  return `<section class="cy-day">${head}<div class="cy-two"><button class="chip" data-act="cy-dstart" aria-pressed="${S.cycle.starts.includes(d)}">시작한 날</button><button class="chip" data-act="cy-dend" aria-pressed="${Object.values(S.cycle.ends || {}).includes(d)}">끝난 날</button></div>
    ${atTop ? '' : rowOf('f') + rowOf('p')}${more ? `${rowOf('m')}${rowOf('s')}${rowOf('x')}<div class="cy-r"><p>메모</p><input class="input" id="cyMemo" maxlength="200" value="${esc(e.n || '')}" placeholder="약, 병원, 몸 상태"></div>` : `<button class="btn ghost block" style="margin-top:12px" data-act="cy-more">기분·몸·메모도 적기</button>`}</section>`;
}
function cyReport(ci) {
  const r = GGBCycle.report(S.cycle, today()), T = today(), max = Math.max(35, ...r.rows.map((x) => x.len));
  const ov = ci && (ci.ov < T ? addDays(ci.ov, ci.len) : ci.ov);
  return `<h2>내 주기</h2><div class="cy-nums"><div>${r.guess ? '기본 주기' : '평균 주기'}<b>${r.mean}일</b>${r.guess ? '두 번 적으면 평균' : `최근 ${r.n}번`}</div><div>${r.pguess ? '기본 기간' : '생리 기간'}<b>${r.plen}일</b>${r.pguess ? '끝난 날을 적으면 평균' : '평균'}</div>${ov ? `<div>배란 예상<b>${md(ov)}</b>가임 ${md(addDays(ov, -5))}~${md(addDays(ov, 1))}</div>` : ''}</div>
    ${r.rows.length ? `<div class="cy-bars">${r.rows.map((x) => `<div><span>${md(x.from)}</span><u style="width:${(x.len / max) * 100}%"><i style="width:${((x.plen || r.plen) / x.len) * 100}%;${x.plen ? '' : 'opacity:.45'}"></i></u><em>${x.len}일</em></div>`).join('')}</div>` : ''}
    ${r.guess ? '' : `<p class="small muted" style="margin:12px 2px 0">이번 주기는 ${r.len}일로 봐요. ${r.wobble ? `${r.n < 3 ? '아직 기록이 적어서' : `그동안 ${r.min}일에서 ${r.max}일까지 달라서`} 예정일이 앞뒤로 ${r.wobble}일쯤 다를 수 있어요.` : '많은 사람의 주기와 내 기록을 함께 본 값이에요.'}</p>`}
    ${r.rows.some((x) => x.skip) ? `<p class="small muted" style="margin:12px 2px 0">${r.rows.filter((x) => x.skip).map((x) => x.len + '일').join(', ')} 간격은 한 번 빠뜨린 것 같아서 평균에서 뺐어요.</p>` : ''}
    ${r.top.length ? `<p class="small muted" style="margin:12px 2px 0">최근 여섯 달에 자주 적은 것: ${r.top.map(([s, n]) => `${CY_SX[s] || s} ${n}번`).join(' · ')}</p>` : ''}
    <p class="small muted" style="margin:12px 2px 0">예상일은 적은 날로 셈한 거라 다를 수 있어요. 피임 방법으로 쓰지 마세요.</p>`;
}
/* 생리 전 알림: 안드로이드 앱에서만. 없는 곳에서는 안 된다고 그대로 말한다 */
function cyRem(ci) {
  const r = S.cycle.rem || [], list = remOk() ? GGBCycle.reminders(S.cycle, today()) : []; let ok = true; try { ok = window.BudgerNative.notiPostOn(); } catch (e) {}
  if (!remOk()) return `<h2>생리 전 알림</h2><p class="small muted" style="margin:0 2px">${NATIVE() ? '안드로이드 앱을 새 버전으로 받으면 켤 수 있어요.' : '안드로이드 앱에서만 켤 수 있어요. 여기서는 장부 달력 아래에서 며칠 남았는지 보여 드려요.'}</p>`;
  return `<h2>생리 전 알림 <small>아침 9시쯤</small></h2><div class="chips">${[7, 3, 1, 0].map((n) => `<button class="chip" data-act="cy-rem" data-n="${n}" aria-pressed="${r.includes(n)}">${n ? n + '일 전' : '예정일'}</button>`).join('')}</div>
    <p class="small muted" style="margin:10px 2px 0">${!r.length ? '고르면 그날 알려 드려요. ' : !ok ? '폰에서 Budger 알림이 막혀 있어요. 폰 설정에서 허용해 주세요. ' : list.length ? `다음 알림 ${md(list[0].on)}. ` : ci ? '이번 예정일 알림은 지나갔어요. 시작일을 적으면 다음 것이 잡혀요. ' : '시작일을 적으면 날짜가 잡혀요. '}남이 봐도 모르게 "${REM_T(3)} · ${REM_S}"라고만 떠요.</p>`;
}
function sheetCycle(keep) {
  const c = S.cycle, T = today(), ci = cycleInfo(), y = keep ? sheetBody.scrollTop : 0; CY ||= { ym: ymOf(T), d: T, more: false };
  const sw = `<div class="row card" style="margin-top:14px"><span class="grow"><b style="display:block">사용하기</b><span class="small muted">생리 시작일만 기록하면 주기를 계산해요. 이 기록은 이 폰에만 있고 어디에도 보내지 않아요.</span></span><button class="switch" role="switch" aria-checked="${c.on}" data-act="cy-on" aria-label="몸 리듬 사용"></button></div>`;
  openSheet(`<div id="cySheet"><h3 id="sheetTitle">몸 리듬 가계부</h3>${!c.on ? sw : `
    ${cyHero(ci, GGBCycle.stats(c, T))}
    ${cyCal()}${cyDay()}
    ${c.starts.length ? cyReport(ci) : ''}
    ${c.starts.length ? `<h2>시작한 날 <small>누르면 지워요</small></h2><div class="chips">${[...c.starts].sort().reverse().slice(0, 8).map((s) => `<button class="chip" data-cydel="${s}" aria-label="${s} 삭제">${md(s)} ${ic('trash', 's')}</button>`).join('')}</div>` : ''}
    ${cyRem(ci)}
    <h2>설정</h2><div class="row" style="gap:8px"><label class="field grow" style="margin:0"><span>기본 주기 (일)</span><input class="input" id="cyLen" inputmode="numeric" value="${c.len}"></label><label class="field grow" style="margin:0"><span>기본 생리 기간 (일)</span><input class="input" id="cyP" inputmode="numeric" value="${c.plen}"></label></div>
    ${couple() ? `<div class="row card" style="margin-top:14px"><span class="grow"><b style="display:block">컨디션 케어 신호 보내기</b><span class="small muted">${esc(pName())}님에게 생리 예정 앞뒤 '컨디션 케어 주간' 날짜만 알려요. 주기·증상은 보내지 않아요.</span></span><button class="switch" role="switch" aria-checked="${c.shareCare}" data-act="cy-care" aria-label="케어 신호"></button></div>` : ''}${sw}`}</div>`);
  sheetBody.scrollTop = y;
}
/* 입력줄·버저 대화에서 말로(cycle.js say). 버저 대화에 남는 답도 이 폰에만, AI로는 안 감 */
function cySay(q, e) {
  const m = { id: uid(), who: 'b', kind: 'cycle', at: Date.now(), q }; $('#toast')?.classList.remove('on');
  S.chat.push({ id: uid(), who: 'me', text: maskNums(q), at: Date.now() }, m); if (S.chat.length > 80) S.chat = S.chat.slice(-80);
  if (!S.cycle.on) m.st = S.me.sex === 'f' ? 'off' : 'sex';
  else if (e.op === 'start' || e.op === 'end' || e.op === 'log') {
    const T = today(), r = !e.date ? { why: 'date' } : e.op === 'log' ? ((S.cycle.log || {})[e.date]?.[e.k] === e.v ? { c: S.cycle } : GGBCycle.log(S.cycle, e.date, e.k, e.v, T)) : GGBCycle[e.op](S.cycle, e.date, T);
    if (r.why) { m.st = 'why'; m.why = r.why; }
    else { m.was = JSON.stringify(S.cycle); S.cycle = r.c; m.now = JSON.stringify(r.c); m.st = 'done'; const c = md(e.date);
      m.text = e.op === 'start' ? (r.moved ? `생리 시작한 날을 ${md(r.moved)}에서 ${c}로 옮겼어요.` : `${c} 생리 시작, 기록했어요.`) : e.op === 'end' ? `${c}에 끝, ${r.days}일 했어요.` : `${c} 통증 ${CY_LOG.p[1][e.v][1]}, 기록했어요.`; }
  } else m.st = e.op === 'ask' ? e.what : 'open';
  for (const x of S.chat) if (x !== m && x.kind === 'cycle') { delete x.was; delete x.now; } // 되돌리기는 마지막 것만
  save(false); render(); sheetBadger(); setTimeout(() => feel('answer'), 200);
}
function cyUndo(m) { if (!m.was || JSON.stringify(S.cycle) !== m.now) { toast('그 뒤에 또 바뀌어서 여기서는 못 되돌려요'); return; } S.cycle = JSON.parse(m.was); m.st = 'undone'; delete m.was; delete m.now; save(); render(); sheetBadger(); }
function cyReply(m) {
  const ci = cycleInfo(), st = GGBCycle.stats(S.cycle, today()), open = (l) => `<button class="btn" data-act="cycle">${l}</button>`, act = (s) => `<div class="act">${s}</div>`;
  const nx = !ci ? '마지막 생리 시작일을 알려 주면 셈해 드려요.' : ci.late !== null ? (ci.late ? `예정일(${md(ci.due)})이 ${ci.late}일 지났어요.` : '오늘쯤이에요.') : `다음 생리는 <b>${md(ci.next)}</b>쯤, ${diffDays(today(), ci.next)}일 남았어요.`;
  const how = ci && (st.guess ? `아직 기본 주기 ${st.len}일로 셌어요.` : `내 기록을 보고 이번 주기를 ${st.len}일로 셌어요.${st.wobble ? ` 앞뒤로 ${st.wobble}일쯤 다를 수 있어요.` : ''}`), small = (t) => t ? `<p class="small muted">${t}</p>` : '';
  if (m.st === 'sex') return '<p>몸 리듬이 꺼져 있어요.</p>' + small('설정에서 성별을 여성으로 두면 켤 수 있어요. 아무것도 적지 않았어요.');
  if (m.st === 'off') return '<p>몸 리듬이 꺼져 있어서 적지 않았어요.</p>' + small('켜면 이 폰에만 적어 둬요.') + act(open('켜러 가기'));
  if (m.st === 'undone') return '<p>되돌렸어요.</p>';
  if (m.st === 'why') return `<p>${m.why === 'date' ? '날짜를 못 알아들었어요' : cyMsg[m.why]}.</p>` + act(open('달력에서 고르기'));
  if (m.st === 'done') return `<p>${esc(m.text)}</p>${small(nx)}${act(`${m.was ? `<button class="btn" data-cyundo="${m.id}">되돌리기</button>` : ''}${open('달력 보기')}`)}`;
  if (m.st === 'fert' && ci) { const ov = ci.ov < today() ? addDays(ci.ov, ci.len) : ci.ov; return `<p>배란은 <b>${md(ov)}</b>쯤, 가임기는 ${md(addDays(ov, -5))}~${md(addDays(ov, 1))}로 봐요.</p>${small(how + ' 피임 방법으로 쓰지 마세요.')}${act(open('달력 보기'))}`; }
  if (m.st === 'open') return `<p>몸 리듬 달력에서 고칠 수 있어요.</p>${act(open('달력 보기'))}`;
  return `<p>${nx}</p>${small(how)}${act(open('달력 보기'))}`;
}
function sheetGoals() {
  const gs = S.goals.filter((g) => !g.deleted);
  openSheet(`<h3 id="sheetTitle">목표</h3>
    ${gs.map((g) => `<div class="goal" style="margin-bottom:8px"><div class="row"><b class="grow">${esc(g.name)}${g.date ? ` <span class="small muted">${md(g.date)} · D-${Math.max(0, diffDays(today(), g.date))}</span>` : ''}</b><button class="btn ghost" data-gdel="${g.id}" aria-label="삭제">${ic('trash', 's')}</button></div>
      ${g.target ? `<div class="small muted num">${won(g.saved || 0)} / ${won(g.target)}</div><div class="bar"><i style="width:${Math.min(100, ((g.saved || 0) / g.target) * 100)}%"></i></div>` : ''}
      <div class="row" style="gap:6px;margin-top:10px">${[10000, 50000, 100000].map((v) => `<button class="chip" data-gadd="${g.id}" data-v="${v}">+${wonShort(v)}</button>`).join('')}</div></div>`).join('') || `<p class="muted">아직 목표가 없어요. 여행, 기념일 선물, 비상금처럼 ${couple() ? '함께 ' : ''}모을 것을 만들어 보세요.</p>`}
    <h2>새 목표</h2>
    <label class="field"><span>이름</span><input class="input" id="gName" placeholder="예: 제주 여행, 비상금" maxlength="20"></label>
    <div class="row" style="gap:8px"><label class="field grow" style="margin:0"><span>목표 금액</span><input class="input" id="gT" inputmode="numeric" placeholder="선택"></label><label class="field grow" style="margin:0"><span>날짜</span><input class="input" type="date" id="gD"></label></div>
    <button class="btn primary block" style="margin-top:14px" data-act="goal-add">만들기</button>`);
}
function sheetWish(prefill) {
  const ws = S.wish.filter((w) => !w.state);
  openSheet(`<h3 id="sheetTitle">24시간 장바구니</h3>
    <p class="muted small" style="margin-top:-6px">사고 싶은 걸 담아 두면 하루 뒤에 다시 물어봐요. 참은 돈은 '아낀 돈'으로 쌓여요. 지금까지 ${won(wishSaved())}.</p>
    ${ws.map((w) => { const left = Math.max(0, 864e5 - (Date.now() - w.added)); return `<div class="pitem" style="margin-bottom:8px"><span class="t"><b>${esc(w.name)} · <span class="num">${won(w.amt)}</span></b><span>${left ? `${Math.ceil(left / 3600e3)}시간 뒤에 물어볼게요` : '이제 결정할 수 있어요'}</span></span>${left ? '' : `<button class="btn" data-act="wish-buy" data-id="${w.id}">살래요</button>`}<button class="btn" data-act="wish-skip" data-id="${w.id}">안 살래요</button></div>`; }).join('')}
    <label class="field"><span>무엇을</span><input class="input" id="wName" value="${esc(prefill?.name || '')}" placeholder="예: 무선 이어폰" maxlength="30"></label>
    <label class="field"><span>얼마</span><input class="input" id="wAmt" inputmode="numeric" value="${prefill?.amt ? prefill.amt.toLocaleString() : ''}" placeholder="0"></label>
    <button class="btn primary block" data-act="wish-save">담아 두기</button>`);
}
/* 반복 규칙 한 줄: 매달 25일 · 매주 월요일 · 매년 3월 2일 */
function ruleText(u) { if (u.freq === 'w') return `매주 ${'일월화수목금토'[u.dow ?? 0]}요일`; if (u.freq === 'y' && u.md) return `매년 ${+u.md.slice(0, 2)}월 ${+u.md.slice(3)}일`; return `매달 ${u.day || 1}일`; }
function sheetRecur() {
  const rs = (S.recur || []).filter((r) => !r.off);
  openSheet(`<h3 id="sheetTitle">고정 지출·수입</h3>
    <p class="muted small" style="margin-top:-6px">"넷플릭스 17000 매달 5일"처럼 적으면 여기에 모여요. 그날이 되면 앱을 열 때 저절로 기록돼요.</p>
    ${rs.length ? `<div class="list">${rs.map((r) => `<div class="li"><span class="t">${esc(r.tpl.merchant || cat(r.tpl.cat).name)}<small>${ruleText(r.rule || { freq: 'm', day: r.day })} · ${esc(TYPE[r.tpl.t]?.l || '')} · ${esc(acc(r.tpl.acc)?.name || '')}</small></span><b class="num">${won(r.tpl.amt)}</b><button class="btn ghost" data-rdel="${r.id}" aria-label="그만하기">${ic('trash', 's')}</button></div>`).join('')}</div>` : '<div class="empty"><b>아직 없어요</b>월세·구독·통신비처럼 매달 나가는 돈을 넣어 보세요.</div>'}
    <button class="btn primary block" style="margin-top:16px" data-act="recur-new">새 고정 지출</button>`);
}
/* 카테고리 고치기: 이름 바꾸기·새로 만들기·숨기기(기록은 그대로). 지우기 대신 숨기기 — 예전 기록이 '기타'로 무너지지 않게 */
/* ───── 누구 몫 · 받을 돈 · 결제대행 · 큰 칸 (v114, 12-20 사용자: "용돈에서 회사 돈 대신 결제, 친구 모임비 엔빵은?", "나이스 같은 결제건은?", "카테고리가 키 피쳐", "센스 있었으면")
   원칙: 카테고리 = 무엇(식비·교통). 누구 몫 = 주머니(우리·내 용돈·회사·나눠 냄). 쓴 돈에는 내 몫만 들어가고, 돌려받을 몫은 t.back에 따로.
   t.back = { who:'work'|'split', amt(돌려받을 돈), got(받은 돈), my(나눠 냄일 때 내 몫), n(사람 수), names[], by[들어온 기록 id], lost(못 받음) }
   들어온 쪽은 t.backIn = true(전부) 또는 숫자(월급에 섞여 온 만큼) → 수입에서 뺀다 */
const BIG = [['eat', '먹기'], ['life', '생활·집'], ['move', '이동'], ['me', '나'], ['joy', '즐거움'], ['ppl', '사람'], ['future', '미래'], ['unk', '모름']];
const CAT_GRP = { food: 'eat', cafe: 'eat', deliv: 'eat', conv: 'eat', drink: 'eat', groc: 'life', shop: 'life', home: 'life', subs: 'life', care: 'life', trans: 'move', trip: 'move', health: 'me', beauty: 'me', edu: 'me', fun: 'joy', date: 'joy', club: 'ppl', gift: 'ppl', kid: 'ppl', send: 'ppl', save: 'future', loan: 'future', etc: 'unk', unk: 'unk', work: 'unk' };
// 새 칸 이름 → 큰 칸·아이콘 짐작(버저가 미리 골라 두고, 편집에서 바꿀 수 있다)
const CAT_HINT = [
  [/필라테스|요가|헬스|PT|운동|수영|골프|테니스|클라이밍|러닝|크로스핏/i, 'me', 'b_spark'], [/반려|강아지|고양이|펫|동물/, 'life', 'heart'], [/차|자동차|주유|주차|보험|세차/, 'move', 'b_bus'],
  [/책|도서|강의|학원|수업|공부|자격/, 'me', 'laptop'], [/게임|취미|덕질|굿즈|음악|공연|영화/, 'joy', 'b_film'], [/부모|효도|용돈|가족|조카|친구|모임/, 'ppl', 'b_us'],
  [/간식|야식|빵|디저트|커피|술|맥주|와인|외식|점심|저녁/, 'eat', 'b_bowl'], [/집|인테리어|가구|가전|청소|세탁|생활/, 'life', 'b_home'], [/적금|투자|주식|연금|코인|펀드/, 'future', 'b_target'], [/여행|숙소|항공|캠핑/, 'move', 'b_plane'],
];
const CAT_ICONS = ['b_bowl', 'b_cup', 'bag', 'b_cart', 'cup', 'b_home', 'phone', 'drop', 'b_bus', 'b_plane', 'pill', 'b_spark', 'laptop', 'b_film', 'b_heart', 'heart', 'b_us', 'gift', 'user', 'b_arrow', 'b_target', 'b_bank', 'coin', 'tag', 'dots'];
Object.assign(CAT_IC, { drink: 'cup', trip: 'b_plane', club: 'b_us', unk: 'search', work: 'laptop', workin: 'down' });
function catIc(id) { const c = S.cats.find((x) => x.id === id); return (c && c.ic) || CAT_IC[id] || 'dots'; }
function catAlive(id) { let c = S.cats.find((x) => x.id === id), n = 0; while (c && c.into && n++ < 5) c = S.cats.find((x) => x.id === c.into); return c ? c.id : id; }
function grpOf(id) { if (id === 'hidden') return 'hid'; const c = S.cats.find((x) => x.id === id); return (c && c.grp) || CAT_GRP[id] || 'unk'; }
const bigName = (g) => (g === 'hid' ? '금액만 공유' : (BIG.find((b) => b[0] === g) || [, '모름'])[1]);
const pickCats = (kind) => S.cats.filter((c) => c.kind === kind && !c.sys && !c.off && !c.into);

/* 돌려받을 몫 */
function backAmt(t) { const b = t.back; if (!b || b.lost || !SPENDS.has(t.t)) return t.cat === 'work' && !b && SPENDS.has(t.t) ? t.amt : 0; return Math.max(0, Math.min(t.amt, b.amt || 0)); }
function backOpen(t) { const b = t.back; return !b || b.lost ? 0 : Math.max(0, backAmt(t) - (b.got || 0)); }
function inBack(t) { return t.t !== 'in' ? 0 : t.backIn === true || (t.cat === 'workin' && t.backIn === undefined) ? t.amt : Math.min(t.amt, +t.backIn || 0); }
const owedList = () => myTx().filter((t) => backOpen(t) > 0).sort(sortTx);
const owedSum = () => owedList().reduce((a, t) => a + backOpen(t), 0);
const splitShare = (t) => { const b = t.back; return b && b.who === 'split' && b.n > 1 ? Math.round(b.amt / (b.n - 1)) : 0; };
function backFix(t) { // 금액을 고쳤을 때 돌려받을 몫을 다시 맞춘다
  const b = t.back; if (!b) return;
  if (!SPENDS.has(t.t)) { delete t.back; return; }
  if (b.who === 'work') b.amt = t.amt; else b.amt = Math.max(0, t.amt - Math.min(t.amt, b.my || 0));
  b.got = Math.min(b.got || 0, b.amt); if (!b.amt) delete t.back;
}
function owedLog(text) { (S.owedLog ||= []).push({ at: Date.now(), d: today(), text }); S.owedLog = S.owedLog.slice(-6); }
// 받은 돈 한 건을 받을 돈에 묶는다. 남으면 남긴 채로
function backTake(t, amt, inTx) {
  const b = t.back; if (!b) return 0; const use = Math.min(backOpen(t), amt); if (use <= 0) return 0;
  b.got = (b.got || 0) + use; if (inTx) (b.by ||= []).push(inTx.id); t.updated = Date.now(); return use;
}
function backLink(inTx, list) { // 들어온 기록 하나로 여러 받을 돈을 닫는다
  let left = inTx.amt - inBack(inTx), used = 0;
  for (const t of list) { const u = backTake(t, left, inTx); left -= u; used += u; if (left <= 0) break; }
  if (used) { inTx.backIn = used >= inTx.amt ? true : (+inTx.backIn || 0) + used; if (inTx.status === 'inbox') confirmTx(inTx); inTx.updated = Date.now(); }
  return used;
}

/* 결제대행(PG) 이름: 진짜 가게가 아니라서 가게→카테고리로 배우지 않는다 */
const PG_RE = /나이스\s?(페이|정보통신|결제)|NICE\s?(PAY|PAYMENTS?)|^(주식회사\s*)?나이스$|^NICE$|이니시스|INICIS|토스페이먼츠|TOSS\s?PAYMENTS?|\bKCP\b|한국사이버결제|다날|DANAL|KSNET|케이에스넷|스마트로|SMARTRO|페이레터|PAYLETTER|갤럭시아\s?(머니트리|컴즈)|헥토파이낸셜|세틀뱅크|모빌리언스|엑심베이|EXIMBAY|PAYPAL|페이팔|^(카카오페이|네이버페이|NAVER\s?PAY|KAKAO\s?PAY|페이코|PAYCO|토스페이|삼성페이|스마일페이|SSG\s?PAY|L\.?PAY)$/i;
const isPG = (m) => !!m && PG_RE.test(String(m).trim()) && !/파크|인프라|주차|PARK/i.test(m);
const pgKey = (pg, amt) => merKey(pg).toUpperCase() + '|' + amt;
function learnCat(t) { // 가게 → 카테고리 규칙. 결제대행 이름·사람 이름 송금은 배우지 않음
  if (!t.merchant || !t.cat || t.t === 'xfer' || t.t === 'charge' || isPG(t.merchant)) return;
  S.mmap[merKey(t.merchant)] = t.cat; t.catEdited = true; if (t.iconK) iconLearn(t.iconK.sig, t.iconK.iss, t.cat);
}
function pgSet(t, name) { // 결제대행 기록에 진짜 가게를 붙인다. 같은 대행사·같은 금액은 다음부터 알아서
  const pg = t.pg || t.merchant; name = (name || '').trim(); if (!name) return;
  const c = guessCat(name, t.t); const catId = c === 'etc' || c === 'send' ? (t.cat !== 'unk' ? t.cat : 'etc') : c;
  (S.pgmap ||= {})[pgKey(pg, t.amt)] = { name, cat: catId };
  for (const x of S.txs) if (!x.deleted && (x === t || (x.pg === pg && x.amt === t.amt && isPG(x.merchant)))) { x.pg = pg; x.merchant = name; x.cat = catId; x.updated = Date.now(); }
}
const pgOpen = () => myTx().filter((t) => t.pg && isPG(t.merchant) && t.date >= addDays(today(), -30) && !(S.pgAsked || {})[t.id]).sort(sortTx);
function pgCands(t) { // 후보: 같은 대행사로 전에 알려 준 가게, 방금 물어본 결제, 같은 금액으로 자주 간 곳
  const out = [], add = (name, why) => { if (name && !isPG(name) && !out.some((o) => o.name === name)) out.push({ name, why }); };
  const pre = merKey(t.pg || t.merchant).toUpperCase() + '|';
  for (const [k, v] of Object.entries(S.pgmap || {})) if (k.startsWith(pre)) add(v.name, '전에 이 대행사로 결제');
  const W = S.payWait; if (W && W.date === t.date) { const P = GGBAdvisor.placeOf(W.place); if (P) add(P.label, '결제 전에 물어본 곳'); }
  const same = {}; for (const x of myTx()) if (x !== t && x.amt === t.amt && SPENDS.has(x.t) && x.merchant && !isPG(x.merchant)) same[x.merchant] = (same[x.merchant] || 0) + 1;
  for (const [n] of Object.entries(same).sort((a, b) => b[1] - a[1]).slice(0, 2)) add(n, '같은 금액');
  return out.slice(0, 3);
}
function sheetPg(id) {
  const t = S.txs.find((x) => x.id === id); if (!t) return; const C = pgCands(t);
  openSheet(`<h3 id="sheetTitle">어디였어요?</h3>
    <p class="pg-amt num">${won(t.amt)}</p><p class="small muted" style="margin:2px 0 14px">${esc(t.pg || t.merchant)} · ${md(t.date)}${t.time ? ' ' + esc(t.time) : ''} · 결제대행 이름이라 가게를 몰라요</p>
    ${C.length ? `<div class="list">${C.map((c) => `<button class="li" data-pgpick="${esc(c.name)}" data-pgid="${esc(t.id)}"><span class="t grow"><b>${esc(c.name)}</b></span><small class="muted">${esc(c.why)}</small></button>`).join('')}</div>` : ''}
    <div class="row" style="gap:8px;margin-top:12px"><input class="input grow" id="pgName" placeholder="가게 이름 (예: 필라테스)" maxlength="30" autocomplete="off"><button class="btn primary" data-act="pg-save" data-pgid="${esc(t.id)}">저장</button></div>
    <p class="small muted" style="margin-top:10px">같은 대행사·같은 금액이면 다음부터 알아서 이 가게로 적어요.</p>`);
}

/* 버저가 먼저: 화면을 그릴 때마다 가볍게 훑어 확실한 것만 조용히 처리(나머지는 확인할 거 카드) */
let SWEEP = '';
function owedSweep() {
  const sig = S.txs.length + ':' + (S.txs[S.txs.length - 1]?.updated || 0) + ':' + today(); if (sig === SWEEP) return; SWEEP = sig;
  let ch = false; const since = addDays(today(), -60);
  for (const t of S.txs) {
    if (t.deleted || t.partner || t.date < since) continue;
    // 결제대행: 이름을 따로 떼어 두고, 아는 조합이면 가게를 채움
    if (SPENDS.has(t.t) && !t.pg && isPG(t.merchant)) {
      t.pg = t.merchant; const hit = (S.pgmap || {})[pgKey(t.pg, t.amt)];
      if (hit) { t.merchant = hit.name; t.cat = hit.cat; } else if (!t.catEdited || S.mmap[merKey(t.merchant)] === t.cat) t.cat = 'unk';
      delete S.mmap[merKey(t.pg)]; t.updated = Date.now(); ch = true;
    }
    // 회사 돈으로 두 번 넘게 고른 가게의 새 자동 기록 → 회사 몫으로
    if (SPENDS.has(t.t) && !t.back && !t.backTouched && t.src !== 'manual' && t.source !== 'manual' && t.merchant && ((S.backmap || {})[merKey(t.merchant)] || 0) >= 2 && t.date >= addDays(today(), -7)) {
      t.back = { who: 'work', amt: t.amt, got: 0, auto: true }; t.forUs = false; t.backTouched = true; t.updated = Date.now(); ch = true; owedLog(`${t.merchant} ${won(t.amt)}을 회사 몫으로 뒀어요`);
    }
  }
  // 받을 돈이 열려 있을 때: 확실한 입금은 알아서 닫는다
  const open = owedList();
  if (open.length) for (const m of backMatches(open)) if (m.sure) { const u = backLink(m.inTx, m.list); if (u) { ch = true; owedLog(`${m.inTx.merchant || '입금'} ${won(u)}으로 ${m.label} 받을 돈을 닫았어요`); } }
  if (ch) save();
}
const freeIns = (from) => S.txs.filter((t) => !t.deleted && !t.partner && t.t === 'in' && (t.status === 'confirmed' || t.status === 'inbox') && t.date >= from && t.cat !== 'salary' && t.backIn === undefined && t.cat !== 'workin' && !(S.backNo || {})[t.id]);
// 열린 받을 돈과 들어온 돈 맞춰 보기. sure = 묻지 않고 닫아도 되는 것
function backMatches(open) {
  const out = [], used = new Set();
  const work = open.filter((t) => t.back.who === 'work'), split = open.filter((t) => t.back.who === 'split');
  for (const s of split) { // 엔빵: 한 사람 몫과 같은 금액이 2주 안에 들어오면 확실
    const share = splitShare(s), left = backOpen(s); let room = left;
    for (const i of freeIns(s.date).sort((a, b) => a.date.localeCompare(b.date))) {
      if (used.has(i.id) || room <= 0 || i.date > addDays(s.date, 30)) continue;
      const named = (s.back.names || []).some((n) => n && (i.merchant || '').includes(n));
      const exact = Math.abs(i.amt - share) <= 10 || i.amt === left;
      if (!exact && !(named && i.amt <= room)) continue;
      used.add(i.id); room -= i.amt; out.push({ inTx: i, list: [s], label: s.merchant || '엔빵', sure: exact && (named || i.date <= addDays(s.date, 14)) });
    }
  }
  if (work.length) { // 회사: 한 건 금액이거나 여러 건 합이 딱 맞을 때
    const from = work.reduce((a, t) => (t.date < a ? t.date : a), today());
    for (const i of freeIns(from)) {
      if (used.has(i.id)) continue;
      const cand = work.filter((t) => t.date <= i.date && backOpen(t) > 0); if (!cand.length) continue;
      const list = subsetSum(cand.slice(0, 12), i.amt); if (!list) continue;
      used.add(i.id); out.push({ inTx: i, list, label: '회사', sure: !!(S.backFrom || {})[merKey(i.merchant)] });
    }
  }
  return out;
}
function subsetSum(arr, target) { // 12건까지만: 합이 target과 딱 맞는 묶음(전체 → 한 건 → 조합 순)
  const v = arr.map(backOpen), all = v.reduce((a, b) => a + b, 0);
  if (all === target) return arr; const one = arr.find((t, i) => v[i] === target); if (one) return [one];
  for (let m = 1; m < 1 << arr.length; m++) { let s = 0; for (let i = 0; i < arr.length; i++) if (m & (1 << i)) s += v[i]; if (s === target) return arr.filter((_, i) => m & (1 << i)); }
  return null;
}
// 미리 안 눌렀어도: 큰 결제 뒤 사흘 안에 같은 금액 입금이 몰리면 엔빵으로 짐작
function splitGuesses() {
  const T = today(), out = [], used = new Set();
  for (const t of myTx().filter((x) => x.t === 'spend' && !x.back && x.amt >= 20000 && x.date >= addDays(T, -14) && !(S.splitAsked || {})[x.id] && !x.installment).sort(sortTx)) {
    const ins = freeIns(t.date).filter((i) => i.date <= addDays(t.date, 3) && !used.has(i.id) && i.amt >= 3000 && i.amt <= t.amt * 0.55 && (i.date > t.date || !i.time || !t.time || i.time >= t.time));
    const by = {}; for (const i of ins) (by[i.amt] ||= []).push(i);
    let best = null;
    for (const [a, L] of Object.entries(by)) { const amt = +a, n = Math.round(t.amt / amt); if (n < 2 || n > 12 || L.length > n - 1) continue;
      const fit = Math.abs(t.amt - amt * n) <= Math.max(100 * n, t.amt * 0.03); if (!fit) continue;
      if (L.length >= 2 || (L.length === 1 && n === 2)) if (!best || L.length > best.ins.length) best = { amt, n, ins: L }; }
    if (best) { best.ins.forEach((i) => used.add(i.id)); out.push({ kind: 'splitq', id: t.id, n: best.n, share: best.amt, ins: best.ins.map((i) => i.id) }); }
  }
  return out.slice(0, 2);
}
// 반대 경우: 친구가 내고 내가 내 몫을 보낸 송금 → 그냥 '송금'으로 묻히지 않게 하루 한 장만
function sentShareAsk() {
  const T = today(); if (S.sentDay === T) return [];
  const t = myTx().find((x) => x.t === 'out' && x.cat === 'send' && x.amt >= 5000 && x.amt <= 150000 && x.date >= addDays(T, -5) && !x.back && !(S.sentAsked || {})[x.id] && /^[가-힣]{2,4}$/.test((x.merchant || '').trim()) && !x.recurId);
  return t ? [{ kind: 'sentq', id: t.id }] : [];
}
function owedAsks() {
  const out = [], open = owedList();
  for (const m of backMatches(open)) if (!m.sure) out.push({ kind: 'backin', id: m.inTx.id, ids: m.list.map((t) => t.id), label: m.label });
  out.push(...splitGuesses());
  for (const t of pgOpen().filter(laterCap('pgq', 2))) out.push({ kind: 'pgq', id: t.id });
  out.push(...sentShareAsk());
  // 오래 열린 회사 몫은 딱 한 번만 짚는다
  const old = open.filter((t) => t.back.who === 'work' && t.date <= addDays(today(), -21) && !t.back.nudged);
  if (old.length) out.push({ kind: 'owedold', ids: old.map((t) => t.id) });
  return out;
}
function owedCard(it) {
  const tx = (id) => S.txs.find((x) => x.id === id);
  if (it.kind === 'splitq') { const t = tx(it.id), ins = it.ins.map(tx).filter(Boolean); if (!t || t.back || !ins.length) return null;
    const who = ins.map((i) => i.merchant).filter(Boolean).slice(0, 3).join('·');
    return { amt: t.amt.toLocaleString('ko-KR'), name: `${t.merchant || '이 결제'}, 엔빵이었나요?`, sub: `뒤로 ${won(it.share)}씩 ${ins.length}번 들어왔어요${who ? ` (${who})` : ''}`, why: `맞으면 내 몫 ${won(t.amt - it.share * (it.n - 1))}만 쓴 돈으로 두고, 들어온 돈은 수입에서 뺄게요`, yes: `맞아요, ${it.n}명`, no: '아니에요' }; }
  if (it.kind === 'backin') { const i = tx(it.id), L = it.ids.map(tx).filter((t) => t && backOpen(t) > 0); if (!i || !L.length || i.backIn !== undefined) return null;
    return { amt: '+' + i.amt.toLocaleString('ko-KR'), name: `${i.merchant || '입금'} · 돌려받은 돈 같아요`, sub: `${md(i.date)} · ${L.slice(0, 3).map((t) => `${t.merchant || cat(t.cat).name} ${t.amt.toLocaleString('ko-KR')}`).join(' + ')}${L.length > 3 ? ` 외 ${L.length - 3}건` : ''}`, why: `${it.label === '회사' ? '대신 낸' : '나눠 낸'} ${L.length}건${L.length > 1 ? ' 합계' : ''}와 딱 맞아요. 닫으면 이 입금은 수입이 아니라 돌려받은 돈이 돼요`, yes: L.length > 1 ? `${L.length}건 닫기` : '닫기', no: '다른 돈이에요' }; }
  if (it.kind === 'pgq') { const t = tx(it.id); if (!t || !isPG(t.merchant)) return null;
    return { amt: t.amt.toLocaleString('ko-KR'), name: `${t.merchant}, 어디였어요?`, sub: `${md(t.date)}${t.time ? ' ' + t.time : ''} · ${acc(t.acc)?.name || ''}`, why: '결제대행 이름이라 가게를 몰라요. 알려 주면 같은 금액은 다음부터 알아서 적어요', yes: '알려 줄게요', no: '몰라요' }; }
  if (it.kind === 'sentq') { const t = tx(it.id); if (!t || t.cat !== 'send') return null;
    return { amt: t.amt.toLocaleString('ko-KR'), name: `${t.merchant}님에게 보낸 돈`, sub: `${md(t.date)}${t.time ? ' ' + t.time : ''} · 송금`, why: '모임에서 내 몫을 보낸 거면 모임비로 적을게요. 통계에서 송금에 묻히지 않아요', yes: '내 몫 보낸 거예요', no: '그냥 송금' }; }
  if (it.kind === 'owedold') { const L = it.ids.map(tx).filter((t) => t && backOpen(t) > 0); if (!L.length) return null; const w = Math.floor(diffDays(L.reduce((a, t) => (t.date < a ? t.date : a), today()), today()) / 7);
    return { amt: L.reduce((a, t) => a + backOpen(t), 0).toLocaleString('ko-KR'), name: `회사에서 받을 돈, ${w}주째예요`, sub: L.slice(0, 3).map((t) => t.merchant || cat(t.cat).name).join(' · '), why: '경비 청구했어요? 이 카드는 한 번만 물어요', yes: '받았어요', no: '아직이에요' }; }
  return null;
}
// 덱에서 답했을 때. true를 돌려주면 덱을 닫고 다른 시트로 넘어간 것
function owedAct(it, yes) {
  const tx = (id) => S.txs.find((x) => x.id === id);
  if (it.kind === 'splitq') { const t = tx(it.id); if (!t) return;
    if (!yes) { (S.splitAsked ||= {})[t.id] = 1; save(false); return; }
    const my = Math.max(0, t.amt - it.share * (it.n - 1)), ins = it.ins.map(tx).filter(Boolean);
    t.back = { who: 'split', n: it.n, my, amt: t.amt - my, got: 0, names: ins.map((i) => (i.merchant || '').trim()).filter((n) => /^[가-힣]{2,4}$/.test(n)) };
    if (t.cat === 'etc' || t.cat === 'unk') t.cat = 'club';
    for (const i of ins) backLink(i, [t]); t.backTouched = true; t.updated = Date.now(); save(); return; }
  if (it.kind === 'backin') { const i = tx(it.id); if (!i) return;
    if (!yes) { (S.backNo ||= {})[i.id] = 1; save(false); return; }
    backLink(i, it.ids.map(tx).filter(Boolean)); if (it.label === '회사' && i.merchant) (S.backFrom ||= {})[merKey(i.merchant)] = 1; save(); return; }
  if (it.kind === 'pgq') { const t = tx(it.id); (S.pgAsked ||= {})[it.id] = 1; save(false); if (yes && t) { closeSheet(); setTimeout(() => sheetPg(t.id), 250); return true; } return; }
  if (it.kind === 'sentq') { const t = tx(it.id); (S.sentAsked ||= {})[it.id] = 1; S.sentDay = today(); if (yes && t) { t.cat = 'club'; t.catEdited = true; t.updated = Date.now(); save(); } else save(false); return; }
  if (it.kind === 'owedold') { for (const id of it.ids) { const t = tx(id); if (t && t.back) t.back.nudged = true; } save(false); if (yes) { closeSheet(); setTimeout(() => sheetOwedClose('work'), 250); return true; } }
}

/* 받을 돈: 장부 한 줄 → 시트 */
function owedRow() {
  if (UI.lscope === 'us') return ''; const L = owedList(); if (!L.length) return '';
  const w = L.filter((t) => t.back.who === 'work').length, s = L.filter((t) => t.back.who === 'split');
  const ppl = s.reduce((a, t) => a + Math.max(1, Math.round(backOpen(t) / Math.max(1, splitShare(t)))), 0);
  return `<button class="owe" data-act="owed">${ic('in')}<span class="tn"><b>받을 돈</b><small>${[w ? `회사 ${w}건` : '', ppl ? `친구 ${ppl}명` : ''].filter(Boolean).join(' · ')}</small></span><em class="num">${wonMs(owedSum())}</em>${ic('right', 's')}</button>`;
}
/* 쓴 돈 계산 바로잡음(v121) 알림: 무엇이 빠졌는지 보여 주고, 한 번 보면 '버저가 해 둔 일'에서 사라짐 */
function sheetFlowLog() {
  const fl = S.flowLog || { n: 0, amt: 0, why: {} }; fl.seen = true; save(false);
  const W = { 'card-bill': '카드값(카드로 쓴 건 이미 하나씩 적혀 있어요)', atm: 'ATM·현금 인출(현금 지갑으로 옮김)', own: '내 이름으로 보낸 돈(내 다른 계좌로)', 'own-in': '내 이름으로 들어온 돈', save: '적금·예금·투자로 보낸 돈(모은 돈)', 'save-acc': '적금 계좌로 보낸 돈(모은 돈)', mature: '적금·예금 만기로 돌아온 돈(수입 아님)' };
  const list = myTx().filter((t) => t.flowWhy && W[t.flowWhy]).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 30);
  openSheet(`<h3 id="sheetTitle">쓴 돈 계산을 바로잡았어요</h3>
    <p class="small muted" style="margin:-4px 0 12px">예전 기록 ${fl.n}건, ${won(fl.amt)}이 쓴 돈이나 수입에 잘못 들어가 있었어요. 기록은 그대로 두고 셈에서만 뺐어요.</p>
    <div class="list">${Object.entries(fl.why || {}).map(([k, n]) => `<div class="li"><span class="t">${esc(W[k] || k)}</span><b class="num">${n}건</b></div>`).join('')}</div>
    ${list.length ? `<h2 class="sec" style="margin-top:14px"><span>바뀐 기록</span></h2><div class="grp">${list.map(txRow).join('')}</div>` : ''}
    <p class="small muted" style="margin-top:12px">잘못 뺀 게 있으면 그 기록을 눌러 종류(지출·이체)나 칸을 고쳐 주세요. 고친 건 다시 안 바꿔요.</p>`);
  render();
}
function sheetOwed() {
  const L = owedList(), work = L.filter((t) => t.back.who === 'work'), split = L.filter((t) => t.back.who === 'split');
  const done = myTx().filter((t) => t.back && !t.back.lost && backOpen(t) === 0 && t.date >= addDays(today(), -30)).sort(sortTx).slice(0, 5);
  const row = (t) => { const b = t.back, n = b.who === 'split' ? Math.max(1, (b.n || 2) - 1) : 0, sh = splitShare(t) || 1, gotN = n ? Math.min(n, Math.round((b.got || 0) / sh)) : 0;
    return `<button class="li owe-li" data-owed="${esc(t.id)}"><span class="tile">${ic(b.who === 'work' ? 'laptop' : 'b_us')}</span><span class="t grow"><b>${esc(t.merchant || cat(t.cat).name)}</b><small>${md(t.date)} · ${b.who === 'work' ? '회사' : `${gotN}/${n} 받음`}</small>${n ? `<span class="pips">${Array.from({ length: Math.min(n, 11) }, (_, i) => `<i${i < gotN ? ' class="f"' : ''}></i>`).join('')}</span>` : ''}</span><b class="num">${won(backOpen(t))}</b>${ic('right', 's')}</button>`; };
  openSheet(`<h3 id="sheetTitle">받을 돈 <span class="num" style="color:var(--t3);font-size:16px">${won(owedSum())}</span></h3>
    ${!L.length ? '<div class="empty"><b>받을 돈이 없어요</b>회사 돈을 대신 냈거나 나눠 낸 기록에서 누구 몫을 고르면 여기 모여요.</div>' : ''}
    ${work.length ? `<h2 class="sec"><span>회사</span>${work.length > 1 ? `<button class="lk" data-owed="work">한 번에 닫기 · ${won(work.reduce((a, t) => a + backOpen(t), 0))}</button>` : ''}</h2><div class="list">${work.map(row).join('')}</div>` : ''}
    ${split.length ? `<h2 class="sec"><span>나눠 낸 것</span></h2><div class="list">${split.map(row).join('')}</div>` : ''}
    ${done.length ? `<h2 class="sec"><span>최근에 닫힌 것</span></h2><div class="list">${done.map((t) => `<button class="li owe-li" data-tx="${esc(t.id)}"><span class="tile">${ic('check')}</span><span class="t grow"><b>${esc(t.merchant || cat(t.cat).name)}</b><small>${md(t.date)} · ${t.back.who === 'work' ? '회사' : '나눠 냄'}</small></span><span class="num muted">${won(backAmt(t))}</span></button>`).join('')}</div>` : ''}`);
}
function owedTargets(key) { return key === 'work' ? owedList().filter((t) => t.back.who === 'work') : owedList().filter((t) => t.id === key); }
function sheetOwedClose(key) {
  const L = owedTargets(key); if (!L.length) { sheetOwed(); return; }
  const sum = L.reduce((a, t) => a + backOpen(t), 0), split = L[0].back.who === 'split';
  UI.owedKey = key;
  const opt = (k, i, t, s) => `<button class="li" data-owedhow="${k}"><span class="tile">${ic(i)}</span><span class="t grow"><b>${t}</b><small>${s}</small></span>${ic('right', 's')}</button>`;
  openSheet(`<div class="st-h"><button data-act="owed" aria-label="받을 돈으로">${ic('left', 's')}</button><h3 id="sheetTitle">${esc(key === 'work' ? '회사' : L[0].merchant || '받을 돈')} ${won(sum)}</h3><span style="width:40px"></span></div>
    <p class="small muted" style="margin:0 0 6px">${L.slice(0, 4).map((t) => `${md(t.date)} ${esc(t.merchant || cat(t.cat).name)}`).join(' · ')}${L.length > 4 ? ` 외 ${L.length - 4}건` : ''}</p>
    <div class="list">${opt('in', 'in', '따로 들어왔어요', '들어온 기록을 골라요')}${split ? '' : opt('pay', 'down', '월급에 같이 들어왔어요', `월급에서 ${won(sum)}을 떼어 돌려받은 돈으로`)}${opt('done', 'cash', split ? '현금으로 받았어요' : '현금·법인카드로 정리', '그냥 닫아요')}${opt('lost', 'x', '못 받아요', '내 돈으로 돌려요 (쓴 돈에 다시 들어가요)')}</div>
    ${L.length === 1 ? `<button class="btn block" style="margin-top:12px" data-tx="${esc(L[0].id)}">기록 고치기</button>` : ''}`);
}
function sheetOwedPick(key) {
  const L = owedTargets(key), from = L.reduce((a, t) => (t.date < a ? t.date : a), today());
  const ins = S.txs.filter((t) => !t.deleted && !t.partner && t.t === 'in' && t.date >= from && t.backIn !== true && (t.status === 'confirmed' || t.status === 'inbox')).sort(sortTx).slice(0, 30);
  openSheet(`<div class="st-h"><button data-owed="${esc(key)}" aria-label="뒤로">${ic('left', 's')}</button><h3 id="sheetTitle">어느 입금이에요?</h3><span style="width:40px"></span></div>
    ${ins.length ? `<div class="list">${ins.map((t) => `<button class="li" data-owedin="${esc(t.id)}"><span class="tile">${ic('in')}</span><span class="t grow"><b>${esc(t.merchant || cat(t.cat).name)}</b><small>${md(t.date)} · ${esc(acc(t.acc)?.name || '')}</small></span><b class="num">+${won(t.amt)}</b></button>`).join('')}</div>` : '<div class="empty"><b>그 뒤로 들어온 기록이 없어요</b>입금 알림이 오면 제가 먼저 물어볼게요.</div>'}`);
}
function owedHow(how, inId) {
  const key = UI.owedKey, L = owedTargets(key); if (!L.length) { closeSheet(); return; }
  const sum = L.reduce((a, t) => a + backOpen(t), 0), snap = JSON.stringify(S.txs);
  const undo = () => { S.txs = JSON.parse(snap); SWEEP = 'x'; save(); render(); };
  if (how === 'in' && !inId) { sheetOwedPick(key); return; }
  if (how === 'in') { const i = S.txs.find((x) => x.id === inId); if (!i) return; const u = backLink(i, L); if (key === 'work' && i.merchant) (S.backFrom ||= {})[merKey(i.merchant)] = 1; save(); closeSheet(); render(); toast(u ? `${won(u)} 받은 걸로 닫았어요` : '맞는 금액이 없어요', undo); return; }
  if (how === 'pay') { const sal = S.txs.filter((t) => !t.deleted && t.t === 'in' && t.cat === 'salary' && t.status === 'confirmed' && t.date >= L[0].date).sort(sortTx)[0] || S.txs.filter((t) => !t.deleted && t.t === 'in' && t.cat === 'salary' && t.status === 'confirmed').sort(sortTx)[0];
    if (sal) { sal.backIn = Math.min(sal.amt, (+sal.backIn || 0) + sum); sal.updated = Date.now(); } for (const t of L) backTake(t, backOpen(t), sal); save(); closeSheet(); render(); toast(sal ? `${md(sal.date)} 월급에서 ${won(sum)}을 돌려받은 돈으로 뒀어요` : '닫았어요', undo); return; }
  if (how === 'done') { for (const t of L) backTake(t, backOpen(t)); save(); closeSheet(); render(); toast(`${won(sum)} 닫았어요`, undo); return; }
  if (how === 'lost') { for (const t of L) { if (t.back.got) { t.back.amt = t.back.got; if (t.back.who === 'split') t.back.my = t.amt - t.back.amt; } else t.back.lost = true; t.updated = Date.now(); } save(); closeSheet(); render(); toast(`${won(sum)}은 내가 쓴 돈으로 돌렸어요`, undo); }
}

/* 기록 시트 조각: 무엇(버저 짐작 + 자주 쓰는 칸 + 다른 칸) · 누구 몫 */
function catWhy(t) {
  if (!t.merchant) return ''; const k = merKey(t.merchant);
  if (isPG(t.merchant)) return '결제대행 이름이에요. 위에 진짜 가게를 적어 주세요';
  if (S.mmap[k] === t.cat) return `${t.merchant}${josa(t.merchant, '은', '는')} 늘 ${cat(t.cat).name}${josa(cat(t.cat).name, '이었어요', '였어요')}`;
  if (KEYWORDS.some(([c, re]) => c === t.cat && re.test(t.merchant))) return '가게 이름으로 짐작했어요';
  if (S.aicat?.[k]?.c === t.cat) return '버저가 짐작했어요';
  return '';
}
function quickCats(kind) { // 자주 쓰는 4칸. 순서는 카테고리 순서 그대로라 자리가 안 바뀐다
  const all = pickCats(kind); if (kind === 'in') return all.slice(0, 4);
  const use = {}; for (const x of S.txs) if (!x.deleted) use[catAlive(x.cat)] = (use[catAlive(x.cat)] || 0) + 1;
  const top = new Set([...all].sort((a, b) => (use[b.id] || 0) - (use[a.id] || 0)).slice(0, 4).map((c) => c.id));
  return all.filter((c) => top.has(c.id));
}
function catFieldHTML(t, kind) {
  const why = catWhy(t), Q = quickCats(kind);
  return `<div id="fCats"><div class="cquick">${Q.map((q) => `<button data-cat="${q.id}" aria-pressed="${t.cat === q.id}">${hueTile(q.id)}<small>${esc(q.name.split('·')[0])}</small></button>`).join('')}<button data-act="cat-grid"><span class="tile">${ic('dots')}</span><small>다른 칸</small></button></div>${why && !/짐작/.test(why) ? `<p class="small muted" style="margin:8px 2px 0">${esc(why)}</p>` : ''}</div>`;
}
function whoFieldHTML(t) {
  if (!SPENDS.has(t.t)) return couple() ? `<div class="row card" style="padding:12px 14px"><span class="grow"><b style="display:block;font-size:15px">${usName()} 돈이에요</b><span class="small muted">함께 쓰는 돈이면 켜요. 끄면 내 용돈이에요.</span></span><button class="switch" role="switch" id="fUs" aria-checked="${!!t.forUs}" aria-label="${usName()} 돈"></button></div>` : '';
  const b = t.back && !t.back.lost ? t.back : null, sel = b ? b.who : t.forUs ? 'us' : 'me';
  const O = [...(couple() ? [['us', usName(), '함께']] : []), ['me', couple() ? '내 용돈' : '내 돈', '나'], ['work', '회사', '돌려받음'], ['split', '나눠 냄', '엔빵']];
  const my = b && b.who === 'split' ? Math.max(0, t.amt - b.amt) : 0;
  const note = !b ? '' : b.who === 'work' ? `<p class="who-note"><b class="num">${won(t.amt || 0)}</b> 받을 돈으로 둘게요. 쓴 돈·예산·통계에선 빠지고, 회사에서 들어오면 제가 닫을게요.</p>`
    : `<button class="who-note" data-act="split-open"><b>${b.n}명 · 내 몫 <span class="num">${won(my)}</span></b> · 받을 돈 <span class="num">${won(b.amt)}</span>${b.got ? ` 중 ${won(b.got)} 받음` : ''}${couple() ? ` · 내 몫은 ${t.forUs ? usName() + ' 돈' : '내 용돈'}` : ''} ${ic('right', 's')}</button>`;
  return `<div><div class="who4" style="grid-template-columns:repeat(${O.length},1fr)">${O.map(([k, l, s]) => `<button data-who="${k}" aria-pressed="${sel === k}">${esc(l)}<small>${s}</small></button>`).join('')}</div>${note}</div>`;
}
// 나눠 냄: 사람 수만 고르면 끝. 내 몫은 숫자로 바꿀 수 있고, 이름은 몰라도 된다
function sheetSplit() {
  readTxSafe(); const t = F, b = t.back && t.back.who === 'split' ? t.back : null;
  UI.split ||= { n: b ? b.n : 2, my: b ? b.my : null, names: b ? [...(b.names || [])] : [] };
  const sp = UI.split, n = sp.n, my = sp.my == null ? Math.ceil(t.amt / n / 100) * 100 : Math.min(t.amt, sp.my), rest = Math.max(0, t.amt - my);
  const known = [...new Set(S.txs.flatMap((x) => x.back?.names || []))].filter((x) => !sp.names.includes(x)).slice(0, 6);
  openSheet(`<div class="st-h"><button data-act="split-back" aria-label="기록으로">${ic('left', 's')}</button><h3 id="sheetTitle">나눠 냄</h3><span style="width:40px"></span></div>
    <p class="pg-amt num">${won(t.amt)}</p><p class="small muted" style="margin:2px 0 0">${esc(t.merchant || '')}</p>
    <div class="field"><span>몇 명이서 <small class="muted">나 포함</small></span><div class="stepn">${[2, 3, 4, 5, 6].map((k) => `<button data-splitn="${k}" aria-pressed="${n === k}">${k}</button>`).join('')}<button data-splitn="more" aria-pressed="${n > 6}">${n > 6 ? n : '7+'}</button></div></div>
    <div class="sbar2"><i style="width:${t.amt ? Math.round((my / t.amt) * 100) : 0}%"></i></div>
    <div class="sleg"><label>내 몫 <input id="splitMy" class="num" inputmode="numeric" value="${my.toLocaleString()}" aria-label="내 몫"></label><span>받을 돈 <b class="num">${won(rest)}</b> · ${n - 1}명</span></div>
    <div class="field"><span>누구한테 받나요 <small class="muted">몰라도 돼요</small></span><div class="chips">${sp.names.map((x) => `<button class="chip" data-splitname="${esc(x)}" aria-pressed="true">${esc(x)}</button>`).join('')}${known.map((x) => `<button class="chip" data-splitname="${esc(x)}" aria-pressed="false">${esc(x)}</button>`).join('')}<input class="input" id="splitName" placeholder="+ 이름" maxlength="8" style="width:96px;min-height:38px"></div></div>
    <p class="small muted">${won(n > 1 ? Math.round(rest / (n - 1)) : 0)}씩 들어오면 제가 하나씩 지울게요. 이름을 몰라도 같은 금액이면 알아봐요.</p>
    <div class="sticky-act"><button class="btn primary block" data-act="split-ok">내 몫 ${won(my)}만 쓴 돈으로</button></div>`);
  $('#splitMy')?.addEventListener('change', (e) => { UI.split.my = Math.min(F.amt, parseInt(e.target.value.replace(/[^\d]/g, ''), 10) || 0); sheetSplit(); });
  $('#splitName')?.addEventListener('change', (e) => { const v = e.target.value.trim(); if (v && !UI.split.names.includes(v)) UI.split.names.push(v); sheetSplit(); });
}
function readTxSafe() { if ($('#fAmt')) readTx(); }
function splitOk() {
  const sp = UI.split, n = sp.n, my = sp.my == null ? Math.ceil(F.amt / n / 100) * 100 : Math.min(F.amt, sp.my), old = F.back && F.back.who === 'split' ? F.back : null;
  if (F.amt - my <= 0) delete F.back; else F.back = { who: 'split', n, my, amt: F.amt - my, got: Math.min(old?.got || 0, F.amt - my), names: sp.names.slice(0, n - 1), ...(old?.by ? { by: old.by } : {}) };
  F.backTouched = true; if (F.cat === 'etc' || F.cat === 'unk') F.cat = 'club'; UI.split = null; drawTxSheet();
}

/* 다른 칸: 큰 칸별 아이콘 격자 + 찾기 + 바로 만들기 */
function catHint(name) { for (const [re, g, i] of CAT_HINT) if (re.test(name)) return { grp: g, ic: i }; return { grp: 'life', ic: 'tag' }; }
function catMake(name, kind, grp, icn) {
  const h = catHint(name), at = S.cats.findIndex((c) => c.id === (kind === 'in' ? 'inetc' : 'etc'));
  const c = { id: 'c_' + uid().slice(0, 8), name, kind, color: CAT_COLORS[S.cats.length % CAT_COLORS.length], share: 'full', budget: 0, mine: true, grp: grp || h.grp, ic: icn || h.ic };
  S.cats.splice(at < 0 ? S.cats.length : at, 0, c); save(false); return c;
}
function catGridHTML(q, kind) {
  const L = pickCats(kind).filter((c) => !q || c.name.includes(q));
  const make = q && !S.cats.some((c) => c.name === q && c.kind === kind && !c.into) ? `<button class="cmake" data-act="cat-make">${ic('plus', 's')}<b>'${esc(q)}' 새로 만들기</b><small>${esc(bigName(catHint(q).grp))}</small></button>` : '';
  const grid = (arr) => `<div class="cgrid">${arr.map((c) => `<button data-cat="${c.id}" aria-pressed="${F.cat === c.id}">${hueTile(c.id)}<small>${esc(c.name.split('·')[0])}</small></button>`).join('')}</div>`;
  if (kind === 'in' || q) return make + (L.length ? grid(L) : make ? '' : '<p class="small muted" style="margin:14px 2px">찾는 칸이 없어요</p>');
  return BIG.map(([g, l]) => { const arr = L.filter((c) => grpOf(c.id) === g); return arr.length ? `<p class="cgh">${l}</p>${grid(arr)}` : ''; }).join('');
}
function sheetCatGrid() {
  readTxSafe(); const kind = F.t === 'in' || F.t === 'refund' ? 'in' : 'out'; UI.cq = '';
  openSheet(`<div class="st-h"><button data-act="cats-back" aria-label="기록으로">${ic('left', 's')}</button><h3 id="sheetTitle">무엇에 썼나요</h3><button data-act="cats" aria-label="카테고리 고치기">${ic('pencil', 's')}</button></div>
    <label class="csrch">${ic('search', 's')}<input id="catQ" placeholder="찾거나 새 이름 적기" maxlength="12" autocomplete="off" aria-label="카테고리 찾기"></label><div id="catGrid">${catGridHTML('', kind)}</div>`);
  $('#catQ')?.addEventListener('input', (e) => { UI.cq = e.target.value.trim(); $('#catGrid').innerHTML = catGridHTML(UI.cq, kind); });
}
// 고친 뒤: 같은 가게 지난 기록도 같이 바꿀지 한 번만 묻는다
function catPastAsk(t, from) {
  if (!t.merchant || isPG(t.merchant) || from === t.cat) return false; const k = merKey(t.merchant);
  const L = S.txs.filter((x) => x.id !== t.id && !x.deleted && !x.partner && x.merchant && merKey(x.merchant) === k && x.cat === from && x.t === t.t);
  if (!L.length) return false; UI.past = { ids: L.map((x) => x.id), to: t.cat, from };
  openSheet(`<p class="pg-amt num">${won(t.amt)}</p><p class="muted" style="margin:4px 0 14px">${esc(t.merchant)} · ${esc(cat(from).name)}에서 <b style="color:var(--t1)">${esc(cat(t.cat).name)}</b>${josa(cat(t.cat).name, '으로', '로')} 바꿨어요</p>
    <p class="who-note"><b>${esc(t.merchant)} 지난 기록 ${L.length}건</b>도 ${esc(cat(t.cat).name)}${josa(cat(t.cat).name, '으로', '로')} 바꿀까요? 앞으로 ${esc(t.merchant)}${josa(t.merchant, '은', '는')} ${esc(cat(t.cat).name)}${josa(cat(t.cat).name, '으로', '로')} 적을게요.</p>
    <div class="sticky-act" style="display:grid;grid-template-columns:1fr 2fr;gap:8px"><button class="btn" data-act="past-no">이것만</button><button class="btn primary" data-act="past-yes">${L.length}건 다 바꾸기</button></div>`);
  return true;
}

/* 카테고리 편집: 큰 칸별 목록(이번 달 금액·건수) → 한 칸 시트(이름·아이콘·큰 칸·합치기·숨기기) */
function sheetCats(kind = 'out') {
  const ym = ymOf(today()), sum = {}, cnt = {};
  for (const t of myTx()) { const k = catAlive(t.cat); cnt[k] = (cnt[k] || 0) + 1; if (ymOf(t.date) === ym) sum[k] = (sum[k] || 0) + (kind === 'in' ? (t.t === 'in' ? t.amt - inBack(t) : 0) : spendVal(t)); }
  const L = S.cats.filter((c) => c.kind === kind && !c.sys && !c.into);
  const row = (c) => `<button class="li catrow${c.off ? ' off' : ''}" data-catedit="${c.id}">${hueTile(c.id)}<span class="t grow"><b>${esc(c.name)}</b><small>${c.off ? '고를 때 안 보여요 · ' : ''}${cnt[c.id] || 0}건</small></span><b class="num">${sum[c.id] > 0 ? wonMs(sum[c.id]) : ''}</b>${ic('right', 's')}</button>`;
  const body = kind === 'in' ? `<div class="list">${L.map(row).join('')}</div>`
    : BIG.map(([g, l]) => { const arr = L.filter((c) => grpOf(c.id) === g); if (!arr.length) return ''; const s = arr.reduce((a, c) => a + Math.max(0, sum[c.id] || 0), 0); return `<h2 class="sec"><span>${l}</span><span class="num">${s ? '이번 달 ' + wonMs(s) : ''}</span></h2><div class="list">${arr.map(row).join('')}</div>`; }).join('');
  openSheet(`<h3 id="sheetTitle">카테고리</h3>
    <div class="seg" role="group" aria-label="종류">${[['out', '쓴 돈'], ['in', '들어온 돈']].map(([k, l]) => `<button data-catk="${k}" aria-pressed="${k === kind}">${l}</button>`).join('')}</div>
    ${body}
    <div class="row" style="gap:8px;margin-top:14px"><input class="input grow" id="catNew" placeholder="새 카테고리 (예: 반려동물)" maxlength="12"><button class="btn primary" data-act="cat-add" data-kind="${kind}">만들기</button></div>
    ${UI.catsBack ? `<div class="sticky-act"><button class="btn primary block" data-act="cats-back">기록으로 돌아가기</button></div>` : ''}`);
}
function sheetCat(id, mode) {
  const c = S.cats.find((x) => x.id === id); if (!c) { sheetCats(); return; }
  const n = myTx().filter((t) => catAlive(t.cat) === id).length, rules = Object.values(S.mmap).filter((v) => v === id).length;
  const head = `<div class="st-h"><button data-catk="${c.kind}" aria-label="카테고리 목록으로">${ic('left', 's')}</button><h3 id="sheetTitle">${esc(c.name)}</h3><span style="width:40px"></span></div>`;
  if (mode === 'merge') { const T = S.cats.filter((x) => x.kind === c.kind && x.id !== id && !x.sys && !x.into && !x.off);
    openSheet(`${head}<p class="muted" style="margin:0 0 10px">${esc(c.name)} ${n}건을 어느 칸으로 옮길까요? 옮기면 ${esc(c.name)} 칸은 없어져요.</p><div class="cgrid">${T.map((x) => `<button data-catinto="${x.id}" data-catfrom="${id}">${hueTile(x.id)}<small>${esc(x.name.split('·')[0])}</small></button>`).join('')}</div>`); return; }
  openSheet(`${head}
    <div class="row" style="gap:10px;margin-bottom:6px">${hueTile(id, ';width:52px;height:52px')}<input class="input grow" data-catname="${id}" value="${esc(c.name)}" maxlength="12" aria-label="이름"></div>
    <p class="small muted" style="margin:0 2px 4px">기록 ${n}건${rules ? ` · 가게 규칙 ${rules}개` : ''}</p>
    <div class="field"><span>아이콘</span><div class="icgrid">${CAT_ICONS.map((i) => `<button data-catic="${i}" data-catid="${id}" aria-pressed="${catIc(id) === i}" aria-label="아이콘">${ic(i)}</button>`).join('')}</div></div>
    ${c.kind === 'out' ? `<div class="field"><span>큰 칸</span><div class="chips">${BIG.map(([g, l]) => `<button class="chip" data-catgrp="${g}" data-catid="${id}" aria-pressed="${grpOf(id) === g}">${l}</button>`).join('')}</div></div>` : ''}
    <div class="list" style="margin-top:8px">
      <button class="li" data-catmerge="${id}"><span class="t grow"><b>다른 칸과 합치기</b><small>${n}건을 옮기고 이 칸은 없어져요</small></span>${ic('right', 's')}</button>
      <div class="li"><span class="t grow"><b>고를 때 안 보이기</b><small>예전 기록은 그대로예요</small></span><button class="switch" role="switch" data-catoff="${id}" aria-checked="${!!c.off}" aria-label="고를 때 안 보이기"></button></div>
    </div>`);
}
function catMerge(from, into) {
  const a = S.cats.find((c) => c.id === from), b = S.cats.find((c) => c.id === into); if (!a || !b || from === into) return 0;
  let n = 0; for (const t of S.txs) if (t.cat === from) { t.cat = into; t.updated = Date.now(); n++; }
  for (const k of Object.keys(S.mmap)) if (S.mmap[k] === from) S.mmap[k] = into;
  for (const v of Object.values(S.pgmap || {})) if (v.cat === from) v.cat = into;
  for (const r of S.recur || []) if (r.tpl.cat === from) r.tpl.cat = into;
  if (a.budget && !b.budget) b.budget = a.budget; a.budget = 0;
  if (a.mine) S.cats.splice(S.cats.indexOf(a), 1); else { a.into = into; a.off = true; }
  save(); return n;
}

/* 통계: 큰 칸 막대 → 펼치면 작은 칸 → 한 칸은 반년 흐름 + 많이 간 곳 */
function stBigHTML(r) {
  const G = {}; for (const x of r.rows) { if (x.v <= 0) continue; const g = grpOf(x.key); (G[g] ||= { v: 0, rows: [] }).v += x.v; G[g].rows.push(x); }
  const order = [...BIG.map((b) => b[0]), 'hid'].filter((g) => G[g]).sort((a, b) => G[b].v - G[a].v), max = Math.max(1, ...order.map((g) => G[g].v));
  const open = UI.st.grp && G[UI.st.grp] ? UI.st.grp : order[0];
  return `<div class="stb">${order.map((g) => { const o = g === open, one = G[g].rows.length === 1 && cat(G[g].rows[0].key).name === bigName(g);
    return `<button class="stb-r${o ? ' on' : ''}" ${one ? `data-stcat="${esc(G[g].rows[0].key)}"` : `data-stgrp="${g}"`} aria-expanded="${o}"><span class="n">${esc(bigName(g))}</span><span class="b"><i style="width:${Math.max(3, Math.round((G[g].v / max) * 100))}%"></i></span><b class="num">${wonMs(G[g].v)}</b></button>${o && !one ? `<div class="stb-s">${G[g].rows.sort((a, b) => b.v - a.v).map((x) => `<button data-stcat="${esc(x.key)}">${hueTile(x.key)}<span>${esc(stName(x.key))}${stSplitIn(x.key) ? ' <small>내 몫</small>' : ''}</span><em>${stDelta(x, r) || ''}</em><b class="num">${won(x.v)}</b>${ic('right', 's')}</button>`).join('')}</div>` : ''}`; }).join('')}</div>`;
}
const stSplitIn = (key) => stTx(UI.st.ym).some((t) => catAlive(t.cat) === key && t.back && t.back.who === 'split' && !t.back.lost);
function stOutLine(ym) {
  if (stPk() === 'us') return ''; let work = 0, split = 0, unk = 0;
  for (const t of inMonth(myTx(), ym)) { if (t.back && !t.back.lost) { if (t.back.who === 'work') work += backAmt(t); else split += backAmt(t); } else if (t.cat === 'work' && SPENDS.has(t.t)) work += t.amt; if (catAlive(t.cat) === 'unk' && spendVal(t) > 0) unk++; }
  const open = owedSum(), a = [work ? `회사 <b class="num">${wonMs(work)}</b>` : '', split ? `친구 몫 <b class="num">${wonMs(split)}</b>` : ''].filter(Boolean).join(' · ');
  if (!a && !unk) return '';
  return `<div class="st-out">${a ? `<button data-act="owed">${a}${josa(wonMs(split || work), '은', '는')} 뺐어요${open ? ` · 받을 돈 ${wonMs(open)}` : ''} ${ic('right', 's')}</button>` : ''}${unk ? `<button data-stcat="unk">어딘지 모름 <b class="num">${unk}건</b> ${ic('right', 's')}</button>` : ''}</div>`;
}
function stCatMore(keys, ym) { // 한 칸 자세히: 반년 막대 + 버저 한 줄 + 많이 간 곳
  const set = new Set(keys), keep = UI.st.ym, ms = [5, 4, 3, 2, 1, 0].map((i) => ymShift(ym, -i));
  const vals = ms.map((m) => { UI.st.ym = m; const v = stTx(m).filter((t) => set.has(t.hidden ? 'hidden' : catAlive(t.cat))).reduce((a, t) => a + spendVal(t), 0); return Math.max(0, v); }); UI.st.ym = keep;
  const max = Math.max(1, ...vals), now = vals[5], past = vals.slice(0, 5).filter((v) => v > 0);
  const by = {}; for (const t of stTx(ym)) if (set.has(t.hidden ? 'hidden' : catAlive(t.cat)) && spendVal(t) > 0 && t.merchant) { const k = t.merchant.replace(/\s*·.*$/, ''); (by[k] ||= { n: 0, v: 0 }).n++; by[k].v += spendVal(t); }
  const top = Object.entries(by).sort((a, b) => b[1].v - a[1].v).slice(0, 3);
  let say = '';
  if (past.length >= 2 && now > 0) { const avg = past.reduce((a, b) => a + b, 0) / past.length; say = now >= Math.max(...past) ? '반년 중 제일 많아요.' : now <= Math.min(...past) ? '반년 중 제일 적어요. 잘하고 있어요.' : now > avg * 1.15 ? `평소보다 ${wonMs(now - avg)} 많아요.` : now < avg * 0.85 ? `평소보다 ${wonMs(avg - now)} 적어요.` : '평소만큼 썼어요.'; }
  if (top.length && now > 0 && top[0][1].v >= now * 0.4 && top.length > 1) say += ` ${top[0][0]} ${top[0][1].n}번이 ${top[0][1].v >= now * 0.5 ? '절반 넘어요' : '제일 커요'}.`;
  const bars = vals.some((v, i) => i < 5 && v > 0) ? `<div class="stm">${ms.map((m, i) => `<div${i === 5 ? ' class="now"' : ''}><i style="height:${vals[i] ? Math.max(4, Math.round((vals[i] / max) * 100)) : 0}%"></i><small>${+m.slice(5)}월</small></div>`).join('')}</div>` : '';
  return `${bars}${say ? `<p class="st-say">${esc(say.trim())}</p>` : ''}${top.length > 1 ? `<h2 class="sec"><span>많이 간 곳</span></h2><div class="list">${top.map(([k, o]) => `<div class="li"><span class="t grow"><b>${esc(k)}</b><small>${o.n}번</small></span><b class="num">${wonMs(o.v)}</b></div>`).join('')}</div>` : ''}`;
}

/* 예전 기록 옮기기: '회사 돈' 카테고리 → 누구 몫(회사). 카테고리는 가게 이름으로 다시 짐작 */
/* 인식 다듬기(ledger.refine): 카드값·ATM·내 계좌로 보냄·적금 이체·적금 만기를 '쓴 돈/수입'이 아닌 옮긴 돈·모은 돈으로.
   고친 칸(catEdited)·손으로 적은 기록은 안 건드림. 한 번 본 기록은 t.flowWhy로 표시 */
function refineTx(t) {
  if (!t || t.catEdited || t.flowWhy || t.src === 'manual' || t.source === 'manual' || !['out', 'spend', 'in'].includes(t.t)) return t;
  const r = GGBLedger.refine(t, { myNames: [S.me?.name, ...(S.myNames || [])].filter(Boolean), accs: S.accs }); if (!r) return t;
  const was = t.t + ':' + t.cat;
  t.t = r.t; if (r.cat) t.cat = r.cat; if (r.to !== undefined) t.to = r.to; if (r.memo && !(t.memo || '').includes(r.memo)) t.memo = (t.memo ? t.memo + ' · ' : '') + r.memo;
  t.flowWhy = r.why; if (t.t === 'xfer') t.forUs = false; if (was !== t.t + ':' + t.cat) t.updated = Date.now();
  return t;
}
function flowMigrate() {
  if (!S.cats.some((c) => c.id === 'inmove')) { const at = S.cats.findIndex((c) => c.id === 'inetc'); S.cats.splice(at < 0 ? S.cats.length : at + 1, 0, { id: 'inmove', name: '내 돈 옮김(수입 아님)', kind: 'in', color: '#8a909c', share: 'full', budget: 0, sys: true }); }
  if ((S.flowV || 0) >= 1) return; S.flowV = 1;
  // 예전 기록도 한 번: 쓴 돈에 잡혀 있던 카드값·적금 이체·ATM 인출, 수입에 잡혀 있던 적금 만기 (사용자에게 알림: S.flowLog)
  const log = { at: today(), n: 0, amt: 0, why: {} };
  for (const t of S.txs || []) {
    if (t.deleted || t.status === 'dismissed') continue;
    const before = GGBLedger.flowOf(t); refineTx(t); const after = GGBLedger.flowOf(t);
    if (before !== after && t.status === 'confirmed') { log.n++; log.amt += t.amt; log.why[t.flowWhy] = (log.why[t.flowWhy] || 0) + 1; }
  }
  // 저축·투자 칸 출금은 규칙만 바뀜(기록은 그대로): 몇 건이 쓴 돈에서 빠졌는지
  const sv = (S.txs || []).filter((t) => !t.deleted && t.status === 'confirmed' && SPENDS.has(t.t) && t.cat === 'save');
  if (sv.length) { log.n += sv.length; log.amt += sv.reduce((a, t) => a + t.amt, 0); log.why.save = (log.why.save || 0) + sv.length; }
  if (log.n) S.flowLog = log;
}
function owedMigrate() {
  for (const c of S.cats) { if (c.id === 'work' || c.id === 'workin') { c.sys = true; c.off = true; } }
  if (!S.cats.some((c) => c.id === 'unk')) { const at = S.cats.findIndex((c) => c.id === 'etc'); S.cats.splice(at < 0 ? S.cats.length : at + 1, 0, { id: 'unk', name: '어딘지 모름', kind: 'out', color: '#8a909c', share: 'full', budget: 0, sys: true }); }
  S.pgmap ||= {}; S.backmap ||= {};
  if (S.backV === 1) return; S.backV = 1;
  for (const k of Object.keys(S.mmap || {})) if (S.mmap[k] === 'work') { delete S.mmap[k]; S.backmap[k] = 2; }
  const cut = addDays(today(), -45);
  for (const t of S.txs || []) {
    if (t.cat === 'work' && SPENDS.has(t.t)) { t.back = { who: 'work', amt: t.amt, got: t.date < cut ? t.amt : 0 }; t.backTouched = true; const g = guessCat(t.merchant, t.t); t.cat = g === 'work' || g === 'send' ? 'etc' : g; t.forUs = false; t.updated = Date.now(); }
    else if (t.cat === 'workin' && t.t === 'in') { t.backIn = true; t.updated = Date.now(); }
  }
}
/* 예산 짐작: 빈칸으로 시작하지 않게 지난 기간들 쓴 돈으로 (석 달 평균 → 없으면 지난 기간, 만 원 단위로 올림) */
function budgetGuess() {
  let p = period(), v = [];
  for (let i = 0; i < 3; i++) { p = period(addDays(p.start, -1)); const x = spentIn(p.start, p.end); if (x > 0) v.push(x); }
  if (!v.length) return 0;
  return Math.ceil(v.reduce((a, b) => a + b, 0) / v.length / 1e5) * 1e5;
}
/* 총급여 짐작: 기록된 월급(실수령)으로. 실수령은 보통 세전의 85~88% → 0.86으로 나눠 1년치, 백만 원 단위. 확정 아님(사용자가 '넣기'를 눌러야 저장) */
function grossGuess() {
  const from = addDays(today(), -365), sal = myTx().filter((t) => t.t === 'in' && t.cat === 'salary' && t.date >= from);
  if (!sal.length) return 0;
  const by = {}; for (const t of sal) by[ymOf(t.date)] = (by[ymOf(t.date)] || 0) + incVal(t);
  const ms = Object.values(by).filter((x) => x > 0); if (!ms.length) return 0;
  return Math.round((ms.reduce((a, b) => a + b, 0) / ms.length) * 12 / 0.86 / 1e6) * 1e6;
}
function sheetBudget() {
  const g = S.budget ? 0 : budgetGuess();
  openSheet(`<h3 id="sheetTitle">한 달 예산</h3>
    <label class="field"><span>한 달 전체 예산${couple() ? ` (${esc(myName())} + ${usName()})` : ''}</span><input class="input" id="bAll" inputmode="numeric" value="${S.budget ? S.budget.toLocaleString() : g ? g.toLocaleString() : ''}" placeholder="예: 2,000,000"></label>
    ${g ? `<p class="small muted" style="margin:-4px 0 10px">지난 기간들 쓴 돈으로 채워 뒀어요(이체·저축 뺌). 저장해야 정해져요.</p>` : ''}
    <h2>카테고리별 <small>비우면 없음</small></h2>
    <div class="list">${S.cats.filter((c) => c.kind === 'out' && !c.sys && !c.into).map((c) => `<label class="li"><i class="sw" style="width:10px;height:10px;border-radius:50%;background:${c.color}"></i><span class="t">${esc(c.name)}</span><input class="input" style="width:130px;min-height:40px;text-align:right" inputmode="numeric" data-bcat="${c.id}" value="${c.budget ? c.budget.toLocaleString() : ''}" placeholder="0"></label>`).join('')}</div>
    <div class="sticky-act"><button class="btn primary block" data-act="budget-save">저장</button></div>`);
}
/* 궁금해요(우리): 판정 없이 서로 묻고 답하기. 답은 사람이 직접(숫자를 대신 꺼내 보내지 않음) */
const ASK_PRESET = ['이번 달 얼마 썼어?', '요즘 뭐 샀어?', '카페 자주 가?', '이번 달 아낀 거 있어?'];
function sheetAsks() {
  const L = (S.asks || []).filter((x) => !x.deleted).sort((a, b) => b.at - a.at);
  let ch = false; for (const a of L) if (a.from === 'me' && a.ans && !a.seen) { a.seen = true; ch = true; } if (ch) save(false);
  const row = (a) => a.from === 'partner'
    ? `<div class="askr in"><p class="q"><small>${esc(pName())}님</small>${esc(a.q)}</p>${a.ans ? `<p class="a">${esc(a.ans)}</p>` : `<div class="row" style="gap:8px"><input class="input grow" id="ans-${esc(a.id)}" placeholder="답하기" maxlength="80"><button class="btn primary" data-askans="${esc(a.id)}">보내기</button></div>`}</div>`
    : `<div class="askr"><p class="q"><small>내가 물음</small>${esc(a.q)}</p><p class="a${a.ans ? '' : ' w'}">${a.ans ? esc(a.ans) : '아직 답이 없어요'}</p></div>`;
  openSheet(`<h3 id="sheetTitle">궁금해요</h3>
    <p class="muted small" style="margin-top:-4px">${esc(pName())}님 지갑이 궁금할 때. 숫자는 버저가 대신 꺼내지 않고, 답은 직접 해요.</p>
    <div class="chips">${ASK_PRESET.map((q) => `<button class="chip" data-askq="${esc(q)}">${esc(q)}</button>`).join('')}</div>
    <div class="row" style="gap:8px;margin:10px 0 14px"><input class="input grow" id="askNew" placeholder="직접 묻기" maxlength="80"><button class="btn primary" data-act="ask-send">묻기</button></div>
    ${S.hh ? '' : `<p class="small muted">연결하면 ${esc(pName())}님에게 가요.</p>`}
    ${L.map(row).join('') || '<p class="quiet">아직 주고받은 게 없어요</p>'}`);
}
function askSend(q) { q = String(q || '').trim().slice(0, 80); if (!q) return; (S.asks ||= []).push({ id: uid(), q, from: 'me', ans: '', at: Date.now(), updated: Date.now(), edited: true }); save(); toast(S.hh ? `${pName()}님에게 물었어요` : '연결하면 보내요'); sheetAsks(); render(); }
function sheetSettle() {
  const st = S.settle;
  const catRows = S.cats.filter((c) => c.kind === 'out').map((c) => `<label class="li"><span class="t">${esc(c.name)}</span><input class="input" style="width:90px;min-height:40px;text-align:right" inputmode="numeric" data-catr="${c.id}" value="${st.catRatio?.[c.id] ?? ''}" placeholder="${st.ratio}"><span class="small muted">%</span></label>`).join('');
  openSheet(`<h3 id="sheetTitle">정산 방법</h3>
    <p class="muted small" style="margin-top:-6px">${usName()} 지출을 어떻게 나눌지 정해요. 숫자는 내 몫 기준이에요.</p>
    <div class="seg" role="group" aria-label="정산 방법">${[['half', '반반'], ['ratio', '직접 비율'], ['income', '소득 비례'], ['cat', '카테고리별']].map(([k, l]) => `<button data-smode="${k}" aria-pressed="${st.mode === k}">${l}</button>`).join('')}</div>
    <div id="smBody" style="margin-top:14px">
    ${st.mode === 'ratio' || st.mode === 'cat' ? `
      <div class="total"><b class="num" style="font-size:28px;color:var(--me-ink)">${esc(myName())} <span id="rv">${st.ratio}</span></b><b class="num" style="font-size:28px;color:var(--you-ink)"><span id="rv2">${100 - st.ratio}</span> ${esc(pName())}</b></div>
      <input type="range" id="ratio" min="0" max="100" step="5" value="${st.ratio}" style="width:100%;margin:18px 0;accent-color:var(--sun)" aria-label="정산 비율">
      <div class="chips">${[50, 60, 40, 70, 30].map((v) => `<button class="chip" data-ratio="${v}">${v}:${100 - v}</button>`).join('')}</div>` : ''}
    ${st.mode === 'income' ? `
      <div class="row" style="gap:8px"><label class="field grow" style="margin:0"><span>내 월소득</span><input class="input" id="incMe" inputmode="numeric" value="${st.incMe ? (+st.incMe).toLocaleString() : ''}" placeholder="0"></label><label class="field grow" style="margin:0"><span>${esc(pName())} 월소득</span><input class="input" id="incYou" inputmode="numeric" value="${st.incYou ? (+st.incYou).toLocaleString() : ''}" placeholder="0"></label></div>
      <p class="small muted">소득 금액은 이 폰에만 있어요. ${esc(pName())}님에게는 나눈 비율만 보여요. 지금 ${myRatio()}:${100 - myRatio()}.</p>` : ''}
    ${st.mode === 'cat' ? `<h2>카테고리별 내 몫 <small>비우면 기본 비율</small></h2><div class="list">${catRows}</div>` : ''}
    ${st.mode === 'half' ? '<p class="muted">모든 우리 지출을 50:50으로 나눠요.</p>' : ''}
    </div>
    <div class="sticky-act"><button class="btn primary block" data-act="settle-save">저장</button></div>`);
  const r = $('#ratio'); if (r) r.oninput = (e) => { $('#rv').textContent = e.target.value; $('#rv2').textContent = 100 - e.target.value; };
}
function sheetSettleNow() {
  if (!settleReady()) { openSheet(`<h3 id="sheetTitle">정산</h3><p class="muted">${settleWait()}</p>${S.hh ? '' : `<button class="btn primary block" data-act="connect" style="margin-top:14px">${ic('us', 's')}${esc(pName())}님과 연결</button>`}<button class="btn block" data-act="settle" style="margin-top:8px">나누는 비율 정하기</button>`); return; }
  const st = settlement(UI.ym), m = +UI.ym.slice(5);
  const iPay = st.diff < 0, amt = Math.abs(st.diff);
  const msg = iPay ? `${m}월 ${usName()} 지출 정산: 총 ${won(st.total)}, ${st.ratio}:${100 - st.ratio}로 나누면 내가 ${won(amt)} 보낼게요.` : `${m}월 ${usName()} 지출 정산: 총 ${won(st.total)}, ${st.ratio}:${100 - st.ratio}로 나누면 ${won(amt)} 보내 주면 돼요.`;
  openSheet(`<h3 id="sheetTitle">${m}월 정산하기</h3>
    <div class="total"><div><div class="muted small">${iPay ? `내가 ${esc(pName())}님에게` : `${esc(pName())}님이 나에게`}</div><div class="v num">${won(amt)}</div></div></div>
    <div style="display:grid;gap:8px;margin-top:16px">
      <button class="btn block" data-settlemsg="${esc(msg)}">${ic('share', 's')}정산 메시지 보내기</button>
      ${iPay ? `<a class="btn block" href="supertoss://send?amount=${amt}" rel="noopener">토스로 보내기</a><p class="small muted" style="margin:0">토스가 설치돼 있으면 금액이 채워진 송금 화면이 열려요. 안 열리면 금액 ${won(amt)}을 직접 보내 주세요.</p>` : ''}
      <button class="btn primary block" data-act="settle-done" data-amt="${amt}" data-dir="${iPay ? 'pay' : 'get'}">${iPay ? '보냈어요' : '받았어요'}, 정산 완료</button>
    </div>`);
}
function readSettleInputs() {
  if ($('#ratio')) S.settle.ratio = +$('#ratio').value;
  if ($('#incMe')) { S.settle.incMe = parseInt($('#incMe').value.replace(/[^\d]/g, ''), 10) || 0; S.settle.incYou = parseInt($('#incYou').value.replace(/[^\d]/g, ''), 10) || 0; }
}
const APK_URL = 'https://play.google.com/apps/testing/io.github.daewonyoon.budger';
function sheetAuto() {
  const url = appUrl();
  openSheet(`<h3 id="sheetTitle">문자·알림 자동 입력</h3>
    ${NATIVE() ? '' : `<div class="note"><div class="ic">${ic('phone')}</div><div><b>왜 '전부 자동 스캔'은 안 되나요?</b><p>아이폰은 어떤 앱도 문자를 읽을 수 없게 막혀 있고, 안드로이드도 웹앱(브라우저)에는 문자 권한이 없어요. 그래서 아래 방법으로 탭 한두 번에 기록되게 했어요.</p></div></div>`}
    ${NATIVE() ? (() => { const pm = nativePerms(); return `<h2>이 폰 자동 기록</h2><div class="list">
      <button class="li" data-act="nat-noti">${ic(pm.noti ? 'check' : 'bell')}<span class="t">결제 알림 읽기 (모든 카드·페이·은행 앱, 문자 포함)<small>${pm.noti ? '켜짐 · 결제 아닌 알림은 폰에서 바로 버려요' : '꺼짐 · 눌러서 허용'}</small></span>${ic('right', 's')}</button></div>
      ${typeof window.BudgerNative.askSms === 'function' && pm.smsOk ? `<button class="li" data-act="nat-sms">${ic(pm.sms ? 'check' : 'bell')}<span class="t">카드·은행 문자도 읽기<small>${pm.sms ? '켜짐 · 알림을 꺼 둔 문자도 들어와요' : '켜면 지난 3달 치 카드 문자도 한 번에 가져와요'}</small></span>${ic('right', 's')}</button>` : ''}
      ${typeof window.BudgerNative.askSms === 'function' && pm.smsOk ? '' : `<p class="small muted" style="margin:6px 2px">카드 문자도 알림으로 오면 위 '결제 알림 읽기'로 들어와요. 알림을 꺼 둔 문자까지 읽는 기능은 Play 승인을 기다리는 중이에요. 그동안은 문자를 길게 눌러 <b>공유 › Budger</b>로 넣을 수 있어요.</p>`}
      <button class="li" data-act="noti-check">${ic('search')}<span class="t">알림 점검<small>결제했는데 안 들어왔을 때</small></span>${ic('right', 's')}</button>
      <p class="small muted">결제·입출금 알림과 문자만 골라 이 폰 안에서 장부로 옮겨요. 다른 문자는 읽어도 저장하거나 보내지 않아요.</p>`; })()
    : /android/i.test(navigator.userAgent) ? `<h2>안드로이드 완전 자동</h2><p class="small muted">자동 기록 앱을 깔면 카드·은행 문자와 알림이 저절로 들어와요. 지금은 비공개 테스트라 테스터 목록에 있는 구글 계정만 받을 수 있어요.</p><a class="btn primary block" href="${APK_URL}" rel="noopener">Play에서 테스트 참여하기</a>` : ''}
    ${NATIVE() || /iphone|ipad/i.test(navigator.userAgent) ? '' : `    <h2>안드로이드 (앱 없이)</h2>
    <ol class="steps"><li>이 앱을 <b>홈 화면에 설치</b>해요 (설정 › 홈 화면에 앱으로 설치).</li><li>카드 문자를 길게 눌러 <b>공유</b> › <b>Budger</b>를 고르면 바로 읽어 와요.</li><li>여러 문자를 복사해 장부의 '넣기'를 누르면 한 번에 들어가요.</li></ol>
`}
    ${NATIVE() || (/android/i.test(navigator.userAgent) && !/iphone|ipad/i.test(navigator.userAgent)) ? '' : `    <h2>아이폰 (단축어 자동화)</h2>
    ${inboxUrl() ? (S.drop?.reg ? `<p class="small muted">앱이 안 열리고 조용히 쌓였다가, Budger를 열 때 들어와요. 문자는 이 폰만 풀 수 있게 잠겨서 가고, 가져오면 서버에서 바로 지워져요.</p>
    ${(window.GGB_CONFIG || {}).shortcutUrl ? `<button class="btn primary block" data-act="sc-get">1. 단축어 'Budger 기록' 받기</button><p class="small muted" style="margin:6px 2px 12px">누르면 내 주소가 복사돼요. 단축어를 추가할 때 묻는 칸에 붙여 넣기만 하면 돼요.</p>
    <ol class="steps" start="2"><li><b>문자</b>: 단축어 앱 › 자동화 › <b>+</b> › <b>메시지</b> › '메시지에 포함' <b>승인</b> › <b>즉시 실행</b> › <b>단축어 실행 › Budger 기록</b> (입력: 메시지 내용). 입금도 받으려면 <b>입금</b>으로 하나 더.</li>
      <li><b>Apple Pay</b>: 자동화 › <b>+</b> › <b>지갑</b> › 내 카드 › <b>즉시 실행</b> › <b>텍스트</b>에 <span class="code" style="display:inline-block;padding:2px 6px">[Apple Pay]⏎결제 (금액)⏎(판매자)⏎(카드)</span> › <b>단축어 실행 › Budger 기록</b>.</li>
      <li><b>그 밖의 알림</b>(카드 앱 푸시·카톡 알림톡): 알림을 캡처 › 공유 › <b>Budger 캡처</b>. 글자는 아이폰이 읽고 사진은 안 보내요.</li></ol>
    ${(window.GGB_CONFIG || {}).captureUrl ? `<a class="btn block" href="${esc(window.GGB_CONFIG.captureUrl)}" target="_blank" rel="noopener" style="margin-bottom:12px">단축어 'Budger 캡처' 받기</a>` : ''}
    <p class="small muted" style="margin:0 2px 12px">카드 알림이 카톡으로만 오면 문자로는 못 받아요. 카드사 앱에서 문자 알림으로 바꾸거나 캡처를 써요.</p>
    <details><summary class="small muted">단축어를 직접 만들고 싶다면</summary>` : ''}
    <ol class="steps"><li><b>단축어</b> 앱 › 자동화 › <b>+</b> › <b>메시지</b>.</li><li>'메시지에 포함'에 <b>승인</b> 입력, <b>즉시 실행</b> 선택. 입금도 받으려면 같은 자동화를 <b>입금</b>으로 하나 더.</li><li>동작 추가: <b>URL 내용 가져오기</b>. URL에 아래 주소를 붙여 넣어요.</li><li>방법 <b>POST</b>, 요청 본문 <b>JSON</b>, 키 <b>text</b>에 값 '단축어 입력 › 메시지 내용'.</li></ol>
    <div class="code" style="margin-top:8px">${esc(inboxUrl())}?c=${esc(S.drop.code)}</div>
    <div class="row" style="gap:8px;margin-top:8px"><button class="btn grow" data-copy="${esc(inboxUrl())}?c=${esc(S.drop.code)}">${ic('copy', 's')}주소 복사</button></div>
    ${(window.GGB_CONFIG || {}).shortcutUrl ? '</details>' : ''}
    <p class="small muted">이 주소는 이 폰 전용 열쇠예요. 다른 사람에게 보내지 마세요. ${S.drop.last ? `마지막으로 받은 때 ${new Date(S.drop.last).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit' })}` : ''}</p>`
    : `<p class="small muted">카드 문자가 오면 앱을 안 열어도 조용히 받아 뒀다가, Budger를 열 때 넣어 줘요. 문자는 이 폰만 풀 수 있게 잠겨서 가요.</p><button class="btn primary block" data-act="drop-on">조용히 받기 켜기</button>`)
    : `<ol class="steps"><li><b>단축어</b> 앱 › 자동화 › 새로운 자동화 › <b>메시지</b>.</li><li>'메시지에 포함' 에 <b>승인</b> 입력 (입금 알림도 받으려면 자동화를 하나 더 만들어 <b>입금</b>). <b>즉시 실행</b> 선택.</li><li>동작 추가: <b>URL 인코딩</b> (입력: 단축어 입력 › 메시지 내용).</li><li>동작 추가: <b>URL 열기</b> › 주소에 아래를 넣고 끝에 'URL 인코딩된 텍스트'를 붙여요.</li></ol>
    <div class="code" style="margin-top:8px">${esc(url)}?text=</div>
    <div class="row" style="gap:8px;margin-top:8px"><button class="btn grow" data-copy="${esc(url)}?text=">${ic('copy', 's')}주소 복사</button></div>`}
`}
    <h2>지원하는 문자</h2>
    <p class="small muted">신한·KB국민·삼성·현대·롯데·하나·우리·BC·NH농협·IBK 카드 승인/취소, 은행 입출금, 토스·카카오뱅크 송금 알림, 경기지역화폐·온누리·서울사랑·인천e음·동백전 등 지역화폐 결제/충전.</p>`);
}
/* 처음 열 때 한 번: 홈 화면에 설치하거나, 짝꿍과 연결 */
const isStandalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone || /BudgerApp\//.test(navigator.userAgent);
const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
function maybeWelcome() {
  if (!S.onboarded || S.welcomed || $('#sheet.on') || new URL(location.href).searchParams.has('join')) return;
  if (!isStandalone() && !wide() && (S.sample || !myTx().length)) return; // 써 보기 전에는 안 가린다. 첫 기록 뒤 다시 열 때, 둘러보기에서는 안 띄움
  S.welcomed = true; save(false);
  if (wide()) return; // '홈 화면에 둘까요?'는 폰 이야기
  if (isStandalone()) { if (couple() && !S.hh) sheetConnect(); return; }
  sheetWelcome();
}
function sheetWelcome() {
  const ios = isIOS();
  openSheet(`<div class="welcome"><div class="pr-bz" aria-hidden="true">${(window.BADGER || {}).happy || ''}</div>
    <h3 id="sheetTitle" class="bigtitle">홈 화면에<br>Budger를 둘까요?</h3>
    <p class="muted">스토어 없이 바로 깔려요. 아이콘을 누르면 앱처럼 열려요.</p>
    ${ios ? `<ol class="steps ios"><li>아래쪽 <b>공유</b> 버튼 <span class="ios-share" aria-hidden="true">${ic('share', 's')}</span>을 눌러요.</li><li><b>홈 화면에 추가</b>를 골라요.</li><li>오른쪽 위 <b>추가</b>.</li></ol>`
      : deferredPrompt ? '<button class="btn primary block" data-act="install-go">설치하기</button>'
      : '<ol class="steps"><li>주소창 옆 메뉴 <b>⋮</b>를 눌러요.</li><li><b>앱 설치</b> 또는 <b>홈 화면에 추가</b>.</li></ol>'}
    ${couple() && !S.hh ? `<button class="btn block" data-act="connect" style="margin-top:10px">${S.partner.name ? esc(pName()) + '님과' : '함께 쓸 사람과'} 연결하기</button>` : ''}
    <button class="btn block line" data-act="welcome-later" style="margin-top:10px">나중에</button></div>`);
}
function sheetInstall() {
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  openSheet(`<h3 id="sheetTitle">홈 화면에 앱으로 설치</h3>
    ${standalone ? '<div class="note"><div class="ic">' + ic('check') + '</div><div><b>이미 앱으로 열려 있어요</b><p>홈 화면 아이콘으로 실행 중이에요.</p></div></div>' : ''}
    ${deferredPrompt ? `<button class="btn primary block" data-act="install-go">지금 설치하기</button>` : ''}
    <h2>아이폰 (사파리)</h2><ol class="steps"><li>사파리에서 이 페이지를 열어요.</li><li>아래쪽 <b>공유</b> 버튼 › <b>홈 화면에 추가</b>.</li><li>이름을 확인하고 <b>추가</b>.</li></ol>
    <h2>안드로이드 (크롬, 삼성 인터넷)</h2><ol class="steps"><li>주소창 옆 메뉴 › <b>앱 설치</b> 또는 <b>홈 화면에 추가</b>.</li><li>설치하면 문자 공유 목록에 'Budger'가 나타나요.</li></ol>`);
}
/* 새 주소로 옮기기: 옛 주소(github.io)의 기록을 새 주소(Vercel)로. 창을 열어 직접 건네고, 안 되면 복사·붙여넣기 */
const NEW_HOME = 'https://mybudger.vercel.app';
const OLD_HOST = /\.github\.io$|^budger-eta\.vercel\.app$/.test(location.hostname);
function moveGo() {
  const data = JSON.stringify(S);
  navigator.clipboard?.writeText(data).catch(() => {});
  const w = window.open(NEW_HOME + '/?move=1', '_blank');
  const onMsg = (e) => { if (e.origin !== NEW_HOME || e.data !== 'budger-move-ready' || !w) return; w.postMessage({ budgerMove: data }, NEW_HOME); window.removeEventListener('message', onMsg); toast('새 주소로 건넸어요'); };
  window.addEventListener('message', onMsg);
  if (!w) location.href = NEW_HOME + '/?move=1';
}
function moveReceive() {
  const OLDS = ['https://daewon-yoon.github.io', 'https://budger-eta.vercel.app'];
  window.addEventListener('message', (e) => {
    if (!OLDS.includes(e.origin) || !e.data?.budgerMove) return;
    try { const o = JSON.parse(e.data.budgerMove); if (!o || o.v !== 1 || !Array.isArray(o.txs)) throw 0; if (S.onboarded && myTx().length && !confirm('이 주소에 있던 기록을 옛 주소 기록으로 바꿀까요?')) return; adopt(o); closeSheet(); render(); toast('기록을 모두 옮겨 왔어요'); } catch { toast('옮기지 못했어요. 백업 붙여넣기로 해 주세요'); }
  });
  if (window.opener) for (const o of OLDS) try { window.opener.postMessage('budger-move-ready', o); } catch {}
  else setTimeout(() => { sheetBackup(); toast('옛 주소에서 복사한 백업을 붙여 넣어 주세요'); }, 500);
}
function sheetBackup() {
  openSheet(`<h3 id="sheetTitle">백업과 복원</h3>
    <p class="muted small" style="margin-top:-6px">모든 기록('나만' 포함)을 텍스트로 복사해요. 메모 앱이나 나에게 보내기에 보관하세요.</p>
    <button class="btn primary block" data-act="backup-copy">${ic('copy', 's')}전체 백업 복사</button>
    <div class="field" style="margin-top:18px"><span>백업 붙여넣기</span><textarea class="input" id="restore" placeholder='{"v":1,...}'></textarea></div>
    <button class="btn block" data-act="restore">복원하기 (지금 기록을 덮어써요)</button>
    <button class="btn ghost block" style="margin-top:20px;color:var(--me)" data-act="reset">모든 기록 지우기</button>`);
}
function sheetProfile() {
  openSheet(`<h3 id="sheetTitle">내 정보</h3>
    <label class="field"><span>내 이름</span><input class="input" id="pMe" value="${esc(S.me.name)}" maxlength="12"></label>
    ${couple() ? `<label class="field"><span>함께 쓰는 사람 이름 <span class="muted">(연결되면 상대가 정한 이름이 보여요)</span></span><input class="input" id="pYou" value="${esc(S.partner.name)}" maxlength="12"></label>` : ''}
    <button class="btn primary block" data-act="profile-save">저장</button>
    <p class="small muted" style="margin:18px 2px 6px">이 폰에만 있고 ${couple() ? esc(pName()) + '님에게도 ' : ''}보내지 않아요</p>
    <div class="list">
      <button class="li" data-act="sex">${ic('user')}<span class="t">성별 (선택)<small>${{ f: '여성 · 몸 리듬 가계부를 쓸 수 있어요', m: '남성' }[S.me.sex] || '말 안 함'}</small></span>${ic('right', 's')}</button>
      <button class="li" data-act="family">${ic('users')}<span class="t">가족<small>${S.family?.length ? S.family.map((p) => esc(p.name)).join(', ') : '증여 팁을 맞추려면'}</small></span>${ic('right', 's')}</button>
    </div>`);
}
function viewPartnerTx(id) {
  const t = S.ptx[id]; if (!t) return;
  openSheet(`<h3 id="sheetTitle">${esc(pName())}님의 기록</h3>
    <div class="total"><div class="v num">${won(t.amt)}</div></div>
    <p class="muted">${t.hidden ? `${esc(pName())}님이 금액만 공유했어요.` : `${esc(t.merchant || '')} · ${esc(cat(t.cat).name)}${t.accName ? ' · ' + esc(t.accName) : ''}`}<br>${dayLabel(t.date)} ${esc(t.time || '')}${t.forUs ? ` · ${usName()} 지출` : ''}</p>
    ${t.memo ? `<p>${esc(t.memo)}</p>` : ''}
    <p class="small muted">상대의 기록은 상대만 고칠 수 있어요.</p>`);
}

// 키보드가 입력창을 가리지 않게: visualViewport 기준으로 띄운다
if (window.visualViewport) {
  const vv = window.visualViewport;
  const fit = () => { const kb = Math.max(0, innerHeight - vv.height - vv.offsetTop); document.documentElement.style.setProperty('--kb', kb + 'px'); document.documentElement.classList.toggle('kb', kb > 80); };
  vv.addEventListener('resize', fit); vv.addEventListener('scroll', fit); fit();
}
// 시트 안 입력칸을 누르면 키보드가 올라온 뒤 그 칸을 보이는 곳 가운데로 (아래 저장 줄·키보드에 가리지 않게, 12-21)
document.addEventListener('focusin', (e) => {
  const el = e.target; if (!el.matches?.('input:not([type=checkbox]):not([type=radio]), textarea, select') || !el.closest('#sheet')) return;
  setTimeout(() => { try { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (_) {} }, 320);
});
// 입력 미리보기 한 줄: 무엇으로 적을지 먼저 보여 준다
document.addEventListener('input', (e) => {
  if (e.target.id !== 'bIn') return;
  if ($('.bsheet')) feel('listen');
  const v = e.target.value.trim(); let pv = $('#bPrev');
  if (!pv) { pv = document.createElement('p'); pv.id = 'bPrev'; pv.className = 'bprev'; $('#bForm')?.after(pv); }
  if (!v || classifyIntent(v) !== 'record') { pv.textContent = ''; return; }
  const rs = handNL(v).filter((r) => r.ok);
  pv.textContent = rs.length === 1 ? (() => { const r = rs[0]; const mine = r.split > 2 || (r.split === 2 && !couple()); return mine ? `내 몫 ${wonK(r.amt / r.split)}으로 적을게요` : `${r.merchant || TYPE[r.t].l} ${won(r.amt)}${r.repeat ? ' · ' + ruleText(r.repeat) + '마다' : ''}${r.t === 'refund' ? ' 돌아온 돈' : ''}${r.date !== today() ? ' · ' + dayLabel(r.date) : ''}${r.forUs ? ' · ' + usName() : ''}로 적을게요`; })() : rs.length ? `${rs.length}건으로 적을게요` : '';
});
document.addEventListener('submit', (e) => {
  if (e.target.id === 'addForm') {
    e.preventDefault(); const i = $('#addIn'); const v = i.value.trim(); if (!v) return;
    const rs = GGBCore.parseNL(v, { today: today(), accs: S.accs }).filter((r) => r.ok);
    if (!rs.length) { sheetTx(null); setTimeout(() => { if ($('#fMer')) $('#fMer').value = v; }, 50); return; }
    const txs = rs.map(draftToTx); for (const t of txs) { t.status = 'confirmed'; t.source = 'manual'; S.txs.push(t); }
    i.value = ''; save(); render();
    toast(pingAfter(txs) || `${txs.length}건 기록했어요`, () => { for (const t of txs) t.deleted = true; save(); render(); });
    setTimeout(() => $('#addIn')?.focus({ preventScroll: true }), 30); return;
  }
  if (e.target.id === 'fbForm') {
    e.preventDefault(); const v = $('#fbIn').value.trim(); if (!v) return;
    fbSend(v, UI.fbScr || 'etc').then((x) => { $('#fbIn') && ($('#fbIn').value = ''); toast(x.status === 'received' ? '의견 보냈어요. 고마워요' : '이 폰에 모아 뒀다가 연결되면 보낼게요'); if ($('#fbList') && !GGBSync.online()) $('#fbList').innerHTML = fbMine(); });
    return;
  }
});

/* 숫자 굴리기: 900ms ease-out-quart, 직전 값에서 새 값으로 */
const ROLL = {};
function rollNumbers() {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  for (const el of $$('[data-roll]')) {
    const k = el.dataset.roll, to = +el.dataset.v, from = ROLL[k] ?? (k === 'left' ? 0 : 0);
    ROLL[k] = to;
    if (reduce || from === to) continue;
    const t0 = performance.now(), D = 900;
    const step = (now) => {
      const x = Math.min(1, (now - t0) / D), e = 1 - Math.pow(1 - x, 4), v = from + (to - from) * e;
      if (!el.isConnected) return;
      const w = wonM(v); const n = el.querySelector('.num'), u = el.querySelector('small');
      if (n) n.textContent = w.n; if (u) u.textContent = w.u;
      if (x < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
}
/* 동전 먹기: 아래에서 포물선(위로 120px)으로 버저 줄무늬까지 620ms → 몸 찌그러짐·줄무늬 반짝 */
/* ───── 버저 한 마리: 리그(BRig) ─────
   타일 속(T) · 밖에 나온 스티커(Fb) · 묻기 시트 머리(Sb) 중 지금 보이는 한 마리가 움직인다 */
const RM = () => matchMedia('(prefers-reduced-motion: reduce)').matches || !document.body.animate;
const RG = window.BRig, VB = [-90, -260, 440, 500];
let T = null, Fb = null, Sb = null, BUSY = 0;
function ensureTile() {
  let t = $('#bzTile');
  if (!t) {
    t = document.createElement('button'); t.id = 'bzTile'; t.className = 'bztile'; t.dataset.act = 'badger'; // 누르면 바로 대화창, 결제 추천도 그 안에서(사용자 12-24 "추천 쓰임이 별로, 길게 누르는 대화에 통합")
    t.setAttribute('aria-label', '버저와 이야기. 적기, 문자 붙여넣기, 캡처, 묻기');
    t.innerHTML = `<span class="hole">${RG ? RG.badgerSVG('tileb', { vb: '25 -5 210 210', base: true }) : BZ_TILE}</span><span class="tplus" aria-hidden="true">${ic('plus')}</span><i class="cnt num" aria-hidden="true" hidden></i>`;
    document.body.appendChild(t);
    if (RG) { T = RG.B(t.querySelector('.hole')); T.shadow.style.display = 'none'; }
  }
  const n = completeness().missing, c = t.querySelector('.cnt');
  c.hidden = true; c.textContent = ''; // 알림 표시는 장부 맨 위 '확인할 거' 한 곳만 (사용자 12-22 "알림이 2개"). n은 아래 동작용으로만 씀
  t.classList.toggle('out', !!UI.bzOut);
  return t;
}
function ghClear(b) { b.gh.forEach((g) => { g.getAnimations().forEach((a) => a.cancel()); g.setAttribute('opacity', '0'); }); }
function rigReset(b) { RG.reset(b); }
const bzActor = () => (Sb && Sb.root.isConnected && $('#sheet.on .bsheet') ? Sb : UI.bzOut && Fb ? Fb : T);
/* 이벤트 → 클립. 줄인 움직임이면 얼굴만 잠깐 바꾼다(찌그러짐·잔상·먼지 없음) */
const RM_FACE = { eat: 'eh', bounce: 'eh', flip: 'eh', deflate: 'ef', shy: 'ec', no: 'ef', dizzy: 'ex', sleep: 'ec', nod: 'eh', pet: 'eh', wiggle: 'eh', cheer: 'eh', hum: 'ec', yawn: 'ec', doze: 'ec', gulp: 'ew', perk: 'ew', startle: 'ew', sparkle: 'es', love: 'el', wink: 'eq', aww: 'eu' };
async function bzPlay(clip, who, ...args) {
  const b = who || bzActor(); if (!RG || !b || !RG.C[clip]) return;
  if (RM()) { b.face(RM_FACE[clip] || 'eo'); await RG.sl(900); b.face('eo'); return; }
  BUSY++; let ok = false; try { ok = await RG.play(b, clip, ...args); } catch (e) {} finally { BUSY--; if (ok) { if (clip === 'flip') b.rig.getAnimations().forEach((a) => a.cancel()); ghClear(b); } }
}
/* 동전은 열 때 한 번에 (재설계: 결제마다 먹지 않음). 지난번 연 뒤 자동으로 들어온 기록 수만큼(최대 3개) 떨어져 버저가 먹는다 */
let COIN_BUSY = false;
async function coinsOnOpen() {
  if (COIN_BUSY || !S.onboarded || document.visibilityState !== 'visible' || !$('#bzTile') || $('#sheet.on')) return;
  const since = S.coinAt || 0, n = myTx().filter((t) => (t.created || 0) > since && t.source !== 'manual' && t.src !== 'manual').length;
  S.coinAt = Date.now(); save(false);
  if (!n || !since) return;
  COIN_BUSY = true;
  try {
    const r = $('#bzTile').getBoundingClientRect(), k = Math.min(3, n);
    for (let i = 0; i < k && !RM(); i++) {
      const c = document.createElement('i'); c.className = 'coinx'; c.style.left = (r.left + r.width / 2 - 11) + 'px'; document.body.appendChild(c);
      await c.animate([{ transform: 'translateY(-40px)', opacity: 0 }, { opacity: 1, offset: 0.15 }, { transform: `translateY(${r.top + 6}px)`, opacity: 1 }], { duration: 520, easing: 'cubic-bezier(.55,0,1,.45)' }).finished.catch(() => {});
      c.remove(); bzPlay('eat', T);
      await new Promise((ok) => setTimeout(ok, 160));
    }
    toast(`그새 ${n}건 적었어요`);
  } finally { COIN_BUSY = false; }
}
const feel = (k, d) => window.BLife?.feel(k, d);
/* 기다리는 동안: 그 일을 하는 작은 버저 + 글 한 줄 (scan 읽기 · find 찾기 · fetch 가져오기 · count 세기 · mask 가리기) */
function waitHTML(kind, text, id) { return window.BLife ? BLife.waitHTML(kind, esc(text), id) : `<p class="muted"${id ? ` id="${id}"` : ''}>${esc(text)}</p>`; }
function waitKind(el, kind) { if (el.dataset.kind === kind) return; const n = document.createElement('div'); n.innerHTML = waitHTML(kind, el.querySelector('p')?.textContent || '', el.querySelector('p')?.id); el.replaceWith(n.firstElementChild); }
/* 계절·날씨 꾸밈. 날씨는 내 위치가 아니라 설정에서 고른 도시의 지금 날씨만 받아 온다(좌표는 도시 한가운데, 개인 정보 안 보냄). 30분에 한 번 */
const WX_CITY = { 서울: [37.57, 126.98], 인천: [37.46, 126.71], 수원: [37.26, 127.03], 춘천: [37.88, 127.73], 강릉: [37.75, 128.88], 대전: [36.35, 127.38], 세종: [36.48, 127.29], 청주: [36.64, 127.49], 천안: [36.82, 127.11], 전주: [35.82, 127.15], 광주: [35.16, 126.85], 목포: [34.81, 126.39], 대구: [35.87, 128.6], 포항: [36.02, 129.34], 부산: [35.18, 129.08], 울산: [35.54, 129.31], 창원: [35.23, 128.68], 제주: [33.5, 126.53] };
const wxCodeKind = (c) => ([71, 73, 75, 77, 85, 86].includes(c) ? 'snow' : (c >= 51 && c <= 67) || (c >= 80 && c <= 82) || c >= 95 ? 'rain' : null);
function bzScene() {
  if (!window.BLife) return;
  const off = S.bzDeco === false, city = S.wxCity === undefined ? '서울' : S.wxCity, c = S.wxc;
  const fresh = c && c.city === city && Date.now() - c.at < 3 * 36e5;
  BLife.setScene({ weather: off || !city || !fresh ? null : wxCodeKind(c.code) });
  if (off || !city || !WX_CITY[city] || !navigator.onLine || (c && c.city === city && Date.now() - c.at < 30 * 6e4)) return;
  const [la, lo] = WX_CITY[city];
  fetch(`https://api.open-meteo.com/v1/forecast?latitude=${la}&longitude=${lo}&current=weather_code`).then((r) => r.json()).then((j) => {
    const code = j?.current?.weather_code; if (typeof code !== 'number') return;
    S.wxc = { at: Date.now(), city, code }; save(false); BLife.setScene({ weather: wxCodeKind(code) });
  }).catch(() => {});
}
function sheetDeco() {
  const off = S.bzDeco === false, city = S.wxCity === undefined ? '서울' : S.wxCity, k = !off && S.wxc && S.wxc.city === city ? wxCodeKind(S.wxc.code) : null;
  openSheet(`<h3 id="sheetTitle">버저 계절·날씨</h3>
    <p class="muted">철마다 버저 차림이 바뀌고, 눈·비가 오면 버저 머리 위에도 내려요.</p>
    <div class="seg" style="margin:14px 0 18px"><button data-act="deco-set" data-v="1" aria-pressed="${!off}">켜기</button><button data-act="deco-set" data-v="0" aria-pressed="${off}">끄기</button></div>
    ${off ? '' : `<h2 style="margin:0 0 10px">어디 날씨로 할까요</h2>
    <div class="chips">${Object.keys(WX_CITY).map((c) => `<button class="chip" data-act="wx-city" data-v="${c}" aria-pressed="${c === city}">${c}</button>`).join('')}<button class="chip" data-act="wx-city" data-v="" aria-pressed="${!city}">날씨는 끄기</button></div>
    <p class="small muted" style="margin:14px 2px 0">${city ? `지금 ${city}: ${k === 'snow' ? '눈' : k === 'rain' ? '비' : S.wxc && S.wxc.city === city ? '눈·비 없음' : '확인하는 중'} · ` : ''}내 위치는 쓰지 않아요. 고른 도시의 날씨만 받아 와요.</p>`}`);
}
function bzMood() { const over = S.budget && monthLeft() < 0; return over ? 'worry' : !completeness().missing && myTx().length ? 'good' : 'ok'; }
function bzIdleLoop() {
  if (!window.BLife) { setInterval(() => { if (!BUSY && T && !UI.bzOut && !RM() && document.visibilityState === 'visible') bzPlay('idle', T); }, 5600); return; }
  BLife.start({
    actor: bzActor, play: bzPlay, busy: () => BUSY > 0 || COIN_BUSY, rm: RM,
    ctx: () => ({ todo: $('#bzAsk.line') ? 1 : 0, mood: S.onboarded ? bzMood() : 'ok', sheet: !!$('#sheet.on'), hour: new Date().getHours() }),
    todoEl: () => $('#bzAsk.line'),               // 한 줄 말풍선이 있으면 가끔 그쪽을 빼꼼 본다
    emoteSide: () => !!$('#bzAsk, #payPeek') && bzActor() === T, // 머리 위에 말풍선이 떠 있으면 기호는 타일 왼쪽으로
    petEl: () => $('#bzTile'),
    deco: () => T, decoOff: () => S.bzDeco === false,
    onPet: () => { clearTimeout(UI.lpT); UI.lp = true; },
  });
  window.BZ = { play: bzPlay, actor: bzActor, feel };
  bzScene(); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') bzScene(); }); // 기기 점검·미리보기에서 동작을 직접 틀어 볼 때
}
function bzFree() {
  let f = $('#bzFree');
  let L = $('#bzLayer');
  if (!L) { L = document.createElement('div'); L.id = 'bzLayer'; L.setAttribute('aria-hidden', 'true'); document.body.appendChild(L); }
  L.style.height = '0px'; L.style.height = Math.max(document.documentElement.scrollHeight, scrollY + innerHeight) + 'px';
  if (!f) { f = document.createElement('div'); f.id = 'bzFree'; f.className = 'bzfree'; f.innerHTML = RG.badgerSVG('freeb', { sticker: true, vb: VB.join(' ') }); L.appendChild(f); Fb = RG.B(f); Fb.shadow.style.display = 'none'; f.querySelector('.dust').setAttribute('fill', '#52525b'); }
  return f;
}
// 발(svg 130,212)을 페이지 좌표 (x,y)에
function bzPlace(f, x, y) { const s = 150 / VB[2]; f.style.left = (x - (130 - VB[0]) * s) + 'px'; f.style.top = (y - (212 - VB[1]) * s) + 'px'; }
const tileXY = () => { const r = $('#bzTile')?.getBoundingClientRect(); return r ? [r.left + r.width / 2 + scrollX, r.top + 4 + scrollY] : [innerWidth - 47, innerHeight - 90 + scrollY]; };
// 디자인 flow.html leap() 그대로: 웅크림 → 홀쭉 발사 + 잔상 3장 → 멈칫 → 늘어나며 낙하 → 납작 착지 + 먼지
async function leap(dxp, dyp, h = 160) {
  const F = $('#bzFree'), b = Fb, sl = RG.sl, EO = RG.EO;
  const u = VB[2] / F.getBoundingClientRect().width, dx = dxp * u, dy = dyp * u, ap = Math.min(dy, 0) - h * u;
  b.face('ec'); b.a(b.earL, [{ transform: 'none' }, { transform: 'rotate(-28deg)' }], 180); b.a(b.earR, [{ transform: 'none' }, { transform: 'rotate(28deg)' }], 180);
  await b.a(b.rig, [{ transform: 'none' }, { transform: 'scale(1.24,.72)' }], 200); b.face('eo');
  const up = [{ transform: 'scale(1.24,.72)' }, { transform: `translate(${dx * 0.2}px,${ap * 0.45}px) scale(.64,1.45) rotate(${dx > 0 ? 8 : -8}deg)`, offset: 0.28 }, { transform: `translate(${dx * 0.55}px,${ap}px) scale(1,1) rotate(${dx > 0 ? 4 : -4}deg)` }];
  b.gh.forEach((g, i) => { g.animate(up, { duration: 330, delay: (i + 1) * 35, easing: 'cubic-bezier(.15,.85,.35,1)', fill: 'forwards' }); g.animate([{ opacity: 0 }, { opacity: g.dataset.o, offset: 0.15 }, { opacity: 0 }], { duration: 430, delay: (i + 1) * 35, fill: 'forwards' }); });
  b.a(b.earL, [{ transform: 'rotate(-28deg)' }, { transform: 'rotate(20deg) translateY(-10px)' }], 380); b.a(b.earR, [{ transform: 'rotate(28deg)' }, { transform: 'rotate(-20deg) translateY(-10px)' }], 380);
  await b.a(b.rig, up, 330, 'cubic-bezier(.15,.85,.35,1)'); await sl(90);
  b.a(b.earL, [{ transform: 'rotate(20deg) translateY(-10px)' }, { transform: 'rotate(-8deg) translateY(-16px)' }], 250); b.a(b.earR, [{ transform: 'rotate(-20deg) translateY(-10px)' }, { transform: 'rotate(8deg) translateY(-16px)' }], 250);
  await b.a(b.rig, [{ transform: `translate(${dx * 0.55}px,${ap}px) rotate(${dx > 0 ? 4 : -4}deg)` }, { transform: `translate(${dx}px,${dy}px) scale(.84,1.2)` }], 250, 'cubic-bezier(.5,0,.9,.5)');
  b.dust.forEach((d, i) => { const s2 = i % 2 ? 1 : -1; d.animate([{ opacity: 0.9, transform: `translate(${dx}px,${dy}px) scale(.4)` }, { opacity: 0, transform: `translate(${dx + s2 * (30 + i * 8)}px,${dy - 10 - i * 3}px) scale(1.4)` }], { duration: 480, easing: EO, fill: 'forwards' }); });
  b.a(b.earL, [{ transform: 'rotate(-8deg) translateY(-16px)' }, { transform: 'rotate(22deg) translateY(6px)' }, { transform: 'rotate(-6deg)' }, { transform: 'none' }], 600); b.a(b.earR, [{ transform: 'rotate(8deg) translateY(-16px)' }, { transform: 'rotate(-22deg) translateY(6px)' }, { transform: 'rotate(6deg)' }, { transform: 'none' }], 600);
  await b.a(b.rig, [{ transform: `translate(${dx}px,${dy}px) scale(1.34,.66)` }, { transform: `translate(${dx}px,${dy}px) scale(.9,1.1)`, offset: 0.35 }, { transform: `translate(${dx}px,${dy}px) scale(1.04,.97)`, offset: 0.65 }, { transform: `translate(${dx}px,${dy}px)` }], 560);
  await sl(60); rigReset(b); ghClear(b); F.style.left = (parseFloat(F.style.left) + dxp) + 'px'; F.style.top = (parseFloat(F.style.top) + dyp) + 'px';
}
async function bzOut() {
  const t = $('#bzTarget'); if (!t || UI.bzOut || UI.bzBusy) return;
  UI.bzBusy = true; S.bzDay = today(); save(false);
  t.classList.add('pulse2');
  if (RM() || !RG || !T) { UI.bzBusy = false; return; }
  BUSY++;
  try {
    const F = bzFree(), tile = ensureTile(), sl = RG.sl, EO = RG.EO; rigReset(T);
    // 머리 쑥 → 가장자리 짚고 웅크림 → 홀쭉하게 쏙 빠져나옴
    tile.classList.add('bzpeek'); await T.a(T.rig, [{ transform: 'none' }, { transform: 'scale(.92,1.08)' }], 260); await T.a(T.rig, [{ transform: 'scale(.92,1.08)' }, { transform: 'scale(1.1,.9)' }], 160);
    const [x, y] = tileXY(); bzPlace(F, x, y); rigReset(T); UI.bzOut = true; tile.classList.remove('bzpeek'); tile.classList.add('out');
    F.classList.add('on'); Fb.a(Fb.rig, [{ transform: 'translateY(120px) scale(.62,1.5)' }, { transform: 'translateY(-30px) scale(.8,1.25)', offset: 0.5 }, { transform: 'scale(1.15,.85)', offset: 0.78 }, { transform: 'none' }], 460, EO); await sl(700);
    if (!$('#bzTarget')) return;
    await RG.C.look(Fb);
    if (!$('#bzTarget')) return;
    const r = $('#bzTarget').getBoundingClientRect(); const tx = r.left + r.width * 0.66 + scrollX, ty = r.top + 2 + scrollY;
    await leap((tx - x) * 0.35, (ty - y) * 0.45, 90); await sl(80); if (!$('#bzTarget')) return; await leap((tx - x) * 0.65, (ty - y) * 0.55, 130);
    await RG.C.look(Fb);
  } finally { BUSY--; UI.bzBusy = false; if (UI.bzOut && !$('#bzTarget')) bzIn(); }
}
async function bzIn(happy) {
  if (!UI.bzOut || UI.bzBusy) return;
  UI.bzBusy = true; BUSY++;
  const F = bzFree(), tile = ensureTile();
  try {
    if (!RM()) {
      if (happy) { await RG.C.bounce(Fb); rigReset(Fb); }
      const fx = parseFloat(F.style.left) + (130 - VB[0]) * (150 / VB[2]), fy = parseFloat(F.style.top) + (212 - VB[1]) * (150 / VB[2]);
      const [hx, hy] = tileXY();
      await leap(hx - fx, hy - fy, 150);
      F.classList.add('under'); await Fb.a(Fb.rig, [{ transform: 'none' }, { transform: 'scale(1.2,.8)' }, { transform: 'translateY(260px) scale(.55,1.6)' }], 360, 'cubic-bezier(.5,0,.9,.5)');
    }
  } finally {
    F.classList.remove('on', 'under'); rigReset(Fb); UI.bzOut = false; tile.classList.remove('out');
    if (T && !RM()) T.a(T.rig, [{ transform: 'scale(.8,1.2)' }, { transform: 'scale(1.1,.9)', offset: 0.6 }, { transform: 'none' }], 460, RG.EO);
    BUSY--; UI.bzBusy = false;
  }
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function coinFly() {
  const t = UI.ateTx; UI.ateTx = null;
  if (t && (t.t === 'in' || t.t === 'refund')) { await feel('income'); return; }
  await bzPlay('eat', T);
  if (S.budget && monthLeft() < 0 && !UI.deflated) { UI.deflated = true; await bzPlay('deflate', T); await bzPlay('aww', T); }
  else if (t && SPENDS.has(t.t) && t.amt >= Math.max(100000, (S.budget || 0) * 0.08)) await bzPlay('gulp', T);
}

/* 설치 유도 (디자인 motion3 README '설치 유도')
   배너: 브라우저로 열 때마다 독 위. ✕ = 이번 방문 동안만 숨김. 앱으로 열려 있으면 절대 안 보임.
   큰 안내 시트: 깔고 싶어질 순간에만 최대 3번(첫 기록 직후, 3일째 방문, 자동 기록·알림 켜기). 설치하면 끝. */
const iosOther = () => isIOS() && /CriOS|FxiOS|EdgiOS|OPiOS|KAKAOTALK|NAVER|Instagram|FBAN|Line\//i.test(navigator.userAgent);
const instHidden = () => { try { return sessionStorage.getItem('ggb.instx') === '1'; } catch (e) { return !!UI.instx; } };
function instBar() {
  const show = S.onboarded && !isStandalone() && !S.installed && !instHidden() && !UI.instAsked; // 큰 설치 안내를 띄운 방문엔 띠는 안 보임 (둘이 겹치지 않게)
  let b = $('#instbar');
  const slot = $('#instSlot');
  if (!show || !slot) { b?.remove(); return; }
  if (b) { if (b.parentNode !== slot) slot.appendChild(b); return; }
  b = document.createElement('div'); b.id = 'instbar'; b.className = 'instbar'; b.setAttribute('role', 'region'); b.setAttribute('aria-label', '앱 설치');
  b.innerHTML = `<img class="ib-ic" src="icons/icon-192.png" alt="" width="38" height="38"><span class="ib-t"><b>홈 화면에 두기</b><small>앱처럼 바로 열려요</small></span><button class="btn primary ib-add" data-act="inst-open">추가</button><button class="ib-x" data-act="inst-later" aria-label="이번엔 닫기">${ic('x', 's')}</button>`;
  slot.appendChild(b);
}
function instAsk(why) {
  if (isStandalone() || S.installed || (S.instAsk || 0) >= 3 || $('#sheet.on')) return false;
  S.instAsk = (S.instAsk || 0) + 1; UI.instAsked = true; save(false); instBar(); instOpen(why); return true;
}
function instOpen(why) {
  if (deferredPrompt && !isIOS()) {
    const dp = deferredPrompt; deferredPrompt = null; dp.prompt();
    dp.userChoice?.then((r) => { if (r.outcome === 'accepted') { S.installed = true; save(false); instBar(); } });
    return;
  }
  sheetInstallGuide(why);
}
function sheetInstallGuide(why) {
  const home = `<div class="ih-home" aria-hidden="true">${'<i></i>'.repeat(7)}<i class="ih-me"><img src="icons/icon-192.png" alt=""></i></div>`;
  const lead = why ? `<p class="muted">${esc(why)}</p>` : '<p class="muted">스토어 없이 바로 깔려요. 아이콘을 누르면 앱처럼 열려요.</p>';
  if (iosOther()) {
    openSheet(`<div class="iosinst">${home}<h3 id="sheetTitle" class="bigtitle">사파리에서 열어야<br>둘 수 있어요</h3>${lead}
      <ol class="ih-steps"><li class="on">주소를 복사해요.</li><li>사파리를 열고 붙여넣어요.</li></ol>
      <button class="btn primary block" data-act="inst-copy">${ic('copy', 's')}주소 복사</button>
      <button class="btn block line" data-act="welcome-later" style="margin-top:10px">나중에</button></div>`);
    return;
  }
  if (isIOS()) {
    openSheet(`<div class="iosinst">${home}<h3 id="sheetTitle" class="bigtitle">홈 화면에 Budger 두기</h3>${lead}
      <ol class="ih-steps"><li class="on" data-ih="1">아래쪽 <b>공유</b> <span class="ios-share" aria-hidden="true">${ic('share', 's')}</span> 누르기</li><li data-ih="2"><b>홈 화면에 추가</b> › 오른쪽 위 <b>추가</b></li></ol>
      <button class="btn block line" data-act="welcome-later">나중에</button>
      <div class="ih-arrow" aria-hidden="true">${ic('down')}</div></div>`);
    return;
  }
  openSheet(`<div class="iosinst">${home}<h3 id="sheetTitle" class="bigtitle">홈 화면에 Budger 두기</h3>${lead}
    <ol class="ih-steps"><li class="on">주소창 옆 메뉴 <b>⋮</b> 누르기</li><li><b>앱 설치</b> 또는 <b>홈 화면에 추가</b></li></ol>
    <button class="btn block line" data-act="welcome-later">나중에</button></div>`);
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') return;
  const two = $('.iosinst [data-ih="2"]');
  if (two && !two.classList.contains('on')) { $('.iosinst [data-ih="1"]')?.classList.add('done'); two.classList.add('on'); $('.iosinst')?.classList.add('step2'); }
});
function instVisit() {
  const now = Date.now();
  if (!S.onboarded) return;
  if (!S.firstSeen) { S.firstSeen = now; save(false); return; }
  if (!S.instDay3 && now - S.firstSeen >= 2 * 864e5) { S.instDay3 = true; save(false); if (!wide()) setTimeout(() => instAsk(), 1200); }
}
function afterRender() {
  UI._lastTab = UI.tab;
  ensureTile(); placeTile(); bzAsk();
  if (couple() && S.hh && !S.shareAns && S.shareAskAt !== today() && !$('#sheet.on')) setTimeout(() => { if (!$('#sheet.on') && !S.shareAns && S.shareAskAt !== today()) sheetShareAsk(); }, 900);
  { const m = completeness().missing; if (UI.lastMiss > 0 && m === 0 && myTx().length) setTimeout(() => (UI.bzOut ? bzIn(true) : window.BLife ? feel('done') : bzPlay('bounce', T)), 300); UI.lastMiss = m; }
  instBar();
  if (UI.bzOut && !UI.bzBusy && !$('#bzTarget')) bzIn();
  // 재설계: 버저는 늘 독 가운데 타일 안(결제 추천). 밖으로 나가 타일이 '+'가 되는 동작은 끔
  pullHint();
  if (UI.jump) { const el = $(`[data-day="${UI.jump}"]`); UI.jump = null; if (el && wide()) el.scrollIntoView({ block: 'start', behavior: RM() ? 'auto' : 'smooth' }); else if (el) scrollTo({ top: el.getBoundingClientRect().top + scrollY - 80, behavior: RM() ? 'auto' : 'smooth' }); }
  rollNumbers();
  if (UI.ate && Date.now() - UI.ate < 800) { UI.ate = 0; coinFly(); }
  const q = $('#q');
  if (q) q.addEventListener('input', () => { UI.q = q.value; $('#bres').innerHTML = bookRes(); });
}
document.addEventListener('click', async (e) => {
  const el = e.target.closest('[data-taxcheck],[data-tipopen],button,[data-scope],[data-stcat],label.pitem,[data-ibedit],.hero2,.ver[data-act]');
  if (!el) return;
  if (UI.bzOut && el.closest('#bzTarget')) setTimeout(() => bzIn(completeness().missing === 0), 120);
  if (el.dataset.calday) { sheetDay(el.dataset.calday); return; }
  const d = el.dataset;
  if (d.stcat && UI.st) { UI.st.cat = d.stcat; stRender(); return; }
  if (d.tab) { if (d.tab === 'set') UI.setSub = d.sub || null; if (['home', 'list', 'stats', 'today'].includes(d.tab)) { UI.tab = 'book'; UI.book = d.tab; } else UI.tab = d.tab; render(); scrollTo(0, 0); feel('tab', { dir: -1 }); return; }
  if (d.book) { UI.book = d.book; render(); return; }
  if (d.q !== undefined && el.closest('.rank')) { UI.q = d.q; UI.book = 'list'; render(); scrollTo(0, 0); return; }
  if (d.loan) { sheetLoan(d.loan); return; }
  if (d.rc) { F._rc = d.rc; $('.rc-choice')?.remove(); saveTx(); if (d.rc === 'all') toast('앞으로도 이렇게 적을게요'); return; }
  if (d.quiet) { (S.quietOk ||= {})[d.quiet] = true; save(false); closeSheet(); render(); toast('알겠어요. 그날은 다 들어온 걸로 할게요'); return; }
  if (d.recadd) { const r = S.recur.find((x) => x.id === d.recadd); if (r) { const t = { ...r.tpl, id: uid(), date: d.date, recurId: r.id, created: Date.now(), updated: Date.now(), source: 'recurring', status: 'confirmed' }; S.txs.push(t); save(); render(); toast(afterLine([t]) || '기록했어요', () => { t.deleted = true; save(); render(); }); } return; }
  if (d.asset !== undefined) { const a = S.assets[+d.asset]; const v = prompt(`${a.name} 지금 가치 (비우면 삭제)`, a.value.toLocaleString('ko-KR')); if (v === null) return; const pv = GGBCore.parseAmount(v); if (pv) a.value = pv.amt; else S.assets.splice(+d.asset, 1); save(false); render(); return; }
  if (d.loandraft) { sheetLoan(null, JSON.parse(d.loandraft)); return; }
  if (d.lkind) { readLoan(); const old = LOAN_KIND[LF.kind]; LF.kind = d.lkind; if (!LF.name || LF.name === old) LF.name = LOAN_KIND[d.lkind]; if (d.lkind === 'overdraft' || d.lkind === 'credit') LF.method = LF.method === 'annuity' && d.lkind === 'overdraft' ? 'bullet' : LF.method; sheetLoan(LF._new ? null : LF.id, LF._new ? LF : null); return; }
  if (d.lmethod || d.lowner || d.lshare) { readLoan(); if (d.lmethod) LF.method = d.lmethod; if (d.lowner) LF.owner = d.lowner; if (d.lshare) LF.share = d.lshare; const keep = { ...LF }; if (!LF._new) { const i = S.loans.findIndex((l) => l.id === LF.id); S.loans[i] = { ...keep }; delete S.loans[i]._new; } sheetLoan(LF._new ? null : LF.id, LF._new ? keep : null); return; }
  if (d.say) { badgerSay(d.say); return; }
  if (d.fbsend) { const m = S.chat.find((x) => x.id === d.fbsend); if (m && !m.sent) { m.sent = true; await fbSend(m.q, UI.fbFrom || 'badger'); save(false); sheetBadger(); } return; }
  if (d.fbno) { const m = S.chat.find((x) => x.id === d.fbno); if (m) { m.no = true; save(false); sheetBadger(); } return; }
  if (d.fbscr) { UI.fbScr = d.fbscr; $$('[data-fbscr]').forEach((b) => b.setAttribute('aria-pressed', b === el)); return; }
  if (d.fblike) { fbLike(d.fblike); return; }
  if (d.impacc) { sheet.dataset.impacc = d.impacc; $$('[data-impacc]').forEach((b) => b.setAttribute('aria-pressed', b === el)); const f = $('#impFile')?.files?.[0]; if (f) readImport(f); return; }
  if (d.key) { feedKey(d.key); return; }
  if (d.pkey) { payKey(d.pkey); return; }
  if (d.tipopen) { e.stopPropagation(); e.preventDefault(); sheetTip(d.tipopen); return; }
  if (d.sme) { const [k, v] = d.sme.split(':'); S.sme = { ...(S.sme || {}), [k]: v === 'true' ? true : v === 'false' ? false : v, at: today() }; save(false); sheetTip('sme-worker-exemption'); return; }
  if (d.tip) { sheetTip(d.tip); return; }
  if (d.famrel) { famRead(); FM.rel = d.famrel; if (d.famrel === 'parent' || d.famrel === 'spouse' || d.famrel === 'childSpouse') FM.adult = true; sheetFamily($('[data-act=fam-add]')?.dataset.from); return; }
  if (d.famflag) { famRead(); FM[d.famflag] = !FM[d.famflag]; sheetFamily($('[data-act=fam-add]')?.dataset.from); return; }
  if (d.famdel != null) { const p = S.family[+d.famdel]; if (p && confirm(`${p.name} 지울까요?`)) { S.family.splice(+d.famdel, 1); S.famChangedAt = today(); save(false); sheetFamily($('[data-act=fam-add]')?.dataset.from); } return; }
  if (d.txrow) { txRowOpen(d.txrow); return; }
  if (d.memotag) { const m = $('#fMemo'); if (!m) return; const parts = m.value.split('·').map((x) => x.trim()).filter(Boolean), k = parts.indexOf(d.memotag); if (k >= 0) parts.splice(k, 1); else parts.push(d.memotag); m.value = parts.join(' · '); readTx(); txRowSync(); el.setAttribute('aria-pressed', String(k < 0)); return; }
  if (d.prfok || d.prftax || d.prfme) { const t = S.txs.find((x) => x.id === (d.prfok || d.prftax || d.prfme)); if (t) { if (d.prfok) t.receipt = true; else if (d.prftax) t.proofKind = '세금계산서'; else t.biz = false; t.updated = Date.now(); save(); render(); sheetProof(); toast(d.prfme ? '개인 지출로 뺐어요' : '증빙 있음으로 표시했어요'); } return; }
  if (d.taxcheck) { e.stopPropagation(); e.preventDefault(); const t = S.txs.find((x) => x.id === d.taxcheck); if (t) { const m = GGBBiz.classifyExpense(t, acc(t.acc), GGBTax.RULES.bizExpense || {}, { entYear: entYear() }); const txt = `${t.date} ${t.merchant || ''} ${won(t.amt)} · ${acc(t.acc)?.name || ''}\n메모: ${m ? m.line : ''}\n확인할 것: 이 지출의 사업 관련 비율과 증빙\n(${GGBTax.RULES.year}년 귀속 규칙 기준 일반 정보)`; navigator.clipboard?.writeText(txt).then(() => toast('요약을 복사했어요'), () => toast('복사하지 못했어요')); } return; }
  if (d.dropok != null) { const x = (UI.drops || [])[+d.dropok]; if (!x) return; const n = ingestTexts([{ text: x.text, at: x.at, maybe: true }], 'android', '알림'); el.disabled = true; el.textContent = n ? '넣었어요' : '못 읽었어요'; return; }
  if (d.pnear != null) { const n = (PY && PY.near || [])[+d.pnear]; if (!n) return; const on = PY.merchant !== n.name; PY.merchant = on ? n.name : ''; PY.place = on ? n.place : ''; $$('[data-pnear]').forEach((b) => b.setAttribute('aria-pressed', String(on && b === el))); $$('[data-pplace]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.pplace === PY.place))); payRender(); return; }
  if (d.pplace) { PY.place = d.pplace; PY.merchant = ''; $$('[data-pnear]').forEach((b) => b.setAttribute('aria-pressed', 'false')); PY.guessed = false; const gh = $('#payGuess'); if (gh) gh.hidden = true; $$('[data-pplace]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.pplace === PY.place))); payRender(); return; }
  if (d.lkkind) { LK.kind = d.lkkind; LK.org = LINK_ORGS[d.lkkind][0][0]; sheetLink(); return; }
  if (d.lkorg) { LK.org = d.lkorg; $$('[data-lkorg]').forEach((b) => b.setAttribute('aria-pressed', b === el)); return; }

  if (d.linkdel) { const l = (S.links || []).find((x) => x.id === d.linkdel); if (l && confirm(`${l.name} 연결을 끊을까요? 가져온 기록은 그대로 남아요.`)) { codef({ op: 'disconnect', kind: l.kind, org: l.org, connectedId: S.linkCid }).catch(() => {}); S.links = S.links.filter((x) => x !== l); save(false); sheetLink(); } return; }
  if (d.fdcat) { FD.cat = d.fdcat; $$('[data-fdcat]').forEach((b) => b.setAttribute('aria-pressed', b === el)); return; }
  if (d.fdus !== undefined) { FD.forUs = d.fdus === '1'; $$('[data-fdus]').forEach((b) => b.setAttribute('aria-pressed', b === el)); return; }
  if (d.ev) { sheetEvent(d.ev); return; }
  if (d.sharea) { shareAnswer(d.sharea); return; }
  if (d.evkind) { readEvent(); EF.kind = d.evkind; EF._keep = true; sheetEvent(); return; }
  if (el.id === 'eYear') { EF.yearly = !EF.yearly; el.setAttribute('aria-checked', EF.yearly); return; }
  if (d.bf) { const F = (UI.bf ||= {}), x = $('.bf')?.scrollLeft || 0; F[d.bf] = F[d.bf] === d.k ? '' : d.k; render(); const n = $('.bf'); if (n) n.scrollLeft = x; $(`[data-bf="${d.bf}"][data-k="${d.k}"]`)?.focus({ preventScroll: true }); return; }
  if (d.lscope) { UI.lscope = d.lscope; UI.scope = d.lscope === 'us' ? 'us' : 'all'; render(); return; }
  if (d.peeksay) { S.peekDay = today(); save(false); badgerSay(d.peeksay); return; }
  if (d.bok) { const m = S.chat.find((x) => x.id === d.bok); const list = (m?.ids || []).map((id) => S.txs.find((t) => t.id === id)).filter((t) => t && t.status === 'inbox' && !t.deleted); if (list.length) confirmMany(list, `${list.length}건 기록했어요`); return; }
  if (d.scope && el.closest('.hero')) { UI.tab = 'book'; UI.book = 'list'; UI.scope = d.scope; render(); scrollTo(0, 0); return; }
  if (d.scope) { UI.scope = d.scope; render(); return; }
  if (d.type) { UI.type = d.type; render(); return; }
  if (d.tx) { if (d.partner) viewPartnerTx(d.tx); else sheetTx(S.txs.find((t) => t.id === d.tx)); return; }
  if (d.mode) { S.me.mode = d.mode; S.me.updated = Date.now(); save(); render(); return; }
  if (d.ttype) { readTx(); if (d.ttype !== 'spend' && F._cur) { F._cur = ''; delete F.fx; } F.t = d.ttype; F.cat = ''; delete F._catTouched; if (d.ttype === 'charge') { F.to = S.accs.find((a) => a.kind === 'local')?.id || ''; F.acc = S.accs.find((a) => a.kind === 'bank')?.id; } if (d.ttype === 'xfer' && acc(F.acc)?.kind !== 'bank') { const b = liveAccs().filter((a) => a.kind === 'bank'); F.acc = (b.find((a) => a.owner === 'me') || b[0])?.id || F.acc; if (F.to === F.acc) F.to = ''; } drawTxSheetKeepFocus(); return; }
  if (d.cat) { const grid = !$('#fAmt'); readTxSafe(); F.cat = d.cat; F._catTouched = true; F._row = ''; if (grid) drawTxSheet(); else drawTxSheetKeepFocus(); return; }
  if (d.who) { readTx(); const w = d.who; F.backTouched = true;
    if (w === 'split') { UI.split = null; sheetSplit(); return; }
    if (w === 'work') { F._row = 'who'; F.back = { who: 'work', amt: F.amt, got: F.back?.who === 'work' ? F.back.got || 0 : 0 }; F.forUs = false; }
    else { F._row = ''; delete F.back; F.forUs = w === 'us'; F._usTouched = true; if (F.forUs && !F._shareTouched) F.share = 'full'; }
    drawTxSheetKeepFocus(); return; }
  if (d.splitn) { const sp = UI.split; sp.n = d.splitn === 'more' ? Math.max(7, sp.n + 1) : +d.splitn; sp.my = null; sp.names = sp.names.slice(0, sp.n - 1); sheetSplit(); return; }
  if (d.splitname) { const sp = UI.split, i = sp.names.indexOf(d.splitname); if (i >= 0) sp.names.splice(i, 1); else if (sp.names.length < sp.n - 1) sp.names.push(d.splitname); else toast(`${sp.n}명이면 ${sp.n - 1}명한테 받아요`); sheetSplit(); return; }
  if (d.pgpick) { const t = S.txs.find((x) => x.id === d.pgid); if (t) { pgSet(t, d.pgpick); save(); closeSheet(); render(); toast(`${d.pgpick}${josa(d.pgpick, '으로', '로')} 적었어요`); } return; }
  if (d.owed) { sheetOwedClose(d.owed); return; }
  if (d.owedhow) { owedHow(d.owedhow); return; }
  if (d.owedin) { owedHow('in', d.owedin); return; }
  if (d.catedit) { sheetCat(d.catedit); return; }
  if (d.catic) { const c = S.cats.find((x) => x.id === d.catid); if (c) { c.ic = d.catic; save(false); sheetCat(c.id); render(); } return; }
  if (d.catgrp) { const c = S.cats.find((x) => x.id === d.catid); if (c) { c.grp = d.catgrp; save(false); sheetCat(c.id); } return; }
  if (d.catmerge) { sheetCat(d.catmerge, 'merge'); return; }
  if (d.catinto) { const a = cat(d.catfrom), b = cat(d.catinto), snap = JSON.stringify({ txs: S.txs, cats: S.cats, mmap: S.mmap, recur: S.recur, pgmap: S.pgmap }); const n = catMerge(d.catfrom, d.catinto); sheetCats(b.kind); render(); toast(`${a.name} ${n}건을 ${b.name}${josa(b.name, '으로', '로')} 합쳤어요`, () => { Object.assign(S, JSON.parse(snap)); save(); sheetCats(b.kind); render(); }); return; }
  if (d.stgrp && UI.st) { UI.st.grp = d.stgrp; stRender(); return; }
  if (d.acc2) { readTx(); F._row = ''; F.acc = d.acc2; if (!F._shareTouched) F.forUs = acc(d.acc2)?.owner === 'us'; drawTxSheetKeepFocus(); return; }
  if (d.share) { readTx(); F._row = ''; F.share = d.share; F._shareTouched = true; drawTxSheetKeepFocus(); return; }
  if (el.id === 'fUs') { readTx(); F.forUs = !F.forUs; F._usTouched = true; if (F.forUs && !F._shareTouched) F.share = 'full'; drawTxSheetKeepFocus(); return; }
  if (d.inst !== undefined) { readTx(); F.install = +d.inst; drawTxSheetKeepFocus(); return; }
  if (el.id === 'fRep') { readTx(); F.repeat = !F.repeat; drawTxSheetKeepFocus(); return; }
  if (d.rdel) { const r = S.recur.find((x) => x.id === d.rdel); r.off = true; save(false); sheetRecur(); render(); toast('반복을 멈췄어요. 이미 기록된 내역은 그대로예요'); return; }
  if (d.dk) { if (d.dk === 'later') deckLater(); else deckFly(d.dk === 'yes'); return; }
  if (d.ibok) { inboxOk(d.ibok); return; }
  if (d.ibno) { inboxNo(d.ibno); return; }
  if (d.stpk) { UI.stPk = d.stpk; UI.st.cat = null; stRender(); return; }
  if (d.catk) { sheetCats(d.catk); return; }
  if (d.catoff) { const c = S.cats.find((x) => x.id === d.catoff); if (c) { c.off = !c.off; save(false); sheetCat(c.id); } return; }
  if (d.ibedit) { if (el.closest('.icard')?.dataset.swiped) return; sheetTx(S.txs.find((t) => t.id === d.ibedit)); return; }
  if (d.radar) {
    if (d.v === 'yes') {
      const c = GGBCore.radar(myTx(), today()).find((x) => x.key === d.radar);
      if (c) { const tpl = { t: c.t, amt: c.amt, merchant: c.merchant, cat: c.cat, acc: c.acc, forUs: false, share: defaultShare(c.cat, c.acc), memo: '', time: '' }; S.recur.push({ id: uid(), rule: { freq: 'm', day: c.day }, last: c.lastDate, auto: false, tpl }); toast('고정 지출로 등록했어요'); }
    } else S.radarSeen.push(d.radar);
    save(false); render(); return;
  }
  if (d.acc) { sheetAcc(d.acc); return; }
  if (d.akind) { $$('[data-akind]').forEach((b) => b.setAttribute('aria-pressed', b === el)); sheet.dataset.akind = d.akind; accKindUI(d.akind); return; }
  if (d.biztype) { S.biz.type = d.biztype; save(false); sheetBiz(); render(); return; }
  if (d.bizsec) { S.biz.sector = d.bizsec; save(false); sheetBiz(); render(); return; }
  if (d.bizacc) { const a = acc(d.bizacc); a.biz = !a.biz; save(false); sheetBiz(); render(); return; }
  if (el.id === 'fBiz') { readTx(); F.biz = !F.biz; F._bizTouched = true; drawTxSheetKeepFocus(); return; }
  if (el.id === 'aUs' || el.id === 'aBiz') { el.setAttribute('aria-checked', el.getAttribute('aria-checked') !== 'true'); return; }
  if (d.rule) { const [k, id] = d.rule.split(':'); const o = k === 'acc' ? acc(id) : S.cats.find((c) => c.id === id); o.share = d.v; save(false); el.parentElement.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', b === el)); return; }
  if (d.edpick) { const m = S.chat.find((x) => x.id === d.edpick); if (m) { editDo(m, d.id); sheetBadger(); } return; }
  if (d.edundo) { const m = S.chat.find((x) => x.id === d.edundo); if (m) editUndo(m); return; }
  if (d.askq) { askSend(d.askq); return; }
  if (d.askans) { const a = (S.asks || []).find((x) => x.id === d.askans), v = ($('#ans-' + d.askans)?.value || '').trim(); if (a && v) { a.ans = v.slice(0, 80); a.updated = Date.now(); a.edited = true; save(); toast('답했어요'); sheetAsks(); render(); } return; }
  if (d.copy) { copy(d.copy); return; }
  if (d.shareurl) { shareText(`${pName()}님, Budger(버저) 가계부에서 같이 써요. 이 링크를 열면 연결돼요.`, d.shareurl); return; }
  if (d.cydel) { cySet(GGBCycle.unstart(S.cycle, d.cydel), `${md(d.cydel)} 시작 기록을 지웠어요`); return; }
  if (d.cyday) { CY.d = d.cyday; sheetCycle(true); return; }
  if (d.cyundo) { const m = S.chat.find((x) => x.id === d.cyundo); if (m) cyUndo(m); return; }
  if (d.cylog) { const [k, v] = d.cylog.split(':'); cyLog(d.cyon || CY.d, k, k === 's' ? v : +v); return; }
  if (d.gdel) { const g = S.goals.find((x) => x.id === d.gdel); g.deleted = true; g.updated = Date.now(); g.edited = true; save(); sheetGoals(); render(); return; }
  if (d.gadd) { const g = S.goals.find((x) => x.id === d.gadd); const was = (g.saved || 0) >= (g.target || Infinity); g.saved = (g.saved || 0) + +d.v; if (!was && g.target && g.saved >= g.target) setTimeout(() => bzPlay('flip', T), 400); g.updated = Date.now(); g.edited = true; save(); sheetGoals(); render(); return; }
  if (d.smode) { readSettleInputs(); S.settle.mode = d.smode; sheetSettle(); return; }
  if (d.settlemsg) { shareText(d.settlemsg); return; }
  if (d.ratio) { $('#ratio').value = d.ratio; $('#ratio').dispatchEvent(new Event('input')); return; }
  if (d.ob) return onboardAct(d.ob);
  if (d.obmode && OB.sample) { OB.mode = d.obmode; onboardAct('done'); return; }
  if (d.obsex !== undefined) { OB.name = $('#obName')?.value || OB.name; OB.pname = $('#obP')?.value || OB.pname; OB.sex = d.obsex; renderOnboard(); return; }
  if (d.obmode) { OB.name = $('#obName')?.value || OB.name; OB.pname = $('#obP')?.value || OB.pname; OB.monthly = $('#obM')?.value || OB.monthly; OB.mode = d.obmode; renderOnboard(); return; }
  const act = d.act; if (!act) return;
  switch (act) {
    case 'cal': UI.cal = !UI.cal; render(); break;
    case 'findq': UI.tab = 'book'; UI.cal = false; UI.srch = true; UI.bf = {}; UI.q = el.dataset.q || ''; closeSheet(); render(); scrollTo(0, 0); break;
    case 'srch': if (wide()) { $('#q')?.focus(); break; } bookSwap(!UI.srch); if (UI.srch) $('#q')?.focus({ preventScroll: true }); break;
    case 'stats': sheetStats(d.ym); break;
    case 'st-prev': stMove(-1); break;
    case 'st-next': stMove(1); break;
    case 'st-back': UI.st.cat = null; stRender(); break;
    case 'ym-1': if (UI.tab === 'book') bookGo(-1); else UI.ym = ymShift(UI.ym, -1); render(); break;
    case 'ym+1': if (UI.tab === 'book') bookGo(1); else UI.ym = ymShift(UI.ym, 1); render(); break;
    case 'add': { // 한 칸에 쓰던 글이 있으면 칸에 채워 이어 적는다
      const w = el.classList.contains('putmore') && $('#dIn')?.value.trim(), r = w ? handNL(w, d.date ? { date: d.date } : {})[0] : null;
      sheetTx(null, { ...(d.date ? { date: d.date } : {}), ...(r ? { amt: r.amt, merchant: r.merchant, date: r.date } : {}) }); break; }
    case 'lscope': UI.lscope = UI.lscope === 'us' ? 'me' : 'us'; render(); break;
    case 'tax-go': closeSheet(); UI.tab = 'fin'; render(); setTimeout(() => { const el = $('#finTax'); if (!el) { sheetTaxPick(); return; } scrollTo({ top: el.getBoundingClientRect().top + scrollY - 70, behavior: RM() ? 'auto' : 'smooth' }); }, 60); break;
    case 'loan-new': sheetLoan(null); break;
    case 'loan-save': { readLoan(); if (!LF.bal || !LF.months) { toast('남은 원금과 기간을 적어 주세요'); break; } const L = { ...LF }; const isNew = L._new; delete L._new; if (!L.last) L.last = addDays(today(), -1); const i = S.loans.findIndex((l) => l.id === L.id); if (i >= 0) S.loans[i] = L; else S.loans.push(L); save(false); closeSheet(); UI.tab = 'fin'; render(); toast(isNew ? `${L.name} 등록했어요 · 월 ${won(loanRow(L).pay)}` : '저장했어요'); break; }
    case 'loan-done': { const L = S.loans.find((l) => l.id === LF.id); if (!L) break; const was = !!L.done, last = L.last; L.done = !was; if (L.done) L.doneAt = today(); else { delete L.doneAt; L.last = addDays(today(), -1); } save(false); closeSheet(); render(); toast(L.done ? `${L.name} 다 갚았어요. 기록은 남겨 둘게요` : `${L.name} 다시 챙길게요`, () => { L.done = was; L.last = last; save(false); render(); }); break; }
    case 'loan-del': { const i = S.loans.findIndex((l) => l.id === LF.id); if (i < 0) break; const old = S.loans[i]; S.loans.splice(i, 1); save(false); closeSheet(); render(); toast(`${old.name}을 목록에서 뺐어요`, () => { S.loans.splice(i, 0, old); save(false); render(); }); break; }
    case 'loan-prepay': { readLoan(); const a = GGBCore.parseAmount($('#pAmt').value || ''); if (!a) { toast('갚을 금액을 적어 주세요'); break; } const r = GGBCore.loanPrepay(LF, a.amt, d.pmode, parseFloat($('#pFee').value) || 0);
      $('#pOut').innerHTML = `<p class="result">이자 <b class="num">${won(r.saved)}</b> 줄어요${r.fee ? `, 수수료 ${won(r.fee)} 빼면 <b class="num">${won(r.net)}</b>` : ''}. ${d.pmode === 'term' ? `완납이 ${r.monthsBefore - r.monthsAfter}개월 빨라져요.` : `월 납입이 ${won(r.payBefore)} → ${won(r.payAfter)}로 줄어요.`}</p>`; break; }
    case 'loan-refi': { readLoan(); const nr = parseFloat($('#rRate').value); if (!nr) { toast('새 금리를 적어 주세요'); break; } const fee = GGBCore.parseAmount($('#rFee').value || '')?.amt || 0; const r = GGBCore.loanRefi(LF, nr, fee);
      $('#rOut').innerHTML = `<p class="result">${r.net > 0 ? `갈아타면 남은 기간 동안 <b class="num">${won(r.net)}</b> 아껴요` : `갈아타도 <b class="num">${won(-r.net)}</b> 손해예요`} (이자 ${wonK(r.before)} → ${wonK(r.after)}, 비용 ${wonK(fee)}).</p>`; break; }
    case 'csv': exportCSV(); break;
    case 'trust': sheetTrust(); break;
    case 'feed': sheetFeed(); break;
    case 'pay': sheetPay(); break;
    case 'pay-open': sheetPay({ place: d.place, amt: +d.amt || 0 }); break;
    case 'pay-go': payGo(); break;
    case 'exp-noti': try { window.BudgerNative.askNotiPost(); } catch {} setTimeout(sheetExp, 1500); break;
    case 'pay-wifi-on': S.wifiAsk = true; save(false); el.remove(); try { window.BudgerNative.askFineLoc(); } catch {} break;
    case 'pay-keys': if (PY) { PY.keys = true; payHead(); } break;
    case 'pay-other': if (PY) { const all = GGBAdvisor.PLACES.map((x) => x.id); PY.cands = PY.cands.length ? all : [...new Set([PY.place, ...PY.guess.top.map((x) => x.id), 'conv', 'cafe', 'food'])].filter(Boolean).slice(0, 3); PY.guessed = false; payHead(); payRender(); } break;
    case 'pay-wallet': { const B = window.BudgerNative; const ok = B && typeof B.openPay === 'function' && B.openPay(el.dataset.pkg || ''); closeSheet(); if (!ok) toast('결제 앱을 못 열었어요'); break; }
    case 'pay-done': closeSheet(); break;
    case 'pay-near': payNear(); break;
    case 'feed-go': feedGo(); break;
    case 'import': sheetImport(); break;
    case 'link': sheetLink(); break;
    case 'link-go': linkGo(); break;
    case 'shot': sheetShot(); break;
    case 'put': putIn('', d.date); break;
    case 'import-go': { const list = IMP || []; if (!list.length) break; { const a2 = sheet.dataset.impacc; if (a2) for (const t of list) if (!t._cardAcc) t.acc = a2; } const check = SHOT.length && (shotOff() || SHOT.some((x) => x.unverified)); { const used = new Set(list.map((t) => t.acc)); for (const a of NEWACC) if (used.has(a.id) && !S.accs.some((x) => x.id === a.id)) S.accs.push(a); NEWACC = []; } for (const t of list) { delete t._cardAcc; if (t._icon) { t.iconK = t._icon; delete t._icon; } t.status = check || t.askBig || t.askName || (t.fx && !t.fx.settled) ? 'inbox' : 'confirmed'; t.source = 'import'; S.txs.push(t); } topupSweep(); IMP = null; SHOT = []; save(); closeSheet(); render(); toast(check ? `${list.length}건을 확인할 거에 넣었어요` : `${list.length}건 채웠어요`, () => { for (const t of list) t.deleted = true; save(); render(); }); break; }
    case 'ev-new': EF = d.date ? { id: uid(), title: '', date: d.date, kind: 'anniv', yearly: true, amt: 0, _new: true, _keep: true } : null; sheetEvent(); break;
    case 'ev-save': { readEvent(); if (!EF.title) { toast('이름을 적어 주세요'); break; } const isNew = EF._new; delete EF._new; EF.updated = Date.now(); EF.edited = true; if (isNew) S.events.push(EF); else Object.assign(S.events.find((x) => x.id === EF.id), EF); save(); closeSheet(); render(); toast(isNew ? '달력에 넣었어요' : '고쳤어요'); break; }
    case 'ev-del': { const e = S.events.find((x) => x.id === EF.id); if (e) { e.deleted = true; e.updated = Date.now(); e.edited = true; save(); } closeSheet(); render(); toast('지웠어요', () => { e.deleted = false; e.updated = Date.now(); save(); render(); }); break; }
    case 'ailog': sheetAiLog(); break;
    case 'devices': sheetDevices(); break;
    case 'account': sheetAccount(); break;
    case 'sheet-close': closeSheet(); break;
    case 'google-in': case 'google-out': case 'dev-toggle': case 'dev-now': case 'dev-del': case 'acct-del': accountAct(act); break;
    case 'unlink': if (confirm('이 폰에서 공유 연결을 끊을까요? 기록은 그대로 남아요.')) { S.hh = null; S.sync = { pushed: 0, cursor: 0, last: 0 }; save(false); closeSheet(); render(); toast('연결을 끊고 이 폰의 공유 키를 지웠어요'); } break;
    case 'wipe': sheetWipe(false); break;
    case 'wipe-go': sheetWipe(true); break;
    case 'wipe-final': wipeAll(); break;
    case 'feedback': sheetFeedback(); break;
    case 'changelog': S.peekDay = today(); UI.peekGone = true; save(false); render(); sheetChangelog(); break;
    case 'promise': sheetPromise(); break;
    case 'asset-new': { const n = prompt('무엇인가요? (예: 우리 집, 전세보증금, 미국 주식, 자동차)', '우리 집'); if (!n) break; const v = GGBCore.parseAmount(prompt('지금 가치는 얼마쯤이에요? (예: 5억)') || ''); if (!v) break;
      const a = { name: n.trim(), value: v.amt, ...assetKind(n) };
      if (a.kind === 'house' || a.kind === 'stock') { const c = GGBCore.parseAmount(prompt('산 값은요? 모르면 비워 두세요 (절세팁을 맞추는 데만 써요)') || ''); if (c) a.cost = c.amt; }
      (S.assets ||= []).push(a); save(false); render(); break; }
    case 'payday': sheetPayday(); break;
    case 'mb-pick': { const pay = el.dataset.base === 'pay'; for (const b of document.querySelectorAll('#mbSeg button')) b.setAttribute('aria-pressed', String(b === el)); $('#mbPay').hidden = !pay; $('#mbCal').hidden = pay; break; }
    case 'payday-save': { const pay = $('#mbSeg [data-base=pay]').getAttribute('aria-pressed') === 'true', d = parseInt($('#pdDay').value, 10) || 0;
      if (pay && (d < 1 || d > 31)) { toast('월급날을 1~31일로 적어 주세요'); $('#pdDay').focus(); break; }
      if (pay) { S.payday = d; S.paydayShift = $('#pdShift').getAttribute('aria-checked') === 'true'; }
      S.monthBase = pay ? 'pay' : 'cal'; UI.bref = null; UI.ym = ymOf(today()); save(false); closeSheet(); render(); toast(pay ? '월급날부터 새 달로 셀게요' : '1일부터 말일까지로 셀게요'); break; }
    case 'pin': sheetPin(); break;
    case 'pin-on': { const v = ($('#pinIn').value || '').trim(); if (!/^\d{4}$/.test(v)) { toast('숫자 4자리를 입력해 주세요'); break; } S.pin = await pinHash(v); sessionStorage.setItem('ggb.unlocked', '1'); save(false); closeSheet(); render(); toast('다음에 열 때부터 잠가요'); break; }
    case 'pin-off': S.pin = null; save(false); closeSheet(); render(); toast('잠금을 껐어요'); break;
    case 'gross-save': { const v = GGBCore.parseAmount($('#grossIn')?.value || ''); if (!v) { toast('금액을 숫자로 적어 주세요'); break; } S.tax.gross = v.amt < 100000 ? v.amt * 10000 : v.amt; UI.grossEdit = false; save(false); render(); toast('이 폰에만 저장했어요'); break; }
    case 'bz-open': S.bzNew = null; save(false); closeSheet(); setTimeout(sheetBadger, 200); break;
    case 'stl-open': closeSheet(); setTimeout(sheetYearEnd, 200); break;
    case 'proof': closeSheet(); setTimeout(sheetProof, 200); break;
    case 'regno': closeSheet(); setTimeout(sheetRegNo, 200); break;
    case 'regno-edit': S.biz.regNo = ''; sheetRegNo(); break;
    case 'regno-save': { const v = ($('#regIn')?.value || '').replace(/\D/g, ''); if (v.length !== 10) { toast('숫자 10자리를 넣어 주세요'); break; } S.biz.regNo = `${v.slice(0, 3)}-${v.slice(3, 5)}-${v.slice(5)}`; save(false); sheetRegNo(); break; }
    case 'proof-csv': { const L = GGBBiz.proofList(myTx(), acc, bizR(), today().slice(0, 4)); const b = new Blob([GGBBiz.proofCsv([...L.need, ...L.weak, ...L.ok], acc)], { type: 'text/csv' }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `budger-증빙-${today().slice(0, 4)}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); toast('표로 내보냈어요'); break; }
    case 'stl-ans': stlAnswer(el.dataset.k, el.dataset.v != null ? el.dataset.v : ($('#stlIn')?.value || '')); break;
    case 'stl-skip': { const k = el.dataset.k; S.tax.ans ||= {}; S.tax.ans[k] = true; if (k !== 'withheld') S.tax[k] = 0; else S.tax.withheld = null; UI.stlK = null; save(false); sheetYearEnd(); render(); break; }
    case 'stl-edit': UI.stlK = el.dataset.k; sheetYearEnd(); break;
    case 'gross-edit': UI.grossEdit = true; badgerSay('연말정산 얼마나 받을까?'); break; // 저장된 값은 새로 적을 때까지 그대로
    case 'exact': UI.exact = !UI.exact; render(); break;
    case 'badger': UI.bzAskAt = Date.now() + 1; sheetBadger(); break;
    case 'todo': sheetDeck(); break;
    case 'todo-later': sheetDeck(true); break;
    case 'later-all': { const L = askNow().items.filter((i) => laterKeys(i).length); L.forEach(keepLater); UI.askOpen = false; save(); render(); toast(`${L.length}개를 장부 맨 위 '나중에 볼 거'에 뒀어요`); break; }
    case 'ask-fold': UI.askOpen = false; bzAsk(); break;
    case 'ask-chat': UI.bzAskAt = Date.now() + 1; sheetBadger(); break;
    case 'ask-open': UI.askOpen = true; bzAsk(); break;
    case 'share-ask': sheetShareAsk(); break;
    case 'exp-open': sheetExp(); break;
    case 'ver-tap': { // 안드로이드 개발자 옵션처럼: 3번째부터 남은 횟수, 7번째에 열림, 열린 뒤엔 바로 실험 칸
      if (S.expUnlocked) { navigator.vibrate?.(10); toast('실험 칸은 이미 열려 있어요'); sheetExp(); break; }
      const n = UI.verTap = (UI.verTap || 0) + 1; clearTimeout(UI.verT); UI.verT = setTimeout(() => { UI.verTap = 0; }, 4000);
      navigator.vibrate?.(8);
      if (n >= 7) { UI.verTap = 0; S.expUnlocked = true; save(false); navigator.vibrate?.([20, 60, 30]); render(); toast('실험 칸이 열렸어요'); sheetExp(); }
      else if (n >= 3) toast(`${7 - n}번 더 누르면 실험 칸이 열려요`);
      break; }
    case 'exp-toggle': { const B = window.BudgerNative, on = !expState().on; B?.expOn?.(on); S.fenceSig = ''; if (on) shopFencesSync(); else { try { B?.shopFences?.('[]'); } catch {} } save(false); sheetExp(); break; }
    case 'exp-usage': window.BudgerNative?.expAskUsage?.(); break;
    case 'exp-loc': window.BudgerNative?.expAskLoc?.(); setTimeout(sheetExp, 1500); break;
    case 'exp-geo': if (!expState().on) { toast('실험을 먼저 켜 주세요'); break; } window.BudgerNative?.expGeo?.(); toast('여기를 단골로 걸었어요'); setTimeout(sheetExp, 2500); break;
    case 'exp-wifi': { if (!expState().on) { toast('실험을 먼저 켜 주세요'); break; } let r = {}; try { r = JSON.parse(window.BudgerNative?.expWifi?.() || '{}'); } catch {} toast(r.err ? '위치 권한이 필요해요' : `와이파이 ${r.n || 0}개 · ${(r.kinds || []).join(', ') || '매장 이름 없음'}`); sheetExp(); break; }
    case 'exp-clear': window.BudgerNative?.expClear?.(); sheetExp(); break;
    case 'deck-close': DK = null; closeSheet(); break;
    case 'peek-x': S.peekDay = today(); UI.peekGone = true; save(false); bzIn(); render(); break;
    case 'why': UI.why = !UI.why; render(); break;
    case 'reply-close': UI.reply = null; render(); break;
    case 'monthly-save': { const v = GGBCore.parseAmount($('#mIn')?.value || ''); if (!v) { toast('금액을 적어 주세요. 예: 250만'); break; } S.budget = v.amt < 10000 ? v.amt * 10000 : v.amt; S.budgetBy = 'user'; save(false); render(); break; }
    case 'wish-quick': { S.wish.push({ id: uid(), name: d.wname || '사고 싶은 것', amt: +d.wamt || 0, added: Date.now() }); save(false); toast('24시간 장바구니에 담았어요. 내일 다시 물어볼게요'); break; }
    case 'notify': if (!isStandalone() && !S.installed && (S.instAsk || 0) < 3 && !S.instNotify) { S.instNotify = true; save(false); closeSheet(); instAsk('알림은 홈 화면에 둔 앱에서만 받을 수 있어요.'); break; } {
      if (!S.notify.on && 'Notification' in window && Notification.permission !== 'granted') { try { const r = await Notification.requestPermission(); if (r !== 'granted') { toast('알림이 허용되지 않았어요. 앱을 열 때는 한 줄 안내가 계속 떠요'); break; } } catch (err) { toast('이 브라우저는 알림을 못 보내요. 홈 화면에 설치하면 돼요'); break; } }
      S.notify.on = !S.notify.on; save(false); render(); break;
    }
    case 'auto-small': S.autoRules.small = !S.autoRules.small; save(false); render(); break;
    case 'auto-recur': S.autoRules.recur = !S.autoRules.recur; save(false); render(); break;
    case 'bz-deco': sheetDeco(); break;
    case 'deco-set': S.bzDeco = d.v === '1'; save(false); bzScene(); render(); sheetDeco(); break;
    case 'wx-city': S.wxCity = d.v; S.wxc = null; save(false); bzScene(); render(); sheetDeco(); setTimeout(() => { if ($('#sheet.on [data-act=wx-city]')) sheetDeco(); }, 2500); break;
    case 'chat-clear': { const old = S.chat; S.chat = []; save(false); render(); toast('버저 대화를 지웠어요', () => { S.chat = old; save(false); render(); }); break; }
    case 'paste': sheetBadger(); setTimeout(() => $('#bIn')?.focus(), 350); break;
    case 'diag': sheetDiag(); break;
    case 'diag-toggle': S.diag ||= {}; S.diag.on = !S.diag.on; save(false); if (S.diag.on) diagSend(true).then((ok) => { toast(ok ? '보냈어요. 고마워요' : '켰어요. 다음에 앱을 열 때 보내요'); sheetDiag(); }); sheetDiag(); break;
    case 'diag-now': diagSend(true).then((ok) => { toast(ok ? '보냈어요. 고마워요' : '지금은 못 보냈어요. 잠시 뒤 다시 해 주세요'); sheetDiag(); }); break;
    case 'save-tx': saveTx(); break;
    case 'del-tx': {
      const t = S.txs.find((x) => x.id === F.id); if (!t) break;
      t.deleted = true; t.updated = Date.now(); save(); closeSheet(); render(); bzPlay('shy', T);
      toast('삭제했어요', () => { t.deleted = false; t.updated = Date.now(); save(); render(); });
      break;
    }
    case 'split-tx': {
      const v = GGBCore.parseAmount($('#isAmt')?.value || ''); if (!v || !v.amt || v.amt >= F.amt) { toast('떼어 낼 금액을 적어 주세요'); break; }
      const rest = ($('#isName')?.value || '').trim() || '나눈 항목';
      const orig = S.txs.find((x) => x.id === F.id); if (!orig) break;
      orig.amt -= v.amt; backFix(orig); orig.updated = Date.now();
      const part = { ...orig, id: uid(), amt: v.amt, merchant: `${orig.merchant} · ${rest}`, cat: guessCat(rest, orig.t), installment: null, back: undefined, pg: undefined, created: Date.now(), updated: Date.now() };
      part.forUs = S.shareAns === 'rules' ? guessForUs(rest, orig.forUs) : !!orig.forUs; part.share = part.forUs ? 'full' : defaultShare(part.cat, part.acc);
      S.txs.push(part); save(); closeSheet(); render(); toast(`${won(orig.amt)} + ${won(part.amt)}로 나눴어요`, () => { orig.amt += part.amt; part.deleted = true; save(); render(); }); break;
    }
    case 'to-wish': readTx(); closeSheet(); setTimeout(() => sheetWish({ name: F.merchant, amt: F.amt }), 300); break;
    case 'charge': sheetTx(null, { t: 'charge' }); break;
    case 'sync': if (!S.hh) sheetConnect(); else if (GGBSync.online()) syncNow(true); else sheetBundle(); break;
    case 'connect': sheetConnect(); break;
    case 'sync-now': closeSheet(); syncNow(true); break;
    case 'hh-new': (async () => { if (!GGBSync.online()) await Promise.race([CFG_READY, new Promise((r) => setTimeout(r, 4000))]); // 서버 설정이 오기 전에 누르면 잠깐 기다린다
      S.hh = GGBSync.newHousehold(); S.sync = { pushed: 0, cursor: 0, last: 0 }; save(); sheetConnect(); render(); syncNow(false); })(); break;
    case 'hh-join': try { joinHousehold($('#joinCode').value); } catch (err) { toast(err.message); } break;
    case 'hh-leave': S.hh = null; S.ptx = {}; S.pprof = null; S.sync = { pushed: 0, cursor: 0, last: 0 }; save(false); closeSheet(); render(); toast('연결을 끊었어요. 받은 기록도 지웠어요'); break;
    case 'bundle': sheetBundle(); break;
    case 'bundle-in': try { const b = await GGBSync.unpackBundle(S.hh, $('#bIn').value); const n = applyIncoming(b.items.map((x) => ({ ...x, author: b.author }))); save(false); closeSheet(); render(); toast(`${n}건을 받았어요`); } catch (err) { toast(err.message || '꾸러미를 열 수 없어요'); } break;
    case 'rules': sheetRules(); break;
    case 'cats-back': UI.catsBack = false; drawTxSheet(); break;
    case 'cats': { UI.catsBack = !!$('#fCats') || !!$('#catGrid'); readTxSafe(); sheetCats(); break; }
    case 'cat-grid': sheetCatGrid(); break;
    case 'cat-make': { const n = (UI.cq || '').slice(0, 12); if (!n) break; const c = catMake(n, F.t === 'in' || F.t === 'refund' ? 'in' : 'out'); F.cat = c.id; F._catTouched = true; F._row = ''; drawTxSheet(); toast(`'${n}' 칸을 만들었어요 · ${bigName(c.grp)}`); break; }
    case 'split-open': UI.split = null; sheetSplit(); break;
    case 'split-back': UI.split = null; drawTxSheet(); break;
    case 'split-ok': splitOk(); break;
    case 'owed': sheetOwed(); break;
    case 'flowlog': sheetFlowLog(); break;
    case 'pg-save': { const t = S.txs.find((x) => x.id === el.dataset.pgid), n = ($('#pgName')?.value || '').trim(); if (!n) { toast('가게 이름을 적어 주세요'); break; } if (t) { pgSet(t, n); save(); closeSheet(); render(); toast(`${n}${josa(n, '으로', '로')} 적었어요`); } break; }
    case 'past-no': closeSheet(); break;
    case 'past-yes': { const P = UI.past; if (!P) { closeSheet(); break; } const snap = JSON.stringify(S.txs); let n = 0; for (const x of S.txs) if (P.ids.includes(x.id)) { x.cat = P.to; x.catEdited = true; x.updated = Date.now(); n++; } save(); closeSheet(); render(); toast(`${n}건을 ${cat(P.to).name}${josa(cat(P.to).name, '으로', '로')} 바꿨어요`, () => { S.txs = JSON.parse(snap); save(); render(); }); break; }
    case 'isplit': readTx(); openSheet(`<div class="st-h"><button data-act="cats-back" aria-label="기록으로">${ic('left', 's')}</button><h3 id="sheetTitle">품목 나누기</h3><span style="width:40px"></span></div><p class="pg-amt num">${won(F.amt)}</p><p class="small muted" style="margin:2px 0 8px">한 영수증에 다른 종류가 섞였을 때 떼어 내요. 친구와 나눠 낸 건 '누구 몫 · 나눠 냄'으로 해요.</p><label class="field"><span>떼어 낼 금액</span><input class="input" id="isAmt" inputmode="numeric" placeholder="예: 20,000"></label><label class="field"><span>무엇인가요</span><input class="input" id="isName" placeholder="예: 생활용품" maxlength="20"></label><div class="sticky-act"><button class="btn primary block" data-act="split-tx">떼어 내기</button></div>`); break;
    case 'cat-add': { const n = ($('#catNew')?.value || '').trim(), k = el.dataset.kind || 'out'; if (!n) { toast('이름을 적어 주세요'); break; } if (S.cats.some((c) => c.name === n && c.kind === k && !c.into)) { toast('이미 있어요'); break; } const c = catMake(n, k); sheetCat(c.id); toast(`'${n}' 만들었어요`); break; }
    case 'rules-apply': { const ym = ymOf(today()); let n = 0; for (const t of S.txs) if (ymOf(t.date) === ym && !t.forUs) { const s = defaultShare(t.cat, t.acc); if (s !== t.share) { t.share = s; t.updated = Date.now(); n++; } } save(); render(); toast(`${n}건의 공개 범위를 바꿨어요`); break; }
    case 'pview': sheetPreview(); break;
    case 'settle': sheetSettle(); break;
    case 'settle-save': {
      if ($('#ratio')) S.settle.ratio = +$('#ratio').value;
      if ($('#incMe')) { S.settle.incMe = parseInt($('#incMe').value.replace(/[^\d]/g, ''), 10) || 0; S.settle.incYou = parseInt($('#incYou').value.replace(/[^\d]/g, ''), 10) || 0; }
      if (S.settle.mode === 'cat') { S.settle.catRatio = {}; $$('[data-catr]').forEach((i) => { if (i.value !== '') S.settle.catRatio[i.dataset.catr] = Math.max(0, Math.min(100, +i.value)); }); }
      S.me.updated = Date.now(); save(); closeSheet(); render(); break;
    }
    case 'settle-now': sheetSettleNow(); break;
    case 'asks': sheetAsks(); break;
    case 'ask-send': askSend($('#askNew')?.value); break;
    case 'seesaw-nums': UI.nums = !UI.nums; render(); break;
    case 'settle-done': {
      const amt = +d.amt, pay = d.dir === 'pay';
      const h = { id: uid(), ym: UI.ym, amt, from: pay ? S.me.id : 'partner', to: pay ? 'partner' : S.me.id, at: Date.now(), updated: Date.now() };
      S.settle.history.push(h); save(); closeSheet(); render(); bzPlay('flip', T);
      toast('정산 완료! 이력에 남겼어요', () => { h.deleted = true; h.updated = Date.now(); save(); render(); });
      break;
    }
    case 'settle-msg': { const st = settlement(UI.ym); const m = +UI.ym.slice(5); shareText(st.diff > 0 ? `${m}월 ${usName()} 지출 정산: 총 ${won(st.total)} 중 내가 ${won(st.usMe)} 냈어요. ${S.settle.ratio}:${100 - S.settle.ratio}로 나누면 ${won(st.diff)} 보내 주면 돼요.` : `${m}월 ${usName()} 지출 정산: 총 ${won(st.total)} 중 ${pName()}님이 ${won(st.usYou)} 냈어요. 내가 ${won(-st.diff)} 보낼게요.`); break; }
    case 'acc-new': sheetAcc(null, d.kind ? { kind: d.kind, name: '' } : {}); break;
    case 'accs': sheetAccs(d.kind); break;
    case 'card-shot': sheetCardShot(); break;
    case 'card-pick': cardPickGo(d.i, d.n, d.id); break;
    case 'bz-stored': storedPick(d.n, d.ac); break;
    case 'bz-card': bzCardReg(d.i, d.n, d.id, d.ac); break;
    case 'card-ok': { const j = CSHOT; if (!j) break; const cc = j.id ? GGBCards.byId(j.id) : null;
      const a = { id: 'a_' + uid().slice(0, 8), kind: 'card', owner: 'me', share: 'full', init: 0, added: Date.now(), name: (cc ? `${cc.issuer.replace(/카드$/, '')} ${cc.name}` : `${j.issuer.replace(/카드$/, '')} ${j.name}`).trim().slice(0, 20) };
      if (cc) a.product = cc.id; S.accs.push(a); save(false); closeSheet(); render();
      if (!cc) { a.cardQ = { issuer: j.issuer, name: j.name }; save(false); toast('등록했어요. 혜택·실적은 버저가 찾아 채울게요'); cardAuto(a).then((r) => { if (r) render(); }); } else { toast('등록했어요. 실적과 혜택을 챙길게요'); cardAuto(a); }
      break; }
    case 'tax-pick': sheetTaxPick(); break;
    case 'tips': sheetTips(); break;
    case 'cum-shot': if (el.classList.contains('in-gap')) putIn(el.dataset.cumacc); else sheetShot(el.dataset.cumacc); break;
    case 'imp-fix': { const d = IMPD[+el.dataset.i]; if (!d) break; d.h.amt = d.x.amt; d.h.updated = Date.now();
      if (d.h.fx && d.x.fx) { d.h.fx = { ...d.h.fx, rate: Math.round((d.x.amt / d.h.fx.amt) * 1000) / 1000, settled: true }; d.h.memo = [fxMemo(d.h.fx), ...String(d.h.memo || '').split(' · ').filter((v) => v && !/^[A-Z]{3} [\d,.]+$|기준\(청구 때 확정\)|원화 확정/.test(v))].join(' · '); } save(); el.closest('.recon-diff')?.remove(); toast(`${d.h.merchant} 금액을 ${won(d.x.amt)}으로 고쳤어요`); render(); break; }
    case 'family': FM = null; sheetFamily(); break;
    case 'fam-add': { famRead(); if (!FM.name) { toast('호칭을 적어 주세요'); break; } const gd = $('#fmGd')?.value, gv = GGBCore.parseAmount($('#fmGa')?.value || ''), ga = gv ? gv.amt || gv : 0; const p = { rel: FM.rel, name: FM.name.slice(0, 12), adult: FM.adult, married: FM.married, weddingDate: FM.married ? FM.weddingDate || '' : '', ...(FM.birthYear ? { birthYear: FM.birthYear } : {}), gifts: gd && ga > 0 ? [{ date: gd, amount: ga }] : [] }; S.family.push(p); S.famChangedAt = today(); save(false); FM = null; toast(`${p.name} 넣었어요`); sheetFamily(el.dataset.from); break; }
    case 'fam-done': { const f = el.dataset.from; FM = null; if (f) sheetTip(f); else closeSheet(); render(); break; }
    case 'pgross-save': { const v = GGBCore.parseAmount($('#pgIn')?.value || ''); const n = v ? v.amt || v : 0; if (n > 0) { S.tax.pgross = n; save(false); sheetTips(); } else toast('금액을 적어 주세요'); break; }
    case 'sme-clear': delete S.sme; save(false); sheetTip('sme-worker-exemption'); break;
    case 'tip-cal': { const t = GGBTips.TIPS.find((x) => x.id === el.dataset.tipid); const gift = t && (t.group === '증여' || t.id === 'family-loan'); closeSheet(); EF = { id: uid(), title: (el.dataset.title || (t ? t.head : '')).slice(0, 30), date: el.dataset.date || today(), kind: 'plan', yearly: false, amt: 0, private: gift || undefined, _new: true, _keep: true }; sheetEvent(); break; }
    case 'tip-gifts': closeSheet(); UI.tab = 'book'; UI.srch = true; UI.bf = {}; UI.q = '축의'; render(); break;
    case 'tip-famloan': { const fam = myTx().filter((x) => (x.t === 'in' || x.t === 'out') && GGBTips.FAMILY.test(x.merchant || '')); const names = [...new Set(fam.map((x) => x.merchant))]; S.famLoan = [...new Set([...(S.famLoan || []), ...names])]; let n = 0; for (const x of fam) if (!/가족 대출/.test(x.memo || '')) { x.memo = (x.memo ? x.memo + ' · ' : '') + '가족 대출'; x.updated = Date.now(); n++; } save(); toast(names.length ? `${names.join('·')} 이체에 '가족 대출' 꼬리표를 달았어요${n ? ` (${n}건)` : ''}` : '가족 이름 이체가 아직 없어요'); break; }
    case 'tip-copy': { const t = myTips().find((x) => x.id === el.dataset.tipid) || GGBTips.TIPS.find((x) => x.id === el.dataset.tipid); if (t) navigator.clipboard?.writeText([t.head, t.mine, ...(t.how || []).map((h, i) => `${i + 1}. ${h}`), t.care ? '주의: ' + t.care : '', (t.src || [])[0] || ''].filter(Boolean).join('\n')).then(() => toast('요약을 복사했어요'), () => {}); break; }
    case 'tax-emp-go': closeSheet(); S.biz = { ...(S.biz || {}), on: false }; save(false); setTimeout(sheetYearEnd, 250); break;
    case 'tax-biz-go': S.biz = { type: 'general', sector: 'retail', ...(S.biz || {}), on: true }; save(false); render(); sheetBiz(); break;
    case 'acc-save': {
      const id = d.id; let a = acc(id); const isNew = !a;
      if (isNew) a = { id, share: 'full' };
      a.name = $('#aName').value.trim() || '새 계좌'; a.kind = sheet.dataset.akind || 'card';
      setBal(a, $('#aInit').value, sheet.dataset.abal, isNew); a.rate = a.kind === 'local' ? parseFloat($('#aRate').value) || 0 : 0;
      a.owner = $('#aUs')?.getAttribute('aria-checked') === 'true' ? 'us' : 'me';
      if (a.kind === 'save') { a.maturity = $('#aMat')?.value || ''; a.monthly = parseInt(($('#aMon')?.value || '').replace(/[^\d]/g, ''), 10) || 0; if (a.maturity !== (acc(id)?.maturityAsked || '')) delete a.maturityAsked; } else { delete a.maturity; delete a.monthly; }
      if ($('#aProd')) {
        let qv = null; try { qv = JSON.parse($('#aQ')?.value || 'null'); } catch {}
        const nameHit = GGBCards.findByName(a.name);
        if (a.kind !== 'card') { delete a.product; delete a.cardQ; delete a.auto; }
        else {
          if (qv?.name) a.cardQ = qv; else if (!$('#aProd').value && a.cardQ && GGBCards.query(a.name) && !a.name.includes(a.cardQ.name)) delete a.cardQ; // 이름을 바꿨으면 새 이름으로
          const pid = $('#aProd').value || nameHit; if (pid) a.product = pid; else if (!a.cardQ) delete a.product;
          if (PEND_AUTO && a.cardQ && PEND_AUTO.q?.name === a.cardQ.name) a.auto = PEND_AUTO;
          if (a.auto && a.auto !== PEND_AUTO && a.auto.q?.name !== cardQ(a)?.name) delete a.auto; // 다른 카드가 됐으면 다시 찾기
        }
        PEND_AUTO = null;
      }
      if ($('#aCustF')) {
        const num = (id) => { const v = ($('#' + id)?.value || '').trim(); return v ? (GGBCore.parseAmount(v)?.amt ?? (parseInt(v.replace(/[^\d]/g, ''), 10) || 0)) : null; };
        const b = [0, 1, 2].map((i) => ({ c: $('#aCc' + i).value, r: parseFloat($('#aCr' + i).value) || 0 })).filter((x) => x.c && x.r > 0 && x.r <= 100).map((x) => ({ cats: [x.c], rate: x.r / 100, label: `${x.c === '*' ? '어디서나' : cat(x.c).name} ${x.r}%` }));
        if (a.kind === 'card' && b.length) a.customCard = { prev: num('aCprev'), cap: num('aCcap'), b }; else delete a.customCard;
      }
      if ($('#aBiz')) a.biz = $('#aBiz').getAttribute('aria-checked') === 'true';
      if (isNew) { a.added = Date.now(); S.accs.push(a); } save(false); closeSheet(); render();
      if (a.kind === 'card' && !a.customCard && cardQ(a) && a.auto?.m !== ymOf(today())) { if (!a.product) toast('혜택·실적은 버저가 찾아 채울게요'); cardAuto(a).then((r) => { if (r) render(); }); }
      if (a.balPrev && Math.abs(balOff(a)) >= 10000) setTimeout(() => (window.BLife ? feel('mismatch') : bzPlay('dizzy', T)), 350);
      break;
    }
    case 'acc-del': { if (S.txs.some((t) => (t.acc === d.id || t.to === d.id) && !t.deleted)) { const a = acc(d.id); if (!confirm(`'${a.name}'에 기록이 있어요. 기록은 그대로 두고 계좌만 목록에서 숨길까요?`)) break; a.archived = true; save(false); closeSheet(); render(); toast('숨겼어요. 기록은 그대로예요'); break; } S.accs = S.accs.filter((a) => a.id !== d.id); save(false); closeSheet(); render(); break; }
    case 'cycle': CY = null; sheetCycle(); break;
    case 'dsr': sheetDsr(); break;
    case 'cy-on': S.cycle.on = !S.cycle.on; save(); sheetCycle(true); render(); break;
    case 'cy-care': S.cycle.shareCare = !S.cycle.shareCare; save(); sheetCycle(true); break;
    case 'cy-rem': { const n = +el.dataset.n, on = (S.cycle.rem || []).includes(n); S.cycle.rem = on ? S.cycle.rem.filter((x) => x !== n) : [...(S.cycle.rem || []), n]; save(false); sheetCycle(true); if (!on) try { if (!window.BudgerNative.notiPostOn()) window.BudgerNative.askNotiPost(); } catch (e) {} break; }
    case 'cy-start': cyStart(today()); break;
    case 'cy-end': cyEnd(today()); break;
    case 'cy-dstart': if (S.cycle.starts.includes(CY.d)) cySet(GGBCycle.unstart(S.cycle, CY.d), `${md(CY.d)} 시작 기록을 지웠어요`); else cyStart(CY.d); break;
    case 'cy-dend': if (Object.values(S.cycle.ends || {}).includes(CY.d)) cySet(GGBCycle.unend(S.cycle, CY.d), `${md(CY.d)} 끝난 날을 지웠어요`); else cyEnd(CY.d); break;
    case 'cy-prev': CY.ym = ymShift(CY.ym, -1); sheetCycle(true); break;
    case 'cy-next': CY.ym = ymShift(CY.ym, 1); sheetCycle(true); break;
    case 'cy-more': CY.more = true; sheetCycle(true); break;
    case 'goals': sheetGoals(); break;
    case 'goal-add': { const n = $('#gName').value.trim(); if (!n) { toast('이름을 적어 주세요'); break; } S.goals.push({ id: uid(), name: n, target: parseInt($('#gT').value.replace(/[^\d]/g, ''), 10) || 0, saved: 0, date: $('#gD').value || '', updated: Date.now(), author: S.me.id, edited: true }); save(); sheetGoals(); render(); break; }
    case 'wish': sheetWish(); break;
    case 'wish-add': sheetWish(); break;
    case 'wish-save': { const n = $('#wName').value.trim(), a = parseInt($('#wAmt').value.replace(/[^\d]/g, ''), 10) || 0; if (!n || !a) { toast('무엇을, 얼마에 살지 적어 주세요'); break; } S.wish.push({ id: uid(), name: n, amt: a, added: Date.now() }); save(false); closeSheet(); render(); toast('담아 뒀어요. 내일 이맘때 다시 물어볼게요'); break; }
    case 'wish-skip': { const w = S.wish.find((x) => x.id === d.id); w.state = 'skip'; save(false); closeSheet(); render(); toast(`${won(w.amt)} 아꼈어요`); break; }
    case 'wish-buy': { const w = S.wish.find((x) => x.id === d.id); w.state = 'buy'; save(false); closeSheet(); setTimeout(() => { sheetTx(null); F.merchant = w.name; F.amt = w.amt; F.cat = 'shop'; drawTxSheet(); }, 300); break; }
    case 'budget': sheetBudget(); break;
    case 'inbox': sheetInbox(); break;
    case 'ib-all': { const l = inboxTx().filter((t) => (t.merchant || '').trim()); confirmMany(l, `${l.length}건 모두 확인했어요`); closeSheet(); break; }
    case 'recur': sheetRecur(); break;
    case 'recur-new': closeSheet(); setTimeout(() => { sheetTx(null); F.repeat = true; drawTxSheet(); }, 300); break;
    case 'budget-save': S.budget = parseInt($('#bAll').value.replace(/[^\d]/g, ''), 10) || 0; $$('[data-bcat]').forEach((i) => { cat(i.dataset.bcat).budget = parseInt(i.value.replace(/[^\d]/g, ''), 10) || 0; }); save(false); closeSheet(); render(); break;
    case 'fill-more': sheetFillMore(); break;
    case 'apk-update': sheetApkUpdate(); break;
    case 'nat-sms': try { window.BudgerNative.askSms(); } catch (e) {} break;
    case 'noti-check': sheetNotiCheck(); break;
    case 'nat-noti': try { window.BudgerNative.openNotiSettings(); } catch (e) {} break;
    case 'auto': if (NATIVE()) { sheetAuto(); break; } if (!isStandalone() && !S.installed && (S.instAsk || 0) < 3 && !S.instAuto) { S.instAuto = true; save(false); closeSheet(); instAsk('문자 자동 기록은 홈 화면에 둔 앱에서만 돼요.'); break; } sheetAuto(); break;
    case 'install': sheetInstall(); break;
    case 'welcome-later': closeSheet(); break;
    case 'inst-open': instOpen(); break;
    case 'inst-later': try { sessionStorage.setItem('ggb.instx', '1'); } catch (e) { UI.instx = true; } instBar(); break;
    case 'inst-copy': navigator.clipboard?.writeText(location.origin + location.pathname).then(() => toast('주소를 복사했어요. 사파리에 붙여넣어 주세요'), () => toast(location.origin + location.pathname)); break;
    case 'sex': { const order = ['', 'f', 'm']; S.me.sex = order[(order.indexOf(S.me.sex || '') + 1) % 3]; if (S.me.sex !== 'f') S.cycle.on = false; save(false); render(); break; }
    case 'install-go': deferredPrompt?.prompt(); deferredPrompt = null; closeSheet(); break;
    case 'backup': sheetBackup(); break;
    case 'move-go': moveGo(); break;
    case 'backup-copy': copy(JSON.stringify({ ...S, dev: undefined })); break;
    case 'restore': try { const o = JSON.parse($('#restore').value); if (!o || o.v !== 1 || !Array.isArray(o.txs)) throw 0; adopt(o); closeSheet(); render(); toast('복원했어요'); } catch (err) { toast('백업 형식이 맞지 않아요'); } break;
    case 'reset': if (el.dataset.confirm) { localStorage.removeItem(KEY); location.reload(); } else { el.dataset.confirm = '1'; el.textContent = '정말 지울까요? 한 번 더 누르면 지워져요'; } break;
    case 'tax-emp': S.biz = { ...(S.biz || {}), on: false }; save(false); render(); break;
    case 'tax-biz': S.biz = { type: 'general', sector: 'retail', ...(S.biz || {}), on: true }; save(false); render(); break;
    case 'biz-set': sheetBiz(); break;
    case 'us-add': openSheet(`<h3 id="sheetTitle">${esc(usName())} 재무에 추가</h3><div class="list"><button class="li" data-act="us-acc">${ic('bank')}<span class="t">공동 통장·카드</span>${ic('right', 's')}</button><button class="li" data-act="us-loan">${ic('loan')}<span class="t">함께 갚는 대출</span>${ic('right', 's')}</button><button class="li" data-act="goals">${ic('target')}<span class="t">목표</span>${ic('right', 's')}</button></div>`); break;
    case 'us-acc': sheetAcc(null, { owner: 'us', kind: 'bank' }); break;
    case 'us-loan': sheetLoan(null, { owner: 'us', share: 'full' }); break;
    case 'sc-get': { const u = `${inboxUrl()}?c=${S.drop.code}`; (navigator.clipboard?.writeText(u) || Promise.reject()).then(() => toast('내 주소를 복사했어요. 단축어 추가할 때 붙여 넣어 주세요')).catch(() => toast('주소 복사를 못 했어요. 아래 주소를 길게 눌러 복사해 주세요')); setTimeout(() => { location.href = window.GGB_CONFIG.shortcutUrl; }, 400); break; }
    case 'drop-on': dropSetup().then(() => { sheetAuto(); toast('켰어요. 아래 순서대로 단축어를 만들어 주세요'); }).catch(() => toast('지금은 켤 수 없어요. 잠시 뒤 다시 해 주세요')); break;
    case 'clear-sample': clearSample(); save(false); render(); toast('깨끗해졌어요. 이제 진짜로 시작해요'); break;
    case 'profile': sheetProfile(); break;
    case 'profile-save': S.me.name = $('#pMe').value.trim(); if ($('#pYou')) S.partner.name = $('#pYou').value.trim(); S.me.updated = Date.now(); save(); closeSheet(); render(); break;
  }
});
document.addEventListener('change', (e) => {
  if (e.target.dataset.catname) { const c = S.cats.find((x) => x.id === e.target.dataset.catname), n = e.target.value.trim().slice(0, 12); if (c && n && n !== c.name) { c.name = n; c.updated = Date.now(); save(false); toast('이름을 바꿨어요'); } else if (c) e.target.value = c.name; }
});
function clearSample() { S.txs = []; S.ptx = {}; S.goals = []; S.wish = []; S.sample = false; S.pprof = null; S.mmap = {}; if (S.budgetBy !== 'user') S.budget = 0; if (S.cycle.on) Object.assign(S.cycle, { starts: [], ends: {}, log: {} }); }
function load2() { const d = defaultState(); for (const k of Object.keys(d)) if (S[k] === undefined) S[k] = d[k]; }

function onboardAct(a) {
  // 처음은 질문 0개(재설계 여정): 혼자인지 둘인지·이름·예산은 묻지 않음. 짝꿍은 연결할 때, 몸 리듬은 설정에서
  if (a === 'start') { S.me.mode = 'solo'; S.me.updated = Date.now(); S.onboarded = true; save(false); render(); handleIncoming(); setTimeout(maybeWelcome, 600); return; }
  if (a === 'sample') { OB.step = 1; OB.sample = true; OB.cycle = false; renderOnboard(); return; }
  if (a === 'cycle') { OB.monthly = $('#obM')?.value || OB.monthly; OB.name = $('#obName')?.value || OB.name; OB.pname = $('#obP')?.value || OB.pname; OB.cycle = !OB.cycle; renderOnboard(); return; }
  if (a === 'done') {
    { const v = GGBCore.parseAmount($('#obM')?.value || ''); if (v) { S.budget = v.amt < 10000 ? v.amt * 10000 : v.amt; S.budgetBy = 'user'; } }
    S.me.name = ($('#obName')?.value || '').trim(); S.partner.name = ($('#obP')?.value || '').trim();
    S.me.mode = OB.mode; S.me.updated = Date.now(); S.me.sex = OB.sex || ''; S.cycle.on = OB.sex === 'f' && OB.cycle; S.onboarded = true;
    if (OB.mode === 'solo') { S.accs = S.accs.filter((x) => x.owner !== 'us'); }
    if (OB.mode === 'dating') { const u = S.accs.find((x) => x.id === 'a_us'); if (u) u.name = '데이트 통장'; }
    if (OB.sample) { const keep = S.budgetBy === 'user' ? S.budget : 0; makeSample(); if (keep) S.budget = keep; }
    save(false); render(); handleIncoming(); setTimeout(maybeWelcome, 600);
  }
}
/* 연결 뒤 한 번: 기록을 어떻게 나눌까요 (기획 짐작 규칙 1). 답하기 전에는 전부 '나만' */
function sheetShareAsk() {
  S.shareAskAt = today(); save(false);
  const n = myTx().length, nUs = myTx().filter((t) => t.forUs).length;
  openSheet(`<h3 id="sheetTitle">${esc(pName())}님과 연결됐어요</h3>
    <p class="muted" style="margin-top:-4px">지금까지 기록 ${n}건은 모두 나만 보고 있어요. 어떻게 나눌까요? 나중에 설정에서 바꿀 수 있어요.</p>
    <div class="list">
      <button class="li" data-sharea="us">${ic('us')}<span class="t">${esc(usName())} 지출만 보여 주기<small>${nUs}건 · '${esc(usName())}'로 표시한 것만</small></span>${ic('right', 's')}</button>
      <button class="li" data-sharea="rules">${ic('half')}<span class="t">버저 제안대로<small>분류·계좌 규칙대로. 병원·뷰티 같은 건 나만, 일부는 금액만</small></span>${ic('right', 's')}</button>
      <button class="li" data-sharea="none">${ic('lock')}<span class="t">아직은 다 나만<small>아무것도 보내지 않아요</small></span>${ic('right', 's')}</button>
    </div>`);
}
function shareAnswer(v) {
  S.shareAns = v; S.sync.pushed = 0; save(false); closeSheet(); render();
  toast(v === 'none' ? '아무것도 보내지 않아요' : v === 'us' ? `${usName()} 지출만 보여 줘요` : '제안대로 나눠요');
  if (v !== 'none') syncNow(false);
}
function joinHousehold(code) {
  const h = GGBSync.parseInvite(code);
  if (S.me.mode === 'solo') { S.me.mode = 'couple'; S.me.updated = Date.now(); }
  S.hh = h; S.sync = { pushed: 0, cursor: 0, last: 0 }; save(false);
  closeSheet(); render();
  toast('연결했어요');
  syncNow(true);
}

/* 공유·단축어·초대 링크로 들어온 경우 */
/* 안드로이드 자동 기록 앱(APK): 폰 안에서 카드·은행 문자와 알림만 걸러 모아 두면, 여기서 받아 확인할 거에 넣는다.
   금융과 상관없는 문자는 앱 쪽에서 아예 안 모은다. 어디에도 보내지 않고 이 폰 안에서만 오간다. */
const NATIVE = () => window.BudgerNative && typeof window.BudgerNative.drain === 'function';
function nativeDrain() {
  if (!NATIVE() || !S.onboarded) return;
  let items = []; try { items = JSON.parse(window.BudgerNative.drain() || '[]'); } catch (e) { return; }
  wifiLearn(items);
  ingestTexts(items.filter((x) => x && x.text).map((x) => ({ text: x.text, at: x.at, maybe: x.src === 'noti-maybe' })), 'android', '결제 알림');
  shopFencesSync();
}
/* 가게 지문: 결제 알림이 온 순간의 단서 묶음(와이파이 공유기·세기, 기지국·세기, 위치, 요일·시간)을 그 가게와 짝지어 이 폰에만 쌓는다.
   버저를 누를 때 지금 단서와 비교해(+ 결제 이력의 시간대·자주 가는 정도) 가장 비슷한 가게를 짐작.
   공유기·기지국은 폰이 가린 해시, 위치는 실험 스위치를 켠 폰만. 동기화·문제 보내기·AI 어디로도 안 감(맞힌 비율 숫자만 문제 보내기로) */
const wfW = (l) => Math.max(0, Math.min(1, (l + 95) / 50)); // 와이파이 -95dBm → 0, -45dBm → 1
const ceW = (l) => Math.max(0.2, Math.min(1, (l + 125) / 50)); // 기지국 -125 → 0.2, -75 → 1
function sigSim(A, B, W = wfW, span = 30) { // 세기 가중 유사도 0~1: 겹친 것의 세기가 비슷할수록, 안 겹친 센 것이 적을수록 높음
  let num = 0, den = 0; const ks = new Set([...Object.keys(A || {}), ...Object.keys(B || {})]);
  for (const k of ks) { const a = A[k], b = B[k];
    if (a != null && b != null) { num += Math.min(W(a), W(b)) * Math.max(0, 1 - Math.abs(a - b) / span); den += Math.max(W(a), W(b)); }
    else den += W(a != null ? a : b); }
  return den ? num / den : 0;
}
const wfMap = (arr) => Object.fromEntries((arr || []).filter((x) => Array.isArray(x) && x[0]).map((x) => [x[0], +x[1] || -90]));
const geoD = (a, b) => { const R = 6371e3, r = Math.PI / 180, dl = (b[0] - a[0]) * r, dn = (b[1] - a[1]) * r; const h = Math.sin(dl / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dn / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };
function clueOf(raw, at) {
  const fp = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : { wf: raw };
  const d = new Date(at || Date.now());
  return { wf: wfMap(fp.wf), cell: wfMap(fp.cell), loc: Array.isArray(fp.loc) && fp.loc.length >= 2 ? fp.loc.slice(0, 3) : null, dow: d.getDay(), h: d.getHours() + d.getMinutes() / 60 };
}
function shopGuess(now) {
  const F = S.shopFp || []; if (!F.length || !now) return null;
  const hasWf = Object.keys(now.wf).length > 0, hasCell = Object.keys(now.cell).length > 0, hasLoc = !!now.loc;
  const by = {};
  for (const f of F) { const m = by[f.m] ||= { wf: 0, cell: 0, loc: 0, n: 0 };
    m.n++;
    if (hasWf) m.wf = Math.max(m.wf, sigSim(f.wf, now.wf));
    if (hasCell) m.cell = Math.max(m.cell, sigSim(f.cell, now.cell, ceW, 20));
    if (hasLoc && f.loc) m.loc = Math.max(m.loc, Math.exp(-geoD(f.loc, now.loc) / (60 + Math.min(200, (f.loc[2] || 30) + (now.loc[2] || 30))))); }
  // 결제 이력: 같은 요일 성격(주중/주말)·±1시간에 이 가게에서 낸 비율, 최근 60일 자주 가는 정도
  const from = addDays(today(), -60), wk = (x) => x % 6 === 0, tm = {}, fq = {}; let tt = 0, ft = 0;
  for (const t of myTx()) { if (t.t !== 'spend' || t.date < from || !t.merchant) continue; const mm = cleanMerchant(t.merchant).trim(); if (!by[mm]) continue;
    fq[mm] = (fq[mm] || 0) + 1; ft++;
    if (t.time) { const th = parseInt(t.time, 10) + (parseInt(t.time.slice(3), 10) || 0) / 60, td = new Date(t.date + 'T00:00:00').getDay(); if (wk(td) === wk(now.dow) && Math.abs(th - now.h) <= 1) { tm[mm] = (tm[mm] || 0) + 1; tt++; } } }
  const W = { wf: hasWf ? 0.4 : 0, loc: hasLoc ? 0.3 : 0, cell: hasCell ? 0.15 : 0, time: 0.1, freq: 0.05 }, Wsum = Object.values(W).reduce((a, b) => a + b, 0);
  const sc = Object.entries(by).map(([m, v]) => { const time = tt ? (tm[m] || 0) / tt : 0, freq = ft ? (fq[m] || 0) / ft : 0;
    const score = (W.wf * v.wf + W.loc * v.loc + W.cell * v.cell + W.time * time + W.freq * freq) / Wsum;
    return { m, score, parts: { wf: v.wf, loc: v.loc, cell: v.cell, time } }; }).sort((a, b) => b.score - a.score);
  const [best, second] = sc;
  if (!best || best.score < 0.4 || (second && best.score - second.score < 0.08)) return null;
  const t = myTx().filter((x) => x.merchant && cleanMerchant(x.merchant).trim() === best.m).sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time))[0];
  const why = [best.parts.wf > 0.5 ? '와이파이' : '', best.parts.loc > 0.5 ? '위치' : '', best.parts.cell > 0.5 ? '기지국' : '', best.parts.time > 0.3 ? '시간대' : ''].filter(Boolean);
  return { merchant: best.m, place: t ? PLACE_OF_TX(t) : null, score: best.score, why };
}
function wifiLearn(items) {
  if (S.wifiFp) { S.shopFp = [...(S.shopFp || []), ...S.wifiFp.map((f) => ({ m: f.m, wf: f.fp, cell: {}, loc: null, at: f.at }))]; delete S.wifiFp; }
  for (const x of items || []) {
    const raw = x && (x.fp || x.wf); if (!raw || !x.text) continue;
    let p = []; try { p = SmsParser.parseMessages(x.text, new Date(x.at || Date.now()), { push: true }); } catch {}
    const mer = cleanMerchant((p[0] && p[0].merchant) || '').trim(); if (!mer || p[0].t !== 'spend') continue;
    const c = clueOf(raw, x.at); if (!Object.keys(c.wf).length && !Object.keys(c.cell).length && !c.loc) continue;
    // 넣기 전에 지금까지의 지문으로 맞혀 보기 → 맞힌 비율(숫자만) 기록
    if ((S.shopFp || []).some((f) => f.m === mer)) { const g = shopGuess(c); (S.fpEval ||= []).push({ at: x.at || Date.now(), ok: g ? (g.merchant === mer ? 1 : 0) : -1, wf: Object.keys(c.wf).length > 0, loc: !!c.loc, cell: Object.keys(c.cell).length > 0 }); S.fpEval = S.fpEval.slice(-200); }
    (S.shopFp ||= []).push({ m: mer, wf: c.wf, cell: c.cell, loc: c.loc, at: x.at || Date.now() });
  }
  if (S.shopFp && S.shopFp.length > 500) S.shopFp = S.shopFp.slice(-500);
}
function fpEvalSum() { const E = S.fpEval || [], g = E.filter((e) => e.ok >= 0); return { n: E.length, guessed: g.length, ok: g.filter((e) => e.ok === 1).length, withLoc: E.filter((e) => e.loc).length, withWf: E.filter((e) => e.wf).length }; }
/* 단골 지오펜스(실험 스위치 켠 직접 받는 앱만): 위치가 있는 결제 지문이 있는 가게 중 자주·최근 순 20곳, 가운데 값 위치, 반경 80m.
   알림 문구는 그 가게 종류·보통 금액으로 낸 추천 한 줄 (내 카드만) */
function shopFencesSync() {
  const B = window.BudgerNative; if (!B || typeof B.shopFences !== 'function' || !expState().on) return;
  const g = {}; for (const f of S.shopFp || []) if (f.loc && (f.loc[2] || 0) <= 150) (g[f.m] ||= []).push(f);
  const med = (a) => { const x = [...a].sort((p, q) => p - q); return x[x.length >> 1]; };
  const list = Object.entries(g).sort((a, b) => b[1].length - a[1].length || Math.max(...b[1].map((f) => f.at)) - Math.max(...a[1].map((f) => f.at))).slice(0, 20).map(([m, fs]) => {
    const t = myTx().filter((x) => x.merchant && cleanMerchant(x.merchant).trim() === m).slice(-10), place = t.length ? PLACE_OF_TX(t[t.length - 1]) : null;
    let tip = ''; try { if (place && window.GGBAdvisor) { const amt = med(t.map((x) => x.amt)) || 0; const r = GGBAdvisor.advise(payInput(place, amt)); if (r.best && (r.best.card || r.best.local)) tip = `여기선 ${r.best.head}${r.best.save ? ` · 약 ${r.best.save.toLocaleString('ko-KR')}원 아껴요` : ''}`; } } catch {}
    let h = 0; for (const ch of m) h = (h * 31 + ch.charCodeAt(0)) | 0;
    return { id: String(h >>> 0), name: m, lat: med(fs.map((f) => f.loc[0])), lng: med(fs.map((f) => f.loc[1])), r: 80, tip };
  });
  const sig = JSON.stringify(list); if (sig === S.fenceSig) return;
  S.fenceSig = sig; save(false); try { B.shopFences(sig); } catch {}
}
function ingestTexts(texts, src, label) {
  if (!texts.length) return 0;
  const r = texts.flatMap((t) => { const lt = listCapture(typeof t === 'string' ? t : t.text); if (lt) return lt; if (typeof t === 'string') return SmsParser.parseMessages(t); const p = SmsParser.parseMessages(t.text, t.at ? new Date(t.at) : new Date(), { push: true }); return (p.length ? p : looseNoti(t)).map((x) => ({ ...x, maybe: !!t.maybe || !!x.maybe })); }).filter((x) => !isAdNoti(x)); // 가게 이름 없는 광고·이벤트 알림은 지출이 아님
  return ingestParsed(r, src, label);
}
/* 아이폰 단축어 '이미지에서 텍스트 추출'로 온 카드 이용내역 목록 캡처 → 카드사 화면 구조로 해석 (AI 없음) */
function listCapture(text) {
  if (!window.GGBShot || !GGBShot.looksList(text)) return null;
  const sp = GGBShot.parse(String(text), { today: today() }); if (!sp.rows.length) return null;
  return sp.rows.filter((x) => !x.canceled && x.amt > 0).map((x) => ({ t: x.t, amt: x.amt, date: x.date, time: x.time || '', merchant: x.merchant, issuer: sp.issuer || '', local: false, app: '', wallet: '', install: x.inst || 0, card4: '', appr: '', raw: '', confidence: sp.complete && !x.dateGuess ? 0.9 : 0.6, maybe: !sp.complete }));
}
/* 폰 규칙이 결제 같다고 남겼는데 파서가 못 읽은 알림: 금액만 잡아 '확인할 거'로 (AI 안 씀) */
const AD_NOTI = /\(광고\)|광고|이벤트|쿠폰|당첨|경품|프로모션|혜택|적립 ?예정/;
const isAdNoti = (x) => AD_NOTI.test(x.raw || '') && !cleanMerchant(x.merchant || '').trim();
function looseNoti(t) {
  const m = String(t.text || '').match(/[₩￦]\s?([\d,]+)|([\d,]{3,})\s*원/); const amt = m ? +(m[1] || m[2]).replace(/,/g, '') : 0; if (!amt) return [];
  const at = new Date(t.at || Date.now()), app = (String(t.text).match(/^\[([^\]\n]{1,20})\]/) || [])[1] || '';
  return [{ t: /입금|받았|들어왔/.test(t.text) ? 'in' : /환불|취소/.test(t.text) ? 'refund' : 'spend', amt, date: `${at.getFullYear()}-${String(at.getMonth() + 1).padStart(2, '0')}-${String(at.getDate()).padStart(2, '0')}`, time: `${String(at.getHours()).padStart(2, '0')}:${String(at.getMinutes()).padStart(2, '0')}`, merchant: '', issuer: '', local: false, app, wallet: '', install: 0, card4: '', appr: '', raw: String(t.text).trim(), confidence: 0.3, maybe: true }];
}
/* 카드사 문자의 '누적 N원'을 카드별로 차례대로 기억 → 두 문자 사이에 늘어난 만큼보다 기록이 적으면 빠진 결제가 있다는 뜻(계산은 ledger.js cumGap) */
const cumKey = (x) => { // 카드마다 따로. 끝자리(가려진 모양 포함)는 섞은 숫자로만 남긴다
  const m = x.card4 || (String(x.raw || '').match(/\(([\d*]{3,6})\)|(?<![\d*])(\d\*\d\*|\*\d\*\d|\d\*{2,3}\d?)(?![\d*])/) || []).slice(1).find(Boolean) || '';
  let h = 7; for (const c of m) h = (h * 31 + c.charCodeAt(0)) % 9973; return `h:${x.issuer}:${m ? h : ''}`;
};
function noteCum(r) {
  for (const x of r) { if (!x.cum || x.wallet || !x.issuer || !x.time) continue; const a = accForIssuer(x); if (!a) continue;
    const at = `${x.date} ${x.time}`, k = cumKey(x), c = (S.cum ||= {})[k] ||= { iss: x.issuer, h: [] }; c.acc = a;
    if (c.h.some((p) => p.at === at && p.amt === x.cum)) continue; // 같은 결제가 문자와 앱 알림으로 두 번
    c.h.push({ at, amt: x.cum, ...(x.t === 'refund' ? { r: 1 } : {}) }); c.h.sort((p, q) => (p.at < q.at ? -1 : p.at > q.at ? 1 : 0)); if (c.h.length > 150) c.h.splice(0, c.h.length - 150); }
}
function cumGaps() {
  const from = today().slice(0, 7) + '-01', by = {};
  for (const [k, c] of Object.entries(S.cum || {})) {
    if (!k.startsWith('h:') || !c.h || !acc(c.acc)) continue; // 예전 방식(마지막 누적 하나만)은 건너뜀
    const gap = GGBLedger.cumGap(c.h, S.txs.filter((t) => (t.issuer ? t.issuer === c.iss : t.acc === c.acc)), from);
    // 누적이 카드별이 아니라 카드사 합계인 곳도 있어서 여러 장이면 큰 쪽 하나만 말한다
    if (gap && gap > (by[c.iss]?.gap || 0)) by[c.iss] = { id: c.acc, gap, name: /카드|페이|뱅크|은행/.test(c.iss) ? c.iss : c.iss + '카드' };
  }
  return Object.values(by);
}
/* 승인 → 승인취소(같은 가게·같은 금액, 45일 안)는 짝을 지어 둘 다 지운다. 짝이 이미 장부·확인할 거에 있으면 그 기록을 지운다 */
function cancelPairs(fresh) {
  const key = (m) => cleanMerchant(m || '').replace(/\s+/g, ''), dn = (d) => Date.parse(d + 'T00:00:00') / 864e5;
  const fits = (s, x) => s.t === 'spend' && s.amt === x.amt && key(s.merchant) === key(x.merchant) && dn(s.date) <= dn(x.date) && dn(x.date) - dn(s.date) <= 45 && !(s.issuer && x.issuer && s.issuer !== x.issuer);
  const drop = new Set(); let n = 0;
  for (const x of fresh) {
    if (x.t !== 'refund' || !x.amt || !key(x.merchant) || drop.has(x)) continue;
    const f = fresh.find((s) => s !== x && !drop.has(s) && fits(s, x));
    if (f) { drop.add(f); drop.add(x); n++; continue; }
    const old = [...inboxTx(), ...myTx()].filter((s) => fits(s, x)).sort((a, b) => (b.date + (b.time || '')).localeCompare(a.date + (a.time || '')))[0];
    if (old) { old.deleted = true; old.updated = Date.now(); drop.add(x); n++; }
  }
  for (let i = fresh.length - 1; i >= 0; i--) if (drop.has(fresh[i])) fresh.splice(i, 1);
  return n;
}
function ingestParsed(r, src, label) { if (!r.length) return 0; noteCum(r); // 중복으로 빠지는 알림의 누적도 기억
  // 같은 결제가 카드사 앱과 지갑(삼성 월렛 등)에서 둘 다 오면 하나로: 카드사 쪽을 남기고, 먼저 들어온 지갑 기록은 카드 정보로 고친다
  r.sort((a, b) => (a.wallet || a.payVia ? 1 : 0) - (b.wallet || b.payVia ? 1 : 0));
  const pool = [...myTx(), ...inboxTx()], fresh = []; let fixed = 0;
  for (const x of r) {
    if (fxSettle(x, fresh)) { fixed++; continue; }
    const { d, v } = dupCheck(x, pool);
    if (d && v === 'same') { if (dupMerge(d, x)) fixed++; continue; }
    if (v === 'ask') x.askDup = true;
    fresh.push(x); pool.push({ ...x, _x: x, merchant: cleanMerchant(x.merchant) });
  }
  const gone = cancelPairs(fresh);
  if (fixed || gone) save(false);
  if (gone) toast(`승인 취소된 결제 ${gone}건은 서로 지웠어요`);
  if (!fresh.length) { if (fixed || gone) render(); return 0; }
  const list = fresh.map((x) => { const t = toTx(x); if (x.askDup) t.askDup = true; return t; }); addToInbox(list, src); placeLearn(list); // 버저로 물어본 자리 = 실제 결제한 가게
  const small = list.filter((t, i) => sureTx(fresh[i], t));
  if (small.length) confirmMany(small, `${small.length}건 기록했어요`);
  const rest = list.filter((t) => !t.deleted).length - small.length;
  render(); if (rest) toast(`${label} ${rest}건이 확인할 거에 들어왔어요`);
  return list.length;
}
/* ───── 아이폰 단축어 받은함: 단축어가 서버에 조용히 보내면, 이 폰의 공개키로 잠겨 있다가 앱을 열 때 가져와 푼다 ─────
   열쇠(개인키)는 이 폰 IndexedDB에만(꺼낼 수 없는 키). 서버는 못 읽는다. 가져가면 서버에서 바로 지워진다. */
const inboxUrl = () => { const c = window.GGB_CONFIG || {}; return /\.vercel\.app$/.test(location.hostname) ? '/api/inbox' : c.aiOrigin ? c.aiOrigin.replace(/\/$/, '') + '/api/inbox' : ''; };
const ub64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
async function idbGet(k) { const db = await idb(); return new Promise((res) => { const g = db.transaction('kv').objectStore('kv').get(k); g.onsuccess = () => res(g.result); g.onerror = () => res(null); }); }
async function dropSetup() {
  const u = inboxUrl(); if (!u) throw new Error('off');
  if (S.drop?.reg && await idbGet('dropkey')) return S.drop.code;
  const kp = await crypto.subtle.generateKey({ name: 'RSA-OAEP', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, false, ['wrapKey', 'unwrapKey']);
  const pub = await crypto.subtle.exportKey('jwk', kp.publicKey);
  const code = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(18)))).replace(/\+/g, '-').replace(/\//g, '_');
  const r = await fetch(`${u}?op=key`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code, pub }) });
  if (!r.ok) throw new Error('reg');
  await idbSet('dropkey', kp.privateKey);
  S.drop = { code, reg: true }; save(false); return code;
}
async function dropTake() {
  const u = inboxUrl(); if (!u || !S.drop?.reg || !S.onboarded || !navigator.onLine) return 0;
  try {
    const key = await idbGet('dropkey'); if (!key) return 0;
    const r = await fetch(`${u}?op=take`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code: S.drop.code }) });
    const j = await r.json().catch(() => ({})); const texts = [];
    for (const d of j.drops || []) {
      try {
        const k = await crypto.subtle.unwrapKey('raw', ub64(d.wk), key, { name: 'RSA-OAEP' }, { name: 'AES-GCM' }, false, ['decrypt']);
        texts.push(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: ub64(d.iv) }, k, ub64(d.ct))));
      } catch { /* 못 푸는 건 버림 */ }
    }
    S.drop.last = Date.now(); save(false);
    return ingestTexts(texts, 'shortcut', '단축어로 받은 문자');
  } catch { return 0; }
}
/* 알림 읽기를 켜고 돌아오면 한 번: 버저가 먹고 콩콩 → 지난 내역 채우기로 */
async function nativeOnCheck() {
  if (!NATIVE() || !S.onboarded || S.nativeOn) return;
  if (!nativePerms().noti) return;
  S.nativeOn = true; save(false);
  for (let i = 0; i < 3; i++) await bzPlay('eat', T);
  await bzPlay('bounce', T);
  toast('이제 결제 알림이 저절로 들어와요');
  if ((S.links || []).length) autoPull(true); // 연결 시트를 저절로 띄우지 않는다(첫 알림이 들어올 때 카드사 아이디·비밀번호 화면이 갑자기 떠서 놀람 — 에뮬레이터 점검에서 발견)
}
window.addEventListener('budger-native', () => { nativeDrain(); nativeOnCheck(); if ($('#inForm [data-act=nat-noti]') && !notiOff()) render(); });
function nativePerms() { try { return JSON.parse(window.BudgerNative.perms() || '{}'); } catch (e) { return {}; } }
function handleIncoming() {
  if (new URL(location.href).searchParams.has('move')) { history.replaceState(null, '', location.pathname); moveReceive(); return; }
  const u = new URL(location.href);
  const text = [u.searchParams.get('title'), u.searchParams.get('text'), u.searchParams.get('url')].filter(Boolean).join('\n');
  const join = u.searchParams.get('join');
  if (text || join || u.searchParams.has('add') || u.searchParams.has('paste') || u.searchParams.has('auto')) history.replaceState(null, '', u.pathname);
  if (!S.onboarded) { if (join) S._pendingJoin = join; if (text) S._pendingText = text; return; }
  const j = join || S._pendingJoin; const tx = text || S._pendingText;
  delete S._pendingJoin; delete S._pendingText;
  if (j) {
    if (S.hh && GGBSync.inviteCode(S.hh) === j.trim()) toast('이미 연결된 가계부예요');
    else openSheet(`<h3 id="sheetTitle">초대를 받았어요</h3><p class="muted">이 링크로 연결하면 서로 공유하기로 한 기록만 주고받아요. '나만' 기록과 몸 리듬 기록은 절대 전달되지 않아요.</p><input type="hidden" id="joinCode" value="${esc(j)}"><button class="btn primary block" data-act="hh-join" style="margin-top:14px">연결하기</button>`);
    return;
  }
  if (tx) {
    const src = u.searchParams.get('src') === 'share' ? 'share' : 'shortcut';
    const r0 = SmsParser.parseMessages(tx);
    if (!r0.length) { badgerSay(tx); return; }
    const fresh = r0.filter((x) => !isAdNoti(x)), ads = r0.length - fresh.length, pool = [...myTx(), ...inboxTx()];
    const r = fresh.filter((x) => { if (fxSettle(x)) return false; const { d, v } = dupCheck(x, pool); if (d && v === 'same') { dupMerge(d, x); return false; } if (v === 'ask') x.askDup = true; pool.push({ ...x, merchant: cleanMerchant(x.merchant) }); return true; }), dupN = fresh.length - r.length, gone = cancelPairs(r);
    if (gone || ads || dupN) { save(false); render(); toast(gone ? `승인 취소된 결제 ${gone}건은 서로 지웠어요` : dupN ? `이미 있는 기록 ${dupN}건은 또 넣지 않았어요` : '광고·이벤트 알림이라 장부에 넣지 않았어요'); }
    if (!r.length) return;
    const list = r.map((x) => { const t = toTx(x); if (x.askDup) t.askDup = true; return t; }); const dups = r.map((x) => !!x.askDup);
    addToInbox(list, src);
    const small = list.filter((t, i) => sureTx(r[i], t));
    if (small.length) confirmMany(small, small.length === 1 ? `${small[0].merchant || TYPE[small[0].t].l} ${won(small[0].amt)} 기록했어요` : `${small.length}건 기록했어요`);
    if (small.length < list.length) sheetDeck();
    return;
  }
  if (u.searchParams.has('add')) sheetTx(null);
  if (u.searchParams.has('paste')) sheetBadger();
  if (u.searchParams.has('auto') && S.onboarded) setTimeout(sheetAuto, 300);
}

/* ───── VinUS(와인 셀러 앱) 연결 ─────
   술을 사면 영수증을 찍어 품목을 읽고 VinUS 셀러로 보내고, VinUS에 직접 넣은 병의 구매는 카드 내역과 맞춘다.
   연결 코드는 이 폰에만(S.vinus.code). 순수 도우미는 vinus.js(GGBVinus). */
const VN = () => (S.vinus ||= { code: '', ask: true, seen: {}, last: 0 });
const vnOn = () => !!VN().code;
const vnDrinkTx = (t) => t && !t.deleted && !t.partner && t.t === 'spend' && (t.cat === 'drink' || GGBVinus.isDrink(t.merchant));
function vnLog(body) { (S.aiLog ||= []).push({ at: Date.now(), body }); if (S.aiLog.length > 60) S.aiLog = S.aiLog.slice(-60); }
function vnLink(code) {
  code = String(code || '').trim();
  if (!GGBVinus.validCode(code)) { toast('연결 코드가 아니에요. VinUS 설정 › Budger 연결에서 복사해 주세요'); return false; }
  VN().code = code; VN().last = 0; save(false); toast('VinUS와 연결했어요'); setTimeout(() => vnPull(true), 300); return true;
}
/* 주소의 #vinus=코드 또는 ?vinus=코드 (VinUS 설정의 'Budger에서 열어 연결하기'. 앱으로 바로 여는 링크는 #을 못 실어서 ?로 옴) */
function vnHash() {
  const u = new URL(location.href), m = u.hash.match(/vinus=([\w.-]+)/), code = m ? m[1] : u.searchParams.get('vinus');
  if (!m && !u.searchParams.has('vinus')) return;
  u.searchParams.delete('vinus');
  history.replaceState(null, '', u.pathname + u.search + (m ? '' : u.hash));
  if (!code) return;
  if (S.onboarded) vnLink(code); else S._pendingVinus = code;
}
function sheetVinus() {
  const v = VN();
  openSheet(`<h3 id="sheetTitle" class="bigtitle">술 산 건<br>VinUS 셀러로</h3>
    <p class="muted">와인·위스키를 사면 영수증 품목을 VinUS 셀러에 담고, VinUS에 넣은 병은 카드 내역과 맞춰 '술'로 묶어요. 가게·날짜·금액·술 품목만 오가요. 카드·계좌·메모는 보내지 않아요.</p>
    ${v.code ? `<div class="list">
      <div class="li"><span class="t">연결됨<small>${v.last ? `마지막으로 맞춘 때 ${new Date(v.last).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })}` : '아직 맞춰 보지 않았어요'}</small></span></div>
      <div class="li"><span class="t">술 사면 물어보기<small>와인샵·주류 가게 결제가 들어오면 VinUS에 담을지 물어요</small></span><button class="switch" role="switch" data-vn="ask" aria-checked="${v.ask !== false}" aria-label="술 사면 물어보기"></button></div>
      <button class="li" data-vn="pull"><span class="t">지금 VinUS 구매 맞추기</span>${ic('refresh', 's')}</button>
      <a class="li" href="${GGBVinus.ORIGIN}/budger" target="_blank" rel="noopener"><span class="t">VinUS에서 받은 구매 보기</span>${ic('right', 's')}</a>
    </div><button class="btn block" data-vn="unlink" style="margin-top:10px">이 폰에서 연결 끊기</button>`
    : `<a class="btn primary block" href="${esc(vnJoinUrl(null))}" target="_blank" rel="noopener">VinUS 열어 바로 잇기</a>
      <p class="small muted" style="margin:12px 0 4px">VinUS에서 로그인(처음이면 가입)하면 자동으로 이어져요. 홈 화면에 설치한 Budger라 안 되면 코드를 붙여 넣어 주세요: VinUS 설정 › Budger 연결 › 연결 코드 만들기.</p>
      <input class="input" id="vnCode" placeholder="연결 코드 붙여 넣기" autocomplete="off" autocapitalize="off" spellcheck="false">
      <button class="btn block" data-vn="link" style="margin-top:10px">코드로 연결</button>`}`);
}
/* 영수증 → 술 품목 (AI). 읽기용 1600px, VinUS에 붙일 사진 900px */
async function vnRead(file) {
  const url = aiUrl(); if (!url || !navigator.onLine) return { err: 'AI가 꺼져 있어서 영수증을 읽을 수 없어요' };
  const bmp = await createImageBitmap(file);
  const shrink = (max, q) => { const k = Math.min(1, max / Math.max(bmp.width, bmp.height)); const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k); c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', q); };
  const img = shrink(1600, 0.82), small = shrink(900, 0.6);
  try {
    const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ op: 'drinks', img, anon: fbState().anon }) });
    const j = await r.json().catch(() => ({}));
    if (!Array.isArray(j.items)) return { err: j.fallback === 'cap' ? '이번 달 AI를 다 써서 영수증을 못 읽어요' : '영수증을 읽지 못했어요' };
    const d = today(); if (!S.aiMonth || S.aiMonth.ym !== ymOf(d)) S.aiMonth = { ym: ymOf(d), n: 0 }; S.aiMonth.n++;
    vnLog(`영수증 사진 1장 → 술 품목 ${j.items.length}줄 읽음 (VinUS에 담기)`); save(false);
    return { read: { store: j.store, date: j.date, items: j.items.map((x) => ({ ...x, on: x.kind !== 'beer' })) }, small }; // 맥주는 VinUS 셀러에 안 들어가서 꺼 둠
  } catch { return { err: '연결이 안 돼서 영수증을 못 읽었어요' }; }
}
let VNR = null; // 지금 담는 중: { id, read, photo }
function sheetVinusSend(id) {
  const t = S.txs.find((x) => x.id === id); if (!t) return;
  if (!VNR || VNR.id !== id) VNR = { id, read: null, photo: null, busy: false };
  const r = VNR.read, won0 = (n) => (n ? won(n) : '값 모름');
  const KIND = { wine: '와인', sparkling: '스파클링', whisky: '위스키', spirit: '증류주', sake: '사케', beer: '맥주', other: '기타' };
  openSheet(`<p class="small muted" style="margin:0">${esc(t.merchant || '술 구매')} · ${won(t.amt)} · ${md(t.date)}</p>
    <h3 id="sheetTitle" class="bigtitle">셀러에<br>담을까요?</h3>
    ${r ? (r.items.length ? `<p class="muted">영수증에서 술 ${r.items.length}줄을 읽었어요. 셀러에 넣을 것만 체크하세요. 맥주는 장부 메모에만 남아요.</p>
      <div class="parsed">${r.items.map((l, i) => `<label class="pitem"><input type="checkbox" data-vnline="${i}" ${l.on ? 'checked' : ''}><span class="t"><b>${esc(l.name)}</b><span>${KIND[l.kind] || ''}${l.qty > 1 ? ` · ${l.qty}개` : ''} · ${won0(l.unit_price)}</span></span></label>`).join('')}</div>`
      : `<p class="muted">영수증에서 술 품목을 못 찾았어요. 영수증 없이 보내면 VinUS에서 라벨을 찍어 넣을 수 있어요.</p>`)
    : `<p class="muted">영수증을 찍으면 품목·수량·한 병 값이 VinUS에 미리 채워져요. 사진은 VinUS의 그 병 기록에도 붙어요.</p>
      <input type="file" id="vnFile" accept="image/*" capture="environment" hidden>
      <button class="btn primary block" data-vn="shoot" ${VNR.busy ? 'disabled' : ''}>${VNR.busy ? '영수증 읽는 중…' : `${ic('camera', 's')}영수증 찍기`}</button>`}
    <div class="sticky-act" style="display:grid;grid-template-columns:1fr 2fr;gap:8px;margin-top:12px">
      <button class="btn" data-vn="no">안 담기</button>
      <button class="btn ${r ? 'primary' : ''}" data-vn="send" ${VNR.busy ? 'disabled' : ''}>${r && r.items.length ? 'VinUS로 보내기' : '영수증 없이 보내기'}</button>
    </div>`, () => { if (VNR?.id === id && !VNR.busy) VNR = null; });
}
async function vnSend(id) {
  const t = S.txs.find((x) => x.id === id); if (!t || !vnOn()) return;
  const body = GGBVinus.payload(t, VNR?.id === id ? VNR.read : null, VNR?.id === id && VNR.read?.items.some((l) => l.on) ? VNR.photo : null);
  try {
    await GGBVinus.send(VN().code, body);
    t.vinus = { at: Date.now(), n: body.lines.length }; t.updated = Date.now();
    const all = VNR?.id === id && VNR.read ? VNR.read.items : [];
    if (all.length) { t.drinks = all.map(({ name, qty, unit_price, kind }) => ({ name, qty, unit_price, kind })); if (!t.memo) t.memo = GGBVinus.linesMemo(all); }
    if (t.cat !== 'drink' && !t.catEdited) t.cat = 'drink';
    vnLog(`VinUS로 보냄: ${body.store || ''} · ${body.date} · ${won(body.total || 0)}${body.lines.length ? ` · 품목 ${body.lines.length}줄 (${GGBVinus.linesMemo(body.lines)})` : ''}${body.photo ? ' · 영수증 사진' : ''}`);
    VNR = null; save(); closeSheet(); render(); toast('VinUS로 보냈어요. VinUS에서 확인하면 셀러에 들어가요');
  } catch (e) {
    if (e.status === 401) { VN().code = ''; save(false); toast('VinUS 연결이 끊겼어요. VinUS 설정에서 다시 연결해 주세요'); closeSheet(); return; }
    toast(e.message || 'VinUS에 닿지 못했어요');
  }
}
/* 술 결제가 들어오면 한 번 물어봄 (가게에서 산 것만, 바·펍은 안 물음) */
let vnAskT;
/* VinUS를 안 쓰는 사람: 술 가게 결제가 두 번째일 때 딱 한 번 "셀러에도 담아 둘까요?" (하루 한 번 말 걸기 예산 안에서, '다시 안 묻기'면 끝, 그 뒤엔 설정에만) */
function vnInviteSoon() {
  const v = VN(); if (v.invited || S.sample || !navigator.onLine) return;
  clearTimeout(vnAskT); vnAskT = setTimeout(() => {
    if (sheet.classList.contains('on')) return vnInviteSoon();
    const shops = myTx().filter((x) => vnDrinkTx(x) && GGBVinus.isShop(x.merchant));
    const t = shops.find((x) => Date.now() - (x.updated || x.created || 0) < 15 * 60e3);
    if (shops.length < 2 || !t) return;
    if (S.talkDay === today() && S.talkWhat !== 'vinus') return;
    S.talkDay = today(); S.talkWhat = 'vinus'; v.invited = true; save(false); sheetVinusInvite(t.id);
  }, 1200);
}
const vnJoinUrl = (t) => `${GGBVinus.ORIGIN}/budger/join?${new URLSearchParams({ back: location.origin, ...(t ? { ref: t.id, store: t.merchant || '', date: t.date, total: String(t.amt) } : {}) })}`;
function sheetVinusInvite(id) {
  const t = S.txs.find((x) => x.id === id); if (!t) return;
  openSheet(`<p class="small muted" style="margin:0">${esc(t.merchant || '술 구매')} · ${won(t.amt)} · ${md(t.date)}</p>
    <h3 id="sheetTitle" class="bigtitle">셀러에도<br>담아 둘까요?</h3>
    <p class="muted">VinUS는 산 와인·위스키를 셀러처럼 모아 보고 마신 날을 적는 앱이에요. 누르면 이 구매가 채워진 채로 열리고, 가입하면 Budger와 바로 이어져요. 가게·날짜·금액만 넘어가요.</p>
    <div class="sticky-act" style="display:grid;grid-template-columns:1fr 2fr;gap:8px;margin-top:12px">
      <button class="btn" data-vn="invite-off">다시 안 묻기</button>
      <a class="btn primary" href="${esc(vnJoinUrl(t))}" target="_blank" rel="noopener" data-vn="invite-go">VinUS에서 담기</a>
    </div>`);
}
function vnSoon() {
  if (!vnOn()) { try { vnInviteSoon(); } catch {} return; }
  if (VN().ask === false) return;
  clearTimeout(vnAskT); vnAskT = setTimeout(() => {
    if (sheet.classList.contains('on')) return vnSoon();
    const now = Date.now();
    const t = S.txs.find((x) => vnDrinkTx(x) && x.status === 'confirmed' && !x.vinus && !x.vinusAsked && !x.vinusRef && GGBVinus.isShop(x.merchant) && now - (x.updated || x.created || 0) < 15 * 60e3);
    if (!t) return;
    t.vinusAsked = true; save(false); sheetVinusSend(t.id);
  }, 1200);
}
/* VinUS → Budger: 최근 60일 구매를 받아 맞춤 (열 때마다, 30분에 한 번) */
async function vnPull(force) {
  if (!vnOn() || !navigator.onLine) return;
  const v = VN(); if (!force && Date.now() - (v.last || 0) < 30 * 60e3) return;
  let list;
  try { list = await GGBVinus.purchases(v.code); } catch (e) { if (e.status === 401) { v.code = ''; save(false); } if (force) toast(e.message || 'VinUS에 닿지 못했어요'); return; }
  v.last = Date.now(); v.seen ||= {};
  const { links, fresh, stale } = GGBVinus.match(list, S.txs, v.seen);
  const byKey = Object.fromEntries(list.map((p) => [p.key, p]));
  for (const l of [...links, ...stale]) {
    const t = S.txs.find((x) => x.id === l.txId), p = byKey[l.key]; if (!t || !p) continue;
    t.vinusRef = p.key; if (!t.catEdited) t.cat = 'drink'; if (!t.memo) t.memo = GGBVinus.bottlesMemo(p.bottles); t.updated = Date.now();
    if (l.dropId) { const d = S.txs.find((x) => x.id === l.dropId); if (d) { d.deleted = true; d.updated = Date.now(); } }
    v.seen[p.key] = p.total;
  }
  const accId = S.accs.find((a) => a.kind === 'card' && a.owner !== 'us')?.id || S.accs[0]?.id;
  for (const p of fresh) {
    const old = S.txs.find((x) => x.vinusRef === p.key && !x.deleted);
    if (old) { if (old.status === 'inbox') { old.amt = p.total; old.memo = GGBVinus.bottlesMemo(p.bottles); old.updated = Date.now(); } v.seen[p.key] = p.total; continue; }
    S.txs.push({ id: uid(), t: 'spend', amt: p.total, date: p.date, time: '', merchant: p.place || 'VinUS 구매', memo: GGBVinus.bottlesMemo(p.bottles), cat: 'drink', acc: accId, to: '', share: defaultShare('drink', accId), status: 'inbox', source: 'vinus', src: 'vinus', vinusRef: p.key, created: Date.now(), updated: Date.now() });
    v.seen[p.key] = p.total;
  }
  const n = links.length + stale.length, m = fresh.length;
  save(false); if (n || m) { render(); toast(m ? `VinUS 구매 ${m}건이 확인할 거에 왔어요` : `VinUS 구매 ${n}건을 카드 내역과 맞췄어요`); } else if (force) toast('새로 맞출 VinUS 구매가 없어요');
}
document.addEventListener('click', async (e) => {
  const el = e.target.closest('[data-vn],[data-vnline]'); if (!el) return;
  if (el.dataset.vnline !== undefined) { const l = VNR?.read?.items[+el.dataset.vnline]; if (l) l.on = el.checked; return; }
  const a = el.dataset.vn;
  if (a === 'open') sheetVinus();
  else if (a === 'invite-off') { VN().invited = true; save(false); closeSheet(); toast('다시 묻지 않을게요. 설정 › VinUS 연결에서 언제든 이을 수 있어요'); }
  else if (a === 'invite-go') setTimeout(closeSheet, 300);
  else if (a === 'link') { if (vnLink($('#vnCode')?.value)) sheetVinus(); }
  else if (a === 'unlink') { VN().code = ''; save(false); closeSheet(); render(); toast('이 폰에서 VinUS 연결을 끊었어요'); }
  else if (a === 'ask') { VN().ask = VN().ask === false; el.setAttribute('aria-checked', VN().ask); save(false); }
  else if (a === 'pull') vnPull(true);
  else if (a === 'tx') { const id = F?.id; closeSheet(); setTimeout(() => (vnOn() ? sheetVinusSend(id) : sheetVinus()), 320); }
  else if (a === 'no') { VNR = null; closeSheet(); }
  else if (a === 'send') vnSend(VNR?.id);
  else if (a === 'shoot') {
    const f = $('#vnFile'); if (!f) return;
    f.onchange = async () => {
      const file = f.files?.[0]; if (!file || !VNR) return;
      const id = VNR.id; VNR.busy = true; sheetVinusSend(id);
      const out = await vnRead(file);
      if (!VNR || VNR.id !== id) return;
      VNR.busy = false;
      if (out.err) { toast(out.err); sheetVinusSend(id); return; }
      VNR.read = out.read; VNR.photo = out.small; sheetVinusSend(id);
    };
    f.click();
  }
});

/* PWA */
let deferredPrompt = null;
window.addEventListener('appinstalled', () => { S.installed = true; save(false); instBar(); });
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferredPrompt = e; if ($('.welcome') && !$('.welcome [data-act=install-go]')) sheetWelcome(); });
/* 버전 표시: 화면이 쓰는 셸 버전(서비스 워커) · 안드로이드 앱 버전 */
let SWV = '';
function verLine() { const apk = (navigator.userAgent.match(/BudgerApp\/([\w.]+)/) || [])[1]; return [SWV ? SWV.replace('budger-', '') : '', apk ? `앱 ${+apk < 14 ? '예전 빌드' : apk}` : ''].filter(Boolean).join(' · ') || '웹'; }
function askSwVer() { const c = navigator.serviceWorker?.controller; if (!c) return; const ch = new MessageChannel(); ch.port1.onmessage = (e) => { SWV = e.data || ''; const el = $('.ver'); if (el) el.textContent = verLine(); }; c.postMessage('ver', [ch.port2]); }
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
  askSwVer();
  // 새 버전이 켜지면(배포 직후 첫 실행) 띠 하나: 다시 열면 새 화면
  let hadCtl = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    askSwVer(); if (!hadCtl) { hadCtl = true; return; }
    if ($('#newVer')) return;
    const b = document.createElement('button'); b.id = 'newVer'; b.className = 'newver'; b.textContent = '새 버전이에요 · 다시 열기'; b.onclick = () => location.reload();
    document.body.appendChild(b);
  });
}

function materialize() {
  let n = 0, auto = 0;
  for (const r of S.recur || []) {
    if (r.off) continue;
    for (const date of GGBCore.dueDates(r.rule, r.last, today())) {
      const now = Date.now(), t = { ...r.tpl, id: `${r.id}_${date}`, date, recurId: r.id, created: now, updated: now, source: 'recurring', status: r.auto || S.autoRules?.recur !== false ? 'confirmed' : 'inbox' };
      r.last = date; if (S.txs.some((x) => x.id === t.id)) continue;
      S.txs.push(t); n++; if (t.status === 'confirmed') auto++;
    }
  }
  if (n) { save(); setTimeout(() => toast(n - auto ? `고정 지출 ${n - auto}건이 확인할 거에 들어왔어요` : `고정 지출 ${n}건을 기록했어요`), 400); }
}
load();
/* 둘러보기 주소: ?try=1 (처음이면 예시 데이터로 바로 시작) &tab=fin|us &act=paste|shot|pay|badger|auto — 시뮬레이터 점검·미리보기용 */
{ const q = new URL(location.href).searchParams;
  if (q.get('try') === '1' && !S.onboarded) { S.me.name = '버저'; S.me.mode = q.get('mode') === 'solo' ? 'solo' : 'couple'; S.onboarded = true; S.welcomed = true; makeSample(); localStorage.setItem('ggb.web', '1'); save(false); }
  if (/^(pay|add|todo|srch|cycle)$|^(pay|tx)\.[\w-]+$/.test(q.get('open') || '') && S.onboarded) setTimeout(() => window.__budgerOpen(q.get('open')), 900);
  if (q.get('try') === '1') { if (['fin', 'us', 'set'].includes(q.get('tab'))) UI.tab = q.get('tab'); const a = q.get('act'); if (q.get('day') && /^\d{4}-\d{2}-\d{2}$/.test(q.get('day'))) setTimeout(() => sheetDay(q.get('day')), 900); if (['paste', 'shot', 'pay', 'badger', 'auto', 'trust', 'todo', 'srch'].includes(a)) setTimeout(() => { const x = document.createElement('button'); x.dataset.act = a; x.hidden = true; document.body.appendChild(x); x.click(); x.remove(); }, 800); } }
// 맞추는 기기는 다른 기기에서 고친 것을 먼저 받고 나서 고정 지출·대출을 적는다
const dueNow = () => { const k = S.txs.length; materialize(); materializeLoans(); return S.txs.length !== k; };
if (!gOn()) dueNow();
try { taxMoment(); } catch {}
remindPush();
render();
if (S.usFixN > 0 && !S.usFixShown) { S.usFixShown = 1; save(false); setTimeout(() => toast(`자동으로 '우리'가 됐던 기록 ${S.usFixN}건을 내 기록으로 돌렸어요`), 1400); }
handleIncoming();
authReturn();
takeSharedShots();
syncNow(false);
if (gOn()) CFG_READY.then(() => devSync()).catch(() => {}).then(() => { if (dueNow()) devDraw(); });
loadChangelog();
/* 장부 맨 위에서 당기면 전체 기록·찾기 보기, 거기서 맨 위에서 한 번 더 당기면 달력으로 돌아옴 (사용자 12-20) */
const PULL = { y0: null, dy: 0 };
document.addEventListener('touchstart', (e) => {
  if (UI.tab !== 'book' || UI.cal || scrollY > 0 || $('#sheet.on') || !e.target.closest('main') || e.target.closest('input,textarea')) { PULL.y0 = null; return; }
  PULL.y0 = e.touches[0].clientY; PULL.dy = 0;
}, { passive: true });
document.addEventListener('touchmove', (e) => {
  if (PULL.y0 == null) return; const m = $('main'); if (!m) return;
  PULL.dy = Math.max(0, e.touches[0].clientY - PULL.y0);
  const d = Math.min(64, PULL.dy * 0.45); m.style.transition = 'none'; m.style.transform = d ? `translateY(${d}px)` : '';
}, { passive: true });
document.addEventListener('touchend', () => {
  if (PULL.y0 == null) return; const m = $('main'); PULL.y0 = null;
  const open = PULL.dy * 0.45 >= 44; PULL.dy = 0;
  if (m) { m.style.transition = 'transform .32s cubic-bezier(.23,1,.32,1)'; m.style.transform = ''; }
  if (open) { if (UI.srch) { if (!S.pullBack) { S.pullBack = true; save(false); } bookSwap(false); } else { UI.pulled = true; bookSwap(true); } }
});
/* 달력 ↔ 전체 장부 바꿀 때 같은 숫자가 제자리에서 카드로 커지고(반대는 작아지고) 줄은 아래에서 차례로 올라온다.
   전엔 화면이 통째로 갈아 끼워져서 '같은 걸 펼쳤다'는 느낌이 없었음(사용자 12-21) */
function bookSwap(toList) {
  UI.srch = toList; UI.bf = {}; if (!toList) UI.q = '';
  const y0 = scrollY; render(); scrollTo(0, Math.min(y0, scrollY));
  if (RM() || !Element.prototype.animate) return;
  // 위(기록 상태·큰 숫자·달 머리 줄)는 그대로, 칸 ↔ 줄만 바뀜: 새 몸통이 머리 줄 아래에서 펼쳐짐
  const E = 'cubic-bezier(.23,1,.32,1)', body = toList ? [...document.querySelectorAll('main .blist .bcal-f, main .blist .tl > *')].slice(0, 12) : [...document.querySelectorAll('main .bcal2 .g, main .bcal2 .bcal-f')];
  body.forEach((el, i) => el.animate([{ transform: `translateY(${toList ? -10 : 10}px) scaleY(.96)`, transformOrigin: 'top', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 320, delay: i * 22, easing: E, fill: 'backwards' }));
}
function pullHint() {
  if (S.pullHint || UI.tab !== 'book' || UI.cal || !myTx().length || RM()) return;
  S.pullHint = true; save(false);
  setTimeout(() => $('main')?.animate([{ transform: 'none' }, { transform: 'translateY(12px)', offset: 0.45 }, { transform: 'none' }], { duration: 600, easing: 'cubic-bezier(.23,1,.32,1)' }), 900);
}
document.addEventListener('contextmenu', (e) => { if (e.target.closest('#bzTile')) e.preventDefault(); });
setTimeout(maybeWelcome, 900);
instVisit();
{ const h = new Date().getHours(), gap = S.lastOpen ? Date.now() - S.lastOpen : 0; if (S.onboarded) { S.lastOpen = Date.now(); save(false); setTimeout(() => (window.BLife ? feel('hello', { hour: h, long: gap >= 3 * 864e5 }) : (h >= 23 || h < 5 || gap >= 3 * 864e5) && bzPlay('sleep', T)), 1200); } }
bzIdleLoop();
vnHash(); addEventListener('hashchange', vnHash);
if (S.onboarded) { fxRefresh(); setTimeout(() => diagSend(false), 5000); setTimeout(coinsOnOpen, 1800); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') setTimeout(coinsOnOpen, 1200); }); if (S._pendingVinus) { const c = S._pendingVinus; delete S._pendingVinus; vnLink(c); } setTimeout(nativeDrain, 600); setTimeout(() => autoPull(), 1500); setTimeout(dropTake, 900); setTimeout(() => vnPull(), 2500); aiCatSoon(4000); cardAutoSoon(7000); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { cardAutoSoon(3000); autoPull(); dropTake(); vnPull(); } }); }
fbFlush();
}
