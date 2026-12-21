const A=require('/mnt/project-files/gagyebu/src/advisor.js'),C=require('/mnt/project-files/gagyebu/src/cards.js');
const E=require('./advisor-eval.json');let ok=0,reg=0,bad=[];
for(const c of E.cases){const inp=JSON.parse(JSON.stringify(c.input));inp.cards=inp.cards.map(x=>({...x,card:C.byId(x.cardId)}));
const r=A.advise(inp),b=r.best,e=c.expect;
const got={coupon:b.coupon?.id||null,local:b.local?.accId||null,card:b.card?.accId||null,wallet:b.wallet||null};
const same=got.coupon==e.coupon&&got.local==e.local&&got.card==e.card&&got.wallet==e.wallet;
const tie=!same&&Math.abs(b.score-e.score)<=1;
if(same||tie)ok++;else bad.push([c.id,JSON.stringify(got),b.save,b.score,'| expect',e.coupon,e.local,e.card,e.wallet,e.save,e.score].join(' '));
reg+=Math.max(0,e.save-b.save);}
console.log('match',ok,'/',E.cases.length,'avg regret',(reg/E.cases.length).toFixed(1));bad.forEach(x=>console.log(x));
