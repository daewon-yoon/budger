/* 오소리 리그 + 모션 12종 (디자인 design/v2/rig/rig.js 그대로, 전역 오염 막으려고 BRig로 감쌈) */
window.BRig = (() => {
const DOME="M10 200 C10 104 60 44 130 44 C200 44 250 104 250 200Z",STRIPE="M130 44 C142 44 148 60 148 84 L146 132 C146 146 140 156 130 156 C120 156 114 146 114 132 L112 84 C112 60 118 44 130 44Z";
const K='#0b0b0c',Wh='#f4f4f5';
function badgerSVG(id,{sticker=false,vb="-70 -200 400 440"}={}){
 const sil=`<circle cx="62" cy="62" r="18"/><circle cx="198" cy="62" r="18"/><path d="${DOME}"/><rect x="66" y="180" width="34" height="32" rx="11"/><rect x="160" y="180" width="34" height="32" rx="11"/>`;
 // 스티커(어두운 바탕)면 잔상은 흰색·옅게, 필터 그룹 밖에 (외곽선이 붙어 회색 판이 되지 않게)
 const gh=(sticker?[.22,.12,.06]:[.32,.18,.09]).map(o=>`<g class="gh" opacity="0" fill="${sticker?Wh:K}" data-o="${o}">${sil}</g>`).join('');
 return `<svg viewBox="${vb}" class="bsvg" id="${id}" overflow="visible" aria-hidden="true" focusable="false">
 <defs><filter id="st-${id}" x="-30%" y="-30%" width="160%" height="160%"><feMorphology in="SourceAlpha" operator="dilate" radius="11" result="d"/><feFlood flood-color="${Wh}"/><feComposite in2="d" operator="in" result="o"/><feMerge><feMergeNode in="o"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
 <ellipse class="shadow" cx="130" cy="216" rx="96" ry="9" fill="${K}" opacity=".14"/>
 <g class="dust" fill="#c4c4c8">${[[40,206],[220,206],[10,196],[250,196],[90,212],[170,212]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="9" opacity="0"/>`).join('')}</g>
 <g class="lines" stroke="${K}" stroke-width="6" stroke-linecap="round" opacity="0"><path d="M70 230v40M130 236v56M190 230v40"/></g>
 ${sticker?gh:''}<g ${sticker?`filter="url(#st-${id})"`:''}>${sticker?'':gh}
 <g class="rig">
  <g class="ftL"><rect x="66" y="190" width="34" height="22" rx="11" fill="${K}"/></g><g class="ftR"><rect x="160" y="190" width="34" height="22" rx="11" fill="${K}"/></g>
  <g class="head">
   <g class="earL"><circle cx="62" cy="62" r="18" fill="${K}"/></g><g class="earR"><circle cx="198" cy="62" r="18" fill="${K}"/></g>
   <g class="chL" style="transform:scale(0)"><circle cx="34" cy="172" r="34" fill="${K}"/></g><g class="chR" style="transform:scale(0)"><circle cx="226" cy="172" r="34" fill="${K}"/></g>
   <path d="${DOME}" fill="${K}"/><path class="stripe" d="${STRIPE}" fill="${Wh}"/><ellipse cx="130" cy="150" rx="11" ry="8" fill="${K}"/>
   <g class="eyes">
    <g class="e eo"><circle cx="96" cy="118" r="7" fill="${Wh}"/><circle cx="164" cy="118" r="7" fill="${Wh}"/></g>
    <g class="e eh" opacity="0"><path d="M88 121q8-10 16 0M156 121q8-10 16 0" stroke="${Wh}" stroke-width="5" fill="none" stroke-linecap="round"/></g>
    <g class="e ec" opacity="0"><path d="M88 121q8 6 16 0M156 121q8 6 16 0" stroke="${Wh}" stroke-width="5" fill="none" stroke-linecap="round"/></g>
    <g class="e ef" opacity="0"><path d="M88 119h16M156 119h16" stroke="${Wh}" stroke-width="5" stroke-linecap="round"/></g>
    <g class="e ex" opacity="0"><path d="M89 112l14 12M103 112l-14 12M157 112l14 12M171 112l-14 12" stroke="${Wh}" stroke-width="5" stroke-linecap="round"/></g>
   </g>
  </g>
 </g></g>
 <g class="fx" font-family="SUIT,sans-serif" font-weight="800" fill="${K}">
  <text class="z z1" x="220" y="40" font-size="40" opacity="0">z</text><text class="z z2" x="250" y="10" font-size="30" opacity="0">z</text><text class="z z3" x="274" y="-14" font-size="22" opacity="0">z</text>
  <path class="sweat" d="M238 40c10 14 14 22 14 28a14 14 0 0 1-28 0c0-6 4-14 14-28z" fill="#9ad0ff" opacity="0"/>
  <g class="spark" opacity="0" stroke="${K}" stroke-width="6" stroke-linecap="round"><path d="M-10 60l-22-12M-14 100h-26M270 60l22-12M274 100h26"/></g>
  <g class="coin" opacity="0"><circle cx="130" cy="-60" r="22" fill="#e4e4e7" stroke="${K}" stroke-width="5"/><path d="M130 -72v24" stroke="${K}" stroke-width="5" stroke-linecap="round"/></g>
 </g></svg>`}
const EO='cubic-bezier(.23,1,.32,1)',SP='linear(0,.009,.035 2.1%,.141,.281 6.7%,.723 12.9%,.938 16.7%,1.017,1.077 22.4%,1.095,1.1 26.5%,1.094,1.077 31.6%,1.019 40%,.996 47.2%,.99 55.2%,1.001 71.3%,1)';
const sl=ms=>new Promise(r=>setTimeout(r,ms));
function B(root){const q=s=>root.querySelector(s),qa=s=>[...root.querySelectorAll(s)];
 const o={root,rig:q('.rig'),head:q('.head'),earL:q('.earL'),earR:q('.earR'),eyes:q('.eyes'),chL:q('.chL'),chR:q('.chR'),stripe:q('.stripe'),shadow:q('.shadow'),dust:qa('.dust circle'),lines:q('.lines'),gh:qa('.gh'),fx:q('.fx'),coin:q('.coin'),spark:q('.spark'),sweat:q('.sweat'),z:qa('.z'),ftL:q('.ftL'),ftR:q('.ftR')};
 const org=(el,x,y)=>{el.style.transformOrigin=`${x}px ${y}px`};
 org(o.rig,130,212);org(o.head,130,205);org(o.earL,62,78);org(o.earR,198,78);org(o.eyes,130,118);org(o.chL,60,172);org(o.chR,200,172);org(o.shadow,130,216);o.gh.forEach(g=>org(g,130,212));org(o.ftL,83,212);org(o.ftR,177,212);
 o.chL.style.transform=o.chR.style.transform='scale(0)';
 o.a=(el,kf,d,e=EO,extra={})=>el.animate(kf,{duration:d,easing:e,fill:'forwards',...extra}).finished;
 o.face=(k)=>{root.querySelectorAll('.e').forEach(e=>e.setAttribute('opacity',e.classList.contains(k)?1:0))};
 return o}
// ---------- clips ----------
const C={
async idle(b){b.a(b.rig,[{transform:'scale(1,1)'},{transform:'scale(1.025,.975)'},{transform:'scale(1,1)'}],1800,'ease-in-out');
 await sl(600);await b.a(b.eyes,[{transform:'scaleY(1)'},{transform:'scaleY(.1)'},{transform:'scaleY(1)'}],180,'ease-in-out');
 await sl(400);await b.a(b.earR,[{transform:'rotate(0)'},{transform:'rotate(22deg)'},{transform:'rotate(-8deg)'},{transform:'rotate(0)'}],420,EO);await sl(400)},
async look(b){await b.a(b.eyes,[{transform:'translateX(0)'},{transform:'translateX(-12px)'}],220);b.a(b.head,[{transform:'rotate(0)'},{transform:'rotate(-6deg)'}],300);await sl(500);
 await b.a(b.eyes,[{transform:'translateX(-12px)'},{transform:'translateX(12px)'}],260);b.a(b.head,[{transform:'rotate(-6deg)'},{transform:'rotate(6deg)'}],340);await sl(500);
 b.a(b.head,[{transform:'rotate(6deg)'},{transform:'rotate(0)'}],300);await b.a(b.eyes,[{transform:'translateX(12px)'},{transform:'translateX(0) translateY(-6px)'},{transform:'none'}],400);await sl(300)},
async jump(b,dx=0,dy=-170,spin=0){ // 쇼옹: 웅크림 → 홀쭉하게 늘어나며 발사 + 잔상 → 꼭대기에서 귀 둥실 → 떨어지며 늘어남 → 납작 착지 + 먼지 → 출렁
 b.face('ec');b.a(b.earL,[{transform:'rotate(0)'},{transform:'rotate(-28deg)'}],200);b.a(b.earR,[{transform:'rotate(0)'},{transform:'rotate(28deg)'}],200);
 await b.a(b.rig,[{transform:'scale(1,1)'},{transform:'scale(1.22,.74)'}],220,EO);
 b.face('eo');
 const up=[{transform:'translate(0,0) scale(1.22,.74)'},{transform:`translate(${dx*.25}px,${dy*.45}px) scale(.66,1.42) rotate(${spin*.2}deg)`,offset:.25},{transform:`translate(${dx*.5}px,${dy}px) scale(1,1) rotate(${spin*.5}deg)`}];
 b.lines.animate([{opacity:0,transform:'translateY(0)'},{opacity:.6,transform:'translateY(10px)',offset:.3},{opacity:0,transform:'translateY(60px)'}],{duration:360,fill:'forwards'});
 b.gh.forEach((g,i)=>{g.animate(up,{duration:320,delay:(i+1)*35,easing:'cubic-bezier(.15,.85,.35,1)',fill:'forwards'});g.animate([{opacity:0},{opacity:g.dataset.o,offset:.15},{opacity:0}],{duration:420,delay:(i+1)*35,fill:'forwards'})});
 b.a(b.shadow,[{transform:'scale(1)',opacity:.14},{transform:`translateX(${dx*.5}px) scale(.45)`,opacity:.05}],320);
 b.a(b.earL,[{transform:'rotate(-28deg)'},{transform:'rotate(18deg) translateY(-8px)'}],380,EO);b.a(b.earR,[{transform:'rotate(28deg)'},{transform:'rotate(-18deg) translateY(-8px)'}],380,EO);
 await b.a(b.rig,up,320,'cubic-bezier(.15,.85,.35,1)');
 await sl(120);
 const down=[{transform:`translate(${dx*.5}px,${dy}px) scale(1,1) rotate(${spin*.5}deg)`},{transform:`translate(${dx}px,0) scale(.84,1.2) rotate(${spin}deg)`}];
 b.a(b.shadow,[{transform:`translateX(${dx*.5}px) scale(.45)`,opacity:.05},{transform:`translateX(${dx}px) scale(1)`,opacity:.14}],260,'cubic-bezier(.5,0,.9,.5)');
 b.a(b.earL,[{transform:'rotate(18deg) translateY(-8px)'},{transform:'rotate(-10deg) translateY(-14px)'}],260);b.a(b.earR,[{transform:'rotate(-18deg) translateY(-8px)'},{transform:'rotate(10deg) translateY(-14px)'}],260);
 await b.a(b.rig,down,260,'cubic-bezier(.5,0,.9,.5)');
 b.dust.forEach((d,i)=>{const s=i%2?1:-1;d.animate([{opacity:.9,transform:`translate(${dx}px,0) scale(.4)`},{opacity:0,transform:`translate(${dx+s*(30+i*8)}px,${-10-i*3}px) scale(1.4)`}],{duration:480,easing:EO,fill:'forwards'})});
 b.a(b.earL,[{transform:'rotate(-10deg) translateY(-14px)'},{transform:'rotate(20deg) translateY(6px)'},{transform:'rotate(-6deg)'},{transform:'rotate(0)'}],620,EO);b.a(b.earR,[{transform:'rotate(10deg) translateY(-14px)'},{transform:'rotate(-20deg) translateY(6px)'},{transform:'rotate(6deg)'},{transform:'rotate(0)'}],620,EO);
 await b.a(b.rig,[{transform:`translate(${dx}px,0) scale(1.32,.68)`},{transform:`translate(${dx}px,0) scale(.9,1.1)`,offset:.35},{transform:`translate(${dx}px,0) scale(1.04,.97)`,offset:.65},{transform:`translate(${dx}px,0) scale(1,1)`}],560,EO)},
async flip(b){await C.jump(b,0,-200,360);b.rig.getAnimations().forEach(a=>a.cancel())},
async eat(b){b.face('eo');b.a(b.eyes,[{transform:'translateY(0)'},{transform:'translateY(-10px)'}],200);
 await b.a(b.coin,[{opacity:1,transform:'translateY(-80px)'},{opacity:1,transform:'translateY(110px) scale(.7)'}],520,'cubic-bezier(.5,0,.9,.4)');b.coin.animate([{opacity:0}],{duration:1,fill:'forwards'});
 b.stripe.animate([{fill:'#ffc21a'},{fill:'#f4f4f5'}],{duration:500,fill:'forwards'});
 b.face('eh');b.a(b.eyes,[{transform:'translateY(-10px)'},{transform:'none'}],200);
 b.a(b.chL,[{transform:'scale(0)'},{transform:'scale(1.15)'},{transform:'scale(1)'}],380,EO);b.a(b.chR,[{transform:'scale(0)'},{transform:'scale(1.15)'},{transform:'scale(1)'}],380,EO);
 b.a(b.spark,[{opacity:0,transform:'scale(.6)'},{opacity:1,transform:'scale(1)'},{opacity:0,transform:'scale(1.3)'}],600);
 await b.a(b.rig,[{transform:'scale(1)'},{transform:'scale(1.12,.9)'},{transform:'scale(.97,1.04)'},{transform:'scale(1)'}],520,EO);
 for(let i=0;i<3;i++){await b.a(b.rig,[{transform:'scale(1)'},{transform:'scale(1.03,.97) translateY(2px)'},{transform:'scale(1)'}],220)}// 오물오물
 await sl(300);b.a(b.chL,[{transform:'scale(1)'},{transform:'scale(0)'}],300);await b.a(b.chR,[{transform:'scale(1)'},{transform:'scale(0)'}],300);b.face('eo')},
async deflate(b){b.face('ef');b.a(b.earL,[{transform:'rotate(0)'},{transform:'rotate(-38deg) translateY(16px)'}],500,EO);b.a(b.earR,[{transform:'rotate(0)'},{transform:'rotate(38deg) translateY(16px)'}],500,EO);
 b.a(b.sweat,[{opacity:0,transform:'translateY(-10px)'},{opacity:1,transform:'translateY(0)',offset:.3},{opacity:0,transform:'translateY(40px)'}],1200);
 await b.a(b.rig,[{transform:'scale(1)'},{transform:'scale(.74,.96)',offset:.5},{transform:'scale(.8,.93)',offset:.7},{transform:'scale(.78,.94)'}],900,'ease-out');
 await sl(700);b.a(b.earL,[{transform:'rotate(-38deg) translateY(16px)'},{transform:'none'}],400,EO);b.a(b.earR,[{transform:'rotate(38deg) translateY(16px)'},{transform:'none'}],400,EO);await b.a(b.rig,[{transform:'scale(.78,.94)'},{transform:'scale(1)'}],500,SP);b.face('eo')},
async sleep(b){b.face('ec');b.a(b.earL,[{transform:'none'},{transform:'rotate(-14deg) translateY(6px)'}],600);b.a(b.earR,[{transform:'none'},{transform:'rotate(14deg) translateY(6px)'}],600);
 b.z.forEach((z,i)=>z.animate([{opacity:0,transform:'translate(0,0)'},{opacity:1,offset:.3},{opacity:0,transform:'translate(20px,-40px)'}],{duration:1600,delay:i*350,fill:'forwards'}));
 for(let i=0;i<2;i++){await b.a(b.rig,[{transform:'scale(1)'},{transform:'scale(1.06,.95)'},{transform:'scale(1)'}],1100,'ease-in-out')}
 b.a(b.earL,[{transform:'rotate(-14deg) translateY(6px)'},{transform:'none'}],300);b.a(b.earR,[{transform:'rotate(14deg) translateY(6px)'},{transform:'none'}],300);b.face('eo');await sl(300)},
async shy(b){b.face('ec');await b.a(b.rig,[{transform:'translateY(0)'},{transform:'translateY(150px) scale(1.06,.94)'}],380,EO);await sl(400);b.face('eo');
 await b.a(b.rig,[{transform:'translateY(150px)'},{transform:'translateY(95px)'}],300,EO);await b.a(b.eyes,[{transform:'translateX(0)'},{transform:'translateX(-10px)'},{transform:'translateX(10px)'},{transform:'none'}],900,'ease-in-out');
 await b.a(b.rig,[{transform:'translateY(95px)'},{transform:'translateY(-14px) scale(.92,1.1)',offset:.6},{transform:'none'}],520,EO)},
async bounce(b){b.face('eh');for(let i=0;i<3;i++){await b.a(b.rig,[{transform:'translateY(0) scale(1.1,.9)'},{transform:'translateY(-50px) scale(.92,1.1)',offset:.45},{transform:'translateY(0) scale(1.12,.88)',offset:.9},{transform:'translateY(0) scale(1)'}],420,'ease-in-out');
 b.a(b.earL,[{transform:'none'},{transform:'rotate(16deg) translateY(-8px)'},{transform:'none'}],420);b.a(b.earR,[{transform:'none'},{transform:'rotate(-16deg) translateY(-8px)'},{transform:'none'}],420)}b.face('eo');await sl(300)},
async no(b){b.face('ef');await b.a(b.head,[{transform:'rotate(0)'},{transform:'rotate(-9deg)'},{transform:'rotate(9deg)'},{transform:'rotate(-6deg)'},{transform:'rotate(4deg)'},{transform:'rotate(0)'}],700,'ease-in-out');b.face('eo');await sl(400)},
async dizzy(b){b.face('ex');await b.a(b.rig,[{transform:'rotate(0)'},{transform:'rotate(-10deg)'},{transform:'rotate(8deg)'},{transform:'rotate(-6deg)'},{transform:'rotate(4deg)'},{transform:'rotate(0)'}],1400,'ease-in-out');b.face('eo');await sl(300)},
async dash(b){// 옆으로 쇼옹: 가로로 늘어나며 사라졌다 반대편에서 등장
 await b.a(b.rig,[{transform:'none'},{transform:'scale(1.1,.9) translateX(-12px)'}],180,EO);
 b.lines.animate([{opacity:0},{opacity:.5},{opacity:0}],{duration:300,fill:'forwards'});
 await b.a(b.rig,[{transform:'scale(1.1,.9) translateX(-12px)'},{transform:'translateX(380px) scale(1.7,.6)'}],260,'cubic-bezier(.6,0,.9,.6)');
 b.rig.animate([{transform:'translateX(-380px) scale(1.7,.6)'}],{duration:1,fill:'forwards'});await sl(200);
 await b.a(b.rig,[{transform:'translateX(-380px) scale(1.7,.6)'},{transform:'translateX(14px) scale(.9,1.08)',offset:.7},{transform:'none'}],460,EO);await sl(200)},
};

return { badgerSVG, B, C, sl, EO, SP };
})();
