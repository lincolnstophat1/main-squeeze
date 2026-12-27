/* Main Squeeze economy engine. Pure logic: no DOM, no 3D. Runs in the page and in node (see sim.js). */
const ENG=(function(){
const clamp=(x,a,b)=>x<a?a:x>b?b:x, sum=o=>Object.values(o).reduce((a,b)=>a+b,0);
let rnd=Math.random; const seed=n=>{rnd=()=>{n|=0;n=n+0x6D2B79F5|0;let t=Math.imul(n^n>>>15,1|n);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
const gauss=()=>{let a=0;for(let i=0;i<6;i++)a+=rnd();return(a-3)/.707};
const pick=a=>a[Math.floor(rnd()*a.length)];
const DUR=40, WALK=3.2;

const ITEMS={lemon:{name:'Lemons',c:.17},sugar:{name:'Sugar',c:.09},ice:{name:'Ice cubes',c:.012},cup:{name:'Cups',c:.055},
 straw:{name:'Strawberries',c:.38,rot:.14},mint:{name:'Mint',c:.2,rot:.12},tea:{name:'Tea',c:.22,rot:0},dough:{name:'Cookie dough',c:.5,rot:.05},
 blue:{name:'Blueberries',c:.48,rot:.12},mango:{name:'Mango',c:.6,rot:.12},honey:{name:'Honey',c:.75,rot:0}};
const BASE=['lemon','sugar','ice','cup'];
/* products: x = extra ingredient, o = how its ideal recipe differs from classic, w = how much more people will pay than for classic, fan = who loves it */
const PROD={
 classic:{name:'Classic lemonade',w:1,col:'#ffe14a',fan:{}},
 pink:{name:'Pink lemonade',x:'straw',o:{l:-1,s:0,x:3,i:0},at:50,w:1.22,col:'#ff8fb0',fan:{kid:1.2,tourist:1.1}},
 minty:{name:'Mint lemonade',x:'mint',o:{l:0,s:0,x:2,i:0},at:150,w:1.14,col:'#b9ec8a',fan:{jogger:1.25,worker:1.1}},
 half:{name:'Iced tea lemonade',x:'tea',o:{l:-1,s:-1,x:3,i:0},at:350,w:1.14,col:'#d98a3d',fan:{gran:1.25,worker:1.15}},
 cookie:{name:'Lemon cookies',x:'dough',o:{l:-3,s:-1,x:3,i:0},at:800,w:1.14,col:'#e0b060',food:1,fan:{kid:1.12,gran:1.12}},
 berry:{name:'Blueberry lemonade',x:'blue',o:{l:-1,s:-1,x:3,i:0},at:1800,w:1.3,col:'#8f7bea',fan:{jogger:1.15,tourist:1.1}},
 slush:{name:'Mango slush',x:'mango',o:{l:-2,s:-1,x:4,i:1},at:4000,w:1.42,col:'#ffb02e',fan:{kid:1.15,tourist:1.2}},
 fizz:{name:'Honey fizz',x:'honey',o:{l:0,s:-2,x:2,i:0},at:9000,w:1.6,col:'#f5d27a',fan:{worker:1.2,critic:1.3}}};
const PK=Object.keys(PROD),EX=PK.slice(1);
/* small things to save for between the big upgrades. h = a hat for the team */
const DECOR={chalk:['Chalkboard',12],pots:['Flower pots',18],bunting:['Bunting',26],straw_h:['Sun hats',30,1],gnome:['Garden gnome',38],radio:['Radio',52],lights:['String lights',72],cap_h:['Team caps',95,1],bowl:['Dog bowl',120],spinner:['Pinwheels',165],rug:['Picnic rug',230],chef_h:['Chef hats',310,1],balloons:['Balloons',430],neon:['Neon lemon',640],bubbles:['Bubble machine',950],party_h:['Party hats',1500,1],jukebox:['Jukebox',2400],statue:['Lemon statue',4200],blimp:['Hot air balloon',9000],crown_h:['Gold crowns',16000,1]};
/* regulars: they come back, remember what you served, and share recipe hints */
const REG={
 bell:{name:'Mr. Bell',ty:'worker',fav:'classic',o:{sk:1,ha:0,sh:3,st:0,pa:0},s:['Mail carrier. Rain or shine.','He told his whole route about you.','He is training for a mail bag race.','He won! The medal is on his bag.']},
 dot:{name:'Dot',ty:'neighbor',fav:'classic',o:{sk:0,ha:4,sh:4,st:3,pa:3},s:['Paints one picture a day.','Today she painted your stand.','Her painting is in the library.','She sold it and bought you a brush.']},
 lily:{name:'Lily',ty:'kid',fav:'pink',o:{sk:3,ha:0,sh:0,st:1,pa:3},s:['Wants to be an inventor.','Built a robot out of cups.','The robot waters her plants now.','She named it Squeezy, after you.']},
 marcus:{name:'Marcus',ty:'jogger',fav:'minty',o:{sk:3,ha:3,sh:6,st:0,pa:2},s:['Runs past every morning.','Signed up for his first marathon.','Hurt his ankle. Resting up.','He finished it! Dead last, big smile.']},
 jo:{name:'Nana Jo',ty:'gran',fav:'half',o:{sk:1,ha:2,sh:2,st:3,pa:1},s:['Runs the book club.','The club meets at your stand now.','She is writing her own book.','Chapter one is about lemonade.']},
 theo:{name:'Theo',ty:'kid',fav:'cookie',o:{sk:4,ha:2,sh:1,st:0,pa:0},s:['Lost his dog, Biscuit.','Biscuit was behind your stand!','Biscuit learned to shake hands.','Biscuit had puppies. Five of them.']},
 zoe:{name:'Zoe',ty:'tourist',fav:'berry',o:{sk:2,ha:5,sh:5,st:2,pa:2},s:['Visiting for one weekend.','She stayed another week.','She is looking at houses here.','She moved in down the street.']},
 june:{name:'Captain June',ty:'neighbor',fav:'slush',o:{sk:2,ha:1,sh:1,st:2,pa:0},s:['Sails a very small boat.','Found an old map in it.','Digging behind the lighthouse.','The treasure was a lemon squeezer.']},
 hale:{name:'Professor Hale',ty:'worker',fav:'fizz',o:{sk:0,ha:3,sh:3,st:2,pa:2},s:['Studies bees.','Your honey is her best data.','She found a new kind of bee.','She named it the lemon bee.']}};
const REGP=[2,6,12,20];
const PACK={lemon:10,sugar:10,ice:50,cup:25,straw:10,mint:10,tea:10,dough:10,blue:10,mango:10,honey:10};
const TIERS=[null,
 {name:'Cardboard table',cost:0,fee:2},{name:'Wooden stand',cost:85,fee:8},{name:'Striped cart',cost:450,fee:24},
 {name:'Corner kiosk',cost:1450,fee:70},{name:'Lemon truck',cost:8200,fee:210},{name:'Glass café',cost:34000,fee:640}];
const UPS={
 counter:{name:'Serving counter',base:16,does:'Serve faster'},
 sign:{name:'Big sign',base:19,does:'Bigger crowds'},
 juicer:{name:'Juicer',base:20,does:'More cups per pitcher'},
 cooler:{name:'Cooler',base:14,does:'Cold drinks earn refills, less melting'},
 shade:{name:'Shade and seats',base:13,does:'Longer waits, better tips'},
 crew:{name:'Helpers',base:42,does:'Real extra sellers, paid daily'}};
const VEN={
 home:{name:'Maple Street',tr:1,w:1,rent:0,cost:0,base:8,tier:1,lv:1,note:'Free spot. Quiet and friendly.',mix:{}},
 park:{name:'Duck Pond Park',tr:1.6,w:1.1,rent:8,cost:220,base:13,tier:2,lv:6,note:'Joggers and families. Best on weekends.',mix:{jogger:3,kid:2}},
 beach:{name:'Sandy Cove',tr:1.7,w:1.15,rent:26,cost:1150,base:38,tier:3,lv:10,note:'Booms in the heat, empties in rain.',mix:{tourist:3,kid:1}},
 city:{name:'Clocktower Square',tr:2.1,w:1.3,rent:85,cost:3700,base:112,tier:4,lv:13,note:'Office crowd. Pays well, hates lines.',mix:{worker:5}},
 stadium:{name:'Home Run Stadium',tr:2.6,w:1.42,rent:240,cost:17000,base:330,tier:5,lv:17,note:'Huge Friday to Sunday, slow midweek.',mix:{tourist:2,kid:2}},
 fair:{name:'Starlight Fairground',tr:3.2,w:1.6,rent:640,cost:60000,base:930,tier:6,lv:21,note:'The big time. Everyone is thirsty.',mix:{tourist:4,kid:4}}};
const VK=Object.keys(VEN);
const TYPES={
 neighbor:{name:'Neighbor',wt:5,w:1,l:0,s:0,i:0,pat:1,tip:.05},
 kid:{name:'Kid',wt:2,w:.8,l:-1,s:1,i:0,pat:.9,tip:0},
 jogger:{name:'Jogger',wt:1,w:1,l:1,s:-1,i:1,pat:.7,tip:.05},
 worker:{name:'Office worker',wt:1,w:1.2,l:0,s:-1,i:0,pat:.6,tip:.1},
 tourist:{name:'Tourist',wt:1,w:1.35,l:0,s:1,i:1,pat:1.1,tip:.12},
 gran:{name:'Grandparent',wt:1.2,w:1.05,l:0,s:0,i:-1,pat:1.8,tip:.2},
 critic:{name:'Food critic',wt:0,w:1.6,l:0,s:0,i:0,pat:1,tip:0}};
const WX={
 storm:{name:'Stormy',d:.3,t:-10},rain:{name:'Rainy',d:.5,t:-7},cloud:{name:'Cloudy',d:.85,t:-3},
 sun:{name:'Sunny',d:1,t:2},hot:{name:'Hot',d:1.2,t:11},wave:{name:'Heat wave',d:1.4,t:18}};
const SEASON=['Spring','Summer','Fall','Winter'], STEMP=[72,82,70,58], SLEN=14;
const DAYS=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
const PERKS={
 taste:{name:'Secret recipe',does:'People pay 6% more'},
 deal:{name:'Farm friends',does:'Supplies cost 6% less'},
 night:{name:'Night shift',does:'Places bank 2 more hours while you are away'},
 fame:{name:'Hometown hero',does:'Start each town with more fans and cash'}};

const kid=S=>S.mode==='kid';
const q25=x=>Math.max(.25,Math.round(x*4)/4), r2=x=>Math.round(x*100)/100;
const Q=(S,x)=>kid(S)?Math.round(x*4)/4:r2(x);
/* the ledger: EVERY change to cash goes through here, so a day's lines always add up to the change in cash */
const led=(S,k,x)=>{x=Q(S,x);S.cash=r2(S.cash+x);if(S.bb>S.cash)S.bb=Math.max(0,S.cash);S.led[k]=r2((S.led[k]||0)+x);return x};
const OPS=['sales','tips','places','away','events','daily','supplies','hustle','repairs','fee','wage','interest'];
const unlocked=S=>EX.filter(k=>S.stats.cups>=PROD[k].at||S.keep[k]||S.menu[k]),slots=S=>S.up.stand+1,menu=S=>PK.filter(k=>k==='classic'||S.menu[k]&&S.menu[k].on);
const pPrice=(S,k)=>k==='classic'?S.price:S.menu[k].price,setPrice=(S,k,v)=>{v=clamp(Math.round(v*4)/4,.25,99);if(k==='classic')S.price=v;else S.menu[k].price=v};
const defPrice=(S,k)=>Math.max(S.price+.25,q25(S.price*PROD[k].w)),recOf=(S,k)=>k==='classic'?S.rec:S.menu[k].rec;
const defRec=(S,k)=>{const o=PROD[k].o;return{l:clamp(S.rec.l+o.l,1,9),s:clamp(S.rec.s+o.s,1,9),i:PROD[k].food?0:clamp(S.rec.i+o.i,0,5),x:2}};
const newItem=(S,k,on)=>({on,price:defPrice(S,k),rec:defRec(S,k)});
/* the stock ledger: every change to a supply goes through here in whole units. b bought, g free, u used, x lost to mishaps, w spoiled overnight */
const mv=(S,k,why,n)=>{n=Math.round(n);S.inv[k]+=n;const a=S.sl[k];a[why]=(a[why]||0)+n;return n};
const newSl=S=>{S.sl={};for(const k in ITEMS)S.sl[k]={s:S.inv[k]}};
/* every drink has one perfect recipe, different in every game, that stays put so it can be worked out */
const secret=(S,k)=>{const o=PROD[k].o,c=S.sec.classic,j=()=>pick([-1,0,0,1]);return{l:clamp(c.l+o.l+j(),1,9),s:clamp(c.s+o.s+j(),1,9),x:clamp(o.x+j(),1,6)}};
const perfect=(S,k,c)=>{const p=S.sec[k];c=c||recOf(S,k);return c.l===p.l&&c.s===p.s&&(c.x||0)===p.x};
/* what a drink's own reputation does to the price people accept */
const CRAVE=1.12,fame=(S,k)=>(.82+.27*(S.love[k]==null?.7:S.love[k]))*(perfect(S,k)?1.08:1)*(S.crave===k?CRAVE:1);
/* Grown-up recipes: one clue per drink. Lemon and sugar are judged together, so every clue has two possible fixes. */
const TASTE={sharp:'Too sharp',sugary:'Too sweet',strong:'Too strong',watery:'Watery',xmore:'More',xless:'Less'};
const tasteOf=(dl,ds,dx,min=.5)=>{const m=Math.max(Math.abs(dl),Math.abs(ds));if(Math.max(m,Math.abs(dx))<min)return null;if(Math.abs(dx)>m)return dx<0?'xmore':'xless';const b=dl-ds,t=dl+ds;return Math.abs(b)>=Math.abs(t)?b>0?'sharp':'sugary':t>0?'strong':'watery'};
const recClue=(S,p,c)=>{const q=S.sec[p];return tasteOf(c.l-q.l,c.s-q.s,(c.x||0)-q.x)};
/* what a friend says about an ingredient: the exact number, or two numbers on Hard */
const clueNum=(S,p,k)=>{const v=S.sec[p][k];if(!S.hard)return''+v;const lo=(v*7+S.sec.classic.l*3+p.length)%2&&v>1?v-1:v;return lo+' or '+(lo+1)};
/* decorations that stand on the ground share 8 set spots around the stand */
const SPOTS=8,GROUND=['chalk','pots','gnome','bowl','spinner','jukebox','bubbles','balloons'];
const freeSpot=S=>{const u=Object.values(S.spot);for(let i=0;i<SPOTS;i++)if(!u.includes(i))return i;return 0};
function swapSpot(S,a,b){for(const k in S.spot)if(S.spot[k]===a)S.spot[k]=b;else if(S.spot[k]===b)S.spot[k]=a}
/* player level: points for good days, never for money. Level 2 costs 40, and each one after costs 10 more. */
const LVX=n=>(n-1)*(40+5*(n-2)),lvlOf=S=>{let n=1;while(S.xp>=LVX(n+1))n++;return n};
const HUSMAX=3,giveHus=S=>S.hus<HUSMAX?(S.hus++,1):0,nextHus=S=>Math.floor(lvlOf(S)/3)*3+3;
/* Grown-up only: one extra hustle per real day, by watching an ad or paying game money. The daily gift can be doubled once by watching. */
const husPrice=S=>Q(S,Math.max(2,S.avg*.5)),husDeal=(S,date)=>!kid(S)&&S.hus<HUSMAX&&S.rw<date;
function takeHustle(S,date,pay){if(!husDeal(S,date))return false;if(pay){const c=husPrice(S);if(c>S.cash)return false;led(S,'hustle',-c)}S.hus++;S.rw=date;return true}
function dblGift(S,p){if(kid(S)||!p||p.k!=='gift'||p.dbl)return 0;p.dbl=1;const x=led(S,'daily',p.x);p.x=r2(p.x+x);return x}
/* several levels at once make one window */
const oneLevel=u=>u.length?[{k:'level',from:u[0].n,n:u[u.length-1].n,c:r2(u.reduce((a,x)=>a+x.c,0)),h:u.reduce((a,x)=>a+x.h,0)}]:[];
function addXp(S,x){const a=lvlOf(S),o=[];S.xp+=x;for(let n=a+1;n<=lvlOf(S);n++)o.push({k:'level',n,c:led(S,'goals',reward(S)*.3),h:n%3===0?giveHus(S):0});return o}
/* new stickers since last time: each gives level points, every 10th a gift */
const stKey=x=>x.g+':'+x.k;
function collect(S){const l=stickers(S).filter(x=>x.got&&!S.got[stKey(x)]);for(const x of l)S.got[stKey(x)]=1;let gift=0,c=0;const n=stickers(S).filter(x=>x.got).length;while(n>=(S.stk+1)*10){S.stk++;gift=S.stk*10;c=r2(c+led(S,'goals',reward(S)))}
 return{l:l.map(({g,k,name})=>({g,k,name})),gift,c,lv:l.length?addXp(S,l.length*10):[]}}
/* after buying something between days: queue its celebration. small = a quick note instead of a window */
function celebrate(S,first,small){const q=collect(S);if(first)S.pops.push(first);if(q.l.length&&!small&&!first)S.pops.push({k:'stick',l:q.l,gift:q.gift,c:q.c});else if(q.gift)S.pops.push({k:'stick',l:q.l,gift:q.gift,c:q.c});S.pops.push(...oneLevel(q.lv));return q}
/* hustle: 1.7x speed for 4 seconds. Never spent when nobody is waiting. */
function hustle(S,d){if(!S.hus)return'none';if(d.boost>0)return'on';if(!d.q.length)return'empty';S.hus--;d.boost=4;return'ok'}
const clock=t=>{const m=540+Math.round(clamp(t/DUR,0,1)*96)*5,h=Math.floor(m/60);return((h+11)%12+1)+':'+String(m%60).padStart(2,'0')+(h<12?' am':' pm')};
const decN=(S,h)=>Object.keys(S.dec).filter(k=>DECOR[k]&&!!DECOR[k][2]===!!h).length;
const decCost=(S,k)=>Math.round(DECOR[k][1]*townM(S));
function buyDec(S,k){const c=decCost(S,k);if(S.dec[k]||c>S.cash)return false;invest(S,c);S.dec[k]=1;if(DECOR[k][2])S.hat=k;if(GROUND.includes(k))S.spot[k]=freeSpot(S);return true}
function migrate(S){const v0=S.v||1;S.led=S.led||{};S.keep=S.keep||{};if(S.start==null)S.start=S.cash;S.menu=S.menu||{};S.mix=S.mix||{classic:1};S.jug=S.jug||{};
 for(const k in ITEMS){S.inv[k]=Math.max(0,Math.round(S.inv[k]||0));if(!S.mkt[k])S.mkt[k]=1}
 for(const k in S.menu){const m=S.menu[k];if(!m.rec){const n=newItem(S,k,m.on);n.price=Math.max(.25,n.price+(m.d||0)*.25);S.menu[k]=n}}
 delete S.today;delete S.plan;for(const k of['cups','earned','best','taps'])if(!Number.isFinite(S.stats[k]))S.stats[k]=k==='earned'?r2(S.hist.reduce((a,h)=>a+Math.max(0,h.p),0)):0;delete S.rival;if(v0<4)S.up.crew=S.up.crew>=8?3:S.up.crew>=4?2:S.up.crew?1:0;if(!S.sl)newSl(S);for(const q of S.quests)if(q.r==null)q.r=reward(S);if(!S.sec){S.sec={classic:{l:S.taste.l,s:S.taste.s,x:0}};for(const k of EX)S.sec[k]=secret(S,k)}
 for(const k of['clue','love','found','dec','reg','made','seen','learn'])S[k]=S[k]||{};if(!S.creep)S.creep=.9;S.rise=S.rise||0;S.run=S.run||0;S.stk=S.stk||0;S.daily=S.daily||{n:0,d:''};if(S.order===undefined)S.order=null;
 if(v0<5&&S.stats.cups>0){S.made.classic=1;for(const k in S.menu)if(S.stats.cups>PROD[k].at+20)S.made[k]=1}
 for(const k of['spot','got','tries'])S[k]=S[k]||{};S.pops=S.pops||[];S.hard=S.hard||0;if(S.hardN==null)S.hardN=S.hard;if(S.hus==null)S.hus=1;if(S.xp==null)S.xp=0;if(S.rw==null)S.rw='';if(S.bb==null)S.bb=0;
 for(const k of GROUND)if(S.dec[k]&&S.spot[k]==null)S.spot[k]=freeSpot(S);
 /* version 6: drinks need more cups and places need a level. Nobody loses anything they had. */
 if(v0<6){for(const k in OLDAT)if(S.stats.cups>=OLDAT[k])S.keep[k]=1;for(const x of stickers(S))if(x.got)S.got[stKey(x)]=1;
  if(S.stats.cups>0||S.day>1){S.xp=(S.day-1)*12+Math.max(0,S.qn-S.quests.length)*10+Object.keys(S.got).length*10+Object.keys(S.found).length*20;
   for(const v of VK)if(S.loc[v]||S.up.stand>=VEN[v].tier)S.xp=Math.max(S.xp,LVX(VEN[v].lv));S.pops.push({k:'level',n:lvlOf(S),first:1})}}
 /* version 7: places need higher levels. Anyone who could already open a place still can. */
 if(v0===6)for(const v in OLDLV)if(S.loc[v]||S.up.stand>=VEN[v].tier&&lvlOf(S)>=OLDLV[v])S.xp=Math.max(S.xp,LVX(VEN[v].lv));
 S.v=7;for(const q of S.quests){if(q.k==='rep')q.t=`Reach a ${(q.n/20).toFixed(1)} star rating`;if(q.k==='yum')q.t=YUM;if(q.k==='nowaste')q.t='End a day nearly out of stock, without selling out'}return S}
const OLDLV={park:4,beach:8,city:12,stadium:16,fair:20};
const OLDAT={pink:50,minty:100,half:100,cookie:250,berry:500,slush:1000,fizz:2500},YUM='Average 4 stars across all drinks, 2 days in a row';
/* hand out anything newly earned: ingredient, a starter pack, and a menu spot if there is one */
function grant(S){const n=[];for(const k of unlocked(S))if(!S.menu[k]){S.menu[k]=newItem(S,k,menu(S).length-1<slots(S)?1:0);mv(S,PROD[k].x,'g',10);n.push(k)}return n}
const nextUnlock=S=>EX.find(k=>!unlocked(S).includes(k))||null;
function toggle(S,k){const m=S.menu[k];if(!m)return false;if(!m.on&&menu(S).length-1>=slots(S))return false;m.on=m.on?0:1;return true}
const dow=S=>(S.day-1)%7, season=S=>Math.floor((S.day-1)/SLEN)%4;
const townM=S=>Math.pow(1.45,S.town);
function mod(S,k){let m=1;for(const x of S.mods)if(x.k===k&&!(x.wait>0))m*=x.m;return m}

function fresh(mode,name,carry){
 const S={v:7,mode,name:name||'My Lemonade',day:1,cash:mode==='kid'?25:20,loan:0,town:0,gold:0,perks:{},
  inv:{lemon:0,sugar:0,ice:0,cup:0},rec:{l:4,s:4,i:2},price:1,rep:50,taste:{l:5,s:5},
  up:{stand:1,counter:0,sign:0,juicer:0,cooler:0,shade:0,crew:0},venue:'home',loc:{},
  mkt:{lemon:1,sugar:1,ice:1,cup:1},mods:[],fc:[],week:0,avg:6,goal:null,spent:0,quests:[],qn:0,
  hist:[],news:null,stats:{cups:0,earned:0,best:0,taps:0},real:Date.now()};migrate(S);
 if(carry){S.town=carry.town;S.gold=carry.gold;S.perks=carry.perks;S.stats=carry.stats;
  S.cash=(S.cash+20*(S.perks.fame||0))*townM(S);S.rep=50+5*(S.perks.fame||0);S.cash=Q(S,S.cash);if(carry.menu)for(const k in carry.menu)S.menu[k]=newItem(S,k,0);for(const k of['reg','made','seen','learn','daily','stk','dec','hat','xp','got','spot','keep','hus','hard','hardN','pops','rw'])if(carry[k]!=null)S[k]=carry[k];if(carry.bb){S.bb=carry.bb;S.cash=Q(S,S.cash+carry.bb)}}
 S.start=S.cash;do{S.taste={l:pick([3,4,5,6,7]),s:pick([3,4,5,6,7])}}while(Math.abs(S.taste.l-4)+Math.abs(S.taste.s-4)<2);S.sec=null;migrate(S);S.tut=carry?0:1;if(carry)for(const id in S.reg)for(let l=2;l<=Math.min(3,flv(S.reg[id]));l++)giveClue(S,id);
 for(let i=0;i<4;i++)S.fc.push(rollWx(S,i));
 S.fc[0]={w:'sun',t:78,say:'sun'};for(const x of stickers(S))if(x.got)S.got[stKey(x)]=1;fillQuests(S);return S}

function rollWx(S,ahead){
 const se=Math.floor((S.day-1+ahead)/SLEN)%4,r=rnd();
 const tab=[[.05,.22,.42,.85,.98],[.04,.12,.22,.55,.86],[.05,.22,.5,.88,.98],[.08,.3,.62,.96,1]][se];
 const w=['storm','rain','cloud','sun','hot','wave'][tab.findIndex(x=>r<x)<0?5:tab.findIndex(x=>r<x)];
 const f={w,t:Math.round(STEMP[se]+WX[w].t+gauss()*4)};
 const ks=Object.keys(WX);let say=w;
 if(rnd()<(kid(S)?.05:S.hard?.3:.2))say=ks[clamp(ks.indexOf(w)+pick([-1,1]),0,5)];
 f.say=say;if(S.day+ahead>=6){f.rush=rollRush();f.rs=kid(S)||rnd()<.8?f.rush:rollRush()}return f}
/* when the big crowd comes. rush = the truth, rs = what the forecast says */
const RUSHT={mid:[.5],early:[.16],late:[.82],two:[.18,.8]},rollRush=()=>{const x=rnd();return x<.55?'mid':x<.7?'early':x<.85?'late':'two'};
const tempF=t=>clamp((t-38)/40,.25,1.45);

function cost(S,item,n){ // n units, bulk discount
 const pk=packs(S,item),bulk=n>=pk[2]?.75:n>=pk[1]?.88:1;
 return creep(S)*n*ITEMS[item].c*S.mkt[item]*mod(S,item)*Math.pow(1.24,S.up.stand-1)*Math.pow(1.12,S.town)*Math.pow(.94,S.perks.deal||0)*bulk*(kid(S)?.9:S.hard?1.15:1)}
/* kids: whole coins, and a double pack is always at least 1 coin cheaper than two small ones */
const priceOf=(S,item,n)=>{if(!kid(S))return Math.max(.01,r2(cost(S,item,n)));const pk=packs(S,item);let p=q25(cost(S,item,n));for(let i=1;i<3;i++)if(n===pk[i])p=Math.max(.25,Math.min(p,priceOf(S,item,pk[i-1])*2-.25));return p};
const store=S=>Math.round(70*Math.pow(1.36,S.up.cooler));
const capOf=(S,k)=>Math.round(store(S)*({lemon:1.4,sugar:1.4,ice:7.2,cup:2}[k]||1.1));
/* drinks are mixed a whole pitcher at a time. What is left in a pitcher keeps overnight. */
const yieldOf=S=>8+S.up.juicer,mixed=(S,p)=>S.jug[p]?S.jug[p].n:0;
const pit=(S,p)=>{const c=recOf(S,p),o={lemon:c.l,sugar:c.s};if(PROD[p].x)o[PROD[p].x]=c.x;return o};
function canMake(S,p){const u=pit(S,p);let b=1e9;for(const k in u)b=Math.min(b,Math.floor(S.inv[k]/u[k]));let n=mixed(S,p)+b*yieldOf(S);if(!PROD[p].food){n=Math.min(n,S.inv.cup);const i=recOf(S,p).i;if(i)n=Math.min(n,Math.floor(S.inv.ice/i))}return n}
const canPour=S=>canMake(S,'classic'),anyLeft=S=>menu(S).some(k=>canMake(S,k)>0);
/* which supply stops you making more of this drink */
function limit(S,p){const u=pit(S,p),Y=yieldOf(S),o=[];for(const k in u)o.push([k,mixed(S,p)+Math.floor(S.inv[k]/u[k])*Y]);if(!PROD[p].food){o.push(['cup',S.inv.cup]);const i=recOf(S,p).i;if(i)o.push(['ice',Math.floor(S.inv.ice/i)])}return o.sort((a,b)=>a[1]-b[1])[0][0]}
function pour(S,n,p='classic'){n=Math.min(n,canMake(S,p));if(n<1)return 0;const j=S.jug[p]=S.jug[p]||{n:0},c=recOf(S,p),u=pit(S,p);while(j.n<n){for(const k in u)mv(S,k,'u',-u[k]);j.n+=yieldOf(S);j.l=c.l;j.s=c.s;j.x=c.x||0}j.n-=n;if(!PROD[p].food){mv(S,'cup','u',-n);if(c.i)mv(S,'ice','u',-n*c.i)}return n}
const cupCost=(S,p)=>{const u=pit(S,p),Y=yieldOf(S);let c=0;for(const k in u)c+=cost(S,k,1)*u[k]/Y;if(!PROD[p].food)c+=cost(S,'cup',1)+cost(S,'ice',1)*recOf(S,p).i;return c};
/* expected split of orders: learned from recent days, with a floor so new items get stocked */
function split(S){const m=menu(S),o={};let t=0;for(const k of m){o[k]=Math.max(k==='classic'?.12:.08,S.mix[k]==null?1/m.length:S.mix[k]);t+=o[k]}for(const k of m)o[k]/=t;return o}
function planNeed(S,cups){const o={},sp=split(S),add=(k,n)=>o[k]=(o[k]||0)+n;for(const p in sp){const n=Math.ceil(cups*sp[p]-1e-9),b=Math.ceil(Math.max(0,n-mixed(S,p))/yieldOf(S)),u=pit(S,p);for(const k in u)add(k,b*u[k]);if(!PROD[p].food){add('cup',n);add('ice',n*recOf(S,p).i)}}return o}
function planCost(S,cups){const u=planNeed(S,cups),buy={};let c=0;for(const k in u){let n=Math.max(0,Math.ceil(u[k]-S.inv[k]-1e-6));n=Math.min(n,Math.max(0,Math.floor(capOf(S,k)-S.inv[k])));buy[k]=n;if(n)c+=priceOf(S,k,n)}return{buy,c:r2(c)}}
function buy(S,k,n){n=Math.min(n,Math.floor(capOf(S,k)-S.inv[k]));if(n<=0)return'full';const c=priceOf(S,k,n);if(c>S.cash+1e-9)return'cash';led(S,'supplies',-c);mv(S,k,'b',n);return'ok'}
const packs=(S,k)=>{const f=[1,2,5,10,20,50,100].filter(x=>x<=store(S)/70*1.01).pop()||1;return[1,2,4].map(x=>x*f*PACK[k])},room=(S,k)=>Math.max(0,capOf(S,k)-S.inv[k]);
function unbuy(S,o){if(S.inv[o.k]<o.n)return false;led(S,'supplies',o.c);if(o.bb>S.bb)S.bb=Math.min(o.bb,S.cash);mv(S,o.k,'b',-o.n);return true}
function buyPlan(S,cups){const p=planCost(S,cups);if(p.c>S.cash+1e-9)return false;for(const k in p.buy)if(p.buy[k])buy(S,k,p.buy[k]);return true}
function maxPlan(S){let lo=0,hi=store(S);while(lo<hi){const m=Math.ceil((lo+hi)/2);if(planCost(S,m).c<=S.cash)lo=m;else hi=m-1}for(let m=lo+1,t=Math.min(store(S),lo+8+Math.ceil(lo*.12));m<=t;m++)if(planCost(S,m).c<=S.cash)lo=m;return lo}

const maxLvl=(S,k)=>k==='crew'?Math.ceil(S.up.stand/2):S.up.stand*2,topLvl=k=>k==='crew'?3:12;
function upCost(S,k){const g=townM(S);let c;
 if(k==='stand'){if(S.up.stand>=6)return null;c=TIERS[S.up.stand+1].cost*g}
 else{if(S.up[k]>=topLvl(k))return null;c=k==='crew'?[42,560,7500][S.up.crew]*g:UPS[k].base*Math.pow(kid(S)?1.92:1.83,S.up[k])*g}
 return kid(S)?Math.round(c):c<100?r2(Math.round(c)):Math.round(c/5)*5}
const locCost=(S,id)=>Math.round(VEN[id].cost*townM(S)/5)*5;
const locUpCost=(S,id)=>S.loc[id].lvl>=10?null:Math.round(VEN[id].cost*.42*Math.pow(1.5,S.loc[id].lvl-1)*townM(S)/5)*5;
const mgrCost=(S,id)=>Math.round(VEN[id].base*9*townM(S)/5)*5;
const lvlM=l=>1+.5*(l-1);
const fixCost=(S,id)=>{const l=S.loc[id];return Math.max(1,Math.round(VEN[id].base*1.7*(1-l.cond)*lvlM(l.lvl)*townM(S)))};
const goalCost=S=>{const g=S.goal;if(!g)return 0;const[a,k]=g.split(':');return a==='up'?upCost(S,k)||0:a==='loc'?(S.loc[k]?0:locCost(S,k)):a==='dec'?(S.dec[k]?0:decCost(S,k)):0};
function invest(S,c){led(S,'upgrades',-c);S.spent+=c}
function upgrade(S,k){const c=upCost(S,k);if(c==null||c>S.cash||(k!=='stand'&&S.up[k]>=maxLvl(S,k)))return false;invest(S,c);S.up[k]++;if(S.goal==='up:'+k)S.goal=null;
 if(k==='stand')for(const p of ['classic',...Object.keys(S.menu)])setPrice(S,p,pPrice(S,p)*1.25);return true}
const canLoc=(S,id)=>S.up.stand>=VEN[id].tier&&lvlOf(S)>=VEN[id].lv;
function buyLoc(S,id){const c=locCost(S,id);if(S.loc[id]||id==='home'||c>S.cash||!canLoc(S,id))return false;invest(S,c);S.loc[id]={lvl:1,cond:1,mgr:0,bank:0};if(S.goal==='loc:'+id)S.goal=null;return true}
function upLoc(S,id){const c=locUpCost(S,id);if(c==null||c>S.cash)return false;invest(S,c);S.loc[id].lvl++;return true}
function hire(S,id){const c=mgrCost(S,id);if(S.loc[id].mgr||c>S.cash)return false;invest(S,c);S.loc[id].mgr=1;return true}
function fix(S,id){const c=fixCost(S,id);if(c>S.cash)return false;led(S,'repairs',-c);S.loc[id].cond=1;return true}
const locRate=(S,id)=>{const l=S.loc[id];return VEN[id].base*lvlM(l.lvl)*(.25+.75*l.cond)*townM(S)};
const homeRate=S=>VEN.home.base*townM(S);
function shift(S,id,luck,f=1){const l=S.loc[id],n=locRate(S,id)*luck;l.cond=clamp(l.cond-(kid(S)?.03:.055)*(l.mgr?.4:1)*f,0,1);return n}
/* prices: starter prices for 3 weeks. After that each Monday can bring a rise, announced on Saturday, and it is
   sized by how many days of costs you could cover: under 4 days of cash means no rise at all. */
const creep=S=>S.creep||.9;
function nextRise(S){if(S.day+2<22)return 0;const top=kid(S)?1.35:1.9,days=S.cash/Math.max(3,S.run),f=clamp((days-4)/10,0,1),x=Math.round((kid(S)?.02:.035)*f*1000)/1000;return creep(S)*(1+x)>top||x<.005?0:x}
const crowdDay=(S,d)=>S.venue==='stadium'?(d>=4?3:1):S.venue==='park'?(d>=5?3:1):S.venue==='city'?(d>=5?1:3):d>=5?3:d===4?2:1;
const wage=S=>creep(S)*S.up.crew*2.5*Math.pow(1.62,S.up.stand-1)*(kid(S)?.35:1)*Math.pow(1.2,S.town);
const fee=S=>creep(S)*(TIERS[S.up.stand].fee*Math.pow(1.3,S.town)+VEN[S.venue].rent*townM(S))*(kid(S)?.4:1);
/* every helper level is one more person selling: 3 at most, opening up at stands 1, 3 and 5 */
const sellers=S=>1+S.up.crew;
const refill=S=>.03*S.up.cooler;
const cupsMax=S=>45*Math.pow(.97,menu(S).length-1)*Math.pow(1.15,S.up.counter)*Math.pow(1.05,S.up.juicer)*(1+.55*S.up.crew)*Math.pow(1.1,S.up.stand-1);
/* on Hard, people also pay 10% less */
const wtp=S=>(S.hard?.9:1)*1.32*Math.pow(1.3,S.up.stand-1)*VEN[S.venue].w*(.72+.56*S.rep/100)*Math.pow(1.06,S.perks.taste||0)*Math.pow(1.12,S.town);
function traffic(S,w,t){const v=VEN[S.venue],d=dow(S);let m=[.9,.9,.95,1,1.1,1.25,1.15][d];
 if(S.venue==='stadium')m=d>=4?1.35:.62;if(S.venue==='park')m=d>=5?1.4:.88;if(S.venue==='city')m=d>=5?.7:1.12;
 let wd=WX[w].d;if(S.venue==='beach')wd=Math.pow(wd,1.6);
 return 40*v.tr*Math.pow(1.12,S.up.sign)*Math.pow(1.22,S.up.stand-1)*m*wd*tempF(t)*(.55+.9*S.rep/100)*mod(S,'traffic')*(1+.012*decN(S,0))*Math.pow(1.12,S.town)}
const idealIce=t=>t>=92?4:t>=82?3:t>=70?2:t>=58?1:0;
const idOf=(d,p)=>{const c=d.sec[p],o=PROD[p].o;return{l:c.l,s:c.s,x:c.x,i:PROD[p].food?0:clamp(d.id.i+(o?o.i:0),0,5)}};
function ideal(S,t){return{l:S.sec.classic.l,s:S.sec.classic.s,i:idealIce(t)}}
const guess=S=>{const v=.7+.012*Math.min(5,menu(S).length-1);const f=S.fc[0];const t=STEMP[season(S)]+WX[f.say].t;return Math.round(traffic(S,f.say,t)*v)}; // cups a sensible owner would plan

/* ---------- the live day ---------- */
function openDay(S){const f=S.fc[0],ex=traffic(S,f.w,f.t)*Math.exp(gauss()*(kid(S)?.06:.12));
 const G=clamp(Math.round(ex/1.35),1,46),per=ex/G,arr=[],mix={};
 for(const k in TYPES)mix[k]=TYPES[k].wt+(VEN[S.venue].mix[k]||0);const tot=sum(mix);
 for(let i=0;i<G;i++){let r=rnd()*tot,ty='neighbor';for(const k in mix){r-=mix[k];if(r<=0){ty=k;break}}
  const u=rnd();arr.push({id:i,ty,t:(rnd()<.45?pick(RUSHT[f.rush||'mid'])+gauss()*(f.rush&&f.rush!=='mid'?.09:.12):u)*DUR,n:Math.max(1,Math.round(per*(.6+rnd()*.8))),w:TYPES[ty].w*Math.exp(gauss()*.26),st:'walk'})}
 if(rnd()<.05&&S.day>4){const c=pick(arr);c.ty='critic';c.w=1.7}
 if(rnd()<.8){const el=Object.keys(REG).filter(k=>REG[k].fav==='classic'||S.menu[REG[k].fav]);const on=el.filter(k=>menu(S).includes(REG[k].fav)),t=on.filter(k=>k!==S.lastReg);const k=pick(t.length?t:on);S.lastReg=k;const c=pick(arr);c.reg=k;c.ty=REG[k].ty;c.w=1.5;c.t=DUR*(.25+rnd()*.45)}
 for(const c of arr)c.t=clamp(c.t,0,DUR-1);arr.sort((a,b)=>a.t-b.t);arr[0].t=0;if(arr[2])arr[1].t=Math.min(arr[1].t,1.5);
 return{t:0,sec:S.sec,w:f.w,temp:f.t,id:ideal(S,f.t),arr,news:[],i:0,q:[],sv:Array(sellers(S)).fill(null),hold:0,cap:cupsMax(S),done:false,boost:0,
  walk:[],r:{sold:0,rev:0,tips:0,miss:{price:0,line:0,stock:0,bored:0},say:{},sat:0,satN:0,satQ:0,qual:0,seen:0,by:{}}}}
const like=(c,k)=>{c.a=c.a||{};if(c.a[k]==null)c.a[k]=(PROD[k].fan[c.ty]||1)*Math.exp(gauss()*.2);return c.a[k]};
/* pick the item with the best value for this customer; null = nothing worth the price */
function choose(S,c,W,mk){let b=null,bv=-1,wv=-1;if(c.reg){const f=REG[c.reg].fav;if(mk.includes(f)&&canMake(S,f)>0&&pPrice(S,f)<=W*PROD[f].w*fame(S,f)*1.5)return f}for(const k of mk){if(canMake(S,k)<1)continue;const val=W*c.w*PROD[k].w*fame(S,k)*(PROD[k].food?(S.fc[0].t>84?.85:S.fc[0].t<66?1.15:1):1),v=val*like(c,k)/pPrice(S,k);if(v>wv){wv=v;c.want=k}if(val*Math.max(.9,like(c,k))>=pPrice(S,k)&&v>bv){bv=v;b=k}}return b}
const ring=(S,r,k,n,pay)=>{pay=led(S,'sales',pay);r.rev=r2(r.rev+pay);r.sold+=n;const b=r.by[k]=r.by[k]||{n:0,rev:0};b.n+=n;b.rev=r2(b.rev+pay);return pay};
function giveClue(S,id){const f=REG[id].fav,q=S.clue[f]=S.clue[f]||{},z=(f==='classic'?['l','s']:['l','s','x']).filter(k=>q[k]==null);if(!z.length)return false;q[pick(z)]=id;return true}
const flv=p=>REGP.filter(x=>p>=x).length;
function friend(S,id,g){const a=S.reg[id]||0,l0=flv(a),l1=flv(a+g);S.reg[id]=a+g;let clue=false;for(let l=l0+1;l<=l1;l++)if(l===2||l===3)clue=giveClue(S,id)||clue;return{up:l1>l0?l1:0,clue}}
function rate(S,d,c){const T=TYPES[c.ty],P=PROD[c.p],r=c.jr,I=idOf(d,c.p),dl=r.l-I.l-T.l*.6,ds=r.s-I.s-T.s*.6,dx=(r.x||0)-I.x,di=P.food?0:recOf(S,c.p).i-I.i-T.i*.5;
 const B=d.r.by[c.p],say=(k,n)=>{d.r.say[k]=(d.r.say[k]||0)+n;B.say=B.say||{};B.say[k]=(B.say[k]||0)+n};
 const ql=Math.exp(-((dl*dl+ds*ds+dx*dx)*.1+di*di*.09)*(kid(S)?.65:.85)),b=[['sour',dl],['weak',-dl],['sweet',ds],['bland',-ds],['icy',di],['warm',-di],['xmore',-dx*1.1],['xless',dx*1.1]].sort((a,b)=>b[1]-a[1])[0];
 const rc=recOf(S,c.p),key=[rc.l,rc.s,rc.x||0].join(),same=r.l===rc.l&&r.s===rc.s&&(r.x||0)===(rc.x||0);
 if(same&&B.hk!==key){B.hk=key;B.hint={};B.hn=0}
 if(B.hi!==rc.i){B.hi=rc.i;if(B.hint){delete B.hint.icy;delete B.hint.warm}}
 if(same)B.hn+=c.n;const kk=key+','+(P.food?0:rc.i);if(same){if(B.kk!==kk){B.kk=kk;B.kh=0;B.kn=0}if(B.mk!==key){B.mk=key;B.mq=0;B.mn=0}B.mq+=Math.exp(-(dl*dl+ds*ds+dx*dx)*.085)*c.n;B.mn+=c.n}
 if(b[1]>.9&&rnd()<.75){say(b[0],c.n);if(same)B.hint[b[0]]=(B.hint[b[0]]||0)+c.n}else if(ql>.86)say('yum',c.n);
 B.q=(B.q||0)+ql*c.n;B.qn=(B.qn||0)+c.n;
 const fair=clamp(1.35-.55*c.px/(wtp(S)*P.w*fame(S,c.p)*.75),0,1);
 const wait=clamp(1-c.wait/14,0,1);c.ql=ql;c.happy=clamp(ql*.72+fair*.18+wait*.1,0,1);B.h=(B.h||0)+c.happy*c.n;if(same){B.kh+=c.happy*c.n;B.kn+=c.n}d.r.hs=(d.r.hs||0)+c.happy*c.n;S.made[c.p]=1;S.seen[c.ty]=1;S.seen[d.w]=1;
 if(perfect(S,c.p,r)){B.pf=(B.pf||0)+c.n;if(B.pf>=5&&!S.found[c.p]){S.found[c.p]=1;d.news.push(c.p)}}
 if(c.reg){const g=c.p===REG[c.reg].fav&&ql>=.75?2:1;d.r.reg={id:c.reg,fav:g>1,...friend(S,c.reg,g)}}return c.happy}
function step(S,d,dt){const out=[],r=d.r,mk=menu(S),W=wtp(S)*(.8+.2*WX[d.w].d)*mod(S,'wtp');d.t+=dt;if(d.boost>0)d.boost-=dt;
 while(d.i<d.arr.length&&d.arr[d.i].t<=d.t){const c=d.arr[d.i++];d.walk.push(c);out.push({k:'spawn',c})}
 for(let i=d.walk.length-1;i>=0;i--){const c=d.walk[i];if(d.t<c.t+WALK)continue;d.walk.splice(i,1);r.seen+=c.n;
  const limit=6+Math.floor(S.up.shade/2);let why='';
  c.p=choose(S,c,W,mk);if(!anyLeft(S))why='stock';else if(!c.p)why='price';else if(d.q.length>=limit)why='line';
  if(why){r.miss[why]+=c.n;c.st='pass';out.push({k:'pass',c,why})}
  else{c.px=pPrice(S,c.p);c.st='queue';c.wait=0;c.pat=9*TYPES[c.ty].pat*(1+.12*S.up.shade)*(kid(S)?1.6:1);d.q.push(c);out.push({k:'join',c})}}
 for(let i=d.q.length-1;i>=0;i--){const c=d.q[i];if(c.slot!=null)continue;c.wait+=dt;if(c.wait>c.pat){d.q.splice(i,1);r.miss.bored+=c.n;c.st='pass';out.push({k:'pass',c,why:'bored'})}}
 const N=d.sv.length;let go=dt;if(d.hold>0){const h=Math.min(d.hold,dt);d.hold-=h;go-=h}
 for(let z=0;z<N;z++){let left=go;while(left>1e-9){
  if(!d.sv[z]){const c=d.q.find(c=>c.slot==null);if(!c)break;c.slot=z;c.tm=c.n*DUR/(d.cap/N);d.sv[z]=c;out.push({k:'serve',c})}
  const c=d.sv[z],sp=d.boost>0?1.7:1,use=Math.min(left,c.tm/sp);c.tm-=use*sp;left-=use;
  if(c.tm<=1e-6){d.sv[z]=null;c.slot=null;d.q.splice(d.q.indexOf(c),1);if(canMake(S,c.p)<1){const alt=choose(S,c,W,mk);if(alt){c.p=alt;c.px=pPrice(S,alt)}}c.px=Math.min(c.px,pPrice(S,c.p));if(!PROD[c.p].food)for(let q=c.n;q-->0;)if(rnd()<refill(S)&&canMake(S,c.p)>c.n)c.n++;const n=Math.min(c.n,canMake(S,c.p));
   if(n<c.n)r.miss.stock+=c.n-n;if(!n){c.st='pass';out.push({k:'pass',c,why:'stock'});continue}
   pour(S,n,c.p);c.n=n;c.jr={...S.jug[c.p]};const pay=ring(S,r,c.p,n,n*c.px);const h=rate(S,d,c);const wgt=c.ty==='critic'?r.sold*.35+6:n;
   r.sat+=h*wgt;r.satN+=wgt;r.qual+=c.ql*n;r.satQ+=n;c.st='sold';
   let tip=0;if(h>.68&&rnd()<.28+.04*S.up.shade)tip=pay*(TYPES[c.ty].tip+.06+.02*S.up.shade)*2*(1+.1*decN(S,1));tip=kid(S)?Math.ceil(tip*4)/4:r2(tip);
   out.push({k:'sold',c,pay,n,h,tip})}}}
 if(d.i>=d.arr.length&&!d.walk.length&&!d.q.length)d.done=true;return out}
const takeTip=(S,d,x)=>{x=led(S,'tips',x);d.r.tips=r2(d.r.tips+x);S.stats.taps++};
const wave=(d,c)=>{if(c.st==='queue'&&!c.waved){c.waved=1;c.pat+=5;return true}return false};
const RUSH=2,rushPrice=(S,k,n)=>Q(S,priceOf(S,k,n)*RUSH);
function rushBuy(S,k,n){n=Math.min(n,room(S,k));if(n<=0)return'full';const c=rushPrice(S,k,n);if(c>S.cash+1e-9)return'cash';led(S,'supplies',-c);mv(S,k,'b',n);return'ok'}

/* ---------- mid-day choices ---------- */
const m=(S,x)=>{const v=x*Math.max(1.5,S.avg)*.5;return kid(S)?q25(v):Math.max(.5,r2(Math.round(v*2)/2))};
const worst=S=>Object.keys(S.loc).sort((a,b)=>S.loc[a].cond-S.loc[b].cond)[0],mgrFee=S=>!worst(S)?0:Math.max(1,Math.round(locRate(S,worst(S))*.8));
const cash=(S,x)=>led(S,'events',x),fans=(S,x)=>{S.rep=clamp(S.rep+x,kid(S)?50:35,100)},C=(S,x)=>kid(S)?Math.round(x*4)+' coins':'$'+x.toFixed(2);
const good=t=>({g:1,t}),bad=t=>({g:0,t}),sellN=(S,d,n,f)=>{n=Math.min(canPour(S),n);if(!n)return 0;pour(S,n);ring(S,d.r,'classic',n,n*S.price*f);return n},leave=(d,p)=>{d.arr=d.arr.filter((c,i)=>i<d.i||rnd()>p)};
/* o: [label, cost shown on the button, needs cash, what happens]. Outcomes return good() or bad(). */
const EVENTS=[
 {id:'tour',t:'Tour bus!',b:'The whole bus is thirsty.',ok:S=>canPour(S)>3,o:[
  ['Group deal',S=>'25% off',0,(S,d)=>{if(S.price*.75>wtp(S)*1.15)return bad('Still too pricey. They left.');const n=sellN(S,d,Math.ceil(d.cap*(rnd()<.72?.13:.04)),.75);return n>d.cap*.08?good(`${n} cups sold at once!`):bad(`Only ${n} wanted one.`)}],
  ['Full price',S=>'They may leave',0,(S,d)=>{if(S.price<=wtp(S)*1.15&&rnd()<.5)return good(`${sellN(S,d,Math.ceil(d.cap*.16),1)} cups at full price!`);fans(S,-.7);return bad('They drove off annoyed.')}]]},
 {id:'star',t:'A local star stops by',b:'She has lots of followers.',ok:S=>canPour(S)>2,o:[
  ['Free cup',S=>'1 cup',0,(S,d)=>{pour(S,1);if(quality(S,d)>.68&&rnd()<.75){fans(S,4);return good('She loved it and told everyone.')}fans(S,-3);return bad('She pulled a face on camera.')}],
  ['She pays',S=>'She may be rude',0,(S,d)=>{if(S.price<=wtp(S)*1.15&&rnd()<.65){sellN(S,d,1,1);fans(S,3);return good('She paid and left a nice note.')}fans(S,-1.5);return bad('She complained online.')}]]},
 {id:'spill',t:'Lemons on the loose',b:'A dog knocked over the crate.',ok:S=>S.inv.lemon>8,o:[
  ['Chase them',S=>'Line waits',0,(S,d)=>{d.hold+=1;if(rnd()<.7){mv(S,'lemon','x',-Math.ceil(S.inv.lemon*.08));return good('Saved nearly all of them.')}mv(S,'lemon','x',-Math.ceil(S.inv.lemon*.25));return bad('Too slow. Many got squashed.')}],
  ['Let them roll',S=>'Some lemons',0,(S,d)=>{mv(S,'lemon','x',-Math.ceil(S.inv.lemon*.3));if(rnd()<.4){fans(S,1.5);return good('Lost some, but the dog video went viral.')}return bad('Lots of lemons gone.')}]]},
 {id:'band',t:'A band wants to play',b:'Music draws a crowd. Usually.',ok:()=>1,o:[
  ['Hire them',S=>C(S,m(S,.4)),S=>m(S,.4),(S,d)=>{cash(S,-m(S,.4));if(rnd()<.7){crowd(S,d,Math.ceil(d.arr.length*.4));return good('Here comes the crowd!')}fans(S,-1);return bad('Way off key. Nobody came.')}],
  ['No thanks',S=>'They play nearby',0,(S,d)=>{if(rnd()<.4){crowd(S,d,Math.ceil(d.arr.length*.1));return good('Their crowd got thirsty anyway.')}leave(d,.12);return bad('They pulled people across the road.')}]]},
 {id:'short',t:'A kid is short on coins',b:'He counts his pennies twice.',ok:S=>canPour(S)>4,o:[
  ['Free cup',S=>'1 cup',0,(S,d)=>{pour(S,1);if(rnd()<.7){fans(S,1.5);return good('His whole street heard about it.')}pour(S,3);return bad('Three friends want free ones too.')}],
  ['Say no',S=>'May hurt rating',0,(S,d)=>{if(rnd()<.45){const n=sellN(S,d,4,1);fans(S,.5);return good(`Mom came back and bought ${n}.`)}fans(S,-.7);return bad('He walked home sad.')}]]},
 {id:'inspect',t:'Health inspector',b:'She heads for your cooler.',adult:1,ok:S=>S.day>8,o:[
  ['Quick clean',S=>C(S,m(S,.4)),S=>m(S,.4),(S,d)=>{cash(S,-m(S,.4));if(rnd()<.85){fans(S,2);return good('Passed!')}d.hold+=2;return bad('Passed, but the line had to wait.')}],
  ['Show her now',S=>'Fine up to '+C(S,m(S,1)),0,(S,d)=>{if(rnd()<clamp(.35+.15*S.up.cooler,0,.9)){fans(S,4);return good('Spotless. Sticker in the window!')}cash(S,-Math.min(S.cash,m(S,1)));return bad('Warm ice. You got fined.')}]]},
 {id:'sun',t:'It just got hotter',b:'Everyone wants it colder.',ok:(S,d)=>d.id.i<4&&d.w!=='rain'&&d.w!=='storm'&&S.inv.ice>20,o:[
  ['Add a cube each',S=>'More ice',0,(S,d)=>{const b={};for(const p of menu(S)){if(PROD[p].food)continue;const c=recOf(S,p),was=c.i;c.i=Math.min(5,was+1);b[p]=[was,c.i]}S.back={ice:b};if(rnd()<.8){d.id.i++;return good('Ice cold. Just right.')}return bad('Clouds rolled in. Now it is too icy.')}],
  ['Keep the recipe',S=>'May go warm',0,(S,d)=>{if(rnd()<.35)return good('A breeze came. Good call.');d.id.i++;return bad('Drinks are going warm.')}]]},
 {id:'farmer',t:'Farmer with extra lemons',b:'30% off if you take the lot.',ok:S=>S.inv.lemon<capOf(S,'lemon')*.6,o:[
  ['Buy the lot',S=>C(S,lotC(S)),S=>lotC(S),(S,d)=>{const n=lotN(S);led(S,'supplies',-lotC(S));mv(S,'lemon','b',n);if(rnd()<.7)return good(`${n} fresh lemons!`);mv(S,'lemon','x',-Math.ceil(n*.35));return bad('A third of them were rotten.')}],
  ['Pass',S=>'Miss the deal',0,(S,d)=>{if(rnd()<.4){mv(S,'lemon','g',Math.min(5,room(S,'lemon')));return good('He gave you 5 for free.')}fans(S,-.3);return bad('Lemons went to someone else.')}]]},
 {id:'mgr',t:'Trouble at another place',b:'They are run off their feet.',ok:S=>Object.keys(S.loc).length>0,o:[
  ['Send help',S=>C(S,mgrFee(S)),S=>mgrFee(S),(S,d)=>{const id=worst(S),l=S.loc[id];cash(S,-mgrFee(S));if(rnd()<.8){l.cond=clamp(l.cond+.35,0,1);return good(`${VEN[id].name} is running smoothly.`)}l.cond=clamp(l.cond+.1,0,1);return bad('It only helped a little.')}],
  ['Let them cope',S=>'May get messy',0,(S,d)=>{const id=worst(S),l=S.loc[id];if(rnd()<.35){l.cond=clamp(l.cond+.05,0,1);return good('They handled it.')}l.cond=clamp(l.cond-.2,0,1);return bad(`${VEN[id].name} is a mess.`)}]]},
 {id:'cloud',t:'The street went quiet',b:'Samples might wake it up.',ok:S=>canPour(S)>6,o:[
  ['Free samples',(S,d)=>sampN(S,d)+' cups',0,(S,d)=>{pour(S,sampN(S,d));if(rnd()<.6){crowd(S,d,Math.ceil(d.arr.length*.11));return good('It worked. Here they come.')}return bad('They took one and kept walking.')}],
  ['Wait it out',S=>'May stay quiet',0,(S,d)=>{if(rnd()<.55)return good('It picked up again.');leave(d,.06);return bad('A few people went home.')}]]}
];
const lotN=S=>Math.max(1,Math.floor(room(S,'lemon')*.6)),lotC=S=>{const c=cost(S,'lemon',lotN(S))*.7;return kid(S)?q25(c):r2(c)},sampN=(S,d)=>Math.max(2,Math.min(canPour(S),Math.ceil(d.cap*.05)));
/* run a choice: refuses if the cost is not covered */
function pickEv(S,d,o){const c=o[2]?o[2](S):0;if(c>S.cash+1e-9)return{g:0,t:'Not enough money.'};return o[3](S,d)}
function crowd(S,d,n){const g=d.arr.length?Math.max(1,Math.round(d.arr.reduce((a,c)=>a+c.n,0)/d.arr.length)):1;for(let i=0;i<n;i++)d.arr.push({id:900+d.arr.length,ty:pick(['neighbor','kid','tourist']),t:d.t+.5+rnd()*Math.max(8,DUR-d.t),n:g,w:Math.exp(gauss()*.26),st:'walk'});const h=d.arr.slice(0,d.i),tl=d.arr.slice(d.i).sort((a,b)=>a.t-b.t);d.arr=h.concat(tl)}
const quality=(S,d)=>{const a=S.rec,b=d.id;return Math.exp(-((a.l-b.l)**2+(a.s-b.s)**2)*.1-(a.i-b.i)**2*.09)};
function rollEvent(S,d){const l=EVENTS.filter(e=>!(e.adult&&kid(S))&&e.id!==S.lastEv&&e.ok(S,d));if(!l.length||rnd()>.62||S.day<2)return null;const e=pick(l);S.lastEv=e.id;return e}

/* ---------- quests ---------- */
function fillQuests(S){while(S.quests.length<3){const have=S.quests.map(q=>q.k),k=pick(['cups','rev','yum','rep','tips','nowaste','up'].filter(x=>!have.includes(x)));
 const b=Math.max(18,Math.round(guess(S)*.95)),q={k,id:++S.qn,p:0,r:reward(S)};
 if(k==='cups'){q.n=Math.round(b*1.05);q.t=`Sell ${q.n} cups in one day`}
 if(k==='rev'){q.n=Math.round(b*S.price*.95);q.t='rev'}
 if(k==='yum'){q.n=2;q.t=YUM}
 if(k==='rep'){q.n=Math.min(96,Math.round(S.rep)+6);q.t=`Reach a ${(q.n/20).toFixed(1)} star rating`}
 if(k==='tips'){q.n=5+Math.min(10,S.qn);q.t=`Tap ${q.n} tips`;q.base=S.stats.taps}
 if(k==='nowaste'){q.n=1;q.t='End a day nearly out of stock, without selling out'}
 if(k==='up'){q.n=2;q.t='Buy 2 upgrades';q.base=lv(S)}
 S.quests.push(q)}}
const lv=S=>sum(S.up)+Object.values(S.loc).reduce((a,l)=>a+l.lvl,0);
const reward=S=>{const v=Math.max(3,S.avg*.55);return kid(S)?q25(v):r2(Math.round(v*2)/2)};
function checkQuests(S,r){const won=[];for(const q of S.quests){
 if(q.k==='cups')q.p=Math.max(q.p,r.sold);if(q.k==='rev')q.p=Math.max(q.p,Math.floor(r.rev));if(q.k==='yum')q.p=r.ql>=.8?q.p+1:0;
 if(q.k==='rep')q.p=Math.round(S.rep);if(q.k==='tips')q.p=S.stats.taps-q.base;if(q.k==='nowaste')q.p=r.left<10&&!r.miss.stock&&r.sold>5?1:0;if(q.k==='up')q.p=lv(S)-q.base;
 if(q.p>=q.n){q.win=q.r==null?reward(S):q.r;won.push(q)}}
 S.quests=S.quests.filter(q=>!q.win);for(const q of won)led(S,'goals',q.win);return won}

/* ---------- closing time ---------- */
const iceKeep=S=>Math.min(.94,(kid(S)?.6:.4)+(1-(kid(S)?.6:.4))*(1-Math.pow(.8,S.up.cooler))),rotOf=(S,k)=>(k==='lemon'?.1:k==='ice'?1-iceKeep(S):ITEMS[k].rot||0)*(k==='ice'?1:Math.pow(.86,S.up.cooler)*(kid(S)?.5:1));
function closeDay(S,d){const r=d?d.r:{sold:0,rev:0,tips:0,miss:{price:0,line:0,stock:0,bored:0},say:{},sat:0,satN:0,satQ:0,qual:0,seen:0,by:{}};
 const R={day:S.day,open:!!d,w:S.fc[0].w,temp:S.fc[0].t,sold:r.sold,rev:r.rev,tips:r.tips,miss:r.miss,say:r.say,by:r.by,ideal:d&&d.id};
 if(S.back){const b=S.back;for(const p in b.price||{})if(pPrice(S,p)===b.price[p][1])setPrice(S,p,b.price[p][0]);for(const p in b.ice||{})if(recOf(S,p).i===b.ice[p][1])recOf(S,p).i=b.ice[p][0];delete S.back}
 R.ql=r.sold?clamp(r.qual/Math.max(1,r.satQ||r.sold),0,1):0;R.left=canPour(S);R.hap=r.satQ?r.hs/r.satQ:0;
 // money in and out, every line through the ledger
 led(S,'fee',-fee(S)*(d?1:.5));led(S,'wage',-wage(S)*(d?1:.4));R.pl={};R.cond={};R.at=S.venue;R.menu=menu(S);
 const wl=()=>clamp(.95+gauss()*.06,.75,1.15)*(.7+.3*WX[S.fc[0].w].d);if(S.venue!=='home')R.pl.home=led(S,'places',homeRate(S)*wl());
 for(const id in S.loc)if(id!==S.venue){const lk=wl();R.cond[id]=S.loc[id].cond;R.pl[id]=led(S,'places',shift(S,id,lk))}else S.loc[id].cond=clamp(S.loc[id].cond-.02,0,1);
 if(S.loan>0)led(S,'interest',-S.loan*.03);
 {const L=S.led;S.run=S.run*.75+.25*-((L.supplies||0)+(L.fee||0)+(L.wage||0))}
 const L=S.led,op=r2(OPS.reduce((a,k)=>a+(L[k]||0),0));S.week=r2(S.week+op);S.avg=Math.max(4,S.avg*.8+Math.max(0,op-(L.away||0))*.2);
 // fans
 const rp=S.rep;if(r.satN){const w=clamp(r.satN/25,.2,1),lost=(r.miss.stock+r.miss.line+r.miss.bored)/Math.max(1,r.seen);S.rep=clamp(S.rep+(r.sat/r.satN*104-(kid(S)?0:3*(S.up.stand-1))-S.rep)*.13*w-lost*5*(kid(S)?.4:1),kid(S)?50:35,100)}else S.rep=clamp(S.rep-1.5,kid(S)?50:35,100);R.dr=S.rep-rp;
 for(const k in r.by){const b=r.by[k];if(b.qn)S.love[k]=(S.love[k]==null?.7:S.love[k])*.5+b.q/b.qn*.5}
 if(d&&d.r.reg)R.reg=d.r.reg;R.perf=d?d.news:[];R.hints={};R.clue={};for(const p in r.by){const b=r.by[p],c=recOf(S,p),key=[c.l,c.s,c.x||0].join();if(b.mk!==key)b.kn=0;if(b.hk!==key||!b.hn)continue;const ok=perfect(S,p),a=Object.entries(b.hint).filter(x=>x[1]>=b.hn*.12&&!(b.hi!==c.i&&(x[0]==='icy'||x[0]==='warm'))&&!(ok&&x[0]!=='icy'&&x[0]!=='warm')).sort((x,y)=>y[1]-x[1]);if(!kid(S)){const q=recClue(S,p,c),ice=a.find(x=>x[0]==='icy'||x[0]==='warm');R.clue[p]={key,q,ice:ice&&ice[1]>=b.hn*.2?ice[0]:null}}
  {const T=S.tries[p]=(S.tries[p]||[]).filter(t=>t.k!==key);if(b.mk===key&&b.mn)T.push({k:key,st:Math.round(b.mq/b.mn*50)/10});if(T.length>12)T.shift()}
  if(a.length)R.hints[p]={key,l:a.map(x=>x[0]),big:a[0][1]>=b.hn*.2?a[0][0]:null}}
 if(S.order&&!S.order.ask){const o=S.order;o.got+=(r.by[o.p]||{n:0}).n;o.days--;if(o.got>=o.n){led(S,'goals',o.r);R.order={ok:1,...o};S.order=null;S.orders=(S.orders||0)+1;const q=friend(S,o.who,2);if(q.up&&!(R.reg&&R.reg.up))R.reg={id:o.who,fav:true,...q}}else if(o.days<=0){R.order={ok:0,...o};S.order=null}}
 // orders learned for tomorrow's shopping
 if(r.sold>4){const mk=menu(S);for(const k of mk){const now=((r.by[k]||{n:0}).n)/r.sold;S.mix[k]=S.mix[k]==null?now:S.mix[k]*.55+now*.45}}
 // weekly tax, on the week's profit
 if(S.day%7===0){if(!kid(S)&&S.week>0){R.taxRate=.09+.025*S.up.stand;R.taxOn=S.week;R.tax=-led(S,'tax',-S.week*R.taxRate)}S.week=0}
 S.stats.cups+=R.sold;R.won=checkQuests(S,{...r,ql:R.hap,left:R.left});
 let hus=0;for(const p of R.perf)hus+=giveHus(S);
 const st=collect(S);R.stickers=st.l;R.stk=st.gift;R.xp=(r.sold>=10?10:0)+(r.sold>=10&&R.hap>=.8?5:0)+R.won.length*10+R.perf.length*20;const ups=[...st.lv,...addXp(S,R.xp)];R.xp+=st.l.length*10;R.ups=ups.map(u=>u.n);
 R.profit=r2(op+(L.tax||0)+(L.goals||0));
 S.stats.earned=r2(S.stats.earned+R.rev+R.tips+(L.places||0));S.stats.best=Math.max(S.stats.best,R.profit);
 // loans and running out
 if(S.cash>0&&S.loan>0){const p=r2(Math.min(S.loan,S.cash*.12,Math.max(0,op)*.35));led(S,'repaid',-p);S.loan=r2(S.loan-p)}
 if(S.cash<0){const x=-S.cash;if(kid(S))led(S,'gift',x);else{S.loan=r2(S.loan+x);led(S,'borrowed',x)}}
 if(S.loan>credit(S)*1.35)R.bust=bust(S);
 // overnight spoilage, then exactly what is left for the morning
 for(const k in S.inv){const x=Math.round(S.inv[k]*rotOf(S,k));if(x)mv(S,k,'w',-x)}
 if(kid(S)&&S.cash<8&&!(canPour(S)>=10))led(S,'gift',12);
 if(!kid(S)&&S.cash<5&&canPour(S)<8){const n=r2(15*Math.pow(1.24,S.up.stand-1));S.loan=r2(S.loan+n);led(S,'borrowed',n)}
 R.new=grant(S);
 /* the celebration queue: one window per kind, kept in the save until each is closed */
 if(R.new.length)S.pops.push({k:'drink',ks:R.new});if(R.perf.length)S.pops.push({k:'perfect',ps:R.perf,h:hus});{const good=R.order&&R.order.ok||R.reg&&R.reg.up;if(R.won.length||st.l.length||st.gift||good)S.pops.push({k:'day',goals:R.won.map(q=>({k:q.k,n:q.n,t:q.t,win:Q(S,q.win)})),l:st.l,gift:st.gift,c:st.c,order:R.order&&R.order.ok?{who:R.order.who,r:R.order.r}:null,reg:R.reg&&R.reg.up?{id:R.reg.id,up:R.reg.up,clue:R.reg.clue}:null})}S.pops.push(...oneLevel(ups));
R.lesson=lesson(S,R,L);R.stock={...S.inv};R.sl=S.sl;R.jug={};for(const p in S.jug)if(S.jug[p].n)R.jug[p]=S.jug[p].n;newSl(S);
 R.led=S.led;R.start=S.start;R.end=S.cash;
 S.hist.push({d:S.day,p:R.profit,c:R.sold,q:Math.round(R.ql*100)});if(S.hist.length>30)S.hist.shift();
 S.led={};S.start=S.cash;nextDay(S);fillQuests(S);R.tease=tease(S,R);for(const q of S.quests)q.r=reward(S);S.last=R;S.real=Date.now();return R}
/* one line about what is close, so there is a reason to play tomorrow */
function tease(S,R){const n=lvlOf(S)+1,need=LVX(n)-S.xp,o=[],nx=nextUnlock(S);o.push([need/18,{k:'lvl',n,g:Math.ceil(need/10)}]);if(nx&&R.sold)o.push([(PROD[nx].at-S.stats.cups)/R.sold,{k:'drink',p:nx,g:PROD[nx].at-S.stats.cups}]);if(S.goal&&R.profit>0&&goalCost(S)>S.cash)o.push([(goalCost(S)-S.cash)/R.profit,{k:'save',g:r2(goalCost(S)-S.cash)}]);return o.sort((a,b)=>a[0]-b[0])[0][1]}
const worth=S=>r2(S.cash-S.loan+S.spent*.5), credit=S=>r2(45+S.avg*5+S.spent*.18);
function bust(S){const o=Object.keys(S.loc).sort((a,b)=>VEN[b].cost-VEN[a].cost)[0];if(o){const v=Math.round(locCost(S,o)*.5);delete S.loc[o];if(S.venue===o)S.venue='home';S.loan=r2(S.loan-v);if(S.loan<0){led(S,'bank',-S.loan);S.loan=0}return'The bank sold '+VEN[o].name+' to cover your loan.'}
 S.loan=0;/* the bank never takes coins bought with real money */led(S,'bank',Math.max(20*Math.pow(1.24,S.up.stand-1),S.bb||0)-S.cash);S.rep=Math.min(S.rep,42);for(const k in UPS)if(S.up[k]>0)S.up[k]--;return'The bank took some equipment and cleared your loan. Fresh start.'}
const borrow=(S,x)=>{if(S.loan+x>credit(S))return false;S.loan=r2(S.loan+x);led(S,'borrowed',x);return true};
const repay=(S,x)=>{x=Math.min(x,S.loan,S.cash);S.loan=r2(S.loan-x);led(S,'repaid',-x);return x};
const NEWS=[
 ['Lemon frost','Lemons cost more for 3 days.',[['lemon',1.85,3]]],['Bumper lemon crop','Cheap lemons for 3 days.',[['lemon',.6,3]]],
 ['Sugar shortage','Sugar costs more for 2 days.',[['sugar',1.8,2]]],['Ice plant breakdown','Ice costs triple for 2 days.',[['ice',3,2]]],
 ['Cup sale','Half-price cups today.',[['cup',.5,1]]],['Street fair tomorrow','Big crowd coming.',[['traffic',1.6,1,1]]],
 ['Road works','Smaller crowds for 2 days.',[['traffic',.68,2]]],['Marathon day','Thirsty runners today.',[['traffic',1.45,1]]],
 ['Payday','People spend more today.',[['wtp',1.18,1]]],['Money is tight','People want lower prices for 3 days.',[['wtp',.86,3]]]];
const r3=x=>Math.round(x*1000)/1000;
/* one visit gift per real day. Missing a day never resets it. */
const giftAt=(S,n)=>Q(S,Math.max(1,reward(S)*[.4,.5,.6,.7,.8,1,1.8][(n-1)%7]));
function daily(S,date){if(S.daily.d>=date||S.day<2)return null;S.daily={n:S.daily.n+1,d:date};const x=led(S,'daily',giftAt(S,S.daily.n));const h=S.daily.n%3===0?giveHus(S):0;let o=null;if(!S.order)o=S.order=newOrder(S);S.pops.push({k:'gift',n:S.daily.n,x,h,o:!!o});return{n:S.daily.n,x,order:S.order}}
function newOrder(S){const el=Object.keys(REG).filter(k=>kid(S)?menu(S).includes(REG[k].fav):REG[k].fav==='classic'||S.menu[REG[k].fav]),who=pick(el),p=REG[who].fav,n=Math.max(6,Math.round(guess(S)*(p==='classic'?.5:.4)));return{who,p,n,got:0,days:3,...(kid(S)?{}:{ask:1}),r:Q(S,Math.max(3,reward(S)*1.4))}}
/* a grown-up can say no to an order, at no cost */
function answer(S,yes){if(!S.order||!S.order.ask)return;if(yes)delete S.order.ask;else S.order=null}
const stickers=S=>{const o=[],a=(g,k,name,got)=>o.push({g,k,name,got:!!(got||S.got[g+':'+k])});for(const k of PK)a('Drinks',k,PROD[k].name,S.made[k]);for(const k of PK)a('Perfect recipes',k,PROD[k].name,S.found[k]);for(const k in REG)a('Best friends',k,REG[k].name,(S.reg[k]||0)>=REGP[3]);for(const k in TYPES)a('Customers',k,TYPES[k].name,S.seen[k]);for(const k in WX)a('Weather',k,WX[k].name,S.seen[k]);for(let t=1;t<7;t++)a('Stands',t,TIERS[t].name,S.up.stand>=t);for(const k of VK)a('Places',k,VEN[k].name,k==='home'||S.loc[k]);for(const k in DECOR)a('Décor',k,DECOR[k][0],S.dec[k]);return o};
/* one money idea at a time, using the day that just happened */
function lesson(S,R,L){const n=k=>S.learn[k]?0:1,led0=k=>-(L[k]||0),pick1=(k,t,b)=>{S.learn[k]=1;return{k,t,b}};if(!R.open)return null;
 const spent=r2([...OPS,'tax','goals'].reduce((a,k)=>a+Math.max(0,-(L[k]||0)),0)),made=r2(R.profit+spent);
 if(n('profit')&&made>spent)return pick1('profit','Profit',[['made',made],['spent',-spent],['profit',r2(made-spent)]]);
 if(n('loss')&&made<spent)return pick1('loss','Loss',[['made',made],['spent',-spent],['loss',r2(made-spent)]]);
 if(R.day<2)return null;
 if(n('price')&&R.miss.price>=3)return pick1('price','Price',`${R.miss.price} people left because of price. Lower prices sell more. Higher prices earn more each. Find the middle.`);
 if(n('stock')&&R.miss.stock>=5)return pick1('stock','Supply and demand',`${R.miss.stock} people wanted a drink you could not make. That is demand without supply.`);
 if(n('waste')&&-(S.sl.ice.w||0)>=20)return pick1('waste','Waste',`${-S.sl.ice.w} ice cubes melted. You paid for them, so buy closer to what you need.`);
 if(R.day>=3&&n('bulk')){const p=packs(S,'lemon');return pick1('bulk','Buying in bulk',[[p[2]/p[0]+' small packs',priceOf(S,'lemon',p[0])*p[2]/p[0]],['1 big pack',priceOf(S,'lemon',p[2])]])}
 if(R.day>=5&&n('invest'))return pick1('invest','Investing','An upgrade costs money today and earns it back over many days. Divide the cost by what it adds each day to see how long.');
 if(R.day>=9&&n('save'))return pick1('save','Saving','Pick something big and tap Save for it. Watch the bar fill up.');
 if(S.creep>.93&&n('inflation'))return pick1('inflation','Inflation','When prices rise over time, the same money buys less. Growing keeps you ahead.');
 return null}
function nextDay(S){S.hard=S.hardN;S.day++;S.fc.shift();S.fc.push(rollWx(S,3));
 for(const k in S.mkt)S.mkt[k]=clamp(S.mkt[k]*Math.exp(gauss()*(kid(S)?.05:.1)-Math.log(S.mkt[k])*.2),.65,1.6);
 S.mods=S.mods.filter(x=>x.wait>0?(x.wait--,true):--x.d>0);S.news=null;
 const wd=dow(S);if(wd===0&&S.rise){S.creep=r3(S.creep*(1+S.rise));S.rise=0}
 if(wd===0){const o=(kid(S)?menu(S):['classic',...Object.keys(S.menu)]).filter(k=>k!==S.crave);S.crave=o.length&&Object.keys(S.menu).length?pick(o):null;S.news=S.day===15?{t:'Starter prices end soon',b:'Prices can go up from next Monday.'}:S.crave?{t:'This week',b:`Everyone wants ${PROD[S.crave].name.toLowerCase()}. They pay ${Math.round(CRAVE*100-100)}% more.`}:null}
 else if(wd===5&&(S.rise=nextRise(S)))S.news={t:`Prices up ${+(S.rise*100).toFixed(1)}% on Monday`,b:'Stock up before then.'};
 else if(wd===6&&S.rise)S.news={t:`Prices up ${+(S.rise*100).toFixed(1)}% tomorrow`,b:'Last day to stock up.'};
 else if(S.day>3&&!S.mods.length&&rnd()<.34){const n=pick(NEWS);for(const[k,m,d,w]of n[2])S.mods.push({k,m,d,wait:w||0,t:n[0]});S.news={t:n[0],b:n[1]}}}
/* away income: one shift per 2 real hours, banked up to a cap */
const awayCap=S=>8+2*(S.perks.night||0);
function away(S,now){const h=Math.min((now-S.real)/36e5,awayCap(S));if(now<S.real){if(S.real-now>1728e5)S.real=now;return null}if(!Object.keys(S.loc).length){S.real=now;return null}if(!(h>=.25))return null;
 const o={h,full:h>=awayCap(S),tot:0,by:{}};for(const id in S.loc){let v=0,n=h/2;while(n>0){const f=Math.min(1,n);v+=shift(S,id,.9*f,f);n-=1}o.by[id]=led(S,'away',v);o.tot=r2(o.tot+o.by[id])}S.real=now;return o}
/* new town */
const goldFor=S=>Object.keys(S.loc).length<4?0:Math.floor(Math.pow(S.spent/(22000*townM(S)),.5)*2);
/* a loan is settled before you go: cash pays it, and if that is not enough you cannot leave yet. Coins bought with real money come along. */
const canMove=S=>goldFor(S)>0&&S.loan<=S.cash;
function move(S){const g=goldFor(S);if(!canMove(S))return null;if(S.loan>0)repay(S,S.loan);return fresh(S.mode,S.name,{town:S.town+1,gold:S.gold+g,perks:S.perks,stats:S.stats,menu:S.menu,reg:S.reg,made:S.made,seen:S.seen,learn:S.learn,daily:S.daily,stk:S.stk,dec:S.dec,hat:S.hat,xp:S.xp,got:S.got,spot:S.spot,keep:S.keep,hus:S.hus,hard:S.hard,hardN:S.hardN,pops:S.pops,rw:S.rw,bb:S.bb})}
/* ---------- children's privacy. These rules decide if an ad may show. Do not loosen them without the owner ----------
   band = 'adult' (16 or over), 'child' (under 16) or null (not asked). Only the band is kept, never the birth date.
   Under 16s and Kid mode get ads only from a source marked child safe: matched to the game, never to the player. */
const AGE=16,ADGAP={light:600,normal:300,heavy:180},ageBand=(y,m,now)=>{const a=now.getFullYear()-y-(now.getMonth()+1<=m?1:0);return y>1900&&y<=now.getFullYear()&&m>=1&&m<=12?a>=AGE?'adult':'child':null};
/* returns 'no', 'ask' (find out the age first) or 'ok' */
function adOk({mode,band,day,since,host,full,level}){if(!host||full||!ADGAP[level]||day<4||since<ADGAP[level])return'no';if(host.childSafe===true)return'ok';if(mode==='kid'||band==='child')return'no';return band==='adult'?'ok':'ask'}
/* watching to earn: never in Kid mode or for under 16s, even from a child safe source */
function rwOk({mode,band,day,host,full,level}){if(!host||!host.reward||full||!ADGAP[level]||day<4||mode==='kid'||band==='child')return'no';return band==='adult'?'ok':'ask'}
/* ---------- app store groundwork. Nothing is for sale until an app supplies a store (see docs/PLAN.md) ----------
   own = {full, rc:{receipt:1}}, kept apart from the two games. Free play covers the first two stands and the park. */
const SHOP={full:{id:'full',name:'Full game'},packs:[{id:'coins_s',name:'Handful of coins',days:2},{id:'coins_m',name:'Jar of coins',days:5},{id:'coins_l',name:'Crate of coins',days:12}]};
const FREE={stand:2,loc:['home','park']};
const needsFull=(own,store,a,k)=>!!store&&!(own&&own.full)&&(a==='stand'?k>FREE.stand:!FREE.loc.includes(k));
/* a pack is worth a few of your typical days, so it helps at any size and never buys the whole game */
const packSize=(S,id)=>{const p=SHOP.packs.find(x=>x.id===id);return p?Q(S,Math.max(kid(S)?5:10,S.avg*p.days)):0};
/* each receipt counts once, however often the store repeats it */
function applyBuy(S,own,id,receipt){own.rc=own.rc||{};if(!receipt||own.rc[receipt])return 0;if(id==='full'){own.rc[receipt]=1;own.full=1;return 1}const n=packSize(S,id);if(!n)return 0;own.rc[receipt]=1;const x=led(S,'bought',n);S.bb=r2(S.bb+x);return x}
const perkCost=(S,k)=>1+(S.perks[k]||0);
function perk(S,k){const c=perkCost(S,k);if(S.gold<c)return false;S.gold-=c;S.perks[k]=(S.perks[k]||0)+1;return true}
return{ageBand,adOk,rwOk,ADGAP,nextHus,husPrice,husDeal,takeHustle,dblGift,canMove,OLDLV,YUM,rollWx,OLDAT,TASTE,tasteOf,recClue,clueNum,SPOTS,GROUND,swapSpot,LVX,lvlOf,HUSMAX,addXp,collect,celebrate,hustle,clock,homeRate,canLoc,answer,CRAVE,SHOP,needsFull,packSize,applyBuy,seed,rand:()=>rnd(),clamp,ITEMS,PACK,TIERS,UPS,VEN,VK,TYPES,WX,SEASON,DAYS,PERKS,DUR,WALK,fresh,dow,season,priceOf,store,capOf,canPour,planCost,buy,buyPlan,maxPlan,maxLvl,topLvl,upCost,upgrade,locCost,buyLoc,locUpCost,upLoc,mgrCost,hire,fixCost,fix,locRate,goalCost,wage,fee,cupsMax,wtp,traffic,ideal,quality,guess,openDay,step,takeTip,wave,DECOR,REG,REGP,perfect,fame,decCost,buyDec,daily,giftAt,stickers,nextRise,sellers,refill,creep,crowdDay,pickEv,C,rushPrice,rushBuy,packs,room,unbuy,mixed,yieldOf,recOf,setPrice,idOf,limit,cupCost,pit,pour,EVENTS,rollEvent,closeDay,worth,credit,borrow,repay,away,awayCap,goldFor,townM,PROD,PK,EX,BASE,OPS,Q,led,unlocked,slots,menu,pPrice,migrate,grant,nextUnlock,toggle,canMake,anyLeft,planNeed,split,iceKeep,move,perkCost,perk,kid,reward,STEMP}
})();
if(typeof module!=='undefined')module.exports=ENG;
