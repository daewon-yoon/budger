# 기획팀 독립 계산기 v2 — 검수 카탈로그(specs/catalog/cards-verified-2026-12.json) 기준. advisor.js 코드를 보지 않고 스펙 08 v2 4절 + 카탈로그 스키마로 계산.
import json,re,math,datetime,os
H=os.path.dirname(os.path.abspath(__file__))
V=json.load(open(os.path.join(H,'../catalog/cards-verified-2026-12.json')))['cards']
CAT={}
for c in V:
    c=json.loads(json.dumps(c))
    if c['id']=='samsung-idselectall':
        for k,ch in [(k,v) for k,v in c['choice'].items() if k in ('life','online')]:
            d=json.loads(json.dumps(c)); d['id']='samsung-idselectall-'+k
            d['b']=[dict(key='choice',cats=ch['cats'],rate=ch['rate'],minPrev=400000,capByTier=c['choice']['capByTier'])]+d['b']
            CAT[d['id']]=d
        continue
    if c.get('verified') is False:
        # 원본 조건 미확인 카드: 개발 카탈로그의 임시 값 + '카드사 확인'(위험 10%)
        if c['id']=='hyundai-alphabet-s': c['b']=[dict(cats=['shop','groc'],rate=0.1),dict(cats=['cafe','conv'],rate=0.05),dict(cats=['trans'],merch='버스|지하철|티머니|교통',rate=0.05)]; c['tiers']=None; c['cap']=None
        if c['id']=='hana-moving-allday': c['b']=[dict(cats=['shop','deliv'],rate=0.02),dict(cats=['trans'],rate=0.03)]; c['tiers']=None; c['cap']=50000
        c['excludes']=['giftcard','loan']
    c['b']=[r for r in c.get('b',[]) if 'rate' in r and not r.get('overseas')]
    CAT[c['id']]=c
# 한도 묶음 키: 굿데이 생활(음식·커피·편의점)+약국, Mr.Life Night+주말 마트
def gkey(card,r):
    if card['id']=='kb-goodday' and set(r['cats'])&{'food','cafe','conv','health'} and r.get('minPrev')==600000: return 'life'
    if r.get('shareCapWith'): return r['shareCapWith']
    return r.get('key') or 'b%d'%card['b'].index(r)
def stale(card,d): return (datetime.date.fromisoformat(d)-datetime.date.fromisoformat(card['asOf'])).days>180
ONLINE={'shop','deliv','subs'}; NO_BEN={'loan','save','send','home'}
PL={'conv':('conv',True),'cafe':('cafe',True),'food':('food',True),'groc':('groc',None),'shop':('shop',False),'fuel':('fuel',False),'deliv':('deliv',False),'health':('health',True)}
BLOCK=re.compile(r'이마트|홈플러스|롯데마트|코스트코|트레이더스|백화점|아울렛|롯데슈퍼|GS더프레시|노브랜드|주유|에너지|칼텍스|S-OIL|에쓰오일|오일뱅크|쿠팡|11번가|G마켓|지마켓|옥션|SSG|온라인|배민|배달의민족|요기요|쿠팡이츠',re.I)
def tier(card,prev):
    if not card.get('tiers'): return None
    i=-1
    for k,t in enumerate(card['tiers']):
        if prev>=t['prev']: i=k
    return i
def disc(card,c,cat,amt,merch,time,date):
    """(할인, 미확인 한도?)"""
    ti=tier(card,c.get('prevSpent',0))
    if ti==-1: return 0,False
    h=int(time.split(':')[0]); wk=datetime.date.fromisoformat(date).weekday()>=5
    best=(0,False)
    for r in card['b']:
        anyc='*' in r['cats']
        if not anyc and cat not in r['cats']: continue
        if anyc and cat in NO_BEN and not r.get('merch'): continue
        if r.get('merch') and not re.search(r['merch'],merch,re.I): continue
        if r.get('online') and cat not in ONLINE: continue
        if r.get('merchTrans') and cat=='trans' and not re.search(r['merchTrans'],merch,re.I): continue
        if r.get('hours'):
            a,b=r['hours']
            if not ((a<=h<b) if a<b else (h>=a or h<b)): continue
        if r.get('weekend') and not wk: continue
        if r.get('minAmt') and amt<r['minAmt']: continue
        if r.get('minPrev') and c.get('prevSpent',0)<r['minPrev']: continue
        g=gkey(card,r)
        if r.get('maxPerMonth') and c.get('cnt',{}).get(r.get('key',g),0)>=r['maxPerMonth']: continue
        d=min(amt,r.get('perTxBase') or amt)*r['rate']
        if r.get('perTxCap'): d=min(d,r['perTxCap'])
        unk=False
        cbt=r.get('capByTier') or next((x.get('capByTier') for x in card['b'] if gkey(card,x)==g and x.get('capByTier')),None)
        t=max(0,ti if ti is not None else 0)
        if cbt is not None:
            cap=cbt[t]
            if cap is None: unk=True
            else: d=min(d,max(0,cap-c.get('used',{}).get(g,0)))
        tc=card['tiers'][t]['cap'] if card.get('tiers') else card.get('cap')
        if tc: d=min(d,max(0,tc-c.get('total',c.get('earned',0))))
        elif tc is None and cbt is None: unk=True
        d=math.floor(d)
        if d>best[0]: best=(d,unk)
    return best
