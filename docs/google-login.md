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
3. SQL Editor에서 `supabase/google-login.sql` 내용 전체를 붙여 넣고 실행

## 3. 안드로이드 앱
`budger://auth`를 받는 새 빌드가 필요해요(이 PR의 android 변경). main에 들어가면 워크플로가 APK·Play 알파를 만들어요.
옛 앱에서 '구글로 시작하기'를 누르면 "앱을 업데이트해 주세요"가 떠요.

## 어떻게 지키나
- 로그인: Supabase Auth(구글), PKCE. 토큰은 기록과 따로 `localStorage['ggb.auth']`.
- 이어 쓰기 백업(로그인하면 저절로 켜짐, 설정에서 끌 수 있음): 기록 전체(몸 리듬·가족·앱 잠금·문제 보내기 로그 빼고)를 gzip → AES-GCM으로 폰에서 잠가 `ggb_vault`(내 계정 행만, RLS 막고 함수로만)에 올림.
- 여는 열쇠 32바이트는 내 구글 드라이브의 앱 전용 숨은 폴더(appDataFolder)의 `budger-key.json`에만. Budger 서버는 열쇠가 없고, 구글은 암호문이 없음.
- 두 폰이 서로 덮어쓰지 않게: 백업에 폰 id를 남기고, 새 폰이 이어 쓰면 예전 폰은 백업을 멈추고 알려 줌.
- '전부 지우기'는 서버 백업도 지우고 로그아웃.
