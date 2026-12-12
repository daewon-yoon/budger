/* 절세팁 (specs/10 §4, 데이터 specs/tax/tips-2026.json): 사람들이 실제로 쓰는 방법 중 '내 데이터가 맞는 것만'.
   전부 기기 안. 상품 가입 팁(IRP·연금저축·ISA·노란우산·새 보험)은 넣지 않는다. 버저는 알려 드리기만 하고 신고는 홈택스에서. */
(function (root) {
  const AS_OF = '2026-12-12';
  const TIPS = [{"id": "couple-card-low", "group": "연말정산", "who": "맞벌이 커플", "trigger": "둘 다 총급여 입력 + 카드 기록 있음", "head": "카드는 소득 적은 쪽 카드로 몰아 써요", "mine": "{low}님은 {lowThr}원만 쓰면 문턱(총급여 25%)을 넘어요. {high}님은 {highThr}원", "how": ["생활비 결제를 소득 적은 쪽 카드로", "그쪽 한도가 차면 다른 쪽 카드로 바꾸기"], "care": "부부 카드는 합산 안 돼요. 가족카드는 명의자 기준", "src": ["https://www.card-gorilla.com/contents/detail/3408"], "layer": 1}, {"id": "couple-medical-low", "group": "연말정산", "who": "맞벌이 커플", "trigger": "의료비 기록이 올해 {x}원 이상", "head": "병원비는 소득 적은 쪽이 내요", "mine": "총급여 3% 넘는 부분부터 공제 → {low}님 문턱 {lowMed}원, {high}님 {highMed}원", "how": ["병원·약국 결제를 소득 적은 쪽 카드로"], "care": "실손보험으로 돌려받은 돈은 빠져요", "src": ["https://www.card-gorilla.com/contents/detail/3408"], "layer": 1}, {"id": "couple-dependents-high", "group": "연말정산", "who": "맞벌이 커플", "trigger": "부양가족·자녀 등록", "head": "부양가족·교육비는 소득 많은 쪽으로", "mine": "기본공제 1인 150만 원 — 세율 높은 쪽에서 더 줄어요", "how": ["부양가족은 한 사람만 올리기", "교육비는 실제 낸 사람 명의 기준"], "care": "부양가족 연 소득금액 100만 원(근로만이면 총급여 500만 원) 넘으면 안 돼요", "src": ["https://www.card-gorilla.com/contents/detail/3408"], "layer": 2}, {"id": "marriage-credit", "group": "연말정산", "who": "2024~2026년 혼인신고 커플", "trigger": "공유 달력에 결혼(혼인신고) 날짜", "head": "결혼한 해엔 각자 50만 원씩 빠져요", "mine": "{year}년 혼인신고 → 둘이 합쳐 최대 100만 원", "how": ["연말정산 때 혼인 공제 체크"], "care": "평생 한 번", "src": ["https://www.card-gorilla.com/contents/detail/3408"], "layer": 1}, {"id": "newlywed-3eok", "group": "증여", "who": "결혼 앞뒤 2년 안의 커플", "trigger": "결혼 날짜 ±2년 + 우리 모드", "head": "신혼부부는 양가에서 최대 3억까지 세금 없이 받아요", "mine": "각자 부모에게 5천만 + 혼인 1억 = 1.5억, 둘이 3억 (지난 10년 증여 없을 때)", "how": ["혼인신고 전후 2년 안에 받기", "받은 날·보낸 사람을 장부에 남기기"], "care": "혼인·출산 합쳐 평생 1억", "src": ["https://www.hankyung.com/article/202611246341i", "https://www.valuetax.co.kr/gift-tax-saving-methods-2026/"], "layer": 2}, {"id": "wedding-gift-money", "group": "증여", "who": "결혼 준비·직후", "trigger": "결혼 날짜 근처 큰 입금 여러 건", "head": "축의금은 누구 손님 몫인지 기록해 둬요", "mine": "혼주 손님 축의금은 부모 돈 → 자녀 집값에 쓰면 증여로 볼 수 있어요", "how": ["방명록·봉투별 금액 사진 남기기", "버저 장부에 축의금 목록으로 저장"], "care": "자녀 손님 몫만 자녀 돈", "src": ["https://www.hankyung.com/article/202611246341i"], "layer": 2}, {"id": "family-loan", "group": "증여", "who": "가족에게 큰돈 빌리거나 빌려줌", "trigger": "가족 이름 큰 입금/송금 1천만 원 이상, 또는 가족 대출 계좌", "head": "무이자로 약 2억 1,700만 원까지 빌려주는 집이 많아요", "mine": "적정 이자 4.6% 기준 이자 이익이 연 1천만 원 안이면 증여세 없음", "how": ["차용증 쓰고 날짜 공증", "매달 갚는 이체를 장부에 \"가족 대출\"로 자동 기록", "1년에 한 번 이체 기록 묶어 저장"], "care": "갚는 기록이 없으면 빌린 돈 전체가 증여로 볼 수 있어요", "src": ["https://www.hankyung.com/article/202611246341i"], "layer": 2}, {"id": "split-in-laws", "group": "증여", "who": "자녀에게 주려는 부모", "trigger": "가족 정보에 자녀·배우자", "head": "한 명에게 몰지 말고 사위·며느리까지 나눠요", "mine": "예: 4억을 성인 자녀 1명 → 약 6,000만 원, 자녀 4명+배우자 4명 → 약 1,600만 원", "how": ["받는 사람마다 공제(자녀 5천만, 사위·며느리 1천만)", "각자 낮은 세율 구간"], "care": "사위·며느리 몫은 직접 받아야. 상속인 아닌 사람은 5년 안 상속 합산", "src": ["https://www.hankyung.com/article/202611246341i", "https://www.valuetax.co.kr/gift-tax-saving-methods-2026/"], "layer": 3}, {"id": "ten-year-cycle", "group": "증여", "who": "자녀에게 주려는 부모", "trigger": "지난 증여 날짜 입력", "head": "10년마다 공제가 다시 생겨요 — 일찍 시작해요", "mine": "{name}님 다음 창: {date} (남은 공제 {left}원)", "how": ["달력에 다음 창 날짜(나만)"], "care": "부모 사망 전 10년 안 증여는 상속에 합산", "src": ["https://www.hankyung.com/article/202611246341i", "https://www.valuetax.co.kr/gift-tax-saving-methods-2026/"], "layer": 3}, {"id": "give-before-rise", "group": "증여", "who": "오를 것 같은 자산 보유", "trigger": "자산 탭에 부동산·주식", "head": "오를 자산은 일찍 줘요", "mine": "증여일 값으로 계산 → 그 뒤 오른 만큼은 상속세에서 빠져요", "how": [], "care": "평가액은 감정평가로 확정하는 게 안전", "src": ["https://www.hankyung.com/article/202611246341i", "https://www.valuetax.co.kr/gift-tax-saving-methods-2026/"], "layer": 3}, {"id": "living-costs-ok", "group": "증여", "who": "가족에게 정기 송금", "trigger": "매달 같은 사람에게 송금", "head": "생활비·병원비 송금은 괜찮아요, 모으면 증여예요", "mine": "부모님 병원비·생활비 송금은 과세 안 됨", "how": ["송금 메모에 \"생활비\" \"병원비\""], "care": "받은 돈을 저축·투자하면 증여로 볼 수 있어요", "src": ["https://www.hankyung.com/article/202611246341i"], "layer": 2}, {"id": "no-take-back", "group": "증여", "who": "자녀 계좌에 넣어 둔 돈", "trigger": "자녀 명의 계좌 출금", "head": "자녀 계좌 돈을 다시 꺼내 쓰면 두 번 과세돼요", "mine": "재증여로 볼 수 있어요", "how": [], "care": "", "src": ["https://www.valuetax.co.kr/gift-tax-saving-methods-2026/"], "layer": 3}, {"id": "file-on-time", "group": "증여", "who": "증여한 달", "trigger": "증여 꼬리표 입금/송금", "head": "3달 안에 신고하면 3% 덜 내요", "mine": "기한: {deadline}. 안 하면 가산세 20%", "how": ["달력에 신고 마감일"], "care": "", "src": ["https://www.valuetax.co.kr/gift-tax-saving-methods-2026/"], "layer": 2}, {"id": "biz-card-register", "group": "사업자", "who": "개인사업자", "trigger": "사업용 표시 결제 있음", "head": "사업용 카드는 홈택스에 등록해요", "mine": "3만 원 넘는 지출은 카드·현금영수증·세금계산서가 있어야 비용", "how": ["홈택스 사업용 카드 등록", "현금 결제는 지출증빙 현금영수증"], "care": "간이영수증은 3만 원까지", "src": ["https://help.3o3.co.kr/hc/ko/articles/57802381103641"], "layer": 1}, {"id": "biz-books", "group": "사업자", "who": "개인사업자", "trigger": "경비 기록이 수입의 일정 비율 이상", "head": "장부로 신고하면 실제 쓴 경비가 다 들어가요", "mine": "버저 장부 사업용 합계 {sum}원 — 장부 신고 근거로 써요", "how": ["연말에 사업용 묶음 내보내기"], "care": "단순경비율 추계는 실제 경비가 많아도 반영 안 돼요", "src": ["https://help.3o3.co.kr/hc/ko/articles/57802381103641"], "layer": 2}, {"id": "biz-family-wage", "group": "사업자", "who": "가족이 일을 도와줌", "trigger": "가족에게 정기 이체 + 사업자", "head": "가족이 실제로 일하면 인건비로 넣어요", "mine": "", "how": ["근로계약·급여 이체 기록", "4대보험·원천징수 처리 확인"], "care": "실제 일한 기록이 없으면 인정 안 돼요", "src": ["https://help.3o3.co.kr/hc/ko/articles/57802381103641"], "layer": 3}, {"id": "biz-condolence", "group": "사업자", "who": "개인사업자", "trigger": "경조사 결제/송금", "head": "거래처 경조사비는 청첩장 사진으로 20만 원까지", "mine": "", "how": ["청첩장·부고 사진을 그 기록에 붙이기"], "care": "", "src": ["https://help.3o3.co.kr/hc/ko/articles/57802381103641"], "layer": 1}];
  const FAMILY = /엄마|아빠|어머니|아버지|어머님|아버님|부모|장인|장모|시어머니|시아버지|할머니|할아버지/;
  const CONDOLENCE = /축의|조의|부의|경조|화환|청첩/;
  const dayNo = (d) => Math.round(Date.parse(d + 'T00:00:00Z') / 864e5);
  const won = (n) => Math.round(n).toLocaleString('ko-KR');
  const man = (n) => (n >= 1e8 ? `${Math.round(n / 1e7) / 10}억` : n >= 1e4 ? `${Math.round(n / 1e4).toLocaleString('ko-KR')}만` : won(n));
  const fill = (s, v) => String(s || '').replace(/\{(\w+)\}/g, (_, k) => (v[k] != null ? v[k] : '')).replace(/(^|[\s.])나님은/g, '$1나는').replace(/나님/g, '나');
  /* ctx = { today, couple, me:{name, gross, used}, partner:{name, gross}, children, biz:{on}, wedding:'YYYY-MM-DD'|null,
             txs:[내 확정 기록, accName], bizCost, assets:[], family:[{rel,name,adult,married,weddingDate,gifts}] } → [{...tip, mine(채운 문장), why(맞은 이유), at(그 일이 생긴 날)}] */
  function select(ctx) {
    const T = ctx.today, y = T.slice(0, 4), out = [];
    const txs = (ctx.txs || []).filter((t) => !t.deleted);
    const push = (id, vars = {}, at = T) => { const t = TIPS.find((x) => x.id === id); if (t) out.push({ ...t, mine: fill(t.mine, vars), at }); };
    const me = ctx.me || {}, pa = ctx.partner || {};
    // 연말정산
    if (ctx.couple && me.gross && pa.gross) {
      const thr = (g) => Math.round(g * 0.25);
      const [low, high] = me.gross <= pa.gross ? [me, pa] : [pa, me];
      push('couple-card-low', { low: low.name, high: high.name, lowThr: man(thr(low.gross)), highThr: man(thr(high.gross)) });
      const med = txs.filter((t) => t.t === 'spend' && t.cat === 'health' && t.date.slice(0, 4) === y).reduce((a, t) => a + t.amt, 0);
      if (med >= 300000) push('couple-medical-low', { low: low.name, high: high.name, lowMed: man(low.gross * 0.03), highMed: man(high.gross * 0.03) });
    }
    if (ctx.couple && ctx.children > 0) push('couple-dependents-high');
    if (ctx.wedding) {
      const wy = +ctx.wedding.slice(0, 4), gap = dayNo(T) - dayNo(ctx.wedding);
      if (wy >= 2024 && wy <= 2026 && wy <= +y) push('marriage-credit', { year: wy }, ctx.wedding);
      if (Math.abs(gap) <= 730 && ctx.couple) { const until = `${+ctx.wedding.slice(0, 4) + 2}.${+ctx.wedding.slice(5, 7)}`; push('newlywed-3eok', { until }, ctx.wedding); }
      const near = txs.filter((t) => t.t === 'in' && t.amt >= 100000 && Math.abs(dayNo(t.date) - dayNo(ctx.wedding)) <= 30);
      if (near.length >= 3) push('wedding-gift-money', {}, near[0].date);
    }
    // 가족 돈
    const fam = txs.filter((t) => (t.t === 'in' || t.t === 'out') && t.amt >= 1e7 && FAMILY.test(t.merchant || ''));
    if (fam.length) { const f = fam.sort((a, b) => b.date.localeCompare(a.date))[0]; push('family-loan', { who: f.merchant, amt: man(f.amt) }, f.date); }
    const sends = {}; for (const t of txs) if (t.t === 'out' && (t.cat === 'send' || FAMILY.test(t.merchant || '')) && t.merchant) (sends[t.merchant] ||= new Set()).add(t.date.slice(0, 7));
    const regular = Object.entries(sends).filter(([, s]) => s.size >= 3).map(([k]) => k);
    if (regular.some((k) => FAMILY.test(k))) push('living-costs-ok');
    if ((ctx.assets || []).length) push('give-before-rise');
    // 가족 정보 (기기 안, 나만): 자녀가 있으면 나눠 주기·10년 창, 자녀 계좌 출금, 증여 꼬리표
    const GF = typeof module !== 'undefined' && module.exports ? require('./gift.js') : root.GGBGift;
    const family = (ctx.family || []).filter((p) => p && p.rel), kids = family.filter((p) => p.rel === 'child' || p.rel === 'grandchild');
    if (kids.length && GF) {
      push('split-in-laws');
      const w = kids.map((p) => ({ p, r: GF.remaining(p, T) })).sort((a, b) => (a.r.nextOpen || '9').localeCompare(b.r.nextOpen || '9'))[0];
      push('ten-year-cycle', { name: w.p.name || '자녀', date: w.r.nextOpen ? w.r.nextOpen.replace(/-/g, '.') : '지금 열려 있어요', left: won(w.r.left) });
      const kidAcc = txs.find((t) => (t.t === 'out' || t.t === 'xfer' || t.t === 'spend') && t.accName && kids.some((p) => p.name && t.accName.includes(p.name)));
      if (kidAcc) push('no-take-back', {}, kidAcc.date);
    }
    const giftTx = txs.filter((t) => (t.memo || '').split('·').map((x) => x.trim()).includes('증여')).sort((a, b) => b.date.localeCompare(a.date))[0];
    if (giftTx && GF) { const dl = GF.deadline(giftTx.date); if (dl >= T) push('file-on-time', { deadline: dl.replace(/-/g, '.') }, giftTx.date); }
    // 사업자
    if (ctx.biz && ctx.biz.on) {
      if (txs.some((t) => t.biz === true || t.bizAcc)) push('biz-card-register');
      if (ctx.bizCost > 0) push('biz-books', { sum: won(ctx.bizCost) });
      if (regular.length) push('biz-family-wage');
      if (txs.some((t) => (t.cat === 'gift' || CONDOLENCE.test(t.merchant || '')) && (t.biz === true || t.bizAcc))) push('biz-condolence');
    }
    return out;
  }
  // 먼저 알림: 1층 팁만, 그 일이 생긴 날 한 번 (seen = 이미 알린 id)
  function firstNotice(tips, today, seen = []) { return tips.find((t) => t.layer === 1 && t.at === today && !seen.includes(t.id)) || null; }
  const GROUPS = ['연말정산', '증여', '가족 돈', '사업자'];
  const groupOf = (t) => (t.id === 'family-loan' || t.id === 'living-costs-ok' || t.id === 'no-take-back' ? '가족 돈' : t.group);
  const api = { AS_OF, TIPS, select, firstNotice, GROUPS, groupOf, FAMILY };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.GGBTips = api;
})(typeof window !== 'undefined' ? window : globalThis);
