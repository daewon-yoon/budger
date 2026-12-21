import sys;sys.path.insert(0,'/home/user/gen');import v2
B='var(--badger)';S='var(--slot)'
def badger(cls,eyes=True):
    e=f'<g class="eyes">{v2.eyes("dot",B,S)}</g>' if eyes else ''
    return (f'<svg class="{cls}" viewBox="-10 20 280 200"><g class="body"><g class="ft l"><rect x="66" y="190" width="34" height="22" rx="11" fill="{B}"/></g><g class="ft r"><rect x="160" y="190" width="34" height="22" rx="11" fill="{B}"/></g>'
            f'<circle cx="62" cy="62" r="18" fill="{B}"/><circle cx="198" cy="62" r="18" fill="{B}"/><path d="{v2.DOME}" fill="{B}"/><path class="slot" d="{v2.STRIPE}" fill="{S}"/><ellipse cx="130" cy="150" rx="11" ry="8" fill="{B}"/>{e}</g></svg>')
# icon set "Budger Line" 24 grid, 1.75 stroke, outline + solid
I={
'ledger':('<rect x="4.5" y="3.5" width="15" height="17" rx="3.5"/><path d="M8.5 8.5h7M8.5 12h7M8.5 15.5h4"/>','<rect x="4.5" y="3.5" width="15" height="17" rx="3.5" fill="currentColor"/><path d="M8.5 8.5h7M8.5 12h7M8.5 15.5h4" stroke="var(--bg)"/>'),
'money':('<path d="M4 19.5h16"/><rect x="5" y="11" width="3.6" height="5.5" rx="1.3"/><rect x="10.2" y="7" width="3.6" height="9.5" rx="1.3"/><rect x="15.4" y="4" width="3.6" height="12.5" rx="1.3"/>','<path d="M4 19.5h16"/><rect x="5" y="11" width="3.6" height="5.5" rx="1.3" fill="currentColor"/><rect x="10.2" y="7" width="3.6" height="9.5" rx="1.3" fill="currentColor"/><rect x="15.4" y="4" width="3.6" height="12.5" rx="1.3" fill="currentColor"/>'),
'us':('<circle cx="9" cy="12" r="5.5"/><circle cx="15" cy="12" r="5.5"/>','<circle cx="9" cy="12" r="5.5" fill="currentColor"/><circle cx="15" cy="12" r="5.5"/>'),
'inbox':('<path d="M3.5 13.5 6 6.5a2 2 0 0 1 1.9-1.3h8.2A2 2 0 0 1 18 6.5l2.5 7v4a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/><path d="M3.5 13.5h4.5l1.2 2h5.6l1.2-2h4.5"/>',''),
'bowl':('<path d="M4 11.5h16a8 8 0 0 1-16 0z"/><path d="M9 8c0-1.6 1.4-1.6 1.4-3.2M13.6 8c0-1.6 1.4-1.6 1.4-3.2"/>',''),
'cup':('<path d="M5.5 9h10v4.5a5 5 0 0 1-10 0z"/><path d="M15.5 10.5h1.2a2.3 2.3 0 0 1 0 4.6h-1.4"/>',''),
'cart':('<path d="M3.5 4.5h2.2l2 10.5h10.1l1.9-7.5H6.6"/><circle cx="9.3" cy="19" r="1.2"/><circle cx="16.3" cy="19" r="1.2"/>',''),
'bus':('<rect x="5" y="3.5" width="14" height="14" rx="3.5"/><path d="M5 11h14M8.5 20.5v-3M15.5 20.5v-3"/><circle cx="8.6" cy="14.3" r=".9" fill="currentColor"/><circle cx="15.4" cy="14.3" r=".9" fill="currentColor"/>',''),
'film':('<rect x="3.5" y="5.5" width="17" height="13" rx="3"/><path d="M3.5 9.5h17M8 5.5l2 4M13 5.5l2 4"/>',''),
'spark':('<path d="M12 3.5c.6 4.4 2.1 5.9 6.5 6.5-4.4.6-5.9 2.1-6.5 6.5-.6-4.4-2.1-5.9-6.5-6.5 4.4-.6 5.9-2.1 6.5-6.5z"/><path d="M18 16.5v3M16.5 18h3"/>',''),
'home':('<path d="M4.5 10.5 12 4l7.5 6.5V18a2 2 0 0 1-2 2h-11a2 2 0 0 1-2-2z"/><path d="M9.5 20v-5h5v5"/>',''),
'card':('<rect x="3.5" y="5.5" width="17" height="13" rx="3"/><path d="M3.5 10h17M7 15h3"/>',''),
'target':('<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4.2"/><circle cx="12" cy="12" r="1" fill="currentColor"/>',''),
'bank':('<path d="M4 9.5 12 5l8 4.5M5.5 10.5v6.5M10 10.5v6.5M14 10.5v6.5M18.5 10.5v6.5M4 19.5h16"/>',''),
'plane':('<path d="M10.5 13.5 4 11l1.6-1.6 7 .6 3.9-3.9a1.9 1.9 0 0 1 2.7 2.7L15.3 12.7l.6 7-1.6 1.6-2.5-6.5"/>',''),
'heart':('<path d="M12 19.5s-7-4.3-7-9.6A3.9 3.9 0 0 1 12 7.6a3.9 3.9 0 0 1 7 2.3c0 5.3-7 9.6-7 9.6z"/>',''),
'plus':('<path d="M12 5.5v13M5.5 12h13"/>',''),
'arrow':('<path d="M5 12h14M13.5 6.5 19 12l-5.5 5.5"/>',''),
'back':('<path d="M15 5.5 8.5 12l6.5 6.5"/>',''),
'del':('<path d="M9.3 5.5h9.2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H9.3a2 2 0 0 1-1.5-.7L3.5 12l4.3-5.8a2 2 0 0 1 1.5-.7z"/><path d="M12 9.5l5 5M17 9.5l-5 5"/>',''),
'link':('<path d="M10 14a4 4 0 0 0 5.7 0l2.8-2.8a4 4 0 0 0-5.7-5.7L11.5 6.8M14 10a4 4 0 0 0-5.7 0l-2.8 2.8a4 4 0 0 0 5.7 5.7l1.3-1.3"/>',''),
'chev':('<path d="M7 9.5l5 5 5-5"/>',''),
}
def ic(n,solid=False,c='i'):
    o,s=I[n];body=s if (solid and s) else o
    return f'<svg class="{c}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">{body}</svg>'
