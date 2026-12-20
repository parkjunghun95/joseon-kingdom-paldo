'use strict';
// The royal household owns the equipment. Towns contribute workshops, rice and
// local taxes. Soldiers and ships have persistent IDs, including embarked archers.
const armory=(()=>{
 const D=dominion;
 const heroes={
   yi:['이순신',340,'학익진','함포·궁시 위력 +30%, 함선 체력 +15%','수군'],
   kwon:['권율',210,'행주대첩','육군 전체 체력 +18%, 성문에 입히는 피해 +24%','공성'],
   cheok:['척준경',260,'선봉 돌파','기병과 창병 공격 +32%, 기병 돌격 +30%','선봉'],
   kim:['김시민',230,'진주성 철벽','보병 체력 +42%, 조총병 공격 +26%','방어'],
   so:['소서노',220,'개척의 깃발','전군 체력 +10%, 회복량 +60%, 점령 시간 2초 단축','보급'],
   gyebaek:['계백',240,'결사대','체력이 절반 이하인 아군의 공격 +50%','결전'],
   chun:['김춘추',210,'동맹의 맹세','모든 병종 공격 +12%, 지휘 재사용 4초 단축','지휘'],
   kang:['강감찬',290,'귀주 매복','궁병 사거리 +25%, 화살 위력 +30%','궁술'],
   jang:['장보고',290,'청해진','함선 이동 +25%, 판옥선 체력 +24%, 함포 사거리 +18%','수군'],
   jong:['이종무',255,'수륙 협공','함포와 조총 위력 +22%, 항구 방책에 피해 +25%','화포']
 };
 // Personal orders are reserved for the commander. A lieutenant provides
 // a passive bonus, but cannot spend the commander's one special order.
 const commands={
   yi:['일제 포격','사거리 안의 적에게 모든 함포가 한 차례 더 발사합니다.'],
   kwon:['공성 독려','8초 동안 성문·방책·포대에 입히는 피해가 75% 늘어납니다.'],
   cheok:['선봉 돌격','6초간 전군 속도가 40% 늘고 기병이 즉시 돌격을 준비합니다.'],
   kim:['방패진','5초 동안 모든 피해를 절반만 받습니다.'],
   so:['보급 수레','군량을 쓰지 않고 생존 부대 체력을 20% 회복합니다.'],
   gyebaek:['결사 항전','5초 동안 아군은 아무리 큰 피해를 입어도 체력이 1 아래로 떨어지지 않습니다.'],
   chun:['재정비','지휘와 군량 지급의 대기 시간을 즉시 없앱니다.'],
   kang:['화살비','궁병과 승선 궁병이 한 번 더 쏩니다. 피격 부대가 2초간 멈춥니다.'],
   jang:['뱃길 장악','6초간 함선 속도 +50%, 받는 포탄 피해 −60%.'],
   jong:['화력 집중','7초 동안 조총과 함포의 위력이 60% 늘어납니다.']
 };
 const spec={
    shield:['보병','cuirass',36,207,12,1.09,1.86,1.52,'방패로 원거리 피해 45% 감소'],
    pike:['창병','spear',38,155,18,1.37,2.04,2.19,'기병을 상대로 위력 두 배'],
    bow:['궁병','bow',43,89,13,1.33,2.06,6.18,'먼 거리에서 연사 · 함선 승선'],
    gun:['조총병','gun',61,96,37,2.78,1.76,5.44,'방패 관통 · 문과 포대에 강함'],
    horse:['기병','spear',94,165,17,1.19,3.68,1.74,'첫 돌격과 후방 기습에 유리'],
    guard:['장수 친위대',null,0,205,23,1.19,2.45,1.91,'장수의 명령을 받는 지휘대'],
    panok:['판옥선',null,225,304,15,1.67,2.32,4.7,'넓은 상갑판 · 궁병 두 부대 · 긴 사거리'],
    turtle:['거북선',null,315,457,28,1.74,2.72,2.92,'선두 돌격 · 궁병 한 부대 · 원거리 피해 감소'],
    atake:['왜 수군 전선',null,0,263,23,2.18,2.14,5.16,'수군 본진 방위']
 };
 const troops=['shield','pike','bow','gun','horse'],ships=['panok','turtle'];
 const slots={arm:['spear','bow','gun'],body:['cuirass','armor'],head:['hat'],feet:['boots','silkBoots','cloudBoots'],seal:['dokkaebi_bead','golden_carp']};
 const escortStyle=kit=>'guard_'+(({spear:'lance',gun:'gun',bow:'bow'})[kit?.arm]||'blade')+(kit?.body==='armor'?2:kit?.body==='cuirass'?1:0);
 const perks={spear:'공격 +9 · 육전에서 기병에 두 배 피해',bow:'육전에서 활 연사 · 함선 사거리 +1.4',gun:'공격 +13 · 육전에서 조총으로 성문 공략',
    cuirass:'지휘대·기함 체력 +60',armor:'지휘대·기함 체력 +95',hat:'전군 체력 +6%',dokkaebi_bead:'전군 공격 +5%',golden_carp:'전군 이동 +7%',
    boots:'지휘대 이동 +5%',silkBoots:'지휘대 이동 +12% · 필살 +2%',cloudBoots:'지휘대 이동 +20% · 필살 +4%'};
 const stride={boots:[.05,0],silkBoots:[.12,2],cloudBoots:[.2,4]};
 // Officers grow like summoned heroes: level, experience and four stats.
 // Only growth above level 1 changes combat, so a fresh officer fights as before.
 const traits=['str','agi','wis','vit'];
 const traitName={str:'근력',agi:'순발력',wis:'도력',vit:'생명력'};
 const traitNote={str:'위력 +1.2',agi:'공격 속도 +1.2% · 필살 +0.5%',wis:'배속 부대 체력·위력 +0.6% · 전술 +0.05초',vit:'체력 +9'};
 const growth={yi:[14,12,18,14],kwon:[15,10,16,17],cheok:[20,16,8,14],kim:[12,10,14,22],so:[10,13,20,15],
   gyebaek:[19,12,10,17],chun:[10,12,22,14],kang:[13,19,15,11],jang:[14,16,16,12],jong:[16,14,15,13]};
 const maxLevel=60,perLevel=3;
 const need=lv=>lv>=maxLevel?0:Math.round(55*lv**1.55);
 const studyCost=lv=>40+20*lv,studyGain=lv=>Math.ceil(need(lv)*.3),resetCost=lv=>30*lv;
 // Strategies the officer follows when the battle runs by itself.
 const orders={charge:['돌격','가장 가까운 적부터 곧장 칩니다.'],breach:['성문 공략','성문·방책·포대를 먼저 부순 뒤 진격합니다.'],
   snipe:['원거리 저격','적 궁병·조총병·포대를 먼저 노립니다.'],hold:['진지 사수','25초 동안 자리를 지키다 성문이 깨지면 진격합니다.']};
 const cues={now:['즉시','적과 맞닿자마자 대장 전술을 씁니다.'],crisis:['위기 때','아군 체력이 60% 아래로 떨어지면 씁니다.'],gate:['성문 파괴 후','성문이나 방책이 깨진 뒤에 씁니다.']};
 const blank=()=>({arm:'',body:'',head:'',feet:'',seal:'',wins:0,lv:1,exp:0,pts:0,add:{str:0,agi:0,wis:0,vit:0},plan:{order:'charge',cue:'now'}});
 function stateOf(){
   const h=state.realm.host??={leaders:{},active:[],army:[],fleet:[],level:{},rations:0,serial:0,posts:{},groups:{}};
   // Saves from before officer growth gain the new fields once, keeping their gear and wins.
   for(const [k,g] of Object.entries(h.leaders))if(g.lv===undefined){
     const old={...g};Object.assign(g,blank(),old);
     if(g.seal==='hat'){g.seal='';g.head='hat'}
   }
   return h
 }
 // 원정 장부 (건-18): the last 위로 (calendar seconds), militia waiting for the next land battle,
 // conquests that harden the remaining enemy, officers recommended (천거) by conquered neighbours and
 // the march under way. Created on first use, counting 위로 from then; a save from before it plays as before.
 function ledger(){
   const c=state.realm.campaign??={};
   c.solace??=state.calendar?.t||0;c.militia??=0;c.conquests??=0;c.recruits??=[];c.march??=null;
   return c
 }
 // An officer is tied to the land he is remembered for. Taking a neighbour of it recommends him.
 const homes={kwon:'farm',gyebaek:'market',yi:'jeonju',so:'incheon',kang:'pyong',kim:'port',jang:'jeju',chun:'gangneung',cheok:'ham',jong:'tsushima'};
 const recommended=k=>!!state.realm?.campaign?.recruits?.includes(k);
 const fee=k=>recommended(k)?Math.round(heroes[k][1]*.6):heroes[k][1];
 function built(k){
   return D.owned().some(id=>state.villages[id]?.sites.some(b=>b.k===k&&b.phase==='done'&&!b.paused))
 }
 const free=k=>(state.bag[k]||0)-(state.gear[k]?1:0);
 const material=c=>Object.entries(c).map(([k,n])=>k==='cash'?n+'전':goods[k]+' '+n).join(' · ');
 const shortage=c=>Object.entries(c).filter(([k,n])=>(k==='cash'?state.money:free(k))<n);
 function spend(c){
   if(state.realm.battle)return '전투를 마치세요.';
   if(shortage(c).length)return material(Object.fromEntries(shortage(c)))+' 필요';
   // 군비 goes on the 장 of the held town in view; away from one (한양, the fields, an unowned town, or where a march
   // lands) on the last held town opened, falling back to any held town so old saves without lastTown still tally it.
   const town=[zone,state.lastTown,...D.owned()].find(D.held);
   for(const [k,n] of Object.entries(c)){if(k==='cash'){state.money-=n;gazette.spend(state.villages[town],'army',n)}else give(k,-n)}
   return ''
 }
 function hire(k){
   const m=stateOf();
   if(!built('council'))return '기와마을에서 비변사를 지으세요.';
   if(!Object.hasOwn(heroes,k)||m.leaders[k])return '이미 영입한 장수입니다.';
   const e=spend({cash:fee(k)});if(e)return e;
   m.leaders[k]=blank();
   if(recommended(k))state.realm.campaign.recruits=state.realm.campaign.recruits.filter(id=>id!==k);
   if(m.active.length<3)m.active.push(k);return ''
 }
 // Points earned above level 1, split into automatic growth by the officer's
 // nature and the bonus points the player has spent.
 function gains(k,g){
   const base=growth[k],sum=base.reduce((a,b)=>a+b,0),lv=g?.lv||1;
   return Object.fromEntries(traits.map((s,i)=>[s,Math.round(2*(lv-1)*base[i]/sum)+(g?.add?.[s]||0)]))
 }
 function sheet(k){
   const g=stateOf().leaders[k],up=gains(k,g);
   return Object.fromEntries(traits.map((s,i)=>[s,growth[k][i]+up[s]]))
 }
 // Command bonus for the units an officer leads (도력).
 const aura=k=>{const g=k&&stateOf().leaders[k];return g?1+.006*gains(k,g).wis:1};
 const tacticBonus=k=>{const g=k&&stateOf().leaders[k];return g?.05*gains(k,g).wis:0};
 function grant(k,amount){
   const g=stateOf().leaders[k];if(!g||amount<=0)return 0;
   const from=g.lv;g.exp+=Math.round(amount);
   while(g.lv<maxLevel&&g.exp>=need(g.lv)){g.exp-=need(g.lv);g.lv++;g.pts+=perLevel}
   if(g.lv>=maxLevel)g.exp=0;
   return g.lv-from
 }
 function allot(k,s){
   const g=stateOf().leaders[k];
   if(!g||!traits.includes(s))return '영입한 장수만 키울 수 있습니다.';
   if(state.realm.battle)return '전투를 마치세요.';
   if(g.pts<1)return '남은 보너스 점수가 없습니다. 레벨이 오르면 3점씩 생깁니다.';
   g.pts--;g.add[s]++;return ''
 }
 function respec(k){
   const g=stateOf().leaders[k];if(!g)return '영입한 장수만 초기화할 수 있습니다.';
   const spent=traits.reduce((n,s)=>n+g.add[s],0);if(!spent)return '나눈 보너스 점수가 없습니다.';
   const e=spend({cash:resetCost(g.lv)});if(e)return e;
   g.pts+=spent;g.add={str:0,agi:0,wis:0,vit:0};return ''
 }
 function study(k){
   const g=stateOf().leaders[k];if(!g)return '영입한 장수만 수련할 수 있습니다.';
   if(g.lv>=maxLevel)return '최고 레벨입니다.';
   const e=spend({cash:studyCost(g.lv)});if(e)return e;
   grant(k,studyGain(g.lv));return ''
 }
 // 권율's tactic needs standing defences, so it cannot wait until the gate falls.
 const cueFits=(k,cue)=>!(k==='kwon'&&cue==='gate');
 function setPlan(k,field,value){
   const g=stateOf().leaders[k];if(!g)return '영입한 장수에게만 전략을 줄 수 있습니다.';
   if(field==='order'&&orders[value])g.plan.order=value;
   else if(field==='cue'&&cues[value]){if(!cueFits(k,value))return '공성 독려는 성문·방책이 서 있을 때만 쓸 수 있습니다.';g.plan.cue=value}
   else return '알 수 없는 전략입니다.';
   return ''
 }
 // Branches follow an officer. Unassigned branches follow the commander.
 function corpsOf(k){
   const m=stateOf(),pick=m.corps?.[k];
   return m.active.includes(pick)?pick:m.active[0]||''
 }
 function assign(branch,k){
   const m=stateOf();
   if(!troops.includes(branch)||!m.leaders[k])return '병종과 장수를 다시 고르세요.';
   if(state.realm.battle)return '전투를 마치세요.';
   (m.corps??={})[branch]=k;return ''
 }
 function equip(k,item){
   const g=stateOf().leaders[k],slot=Object.keys(slots).find(id=>slots[id].includes(item));
   if(!g||!slot||state.realm.battle)return '영입한 뒤 착용할 수 있습니다.';
   const last=g[slot];
   if(last!==item){const e=spend({[item]:1});if(e)return e}
   if(last)give(last,1);
   g[slot]=last===item?'':item;return ''
 }
 function commission(k,lead){
   const m=stateOf(),index=m.active.indexOf(k);
   if(!m.leaders[k]||state.realm.battle)return '먼저 영입하세요.';
   if(m.leaders[k].away||m.leaders[k].hurt)return absent(k);
   if(index<0&&m.active.length>=3)return '세 명까지 출전합니다. 다른 장수를 대기시키세요.';
   if(index>=0)m.active.splice(index,1);
   if(lead)m.active.unshift(k);else if(index<0)m.active.push(k);
   return ''
 }
 function enlistCost(k){
   if(!troops.includes(k))return {};
   return {cash:spec[k][2],[spec[k][1]]:1,...k==='horse'?{rice:2}:{}}
 }
 const limit=()=>12;
 const trainingGrant=()=>D.owned().some(id=>state.villages[id]?.sites.some(b=>b.k==='barracks'&&b.phase==='done'&&b.lv>=2));
 const drillCost=k=>({cash:Math.floor((85+70*(stateOf().level[k]||0))*(trainingGrant()?.8:1)),[spec[k][1]]:1});
 function train(k,drill=false){
   const m=stateOf();
   if(!troops.includes(k)||!built('barracks'))return '기와마을에 병영을 세우세요.';
   if(!drill&&m.army.length>=limit())return '육군은 승선 병력을 포함해 열두 부대까지입니다.';
   if(drill&&(m.level[k]||0)>=3)return '훈련을 모두 마쳤습니다.';
   const e=spend(drill?drillCost(k):enlistCost(k));if(e)return e;
   if(drill)m.level[k]=(m.level[k]||0)+1;
   else m.army.push({id:++m.serial,k,wins:0,ship:0});
   return ''
 }
 // Reservists keep their billets and their individual campaign records.
 function reserve(id){
   const m=stateOf(),u=m.army.find(u=>u.id===id)||m.fleet.find(u=>u.id===id);
   if(!u||state.realm.battle)return '부대를 다시 고르세요.';
   if(u.broken)return '조선소에서 군선을 먼저 수리하세요.';
   if(u.ship)return '승선 병력은 군선과 함께 움직입니다.';
   u.reserve=!u.reserve;return ''
 }
 function discharge(k){
   const m=stateOf(),u=[...m.army].reverse().filter(u=>u.k===k&&!u.ship).sort((a,b)=>a.wins-b.wins)[0];
   if(!u||state.realm.battle)return '육지에 대기 중인 부대가 없습니다.';
   m.army.splice(m.army.indexOf(u),1);give(spec[k][1],1);return ''
 }
 function pack(){
   const m=stateOf();if(m.rations>=8)return '군량 창고에 여덟 꾸러미가 찼습니다.';
   const e=spend({rice:3});if(e)return e;
   m.rations++;return ''
 }
 const bill=k=>k==='panok'?{cash:225,timber:5,iron_ore:1}:{cash:315,timber:6,iron_ore:2,coal:2};
 function commissionShip(k){
   if(!built('shipyard')||!ships.includes(k))return '조선소에서 군선을 건조하세요.';
   const m=stateOf();if(m.fleet.length>=5)return '함대는 다섯 척까지입니다.';
   const e=spend(bill(k));if(e)return e;
   m.fleet.push({id:++m.serial,k,wins:0,guns:0,broken:false});return ''
 }
 const crew=s=>stateOf().army.filter(t=>t.ship===s.id);
 function refit(id,op,archer=null){
   const m=stateOf(),s=m.fleet.find(s=>s.id===id);
   if(!s||!built('shipyard')||state.realm.battle)return '조선소가 필요합니다.';
   if(op==='repair'){
     if(!s.broken)return '이미 수리했습니다.';
     const err=spend({cash:65,timber:2});if(err)return err;s.broken=false
   }else if(op==='gun'){
     if(s.guns>=2)return '한 배에 두 문까지 달 수 있습니다.';
     const e=spend({cannon:1});if(e)return e;s.guns++
   }else if(op==='unmount'){
     if(!s.guns)return '장착된 함포가 없습니다.';s.guns--;give('cannon',1)
   }else if(op==='board'){
     if(crew(s).length>=(s.k==='panok'?2:1))return '궁병 자리가 찼습니다.';
     const u=m.army.find(u=>u.k==='bow'&&!u.reserve&&(archer===null?!u.ship:u.id===archer));
     if(!u)return m.army.some(u=>u.k==='bow'&&u.reserve)?'병영의 대기 궁병을 출전으로 바꾸세요.':'병영에서 궁병을 모집하세요.';
     if(u.ship===s.id)return '이미 이 배에 탑승했습니다.';
     // Only change the soldier's one berth after checking capacity. A failed
     // transfer must leave the previous vessel, veteran record and group intact.
     u.ship=s.id
   }else if(op==='land'){
     const u=archer===null?crew(s).at(-1):crew(s).find(q=>q.id===archer);
     if(!u)return '승선한 궁병이 없습니다.';u.ship=0
   }else if(op==='flag'){
     if(s.broken||s.reserve)return '수리 후 출전하는 군선을 고르세요.';
     m.fleet.splice(m.fleet.indexOf(s),1);m.fleet.unshift(s)
   }else if(op==='retire'){
     if(s.guns||crew(s).length)return '대포와 궁병을 먼저 내리세요.';
     m.fleet.splice(m.fleet.indexOf(s),1);give('timber',2)
   }
   return ''
 }
 const posts={tsushima:['대마도 수군진','대마도 해협',114],hakata:['하카타 포구','하카타 앞바다',151]};
 const label=id=>posts[id]?.[0]||({drill:'육전 훈련',seaTrial:'해전 훈련'})[id]||D.name(id);
 const drill=to=>['drill','seaTrial'].includes(to);
 const sea=(from,to)=>!!posts[to]||to==='seaTrial'||(!drill(to)&&to!==from&&(from==='jeju'||to==='jeju'));
 // Each conquest hardens every enemy still standing by 5%, up to 30%.
 const harder=()=>Math.min(.3,.05*(state.realm?.campaign?.conquests||0));
 const foe=(from,to)=>drill(to)?64:from===to?61:Math.round((posts[to]?.[2]||D.strength[to])*(1+harder()));
 const expedition=id=>['port','jeju','incheon'].includes(id);
 function targets(id){
   if(D.deed(id)?.fallen)return [id];
   const list=D.neighbors(id).filter(k=>!D.deed(k));
   const m=stateOf();
   if(expedition(id)){
     if(!m.posts.tsushima)list.push('tsushima');
     else if(!m.posts.hakata)list.push('hakata')
   }
   return list
 }
 const readyFleet=()=>stateOf().fleet.filter(x=>!x.broken&&!x.reserve);
 const company=()=>stateOf().army.filter(x=>!x.ship&&!x.reserve);
 const active=(k)=>stateOf().active.includes(k);
 // The march screen and the simulation use the same ordered checklist.
 // The optional action only opens the right desk or building preview.
 function checklist(a,to){
   if(state.realm.battle)return ['진행 중인 전투가 있습니다.'];
   if(state.realm.campaign?.march)return ['행군 중인 부대가 있습니다. 도착하면 전투가 열립니다.'];
   if(!D.deed(a.id))return ['다스리는 고을에서 출정하세요.'];
   if(D.deed(a.id).fallen)return to===a.id?[]:['의병을 모아 탈환하세요.'];
   if(drill(to))return [];
   if(!targets(a.id).includes(to))return ['맞닿은 고을을 선택하세요.'];
   if(D.tier(a)<3)return ['출정할 마을을 읍성으로 키우세요.','prepare:growth','승급 조건과 땅 보기'];
   const m=stateOf(),water=sea(a.id,to);
   const works=(kind,label)=>[label+'에서 출전 준비가 필요합니다.','prepare:'+kind,
      a.sites.some(s=>s.k===kind)?label+' 공사 보기':label+' 지을 자리 고르기'];
   if(!m.active.length){
     if(!Object.keys(m.leaders).length&&!built('council'))return works('council','비변사');
     const all=Object.values(m.leaders);
     if(all.length&&all.every(g=>g.away||g.hurt))return ['장수가 모두 토벌에 나갔거나 부상으로 쉬고 있습니다.','tab:bounty','토벌 방 보기'];
     return ['비변사에서 장수를 영입하고 출전시키세요.','tab:leaders','비변사에서 대장 선택']
   }
   if(!water&&!company().length){
     if(!m.army.length&&!built('barracks'))return works('barracks','병영');
     if(m.army.length&&m.army.every(u=>u.ship))return ['궁병이 모두 배에 탔습니다. 병영에서 추가 모집하거나 하선시키세요.','tab:fleet','조선소에서 궁병 내리기'];
     return [m.army.some(u=>!u.ship&&u.reserve)?'병영에서 대기 부대를 출전으로 바꾸세요.':'육군 한 부대 이상을 모집하세요.','tab:army','병영에서 부대 편성']
   }
   if(water&&!readyFleet().length){
     if(!built('shipyard'))return works('shipyard','조선소');
     return [m.fleet.some(s=>!s.broken&&s.reserve)?'조선소에서 대기 군선을 출전으로 바꾸세요.':'조선소에서 전투 가능한 군선을 마련하세요.','tab:fleet','조선소에서 함대 편성']
   }
   if(!m.rations)return free('rice')<3?['출정하려면 군량 한 꾸러미가 필요합니다.','rice','모자란 쌀 시세 보기']:['군량 한 꾸러미를 준비하세요.','pack','쌀 3개로 군량 꾸리기'];
   return []
 }
 const ready=(a,to)=>checklist(a,to)[0]||'';
 // The same stat block powers the muster preview and the units on the battlefield.
 function stats(k,unit={},leader='',water=false,bonuses=true,preview=null){
   // A training host borrows a doctrine, never the player's items, veterans, or drills.
   const m=stateOf(),trial=Array.isArray(bonuses),has=k=>trial?bonuses.includes(k):bonuses&&active(k);
   // Rehearse a single loadout in the inspector without equipping it or touching the save.
   const gearFor=id=>preview&&id===leader?preview:m.leaders[id];
   const flags=bonuses&&!trial?m.active.flatMap(id=>[gearFor(id).seal,gearFor(id).head]):[];
   const g=leader&&bonuses&&!trial?gearFor(leader):null;
   let [,,,hp,hit,delay,speed,reach]=spec[k],crit=0;
   const drill=bonuses&&!trial&&troops.includes(k)?m.level[k]||0:0;
   const learn=1+.113*drill+.04*Math.min(5,unit.wins||0);
   hp*=learn;hit*=learn;
   if(g){
      hp+=({cuirass:60,armor:95})[g.body]||0;
      hit+=({spear:9,gun:13})[g.arm]||0;
      if(water&&g.arm==='bow')reach+=1.4;
     if(k==='guard'){
        if(g.arm==='spear')reach=spec.pike[7];
        if(g.arm==='bow'){reach=spec.bow[7];delay=1.31}
        if(g.arm==='gun'){reach=spec.gun[7];delay=1.86}
     }
     // Growth above level 1 and footwear belong to the officer's own unit.
     const up=gains(leader,g),rank=1+.03*((g.lv||1)-1),[run,luck]=stride[g.feet]||[0,0];
     hp=(hp+9*up.vit)*rank;hit=(hit+1.2*up.str)*rank;
     delay/=1+.012*up.agi;speed*=(1+.006*up.agi)*(1+run);
     crit=.5*up.agi+luck
   }
   if(water){
     if(has('yi')){hp*=1.15;hit*=1.3}
     if(has('jang')){speed*=1.25;if(k==='panok')hp*=1.24}
   }else{
     if(has('kwon'))hp*=1.18;
     if(has('cheok')&&['horse','pike'].includes(k))hit*=1.32;
     if(has('kim')){if(k==='shield')hp*=1.42;if(k==='gun')hit*=1.26}
     if(has('jong')&&k==='gun')hit*=1.22;
     if(has('kang')&&k==='bow'){hit*=1.3;reach*=1.25}
   }
   if(has('chun'))hit*=1.12;
   if(has('so'))hp*=1.1;
   hp*=1+flags.filter(i=>i==='hat').length*.06;
   hit*=1+flags.filter(i=>i==='dokkaebi_bead').length*.05;
   speed*=1+flags.filter(i=>i==='golden_carp').length*.07;
   const guns=unit.guns||0,archers=water&&unit.id?crew(unit):[];
   const trainees=trial&&water?(unit.trainees||0):0;
   const common=(has('chun')?1.12:1)*(1+flags.filter(i=>i==='dokkaebi_bead').length*.05);
   const gunHit=Math.round((k==='turtle'?27:24)*guns*(has('yi')?1.3:1)*(has('jong')?1.22:1)*learn*common);
   const arrowHit=Math.round(archers.reduce((s,u)=>s+11*(1+.11*(m.level.bow||0)+.04*Math.min(5,u.wins)),11*trainees)*(has('yi')?1.3:1)*(has('kang')?1.3:1)*common);
   const gunReach=(k==='turtle'?6.42:7.66)*(has('jang')?1.18:1);
   const arrowReach=5.84*(has('kang')?1.25:1);
   const detail=k==='guard'?{arm:g?.arm||'',body:g?.body||''}:{};
   return {hp:Math.round(hp),hit:Math.round(hit),delay,speed,reach,guns,gunHit,gunReach,crew:archers.length+trainees,arrowHit,arrowReach,...detail,...crit?{crit:Math.round(crit*10)/10}:{}}
 }
 // Each unit records which officer's strategy it follows (corps) and gains
 // that officer's command bonus, and the 전쟁 점수 bonus unless plain (명성 reads the host without it).
 function led(u,corps,plain=false){
   const f=aura(corps)*(plain?1:1+supplyBonus());
   if(f>1){u.hp=Math.round(u.hp*f);u.hit=Math.round(u.hit*f);if(u.gunHit)u.gunHit=Math.round(u.gunHit*f);if(u.arrowHit)u.arrowHit=Math.round(u.arrowHit*f)}
   u.corps=corps;return u
 }
 function column(water,plain=false){
   const ids=stateOf().active;
   if(water)return readyFleet().map((s,i)=>led({...s,flagship:i===0,leader:ids[i]||'',...stats(s.k,s,ids[i],true)},ids[i]||ids[0]||'',plain));
   return [...ids.map(k=>led({k:'guard',id:'leader_'+k,leader:k,...stats('guard',stateOf().leaders[k],k)},k,plain)),
     ...company().map(u=>led({...u,...stats(u.k,u)},corpsOf(u.k),plain))]
 }
 const rate=units=>Math.round(units.reduce((n,u)=>n+u.hp*.041+u.hit/u.delay*.683+(u.gunHit||0)*.283+(u.arrowHit||0)*.56+(u.reach>4?2.4:0),0));
 // 토벌 방 (건-24). A hired officer goes out to a hunting ground for a set time on the town clock (duty) and stands
 // out of the muster meanwhile. 이방 reads the odds from the officer's might against the bounty: only what goes
 // with him counts, his own unit with its level and gear (his corps stay home). 1.5× and over 넉넉함, 1× 해볼 만함,
 // 0.65× 어려움, below that 무모함. The outcome is drawn once as he leaves (Math.random under the odds) and kept with
 // him, so a load never draws again. A win pays money and experience and lights the 봉화 by 15; a loss gives a
 // quarter of the experience and, from the 산도깨비 up, brings him back hurt for a 장 (the hares only get away).
 // He takes a free seat again, the 대장's only if it stands empty. Either way the bounty is posted again a 장
 // later. A save from before it has nobody away.
 // [name, ground, creature art, strength, seconds away, 전, experience, a loss hurts]
 const bounties={
   hare:['산토끼 떼','초보자 사냥터','Bunny',16,20,40,50,false],
   goblin:['산도깨비','태백산맥','Dokkaebi',24,28,80,100,true],
   masks:['탈 도깨비 무리','탈놀이 마당','Totem',36,34,130,170,true],
   jade:['탈 도깨비 우두머리','탈놀이 마당','Jade',56,40,200,260,true]
 };
 // A won hare hunt brings the pelt home too, as the hares caught on foot in the same 초보자 사냥터 do: the
 // 사냥꾼의 부탁 errand (a 목함 at the workshop) and a 철갑 at the forge take it.
 const spoils={hare:['rabbit_pelt',1]};
 const spoil=id=>spoils[id]?goods[spoils[id][0]]+' '+spoils[id][1]:'';
 const chances=[['넉넉함',.9],['해볼 만함',.7],['어려움',.4],['무모함',.15]],pause=60;
 const board=()=>stateOf().board??={};
 function might(k){
   const m=stateOf(),g=m.leaders[k];if(!g)return 0;
   // He goes alone: his own talent and treasures count, the rest of the muster's do not, seated or benched.
   const muster=m.active;m.active=[k];
   try{return rate([led({k:'guard',...stats('guard',g,k)},k)])}finally{m.active=muster}
 }
 function odds(k,id){
   const power=might(k),need=bounties[id]?.[3]||1,r=power/need,step=r>=1.5?0:r>=1?1:r>=.65?2:3;
   return {step,label:chances[step][0],chance:chances[step][1],power,need}
 }
 const onJob=id=>Object.keys(stateOf().leaders).find(k=>stateOf().leaders[k].away?.job===id)||'';
 const absent=k=>heroes[k][0]+(stateOf().leaders[k]?.away?' 장수는 토벌에 나가 있습니다.':' 장수는 부상에서 회복하는 중입니다.');
 function refuse(k,id){
   const g=stateOf().leaders[k],who=onJob(id);
   if(state.academy)return '연습에서는 보낼 수 없습니다.';
   if(!bounties[id])return '토벌을 다시 고르세요.';
   if(!g)return '영입한 장수만 보낼 수 있습니다.';
   if(state.realm.battle)return '전투를 마치세요.';
   if(state.realm.campaign?.march)return '행군 중에는 보낼 수 없습니다.';
   if(g.away||g.hurt)return absent(k);
   if(who)return heroes[who][0]+' 장수가 맡았습니다.';
   if(board()[id]>0)return '다음 장에 다시 붙습니다.';
   return ''
 }
 function send(k,id){
   const e=refuse(k,id);if(e)return e;
   const m=stateOf(),q=bounties[id],seat=m.active.indexOf(k),o=odds(k,id);
   if(seat>=0)m.active.splice(seat,1);
   m.leaders[k].away={job:id,left:q[4],win:Math.random()<o.chance,seat,step:o.step};
   queueNotice('토벌 출발 · '+heroes[k][0]+' · '+q[0]+' · 마을 시계 '+q[4]+'초','war');
   return ''
 }
 // The town desk holds the court-box line until the field shows again, so a result that comes in while managing is
 // told on the desk at once as well: its banner and its line. The 전황 기록 keeps the last twelve (토벌 일지), apart
 // from the battles, which are no 함락전.
 function told(head,line,good,e){
   log(line,'임무');queueNotice(line,'war');
   if(tycoon.editing)tycoon.say(line,{banner:{text:head,at:t,good}});
   const h=stateOf();(h.hunts??=[]).unshift({...e,when:almanac.dated()});if(h.hunts.length>12)h.hunts.length=12
 }
 // Back from a bounty or a wound, an officer who stood in the muster takes the next free seat at its end: the 대장
 // seat only if it stands empty, never one the player has filled meanwhile.
 function reseat(k,at){
   const m=stateOf();
   if(at>=0&&!m.active.includes(k)&&m.active.length<3)m.active.push(k)
 }
 function returned(k,g){
   const a=g.away,q=bounties[a.job],name=heroes[k][0],e={job:a.job,k,win:a.win};
   delete g.away;board()[a.job]=pause;
   if(a.win){
     // Told before the reward line below, whose 봉화 raises a line of its own, so the result's line stands first; the
     // level it brings is reckoned as grant reckons it.
     const rise=g.lv<maxLevel&&g.exp+Math.round(q[6])>=need(g.lv),loot=spoils[a.job];if(loot)give(...loot);
     told('토벌 성공 · '+q[0],'토벌 성공 · '+name+' · '+q[0]+' · +'+q[5]+'전 · 경험치 +'+q[6]+(loot?' · '+goods[loot[0]]+' +'+loot[1]:'')+(rise?' · 레벨 업':''),true,
       {...e,award:q[5],exp:q[6],loot:spoil(a.job)});
     state.money+=q[5];grant(k,q[6]);reseat(k,a.seat);raid.kindle(15);
   }else if(!q[7]){
     grant(k,Math.round(q[6]/4));reseat(k,a.seat);
     told('토벌 실패 · '+q[0],'토벌 실패 · '+name+' · '+q[0]+'를 놓쳤습니다',false,{...e,exp:Math.round(q[6]/4)})
   }else{
     grant(k,Math.round(q[6]/4));g.hurt={left:pause,seat:a.seat};
     told('토벌 실패 · '+q[0],'토벌 실패 · '+name+' 부상 · 한 장 쉽니다',false,{...e,exp:Math.round(q[6]/4),hurt:true});
     once('bounty:hurt',()=>queueNotice('다친 장수는 한 장이 지나면 다시 출전합니다.','war'))
   }
 }
 // Called from tycoon.tick with the town-clock step: officers away and hurt, bounties resting, and the 봉화's
 // five a 장 (counted on the calendar, from the first step after load).
 function duty(dt){
   if(!state?.realm||state.academy||!(dt>0))return;
   if(state.realm.host){
     const m=stateOf(),list=board();
     for(const id of Object.keys(list))if((list[id]-=dt)<=0)delete list[id];
     for(const [k,g] of Object.entries(m.leaders)){
       if(g.away){if((g.away.left-=dt)<=0)returned(k,g)}
       else if(g.hurt&&(g.hurt.left-=dt)<=0){const at=g.hurt.seat,s=heroes[k][0]+' 회복 · 다시 출전할 수 있습니다';delete g.hurt;reseat(k,at);queueNotice(s,'war');if(tycoon.editing)tycoon.say(s)}
     }
   }
   const b=raid.beacon(),day=Math.floor((state.calendar?.t||0)/60);
   b.day??=day;if(day>b.day){raid.kindle(5*(day-b.day));b.day=day}
 }
 // 전쟁 점수 (영-15). Weapons handed to the army count: 장창·각궁 1, 조총 2, 대포 3. Every 20 points is +1% on the
 // hit points and power of the officers' units, the regular troops and the ships we field (led), at most 15%; the
 // 위로 의병 are not supplied troops and fight without it. 명성 and 강적 read the host without it (siege base), so
 // supplying never shrinks a win. 50 · 150 · 300 points: a 조보 and a reward, once (the 군량 prize goes over the
 // usual 8). It is not one of the 임기 말 평가 items.
 const points={spear:1,bow:1,gun:2,cannon:3};
 const score=()=>state?.realm?.host?.score||0;
 const supplyBonus=()=>state?.academy?0:Math.min(15,Math.floor(score()/20))/100;
 const prizes=[[50,'100전',()=>{state.money+=100}],[150,'군량 두 꾸러미',()=>{stateOf().rations+=2}],
   [300,'도깨비 구슬 1개',()=>give('dokkaebi_bead',1)]];
 function supply(item){
   if(state.academy)return '연습에서는 보급할 수 없습니다.';
   if(!points[item])return '무기만 보급할 수 있습니다.';
   const e=spend({[item]:1});if(e)return e;
   const m=stateOf(),from=m.score||0;m.score=from+points[item];
   for(const [n,label,pay] of prizes)if(from<n&&m.score>=n)
     once('score'+n,()=>{pay();gazette.first('score'+n,zone,{n,label,bonus:Math.round(100*supplyBonus())})});
   return ''
 }
 return {bounties,spoils,board,might,odds,onJob,refuse,send,duty,points,prizes,score,supplyBonus,supply,reserve,escortStyle,trainingGrant,heroes,commands,spec,troops,ships,slots,perks,stateOf,built,free,material,shortage,hire,equip,commission,enlistCost,drillCost,train,limit,discharge,pack,bill,commissionShip,crew,refit,posts,label,drill,sea,foe,expedition,targets,readyFleet,company,ready,checklist,stats,column,rate,
   traits,traitName,traitNote,growth,maxLevel,perLevel,need,studyCost,studyGain,resetCost,orders,cues,cueFits,gains,sheet,aura,tacticBonus,grant,allot,respec,study,setPlan,corpsOf,assign,
   ledger,homes,recommended,fee,harder}
})();
