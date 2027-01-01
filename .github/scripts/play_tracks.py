# Play 트랙 상태 보기 (+ 선택: 최신 빌드를 내부 테스트에도 올림). 비밀값은 env PLAY_SA_JSON에서만, 출력하지 않음
import json, os, sys
from google.oauth2 import service_account
from google.auth.transport.requests import AuthorizedSession
PKG = 'io.github.daewonyoon.budger'
cred = service_account.Credentials.from_service_account_info(json.loads(os.environ['PLAY_SA_JSON']), scopes=['https://www.googleapis.com/auth/androidpublisher'])
s = AuthorizedSession(cred)
B = f'https://androidpublisher.googleapis.com/androidpublisher/v3/applications/{PKG}/edits'
e = s.post(B).json()['id']
tracks = s.get(f'{B}/{e}/tracks').json().get('tracks', [])
for t in tracks:
    for r in t.get('releases', []):
        print(t['track'], r.get('name'), r.get('versionCodes'), r.get('status'), r.get('userFraction', ''))
# status의 'completed'는 '전부에게 내보내기로 함'일 뿐이라 검토 중이어도 completed. 실제로 받을 수 있는지는 releaseLifecycleState가 말해 줌
for t in ('internal', 'alpha'):
    r = s.get(f'https://androidpublisher.googleapis.com/androidpublisher/v3/applications/{PKG}/tracks/{t}/releases')
    if not r.ok or not r.text.strip(): print('lifecycle', t, r.status_code, r.text[:200].replace('\n', ' ')); continue
    for x in r.json().get('releases', []):
        print('lifecycle', t, x.get('releaseName'), [a.get('versionCode') for a in x.get('activeArtifacts', [])], x.get('releaseLifecycleState'))
for t in ('internal', 'alpha'):
    r = s.get(f'{B}/{e}/testers/{t}')
    print('testers', t, 'groups:', len((r.json() or {}).get('googleGroups', [])) if r.ok else r.status_code)
mode = os.environ.get('MODE', '')
if mode == 'copy':
    alpha = next((t for t in tracks if t['track'] == 'alpha'), None)
    top = max(alpha['releases'], key=lambda r: max(map(int, r.get('versionCodes', ['0'])))) if alpha else None
    if top:
        body = {'track': 'internal', 'releases': [{'versionCodes': top['versionCodes'], 'status': 'completed', 'name': top.get('name')}]}
        why = lambda r: '' if r.ok else ((r.json().get('error') or {}).get('message', '') if r.text.strip().startswith('{') else r.text[:200])
        r = s.put(f'{B}/{e}/tracks/internal', json=body); print('copy to internal', top['versionCodes'], r.status_code, why(r))
        if not r.ok: sys.exit(1) # 조용히 넘어가지 않게: 실패하면 워크플로도 실패로 보임
        c = s.post(f'{B}/{e}:commit'); print('commit', c.status_code, why(c)); sys.exit(0 if c.ok else 1)
s.delete(f'{B}/{e}')
