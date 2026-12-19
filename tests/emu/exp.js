/* 버저 센서 층 실험(숨은 스위치) 점검: 에뮬레이터에서 되는 것만 잰다.
   (1) 결제 앱 감지 기록 경로 (2) 지오펜스 발화 (3) 와이파이 매장 종류 (4) 비추기 금액 ML Kit vs tesseract (5) 결제 화면 수단·할인 읽기 */
const fs = require('fs'), path = require('path');
module.exports = async function exp(page, sh, step, sleep, PKG) {
  const ev = (f, a) => page.evaluate(f, a);
  const st = () => ev(() => JSON.parse(window.BudgerNative.expState() || '{}'));
  const out = { table: [] };
  if (!(await ev(() => typeof window.BudgerNative?.expState === 'function'))) { step('실험 스위치 있음', false, '이 빌드에 없음'); return out; }
  await ev(() => window.BudgerNative.expOn(true)); await ev(() => window.BudgerNative.expClear());
  sh(`adb shell appops set ${PKG} GET_USAGE_STATS allow`);
  sh(`adb shell pm grant ${PKG} android.permission.ACCESS_FINE_LOCATION`); sh(`adb shell pm grant ${PKG} android.permission.ACCESS_BACKGROUND_LOCATION`);
  sh('adb shell cmd location set-location-enabled true');
  let s = await st(); step('실험 켜짐·권한', s.on && s.usage && s.fine, { on: s.on, usage: s.usage, fine: s.fine, bg: s.bg });
  // (1) 결제 알림 → pay 기록(에뮬레이터엔 결제 앱이 없어 '앱 열림'은 못 잡음: 경로만 확인)
  sh(`adb shell cmd notification post -S bigtext -t "신한카드" exp1 "신한카드(1234)승인 홍*동 6,600원 일시불 12/20 02:10 실험상점"`); await sleep(5000);
  s = await st(); const pay = (s.ev || []).filter((e) => e.k === 'pay');
  step('(1) 결제 알림 때 결제 앱 열림 조회', pay.length >= 1 && !pay[0].err, pay.slice(-1));
  out.table.push(['결제 앱 감지', pay.length && !pay[0].err ? '조회 경로 됨(에뮬레이터엔 결제 앱 없음 → 시간은 실제 폰에서)' : '실패', JSON.stringify(pay.slice(-1)[0] || {})]);
  // (3) 와이파이
  const wf = await ev(() => JSON.parse(window.BudgerNative.expWifi() || '{}'));
  step('(3) 와이파이 스캔(이름 원문 안 남김)', !wf.err && wf.n >= 0, wf);
  out.table.push(['와이파이 매장 종류', wf.err ? '실패 ' + wf.err : `스캔 ${wf.n}개 · 매장 ${JSON.stringify(wf.kinds || [])}(에뮬레이터 와이파이는 AndroidWifi뿐)`, '']);
  // (2) 지오펜스: 여기 등록 → 나갔다가 → 다시 들어와 2분 머무름
  sh('adb emu geo fix 127.0276 37.4979'); await sleep(4000);
  await ev(() => window.BudgerNative.expGeo()); await sleep(8000);
  s = await st(); const set = (s.ev || []).filter((e) => e.k === 'geo');
  sh('adb emu geo fix 127.0500 37.5200'); await sleep(25000);
  const t0 = Date.now(); sh('adb emu geo fix 127.0276 37.4979');
  let dwell = null; for (let i = 0; i < 30 && !dwell; i++) { for (let j = 0; j < 2; j++) { sh('adb emu geo fix 127.0276 37.4979'); await sleep(5000); } s = await st(); dwell = (s.ev || []).find((e) => e.k === 'geo' && e.ev === 'dwell'); }
  const geo = (s.ev || []).filter((e) => e.k === 'geo');
  step('(2) 지오펜스 머무름 발화', !!dwell, { geo, waitedS: Math.round((Date.now() - t0) / 1000) });
  out.table.push(['단골 지오펜스(2분)', dwell ? `발화 · 들어가고 ${Math.round((dwell.afterEnterMs || 0) / 1000)}초` : '발화 안 함(' + Math.round((Date.now() - t0) / 1000) + '초 기다림)', JSON.stringify(geo.map((g) => g.ev || g.err))]);
  // (4)(5) 글자 인식 비교
  const dir = path.join(__dirname, 'ocrset'), truth = JSON.parse(fs.readFileSync(path.join(dir, 'truth.json'), 'utf8'));
  await ev(() => { window.__xo = {}; const prev = window.__budgerOcr; window.__budgerOcr = (id, j) => { if (id.startsWith('x')) window.__xo[id] = j || 'null'; else if (prev) prev(id, j); }; });
  const tessOk = await ev(async () => { try { if (!window.Tesseract) await new Promise((res, rej) => { const sc = document.createElement('script'); sc.src = 'ocr/tesseract.min.js'; sc.onload = res; sc.onerror = rej; document.head.appendChild(sc); }); const base = new URL('ocr/', location.href).href; window.__tw = await Tesseract.createWorker(['kor', 'eng'], 1, { workerPath: base + 'worker.min.js', corePath: base + 'core/', langPath: base + 'lang', gzip: true }); return true; } catch (e) { return String(e); } });
  const norm = (x) => String(x || '').replace(/[\s,.·원]/g, '');
  const res = [];
  for (const [f, t] of Object.entries(truth)) {
    const b64 = fs.readFileSync(path.join(dir, f)).toString('base64'), id = 'x' + f.replace(/\W/g, '');
    const ml = await ev(async ([id, b64]) => { window.BudgerNative.ocr(id, b64); for (let i = 0; i < 100 && !window.__xo[id]; i++) await new Promise((r) => setTimeout(r, 200)); const j = window.__xo[id]; return j && j !== 'null' ? JSON.parse(j).lines : null; }, [id, b64]);
    const ts = tessOk === true ? await ev(async ([b64, mime]) => { const { data } = await window.__tw.recognize('data:' + mime + ';base64,' + b64, {}, { blocks: true }); const L = []; for (const b of data.blocks || []) for (const p of b.paragraphs || []) for (const l of p.lines || []) L.push({ text: l.text.trim(), y0: l.bbox.y0, y1: l.bbox.y1 }); return L; }, [b64, f.endsWith('png') ? 'image/png' : 'image/jpeg']).catch(() => null) : null;
    const score = (L) => {
      if (!L) return null;
      if (t.kind !== 'pay') {
        const found = L.some((l) => (norm(l.text).match(/\d+/g) || []).includes(String(t.amt)));
        const nums = L.filter((l) => /\d/.test(l.text)).sort((a, b) => (b.y1 - b.y0) - (a.y1 - a.y0));
        const big = nums[0] ? (norm(nums[0].text).match(/\d{3,}/g) || [])[0] : '';
        return { found, picked: big === String(t.amt) };
      }
      const all = norm(L.map((l) => l.text).join('|'));
      return { m: t.methods.filter((m) => all.includes(norm(m))).length / t.methods.length, d: t.discounts.filter((d) => all.includes(norm(d))).length / t.discounts.length };
    };
    res.push({ f, kind: t.kind, ml: score(ml), ts: score(ts) });
  }
  const P = res.filter((r) => r.kind !== 'pay'), Q = res.filter((r) => r.kind === 'pay');
  const pc = (a, k, e) => { const v = a.filter((r) => r[e]); return v.length ? Math.round(100 * v.filter((r) => r[e][k]).length / v.length) + '%' : '—'; };
  const avg = (a, k, e) => { const v = a.filter((r) => r[e]); return v.length ? Math.round(100 * v.reduce((x, r) => x + r[e][k], 0) / v.length) + '%' : '—'; };
  step('(4) 비추기 금액 읽기(합성 20장)', true, { mlFound: pc(P, 'found', 'ml'), mlPicked: pc(P, 'picked', 'ml'), tsFound: pc(P, 'found', 'ts'), tsPicked: pc(P, 'picked', 'ts'), tess: tessOk });
  step('(5) 결제 화면 수단·할인 읽기(합성 10장)', true, { mlMethods: avg(Q, 'm', 'ml'), mlDisc: avg(Q, 'd', 'ml'), tsMethods: avg(Q, 'm', 'ts'), tsDisc: avg(Q, 'd', 'ts') });
  out.table.push(['비추기 금액(20장)', `ML Kit 금액 읽힘 ${pc(P, 'found', 'ml')} · 가장 큰 숫자=금액 ${pc(P, 'picked', 'ml')}`, `tesseract ${pc(P, 'found', 'ts')} · ${pc(P, 'picked', 'ts')}`]);
  out.table.push(['결제 화면 캡처(10장)', `ML Kit 수단 ${avg(Q, 'm', 'ml')} · 할인 문구 ${avg(Q, 'd', 'ml')}`, `tesseract 수단 ${avg(Q, 'm', 'ts')} · 할인 ${avg(Q, 'd', 'ts')}`]);
  out.rows = res;
  await ev(() => window.BudgerNative.expOn(false));
  return out;
};
