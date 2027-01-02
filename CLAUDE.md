# CLAUDE.md — Budger(버저) 인수인계

이 파일은 이 저장소에서 일하는 Claude(와 사람)가 처음부터 맥락 없이 이어받을 수 있게 쓴 안내서입니다. 처음 2026-12-19에 쓰고 **2026-12-21에 갱신**(main 웹 v118 · 안드로이드 0.40 전후).
기획·디자인·시안·리뷰 화면은 전부 `docs/`에 있고, 브라우저로는 `docs/index.html`(모아 보기)부터 여세요 → 아래 '9. 문서·시안 보는 법'.
**공개 저장소입니다.** 비밀값·키·비밀번호·개인 데이터·실제 카드 캡처는 절대 커밋하지 마세요(아래 '비밀값' 참고).

---

## 1. 제품 한 줄
**Budger(버저)** = budget + badger. 둘이(커플·부부) 또는 혼자 쓰는 무료 가계부 PWA. 마스코트는 잉크색 오소리 '버저'.
캐치프레이즈: **"Spend. Forget. Budger remembers."** — 기록은 자동, 사람은 잊어도 됨.

### 북극성과 사용자(오너) 결정 — 꼭 지킬 것
- **전부 무료.** 요금제·광고·제휴·데이터 판매 없음. AI 비용은 상한으로 묶음(README '월 운영비').
- **기록은 전부 자동**(안드로이드 알림/문자 읽기, 아이폰 단축어, 캡처·파일 가져오기). 사람이 적는 건 예외.
- **시작 화면 = 장부**("기록했어요" 보고). 먼저 묻는 홈·'오늘 써도 되는 돈' 같은 판정은 폐지. 첫 질문은 "내가 쓴 게 다 기록되고 있나"(완결성) → 장부 맨 위 '확인할 거 N건'.
- **독(탭 바)**: 장부 · 우리(커플만) · 재무 · [버저 버튼 맨 오른쪽]. 세금은 탭이 아니라 버저가 때맞춰 먼저 짚음. 설정은 프로필 뒤.
- **버저 버튼 = 대화창**(12-24 오너 "추천 생각보다 쓰임이 별로, 대화에 통합"): 누르면 바로 버저 대화. 한 입력줄에서 문자 붙여넣기·한 줄 적기·캡처·묻기를 다 받고, 같은 입력줄이 장부 달력 위에도 있음. 결제 추천은 대화 속 '뭘로 낼까?'로, 자세한 시트(`sheetPay`)는 '자세히'·위젯에서. 결제 추천: 결제 직전 "여기서 이 돈 뭘로 낼까?"(장소·보유 카드·실적·지역화폐·쿠폰). 숫자 패드는 특색으로 유지(금액 입력 = 질문). 스펙 `docs/specs/08-pay-advisor.md`, 엔진 `09-advisor-engines.md`.
- **입력 채널은 둘뿐**(12-24 오너 "단순하고 명료하면서 최대한 1~2개만, 되 강력해야"): ① 저절로(알림·문자·공유·단축어·카드 연결) ② 입력줄 하나(장부 달력 위 = 버저 대화, 같은 줄: 문자·글·외화·사진·묻기). 입력줄 왼쪽 단추는 **'넣기' 하나**(v127: 누를 때만 클립보드를 봄 → 결제 문자면 기록, 캡처면 읽기, 아니면 한 칸 화면 `sheetPut`(적기·붙여넣기·사진 한 줄 + '칸 채워서 적기'). 이 화면을 연 채 복사하고 돌아오면 앱에서는 저절로 읽음(v137, 오너 "적기 넣기 복붙이 따로 되지않게"). 빈 줄의 +는 v134에서 없앰, ↑는 글이 있을 때만. 말풍선 '썼어요 · 넣기'와 하루 영수증 '이날 넣기'도 같은 일이고 그 날짜를 이어받음(v137). `app.js` `putIn(accId, date)`·`sheetPut`, 안드로이드 다리 `Bridge.clip`). 카메라 아이콘은 진짜 찍는 곳(카드 앞면·증빙·영수증)에만. 새 입력 화면을 만들지 말고 입력줄이 알아듣게 할 것. 엑셀·연결은 설정 안에만.
- **첫 화면 숫자 = 달력**(v127): 쓴 돈·달력·전체 기록은 같은 기간(`bookPeriod`, 기본은 1일~말일. 설정 '한 달 기준'에서 월급날을 고른 폰만 월급날 기간 = `payBase()`. `S.payday`를 직접 보지 말 것, v140)·같은 범위(`bookSrc` = 내 기록 + 짝꿍이 쓴 우리 몫 ○). 새 합계를 넣을 땐 이 둘을 쓸 것. 통계(어디에 썼나)와 정산은 달력 달 기준.
- **장부 달력의 노랑 = 챙길 날**(v143, 12-26 오너 "챙겨야할 중요일에 표시", "생일 기념일 크리스마스 어버이날 새해 명절 등"): 노란 칸 = 적어 둔 날(`S.events`)·명절과 해마다 오는 날(`core.js` `krDays`, 설날·추석 표는 2036년까지)·목표 날·월급날·세금 날(`careDays`), 노란 점선 = 나갈 돈(`futureByDay`). 많이 쓴 날은 통계의 지출 달력에서만 칠함. 카드 결제일은 앱이 몰라서 없음.
- **말로 고치기**(12-24): 버저 대화·입력줄에서 "방금 거 5,500원이야", "GS25 식비로 바꿔줘", "어제 스타벅스 지워줘"(`core.js` `parseEdit` → `app.js` `editSay/editDo/editUndo`). AI 없이 폰 안에서. 후보가 여럿이면 마음대로 고르지 말고 묻고, 못 찾으면 새 기록을 만들지 않음. 말풍선의 질문은 대화창에서도 같은 것(`askNow`)으로 이어짐.
- **PC 화면(v149)**: 폭 1024px부터 같은 주소·같은 코드로 왼쪽 메뉴(`.pcnav`) + 두 칸(`two()`), 시트는 오른쪽에서 열림. 장부 = 달력(칸에 그날 제일 큰 가게) | 그 달 기록. 내용은 폰과 같고 자리만 다름: 새 화면을 만들면 `wide()` 자리도 정할 것. 모양은 `index.html` 스타일 맨 끝 '넓은 화면'. 캡처·엑셀·CSV 끌어다 놓기와 아무 데나 붙여넣기(`takeFiles`)는 '넣기'와 같은 길. 기록은 구글로 로그인하면 폰과 같아짐(아래).
- **같은 구글 계정 = 폰·PC·웹이 같은 장부(v150, 2027-01-01 오너 "구글 SSO쓰면 연동되어야하는거 아닌가")**: `auth.js`(열쇠를 내 구글 드라이브에서 받아 옴) + `devsync.js`(줄 단위로 잠가 `ggb_items`에, 짝꿍 공유와 열쇠·자리가 다름). **`S`에 새 칸을 만들면 `devsync.js` 맨 위 목록에 넣을지 정할 것**(안 넣으면 그 기기에만). 몸 리듬·가족·성별과 화면에 '이 폰에만'이라고 적은 것(소득·세금 답·사업자등록번호)은 넣지 말 것. 보내는 것이 바뀌면 `privacy.html` 1-1도 같이 고칠 것. 고정 지출·대출이 저절로 적는 기록은 id를 `반복id_날짜`로 정해 두 기기가 같은 기록을 만들게 함. 입구는 설정 맨 위 '폰·PC 같은 장부로'. 계정 지우기(v152)는 다시 로그인해 본인을 확인한 뒤 계정·서버 기록·드라이브 열쇠를 지움(`acctDel`, SQL `ggb_account_delete`). 켜는 설정은 `docs/google-login.md`.
- **첫인상(v155, 27-01-02 처음 쓰는 사람 평가)**: 첫 화면 단추는 움직임과 상관없이 처음부터 보임. '은행·카드 연결'은 서버에 CODEF 키가 있을 때만(`/api/config`의 `codef`, `linkShow()`) 보임. 연말정산은 3월 10일까지 지난해 돈을 지난해 기준으로(`stlYear()`, 지금 결제에 대한 말은 올해). 쓴 돈을 물으면 `core.js` `parseAsk`로 때와 가게를 읽고, 못 찾은 가게를 전체 금액으로 답하지 않음. 처음 보는 카드사 문자는 그 카드사 카드를 만듦(`cardForIssuer`). 점검 `node tests/local-run.js first`.
- **버저 질문 미루기(v157, 27-01-02 오너 "당장 안하고 킵하고 나중에 다시")**: 말풍선·대화창·덱의 '나중에' → `S.later`(`keepLater`/`isLater`)에 남기고 다시 묻지 않음. 장부 맨 위 '나중에 볼 거 N'(`sheetDeck(true)`)에서 답함. 답한 게 아니라서 `completeness()`에서는 계속 셈. 몇 장까지만 묻는 질문은 `laterCap`. 점검 `node tests/local-run.js later`.
- **한 줄로 적는 말(v156, 27-01-02)**: 쉼표 없이 이어 적어도 금액마다 이름이 있으면 나눔(`core.js` `splitItems`), "매달 5일"은 고정 지출(`parseRepeat` → `app.js` `nlTake`, 오늘 낸 것으로 안 침), "모레"·"다음 주"는 앞날 기록 = 나갈 돈(`parseFutureWord`), "-3000 할인"은 돌아온 돈. 앞날 기록은 쓴 돈 합계(`inMonth`)에 안 들어감. 입력줄·대화가 모두 `nlSave` 한 길을 씀. 카드로 쓰고 아직 안 낸 돈은 '빚'이 아니라 '나갈 카드값'. 달력 금액은 1만 아래면 그대로, 위는 '만'. PC에서는 `pcWords`가 '이 폰'을 '이 PC'로 바꿈. 점검 `node tests/local-run.js words`.
- **쿠폰·혜택이 광고가 되면 안 됨**: 이미 가진 카드·쿠폰·멤버십만 사용. 먼저 행사 권유·제휴·"더 사면" 유도 금지. AI 검색은 "더 찾아줘" 때만, 출처와 함께.
- **세금 층**: 상담이 아니라 "사람들의 절세팁"을 뉴스 카드처럼(`docs/specs/tax/tips-2026.json`). 화면에 '세무사'·'절세전문'·'세금환급'·'기장대행' 단어 금지(세무사법). 면책은 화면 맨 아래 한 번만: "버저는 알려 드리기만 해요. 신고는 홈택스에서." 애매하면 칩 '확인 필요'. IRP·연금 등 금융상품 권유 금지. 금지어 테스트 `tests/compliance.test.js`.
- **프라이버시**: 로컬 우선(기기 localStorage). 공유 항목만 E2E 암호화(AES-GCM)해서 Supabase로. '나만' 항목·몸 리듬(생리/배란)·가족 정보(`S.family`)는 기기 밖으로 절대 안 나감(동기화·AI·진단 모두). 카드는 **상품명만**, 카드번호·계좌번호·비밀번호 저장 금지. AI로 보낸 본문은 설정 › 내 데이터 지키기에 그대로 남김.
- **AI로 보내도 되는 것**: 가게 이름, 캡처 이미지(사용자 결정). 몸 리듬은 금지. 캡처는 폰 안 OCR 먼저 → 화면 총액과 맞으면 AI 안 부름("AI 돈 최대한 안 쓰게").
- **문구 톤**: 나누는 선·판정·순위 금지. 상대는 '배우자' 아니라 '짝꿍'. 캐릭터는 화면에서 '오소리' 아니라 '버저'. '가계부'라는 말도 되도록 안 씀. 글보다 그림(`docs/design/v2/README.md` '글 대신 그림').
- **모르는 것은 모른다고**(v128): 값이 없을 때 0이나 '없음'으로 치고 단정하지 말 것. 잔액 모르는 통장이 있으면 순자산 대신 잔액을 묻고, 지난달 기록이 없는 카드는 '실적 모름', 짝꿍 기록이 없으면 정산 금액을 말하지 않음. 통장 잔액은 알려 준 때(`balAt`)부터의 기록만 더하고 뺌(`ledger.js` `balancesOf`).
- **페이머니·지역화폐 = 충전해 둔 돈**(v145): 네이버페이 머니·카카오페이머니·토스페이머니 등은 카드가 아니라 `kind:'pay'` 계좌, 지역화폐는 `local`. 충전은 옮긴 돈, 결제만 쓴 돈. 이름 가르기는 `ledger.js` `stored()` 한 곳, 통장 출금과 충전·결제 짝 맞추기는 `topups()`(기록이 들어올 때마다 `topupSweep`). QR은 내는 방법이지 카드도 가게도 아님. '머니카드'·'체크카드'는 진짜 카드. 통로(어느 페이로 냈나)는 `t.payVia`, 카드에서 나갔으면 `t.payCard`. 통로별 혜택은 `advisor.js` `RAILS`(정해진 비율만, 무작위·비공개는 안 넣음).
- **그림 하나 = 뜻 하나, 이름도 하나**(v128): 아이콘 뜻은 `app.js` `P`의 12-24 줄, 이름은 '확인할 거'·'한 달 예산'·'월급날'·'은행·카드 연결'·'목표'·'카드 추가'·'금액만 공유'. 새 화면도 이것을 씀.
- **분류·위계가 UX를 해결한다**: 화면 트리 단일 기준 `docs/specs/04-hierarchy-tree.md`. 우선순위 층 `02-priority-layers.md`(1층 기본 기능 무결 → 2층 → 3층).
- **오너 소통 규칙**: 오너는 한국어로 짧게 대화. 안내는 "누를 것 하나만, 짧게". 이미 Play 내부·비공개 테스터이니 테스터 등록 안내 반복 금지.

