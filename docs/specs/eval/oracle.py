import json,re,math,datetime
CAT={c['id']:c for c in json.load(open('catalog.json'))}
PL={'conv':('conv',True),'cafe':('cafe',True),'food':('food',True),'groc':('groc',None),'shop':('shop',False),'fuel':('fuel',False),'deliv':('deliv',False),'health':('health',True)}
BLOCK=re.compile(r'이마트|홈플러스|롯데마트|코스트코|트레이더스|백화점|아울렛|롯데슈퍼|GS더프레시|노브랜드|주유|에너지|칼텍스|S-OIL|에쓰오일|오일뱅크|쿠팡|11번가|G마켓|지마켓|옥션|SSG|온라인|배민|배달의민족|요기요|쿠팡이츠',re.I)
NO_BEN={'loan','save','send','home'}
def rule(card,cat,merch,time,date):
    best=None
    h=int(time.split(':')[0])
    wk=datetime.date.fromisoformat(date).weekday()>=5
    for r in card['b']:
        anyc='*' in r['cats']
        if not anyc and cat not in r['cats']: continue
        if anyc and cat in NO_BEN and not r.get('merch'): continue
        if r.get('merch') and not re.search(r['merch'],merch,re.I): continue
        if r.get('hours'):
            a,b=r['hours']; ok=(a<=h<b) if a<b else (h>=a or h<b)
            if not ok: continue
        if r.get('weekend') and not wk: continue
        if not best or r['rate']>best['rate']: best=r
    return best
def solve(inp):
    cat,plocal=PL[inp['place']]; amt=inp['amt']; m=inp.get('merchant',''); t=inp.get('time','12:00'); d=inp['today']
    acc=plocal
    if m: acc=False if BLOCK.search(m) else (False if plocal is False else True)
    cps=[k for k in inp.get('coupons',[]) if (not k.get('exp') or k['exp']>=d) and (not k.get('min') or amt>=k['min']) and (not k.get('cat') or k['cat'] in ('*',cat,inp['place'])) and (not k.get('merch') or re.search(k['merch'],m,re.I))]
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
            for c in inp['cards']:
                card=CAT[c['cardId']]
                for w in [None]+inp.get('wallets',[]):
                    if w and n>=1: continue
                    merch=' '.join(x for x in [w,m] if x)
                    r=None if c.get('met') is False else rule(card,cat,merch,t,d)
                    disc=rest*r['rate'] if r else 0
                    if r and card['cap']: disc=min(disc,max(0,card['cap']-c.get('earned',0)))
                    disc=math.floor(disc)
                    counted=0 if (disc>0 and 'discounted' in card['excludes']) else rest
                    perf=0;cross=False
                    if card['prev'] and c['spent']<card['prev'] and counted>0:
                        cross=c['spent']+counted>=card['prev']; perf=c.get('nextB',0) if cross else 0
                    unver=card['prev'] is None or (r and card['cap'] is None)
                    risk=round(disc*0.1) if (unver and disc) else 0
                    ded=rest*((0.3 if c.get('debit') else 0.15)-0.15)*0.15 if inp.get('taxOver') else 0
                    ww=0.5 if w else 1
                    plans.append(dict(cp=cp and cp['id'],lo=lo and lo['accId'],card=c['accId'],wallet=w,now=off+ls+disc,score=off+ls*lw+disc*ww+perf+ld+ded-risk,cross=cross,uses=c.get('uses',0),n=n+1))
    plans.sort(key=lambda p:(-p['score'],-int(p['cross']),-p['uses'],p['n']))
    b=plans[0]
    return dict(coupon=b['cp'],local=b['lo'],card=b['card'],wallet=b['wallet'],save=b['now'],score=round(b['score']),runnerUpGap=round(b['score']-next((p['score'] for p in plans[1:] if (p['card'],p['lo'],p['cp'],p['wallet'])!=(b['card'],b['lo'],b['cp'],b['wallet'])),b['score'])))
