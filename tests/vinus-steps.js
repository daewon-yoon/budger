/* VinUS 연결 주소: #vinus=코드(브라우저)와 ?vinus=코드(안드로이드 앱으로 바로 여는 링크). 읽은 뒤 주소에 코드가 남지 않아야 함 */
module.exports = async function vinus(page, shot, step, sleep) {
  const ev = (f, a) => page.evaluate(f, a), B = page.url().split('/index')[0].replace(/\/$/, '');
  const st = () => ev(() => { const s = JSON.parse(localStorage.getItem('ggb.v1')); return { code: s.vinus?.code || '', pend: s._pendingVinus || '', url: location.pathname + location.search + location.hash }; });
  const C = (c) => c.repeat(24) + '.' + c.repeat(24);
  await page.route('**/api/budger/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"purchases":[]}' })); // 진짜 VinUS는 부르지 않음
  const go = async (u) => { await page.goto('about:blank'); await page.goto(B + u); await sleep(1500); return st(); };
  let s = await go('/?vinus=' + C('q')); await shot('vinus-1'); step('?vinus=코드 → 연결, 주소에서 지움', s.code === C('q') && s.url === '/', s);
  s = await go('/#vinus=' + C('h')); step('#vinus=코드도 그대로 됨', s.code === C('h') && s.url === '/', s);
  s = await go('/?tab=fin&vinus=' + C('k') + '#x'); step('다른 쿼리·해시는 남김', s.code === C('k') && s.url === '/?tab=fin#x', s);
  s = await go('/?vinus=bad'); step('코드가 아니면 연결을 안 바꾸고 주소만 지움', s.code === C('k') && s.url === '/', s);
  s = await go('/?vinus='); step('빈 코드', s.code === C('k') && s.url === '/', s);
  s = await go('/'); step('코드 없는 주소는 그대로', s.code === C('k') && s.url === '/', s);
  return page;
};
