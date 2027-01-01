# 구글 로그인 켜기 (한 번만)

앱 코드는 들어가 있고, 아래 세 곳 설정을 마치면 켜져요. 순서대로 하면 10분쯤 걸려요.

## 1. Google Cloud Console
1. https://console.cloud.google.com → 프로젝트 고르기(없으면 'Budger' 새로 만들기)
2. API 및 서비스 › 라이브러리 › **Google Drive API** 사용 설정
3. API 및 서비스 › OAuth 동의 화면(Google 인증 플랫폼)
   - 앱 이름 Budger, 지원 이메일, 대상 **외부**
   - 데이터 액세스 › 범위 추가: `openid`, `email`, `profile`, `.../auth/drive.appdata` (모두 '민감하지 않은 범위'라 구글 검수 없이 됨)
   - 게시 상태를 **프로덕션**으로(테스트 상태면 테스트 사용자만 로그인됨)
4. 클라이언트 › 만들기 › 유형 **웹 애플리케이션**
   - 승인된 리디렉션 URI: `https://hdzlsutiqjznhpdoenbv.supabase.co/auth/v1/callback`
   - 만든 뒤 나오는 **클라이언트 ID**와 **클라이언트 보안 비밀번호**를 복사

## 2. Supabase (프로젝트 budger)
1. Authentication › Sign In / Providers › **Google** 켜기 → 위 클라이언트 ID·보안 비밀번호 붙여 넣고 저장
2. Authentication › URL Configuration
   - Site URL: `https://mybudger.vercel.app`
   - Redirect URLs에 추가: `https://mybudger.vercel.app/**`, `budger://auth` (안드로이드 앱이 바깥 브라우저에서 돌아오는 주소)

3. SQL Editor › 계정 지우기 함수: `supabase/schema.sql` 맨 아래 `ggb_account_delete` 묶음만 붙여 넣고 실행(한 번). 안 넣으면 '계정 지우기'만 안 되고, 눌러도 지워지는 것은 없음

## 3. 안드로이드 앱
`budger://auth`를 받는 새 빌드가 필요해요(이 PR의 android 변경). main에 들어가면 워크플로가 APK·Play 알파를 만들어요.
옛 앱에서 '구글로 시작하기'를 누르면 "앱을 업데이트해 주세요"가 떠요.

## 어떻게 지키나 (같은 계정 = 폰·PC·웹이 같은 장부)
- 로그인은 열쇠를 받으러 다녀오는 것뿐. Supabase Auth(구글, PKCE) 토큰은 기기에 남기지 않고, 계정 표시와 열쇠만 `localStorage['ggb.goog']`.
- 여는 열쇠 32바이트는 내 구글 드라이브의 앱 전용 숨은 폴더(appDataFolder) `budger-key.json`에만. Budger 서버는 열쇠가 없고, 구글은 암호문이 없음.
- 기록은 줄 단위로 기기에서 잠가(gzip → AES-GCM) `ggb_items`에 둠. 자리(hh)는 열쇠에서 만들어 내서 짝꿍도 서버도 누구 것인지 모름. 새 테이블·SQL 없음. 코드 `devsync.js`, 테스트 `tests/devsync.test.js`.
- 보내는 것은 `devsync.js` 맨 위 목록에 적힌 것만. 몸 리듬·가족·성별·소득과 세금 답·사업자등록번호·앱 잠금·버저 대화·영수증 사진·받은함과 VinUS 열쇠는 안 감.
- 둘 다 고쳤으면 나중에 고친 쪽. 처음 이을 때 그 기기에만 있는 기록이 있으면 합칠지 물음.
- 폰이 읽은 카드 알림은 폰에서 버저를 열 때 올라감(앱이 닫혀 있으면 웹 화면이 안 돎).
- '서버 기록 지우기'와 '전부 지우기'는 서버 줄을 지우고 멈춤 표시를 남겨 다른 기기도 멈춤(그 기기 안 기록은 그대로).
