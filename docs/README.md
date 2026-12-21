# docs — 기획·디자인·시안·리뷰

프로젝트 공유 폴더와 claude.ai 아티팩트에만 있던 것을 저장소로 모았어요(처음 2026-12-19, 시안·그림·아티팩트까지 2026-12-21).
**브라우저로 볼 땐 `docs/index.html`(모아 보기)부터.** main에 들어간 뒤엔 https://mybudger.vercel.app/docs/ 에서 열려요.
개인 데이터·실제 카드 캡처·진단 개인키는 넣지 않았어요. 리뷰 화면은 전부 가짜 예시 데이터예요.

| 폴더 | 내용 |
|---|---|
| `index.html`, `thumbs/`, `tools/` | 모아 보기 페이지(썸네일 카드, 영상·Lottie 바로 재생)와 다시 만드는 스크립트(`make-thumbs.js` → `make-index.py`) |
| `design/v2/life/` | 버저 놀이터: 버저 모션·표정을 직접 만져 보는 시안 |
| `specs/` | 기획 스펙(아래 표) |
| `design/v2/` | 디자인 v2 전부: `README.md`(원칙·깊이 문법·글 대신 그림), 토큰, 버저 포즈 SVG, Lottie, 아이콘, 폰트, 화면 시안 HTML·PNG·MP4 |
| `design/v2/redesign/` | **12-19 확정 재설계**: `journey/journey-lite.html`(21단계 여정), `merged-v2.html`(합친 화면), `buzzer/`(버저 버튼), `HANDOFF-dev.md`, A~G 방향 |
| `design/v2/journey-index.html` | 재설계 모아 보기(아티팩트 L8RoLP5W3sUDixYfZkqBrH 사본) |
| `design/v2/cats/` | 대신 낸 돈·카테고리 재설계(아티팩트 VXXip8kdqKJPtGLRfLtEvq 사본) |
| `design/character/` | 버저 캐릭터 넘겨주기 패키지(`BUDGER-CHARACTER.md` 먼저) |
| `artifacts/` | 그 밖의 claude.ai 아티팩트 사본(기획서 v1, 벤치마크, 시장 동향, 화면 트리, 추천 엔진, 레퍼런스 보드, 위계 벤치마크, 서빙 로딩) |
| `review/` | 버전별 화면 리뷰 보드(v78·v86·v107·v118·v119, 기기 점검, 세금, 설정, 구글 로그인) |
| `qa/` | QA 리포트(v65·v67)와 스크린샷 |
| `shots/` | 개발 중 캡처(결제 추천·세금·절세팁, 안드로이드 위젯) |
| `iphone-shortcut.md` | 아이폰 단축어 만드는 법 |

GIF는 용량 때문에 같은 이름의 `.mp4`만 넣었어요. README가 `.gif`를 가리키면 `.mp4`를 여세요.
반려된 디자인 v1(굴·통장·다꾸 테마, 1차 토큰, 옛 캐릭터 안)은 일부러 뺐어요.

## specs/ — 기획
| 파일 | 내용 |
|---|---|
| 00-answer-first-home.md | 답 중심 홈, 욕망 원칙, 완결성 우선 |
| 01-ia-navigation.md | 정보 구조·탭 |
| 02-priority-layers.md | 우선순위 층(모든 백로그 정렬 기준) |
| 03-market-research.md, 07-global-market-trends-2026.md | 시장조사 |
| 04-hierarchy-tree.md / .html | **화면 트리(단일 기준)** |
| 05-trust-feedback.md | 데이터 지키기·의견·월별 반영 |
| 06-brand-voice.md | 브랜드 목소리·금지 문구 |
| 08-pay-advisor.md, 09-advisor-engines.md / .html | 결제 추천(버저 버튼)과 엔진 7개 |
| 10-tax-layer.md, tax/ | 세금 층, 절세팁, 규칙 |
| 11-collection-ai.md | 내역 모으는 방법 비교·규제(CODEF 보류 근거) |
| 12-redesign-review.md | 12-19 재설계에 대한 기획 검토(독·잠금 화면·말 걸기 예산) |
| P0-specs.md, P1-specs.md, badger-agent-spec.md, research-round1-bets.md | 초기 실행 스펙 |
| catalog/ | 기획 검수 카드 카탈로그(cards.js 원본). 카드 혜택 DB 전체는 PR #13의 `data/carddb/` |
| eval/ | 결제 추천 평가 세트 생성·oracle |
| stats/ | 또래 비교 공표 수치 |
