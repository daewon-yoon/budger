# CLAUDE.md — Budger(버저) 인수인계

이 파일은 이 저장소에서 일하는 Claude(와 사람)가 처음부터 맥락 없이 이어받을 수 있게 쓴 안내서입니다. 2026-12-19 기준, 웹 v81 · 안드로이드 0.30 전후.
**공개 저장소입니다.** 비밀값·키·비밀번호·개인 데이터·실제 카드 캡처는 절대 커밋하지 마세요(아래 '비밀값' 참고).

---

## 1. 제품 한 줄
**Budger(버저)** = budget + badger. 둘이(커플·부부) 또는 혼자 쓰는 무료 가계부 PWA. 마스코트는 잉크색 오소리 '버저'.
캐치프레이즈: **"Spend. Forget. Budger remembers."** — 기록은 자동, 사람은 잊어도 됨.

### 북극성과 사용자(오너) 결정 — 꼭 지킬 것
- **전부 무료.** 요금제·광고·제휴·데이터 판매 없음. AI 비용은 상한으로 묶음(README '월 운영비').
- **기록은 전부 자동**(안드로이드 알림/문자 읽기, 아이폰 단축어, 캡처·파일 가져오기). 사람이 적는 건 예외.
- **시작 화면 = 장부**("기록했어요" 보고). 먼저 묻는 홈·'오늘 써도 되는 돈' 같은 판정은 폐지. 첫 질문은 "내가 쓴 게 다 기록되고 있나"(완결성) → 장부 맨 위 '확인할 거 N건'.
- **탭 구조**: 내 장부 · 내 재무 · 우리(커플만, 솔로는 탭 2개). 설정은 프로필 뒤.
- **버저 버튼 = 결제 추천**: 결제 직전 "여기서 이 돈 뭘로 낼까?"(장소·보유 카드·실적·지역화폐·쿠폰). 숫자 패드는 특색으로 유지(금액 입력 = 질문). 스펙 `docs/specs/08-pay-advisor.md`, 엔진 `09-advisor-engines.md`.
- **쿠폰·혜택이 광고가 되면 안 됨**: 이미 가진 카드·쿠폰·멤버십만 사용. 먼저 행사 권유·제휴·"더 사면" 유도 금지. AI 검색은 "더 찾아줘" 때만, 출처와 함께.
- **세금 층**: 상담이 아니라 "사람들의 절세팁"을 뉴스 카드처럼(`docs/specs/tax/tips-2026.json`). 화면에 '세무사'·'절세전문'·'세금환급'·'기장대행' 단어 금지(세무사법). 면책은 화면 맨 아래 한 번만: "버저는 알려 드리기만 해요. 신고는 홈택스에서." 애매하면 칩 '확인 필요'. IRP·연금 등 금융상품 권유 금지. 금지어 테스트 `tests/compliance.test.js`.
- **프라이버시**: 로컬 우선(기기 localStorage). 공유 항목만 E2E 암호화(AES-GCM)해서 Supabase로. '나만' 항목·몸 리듬(생리/배란)·가족 정보(`S.family`)는 기기 밖으로 절대 안 나감(동기화·AI·진단 모두). 카드는 **상품명만**, 카드번호·계좌번호·비밀번호 저장 금지. AI로 보낸 본문은 설정 › 내 데이터 지키기에 그대로 남김.
- **AI로 보내도 되는 것**: 가게 이름, 캡처 이미지(사용자 결정). 몸 리듬은 금지. 캡처는 폰 안 OCR 먼저 → 화면 총액과 맞으면 AI 안 부름("AI 돈 최대한 안 쓰게").
- **문구 톤**: 나누는 선·판정·순위 금지. 상대는 '배우자' 아니라 '짝꿍'. 캐릭터는 화면에서 '오소리' 아니라 '버저'. '가계부'라는 말도 되도록 안 씀. 글보다 그림(`docs/design/v2-README.md` '글 대신 그림').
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
| `cards.js`, `advisor.js` | 카드 카탈로그(기획 검수본) / 결제 추천 엔진(E3, 기기 안) |
| `tax.js`, `biz.js`, `gift.js`, `tips.js`, `tax/rules-2026.json` | 세금 추정·사업자·증여 계산·절세팁 |
| `vinus.js` | VinUS(와인 셀러 앱) 술 구매 연동 |
| `mascot.js`, `badger-rig.js`, `mascot/`, `lottie/` | 버저 캐릭터 리그·포즈 |
| `sw.js` | 서비스 워커. **배포 때마다 `V = 'budger-vNN'` 올리기**(설정 맨 아래 버전 표시·새 버전 띠가 이걸 봄) |
| `changelog.json` | 월별 '반영된 의견'(README '의견과 월별 반영') |
| `config.js` | 공개 설정만(aiOrigin, shortcutUrl, captureUrl, vinusOrigin). 키 없음 — 클라이언트 Supabase 키는 `/api/config`로 받음 |
| `api/badger.js` | AI 함수: 질문·`op=cat`(가게 분류)·`op=vision`(캡처)·`op=cardid`(카드 앞면)·`op=drinks`(술 영수증). Gemini 직접 호출(`GEMINI_API_KEY`) 또는 fal.ai |
| `api/inbox.js` | 조용한 받기: 아이폰 단축어·진단 조각. `op=key/put/take`(테이블 `ggb_drop_keys`, `ggb_drops`, 7일 보관) |
| `api/codef.js` | CODEF 카드/은행 연결(키 없으면 꺼짐, **보류 중**) |
| `api/place.js` | 카카오 장소 검색(`KAKAO_REST_KEY` 없으면 꺼짐) |
| `api/config.js` | 클라이언트에 Supabase URL·publishable 키 전달 |
| `supabase/schema.sql` | 테이블 전부 `ggb_` 접두사: items, ai_usage, feedback, feedback_likes, drop_keys, drops |
| `android/` | 웹앱을 감싼 래퍼(`MainActivity` → https://mybudger.vercel.app/), `NotiListener`(알림 읽기), `SmsIn`(문자), `Fin.java`(폰 안 결제 판별 규칙 `Fin.route`), `Inbox` |
| `tests/` | 아래 '테스트' |
| `docs/` | 기획 스펙·디자인 README·QA 리포트 사본(이 PR에서 추가). 목록은 `docs/README.md` |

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
node tests/gift.test.js
node tests/compliance.test.js        # 금지어('세무사' 등)
node tests/vinus.test.js
node tests/cat-eval.js               # 분류 평가(합성)
node tests/noti-eval/run.js          # 알림 판별 평가(합성 569 + holdout)
```
- 안드로이드 `Fin.java` 규칙 테스트: `tests/android/FinTest.java`, `tests/noti-eval/Eval.java`.
- 화면 점검: 정적 서버로 띄워 Playwright(예: `npx http-server .` 후 모바일 뷰포트). 클라우드 세션에서는 mybudger.vercel.app·supabase가 막힐 수 있어 로컬로 띄워 봄.
- 평가 데이터는 전부 **합성**. 실제 카드 캡처·알림은 저장소에 넣지 않음.

---

## 5. 디자인 시스템(요약 — 자세히는 `docs/design/`)
- 오너 GUI 철학: **심플 이즈 베스트 / 여백 / 과감**(화면당 큰 한 수). 기본값 같은 안전한 디자인 금지. Emil Kowalski·Impeccable 수준.
- **Graphite 테마**(어두운 바탕 기본): `#0b0b0c / #141416 / #1c1c1f`, 글자 `#f4f4f5`. 보라·크림·그라디언트·노란 채움 금지. 포인트 해바라기 `#ffc21a`(밝은 바탕 글자 `#b88200`)는 아주 가끔 **글자에만**. 경고색은 주황 하나.
- **글꼴**: 본문 SUIT, 숫자·금액·로고 Bricolage Grotesque. `fonts/budger.css` 자체 호스팅. Pretendard 쓰지 않음("AI스러움").
- **아이콘**: Budger Line(1.75 선, 탭 꺼짐=외곽선/켜짐=채움). 흰 주 버튼 r18 h54.
- **버저 캐릭터**: 잉크 검정 한 덩어리 + 이마 흰 줄무늬 하나 + 점 눈 둘. 소품 없음(예외: VinUS 서빙 클립). 사람은 색 대신 모양(●나 ○너 ◐우리). 저금통은 '통통해지기'(scaleX 0.82~1.12). 버저는 상시 입력창이 아니라 소환(누르기·당기기)과 기웃거리기(할 말 있을 때만, 하루 1회).
- 캐릭터 전체 패키지(SVG 포즈 12, Lottie 6, 리그 코드, 아이콘, 참고 GIF): 인수인계 zip의 `budger-character/` (`BUDGER-CHARACTER.md`).
- 반려된 것(쓰지 말 것): 핑크·블루, 굴·통장·다꾸 테마, 모찌·식빵·콩·벌꿀 오소리, 흰 바탕 종이 방향, 벤 다이어그램, design v1 토큰.

---

## 6. 현재 상태와 남은 일 (2026-12-19)
### 진행 중 / 오너 손이 필요한 것
1. **Play 문자 권한(SMS) 신고** — Play용 빌드엔 문자 권한 없음. 오너가 `sms_bundle=true` 번들을 콘솔에 올려 '민감한 권한' 신고서(용도: 문자 기반 자금 관리) 승인을 받으면, `android/app/src/play/AndroidManifest.xml`(권한 제거용 오버레이)을 지워 play에도 문자 권한을 넣으면 됨.
2. **진단 켜기** — 오너 폰에서 '문제 보내기'를 켜 달라고 요청한 상태. 들어오면 `diag-pull` 로그 → 개인키로 열어 실제 알림/문자 인식 실패를 고침(실기기 데이터가 최우선 개선 재료).
3. **외화 결제(v80)** — 'USD 2,000.00'을 2,000원으로 읽던 버그 수정: `findFx`, ECB 기준 환율(api.frankfurter.dev, 하루 1번)로 '약' 원화, confidence 0.6 → 확인할 거, 메모 "USD … · 약 …원 기준(청구 때 확정)". 옛 잘못된 기록은 load 때 재계산(`S.fxFixV`). **실기기 검증 필요**, 청구 확정액과 맞추기는 아직.
4. **CODEF 보류** — `api/codef.js` 구현돼 있으나 키 없음. 2027-02-20부터 스크래핑 사전협의 의무 등 규제(`docs/specs/11-collection-ai.md`) + 마이데이터 허가 이슈로 보류. 지인 확대 전 법률 확인.
5. **카카오 장소 키** — `/api/place`는 `KAKAO_REST_KEY` 필요(오너 승인 전). AI 검색(E4, `ADVISOR_*` env)도 승인 전.
6. **아이폰 단축어** — `docs/iphone-shortcut.md`. 오너가 아이폰에서 한 번 만들어 iCloud 링크 2개를 `config.js`의 `shortcutUrl`, `captureUrl`에 넣어야 '받기' 버튼이 켜짐.
7. **Play 서비스 계정 키 교체** — 키가 채팅에 노출된 적 있음 → 새 키 발급 후 `PLAY_SA_JSON` 갱신, 옛 키 삭제 권장.
8. **VinUS 배포 주의** — VinUS(비공개 저장소 `daewon-yoon/vinus`, https://vinus-opal.vercel.app)는 오너 PC에서 Vercel CLI로 배포하고, PC `main`에 GitHub에 없는 커밋이 있을 수 있음. 2026-12-19 배포는 그 커밋과 `origin/main`을 합친 PC 로컬 브랜치 `deploy/budger-2026-12-19`에서 함. **PC main에서 다시 배포하기 전에 이 브랜치나 origin/main을 합치지 않으면 Budger 연결이 운영에서 빠짐.**

### 기능 상태 요약
- 됨: 장부·재무·우리 탭, 확인할 거(받은편지함), 반복·할부·구독, 정산, 지역화폐, 대출, 카드 카탈로그·실적·결제 추천·결제 직후 비교, 세금 층·절세팁·증여 계산, 캡처/엑셀 가져오기, 안드로이드 알림 읽기(모든 앱 알림 → `Fin.route` 점수로 결제/애매/버림, 애매는 확인할 거) + 문자 읽기(direct, 92일 소급), 알림 점검 화면, 앱 안 업데이트 안내, E2E 공유, 의견 보내기, 전부 지우기, VinUS 양방향 연동, 진단.
- 미병합 브랜치: `claude/noti-learn`(알림 형식 학습 루프), `stats-preview`, `stats-v45`.
- 실기기 미검증: 문자 읽기, 외화, 폴더블 접힌 화면, 실제 카드사 캡처 다양성.
- 아직: 쿠폰 지갑 UI(`S.coupons`), 간편결제 지갑 목록(`S.wallets`), 위치 1회, 같은 달 '쓴 돈' 숫자가 화면마다 다른 문제(이름표 붙일지 결정 대기).

### VinUS 연동 요약
VinUS 설정 › Budger 연결에서 연결 코드 → Budger 설정 › VinUS 연결에 붙여 넣기(또는 `#vinus=코드`). Budger→VinUS: 술 가게 결제 확정 시 한 번 물음 → 영수증 찍기(`op=drinks`) → VinUS `POST /api/budger/intake` → VinUS `budger_inbox`. VinUS→Budger: `GET /api/budger/purchases` → 카드 내역과 금액 1%·3일로 맞추거나 확인할 거로. 와인·위스키·증류주만 셀러로, 맥주는 Budger 메모만. (budger PR #1·#2, vinus PR #1 머지됨.)

---

## 7. 비밀값 — 이름과 위치만 (값은 여기에 절대 쓰지 말 것)
| 이름 | 위치 | 용도 |
|---|---|---|
| `GEMINI_API_KEY`, `GEMINI_MODEL`, `GEMINI_THINKING` | Vercel env (budger) | AI |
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
