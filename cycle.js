/* 몸 리듬 계산(생리 시작·끝, 예측, 하루 기록, 말 알아듣기). 전부 이 폰 안의 순수 함수 — 서버·AI·동기화·진단으로 가지 않는다.
   c = { on, starts: ['YYYY-MM-DD'], ends: { 시작일: 끝난 날 }, log: { 날짜: { f 양, p 통증, m 기분, s [몸], x 관계, n 메모 } }, len 기본 주기, plen 기본 생리 기간 } */
(function (root) {
  const DAY = 864e5, num = (d) => Math.round(Date.parse(d + 'T00:00:00Z') / DAY);
  const diff = (a, b) => num(b) - num(a), add = (d, n) => new Date((num(d) + n) * DAY).toISOString().slice(0, 10);
  const avg = (a) => Math.round(a.reduce((x, y) => x + y, 0) / a.length);
  const startsOf = (c, today) => [...new Set(c.starts || [])].filter((s) => !today || s <= today).sort();

  /* 평균: 최근 여섯 번. 기록이 없으면 사람이 정한 기본값을 쓰고 guess로 알린다(기본값을 내 평균처럼 말하지 않게) */
  function stats(c, today) {
    const st = startsOf(c, today), all = []; for (let i = 1; i < st.length; i++) all.push(diff(st[i - 1], st[i]));
    let gaps = all.filter((d) => d >= 20 && d <= 45).slice(-6);
    if (!gaps.length) gaps = all.filter((d) => d >= 15 && d <= 60).slice(-6);
    const pl = st.filter((s) => (c.ends || {})[s] >= s).map((s) => diff(s, c.ends[s]) + 1).slice(-6);
    const min = gaps.length ? Math.min(...gaps) : 0, max = gaps.length ? Math.max(...gaps) : 0;
    return { len: gaps.length ? avg(gaps) : +c.len || 28, plen: pl.length ? avg(pl) : +c.plen || 5, n: gaps.length, guess: !gaps.length, pguess: !pl.length, min, max,
      wobble: gaps.length >= 3 && max - min >= 8 ? Math.ceil((max - min) / 2) : 0 };
  }
  /* 기록이 끊긴 지 오래면 예측하지 않는다 */
  function staleOf(c, today) { const last = startsOf(c, today).pop(); return !!last && diff(last, today) > Math.max(60, stats(c, today).len + 30); }

  /* 그날이 주기의 어디인가. 오늘까지는 적힌 시작일로, 오늘 뒤는 예측으로.
     예정일이 됐는데 시작 기록이 없으면 다음 주기로 넘기지 않고 phase 'late'(late = 지난 날 수, 0이면 오늘이 예정일) */
  function info(c, date, today) {
    if (!c || !c.on) return null;
    const st = startsOf(c, today), a = stats(c, today), len = a.len;
    let i = -1; for (let k = 0; k < st.length; k++) if (st[k] <= date) i = k;
    if (i < 0) return null;
    let last = st[i], next = st[i + 1], due = add(last, len), late = null, rec = true;
    if (next) { if (diff(last, next) > 60) { next = due; if (date >= due) return null; } else due = next; }
    else {
      const stale = staleOf(c, today), first = due > today ? due : today; next = first;
      if (stale) { if (date >= due) return null; next = due; }
      else if (date <= today && date >= due) late = diff(due, date);
      else if (date > today && date >= first) { last = add(first, Math.floor(diff(first, date) / len) * len); next = add(last, len); due = next; rec = false; }
    }
    const day = diff(last, date) + 1, ov = add(next, -14), toOv = diff(date, ov), toNext = diff(date, next);
    const end = rec && (c.ends || {})[last] >= last ? c.ends[last] : add(last, a.plen - 1);
    const phase = late !== null ? 'late' : date <= end ? 'mens' : Math.abs(toOv) <= 1 ? 'ovul' : date < ov ? 'foll' : 'lut';
    const fertileFrom = add(ov, -5), fertileTo = add(ov, 1);
    return { len, last, next, due, day, ov, phase, late, rec, end, ended: rec && !!(c.ends || {})[last], pms: late === null && phase !== 'mens' && toNext <= 7 && toNext >= 1,
      fertile: late === null && phase !== 'mens' && date >= fertileFrom && date <= fertileTo, fertileFrom, fertileTo };
  }
  /* 달력 한 칸: rec 적힌 생리, pred 예상 생리, fert 가임기, ov 배란 예상일 */
  function mark(c, date, today) {
    const x = info(c, date, today); if (!x) return {};
    if (x.phase === 'late') return date === today ? { pred: true } : {};
    if (x.phase === 'mens') return x.rec && date <= today ? { rec: true, edge: date === x.last ? 's' : date === x.end ? 'e' : '' } : { pred: true };
    return { fert: x.fertile, ov: date === x.ov, pms: x.pms };
  }

  /* 미리 알림: 고른 날 수(rem = [7, 3, 1, 0])만큼 앞선 날짜. 다음 예정일 한 번 것만 — 예정일이 지났거나 기록이 끊기면 없음 */
  function reminders(c, today) {
    const x = info(c, today, today); if (!x || !(c.rem || []).length || x.late > 0) return [];
    return [...new Set(c.rem)].map((n) => ({ n, on: add(x.next, -n) })).filter((r) => r.on >= today).sort((a, b) => (a.on < b.on ? -1 : 1));
  }
  /* 고른 날에 가장 있을 법한 한 가지: 'end'(시작 뒤 열흘 안), 'start', ''(할 것 없음) */
  function next1(c, d, today) {
    if (d > today) return '';
    const s = startsOf(c).filter((x) => x <= d).pop(), n = s ? diff(s, d) : 99;
    if (n > 9) return 'start';
    return n === 0 && d !== today || (c.ends || {})[s] === d || (d === today && (c.ends || {})[s]) ? '' : 'end';
  }

  /* 고치기: 새 c를 돌려준다(되돌리기는 옛 c로). 열흘 안에 이미 시작일이 있으면 새로 만들지 않고 그 날짜를 옮긴다 */
  const copy = (c) => ({ ...c, starts: [...(c.starts || [])], ends: { ...(c.ends || {}) }, log: { ...(c.log || {}) } });
  function start(c, d, today) {
    if (d > today) return { c, why: 'future' };
    if ((c.starts || []).includes(d)) return { c, why: 'same' };
    const n = copy(c), near = n.starts.filter((s) => Math.abs(diff(s, d)) <= 10).sort((a, b) => Math.abs(diff(a, d)) - Math.abs(diff(b, d)))[0];
    if (near) { n.starts = n.starts.filter((s) => s !== near); const e = n.ends[near]; delete n.ends[near]; if (e >= d) n.ends[d] = e; }
    n.starts.push(d); n.starts.sort(); return { c: n, moved: near || '' };
  }
  function end(c, d, today) {
    if (d > today) return { c, why: 'future' };
    const s = startsOf(c).filter((x) => x <= d).pop(); if (!s || diff(s, d) > 14) return { c, why: 'nostart' };
    const n = copy(c); n.ends[s] = d; return { c: n, start: s, days: diff(s, d) + 1 };
  }
  function unstart(c, d) { const n = copy(c); n.starts = n.starts.filter((s) => s !== d); delete n.ends[d]; return n; }
  function unend(c, d) { const n = copy(c); for (const s of Object.keys(n.ends)) if (n.ends[s] === d) delete n.ends[s]; return n; }
  /* 하루 기록 한 칸. 같은 걸 또 누르면 지움. 생리가 끝난 줄 안 바로 다음 날 양을 적으면 생리 기간이 하루 늘어난다 */
  function log(c, d, k, v, today) {
    if (d > today) return { c, why: 'future' };
    const n = copy(c), e = { ...(n.log[d] || {}) };
    if (k === 's') { const l = e.s || []; e.s = l.includes(v) ? l.filter((x) => x !== v) : [...l, v]; if (!e.s.length) delete e.s; }
    else if (k === 'n') { if (v) e.n = String(v).slice(0, 200); else delete e.n; }
    else if (e[k] === v) delete e[k]; else e[k] = v;
    if (Object.keys(e).length) n.log[d] = e; else delete n.log[d];
    let grew = false; if (k === 'f' && e.f) { const x = info(c, add(d, -1), today); if (x && x.rec && x.phase === 'mens' && x.end === add(d, -1)) { n.ends[x.last] = d; grew = true; } }
    return { c: n, grew };
  }
  /* 최근 주기 막대 + 자주 적은 것 */
  function report(c, today) {
    const st = startsOf(c, today), a = stats(c, today), rows = [];
    for (let i = 0; i < st.length; i++) { const gap = st[i + 1] ? diff(st[i], st[i + 1]) : 0, e = (c.ends || {})[st[i]]; if (gap > 0 && gap <= 60) rows.push({ from: st[i], len: gap, plen: e ? diff(st[i], e) + 1 : 0 }); }
    const from = add(today, -180), cnt = {}; let hurt = 0;
    for (const [d, e] of Object.entries(c.log || {})) { if (d < from || d > today) continue; for (const s of e.s || []) cnt[s] = (cnt[s] || 0) + 1; if (e.p >= 2) hurt++; }
    return { ...a, rows: rows.slice(-6), top: Object.entries(cnt).sort((x, y) => y[1] - x[1]).slice(0, 3), hurt };
  }

  /* 입력줄·버저 대화에서 말로: "오늘 생리 시작", "어제 생리 끝났어", "생리통 심해", "다음 생리 언제야?". 몸 이야기가 아니거나 물건값이면 null */
  function dateOf(q, today) {
    const s = q.replace(/\s+/g, ' ');
    const rel = [[/그끄저께/, 3], [/그저께|그제|엊그제/, 2], [/어제|어젯밤/, 1]].find(([r]) => r.test(s)); if (rel) return add(today, -rel[1]);
    let m = s.match(/(\d{1,2})\s*일\s*전/); if (m) return add(today, -m[1]);
    m = s.match(/(\d{1,2})\s*(?:월\s*|[./]\s*)(\d{1,2})/); let y = +today.slice(0, 4), mo, d;
    if (m) { mo = +m[1]; d = +m[2]; if (mo > 12) return ''; } else if ((m = s.match(/(\d{1,2})\s*일(?!\s*(?:째|차|동안|간))/))) { mo = +today.slice(5, 7); d = +m[1]; if (d > +today.slice(8)) { mo--; if (!mo) { mo = 12; y--; } } }
    else return /내일|모레/.test(s) ? add(today, /모레/.test(s) ? 2 : 1) : today;
    let r = `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`; if (r > add(today, 31)) r = `${y - 1}${r.slice(4)}`;
    return d >= 1 && add(r, 0) === r ? r : '';
  }
  function say(q, today) {
    const s = String(q || '').replace(/\s+/g, ' ').trim();
    if (!/생리|월경|배란|가임/.test(s) || s.length > 60) return null;
    if (/생리대|생리컵|생리\s*(?:용품|휴가|팬티|현상|식염수)|생리통\s*약|\d\s*(?:원|천|만)|\d,\d{3}|\d{4,}/.test(s)) return null;
    if (/배란|가임/.test(s)) return { op: 'ask', what: 'fert' };
    if (/지워|삭제|취소|고쳐|바꿔|아니야|아니었/.test(s)) return { op: 'open' };
    if (/언제|며칠|몇\s*일|예정|다음|주기|\?\s*$|할까|올까|알려/.test(s)) return { op: 'ask', what: 'next' };
    if (/안\s*(?:해|했|왔|와|끝|시작)|아직|못|늦|않/.test(s)) return { op: 'ask', what: 'next' };
    if (/(?:생리|월경)\s*(?:양|혈)/.test(s)) return { op: 'log', k: 'f', v: /적|조금|약간|줄/.test(s) ? 1 : /많|심|늘/.test(s) ? 3 : 2, date: dateOf(s, today) };
    if (/생리통|월경통/.test(s)) return { op: 'log', k: 'p', v: /없/.test(s) ? 0 : /심|너무|엄청|많이|죽/.test(s) ? 3 : /조금|약간|살짝|덜/.test(s) ? 1 : 2, date: dateOf(s, today) };
    if (/끝/.test(s)) return { op: 'end', date: dateOf(s, today) };
    if (/시작|터졌|터짐|했어|했다|왔|(?:생리|월경)\s*(?:함|해|중)?\s*[.!~]*$/.test(s)) return /중\s*[.!~]*$/.test(s) ? { op: 'open' } : { op: 'start', date: dateOf(s, today) };
    return { op: 'open' };
  }
  const api = { stats, staleOf, info, mark, start, end, unstart, unend, log, reminders, next1, report, say, add, diff };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.GGBCycle = api;
})(typeof window !== 'undefined' ? window : globalThis);
