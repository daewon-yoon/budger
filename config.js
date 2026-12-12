/* Supabase 연결 정보. 비워 두면 서버 없이 '꾸러미 코드'로 주고받는다.
   anon 키는 공개용 키라 앱에 들어가도 괜찮다 (테이블은 막혀 있고 암호문만 오간다). */
window.GGB_CONFIG = {
  supabaseUrl: '',
  supabaseAnonKey: '',
  // 오소리 AI(fal.ai) 서버 함수. 키는 서버 env FAL_KEY에만. Vercel에 올린 뒤 aiOrigin에 그 주소를 넣으면 GitHub Pages에서도 켜진다.
  aiOrigin: 'https://mybudger.vercel.app',
  // 아이폰 단축어 'Budger 기록' iCloud 링크 (https://www.icloud.com/shortcuts/...). 비우면 직접 만드는 안내만 보여 줘요.
  shortcutUrl: '',   // 'Budger 기록' 단축어 iCloud 링크 (docs/iphone-shortcut.md 1)
  captureUrl: '',    // 'Budger 캡처' 단축어 iCloud 링크 (docs/iphone-shortcut.md 2)
  // VinUS(와인 셀러 앱) 주소. 설정 › VinUS 연결에서 코드를 넣으면 술 산 건을 주고받아요 (vinus.js)
  vinusOrigin: 'https://vinus-opal.vercel.app',
  get aiUrl() { return /\.vercel\.app$/.test(location.hostname) ? '/api/badger' : this.aiOrigin ? this.aiOrigin.replace(/\/$/, '') + '/api/badger' : ''; },
};