def solve(inp):
    cat,plocal=PL[inp['place']]; amt=inp['amt']; m=inp.get('merchant',''); t=inp.get('time','12:00'); d=inp['today']
    acc=plocal
    if m: acc=False if BLOCK.search(m) else (False if plocal is False else True)
    cps=[k for k in inp.get('coupons',[]) if (not k.get('exp') or k['exp']>=d) and (not k.get('min') or amt>=k['min']) and (not k.get('cat') or k['cat'] in ('*',cat,inp['place'])) and (not k.get('merch') or re.search(k['merch'],m,re.I))]
    cards=[c for c in inp['cards'] if not stale(CAT[c['cardId']],d)]
    plans=[]
    for cp in [None]+cps:
        off=min(amt,cp.get('off') or math.floor(amt*cp.get('rate',0))) if cp else 0
        r0=amt-off
        for lo in [None]+([l for l in inp.get('locals',[]) if l['bal']>0] if acc is not False else []):
            lp=min(lo['bal'],r0) if lo else 0; rest=r0-lp; n=(1 if cp else 0)+(1 if lo else 0)
            ls=math.floor(lp*lo['rate']/100/(1+lo['rate']/100)) if lo else 0
            lw=0.5 if (lo and acc is None) else 1
            ld=lp*0.15*0.15 if (lo and inp.get('taxOver')) else 0
            if rest<=0:
                plans.append(dict(cp=cp and cp['id'],lo=lo and lo['accId'],card=None,wallet=None,now=off+ls,score=off+ls*lw+ld,cross=False,uses=0,n=n)); continue
            if n>=2: continue
            for c in cards:
                card=CAT[c['cardId']]
                for w in [None]+inp.get('wallets',[]):
                    if w and n>=1: continue
                    merch=' '.join(x for x in [w,m] if x)
                    dd,unk=(0,False) if c.get('met') is False else disc(card,c,cat,rest,merch,t,d)
                    counted=0 if (dd>0 and 'discounted' in card.get('excludes',[])) else rest
                    target=next((x['prev'] for x in (card.get('tiers') or []) if x['prev']>c.get('spent',0)),0)
                    perf=0;cross=False
                    if target and counted>0:
                        cross=c.get('spent',0)+counted>=target; perf=c.get('nextB',0) if cross else 0
                    unver=card.get('verified') is False or not card.get('tiers') or (dd>0 and unk)
                    risk=round(dd*0.1) if (unver and dd) else 0
                    ded=rest*((0.3 if c.get('debit') else 0.15)-0.15)*0.15 if inp.get('taxOver') else 0
                    ww=0.5 if w else 1
                    plans.append(dict(cp=cp and cp['id'],lo=lo and lo['accId'],card=c['accId'],wallet=w,now=off+ls+dd,score=off+ls*lw+dd*ww+perf+ld+ded-risk,cross=cross,uses=c.get('uses',0),n=n+1))
    plans.sort(key=lambda p:(-p['score'],-int(p['cross']),-p['uses'],p['n']))
    b=plans[0]
    ru=next((p['score'] for p in plans[1:] if (p['card'],p['lo'],p['cp'],p['wallet'])!=(b['card'],b['lo'],b['cp'],b['wallet'])),b['score'])
    return dict(coupon=b['cp'],local=b['lo'],card=b['card'],wallet=b['wallet'],save=b['now'],score=round(b['score']),runnerUpGap=round(b['score']-ru),excludedStale=[c['accId'] for c in inp['cards'] if stale(CAT[c['cardId']],d)])
