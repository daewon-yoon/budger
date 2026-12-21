# Budger 글꼴 (12-12 사용자 확정: B)
- **본문·한글 전부**: SUIT Variable (`SUIT-Variable.woff2`, 100–900)
- **영문 한 줄, 큰 숫자, 금액, 로고**: Bricolage Grotesque 600/800. 한글은 자동으로 SUIT로 넘어가요: `font-family:"Bricolage Grotesque","SUIT",sans-serif`
- 금액에는 항상 `font-variant-numeric:tabular-nums`을 줘요(자릿수 정렬).
- 크기와 굵기
  - 첫 화면 한 줄: 모바일 24–27px / 데스크톱 76px, 800, 자간 −.03 ~ −.04em
  - 히어로 숫자(남은 돈): 54px 800, 자간 −.03em, 단위 '만'은 24px SUIT 600 t2
  - 리스트 금액: 15px Bricolage 600
  - 본문: SUIT 15px 500, 보조 13px 600
- Pretendard는 빼요. 모두 OFL이고 파일은 이 폴더에, `@font-face`는 fonts.css에 있어요. 서비스에서는 자체 호스팅해요(CDN 금지, 외부 요청 없음).
