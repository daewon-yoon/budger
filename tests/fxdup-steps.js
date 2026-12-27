/* 같은 해외 결제 문자를 환율이 바뀐 다른 날 다시 붙여넣어도 한 번만 적히는지 (합성 데이터) */
module.exports = async (p, shot, step, sleep) => {
  const msg = (hm, amt) => `[Web발신]\nSOL트래블해외승인 01/01 ${hm}\nJPY ${amt} 잔액JPY0 (JP)SAMPLE SHOTEN`;
  const put = async (text, jpy) => {
    await p.evaluate((r) => { const s = JSON.parse(localStorage.getItem('ggb.v1')); s.fxRates = { at: Date.now(), r: { JPY: r, USD: 1400 } }; localStorage.setItem('ggb.v1', JSON.stringify(s)); }, jpy);
    await p.goto(new URL(`/index.html?text=${encodeURIComponent(text)}`, p.url()).href); await sleep(2500);
  };
  const got = () => p.evaluate(() => JSON.parse(localStorage.getItem('ggb.v1')).txs.filter((t) => !t.deleted && t.fx).map((t) => [t.fx.amt, t.amt]));
  await put(msg('15:54', '1,500'), 9.3); const a = await got();
  step('해외 결제 문자 한 건 기록', a.length === 1 && a[0][1] === 13950, a);
  await put(msg('15:54', '1,500'), 8.24); const b = await got();
  step('환율이 바뀐 뒤 같은 문자를 다시 넣어도 한 건', b.length === 1, b);
  await put(msg('15:17', '1,200'), 8.24); const c = await got();
  step('같은 가게라도 금액·시각이 다르면 따로 기록', c.length === 2, c);
};
