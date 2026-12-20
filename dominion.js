'use strict';
// A town is built 10 tiles out from the crossroads. Once it reaches 읍성 the board widens to 16 for good:
// deed.wide is set on promotion and never cleared. A save from before the flag opens wide from its rank alone.
const townReach=id=>{const d=state?.realm?.lands?.[id];return d&&(d.wide||d.rank>=3)?16:10};
// A visit is an RPG fact. A deed belongs to the local economy and survives changes of scene.
// The only way to gain a second deed after migration is a resolved border battle.
const dominion=(()=>{
 const towns=['farm','market','jeonju','incheon','pyong','port','jeju','gangneung','ham'];
 const routes=[['farm','market'],['farm','incheon'],['farm','gangneung'],['incheon','pyong'],['pyong','ham'],['ham','gangneung'],['market','gangneung'],['market','jeonju'],['market','port'],['port','gangneung'],['jeonju','port'],['port','jeju'],['jeonju','jeju']];
 const strength={farm:74,market:78,incheon:86,jeonju:98,gangneung:108,port:117,pyong:124,jeju:134,ham:141};
 const pass={farm:'화성 북문',market:'삼거리 고개',incheon:'제물포 벌판',jeonju:'풍남문 들판',gangneung:'대관령',port:'동래 옛길',pyong:'대동강 나루',jeju:'산지 포구',ham:'함흥 눈고개'};
 const ranks=['초가마을','장터마을','기와마을','읍성'],milestones=[0,10,30,65];
 const deeds=[[-1,-1,'북녘'],[1,-1,'동녘'],[1,1,'남녘'],[-1,1,'서녘']];
 // A widened town sells four outer parcels (ring 10..reach), each after the inner one on the same side.
 const wideDeeds=[...deeds,...deeds.map(([i,j,s])=>[i,j,'바깥 '+s])],deedsOf=id=>townReach(id)>10?wideDeeds:deeds;
 const unlock={store:1,inn:1,workshop:1,herbs:1,garden:1,rest:1,board:1,mine:1,forge:2,salon:2,barracks:2,council:2,shipyard:2,
  pigsty:1,byre:1,laundry:1,fishmonger:1,butcher:1,fairground:1,gaekju:1,school:1,tradehall:2,exchange:2,office:2,wedding:2,plum:1,maple:1,ginkgo:2};
 // The 고을 등급 a building opens at here: the table, less what 서당 연구 brings forward (향약: 관청 one 등급 early).
 const need=k=>Math.max(0,(unlock[k]||0)-(typeof insim==='undefined'?0:insim.early(k)));
 const prices=[100,160,235,320,415,520,635,760];
 const frontier=(u,w)=>routes.some(pair=>pair.includes(u)&&pair.includes(w)&&u!==w);
 const name=id=>places[id][0];
 const fresh=()=>({rank:0,land:0,hold:0,levy:0,taken:0,stolen:0,losses:0,fallen:false,
   fought:0,wins:0,dues:0,shipped:0,mined:0,made:0,shows:0});
 const deed=id=>state?.realm?.lands?.[id];
 const held=id=>!!deed(id)&&!deed(id).fallen;
 const owned=()=>towns.filter(held);
 const neighbors=id=>towns.filter(other=>frontier(id,other));
 const baseOf=id=>neighbors(id).filter(held).sort((a,b)=>deed(b).rank-deed(a).rank)[0];
 const district=(x,y)=>x<0?(y<0?0:3):(y<0?1:2);
 // The parcel a footprint reaches into. The 10-tile line stays inner (a tile at |x| = 10 reaches 10.5), so
 // whatever could be laid on the 10-tile board still can once it widens.
 const outer=(s,r=0,id)=>{const c=Math.max(Math.abs(s.x),Math.abs(s.y))+r;return c>10.5&&townReach(id)>10?16<<district(s.x,s.y):c>6?1<<district(s.x,s.y):0};
 const has=(a,k)=>a.sites.some(b=>b.k===k&&b.phase!=='build');
 function prepare(){
   if(state.realm?.lands)return;
   const lands={farm:fresh()};
   // Old saves also contain empty villages created by simply entering a portal.
   for(const [id,a] of Object.entries(state.villages||{})){
     const paths=Object.keys(a.trade?.roads||{});
     if(!towns.includes(id)||!a.sites.length&&!a.works&&!a.sold&&!paths.length&&!a.trade?.residents?.length&&!a.score)continue;
     const d=lands[id]=fresh();d.inherited=true;
     for(const b of a.sites){
       d.land|=outer(b,['garden','board','rest'].includes(b.k)?1:2);
       d.rank=Math.max(d.rank,unlock[b.k]||0,b.k==='home'&&b.lv>1?2:0)
     }
     for(const key of paths){const [x,y]=key.split(',').map(Number);d.land|=outer({x,y},.5)}
     if(a.works||a.score>=10&&has(a,'home'))d.rank=Math.max(1,d.rank);
     if(a.score>=28&&has(a,'stall')&&has(a,'home'))d.rank=Math.max(2,d.rank)
   }
   state.realm={version:1,lands,chronicle:[],battle:null,turns:0}
 }
 const count=d=>wideDeeds.reduce((n,_,i)=>n+!!(d.land&(1<<i)),0);
 const tier=a=>deed(a.id)?.rank||0;
 const orders=a=>a.trade?.total?.orders||0;
 // [met, label, key]. Conditions latch: one met at this rank stays met (d.met), so a house pulled down or a dip in
 // 번영 never takes back what the town has shown. The next rank starts its own list.
 function needs(a){
   const d=deed(a.id),n=tier(a);if(!d||n===3)return [];
   const arr=[[a.score>=milestones[n+1],'번영 '+milestones[n+1],'score'],[orders(a)>=[3,12,28][n],'장터 결제 '+Math.min(orders(a),[3,12,28][n])+'/'+[3,12,28][n]+'건','orders']];
   if(!n)arr.push([has(a,'home'),'초가집 완공','home']);
   if(n===1)arr.push([has(a,'stall')&&has(a,'inn'),'시전과 주막 완공','shops'],[count(d)>0,'땅 한 곳 매입','land']);
   if(n===2)arr.push([a.workers.some(p=>p.settled),'이주민 한 명 정착','settler'],[has(a,'barracks'),'병영 완공','barracks'],[count(d)===4,'땅 네 곳 매입','lands']);
   if(d.met?.rank!==n)d.met={rank:n,keys:[]};
   for(const c of arr){if(c[0]&&!d.met.keys.includes(c[2]))d.met.keys.push(c[2]);c[0]=d.met.keys.includes(c[2])}
   return arr
 }
 const required=a=>needs(a).find(([ok])=>!ok)?.[1]||'';
 // 승급 신청: a town rises only when the player applies, one step, with every condition of it met and the town held.
 const ready=a=>{const d=deed(a.id);return !!d&&!d.fallen&&d.rank<3&&!required(a)};
 function promote(a){
   if(ready(a))deed(a.id).rank++;
   return widen(a)
 }
 // True only on the step that first opens the land beyond the old walls (townReach); also for a 읍성 saved before the
 // flag. The wide board is the shape of the land, so a fallen 읍성 is widened too.
 function widen(a){
   const d=deed(a.id);if(!d||d.rank<3||d.wide)return false;
   return d.wide=true
 }
 function lock(a,k){
   if(!held(a.id))return deed(a.id)?.fallen?'함락된 고을입니다. 먼저 탈환하세요.':'다른 고을의 땅입니다. 전쟁에서 이겨야 합니다.';
   return tier(a)<need(k)?ranks[need(k)]+'부터 '+({store:'곳간',inn:'주막',workshop:'공방',herbs:'약방',garden:'화단',rest:'평상',board:'게시판',mine:'탄광',forge:'대장간',salon:'기방',barracks:'병영',council:'비변사',shipyard:'조선소',
    pigsty:'돼지우리',byre:'외양간',laundry:'빨래터',fishmonger:'생선가게',butcher:'푸줏간',fairground:'장터',gaekju:'객주',school:'서당',tradehall:'대상전',exchange:'전장',office:'관청',wedding:'혼례장',plum:'매화나무',maple:'단풍나무',ginkgo:'은행나무'})[k]+' 건설이 열립니다.':''
 }
 // Two refusals: the middle of the footprint on land already usable (it only pokes over the line), or on land not
 // bought yet.
 function landIssue(a,p,r){
   const bit=outer(p,r,a.id),land=deed(a.id)?.land;
   if(!bit||land&bit)return '';
   const area=deedsOf(a.id)[31-Math.clz32(bit)][2],mid=outer(p,0,a.id);
   return !mid||land&mid?'땅 경계에 걸칩니다 · 안쪽으로 옮기거나 '+area+' 땅을 매입하세요.':'아직 안 산 땅입니다 · 성장 탭에서 '+area+' 땅을 먼저 매입하세요.'
 }
 // Each 품계 above 현감 (almanac.js) takes 5% off the next parcel.
 function cost(a){const n=count(deed(a.id));return n<deedsOf(a.id).length?Math.round(prices[n]*(1-.05*(state.realm?.court?.grade||0))):0}
 function expandReason(a,i){
   const d=deed(a.id);if(!d||d.fallen||!wideDeeds[i])return '이곳은 매입할 수 없습니다.';
   if(d.land&(1<<i))return '이미 매입한 땅입니다.';
   if(i>3&&d.rank<3)return '읍성부터 성벽 밖 땅을 살 수 있어요.';
   if(i>3&&!(d.land&(1<<(i-4))))return '안쪽 '+deeds[i-4][2]+' 땅을 먼저 매입하세요.';
   const n=count(d);
   if(n===0&&!orders(a)&&!d.inherited)return '손님이 첫 결제를 마치면 땅을 살 수 있어요.';
   if(d.rank<[0,1,2,2,3,3,3,3][n])return ranks[[0,1,2,2,3,3,3,3][n]]+'부터 다음 땅을 살 수 있어요.';
   if(state.money<cost(a))return '땅값 '+cost(a)+'전이 필요합니다.';
   return ''
 }
 function buy(a,i){
   const why=expandReason(a,i);if(why)return why;
   state.money-=cost(a);deed(a.id).land|=1<<i;return ''
 }
 // Every coin is either in the purse, the payroll, or this town's treasury.
 // Keep hundredths as integers so cheap sales cannot lose tax to rounding.
 function receipt(a,b,amount){
   const d=deed(a.id);
   const due=amount*state.tax+d.dues;
   const tax=Math.floor(due/100);
   d.dues=due%100;d.hold+=tax;d.levy+=tax;
   if(b.k==='salon')d.shows++;
   b.tax=(b.tax||0)+tax;
   state.money+=amount-tax;return tax
 }
 const spendable=d=>Math.max(0,d.hold-40);
 function collect(id){
   if(!held(id))return 0;
   const d=deed(id),n=spendable(d);d.hold-=n;d.taken+=n;state.money+=n;return n
 }
 const stock=k=>state.bag[k]||0;
 const recipes={spear:{coal:1,iron_ore:1},cuirass:{coal:1,rabbit_pelt:1},bow:{coal:1,timber:2},gun:{coal:2,iron_ore:1,timber:1},cannon:{coal:3,iron_ore:2,timber:1}};
 const materials=b=>b.k==='forge'?recipes[b.order||'spear']:{rabbit_pelt:1,timber:1};
 const enough=b=>Object.entries(materials(b)).every(([k,n])=>stock(k)>=n);
 function pay(b){
   if(!enough(b))return false;
   b.spent={...materials(b)};
   for(const [k,n] of Object.entries(b.spent))give(k,-n);
   b.paid=true;
   if(b.k==='forge'){b.output=b.order||'spear';b.queue=Math.max(0,b.queue-1)}
   return true
 }
 function refund(b){
   if(!b.paid)return;
   for(const [k,n] of Object.entries(b.spent||materials(b)))give(k,n);
   b.paid=false;delete b.spent
 }
 return {towns,routes,pass,ranks,unlock,need,deeds,deedsOf,milestones,prices,frontier,name,fresh,deed,held,owned,neighbors,baseOf,district,outer,prepare,count,tier,needs,required,ready,promote,widen,lock,cost,expandReason,buy,landIssue,receipt,spendable,collect,strength,recipes,materials,enough,pay,refund}
})();
