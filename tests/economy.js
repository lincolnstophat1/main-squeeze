const E=require('../src/engine.js');
// policy: 'smart' reads feedback & invests; 'hoard' never invests after day 12; 'casual' sloppy price/recipe
function run(mode,pol,seed,days){E.seed(seed);let S=E.fresh(mode,'x');const L={};let bust=0,loan=0,minC=1e9;
 const mark=(k)=>{if(!L[k])L[k]=S.day};
 for(let n=0;n<days;n++){
  if(S.last&&S.last.open){for(const p of E.menu(S)){const b=S.last.by[p];if(!b||!b.say)continue;const c=E.recOf(S,p),g=Object.entries(b.say).filter(x=>!['yum','pricey'].includes(x[0])).sort((a,b)=>b[1]-a[1])[0];
   if(g&&g[1]>b.n*.25&&(pol!=='casual'||E.rand()<.35)){const f={sour:['l',-1],weak:['l',1],sweet:['s',-1],bland:['s',1],xmore:['x',1],xless:['x',-1]}[g[0]];if(f)c[f[0]]=E.clamp(c[f[0]]+f[1],1,f[0]==='x'?6:9)}}
   S.L=0;delete S.L;const m=S.last.miss,seen=S.last.sold+m.price+m.line+m.stock+m.bored,o=S.price;
   if(m.price>seen*.36)S.price=Math.max(.25,S.price-.25*Math.ceil(S.price/6));else if(m.price<seen*.24)S.price+=.25*Math.ceil(S.price/6);
   for(const k in S.menu)E.setPrice(S,k,Math.max(S.price+.25,S.price*E.PROD[k].w))}
  const T=E.STEMP[E.season(S)]+E.WX[S.fc[0].say].t;for(const p of E.menu(S))if(!E.PROD[p].food)E.recOf(S,p).i=pol==='casual'?2:Math.min(5,(T>=92?4:T>=82?3:T>=70?2:T>=58?1:0)+(p==='slush'?1:0));
  E.daily(S,'d'+String(S.day/8|0).padStart(4,'0'));
  // venue
  let best='home',bv=-1e9;for(const v of ['home',...Object.keys(S.loc)]){const o=S.venue;S.venue=v;const est=Math.min(E.traffic(S,S.fc[0].say,T)*.6,E.cupsMax(S)*.85)*E.wtp(S)*.6-E.fee(S)-(v!=='home'?E.locRate(S,v):0);S.venue=o;if(est>bv){bv=est;best=v}}S.venue=best;
  // invest before stocking, keep a buffer
  if(!(pol==='hoard'&&S.day>12)){let go=1,g=0;while(go&&g++<30){go=0;const buf=E.planCost(S,Math.min(E.guess(S)*1.1,E.store(S))).c+E.fee(S)+E.wage(S)+2;
    const op=[];for(const k in E.UPS)if(S.up[k]<E.maxLvl(S,k)){let w={counter:1,sign:1,juicer:.6,cooler:.7,shade:.5,crew:.8}[k];
      const tr=E.guess(S)/.62;if(k==='sign'&&tr>E.cupsMax(S)*1.4)w=.2;if((k==='counter'||k==='crew')&&tr*.7<E.cupsMax(S)*.8)w=.25;if(k==='cooler'&&E.store(S)<E.guess(S)*1.15)w=3;op.push([E.upCost(S,k)/w,()=>E.upgrade(S,k),E.upCost(S,k),'up:'+k])}
    for(const k in E.DECOR)if(!S.dec[k])op.push([E.decCost(S,k)/.5,()=>E.buyDec(S,k),E.decCost(S,k)]);
    if(S.up.stand<6&&Object.keys(E.UPS).reduce((a,k)=>a+S.up[k],0)>=S.up.stand*7)op.push([E.upCost(S,'stand')/6,()=>{const r=E.upgrade(S,'stand');mark('T'+S.up.stand);return r},E.upCost(S,'stand'),'up:stand']);
    for(const v of E.VK)if(v!=='home'){if(!S.loc[v]){if(S.up.stand>=E.VEN[v].tier)op.push([E.locCost(S,v)/6,()=>{const r=E.buyLoc(S,v);mark(v);return r},E.locCost(S,v),'loc:'+v])}else{const c=E.locUpCost(S,v);if(c)op.push([c/2.5,()=>E.upLoc(S,v),c])}}
    op.sort((a,b)=>a[0]-b[0]);const o=op[0];if(o){if(pol!=='hoard')S.goal=o[3]||null;const spare=S.cash-buf;if(o[2]<=spare&&o[1]())go=1}
    for(const v in S.loc)if(S.loc[v].cond<.55&&E.fixCost(S,v)<S.cash-buf)E.fix(S,v)}}
  for(const k of E.unlocked(S))if(!S.menu[k].on)E.toggle(S,k);
  let cups=Math.min(Math.round(E.guess(S)*(pol==='casual'?.7+E.rand()*.6:1.05)),Math.round(E.cupsMax(S)),E.maxPlan(S));E.buyPlan(S,cups);
  let R;if(E.canPour(S)<1)R=E.closeDay(S,null);else{const d=E.openDay(S);let k=0;let ev=E.rollEvent(S,d);while(!d.done&&k++<2000){if(ev&&d.t>15){E.pickEv(S,d,ev.o[E.rand()<.6?0:1]);ev=null}for(const o of E.step(S,d,.1))if(o.tip&&E.rand()<.6)E.takeTip(S,d,o.tip)}if(k>=2000)L.stuck=1;R=E.closeDay(S,d)}
  {const sum=Object.values(R.led).reduce((a,x)=>a+x,0);if(Math.abs(R.start+sum-R.end)>.011)throw'ledger '+S.day+' '+(R.start+sum-R.end);if(R.end!==S.cash||S.start!==S.cash)throw'carry cash';
   const by=Object.values(R.by).reduce((a,b)=>[a[0]+b.n,a[1]+b.rev],[0,0]);if(by[0]!==R.sold||Math.abs(by[1]-R.rev)>.011||Math.abs((R.led.sales||0)-R.rev)>.011||Math.abs((R.led.tips||0)-R.tips)>.011)throw'sales lines';
   for(const k in S.inv){if(R.stock[k]!==S.inv[k]||S.inv[k]%1)throw'stock carry '+k;const a=R.sl[k];if(a.s+(a.b||0)+(a.g||0)+(a.u||0)+(a.x||0)+(a.w||0)!==S.inv[k])throw'stock ledger '+k;if(S.sl[k].s!==S.inv[k])throw'start'}{const n=Object.entries(R.by).filter(x=>x[0]!=='cookie').reduce((a,x)=>a+x[1].n,0);if(-(R.sl.cup.u||0)<n)throw'cups used'}if(mode==='kid')for(const k in R.led)if(Math.abs(R.led[k]*4-Math.round(R.led[k]*4))>1e-6)throw'coin fraction '+k}
  (function chk(o,w){for(const k in o){const v=o[k];if(typeof v==='number'){if(!Number.isFinite(v))throw'not a number: '+w+k}else if(v&&typeof v==='object')chk(v,w+k+'.')}})(S,'S.');if(typeof R.tips!=='number'||typeof R.rev!=='number')throw'tips type';if(Math.abs(S.stats.earned-(L.e0||0)-(R.rev+R.tips+(R.led.places||0)))>.02)throw'earned total '+S.stats.earned;L.e0=S.stats.earned;
  if(R.bust)bust++;if(S.loan>loan)loan=S.loan;for(const k in S)if(typeof S[k]==='number'&&!isFinite(S[k]))throw k;if(S.cash<0)throw'neg';
 for(const k in S.inv)if(!(S.inv[k]>=0))throw'inv '+k+S.inv[k];}
 return{S,L,bust,loan}}
