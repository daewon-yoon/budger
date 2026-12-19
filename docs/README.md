# docs — 기획·디자인·QA 사본

원래 프로젝트 공유 폴더에만 있던 문서를 인수인계용으로 옮겼어요(2026-12-19). 개인 데이터·실제 카드 캡처·진단 개인키는 넣지 않았어요.
디자인 README가 가리키는 그림·GIF·영상(design/v2 전체, 약 50MB)은 저장소가 아니라 인수인계 zip에 있어요.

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
| P0-specs.md, P1-specs.md, badger-agent-spec.md, research-round1-bets.md | 초기 실행 스펙 |
| catalog/ | 기획 검수 카드 카탈로그(cards.js 원본) |
| eval/ | 결제 추천 평가 세트 생성·oracle |
| stats/ | 또래 비교 공표 수치 |

## design/ — 디자인 README (design/v2/*)
v2-README.md(전체 원칙·깊이 문법·글 대신 그림), app(v3 어두운 앱), motion3(Graphite·아이콘·모션 표), finance(재무 탭), pay(결제 추천 화면), record(기록 시트, pay로 대체), rig(오소리 리그·APK 안내), land(첫 화면 '버저의 탄생'), fonts(SUIT+Bricolage 선택), tax(절세팁), auto-import.md(자동 가져오기).

## qa/
QA-report-v65.md, QA-recheck-v67.md — Playwright 점검 리포트.
