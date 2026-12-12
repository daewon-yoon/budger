/* 알림 평가: 폰 규칙(Fin.java 그대로 컴파일) → 웹 파서. node tests/noti-eval/run.js */
const fs = require('fs'), cp = require('child_process'), path = require('path');
const D = __dirname, R = path.join(D, '../..'), B = path.join(require('os').tmpdir(), 'noti-eval');
const HOLD = process.argv.includes('--holdout');
if (!HOLD) require('./gen.js');
const set = HOLD ? require('./holdout.js') : JSON.parse(fs.readFileSync(D + '/set.json'));
const b64 = (s) => Buffer.from(s || '', 'utf8').toString('base64');
fs.writeFileSync(B + '.tsv', set.map((x) => [x.pkg, x.label, x.title, x.text].map(b64).join('\t')).join('\n'));
fs.mkdirSync(B + '/io/github/daewonyoon/budger', { recursive: true });
fs.copyFileSync(R + '/android/app/src/main/java/io/github/daewonyoon/budger/Fin.java', B + '/io/github/daewonyoon/budger/Fin.java');
fs.copyFileSync(D + '/Eval.java', B + '/io/github/daewonyoon/budger/Eval.java');
cp.execSync(`javac -encoding UTF-8 -d ${B} ${B}/io/github/daewonyoon/budger/*.java`, { stdio: 'ignore' });
const g = cp.execSync(`java -cp ${B} io.github.daewonyoon.budger.Eval ${B}.tsv`, { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim().split('\n').map(Number);
const P = require(R + '/parser.js'), now = new Date(2026, 11, 12, 15, 0);
let tp = 0, fp = 0, fn = 0, tn = 0, autoTp = 0, autoFp = 0, amtOk = 0, typOk = 0, merOk = 0, parsed = 0; const miss = [], fps = [], bad = [];
set.forEach((x, i) => {
  const kept = g[i] > 0;
  if (x.pay && kept) tp++; else if (x.pay) { fn++; miss.push(x); } else if (kept) { fp++; fps.push([g[i], x]); } else tn++;
  if (g[i] === 2) { if (x.pay) autoTp++; else autoFp++; }
  if (x.pay && kept) {
    const r = P.parseMessages(`[${x.label}]\n${x.title}\n${x.text}`, now, { push: true })[0];
    if (r) parsed++;
    const ok = [r && r.amt === x.amt, r && r.t === x.t, r && (r.merchant || '').replace(/\s/g, '') === x.merchant.replace(/\s/g, '')];
    amtOk += ok[0]; typOk += ok[1]; merOk += ok[2];
    if (!ok.every(Boolean)) bad.push({ want: [x.t, x.amt, x.merchant], got: r && [r.t, r.amt, r.merchant], app: x.label, text: x.title + ' | ' + x.text });
  }
});
const pct = (a, b) => (b ? ((a / b) * 100).toFixed(1) + '%' : '-');
console.log(`알림 ${set.length}개 (결제 ${tp + fn}, 아님 ${fp + tn})`);
console.log(`폰 규칙  재현율 ${pct(tp, tp + fn)}  정밀도 ${pct(tp, tp + fp)}  (놓침 ${fn}, 잘못 남김 ${fp})`);
console.log(`바로 결제(PAY) 정밀도 ${pct(autoTp, autoTp + autoFp)} · 결제 중 PAY ${pct(autoTp, tp + fn)}`);
console.log(`파서(남긴 결제 ${tp}건) 금액 ${pct(amtOk, tp)} · 종류 ${pct(typOk, tp)} · 가게/상대 ${pct(merOk, tp)}`);
if (process.argv.includes('-v')) { console.log('놓침', miss.map((x) => x.label + ' | ' + x.title + ' | ' + x.text)); console.log('잘못 남김', fps.map(([gg, x]) => gg + ' ' + x.kind + ' ' + x.label + ' | ' + x.title + ' | ' + x.text)); console.log('파서 틀림', bad.slice(0, 40)); }
process.exit(!HOLD && fn + fp > 0 ? 1 : 0);