---

## 2. 구조
빌드 없는 **정적 PWA** + Vercel 서버리스 함수 + Supabase + 안드로이드 래퍼 앱.

| 경로 | 역할 |
|---|---|
| `index.html`, `app.js`(약 430KB, 화면 전부) | 앱 본체. 상태는 `S`(localStorage) |
| `landing.html` | 첫 화면 '버저의 탄생'(설치 유도, 모바일/데스크톱 분기, QR `qr.svg`) |
| `get/index.html` | 받기 페이지(안드로이드 Play/APK, 아이폰 단축어) |
| `core.js` | 계산·자연어 파서 `parseNL`·중복 `findDuplicate`·취소 연결 `findCancelTarget`·대출 `loan*` |
| `parser.js` | 카드·은행 문자/알림 파서(외화 `findFx` 포함) |
| `importer.js` / `shot.js` / `ocr/` | 엑셀·CSV·XLS 가져오기 / 카드사 캡처 구조 해석 / tesseract.js 한국어 |
| `sync.js` | E2E 공유 동기화(Supabase `ggb_items`) |
| `cardart.js` | 카드 그림(v153): 실물 플레이트를 SVG로. `ART` = 사진 보고 그린 카드, 없으면 카드사 색 + 이름. 색 규칙의 유일한 예외 |
| `cards.js`, `advisor.js` | 카드 카탈로그(기획 검수본) / 결제 추천 엔진(E3, 기기 안) |
| `tax.js`, `biz.js`, `gift.js`, `tips.js`, `tax/rules-2026.json` | 세금 추정·사업자·증여 계산·절세팁 |
| `vinus.js` | VinUS(와인 셀러 앱) 술 구매 연동 |
| `mascot.js`, `badger-rig.js`, `mascot/`, `lottie/` | 버저 캐릭터 리그·포즈 |
| `sw.js` | 서비스 워커. **배포 때마다 `V = 'budger-vNN'` 올리기**(설정 맨 아래 버전 표시·새 버전 띠가 이걸 봄) |
| `changelog.json` | 월별 '반영된 의견'(README '의견과 월별 반영') |
| `config.js` | 공개 설정만(aiOrigin, shortcutUrl, captureUrl, vinusOrigin). 키 없음 — 클라이언트 Supabase 키는 `/api/config`로 받음 |
| `api/badger.js` | AI 함수: 질문·`op=cat`(가게 분류)·`op=vision`(캡처)·`op=cardid`(카드 앞면)·`op=drinks`(술 영수증). PR #13에 `op=cardinfo`·`op=cardlist`(카드 혜택 DB), PR #9에 `op=rows`(캡처 줄 다시 읽기). Gemini 직접 호출(`GEMINI_API_KEY`) |
| `api/inbox.js` | 조용한 받기: 아이폰 단축어·진단 조각. `op=key/put/take`(테이블 `ggb_drop_keys`, `ggb_drops`, 7일 보관) |
| `api/codef.js` | CODEF 카드/은행 연결(키 없으면 꺼짐, **보류 중**) |
| `api/place.js` | 카카오 장소 검색(`KAKAO_REST_KEY` 없으면 꺼짐) |
| `api/config.js` | 클라이언트에 Supabase URL·publishable 키 전달 |
| `supabase/schema.sql` | 테이블 전부 `ggb_` 접두사: items, ai_usage, feedback, feedback_likes, drop_keys, drops |
| `android/` | 웹앱을 감싼 래퍼(`MainActivity` → https://mybudger.vercel.app/), `NotiListener`(알림 읽기), `SmsIn`(문자), `Fin.java`(폰 안 결제 판별 규칙 `Fin.route`), `Inbox` |
| `tests/` | 아래 '테스트' |
| `auth.js`, `devsync.js` | 구글 로그인(열쇠 받기) + 내 기기끼리 같은 장부 |
| `docs/` | 기획 스펙·디자인 시안(HTML·그림·영상)·캐릭터·아티팩트 사본·리뷰 화면. 목록은 `docs/README.md`, 모아 보기 `docs/index.html` |

### 서비스와 주소
- **운영**: https://mybudger.vercel.app (Vercel 프로젝트 `budger`, GitHub 연동 → `main` 푸시 시 자동 배포). `budger-eta.vercel.app`도 같은 프로젝트.
- **옛 주소**: https://daewon-yoon.github.io/budger/ (gh-pages 브랜치, '새 주소로 옮겨요' 안내). 지금까지는 `main` 푸시 때 `git push origin main:gh-pages`도 같이 했음.
- **Supabase**: Budger 전용 프로젝트(ref `hdzlsutiqjznhpdoenbv`, 도쿄). 스키마 `supabase/schema.sql` 적용됨. (VinUS Supabase와는 별개. 실수로 Budger 쪽에 VinUS용 빈 표 2개가 생겼는데 무해.)
- **AI**: 서버가 `GEMINI_API_KEY`로 Gemini 호출, 모델 `GEMINI_MODEL=gemini-3.8-flash`(오너 결정, 바꿀 때 확인), 생각 low. 한도: 사용자당 월 `AI_USER_MONTH`(100), 전체 하루 `AI_TOTAL_DAY`(300).
- **안드로이드**: 패키지 `io.github.daewonyoon.budger`. Play Console 비공개 테스트(alpha)·내부 테스트(internal).

---

## 3. 배포·릴리스
### 웹
1. 코드 수정 → `sw.js`의 `V` 올리기(예: `budger-v82`) → 필요하면 `changelog.json`.
2. `main`에 머지/푸시 → Vercel 자동 배포. (옛 Pages 쓰면 `git push origin main:gh-pages`)
3. 다른 세션이 `main`에 먼저 넣는 일이 잦았음 → **푸시 전 항상 `origin/main` 확인**.

### 안드로이드 (`.github/workflows/android.yml`)
- `android/**` 바뀌어 `main`에 푸시되거나 수동 실행 시: 빌드 flavor 2개
  - **direct**: 문자 권한(READ_SMS·RECEIVE_SMS) 포함 APK → GitHub Release `android-N`, 고정 주소 `releases/latest/download/budger.apk`
  - **play**: 문자 권한 없는 AAB → `PLAY_SA_JSON`이 있으면 Play 트랙 `vars.PLAY_TRACK`(기본 `alpha`=비공개 테스트)로 자동 업로드, 이어 `.github/scripts/play_tracks.py`가 같은 빌드를 `internal`에도 복사(alpha는 구글 검토 후 노출, internal은 즉시).
- 수동 입력 `sms_bundle=true`: 문자 포함 AAB만 만들어 `android-sms-N` 프리릴리스로(Play 업로드 안 함) — Play Console '민감한 권한(SMS)' 신고서 칸을 열기 위해 오너가 콘솔에 직접 올리는 용도.
- `play-tracks.yml`: mode 빈칸=트랙 상태 보기, `copy`=alpha 최신을 internal에도.
- 버전: `versionCode = run_number`, `versionName = 0.<run_number>`. 서명 키는 비밀값에서만(없으면 빌드 실패하게 해 둠 — 키가 바뀌면 업데이트가 안 깔림).
- 옛 앱(Play 테스트 빌드 10 등)이면 웹이 '앱을 새로 받아 주세요' 안내. 앱 UA: `BudgerApp/<build>`, `BudgerSrc/play|other`.

### 진단(문제 보내기, v81, 기본 꺼짐)
설정 › 내 데이터 지키기 › 문제 보내기를 **켠 폰만**, 번호·카드 끝자리·이름을 가리고 개발자 RSA 공개키(`.github/diag-pub.json`)로 폰에서 잠가 `POST /api/inbox?op=put`. `diag-pull.yml`(6시간마다·수동, `selftest` 옵션)이 잠긴 조각을 로그에 `DIAG {...}`로 남김. **여는 개인키는 저장소 밖**(오너가 별도 전달) — 개인키 없이는 못 엶. 몸 리듬·가족·'나만'·병원/위생·짝꿍 기록은 애초에 안 보냄.

---

## 4. 테스트
빌드 없음, Node만 있으면 됨.
```
node tests/core.test.js
node tests/parser.test.js
node tests/import.test.js
node tests/shot.test.js
node tests/advisor.test.js
node tests/advisor-eval.test.js      # 기획 oracle 평가 세트 60/60
node tests/cards-biz.test.js
node tests/cardart.test.js           # 카드 이름 → 그림
node tests/gift.test.js
node tests/compliance.test.js        # 금지어('세무사' 등)
node tests/hue.test.js               # 내용물 색(대비, 가게 이름)
node tests/color.test.js             # 노랑 둘 말고 다른 색 금지
node tests/settle.test.js            # 연말정산 미리보기
node tests/tips.test.js              # 절세팁 조건
node tests/vinus.test.js
node tests/devsync.test.js             # 폰·PC 같은 장부(가짜 서버 + 기기 두 대)
node tests/stored.test.js              # 페이머니·지역화폐(충전 = 옮긴 돈)
node tests/cat-eval.js               # 분류 평가(합성)
node tests/noti-eval/run.js          # 알림 판별 평가(합성 569 + holdout)
```
- 안드로이드 `Fin.java` 규칙 테스트: `tests/android/FinTest.java`, `tests/noti-eval/Eval.java`.
- 화면 점검: 정적 서버로 띄워 Playwright(예: `npx http-server .` 후 모바일 뷰포트). 클라우드 세션에서는 mybudger.vercel.app·supabase가 막힐 수 있어 로컬로 띄워 봄.
- 평가 데이터는 전부 **합성**. 실제 카드 캡처·알림은 저장소에 넣지 않음.

---

## 5. 디자인 시스템(요약 — 자세히는 `docs/design/`)
- 오너 GUI 철학: **심플 이즈 베스트 / 여백 / 과감**(화면당 큰 한 수). 기본값 같은 안전한 디자인 금지. Emil Kowalski·Impeccable 수준.
- **색(v141, 12-25 오너 "노랑 2개로 줄여서 다시 설계해", "버튼·강조·가리키는·밑줄·활성화 색에 노랑")**: 검정·하양·회색 + 노랑 둘뿐. **노랑은 "여기를 보거나 누르세요"일 때만.** 밝은 노랑 `--sun #ffc21a` = 누르기·켜짐·가리킴(오늘, 장부 달력의 챙길 날, 통계에서 제일 큰 것 하나)·밑줄 / 짙은 노랑 `--deep #6b4900` = 고른 칸 바탕과 통계 달력에서 둘째로 많이 쓴 며칠뿐(오너 "900 더 줄여 사용량", 큰 카드에 쓰지 말 것). 버저가 묻는 카드 = 흰 종이 + 금액 형광펜. 사람(●○◐)·아이콘·종이·나머지 막대는 하양·회색. 바탕·글자·버튼·막대에 초록·주황(오너 "완전 싫은데")·보라·핑크 금지, 바탕 `#0b0b0c / #151516 / #1f1f21`. 전략 `docs/design/v2/color/STRATEGY.md`, 규칙은 `index.html` 스타일 맨 끝 '색(v141)' 묶음 한 곳, 다른 색은 `tests/color.test.js`가 막음.
- **내용물의 색(v154, 27-01-02 오너 "너무 흑배경에 흰 글자만" → "1번: 검은 바탕에 색만")**: 가게·분류·통장 **아이콘 칸에만** 제 색. 값은 `hue.js`(분류·가게)와 `cardart.js`(카드 그림)에만 두고 화면에선 `hueTile(id)`·`txTile(t)`를 씀. 달력 칸 아이콘 = 그날 가장 많이 쓴 분류. 가게는 진짜 로고가 아니라 대표색 + 짧은 글자. 밝은 바탕은 안 고름.
- **글꼴**: 본문 SUIT, 숫자·금액·로고 Bricolage Grotesque. `fonts/budger.css` 자체 호스팅. Pretendard 쓰지 않음("AI스러움").
- **아이콘**: Budger Line(1.75 선, 탭 꺼짐=외곽선/켜짐=채움). 노란 주 버튼 r18 h54(v132).
- **버저 캐릭터**: 잉크 검정 한 덩어리 + 이마 흰 줄무늬 하나 + 점 눈 둘. 소품 없음(예외: VinUS 서빙 클립). 사람은 색 대신 모양(●나 ○너 ◐우리). 저금통은 '통통해지기'(scaleX 0.82~1.12). 버저는 상시 입력창이 아니라 소환(누르기·당기기)과 기웃거리기(할 말 있을 때만, 하루 1회).
- 캐릭터 전체 패키지(SVG 포즈 12, Lottie 6, 리그 코드, 아이콘): `docs/design/character/` (`BUDGER-CHARACTER.md` 먼저).
- **확정 재설계(12-19 오너 "오케이")**: 기준은 `docs/design/v2/redesign/journey/journey-lite.html`(21단계 여정)과 `redesign/merged-v2.html`(합친 화면 12장). 독 = 장부·우리·재무·[버저 맨 오른쪽], 장부 첫 화면 = '✓ 확인할 거 없음'(v128, 전엔 '기록 끝'. 알림 읽기가 꺼져 있으면 안 띄움) 또는 확인할 거 N → 남은 돈 → 달력 → 다음 세금 날. 단순화 규칙: 정보는 지우지 말고 크기·순서로만 정리(덜어낸 v3 `redesign/simple/`은 반려). 개발 인계 `redesign/HANDOFF-dev.md`.
- **UX 원칙(12-20)**: 기능·글을 화면에 줄줄이 노출 금지. 버저가 먼저 짚는 방식만 — 확인할 거 카드(하루 말 걸기 1회 `S.talkDay`), 버저 말풍선, 버저에게 묻기 답 하나. 자세한 건 눌러야.
- 반려된 것(쓰지 말 것): 핑크·블루, 굴·통장·다꾸 테마, 모찌·식빵·콩·벌꿀 오소리, 흰 바탕 종이 방향, 벤 다이어그램, design v1 토큰.

---

## 6. 현재 상태와 남은 일 (2026-12-21)

### 열린 PR (합치기 전에 오너 확인 — 스스로 머지하지 말 것)
| PR | 브랜치 | 내용 | 상태 |
|---|---|---|---|
| #13 | `claude/project-thread-chk0yt` | 카드 혜택 자동 채우기: `op=cardinfo`(Gemini + 구글 검색, `CARD_MODEL` 기본 `gemini-4-hydrogen`, CDN 30일 캐시) → 앱 `cardAuto`, 카드 DB `data/carddb/2026-12.jsonl` → `api/_carddb.json`(먼저 찾음, AI 횟수 안 셈), `scripts/carddb.js`, `scripts/cardgorilla.js`, 매달 1일 `.github/workflows/carddb.yml`(GitHub 시크릿 `GEMINI_API_KEY` 필요, 아직 없음), `op=cardlist` 후보 칩, 버저와 말로 카드 등록(`cardreg`) | **카드 DB 채우는 중**(아래) |
| #9 | `claude/project-thread-i9c0p8` | 캡처 줄 다시 읽기 `op=rows`: 오너 GPU 서버(PaddleOCR-VL + Qwen3-VL-4B, `LOCAL_OCR_URL`·`LOCAL_VLM_URL`·`LOCAL_AI_KEY`, `deploy/gpu`)가 없으면 Gemini 3.8 Flash로 줄 20개씩 | GPU 서버 띄우기 대기. Gemini 묶음 호출 실측 전 |
| #8 | `claude/project-thread-dmkrca` | 구글 로그인 | v150(폰·PC 같은 장부)에 합쳐짐. 백업 방식(`ggb_vault`)은 줄 단위 맞추기로 바뀌어 안 씀 |
| #3 | `claude/project-thread-2asvit` | 첫 인수인계(이 파일의 12-19판) | 이 PR에 합쳐짐 → 닫아도 됨 |

**버전 번호 주의**: 여러 스레드가 동시에 `vNN`을 붙여서 겹침(main의 v117·v118은 절세팁, PR #13 커밋의 v117~v119는 카드 기능, PR #14도 v119). 합칠 때 `sw.js`의 `V`를 main 최신 다음 번호로 다시 올릴 것.

### 카드 혜택 DB (진행 중)
- 오너: "사용자에게 카드 혜택을 적게 하지 말고, 버저가 찾아 채우고 매달 갱신, 행사까지". 직접 적기는 마지막 수단.
- 전체 DB는 카드고릴라 상세(card/detail/1~3111)를 Claude 세션의 WebFetch로 천천히(시간당 약 90장, 예약 회차) 읽어 `scripts/cardgorilla.js`로 합침. 검수 24장 우선, 버림 = 없음·법인·중단·체크(비율 모름)·정액인데 회당 금액 모름·과장 비율. 한도(cap)는 상세에 없어서 Gemini 월 갱신에서 채움. 12-21 기준 898장, 다음 합치기 1500장. 도우미가 범위 비율의 높은 쪽을 쓰는 실수 → 낮은 쪽.
- 비용: 구글 검색 그라운딩은 달 5,000회 무료 뒤 1,000회당 $14, 카드당 검색 약 7회. 매달 갱신 범위(전부 2~3천 장 ≈ 월 10만 원 vs 보유·인기 600장 ≈ 월 1만 원)는 오너 결정 대기, 추천 600장.
- 행사: 이미 가진 사람이 받는 것만, 신규 발급·대출 권유 제외, 카드 화면에만(밀지 않음).
- 남은 것: 배포 뒤 실제 검색 품질 확인, 결제 추천(`sheetPay`)에 행사 가맹점 반영, '카드별 실적 채우기'(구간마다 받는 것 막대) 같은 화면은 참고만.

### 최근 들어간 것 (12-19 이후 main)
- **재설계 구현(v86~v103)**: 확정 시안대로 장부 첫 화면·달력(`bookCal`)·하루 영수증(`sheetDay`)·확인할 거 덱(`sheetDeck`)·두 영수증 우리·카드 지갑. 버저 버튼 = 답 먼저 결제 추천(`sheetPay`, `payGuess`), 결제 앱 열기, 10분 안 알림 없으면 "현금이었나요?", 비추기(카메라 OCR, v127에서 없앰), 자이로로 버튼 키움, 와이파이 장소(직접 받는 APK만). '가게 지문'(와이파이·기지국·시간대·결제 이력, **폰 안에만**). 지오펜스·결제 앱 감지는 실험 스위치(설정 버전 줄 7번 누르기)만.
- **중복·외화(v102)**: `dupCheck` 하나로, 외화는 '일반 규칙만'(가상 문구 하드코딩 금지, 실제 문구는 문제 보내기 로그로).
- **캡처(v104~106)**: 실제 카드사 캡처 패턴(0원 인증, ±USD 승인·취소 짝, 할인 줄, 분할납부, 카드 여러 장), 캡처 카드 → 계좌 자동 등록, 업종 아이콘 → 분류, 이름 깨짐 의심(`nameDoubt`) → 확대 재OCR → 덱에서 묻기. 알려진 오독만 자동 고침(`KNOWN_MISREAD`, v115).
- **카테고리·누구 몫(v107, v114)**: 카테고리 = 무엇, 누구 몫 = 우리·내 용돈·회사·나눠 냄. `t.back`(받을 돈: 회사 대신 결제·엔빵), 쓴 돈엔 내 몫만. 결제대행(나이스 등) `isPG`·`S.pgmap`. 카테고리 편집 `sheetCats`(지우기 없음, 숨기기·합치기). 자동 '우리' 짐작은 공유 규칙을 고른 경우만(사생활). 설계 시안 `docs/design/v2/cats/`.
- **설정 정리(v110)**: 내 카드 + 돈 계획 + 묶음 5개.
- **세금(v100, PR #5)**: 연말정산 미리보기 `settle()`·세율표, 근로+사업 합산, 사업 경비 증빙(`proofList`, 사진은 IndexedDB). 정해진 때(12/24, 1/15, 2/25, 5/1, 11/1) 버저가 먼저 한 번. 화면 말은 '돌려받을 돈'. **v117~v118 main: 절세팁 47개**(맞는 데이터 있을 때만 보임) + 중소기업 취업자 감면 팁(회사·처음 취업 나이는 팁 안에서만, 이 폰에만). 남은 것: 자녀 세액공제 나이 요건 확인, 맞벌이 비교.
- **v119(PR #14, 12-21 머지)**: 알림을 버저 말풍선 하나로(`#bzAsk`), 버저 배지는 정말 빠진 것만 셈(`completeness().missing`), 덱 '나중에'는 `S.snz`로 그날까지 숨김, 시트 닫기(✕·뒤로·끌어 닫기, `shPush/shPop`), 달력↔목록 같은 틀(`bookSwap`), 업데이트 카드.
- **살아 있는 버저(진행 중, 별도 PR)**: 클립 20여 개·표정·쓰다듬기·졸기 등 `buzzer-life.js`. 만져 보는 시안 `docs/design/v2/life/index.html`(버저 놀이터, 리그·라이프 js는 앱 파일 복사본 → 앱을 고치면 다시 복사).
- **안드로이드 홈 위젯(v116)**: 지금 시간대 결제 추천 + 바로 분류 + 빨리 적기. 쓴 돈·내역은 위젯에 안 보임(오너 결정). 아이폰은 웹앱이라 불가.

### 오너 손이 필요한 것
1. **Play 버전** — Play 트랙 alpha·internal 모두 40인데 오너 폰은 27에 멈춤(12-21). 앱 문제가 아니라 Play 쪽(테스트 참여·Play 캐시). 테스터 등록 안내는 반복하지 말 것.
2. **Play 문자 권한(SMS) 신고** — `sms_bundle=true` 번들로 '민감한 권한' 신고 승인 → `android/app/src/play/AndroidManifest.xml` 삭제.
3. **문제 보내기(진단)** — 12-20 첫 실제 진단 도착. 진단엔 캡처 원문이 없어서 캡처 문제는 오너가 보낸 캡처로 재현(저장소 밖에서만).
4. **CODEF 보류**, **카카오 장소 키**, **아이폰 단축어 iCloud 링크**, **Play 서비스 계정 키 교체** — 12-19와 같음(`docs/specs/11-collection-ai.md`, `docs/iphone-shortcut.md`).
5. **위치기반서비스 신고** — 지오펜스 등 위치를 서버로 보내려면 출시 전 방통위 신고 필요. 그 전엔 좌표 서버 전송 금지.
6. **VinUS 배포 주의** — VinUS(비공개 `daewon-yoon/vinus`)는 오너 PC에서 Vercel CLI로 배포, PC `main`에 GitHub에 없는 커밋이 있음. 운영본은 GitHub 브랜치 `deploy/pc-2026-12-19`. PC main에서 다시 배포하기 전에 합치지 않으면 Budger 연결이 운영에서 빠짐. VinUS 자체 작업은 VinUS 쪽에서(이 저장소는 연동만).

### 화면·숫자 문제 (12-21 캡처 점검, main에 남은 것)
- 폰이 옛 코드로 도는 이유: `sw.js`가 app.js를 캐시 먼저 주고, '새 버전이에요 · 다시 열기' 띠를 눌러야 바뀜. 설정의 버전 줄은 SW 버전이라 실제 app.js와 다를 수 있음.
- 고칠 거리: 키보드가 열리면 sticky 버튼이 입력칸 가림, 시간 칸 `width:120px` 고정(큰 글씨에서 잘림), `spendVal`이 출금·저축·투자도 쓴 돈에 넣음, 적금 계좌 종류 없음, 입금만 있는 날 하루 영수증이 '0', 예산·연말정산 총급여를 기록으로 미리 안 채움.

### 기능 상태 요약
- 됨: 위 전부 + 장부·재무·우리 탭, 반복·할부·구독, 정산, 지역화폐, 대출, 카드 카탈로그·실적·결제 추천, 세금 층, 캡처/엑셀 가져오기, 안드로이드 알림 읽기(`Fin.route`) + 문자 읽기(direct), E2E 공유, 의견 보내기, 전부 지우기, VinUS 양방향 연동, 진단, 기기 점검 워크플로(`emulator.yml`·`ios-sim.yml`, `tests/*-steps.js`).
- 아직: 쿠폰 지갑, 일요일 편지, 결제대행 알림 둘째 줄 가게 이름 읽기, '나이스정보'·'NICE정보통신' 같은 잘린 이름.

### VinUS 연동 요약
VinUS 설정 › Budger 연결에서 연결 코드 → Budger 설정 › VinUS 연결에 붙여 넣기(또는 `#vinus=코드`, 앱으로 바로 여는 링크는 `?vinus=코드`(v148). 안드로이드 앱이 `https://mybudger.vercel.app` 링크를 받음. `assetlinks.json`은 아직 없어서 앱을 지정한 링크만 바로 열림). Budger→VinUS: 술 가게 결제 확정 시 한 번 물음 → 영수증 찍기(`op=drinks`) → VinUS `POST /api/budger/intake`. VinUS→Budger: `GET /api/budger/purchases` → 카드 내역과 금액 1%·3일로 맞춤. 와인·위스키·증류주만 셀러로, 맥주는 Budger 메모만. 미연결자에겐 술 가게 두 번째 결제 때 한 번만 권함.

### AI 모델 (오너 결정)
- 기본 질문·분류·캡처: `GEMINI_MODEL=gemini-3.8-flash`, 생각 low(오너 "3.8 flash로 다 설정해").
- 카드 찾기: `CARD_MODEL` 기본 `gemini-4-hydrogen`(PR #13, 이벤트를 더 잘 찾음). JSON만 요구하면 검색을 안 해서 2단계(검색해서 메모 → 검색 없이 JSON).
- Vercel env는 production에만 있어 PR 미리보기엔 AI 키가 없음. 미리보기 대상에 키를 넣는 건 오너 허락이 필요.

---

## 7. 비밀값 — 이름과 위치만 (값은 여기에 절대 쓰지 말 것)
| 이름 | 위치 | 용도 |
|---|---|---|
| `GEMINI_API_KEY`, `GEMINI_MODEL`, `GEMINI_THINKING`, `CARD_MODEL`, `GEMINI_ROWS_MODEL` | Vercel env (budger, production만) | AI. 카드 DB 매달 갱신용으로 GitHub Actions secret `GEMINI_API_KEY`도 필요(아직 없음) |
| `LOCAL_OCR_URL`, `LOCAL_VLM_URL` | Vercel env (PR #9, 아직 없음) | 오너 GPU 서버 |
| `FAL_KEY`, `AI_MODEL`, `AI_CAT_MODEL`, `AI_VISION_MODEL` | Vercel env (선택) | fal.ai 경로(지금은 Gemini 직접) |
| `LOCAL_AI_URL`, `LOCAL_AI_KEY`, `LOCAL_AI_MODEL` | Vercel env (선택) | 로컬/대체 모델 |
| `AI_USER_MONTH`, `AI_TOTAL_DAY`, `AI_ORIGINS` | Vercel env | AI 한도·허용 출처 |
| `SUPABASE_URL`, `SUPABASE_ANON_KEY`(publishable) | Vercel env | `/api/config`, 한도 카운트, inbox |
| `CODEF_CLIENT_ID`, `CODEF_CLIENT_SECRET`, `CODEF_PUBLIC_KEY`, `CODEF_MODE` | Vercel env (아직 없음) | CODEF |
| `KAKAO_REST_KEY` | Vercel env (아직 없음) | 장소 |
| `ANDROID_KS_B64`, `ANDROID_KS_PASS` | GitHub Actions secrets | APK/AAB 서명(키 별칭 `budger`) |
| `PLAY_SA_JSON` | GitHub Actions secrets | Play 업로드 서비스 계정 |
| `PLAY_TRACK`, `PLAY_STATUS` | GitHub Actions variables | Play 트랙(기본 alpha)·상태 |
| 서명 키 원본 `.jks` | 오너 PC(백업 필수) | 잃으면 같은 앱으로 업데이트 불가 |
| 로컬 `.env.local` | 오너 PC (`budger` 폴더) | 위 Vercel 값들의 사본 |
| 진단 개인키 `diag-private.jwk.json` | 오너 보관(저장소 금지) | 진단 조각 열기 |

`.gitignore`가 `.env*`, `*.jks`, `*.keystore`, `.vercel`을 막고 있음. 새 비밀값도 같은 방식으로.

---

## 8. 일하는 방식 메모
- 커밋 메시지·화면 문구·문서는 한국어. 커밋 제목에 무엇이 왜 바뀌었는지 + `(vNN)`.
- 작은 변경도 테스트 돌리고, 화면 바뀌면 스크린샷으로 확인.
- 개인 데이터(실제 캡처·알림·문자)는 저장소 밖에서만 다루고, 테스트엔 합성 데이터만.
- 기획 원본 문서는 `docs/specs/`(이 사본이 최신; 원래는 프로젝트 공유 폴더에 있었음). 화면 트리 `04-hierarchy-tree.md`가 단일 기준.
- 자기 PR을 스스로 머지하지 말 것. 합치기 전에 오너에게 확인.
- Playwright로 앱을 볼 때: app.js는 블록 스코프라 `evaluate`에서 `S`·함수에 접근 못 함 → 화면 클릭이나 숨은 `data-act` 버튼으로. 랜딩 건너뛰기 `localStorage ggb.web=1`. 둘러보기 주소 `?try=1&tab=&act=`.
- 기기 점검 워크플로는 배포된 주소를 보므로 머지 뒤에 돌림. 결과는 `emu-results`·`ios-results` 브랜치(`gh api contents?ref=`로 읽기).

---

## 9. 문서·시안 보는 법
- **모아 보기**: `docs/index.html` — 폴더별 썸네일 카드(시안 HTML 화면·그림), 영상과 버저 Lottie는 그 자리에서 움직임. 새 파일을 넣으면: 저장소 루트에서 `python3 -m http.server 8765` → `node docs/tools/make-thumbs.js`(새 HTML 화면 찍기) → `python3 docs/tools/make-index.py`(썸네일 줄이기 + 페이지). 썸네일은 `docs/thumbs/`, Lottie 플레이어는 `docs/tools/vendor/`(MIT).
- **배포 주소**: Vercel이 저장소 루트를 그대로 내보내므로 main에 들어간 뒤엔 https://mybudger.vercel.app/docs/ 에서 바로 열림(로그인 없음, 공개). 머지 전 브랜치는 Vercel 미리보기(오너 Vercel 로그인 필요) 또는 공개 저장소라 `https://raw.githack.com/daewon-yoon/budger/<브랜치>/docs/index.html` 같은 GitHub 파일 미리보기 서비스로도 열 수 있음.
- **로컬**: `python3 -m http.server` 후 `http://localhost:8000/docs/` (파일을 더블클릭해서 열면 일부 시안의 iframe·글꼴이 안 뜸).
- **claude.ai 아티팩트 원본**은 오너 계정에서만 열림. 사본은 `docs/artifacts/`와 `docs/design/v2/`(재설계 모아 보기 = `docs/design/v2/journey-index.html`, 카테고리 재설계 = `docs/design/v2/cats/index.html`).
- 시안의 GIF는 용량 때문에 같은 이름 `.mp4`만 넣었음(README가 `.gif`를 가리키면 `.mp4`를 여세요).
- 넣지 않은 것: 개인 폴더(실제 카드 캡처·진단 개인키·VLM 평가 원본), 반려된 디자인 v1(`design/` 루트 토큰·directions·character), 카드고릴라 원문 수집 파일, 집 카드 표시가 있는 카드 DB 요약.
