// node tests/settle.test.js — 연말정산 미리보기(tax.js settle) 손계산 대조
const T = require('../tax.js'); let bad = 0;
const eq = (name, a, b, tol = 1) => { if (Math.abs(a - b) > tol) { bad++; console.log(`FAIL ${name}: ${a} != ${b}`); } else console.log(`PASS ${name}`); };
// 근로소득공제 (국세청 표)
eq('공제 500만', T.earnedDed(5e6), 3.5e6); eq('공제 3000만', T.earnedDed(30e6), 7.5e6 + 15e6 * 0.15); eq('공제 5000만', T.earnedDed(50e6), 12e6 + 5e6 * 0.05); eq('공제 상한', T.earnedDed(1e9), 2e7);
// 세율표: 과세표준 3000만 → 3000만×15% − 126만 = 324만
eq('산출 3000만', T.stepTax(30e6), 3.24e6); eq('산출 1억', T.stepTax(1e8), 1e8 * 0.35 - 15.44e6);
// 근로소득세액공제 한도
eq('근로공제 3000만 산출83만', T.earnedCredit(830000, 30e6), 830000 * 0.55); eq('근로공제 한도 5000만', T.earnedCredit(3e6, 50e6), 660000); eq('근로공제 한도 1억', T.earnedCredit(5e6, 1e8), 500000);
eq('자녀 3명', T.childCredit(3), 250000 + 300000 + 400000);
// 통째: 총급여 5000만, 배우자 + 자녀1(공제·세액), 카드공제 250만, 의료 300만, 월세 600만, 낸 세금 240만
const r = T.settle({ gross: 50e6, withheld: 2.4e6, spouse: true, deps: 1, kids: 1, cardDed: 2.5e6, medical: 3e6, rent: 6e6 });
const social = T.socialOf(50e6), base = 50e6 - 12.25e6 - 4.5e6 - social - 2.5e6;
eq('과세표준', r.base, base); eq('산출', r.calc, T.stepTax(Math.round(base)));
const cred = 660000 + 250000 + (3e6 - 1.5e6) * 0.15 + 6e6 * 0.17; eq('세액공제 합', r.credits.total, cred);
eq('결정세액', r.decided, Math.max(0, r.calc - cred)); eq('돌려받을 돈(지방세 포함)', r.total, Math.round((2.4e6 - r.decided) * 1.1), 2);
// 원천징수 짐작: 개인 공제 없으면 거의 0
const g = T.settle({ gross: 50e6 }); eq('짐작만이면 0 근처', Math.abs(g.total), 0, 1);
eq('표준공제', g.credits.special, 130000);
// 근로 + 사업: 사업소득 1000만 더하면 5월에 더 냄 ≈ 늘어난 과세표준 × 세율(15%→24% 경계 포함) − 근로공제 몫 변화
const b = T.settle({ gross: 50e6, withheld: 2.4e6, cardDed: 2.5e6, bizProfit: 10e6 });
eq('5월 과세표준 = 연말정산 + 사업소득', b.may.base, b.base + 10e6);
eq('5월 산출', b.may.calc, T.stepTax(b.base + 10e6));
eq('근로공제 몫', b.may.earnedCredit, T.earnedCredit(Math.round(b.may.calc * b.earned / (b.earned + 10e6)), 50e6));
eq('더 낼 돈', b.may.more, b.may.decided - b.decided);
eq('사업소득 없으면 may 없음', T.settle({ gross: 50e6 }).may === null ? 1 : 0, 1);
console.log(bad ? `${bad} fail` : 'settle ALL OK'); process.exit(bad ? 1 : 0);