module.exports=run;
if(require.main===module){const med=a=>a.sort((x,y)=>x-y)[a.length>>1];
for(const [mode,pol]of[['adult','smart'],['adult','casual'],['adult','hoard'],['kid','smart'],['kid','casual']]){
 const O={};const N=60,CP=[7,14,30,60,100,160,220];
 console.log('\n==',mode,pol);
 for(const c of CP){const rs=[];for(let i=0;i<(c>100?16:N);i++)rs.push(run(mode,pol,i+1,c));
  const g=f=>med(rs.map(f));console.log('d'+c,'cash',g(r=>r.S.cash).toFixed(0),'profit/d',g(r=>r.S.avg).toFixed(0),'cashDays',g(r=>r.S.cash/r.S.avg).toFixed(1),'cups',g(r=>r.S.last.sold),'price',g(r=>r.S.price),'rep',g(r=>r.S.rep).toFixed(0),'tier',g(r=>r.S.up.stand),'locs',g(r=>Object.keys(r.S.loc).length),'rival',g(r=>0).toFixed(2),'bust%',(100*rs.filter(r=>r.bust).length/rs.length).toFixed(0),'gold',g(r=>E.goldFor(r.S)),'loss days',g(r=>r.S.hist.filter(h=>h.p<0).length)+'/'+rs[0].S.hist.length);
  if(c===CP[CP.length-1])for(const k of ['T2','T3','T4','T5','T6','park','beach','city','stadium','fair','stuck']){const v=rs.map(r=>r.L[k]).filter(Boolean);O[k]=v.length?med(v)+'('+v.length+')':'-'}}
 console.log(JSON.stringify(O))}}
