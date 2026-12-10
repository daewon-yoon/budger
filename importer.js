/* 은행·카드 거래내역 파일 가져오기: CSV, 엑셀(xlsx), 은행식 .xls(HTML 표)
   파일은 기기 안에서만 읽는다. 서버로 보내지 않는다. */
(function (root) {
  'use strict';

  /* ── 파일 → 2차원 배열 ── */
  async function readFile(file) {
    const buf = new Uint8Array(await file.arrayBuffer());
    if (buf[0] === 0x50 && buf[1] === 0x4b) return readXlsx(buf);
    if (buf[0] === 0xd0 && buf[1] === 0xcf) throw new Error('old-xls');
    const text = decodeText(buf);
    if (/<table[\s>]/i.test(text)) return readHtmlTable(text);
    return readCsv(text);
  }
  function decodeText(buf) {
    let t = new TextDecoder('utf-8').decode(buf);
    const bad = (t.match(/�/g) || []).length;
    if (bad > 3) { try { t = new TextDecoder('euc-kr').decode(buf); } catch (e) { /* 그대로 */ } }
    return t.replace(/^﻿/, '');
  }
  function readCsv(text) {
    const first = text.split(/\r?\n/).slice(0, 5).join('\n');
    const sep = (first.match(/\t/g) || []).length > (first.match(/,/g) || []).length ? '\t' : ',';
    const rows = []; let row = [], cell = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; continue; }
      if (c === '"') q = true;
      else if (c === sep) { row.push(cell); cell = ''; }
      else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
      else cell += c;
    }
    if (cell || row.length) { row.push(cell); rows.push(row); }
    return rows.map((r) => r.map((x) => x.trim())).filter((r) => r.some((x) => x));
  }
  const unent = (s) => s.replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#(\d+);/g, (m, n) => String.fromCharCode(+n)).replace(/\s+/g, ' ').trim();
  function readHtmlTable(html) {
    const rows = [];
    for (const tr of html.match(/<tr[\s\S]*?<\/tr>/gi) || []) {
      const cells = (tr.match(/<t[dh][\s\S]*?<\/t[dh]>/gi) || []).map(unent);
      if (cells.some((x) => x)) rows.push(cells);
    }
    return rows;
  }
  /* xlsx: zip을 직접 풀고 첫 시트만 읽는다 */
  async function inflate(data) {
    const ds = new DecompressionStream('deflate-raw');
    const out = await new Response(new Blob([data]).stream().pipeThrough(ds)).arrayBuffer();
    return new Uint8Array(out);
  }
  async function unzip(buf, want) {
    const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
    let eocd = -1;
    for (let i = buf.length - 22; i >= Math.max(0, buf.length - 70000); i--) if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    if (eocd < 0) throw new Error('zip');
    const n = dv.getUint16(eocd + 10, true); let p = dv.getUint32(eocd + 16, true);
    const out = {}; const dec = new TextDecoder();
    for (let k = 0; k < n; k++) {
      if (dv.getUint32(p, true) !== 0x02014b50) break;
      const method = dv.getUint16(p + 10, true), csize = dv.getUint32(p + 20, true);
      const nl = dv.getUint16(p + 28, true), el = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), off = dv.getUint32(p + 42, true);
      const name = dec.decode(buf.subarray(p + 46, p + 46 + nl));
      if (want(name)) {
        const ln = dv.getUint16(off + 26, true), le = dv.getUint16(off + 28, true);
        const data = buf.subarray(off + 30 + ln + le, off + 30 + ln + le + csize);
        out[name] = dec.decode(method === 8 ? await inflate(data) : data);
      }
      p += 46 + nl + el + cl;
    }
    return out;
  }
  const xmlText = (s) => unent((s.match(/<t[^>]*>[\s\S]*?<\/t>/g) || []).map((t) => t.replace(/<\/?t[^>]*>/g, '')).join(''));
  async function readXlsx(buf) {
    const f = await unzip(buf, (n) => n === 'xl/sharedStrings.xml' || /^xl\/worksheets\/sheet\d+\.xml$/.test(n));
    const shared = (f['xl/sharedStrings.xml'] || '').match(/<si>[\s\S]*?<\/si>/g)?.map(xmlText) || [];
    const sheetName = Object.keys(f).filter((n) => n.startsWith('xl/worksheets/')).sort()[0];
    if (!sheetName) throw new Error('sheet');
    const rows = [];
    for (const r of f[sheetName].match(/<row[\s\S]*?<\/row>/g) || []) {
      const row = [];
      for (const c of r.match(/<c\b[^>]*?(?:\/>|>[\s\S]*?<\/c>)/g) || []) {
        const ref = (c.match(/\br="([A-Z]+)\d+"/) || [])[1]; const type = (c.match(/\bt="(\w+)"/) || [])[1];
        const col = ref ? [...ref].reduce((a, ch) => a * 26 + ch.charCodeAt(0) - 64, 0) - 1 : row.length;
        const v = (c.match(/<v>([\s\S]*?)<\/v>/) || [])[1];
        let val = '';
        if (type === 's') val = shared[+v] ?? '';
        else if (type === 'inlineStr') val = xmlText(c);
        else if (v != null) val = unent(v);
        row[col] = val;
      }
      for (let i = 0; i < row.length; i++) if (row[i] == null) row[i] = '';
      if (row.some((x) => x)) rows.push(row);
    }
    return rows;
  }

  /* ── 2차원 배열 → 거래 ── */
  const H = {
    date: /^(거래|이용|승인|사용|결제)?\s*(일시|일자|날짜|일)$|거래일|이용일|승인일|사용일|거래\s*일시|날짜|일자/,
    time: /^(거래|이용|승인)?\s*(시간|시각)$/,
    out: /출금|찾으신|지급\s*금액|보낸\s*금액/,
    inn: /입금|맡기신|받은\s*금액/,
    amt: /이용\s*금액|승인\s*금액|결제\s*금액|사용\s*금액|거래\s*금액|^금액|금액\(원\)|^금액$/,
    skip: /잔액|수수료|할인|포인트|적립|원금|이자|해외|환율|외화|후\s*잔/,
  };
  const MER = [/가맹점|상호/, /이용\s*하신\s*곳|이용처|사용처/, /기재\s*내용|^내용$|거래\s*내용|받는\s*분|보낸\s*분|거래처|상대/, /적요|메모|비고/];
  const norm = (h) => String(h || '').replace(/\s+/g, ' ').trim();

  function findHeader(rows) {
    for (let i = 0; i < Math.min(rows.length, 40); i++) {
      const r = rows[i].map(norm);
      const d = r.findIndex((h) => H.date.test(h) && !H.skip.test(h) && h.length <= 12);
      if (d < 0) continue;
      const pick = (re) => r.findIndex((h) => re.test(h) && !H.skip.test(h));
      const out = pick(H.out), inn = pick(H.inn), amt = pick(H.amt);
      if (out < 0 && inn < 0 && amt < 0) continue;
      let mer = -1, memo = -1;
      for (const re of MER) { const k = r.findIndex((h, j) => re.test(h) && j !== d); if (k >= 0) { if (mer < 0) mer = k; else if (memo < 0 && k !== mer) memo = k; } }
      const kinds = r.map((h, j) => (/구분|유형|상태|취소/.test(h) && j !== d && j !== mer && j !== memo ? j : -1)).filter((j) => j >= 0);
      return { row: i, date: d, time: pick(H.time), out, inn, amt, mer, memo, kinds };
    }
    return null;
  }
  function num(s) {
    if (s == null) return 0;
    let t = String(s).replace(/[,\s원₩]/g, '');
    const neg = /^\(.*\)$/.test(t) || /^-/.test(t) || /-$/.test(t);
    t = t.replace(/[()+-]/g, '');
    const v = parseFloat(t); return isNaN(v) ? 0 : (neg ? -v : v);
  }
  const pad = (n) => String(n).padStart(2, '0');
  function parseDate(s, refYear) {
    s = String(s || '').trim(); if (!s) return null;
    if (/^\d{5}(\.\d+)?$/.test(s)) { // 엑셀 날짜 숫자
      const v = parseFloat(s); const d = new Date(Date.UTC(1899, 11, 30) + Math.floor(v) * 864e5);
      const mins = Math.round((v % 1) * 1440);
      return { date: `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`, time: mins ? `${pad(Math.floor(mins / 60))}:${pad(mins % 60)}` : '' };
    }
    let m = s.match(/(\d{4})\s*[.\-/년]\s*(\d{1,2})\s*[.\-/월]\s*(\d{1,2})/) || s.match(/^(\d{4})(\d{2})(\d{2})/);
    let y, mo, d;
    if (m) { [, y, mo, d] = m; } else if ((m = s.match(/^(\d{2})[.\-/](\d{1,2})[.\-/](\d{1,2})/))) { y = 2000 + +m[1]; mo = m[2]; d = m[3]; } else if ((m = s.match(/^(\d{1,2})[.\-/월]\s*(\d{1,2})/))) { y = refYear; mo = m[1]; d = m[2]; } else return null;
    if (+mo < 1 || +mo > 12 || +d < 1 || +d > 31) return null;
    const t = s.slice(m.index + m[0].length).match(/(\d{1,2}):(\d{2})/);
    return { date: `${y}-${pad(mo)}-${pad(d)}`, time: t ? `${pad(t[1])}:${t[2]}` : '' };
  }
  const CARD_BILL = /카드\s*(대금|결제)|결제\s*대금|카드값|^(삼성|신한|현대|국민|KB|롯데|하나|우리|비씨|BC|농협|NH)\s*카드$/i;
  const SEND = /이체|송금|타행|모바일|인터넷|토스\s*송금|카카오페이\s*송금|오픈뱅킹|ATM|출금$/;
  const SAVE = /적금|예금|청약|펀드|증권|투자/;

  function toRecords(rows, opts = {}) {
    const refYear = opts.year || new Date().getFullYear();
    const h = findHeader(rows);
    if (!h) return { ok: false, reason: 'header', records: [] };
    const recs = [];
    for (const r of rows.slice(h.row + 1)) {
      const dt = parseDate(r[h.date], refYear); if (!dt) continue;
      const kind = h.kinds.map((j) => String(r[j] || '')).join(' '); const status = kind;
      let merchant = h.mer >= 0 ? String(r[h.mer] || '').trim() : '';
      const memo = h.memo >= 0 ? String(r[h.memo] || '').trim() : '';
      if (!merchant && memo) merchant = memo;
      const time = dt.time || (h.time >= 0 ? (String(r[h.time] || '').match(/\d{1,2}:\d{2}/) || [''])[0].padStart(5, '0') : '');
      let t, amt;
      const o = h.out >= 0 ? num(r[h.out]) : 0, i = h.inn >= 0 ? num(r[h.inn]) : 0;
      if (o > 0 || i > 0) { // 은행: 출금·입금 칸
        if (i > 0 && o <= 0) { t = 'in'; amt = i; }
        else { amt = o; t = CARD_BILL.test(merchant) || CARD_BILL.test(memo) ? 'xfer' : SAVE.test(merchant + ' ' + memo) ? 'xfer' : SEND.test(memo + ' ' + kind) && !/체크|카드/.test(memo + ' ' + kind) ? 'out' : 'spend'; }
      } else {
        const a = h.amt >= 0 ? num(r[h.amt]) : 0; if (!a) continue;
        if (/입금/.test(kind)) { t = 'in'; amt = Math.abs(a); }
        else if (/출금|송금|이체|결제/.test(kind)) { amt = Math.abs(a); t = CARD_BILL.test(merchant) ? 'xfer' : /송금|이체/.test(kind) ? 'out' : 'spend'; }
        else if (a < 0 || /취소/.test(status)) { t = 'refund'; amt = Math.abs(a); }
        else { t = 'spend'; amt = a; }
      }
      if (!amt || amt > 1e11) continue;
      recs.push({ date: dt.date, time, t, amt: Math.round(amt), merchant: merchant.slice(0, 40), memo: memo && memo !== merchant ? memo.slice(0, 40) : '' });
    }
    const dates = recs.map((x) => x.date).sort();
    return { ok: recs.length > 0, reason: recs.length ? '' : 'empty', records: recs, from: dates[0], to: dates[dates.length - 1], header: h };
  }


  /* ── 캡처 글자(OCR) → 거래: 목록 캡처·영수증 공용, 줄 단위 ── */
  function parseOcr(text, todayStr) {
    const T = todayStr || new Date().toISOString().slice(0, 10);
    const y0 = +T.slice(0, 4);
    const add = (d, n) => { const x = new Date(d + 'T00:00:00'); x.setDate(x.getDate() + n); return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`; };
    let cur = T, prev = '';
    const out = [];
    const lines = String(text || '').split(/\n+/).map((l) => l.replace(/[|_~`'"“”]+/g, ' ').replace(/\s+/g, ' ').trim()).filter(Boolean);
    for (const raw of lines) {
      let l = raw;
      // 날짜 머리줄
      let m = l.match(/(\d{4})\s*[.\-/년]\s*(\d{1,2})\s*[.\-/월]\s*(\d{1,2})/) || null, dt = null;
      if (m) dt = `${m[1]}-${pad(m[2])}-${pad(m[3])}`;
      else if ((m = l.match(/(\d{1,2})\s*월\s*(\d{1,2})\s*일/))) dt = `${y0}-${pad(m[1])}-${pad(m[2])}`;
      else if ((m = l.match(/^(\d{1,2})[./](\d{1,2})(?![\d,])/))) dt = `${y0}-${pad(m[1])}-${pad(m[2])}`;
      else if (/^오늘\b|^오늘$/.test(l)) dt = T; else if (/^어제\b|^어제$/.test(l)) dt = add(T, -1);
      if (dt) { if (dt > T) dt = `${y0 - 1}${dt.slice(4)}`; cur = dt; l = l.replace(m ? m[0] : /오늘|어제/, ' ').trim(); }
      if (/잔액|누적|한도|포인트|적립|합계|총\s*(?:결제|이용|금액)|청구|결제\s*예정|할인/.test(l)) { prev = ''; continue; }
      const amts = [...l.matchAll(/([+\-−]?)\s?(\d{1,3}(?:[,.]\d{3})+|\d{4,8})\s*원?/g)].filter((a) => !/\d{1,2}:\d{2}/.test(a[0]));
      if (!amts.length) { if (!dt && l.length >= 2 && /[가-힣A-Za-z]/.test(l)) prev = l; continue; }
      const a = amts[amts.length - 1];
      const amt = +a[2].replace(/[,.]/g, ''); if (!amt || amt < 100 || amt > 1e9) continue;
      const tm = l.match(/(\d{1,2}):(\d{2})/);
      let name = l.replace(a[0], ' ').replace(/(\d{1,2}):(\d{2})(:\d{2})?/g, ' ').replace(/[원₩*·•>]+/g, ' ').replace(/\b\d{1,3}\b/g, ' ').replace(/\s+/g, ' ').trim();
      if (!/[가-힣A-Za-z]{2,}/.test(name)) name = prev;
      const sign = a[1];
      const t = /취소|환불/.test(l) ? 'refund' : sign === '+' || /입금|받음|급여|월급/.test(l) ? 'in' : /송금|이체|보냄/.test(l) ? 'out' : 'spend';
      out.push({ date: cur, time: tm ? `${pad(tm[1])}:${tm[2]}` : '', t, amt, merchant: (name || '').replace(/^(카드|체크|승인)\s*/, '').slice(0, 40), memo: '' });
      prev = '';
    }
    // 같은 날·같은 금액·같은 이름은 하나로 (캡처 겹침)
    const seen = new Set();
    return out.filter((r) => { const k = r.date + r.amt + r.merchant; if (seen.has(k)) return false; seen.add(k); return true; });
  }

  const api = { parseOcr, readFile, readCsv, readHtmlTable, readXlsx, toRecords, parseDate, findHeader };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.GGBImport = api;
})(typeof self !== 'undefined' ? self : this);
