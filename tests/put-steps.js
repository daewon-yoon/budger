/* '넣기' 단추 하나(12-24): 복사한 결제 문자 → 기록, 같은 게 또 들어 있거나 결제가 아니면 사진 고르기, 복사한 캡처 → 캡처 읽기. 안드로이드 앱 다리(clip)와 웹 클립보드 둘 다 */
module.exports = async function put(page, shot, step, sleep, reload) {
  const ev = (f, a) => page.evaluate(f, a), db = () => ev(() => JSON.parse(localStorage.getItem('ggb.v1')));
  const esc = async () => { await page.keyboard.press('Escape'); await sleep(650); };
  const tap = async (sel = '#inForm [data-act=put]') => { const fc = page.waitForEvent('filechooser', { timeout: 1800 }).catch(() => null); await page.click(sel); const f = await fc; await sleep(700); return !!f; };
  const live = async (amt) => (await db()).txs.filter((t) => t.amt === amt && !t.deleted && t.status === 'confirmed').length;
  const native = (o) => ev((o) => { window.BudgerNative = { drain: () => '[]', perms: () => '{"noti":true}', ...(o ? { clip: () => { window.__clipN = (window.__clipN || 0) + 1; return JSON.stringify(o); } } : {}) }; }, o);
  await page.goto(page.url().split('/index')[0].replace(/\/$/, '') + '/index.html'); await sleep(2000); await shot('put-0');
  step('입력줄 단추는 넣기 하나, 비추기 없음', await ev(() => document.querySelectorAll('#inForm [data-act=put]').length === 1 && !document.querySelector('#inForm [data-act=shot]')), 0);
  step('안드로이드 옛 앱(다리 없음) → 바로 사진 고르기', (await native(null), await tap())); await esc();
  const M1 = '[Web발신]\n신한카드(1234)승인 홍*동 8,700원(일시불)12/02 08:30 샘플국수 누적1,234,500원';
  await native({ text: M1 }); const n0 = await ev(() => window.__clipN || 0);
  step('누르기 전엔 클립보드를 안 읽음', n0 === 0, n0);
  let f = await tap(); await shot('put-1-msg');
  step('복사한 카드 문자 → 바로 기록 + 대화에 보임', !f && await live(8700) === 1 && /1건 적었어요/.test(await ev(() => document.querySelector('.bchat')?.innerText || '')), f); await esc();
  f = await tap(); step('같은 문자가 아직 복사돼 있으면 또 안 읽고 사진 고르기', f && await live(8700) === 1, f); await esc();
  await native({ text: '이번 주말에 볼까? 저녁 7:30 어때' }); const c0 = (await db()).chat.length; f = await tap();
  step('결제가 아닌 글 → 사진 고르기, 글은 안 남김', f && (await db()).chat.length === c0, f); await esc();
  await native({ text: '[Web발신] 인증번호 482913 타인에게 알려주지 마세요. 5,000원 결제 승인' }); f = await tap();
  step('인증번호 문자는 안 읽음', f && (await db()).chat.length === c0 && await live(5000) === 0, f); await esc();
  // 대화창의 넣기: 쓰던 글을 안 잃는다
  await native({ text: M1.replace('8,700', '9,100').replace('샘플국수', '샘플김밥').replace('08:30', '09:10') }); await page.click('#bzTile'); await sleep(900); await page.fill('#bIn', '쓰던 글'); f = await tap('#bForm [data-act=put]'); await shot('put-2-chat');
  step('대화창의 넣기도 같은 일, 쓰던 글 그대로', !f && await live(9100) === 1 && await ev(() => document.querySelector('#bIn')?.value) === '쓰던 글', f); await esc();
  const png = await ev(() => { const c = document.createElement('canvas'); c.width = 60; c.height = 60; c.getContext('2d').fillRect(0, 0, 60, 60); return c.toDataURL('image/png').split(',')[1]; });
  await native({ img: png }); f = await tap(); await sleep(400);
  step('복사한 캡처 → 캡처 읽기로', !f && await ev(() => !!document.querySelector('#impOut')?.innerHTML), f); await esc();
  await ev(() => { delete window.BudgerNative; });
  // 웹: 허락 안 하면 사진 고르기, 허락하면 읽기
  f = await tap(); step('웹에서 허락 안 함 → 사진 고르기', f, f); await esc();
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await ev((t) => navigator.clipboard.writeText(t), M1.replace('8,700', '7,300').replace('샘플국수', '샘플서점').replace('08:30', '10:20')); f = await tap();
  step('웹에서 복사한 문자 → 기록', !f && await live(7300) === 1, f); await esc();
  await page.context().clearPermissions();
  return page;
};
