/* 기본 기능 점검(안드로이드 웹뷰·아이폰 WebKit 공용): 칸 채워서 적기 → 고치기 → 지우기·되돌리기 → 달 넘기기 → 재무 → 설정 */
module.exports = async function basic(page, shot, step, sleep) {
  const ev = (f, a) => page.evaluate(f, a);
  const click = (sel) => ev((s) => { const x = document.querySelector(s); if (x) x.click(); return !!x; }, sel);
  const act = (a, extra) => ev(([a, extra]) => { const x = document.createElement('button'); x.dataset.act = a; Object.assign(x.dataset, extra || {}); x.hidden = true; document.body.appendChild(x); x.click(); x.remove(); }, [a, extra]);
  const tx = (f) => ev((src) => { const S = JSON.parse(localStorage.getItem('ggb.v1') || '{}'); return (S.txs || []).filter(new Function('t', 'return ' + src)).map((t) => ({ id: t.id, amt: t.amt, mer: t.merchant, date: t.date, del: !!t.deleted, st: t.status })); }, f);
  const typeIn = (sel, v, evn = 'input') => ev(([s, v, e]) => { const i = document.querySelector(s); if (!i) return false; i.value = v; i.dispatchEvent(new Event(e, { bubbles: true })); return true; }, [sel, v, evn]);
  const closeSheet = async () => { await ev(() => document.querySelector('#scrim')?.click()); await sleep(700); };
  const T = await ev(() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; });
  // 1 칸 채워서 적기: 오늘 칸 → 영수증 → 이날 넣기 → 칸 채워서 적기
  await click('.bcal2 .c.td'); await sleep(800);
  await click('#sheet.on [data-act=put]'); await sleep(900); await click('.putone [data-act=add]'); await sleep(900); // 이날 넣기 → 칸 채워서 적기
  const form = await ev(() => !!document.querySelector('#fAmt'));
  await typeIn('#fAmt', '8800'); await typeIn('#fMer', '점검김밥', 'change'); await ev(() => { const m = document.querySelector('#fMer'); m.value = '점검김밥'; m.dispatchEvent(new Event('input', { bubbles: true })); });
  await shot('b1-add'); await click('[data-act=save-tx]'); await sleep(1200);
  let r = await tx("t.merchant === '점검김밥'");
  step('칸 채워서 적기(오늘 칸 → 이날 넣기 → 칸 채워서 적기 → 저장)', form && r.length === 1 && r[0].amt === 8800 && r[0].date === T, r);
  const id = r[0]?.id;
  // 2 고치기: 전체 기록에서 그 줄 → 금액 바꾸기
  await closeSheet(); await ev(() => scrollTo(0, 0)); await click('[data-act=srch]'); await sleep(800);
  await click(`.tl .tx[data-tx="${id}"]`); await sleep(900);
  await typeIn('#fAmt', '9800'); await click('[data-act=save-tx]'); await sleep(1200);
  await ev(() => document.querySelector('.rc-choice button')?.click()); await sleep(500);
  r = await tx(`t.id === '${id}'`);
  step('고치기(금액 8,800 → 9,800)', r[0]?.amt === 9800, r);
  // 3 지우기 → 되돌리기
  await click(`.tl .tx[data-tx="${id}"]`); await sleep(900);
  await ev(() => { window.confirm = () => true; }); await click('[data-act=del-tx]'); await sleep(900);
  const gone = (await tx(`t.id === '${id}'`))[0]?.del;
  const toastTxt = await ev(() => document.querySelector('#toast')?.innerText || '');
  await shot('b2-deleted');
  await ev(() => document.querySelector('#toast button')?.click()); await sleep(900);
  const back = (await tx(`t.id === '${id}'`))[0]?.del === false;
  step('지우기 → 되돌리기', gone === true && back, { gone, back, toast: toastTxt.slice(0, 40) });
  await click('[data-act=srch]'); await sleep(600); await ev(() => scrollTo(0, 0));
  // 4 달 넘기기
  const m0 = await ev(() => document.querySelector('.bcal2 .bcal-h b')?.innerText);
  await click('.bcal2 [data-act="ym-1"]'); await sleep(700);
  const m1 = await ev(() => document.querySelector('.bcal2 .bcal-h b')?.innerText);
  await click('.bcal2 [data-act="ym+1"]'); await sleep(700);
  const m2 = await ev(() => document.querySelector('.bcal2 .bcal-h b')?.innerText);
  step('달력 지난달 ↔ 이번 달', m0 !== m1 && m0 === m2, { m0, m1, m2 });
  // 5 재무
  await click('.dock4 [data-tab=fin]'); await sleep(1200); await ev(() => scrollTo(0, 0)); await shot('b3-fin');
  const fin = await ev(() => ({ hero: document.querySelector('.fx-hero .fx-cap')?.innerText || '', secs: [...document.querySelectorAll('.fx-sec, .fx-ft')].map((x) => x.innerText.split('\n')[0]) }));
  step('재무 탭(순자산·섹션)', /순자산/.test(fin.hero), fin);
  // 6 설정
  await click('.prof'); await sleep(1200); await shot('b4-settings');
  const set = await ev(() => document.querySelector('main')?.innerText || '');
  step('설정 열림(돈 계획·사생활과 데이터·예산)', /돈 계획/.test(set) && /데이터/.test(set) && /예산/.test(set), set.replace(/\s+/g, ' ').slice(0, 200));
  await act('trust'); await sleep(900); await shot('b5-trust');
  const trust = await ev(() => document.querySelector('#sheet.on')?.innerText.replace(/\s+/g, ' ').slice(0, 200) || '');
  step('내 데이터 지키기 열림', /문제 보내기|지우기|AI/.test(trust), trust);
  await closeSheet();
  await click('[data-tab=book]'); await sleep(1200); await ev(() => scrollTo(0, 0));
  return page;
};
