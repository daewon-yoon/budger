import sys,math;sys.path.insert(0,'/home/user/gen');import v2
CR='#f4f1ea';BG='#0e0d11'
def badger(level=0.6,k='dot',cls='bd',body=CR,fg=BG):
    sx=0.82+0.3*max(0,level);sy=1.0-0.06*(1-max(0,level))
    t=f'translate(130 212) scale({sx:.3f} {sy:.3f}) translate(-130 -212)'
    return f'<svg viewBox="-20 -10 300 225" class="{cls}"><g transform="{t}">'+v2.feet(body)+v2.head(k,body,fg)+'</g></svg>'
def face(k='dot',cls='bf',body=BG,fg=CR):return f'<svg viewBox="0 30 260 172" class="{cls}">'+v2.head(k,body,fg)+'</svg>'
P={
'bowl':'<path d="M4 11h16a8 8 0 0 1-16 0zM8 8c0-2 2-2 2-4M13 8c0-2 2-2 2-4"/>',
'cup':'<path d="M5 9h11v5a5 5 0 0 1-10 0zM16 10h1.5a2.5 2.5 0 0 1 0 5H16M8 4v2M12 4v2"/>',
'train':'<rect x="6" y="3" width="12" height="13" rx="3"/><path d="M6 10h12M9 20l1.5-4M15 20l-1.5-4"/>',
'cart':'<path d="M3 5h2.5l2 10h10l2-7H7"/><circle cx="9" cy="19" r="1.3"/><circle cx="16" cy="19" r="1.3"/>',
'house':'<path d="M4 11l8-7 8 7M6.5 9.5V20h11V9.5"/>',
'spark':'<path d="M12 4l1.8 4.6L18.5 10l-4.7 1.6L12 16l-1.8-4.4L5.5 10l4.7-1.4z"/>',
'pill':'<rect x="3.5" y="8.5" width="17" height="7" rx="3.5" transform="rotate(-45 12 12)"/><path d="M9.5 9.5l5 5"/>',
'target':'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r=".8"/>',
'card':'<rect x="3" y="6" width="18" height="12" rx="2.5"/><path d="M3 10h18M7 15h3"/>',
'bank':'<path d="M3 9l9-5 9 5M5 10v8M10 10v8M14 10v8M19 10v8M3 20h18"/>',
'list':'<path d="M8 6h12M8 12h12M8 18h12"/><circle cx="4" cy="6" r=".8"/><circle cx="4" cy="12" r=".8"/><circle cx="4" cy="18" r=".8"/>',
'chart':'<path d="M4 20h16M7 16v-5M12 16V6M17 16v-8"/>',
'us':'<circle cx="9" cy="12" r="5.5"/><circle cx="15" cy="12" r="5.5"/>',
'inbox':'<path d="M4 13l2.5-7h11L20 13v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1zM4 13h5l1 2h4l1-2h5"/>',
'chev':'<path d="M9 6l6 6-6 6"/>',
'send':'<path d="M5 12h13M13 7l5 5-5 5"/>',
'cal':'<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M9 3v4M15 3v4"/>',
'rings':'<circle cx="9" cy="13" r="5"/><circle cx="15" cy="13" r="5"/><path d="M15 8l-1-3h2z"/>',
'plane':'<path d="M3 13l18-7-5 14-4-5zM12 15l4-9"/>',
'down':'<path d="M6 9l6 6 6-6"/>',
'del':'<path d="M9 6h11v12H9l-6-6z"/><path d="M12 10l4 4M16 10l-4 4"/>',
}
def ic(n,c='i'):return f'<svg class="{c}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">{P[n]}</svg>'
def tile(n):return f'<span class="tile">{ic(n)}</span>'
def tabbar(cur):
    t=lambda k,n:f'<span class="tb{" on" if k==cur else ""}">{ic(n)}</span>'
    return '<nav class="dock">'+t('led','list')+t('fin','chart')+'<span class="feed">'+face('up','bf')+'</span>'+t('us','us')+t('inb','inbox')+'</nav>'