open('icons.json','w').write(__import__('json').dumps(I,ensure_ascii=False))
import json
html=open('tpl.html').read()
for k in ['ledger','money','us','inbox']:
    html=html.replace('{{'+k+'}}',ic(k)).replace('{{'+k+'*}}',ic(k,True))
import re
html=re.sub(r'\{\{([a-z]+)\}\}',lambda m:ic(m.group(1)),html)
html=html.replace('%WALK%',badger('walker')).replace('%DOCK%',badger('dockb')).replace('%MOUTH%',badger('mouthb'))
open('index.html','w').write(html)
# icon sheet
cells=''.join(f'<div class="c">{ic(k)}{ic(k,True) if I[k][1] else ""}<small>{k}</small></div>' for k in I)
open('icons.html','w').write('<!DOCTYPE html><html><head><meta charset="utf-8"><link rel="stylesheet" href="file:///mnt/project-files/gagyebu/src/fonts/pretendard.css"><style>body{margin:0;background:#0b0b0c;color:#f4f4f5;font:600 13px "Pretendard Variable";padding:40px}.g{display:grid;grid-template-columns:repeat(7,150px);gap:14px}.c{background:#151517;border-radius:18px;height:120px;display:grid;grid-auto-flow:column;place-content:center;gap:16px;position:relative;box-shadow:inset 0 1px 0 rgba(255,255,255,.05)}.c small{position:absolute;bottom:10px;left:0;right:0;text-align:center;color:#71717a;font-weight:600}.i{width:28px;height:28px}--bg{}</style></head><body style="--bg:#151517"><div class="g">'+cells+'</div></body></html>')
