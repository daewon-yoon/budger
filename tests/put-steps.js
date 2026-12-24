/* '넣기' 단추 하나(12-24): 복사한 결제 문자 → 기록, 같은 게 또 들어 있거나 결제가 아니면 사진 고르기, 복사한 캡처 → 캡처 읽기. 안드로이드 앱 다리(clip)와 웹 클립보드 둘 다 */
module.exports = async function put(page, shot, step, sleep, reload) {
  const ev = (f, a) => page.evaluate(f, a), db = () => ev(() => JSON.parse(localStorage.getItem('ggb.v1')));
  const esc = async () => { await page.keyboard.press('Escape'); await sleep(650); };
  const tap = async (sel = '#inForm [data-act=put]') => { const fc = page.waitForEvent('filechooser', { timeout: 1800 }).catch(() => null); await page.click(sel); const f = await fc; await sleep(700); return !f && await ev(() => !!document.querySelector('.putone #putFile') && !!document.querySelector('.putone [data-act=add]')); }; // 읽을 게 없으면 고르는 화면(사진·칸 채워서 적기)
  const live = async (amt) => (await db()).txs.filter((t) => t.amt === amt && !t.deleted && t.status === 'confirmed').length;
  const native = (o) => ev((o) => { window.BudgerNative = { drain: () => '[]', perms: () => '{"noti":true}', ...(o ? { clip: () => { window.__clipN = (window.__clipN || 0) + 1; return JSON.stringify(o); } } : {}) }; }, o);
  await page.goto(page.url().split('/index')[0].replace(/\/$/, '') + '/index.html'); await sleep(2000); await shot('put-0');
  step('입력줄 단추는 넣기 하나, 비추기 없음', await ev(() => document.querySelectorAll('#inForm [data-act=put]').length === 1 && !document.querySelector('#inForm [data-act=shot]')), 0);
  const go = () => ev(() => { const b = document.querySelector('#inForm .go'); return b && getComputedStyle(b).display !== 'none'; });
  const g0 = await go(); await page.fill('#inTxt', '김밥'); const g1 = await go(); await page.fill('#inTxt', ''); const g2 = await go(); await page.press('#inTxt', 'Enter'); await sleep(400);
  step('+ 없음: 보내기는 글이 있을 때만, 빈 줄 Enter는 아무 일 없음', !g0 && g1 && !g2 && !(await ev(() => document.querySelector('#sheet.on'))), { g0, g1, g2 });
  step('안드로이드 옛 앱(다리 없음) → 고르는 화면', (await native(null), await tap())); await esc();
  const M1 = '[Web발신]\n신한카드(1234)승인 홍*동 8,700원(일시불)12/02 08:30 샘플국수 누적1,234,500원';
  await native({ text: M1 }); const n0 = await ev(() => window.__clipN || 0);
  step('누르기 전엔 클립보드를 안 읽음', n0 === 0, n0);
  let f = await tap(); await shot('put-1-msg');
  step('복사한 카드 문자 → 바로 기록 + 대화에 보임', !f && await live(8700) === 1 && /1건 적었어요/.test(await ev(() => document.querySelector('.bchat')?.innerText || '')), f); await esc();
  f = await tap(); step('같은 문자가 아직 복사돼 있으면 또 안 읽고 고르는 화면', f && await live(8700) === 1, f); await esc();
  await tap(); const why = await ev(() => document.querySelector('#sheet').innerText); await shot('put-3-pick');
  const fc = page.waitForEvent('filechooser', { timeout: 2500 }).catch(() => null); await page.click('.putone label'); const ch = await fc;
  if (ch) await ch.setFiles({ name: 'a.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64') }); await sleep(500);
  step('이미 넣은 건 말해 줌 + 사진 고르기는 한 번에 열려 캡처 읽기로', /이미 넣었어요/.test(why) && !!ch && await ev(() => !!document.querySelector('#impOut')?.innerHTML), why); await esc();
  await tap(); await page.click('.putone [data-act=add]'); await sleep(700); step('칸 채워서 적기 → 칸 채우기', await page.isVisible('#fAmt'), 0); await shot('put-4-form'); await esc();
  await page.click('#bzTile'); await sleep(900); await page.fill('#bIn', '대화 쓰던 글'); await tap('#bForm [data-act=put]'); await esc();
  step('대화창에서 고르는 화면으로 가도 쓰던 글은 장부 입력줄에 남음', await page.inputValue('#inTxt') === '대화 쓰던 글', await page.inputValue('#inTxt')); await page.fill('#inTxt', '');
  // 이 화면을 연 채 문자를 복사하고 돌아오면 저절로 읽음. 화면이 닫혀 있으면 안 봄
  const back = async () => { await ev(() => window.dispatchEvent(new Event('focus'))); await sleep(1100); };
  await tap(); await native({ text: M1.replace('8,700', '5,300').replace('샘플국수', '샘플분식').replace('08:30', '12:10') }); await back();
  step('복사하고 돌아오면 저절로 기록', await live(5300) === 1, 0); await esc();
  await native({ text: M1.replace('8,700', '5,900').replace('샘플국수', '샘플카페').replace('08:30', '13:10') }); await ev(() => { window.__clipN = 0; }); await back();
  step('화면이 닫혀 있으면 클립보드를 안 봄', await ev(() => window.__clipN) === 0 && await live(5900) === 0, 0);
    await native({ text: '이번 주말에 볼까? 저녁 7:30 어때' }); const c0 = (await db()).chat.length; f = await tap();
  step('결제가 아닌 글 → 고르는 화면, 글은 안 남김', f && (await db()).chat.length === c0, f); await esc();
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
  f = await tap(); step('웹에서 허락 안 함 → 고르는 화면', f, f); await esc();
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await ev((t) => navigator.clipboard.writeText(t), M1.replace('8,700', '7,300').replace('샘플국수', '샘플서점').replace('08:30', '10:20')); f = await tap();
  step('웹에서 복사한 문자 → 기록', !f && await live(7300) === 1, f); await esc();
  await page.context().clearPermissions();
  // 말풍선 '12/24 기록이 없어요' → '썼어요 · 넣기': 위의 넣기와 같은 일 + 묻는 날짜를 이어받음
  const Q = await ev(() => { const S = JSON.parse(localStorage.getItem('ggb.v1')), d = (n) => { const x = new Date(Date.now() - n * 864e5); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
    S.txs = []; for (let i = 0; i < 14; i++) if (i !== 1) S.txs.push({ id: 'qd' + i, t: 'spend', amt: 3000 + i * 170, date: d(i), time: '12:00', merchant: '샘플식당' + i, cat: 'food', acc: (S.accs || [])[0]?.id || '', status: 'confirmed', src: 'noti', source: 'noti', share: 'private', created: Date.now() - 20 * 864e5, updated: Date.now() }); S.quietOk = {}; S.snz = {}; S.inboxSeen = 1; S.talkDay = ''; localStorage.setItem('ggb.v1', JSON.stringify(S)); return d(1); });
  page = await reload() || page; await sleep(800);
  const openQ = async () => { for (let i = 0; i < 8; i++) { await ev(() => document.querySelector('#bzAsk [data-act=ask-open]')?.click()); await sleep(400); const q = await ev(() => document.querySelector('#bzAsk')?.innerText || ''); if (/기록이 없어요/.test(q)) return q; await ev(() => document.querySelector('#bzAsk [data-bask=no]')?.click()); await sleep(700); await page.keyboard.press('Escape'); await sleep(500); } return ''; };
  const day = async (m) => (await db()).txs.find((t) => (t.merchant || '').includes(m) && !t.deleted);
  let q = await openQ(); await shot('put-5-quiet'); await ev(() => document.querySelector('#bzAsk [data-bask=no]')?.click()); await sleep(900); await shot('put-6-quiet-pick');
  step('썼어요 · 넣기 → 그날 쓴 돈: 한 칸(적기·붙여넣기·사진)', /썼어요 · 넣기/.test(q) && await ev(() => !!document.querySelector('#dIn') && !!document.querySelector('#putFile') && /에 쓴 돈/.test(document.querySelector('#sheetTitle').innerText) && document.querySelectorAll('#sheet [data-act=put]').length === 0), q);
  await page.click('.putone [data-act=add]'); await sleep(700); await page.fill('#fAmt', '6100'); await page.fill('#fMer', '그날직접'); await page.click('[data-act=save-tx]'); await sleep(900); let t = await day('그날직접');
  step('칸 채워서 적기는 묻는 날짜로', t?.date === Q, [t, Q]); await esc();
  const viaDay = async () => { await ev((ds) => { const b = document.createElement('button'); b.dataset.act = 'put'; b.dataset.date = ds; b.hidden = true; document.body.appendChild(b); b.click(); b.remove(); }, Q); await sleep(700); };
  await viaDay(); await page.fill('#dIn', '떡국 9,300'); await page.press('#dIn', 'Enter'); await sleep(900); t = await day('떡국');
  step('한 줄로 적으면 묻는 날짜로', t?.date === Q && t.amt === 9300 && !(await ev(() => document.querySelector('#sheet.on'))), t);
  await viaDay(); await page.fill('#dIn', '만두 3,900'); await page.click('.putone [data-act=add]'); await sleep(700);
  step('쓰던 글은 칸 채워서 적기로 이어짐', await ev(() => /3,?900/.test(document.querySelector('#fAmt').value) && document.querySelector('#fMer').value === '만두'), 0); await esc();
  await viaDay(); await page.fill('#dIn', '오늘 호떡 2,200'); await page.press('#dIn', 'Enter'); await sleep(900); t = await day('호떡');
  step('글에 날짜가 있으면 그 날짜가 먼저', !!t && t.date !== Q, t);
  await viaDay(); await ev((v) => { const el = document.querySelector('#dIn'); el.focus(); el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('paste', { bubbles: true })); }, M1.replace('8,700', '4,400').replace('샘플국수', '샘플약국').replace('08:30', '11:40')); await sleep(900); t = await day('샘플약국');
  step('카드 문자를 붙여넣으면 보내기 없이 기록, 문자 날짜대로', t?.amt === 4400 && t.date.endsWith('12-02'), t); await esc();
  return page;
};