def strip(today=10,miss=(6,)):
    s='<div class="days">'
    for d in range(1,32):
        c='f' if d<today else ('t' if d==today else 'e')
        if d in miss:c='m'
        s+=f'<i class="{c}"></i>'
    return s+'</div>'
TOP=lambda t:f'<header class="top"><b>{t}</b><span class="mo">12월{ic("down","i sm")}</span><span class="av">나</span></header>'
HERO=('<section class="hero"><div class="hl"><p class="cap">남은 돈</p><p class="big">212<small>만</small></p><p class="spent">쓴 돈 39.6만</p></div>'
 '<span class="chk">'+ic('inbox','i sm')+'2</span>'
 '<div class="track">'+strip(10,(6,))+'<div class="walker" style="left:calc(9/31*100% + 1px)">'+badger(0.72,'happy','bw')+'</div></div></section>')
TX=[('spark','올리브영','뷰티 · 카드','−24,300','●'),('pill','연세약국','병원 · 카드','−14,500','●'),('cup','블루보틀','카페','−6,800','○'),('cart','동네 마트','장보기','−84,300','◐')]
def txl(L):return '<div class="grp">'+''.join(f'<div class="tx">{tile(a)}<div class="tn"><b>{n}</b><small>{m}</small></div><div class="ta"><b>{v}</b><i>{p}</i></div></div>' for a,n,m,v,p in L)+'</div>'
LED=TOP('장부')+HERO+'<p class="sec">오늘</p>'+txl(TX[:2])+'<p class="sec">어제</p>'+txl(TX[2:])+tabbar('led')
# record sheet
cats=[('bowl','식사'),('cup','카페'),('cart','장보기'),('train','교통'),('spark','뷰티'),('pill','병원'),('house','집'),('card','기타')]
keys=['1','2','3','4','5','6','7','8','9','00','0','del']
REC=('<div class="dimbg">'+TOP('장부')+HERO+'</div><section class="rsheet"><div class="mouth">'+face('up','bm',CR,BG)+'</div>'
 '<p class="amt">12,000<small>원</small></p><div class="cats">'+''.join(f'<span class="{"on" if n=="bowl" else ""}">{ic(n)}<small>{l}</small></span>' for n,l in cats)+'</div>'
 '<div class="who"><span class="on">● 나</span><span>◐ 우리</span></div>'
 '<div class="keys">'+''.join(f'<span>{ic("del") if k=="del" else k}</span>' for k in keys)+'</div><div class="go">오소리에게 주기</div></section>')
# finance
nw=[430,438,446,441,452,461,468,474,480,489,494,500]
W,H=300,90;lo,hi=420,505
pts=[(i*W/11,H-(v-lo)/(hi-lo)*H) for i,v in enumerate(nw)]
line='M'+' L'.join(f'{x:.1f} {y:.1f}' for x,y in pts)
area=line+f' L{W} {H+20} L0 {H+20}Z'
CURVE=f'<svg class="crv" viewBox="0 -10 300 120" preserveAspectRatio="none"><defs><linearGradient id="ga" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4f1ea" stop-opacity=".22"/><stop offset="1" stop-color="#f4f1ea" stop-opacity="0"/></linearGradient></defs><path d="{area}" fill="url(#ga)"/><path d="{line}" fill="none" stroke="#f4f1ea" stroke-width="2.2" stroke-linejoin="round"/><circle cx="{pts[-1][0]}" cy="{pts[-1][1]}" r="5" fill="#f4f1ea" stroke="#1a1920" stroke-width="2.5"/></svg>'
def ringp(p,n):
    r=22;c=2*math.pi*r
    return f'<svg class="rg" viewBox="0 0 56 56"><circle cx="28" cy="28" r="{r}" stroke="#2c2b33" stroke-width="6" fill="none"/><circle cx="28" cy="28" r="{r}" stroke="#f4f1ea" stroke-width="6" fill="none" stroke-linecap="round" stroke-dasharray="{c*p:.1f} {c:.1f}" transform="rotate(-90 28 28)"/></svg>'
