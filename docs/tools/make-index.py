#!/usr/bin/env python3
"""docs/index.html(시안 모아 보기)을 다시 만든다. 사용: python3 docs/tools/make-index.py
docs/ 아래 HTML·그림·영상을 폴더별로 모아 링크한다. .md는 GitHub에서 보이게 링크한다."""
import html, os, re

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
GH = 'https://github.com/daewon-yoon/budger/blob/main/docs/'
PIN = [
    ('design/v2/journey-index.html', '재설계 모아 보기 (여정·합친 화면·A~G)'),
    ('design/v2/redesign/journey/journey-lite.html', '확정 여정 21단계'),
    ('design/v2/redesign/merged-v2.html', '확정 합친 화면 12장'),
    ('design/v2/redesign/buzzer/buzzer.html', '버저 버튼 점검안'),
    ('design/v2/cats/index.html', '대신 낸 돈과 카테고리 다시 설계'),
    ('specs/04-hierarchy-tree.html', '화면 트리'),
    ('specs/09-advisor-engines.html', '버저 추천 엔진'),
]
SKIP_DIRS = {'tools', 'fonts', '__pycache__'}

def title(p):
    try:
        m = re.search(r'<title>(.*?)</title>', open(p, encoding='utf-8', errors='ignore').read(4000), re.S | re.I)
        return html.unescape(m.group(1).strip()) if m and m.group(1).strip() else None
    except OSError:
        return None

groups = {}
for d, ds, fs in os.walk(ROOT):
    ds[:] = sorted(x for x in ds if x not in SKIP_DIRS)
    rel = os.path.relpath(d, ROOT).replace(os.sep, '/')
    if rel == '.':
        continue
    for f in sorted(fs):
        ext = f.rsplit('.', 1)[-1].lower()
        if ext in ('html', 'png', 'mp4', 'gif', 'md', 'svg'):
            groups.setdefault(rel, []).append((f, ext))

def a(href, text, cls=''):
    return f'<a class="{cls}" href="{html.escape(href)}">{html.escape(text)}</a>'

out = ['<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">',
       '<title>Budger 문서·시안 모아 보기</title><link rel="stylesheet" href="design/v2/fonts/fonts.css"><style>',
       'body{margin:0;background:#0b0b0c;color:#f4f4f5;font-family:SUIT,sans-serif;padding:40px;max-width:1100px}',
       "h1{font:800 34px 'Bricolage Grotesque',SUIT;margin:0 0 6px}h2{font-size:17px;margin:34px 0 10px;color:#a1a1aa;font-weight:700}",
       'p{color:#a1a1aa;margin:0 0 24px;line-height:1.6}a{color:#f4f4f5}.pin{display:block;padding:14px 18px;margin:0 0 8px;border-radius:14px;background:#141416;text-decoration:none;font-weight:700}',
       '.pin:hover{background:#1c1c1f}.h{display:inline-block;margin:0 10px 8px 0;padding:6px 10px;border-radius:10px;background:#141416;text-decoration:none;font-size:14px}',
       '.m{display:inline-block;margin:0 10px 6px 0;font-size:13px;color:#a1a1aa}</style></head><body>',
       '<h1>Budger 문서·시안</h1><p>저장소 <code>docs/</code>를 그대로 열어 보는 페이지예요. 시안 HTML은 눌러서 바로 움직여요. '
       '.md 문서는 GitHub에서 열려요. 처음이면 저장소 루트 <a href="https://github.com/daewon-yoon/budger/blob/main/CLAUDE.md">CLAUDE.md</a>부터.</p>',
       '<h2>먼저 볼 것</h2>']
for p, t in PIN:
    if os.path.exists(os.path.join(ROOT, p)):
        out.append(a(p, t, 'pin'))
for g in sorted(groups):
    items = groups[g]
    out.append(f'<h2>{html.escape(g)}/</h2><div>')
    for f, ext in items:
        p = f'{g}/{f}'
        if ext == 'html':
            out.append(a(p, (title(os.path.join(ROOT, p)) or f) + f' · {f}', 'h'))
    for f, ext in items:
        p = f'{g}/{f}'
        if ext == 'md':
            out.append(a(GH + p, f, 'm'))
        elif ext in ('png', 'mp4', 'gif', 'svg'):
            out.append(a(p, f, 'm'))
    out.append('</div>')
out.append('</body></html>')
open(os.path.join(ROOT, 'index.html'), 'w', encoding='utf-8').write('\n'.join(out))
print('docs/index.html', sum(len(v) for v in groups.values()), 'files')