FIN=(TOP('재무')+'<section class="hero fin"><p class="cap">순자산</p><p class="big">500<small>만</small></p><p class="delta">+70만 · 올해</p>'+CURVE+'</section>'
 '<div class="bento"><div class="bx">'+tile('target')+'<b>제주 여행</b>'+ringp(.41,'')+'<p class="bn">62<small>/150만</small></p></div>'
 '<div class="bx">'+tile('rings')+'<b>결혼기념일</b>'+ringp(.40,'')+'<p class="bn">12<small>/30만</small></p></div>'
 '<div class="bx">'+tile('bank')+'<b>월급통장</b><p class="bn">270<small>만</small></p><div class="mini"><i style="width:68%"></i></div></div>'
 '<div class="bx">'+tile('card')+'<b>신용카드</b><p class="bn">80<small>만</small></p><p class="due">15일 결제</p></div></div>'+tabbar('fin'))
# us
def seesaw(tilt=-6):
    return (f'<svg class="ss" viewBox="0 0 320 150"><g transform="rotate({tilt} 160 92)"><rect x="20" y="86" width="280" height="10" rx="5" fill="#f4f1ea"/>'
      '<circle cx="62" cy="58" r="26" fill="#f4f1ea"/><text x="62" y="65" text-anchor="middle" class="sn" fill="#0e0d11">나</text>'
      '<circle cx="258" cy="62" r="20" fill="none" stroke="#f4f1ea" stroke-width="4"/><text x="258" y="68" text-anchor="middle" class="sn" fill="#f4f1ea">짝</text></g>'
      '<path d="M160 96l20 34h-40z" fill="#f4f1ea"/><rect x="110" y="134" width="100" height="4" rx="2" fill="#2c2b33"/></svg>')
US=(TOP('우리')+'<p class="prom">우리 같이<br>잘 살아보자</p>'
 '<section class="hero us">'+seesaw()+'<div class="srow"><div><p class="cap">맞추려면</p><p class="big sm2">2.7<small>만</small></p></div><span class="sendb">'+ic('send')+'</span></div></section>'
 '<div class="evs"><div class="ev">'+tile('rings')+'<b>D-12</b><small>기념일</small></div><div class="ev">'+tile('plane')+'<b>D-24</b><small>제주</small></div><div class="ev">'+tile('cal')+'<b>D-31</b><small>보험</small></div></div>'+tabbar('us'))
S=[('장부: 오소리가 이번 달 위를 걷는다',LED,'오소리 자리 = 오늘 날짜, 몸 크기 = 남은 돈. 뒤의 칸은 기록된 날, 비어 있는 칸(6일)은 빠진 날. 해바라기 숫자 하나가 받은편지함.'),
   ('기록: 오소리에게 먹이 주기',REC,'가운데 오소리 버튼을 누르면 입을 벌린 시트. 아이콘으로 분류, 숫자 패드. 주면 동전이 줄무늬 구멍으로 쏙, 위 카드의 오소리가 그만큼 홀쭉해짐.'),
   ('재무: 곡선 하나 + 벤토 4칸',FIN,'설명 문장 0. 목표는 고리, 통장은 막대, 카드는 결제일만.'),
   ('우리: 진짜로 기우는 시소',US,'더 낸 쪽으로 판이 기울고, 화살표를 누르면 보내기. 날짜는 D-day 카드 3장.')]
PM={'●':'<svg class="pm" viewBox="0 0 12 12"><circle cx="6" cy="6" r="5" fill="currentColor"/></svg>','○':'<svg class="pm" viewBox="0 0 12 12"><circle cx="6" cy="6" r="4.2" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>','◐':'<svg class="pm" viewBox="0 0 12 12"><circle cx="6" cy="6" r="4.2" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M6 1.8a4.2 4.2 0 0 0 0 8.4z" fill="currentColor"/></svg>'}
for k,v in PM.items():S=[(a,b.replace(k,v),c) for a,b,c in S]
cells=''.join(f'<figure><div class="ph">{h}</div><figcaption>{t}<small>{d}</small></figcaption></figure>' for t,h,d in S)
css=open('style.css').read()
open('index.html','w').write('<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><link rel="stylesheet" href="file:///mnt/project-files/gagyebu/src/fonts/pretendard.css"><style>'+css+'</style></head><body><div class="grid">'+cells+'</div></body></html>')
