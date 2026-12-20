'use strict';
// An expedition is a serializable world. No render state, DOM references or
// closures are saved. Running the same orders at 4x or at 1x yields the same fight.
const siege=(()=>{
 const A=armory,D=dominion;
 const step=1/30,gate=16.2,flag={x:20.72,y:0},halfWidth=7.15,opening=2.67;
 const limit=(x,a,b)=>Math.max(a,Math.min(b,x));
 const distance=(u,v)=>Math.hypot(u.x-v.x,u.y-v.y);
 const unit=(b,id)=>b.units.find(u=>u.id===id);
 const living=(b,e=0)=>b.units.filter(u=>u.side===e&&u.hp>0&&!u.building);
 const door=b=>b.units[0];
 const ready=b=>door(b).hp<=0;
 const has=(b,k)=>b.command.includes(k);
 const range=b=>b.water?3.12:2.67;
 const shotRange=u=>Math.max(u.reach,u.gunHit?u.gunReach:0,u.arrowHit?u.arrowReach:0);
 const sceneName=b=>b.rescue?'의병 봉기 · '+D.name(b.from):b.to==='drill'?'화성 연무장':b.to==='seaTrial'?'한산도 훈련장':A.posts[b.to]?.[1]||D.pass[b.to];
 const title=u=>u.kindLabel||(u.leader?A.heroes[u.leader][0]+(u.k==='guard'?' 친위대':u.flagship?' · 기함':' · '+A.spec[u.k][0]):A.spec[u.k][0]);
 const barrier=b=>b.water?'항구 방책':'성문';
 const opponents=b=>b.water?'적 수군':'수비대';
 // Troops per unit. The figure on screen is ceil(troops × health ratio).
 const men={shield:120,pike:120,bow:80,gun:80,horse:60,guard:30,panok:40,turtle:40,atake:40};
 const headcount=u=>{const n=u.men??men[u.k]??0;return u.hp>0&&n?Math.ceil(n*u.hp/u.max):0};
 const troops=(b,side)=>living(b,side).reduce((n,u)=>n+headcount(u),0);
 // hits: [battle time, damage this side dealt] over the last few seconds.
 const fresh=()=>[0,1].map(()=>({level:0,press:0,broke:[],hits:[]}));
 function add(b,u,side,x,y,extra={}){
   const p={
    ...u,ref:u.id??null,id:++b.serial,side,x,y,originX:x,originY:y,dx:side?-1:1,dy:0,
    hp:u.hp,max:u.hp,power:u.hit,hitAt:-10,stride:0,move:false,wind:null,swing:-2,
    next:.3+(b.serial*.173)%1.08,load:b.elapsed+.86,loose:b.elapsed+.55,
    radius:b.water?1.092:u.k==='horse'?.693:.549,travel:0,mode:side?'guard':'hold',focus:0,
    away:0,kills:0,dealt:0,men:u.men||men[u.k]||0,poise:100,breaks:0,siege:0,...extra
   };
   b.units.push(p);return p
 }
 function forts(b){
   const f=b.threat,water=b.water;
   add(b,{k:'gate',hp:Math.round((water?2.64:2.88)*f+31),hit:0},1,gate,0,
      {building:true,kindLabel:barrier(b),radius:1.19});
   if(b.water){
     for(const sign of [-1,1]){
      add(b,{k:'tower',hp:Math.round(49+f*.39),hit:Math.round(7+f*.092),reach:6.59,delay:3.38},1,gate,4.55*sign,
        {building:true,kindLabel:'항구 포대',radius:1.11})
     }
   }
 }
 // New rulers can try a commander before they recruit. Rivals and relief
 // never inherit that trial loadout, even when a borrowed practice is saved.
 const officers=water=>water?['yi','jang','jong','kang','so','chun','gyebaek']:['kwon','cheok','kim','so','gyebaek','chun','kang','jong'];
 function loan(water,rescue,trainer){
   const types=water?['turtle','panok']:rescue?['shield','shield','pike','bow','bow','gun']:['guard','horse','shield','pike','gun','bow'];
   return types.map((k,i)=>{
     const desc=water?{guns:i?2:1,trainees:i?2:1}:{};
     const stats=A.stats(k,desc,'',water,trainer?[trainer]:false);
     if(!i&&trainer)return {k,...stats,leader:trainer,flagship:water};
     return {k,...stats,kindLabel:(rescue?'의병 ':'훈련 ')+A.spec[k][0]}
   })
 }
 // 위로 의병 (건-18): one band of n volunteers that stands like infantry, thinner when few came.
 function levy(n){
   const s=A.stats('shield',{},'',false,false);
   return {k:'shield',...s,hp:Math.round(s.hp*(.35+.65*n/40)),men:n,militia:n,kindLabel:'의병 '+n+'명'}
 }
 // Preview and deployment must agree including crews, damage to ships and leaders on reserve.
 // Militia waiting in the ledger join the next real land battle (a relief rising too), never practice.
 function roster(a,to,borrow=false,choice=''){
   const water=A.sea(a.id,to),m=A.stateOf(),rescue=a.id===to;
   const temp=rescue||A.drill(to)&&(borrow||!m.active.length||!(water?A.readyFleet():A.company()).length);
   const trainer=temp&&!rescue?(officers(water).includes(choice)?choice:officers(water)[0]):'';
   const list=temp?loan(water,rescue,trainer):A.column(water);
   // base: the same host without the 전쟁 점수 bonus, read by 명성 and 강적 (settle).
   const plain=temp?[...list]:A.column(water,true);
   const n=water||A.drill(to)||state.academy?0:state.realm.campaign?.militia||0;
   // The 위로 의병 are volunteers, not supplied troops: no 전쟁 점수 bonus.
   if(n){const l=levy(n);list.push(l);plain.push(l)}
   return {water,rescue,temp,trainer,list,base:A.rate(plain)}
 }
 function deploy(b,allies){
   const sea=b.water;
   const decks={horse:0,guard:1,shield:2,pike:3,turtle:0,panok:1,bow:5,gun:4};
   const col=[...allies].sort((u,v)=>decks[u.k]-decks[v.k]);
   const count=sea?3:5;
   for(let i=0;i<col.length;i++){
     const u=col[i],j=Math.floor(i/count),n=Math.min(col.length-j*count,count);
     const spread=sea?3.56:2.207;
     const x=(sea?4.83:4.791)-(sea?3.517:1.83)*j;
     const y=(i%count-(n-1)*.5)*spread;
     add(b,u,0,x,y)
   }
 }
 function defenders(b,reinforce=false){
   const sea=b.water,f=b.threat;
   const tiers=f>=140?4:f>=115?3:f>=95?2:f>=75?1:0;
   const order=sea?[[11.83,-1.32],[11.38,3.013],[8.94,-4.38],[20.49,3.287],[20,-3.70]]:
     [[10.43,-1.643],[11.25,2.614],[14.14,-.158],[12.289,-4.65],[13.48,4.743],[9.337,.504],[14.114,-2.454],[10.214,4.399],[8.69,-3.55]];
   const wave=sea?[[21.91,-3.819],[21.67,3.374]]:[[21.85,2.261],[21.57,-2.458],[22.18,.014]];
   const count=reinforce?(sea?+(tiers>=2)+(tiers>=3):1+ +(tiers>=1)+ +(tiers>=3)):
      sea?[1,2,3,3,4][tiers]:[3,4,6,8,9][tiers];
   const list=reinforce?wave:order;
   for(let i=0;i<count;i++){
     const k=sea?'atake':(reinforce?['guard','bow','shield']:['pike','shield','bow','horse','gun','pike','bow','guard','shield'])[i];
     const stat=A.stats(k,{},'',sea,false);
     stat.hp=Math.round(stat.hp*(sea?(0.835+f*.0034):(0.753+f*.0035)));
     stat.hit=Math.round(stat.hit*((sea?0.84:0.887)+f*.00264));
     if(sea&&f>=110){stat.gunHit=Math.round(7+f*.12);stat.gunReach=6.135;stat.guns=1}
     const [x,y]=list[i];
     add(b,{k,...stat},1,x,y,{alert:reinforce,kindLabel:k==='guard'?'성문 수문장':k==='atake'?(A.posts[b.to]?'일본 수군':'적 판옥대'):'적 '+A.spec[k][0]})
   }
 }
 function open(a,to,borrow=false,choice=''){
   const why=A.ready(a,to);if(why)return why;
   const {water,rescue,temp,trainer,list,base}=roster(a,to,borrow,choice);
   const practice=A.drill(to),host=A.stateOf(),r=state.realm,joined=list.find(u=>u.militia)?.militia||0;
   const command=trainer?[trainer]:temp?[]:[...host.active];
   // A campaign battle runs itself by each officer's strategy. The academy
   // stays a lesson in direct command.
   const plans=Object.fromEntries(command.map(k=>[k,{...(temp?{order:'charge',cue:'now'}:host.leaders[k].plan)}]));
   const b={v:1,from:a.id,to,practice,water,rescue,temp,command,
     threat:A.foe(a.id,to),might:A.rate(list),base,serial:0,units:[],fx:[],shots:[],elapsed:0,carry:0,
     secret:false,commandUntil:0,phase:'plan',limit:practice?180:rescue?135:150,
     capture:0,need:5,rivals:false,recruits:false,speed:1,selected:[],groups:{},shout:0,boost:0,
     heal:0,provisions:practice||rescue?2:0,count:0,result:null,alerts:[],rally:null,
     number:(r.turns||0)+1,formation:'line',dropped:0,
     auto:!state.academy&&host.auto!==false,feed:host.feed!==false,plans,tick:0,
     tactic:temp?0:A.tacticBonus(command[0]),surge:fresh(),wake:{},militia:joined};
   if(joined)A.ledger().militia=0;
   if(has(b,'so'))b.need=3;
   forts(b);deploy(b,list);defenders(b);
   b.selected=living(b).map(u=>u.id);
   // Each officer on the field fills an awakening gauge as his own unit is hit.
   // Strength above level 1 (근력) deepens the poise damage that unit deals.
   for(const u of living(b))if(u.leader&&!b.wake[u.leader]){
     b.wake[u.leader]={gauge:0,until:0,used:0};
     const g=!temp&&host.leaders[u.leader];if(g)u.str=A.gains(u.leader,g).str
   }
   if(!temp){
     const prior=host.groups?.[water?'sea':'land']||{};
     for(const key of Object.keys(prior)){
       const ids=living(b).filter(p=>prior[key].includes(p.ref)).map(p=>p.id);
       if(ids.length)b.groups[key]=ids
     }
   }
   if(!practice&&!rescue){host.rations--;D.deed(a.id).shipped++}
   r.battle=b;
   return ''
 }
 function message(b,s){
   b.alerts.unshift({msg:s,at:b.elapsed});
   if(b.alerts.length>5)b.alerts.length=5
 }
 function effect(b,kind,x,y,length,data={}){
   b.fx.push({kind,x,y,start:b.elapsed,end:b.elapsed+length,...data})
 }
 function selected(b){return living(b).filter(u=>b.selected.includes(u.id))}
 function select(b,ids,extend=false){
   const old=extend?b.selected:[];
   b.selected=living(b).filter(u=>old.includes(u.id)||ids.includes(u.id)).map(u=>u.id)
 }
 function group(b,key,assign){
   if(assign){
     const team=selected(b);
     if(team.length)b.groups[key]=team.map(u=>u.id);else delete b.groups[key];
     // Battle IDs vary with spawn order. Campaign references survive changes
     // in equipment, promotions and disembarkation between battles. Militia
     // have no reference and are not remembered.
     if(!b.practice&&!b.rescue){
       const m=A.stateOf(),navy=b.water?'sea':'land',refs=team.map(u=>u.ref).filter(r=>r!=null);
       const orders=(m.groups??={})[navy]??={};
       if(refs.length)orders[key]=refs;else delete orders[key]
     }
     return
   }
   if(b.groups[key])select(b,b.groups[key])
 }
 function config(b,k){if(['line','wedge','file'].includes(k))b.formation=k}
 function targets(b,ids,pt){
   const n=ids.length,cols=b.formation==='file'?2:b.formation==='wedge'?3:b.water?3:5;
   const gap=b.water?2.785:1.605;
   const pts=ids.map((u,index)=>{
     const row=Math.floor(index/cols),count=Math.min(n-row*cols,cols);
     const col=index%cols-(count-1)*.5;
     const w=b.formation==='wedge'&&row%2===0?Math.abs(col)*.677:0;
     return {x:pt.x-(row-.5*Math.floor((n-1)/cols)+w)*gap,y:pt.y+col*gap}
   });
   const low=Math.min(...pts.map(p=>p.y)),high=Math.max(...pts.map(p=>p.y));
   const left=Math.min(...pts.map(p=>p.x)),right=Math.max(...pts.map(p=>p.x));
   for(const p of pts){
     p.y+=Math.max(0,-halfWidth-low)-Math.max(0,high-halfWidth);
     p.x+=Math.max(0,.631-left)-Math.max(0,right-22.71)
   }
   return pts
 }
 function arrange(b,point){
   if(b.phase!=='plan')return '배치는 교전 전에만 바꿀 수 있습니다.';
   const team=selected(b).sort((a,c)=>a.y-c.y);
   if(!team.length)return '먼저 배치할 부대를 고르세요.';
   let pts=targets(b,team,point),max=Math.max(...pts.map(p=>p.x)),min=Math.min(...pts.map(p=>p.x));
   if(max-min>5.786)return '좁은 대형입니다. 부대를 나누어 배치하세요.';
   for(const p of pts){
     p.x-=Math.max(0,max-6.47);
     if(living(b).some(q=>!team.includes(q)&&distance(q,p)<q.radius*(b.water?2.23:1.9)))return '다른 부대와 겹칩니다. 빈 곳에 놓으세요.'
   }
   for(let i=0;i<pts.length;i++){
     const u=team[i];u.x=pts[i].x;u.y=pts[i].y;u.mode='hold';u.focus=0;u.goal=null
   }
   return ''
 }
 function order(b,op,point=null,all=false){
   if(b.result)return '';
   const units=(all?living(b):selected(b)).sort((a,c)=>a.y-c.y);
   if(!units.length)return '아군을 선택하세요.';
   const enemy=op==='focus'&&unit(b,point);
   if(op==='focus'&&(!enemy||!enemy.hp||!enemy.side))return '공격할 적을 고르세요.';
   if(op==='move'&&!ready(b)&&point.x>gate-1)return barrier(b)+'을 먼저 파괴하세요.';
   if(op==='move'&&Math.abs(point.x-gate)<1.04&&Math.abs(point.y)>opening-.3)return '통로 안쪽이나 바깥쪽을 선택하세요.';
   if(op==='move'||op==='back'){
     if(op==='back')point={x:3.36,y:0};
     const pts=targets(b,units,point);
     for(const u of units){
       const p=pts.sort((a,c)=>distance(u,a)-distance(u,c)).shift();
       if(!ready(b)&&p.x>gate-1)p.x=gate-1.294;
       if(Math.abs(p.x-gate)<1.28&&Math.abs(p.y)>opening-u.radius*.5)p.x=gate+Math.sign(p.x-gate||-1)*1.452;
       u.goal=p;u.lastOrder=b.elapsed;u.mode='move';u.focus=0;u.wind=null
     }
     b.rally={...point,at:b.elapsed}
   }else for(const u of units){
      u.focus=enemy?.id||0;u.mode=enemy?'focus':op;u.goal=null;
      if(op==='hold')u.wind=null
   }
   return ''
 }
 const special=(b,k)=>b.command[0]===k&&b.commandUntil>b.elapsed;
 // An awakened officer lifts his own unit and every unit that follows him.
 const awake=(b,u)=>{const w=!u.side&&b.wake?.[u.corps||u.leader||b.command[0]];return !!w&&w.until>b.elapsed};
 function awaken(b,k){
   if(b.phase!=='fight')return '교전 중에 사용할 수 있습니다.';
   const w=b.wake?.[k],u=living(b).find(q=>q.leader===k);
   if(!w)return '이번 전투에 나온 장수가 아닙니다.';
   if(!u)return '장수의 부대가 전투 불능입니다.';
   if(w.until>b.elapsed)return '이미 각성했습니다.';
   if(w.gauge<100)return '각성 게이지가 아직 차지 않았습니다. 장수 부대가 맞을수록 찹니다.';
   w.gauge=0;w.until=b.elapsed+6;w.used++;
   for(const q of living(b))if(awake(b,q))effect(b,'wake',q.x,q.y,1.1);
   message(b,A.heroes[k][0]+'　·　각성! 6초간 모든 능력 +15%, 버팀 감소 절반');
   return ''
 }
 // Use the same prerequisite at muster and after casualties. An order with
 // no compatible unit must not consume the commander's one use.
 function restriction(id,water,team){
   if(!water&&(id==='yi'||id==='jang'))return '해전에서만 쓸 수 있는 전술입니다.';
   if((id==='yi'||id==='jong'&&water)&&!team.some(u=>u.gunHit))return '함포를 장착한 군선이 필요합니다.';
   if(id==='kang'&&!team.some(u=>water?u.arrowHit:u.k==='bow'||u.arm==='bow'))
     return water?'군선에 궁병을 태우세요.':'궁병이나 각궁을 든 친위대가 필요합니다.';
   if(id==='jong'&&!water&&!team.some(u=>u.k==='gun'||u.arm==='gun'))return '조총병이나 조총을 든 친위대가 필요합니다.';
   return ''
 }
 function technique(b){
   const id=b.command[0],allies=living(b),leader=allies.find(q=>q.leader===id);
   if(b.phase!=='fight')return '교전을 시작한 뒤 사용하세요.';
   if(!id||!A.commands[id])return '대장이 필요합니다.';
   if(b.secret)return '이번 전투에 이미 대장 전술을 사용했습니다.';
   if(!leader)return '대장의 부대가 전투 불능입니다.';
   const problem=restriction(id,b.water,allies);if(problem)return problem;
   if(id==='yi'||id==='kang'){
     // A rank that is stunned or broken cannot join the volley.
     const cannon=id==='yi',shooters=allies.filter(u=>!(u.stun>b.elapsed)&&(cannon?u.gunHit:u.k==='bow'||u.arm==='bow'||u.arrowHit));
     let count=0;
     for(const u of shooters){
       const radius=cannon?u.gunReach:b.water?u.arrowReach:u.reach;
       const goal=unit(b,u.focus);
       const valid=q=>q&&q.hp&&q.side&&strikeable(b,u,q,radius);
       const v=valid(goal)?goal:b.units.filter(valid).sort((x,y)=>distance(x,u)-distance(y,u))[0];
       if(!v)continue;
       face(u,v.x-u.x,v.y-u.y);u.swing=b.elapsed;
       if(!cannon&&b.water)u.loose=b.elapsed+1.427;
       strike(b,u,v,cannon?'shell':'arrow',cannon?u.gunHit:b.water?u.arrowHit:u.power);
       if(!cannon)b.shots.at(-1).hold=2;
       count++
     }
     if(!count)return '공격 가능한 적이 없습니다. 더 가까이 가서 사용하세요.'
   }else if(id==='so'){
     if(allies.every(u=>u.hp===u.max))return '피해를 입은 부대가 없습니다.';
     for(const u of allies){
       const n=Math.min(u.max-u.hp,Math.round(u.max*.2));if(!n)continue;
       effect(b,'heal',u.x,u.y,1.04,{value:n});u.hp+=n
     }
   }else if(id==='chun'){
     if(b.shout<=b.elapsed&&b.heal<=b.elapsed)return '재사용 대기 중인 명령이 없습니다.';
     b.shout=0;b.heal=0
   }else{
     if(id==='kwon'&&!b.units.some(q=>q.building&&q.hp))return '깨뜨릴 방어 시설이 없습니다.';
     if(id==='cheok')for(const u of allies)if(u.k==='horse')u.travel=3;
     b.commandUntil=b.elapsed+({kwon:8,cheok:6,kim:5,gyebaek:5,jang:6,jong:7})[id]+(b.tactic||0)
   }
   b.secret=true;
   for(const u of allies)effect(b,'cheer',u.x,u.y,.947);
   message(b,A.heroes[id][0]+'　·　'+A.commands[id][0]+' 발동!')
   return ''
 }
 function power(b,kind){
   if(b.phase!=='fight')return '교전 중에 사용할 수 있습니다.';
   const team=living(b);
   if(kind==='secret')return technique(b);
   if(kind==='call'){
     if(b.elapsed<b.shout)return '지휘를 다시 준비 중입니다.';
     b.shout=b.elapsed+(has(b,'chun')?16:20);b.boost=b.elapsed+7;
     for(const u of team)effect(b,'cheer',u.x,u.y,.847);
     message(b,'진군 나팔 · 7초간 전군 위력 +35%, 속도 +25%')
   }else if(kind==='food'){
     if(b.elapsed<b.heal)return '재정비 중입니다.';
     if(team.every(u=>u.hp===u.max))return '모든 아군이 온전합니다.';
     if(!supplies(b))return '예비 군량이 없습니다.';
     if(b.rescue||b.practice)b.provisions--;
     else{A.stateOf().rations--;D.deed(b.from).shipped++}
     b.count++;
     for(const u of team){
       const n=Math.min(u.max-u.hp,Math.round(u.max*(has(b,'so')?.4:.25)));
       if(!n)continue;
       effect(b,'heal',u.x,u.y,1.04,{value:n});u.hp+=n
     }
     b.heal=b.elapsed+13;message(b,'군량 지급 · 생존 부대의 체력 회복')
   }
   return ''
 }
 const supplies=b=>b.practice||b.rescue?b.provisions:A.stateOf().rations;
 function hold(b){if(b.phase==='fight')b.phase='pause'}
 function resume(b){if(!b.result)b.phase='fight'}
 // Only part of the gate spans the channel after it breaks. Constrain all
 // movement here including collision pushes and mounted charge knockback.
 function slide(b,u,x,y){
   y=limit(y,-halfWidth,halfWidth);x=limit(x,.45,22.976);
   const across=gate-u.x,margin=.637+u.radius*.504;
   if(Math.abs(y)>opening-u.radius*.578||!ready(b)){
     if(across>=0)x=Math.min(x,gate-margin);else x=Math.max(x,gate+margin);
     if(ready(b)&&Math.abs(across)<margin&&Math.abs(u.y)<=opening-u.radius*.578){
       x=limit(u.x,.45,22.976);y=u.y
     }
   }
   u.x=x;u.y=y
 }
 function face(u,dx,dy){
   const m=Math.hypot(dx,dy);if(m>.002){u.dx=dx/m;u.dy=dy/m}
 }
 function walk(b,u,v,dt){
   let x=v.x,y=v.y;
   if(v.k==='gate')y=limit(u.y,-1.918,1.918);
   else if(v.k==='tower')x+=u.x<gate?-.914:.914;
   else if((x-gate)*(u.x-gate)<0&&ready(b)){
     // Approach a portal on the near side first. Avoid sliding along its wall.
     const front=Math.sign(u.x-gate),allow=opening-u.radius*.685;
     if(Math.abs(u.y)>allow){
       x=gate+front*(1.38+u.radius*.23);y=limit(y,-allow+.46,allow-.46)
     }else if(Math.abs(u.x-gate)<1.646||Math.abs(y)>allow){
       x=gate-front*1.822;y=limit(y,-allow+.318,allow-.318)
     }
   }
   const m=Math.hypot(x-u.x,y-u.y);if(m<.045)return;
   const rate=u.side?1:(b.boost>b.elapsed?1.25:1)*(special(b,'cheok')?1.4:special(b,'jang')?1.5:1)*(awake(b,u)?1.15:1);
   const inc=Math.min(m,u.speed*dt*rate);
   const px=u.x,py=u.y;
   face(u,x-px,y-py);
   slide(b,u,px+u.dx*inc,py+u.dy*inc);
   const length=Math.hypot(u.x-px,u.y-py);
   u.move=length>.0015;u.stride+=length/(b.water?3.5:u.k==='horse'?3.015:2.16);u.travel+=length
 }
 function spread(b){
   const units=b.units;
   for(let i=0;i<units.length-1;i++){
     const a=units[i];if(a.building||!a.hp)continue;
     for(let j=i+1;j<units.length;j++){
       const c=units[j];if(c.building||!c.hp)continue;
       const r=a.radius+c.radius;
       const dx=a.x-c.x,dy=a.y-c.y;
       if(Math.abs(dx)>=r||Math.abs(dy)>=r)continue;
       const d=Math.hypot(dx,dy);if(d>=r)continue;
       const k=(r-d)*.35/(d||1),x=d?dx*k:0,y=d?dy*k:.084;
       slide(b,a,a.x+x,a.y+y);slide(b,c,c.x-x,c.y-y)
     }
   }
 }
 const tiny=u=>u.k==='gate'?1:u.k==='tower'?.879:0;
 const gap=(u,q)=>q.k==='gate'?Math.hypot(u.x-q.x,Math.max(0,Math.abs(u.y)-1.975))-.463:distance(u,q)-tiny(q);
 // Units can shoot over the gate but melee cannot reach through it.
 function strikeable(b,u,q,r){
   if(gap(u,q)>r)return false;
   if(!q.building&&r<3.5&&(u.x-gate)*(q.x-gate)<0&&(!ready(b)||Math.abs(u.y)>opening||Math.abs(q.y)>opening))return false;
   return true
 }
 function nearby(b,u,guard=false){
   let best=null,d=Infinity;
   const reach=shotRange(u);
   for(const q of b.units){
     if(u.side===q.side||!q.hp)continue;
     if(q.building&&u.side)continue;
     const behind=!q.building&&(q.x-gate)*(u.x-gate)<0&&!ready(b);
     if(behind&&!strikeable(b,u,q,reach))continue;
     const gapTo=gap(u,q);
     if(guard&&!strikeable(b,u,q,reach))continue;
     if(!guard&&gapTo>Math.max(reach+.84,b.water?7.69:5.463))continue;
     // Exposed bow and gun crews have priority over static fortifications.
     const value=gapTo+(q.building?2.867:0)-(q.k==='horse'&&(u.k==='pike'||u.arm==='spear')?1.213:0);
     if(value<d){best=q;d=value}
   }
   return best
 }
 function choose(b,u){
   if(u.side){
     const near=nearby(b,u);
     if(near)u.alert=true;
     if(!u.alert&&!ready(b))return null;
     if(near)return near;
     let goal=null,d=Infinity;
     for(const q of b.units)if(!q.side&&q.hp&&((q.x-gate)*(u.x-gate)>=0||ready(b))){
        const g=distance(u,q);if(g<d){goal=q;d=g}
     }
     return goal
   }
   if(u.mode==='hold')return nearby(b,u,true);
   if(u.mode==='focus'){
     const v=unit(b,u.focus);
     if(v?.hp){
       if(!ready(b)&&!v.building&&v.x>gate&&!strikeable(b,u,v,shotRange(u)))return door(b);
       return v
     }
     u.mode='march';u.focus=0
   }
   return nearby(b,u)||(!ready(b)?door(b):null)
 }
 // Momentum (기세) belongs to a side. A side presses while, over the last two
 // seconds of battle time, it dealt damage and dealt more than it took. Land
 // and sea share the rule, so ships firing from range press too; blows on the
 // gate, palisade and batteries count. Only one side can press at a time. Six
 // seconds of pressing raise a stage; losing a unit or two routs in three
 // seconds resets it.
 const span=2;
 const pressure=(b,side)=>b.surge[side].hits.reduce((n,[at,d])=>b.elapsed-at<span-1e-9?n+d:n,0);
 const pushing=(b,side)=>{const mine=pressure(b,side);return mine>0&&mine>pressure(b,1-side)};
 function falter(b,side){
   const s=b.surge[side];
   if(s.level)effect(b,'surge',0,0,1.4,{side,value:0});
   s.level=0;s.press=0;s.broke=[]
 }
 function press(b){
   for(const s of b.surge)while(s.hits.length&&b.elapsed-s.hits[0][0]>=span-1e-9)s.hits.shift();
   const push=[0,1].map(side=>pushing(b,side));
   for(const side of [0,1]){
     const s=b.surge[side];
     if(s.level>=3||!push[side])continue;
     s.press+=step;
     if(s.press+1e-9<6)continue;
     s.press=Math.max(0,s.press-6);s.level++;
     effect(b,'surge',0,0,1.8,{side,value:s.level});
     if(!side)message(b,'기세 '+s.level+' · 피해 +'+6*s.level+'%'+(s.level>=2?' · 원거리 감점 해제':''))
   }
 }
 // Poise (버팀) recovers after 1.5 seconds untouched; a broken rank stands
 // still for 1.6 seconds and comes back at 60, then shrugs off poise damage
 // for one second so it is not routed again the moment it rises.
 function steady(b){
   for(const u of b.units){
     if(u.building||!u.hp)continue;
     u.poise??=100;
     if(u.brokeUntil){if(b.elapsed+1e-9>=u.brokeUntil){u.brokeUntil=0;u.poise=60;u.regroup=b.elapsed+1}continue}
     if(b.elapsed-u.hitAt>=1.5&&u.poise<100)u.poise=Math.min(100,u.poise+12*step)
   }
 }
 function hurt(b,source,q,amount,kind,crit=false){
   if(!q||!q.hp)return;
   const surge=b.surge[source.side].level;
   amount*=1+.06*surge;
   if(awake(b,source))amount*=1.15;
   if(awake(b,q))amount/=1.15;
   if(!q.side&&special(b,'kim'))amount*=.5;
   if(!q.side&&special(b,'jang')&&kind==='shell')amount*=.4;
   // From the second stage of momentum, shields and armoured hulls no longer blunt missiles.
   if(surge<2){
     if(q.k==='shield'&&kind==='arrow')amount*=.55;
     if(q.k==='turtle'&&['arrow','ball','shell'].includes(kind))amount*=.679
   }
   if(q.building){
     if(special(b,'kwon'))amount*=1.75;
     if(source.k==='gun'||source.arm==='gun')amount*=1.56;
     if(kind==='shell')amount*=1.37;
     if(!b.water&&has(b,'kwon'))amount*=1.24;
     if(b.water&&has(b,'jong')&&q.k==='gate')amount*=1.25
   }
   if((source.k==='pike'||source.arm==='spear')&&q.k==='horse')amount*=2;
   const floor=!q.side&&special(b,'gyebaek')?1:0;
   const n=Math.min(q.hp-floor,Math.max(1,Math.round(amount)));
   if(!n)return;
   q.hp-=n;q.hitAt=b.elapsed;q.alert=true;source.dealt+=n;
   if(q.k==='gate')source.siege=(source.siege||0)+n;
   effect(b,'harm',q.x,q.y,.61,{side:q.side,value:n,upper:q.building?2.64:1.92,off:(b.serial+q.id+source.id)%3,...crit?{crit:true}:{}});
   let lost=n,rout=false;
   if(!q.building&&q.hp&&!q.brokeUntil&&!(q.regroup>b.elapsed+1e-9)){
     q.poise=Math.max(0,(q.poise??100)-n/q.max*250*(1+(source.str||0)/100)*(awake(b,q)?.5:1));
     if(!q.poise){
       // 대열 붕괴: the rank halts, loses 6% more and the side may lose its momentum.
       rout=true;q.brokeUntil=b.elapsed+1.6;q.stun=Math.max(q.stun||0,q.brokeUntil);q.wind=null;q.breaks=(q.breaks||0)+1;
       const extra=Math.min(q.hp-floor,Math.round(q.max*.06));
       if(extra>0){q.hp-=extra;source.dealt+=extra;lost+=extra}
       effect(b,'rout',q.x,q.y,1.2,{side:q.side,value:extra});
       const s=b.surge[q.side];
       s.broke=s.broke.filter(at=>b.elapsed-at<3);s.broke.push(b.elapsed);
       if(s.broke.length>=2)falter(b,q.side)
     }
   }
   const log=b.surge[source.side].hits,last=log.at(-1);
   if(last&&last[0]===b.elapsed)last[1]+=lost;else log.push([b.elapsed,lost]);
   const w=!q.side&&q.leader&&b.wake?.[q.leader];
   if(w)w.gauge=Math.min(100,w.gauge+lost/q.max*100+(rout?25:0));
   if(!q.hp){
     if(!q.building)falter(b,q.side);
     // kills counts the gate and towers too (the rating reads it); razed keeps them apart, so a unit's 격파 on the
     // report is enemy units alone, the same count as the report's own 적 격파.
     source.kills++;if(q.building)source.razed=(source.razed||0)+1;q.sunk=b.elapsed;q.wind=null;
     effect(b,q.building?'collapse':b.water?'foam':'fall',q.x,q.y,.864);
     if(q.k==='gate'){
       message(b,barrier(b)+' 파괴! 안쪽 깃발로 진격하세요.');
       defenders(b,true);b.recruits=true;
       for(const p of living(b))if(p.mode==='focus'&&p.focus===q.id){p.mode='march';p.focus=0}
     }
     if(!q.side)b.dropped++
   }
 }
 // A grown officer lands critical blows. The roll comes from the battle clock,
 // so replays and fast-forward stay identical.
 const roll=(b,u)=>((u.id*7919+Math.round(b.elapsed*30)*31+b.dropped*17)%1000)/10;
 function strike(b,u,q,kind,base){
   if(!q?.hp)return;
   let amount=base,crit=false;
   if(!u.side){
     if(b.boost>b.elapsed)amount*=1.35;
     if(special(b,'jong')&&(kind==='shell'||kind==='ball'))amount*=1.6;
     if(has(b,'gyebaek')&&u.hp<=u.max*.5)amount*=1.5;
     if(u.crit&&roll(b,u)<u.crit){amount*=1.7;crit=true}
   }
   if(kind==='steel'){
     if(!strikeable(b,u,q,u.reach+.426))return;
     const charge=(u.k==='horse'||u.k==='turtle')&&u.travel>=2.7;
     if(charge){
       amount*=u.k==='horse'?1.805:1.53;
       if(u.k==='horse'&&!u.side&&has(b,'cheok'))amount*=1.3;
       effect(b,'charge',q.x,q.y,.48)
     }
     u.travel=0;hurt(b,u,q,amount,kind,crit);
     effect(b,'slash',q.x,q.y,.275,{dx:u.dx,dy:u.dy});
     return
   }
   const duration=limit(distance(u,q)/(kind==='ball'?21:kind==='shell'?10.38:9.314),.127,1.043);
   const x=q.x+(q.building?-.41:0),y=q.k==='gate'?limit(u.y,-1.6,1.6)*.61:q.y;
   const arch=b.water&&kind==='arrow'&&u.crew>0;
   const reach=arch?u.k==='turtle'?1.463:.941:0;
   b.shots.push({src:u.id,dst:q.id,kind,amount,...crit?{crit}:{},x:u.x,y:u.y,x1:x,y1:y,t:b.elapsed,at:b.elapsed+duration,
     prowX:reach*u.dx,prowY:reach*u.dy,twin:arch&&u.crew>1,high:u.building?1.664:arch?(u.k==='panok'?1.47:.812):b.water?1.24:1.034});
   if(kind==='ball'||kind==='shell')effect(b,'smoke',u.x+u.dx*1.042,u.y+u.dy*1.042,.54,{side:u.side})
 }
 function impacts(b){
   for(let i=b.shots.length-1;i>=0;i--){
     const p=b.shots[i];if(p.at>b.elapsed)continue;
     const src=unit(b,p.src),dst=unit(b,p.dst);
     b.shots.splice(i,1);
     if(p.kind==='shell'){
       // A broadside strikes a patch of water. Fast-moving ships can dodge the splash.
       effect(b,'blast',p.x1,p.y1,.693);
       for(const q of b.units)if(q.hp&&q.side!==src.side){
         const d=Math.hypot(p.x1-q.x,p.y1-q.y);
         if(q===dst&&q.building||d<1.984)hurt(b,src,q,p.amount*(q===dst?1:.42),p.kind,p.crit&&q===dst)
       }
     }else if(dst.hp){
       hurt(b,src,dst,p.amount,p.kind,p.crit);
       if(p.hold&&dst.hp&&!dst.building){dst.stun=b.elapsed+p.hold;dst.wind=null}
     }
   }
 }
 function act(b,u,dt){
   const time=b.elapsed;
   u.move=false;
   if(u.k==='gate'||u.stun>time)return;
   if(u.wind){
     if(time<u.wind.at)return;
     const w=u.wind;u.wind=null;
     strike(b,u,unit(b,w.target),w.kind,w.amount)
   }
   if(!b.water&&time-u.swing<.497)return;
   if(u.mode==='move'&&u.goal){
     if(distance(u,u.goal)>.193&&time-(u.lastOrder||0)<11){
       walk(b,u,u.goal,dt);return
     }
     u.mode='hold';u.goal=null;u.travel=0
   }
   const v=u.building?nearby(b,u,true):choose(b,u);
   if(!v){
     if(!u.side&&u.mode==='march'&&ready(b)&&distance(u,flag)>range(b)*.47)walk(b,u,flag,dt);
     return
   }
   face(u,v.x-u.x,v.y-u.y);
   const pace=awake(b,u)?1/1.15:1;
   if(b.water&&u.gunHit&&time>=u.load&&strikeable(b,u,v,u.gunReach)){
     u.load=time+2.916*pace;
     strike(b,u,v,'shell',u.gunHit)
   }
   if(b.water&&u.arrowHit&&time>=u.loose&&strikeable(b,u,v,u.arrowReach)){
     u.loose=time+1.427*pace;
     strike(b,u,v,'arrow',u.arrowHit)
   }
   if(strikeable(b,u,v,u.reach)){
     if(time>=u.next){
       const weapon=u.arm||u.k;
       const kind=weapon==='gun'?'ball':weapon==='bow'||u.k==='panok'?'arrow':u.k==='tower'||u.k==='atake'?'shell':'steel';
       u.next=time+u.delay*pace;u.swing=time;
       u.wind={kind,target:v.id,amount:u.power,at:time+(b.water?.144:.289)}
     }
   }else if(!u.building&&u.mode!=='hold')walk(b,u,v,dt)
 }
 // Automatic battle: every half second each unit follows its officer's
 // strategy, and the commander's tactic, the war drum and rations fire by rule.
 const engaged=(b,allies)=>allies.some(u=>b.units.some(q=>q.side&&q.hp&&gap(u,q)<Math.max(4,shotRange(u)+.5)));
 // 압박 판단 (건-19): a unit ringed by three foes, or one that has just lost 65% of its strength, leans
 // away from the charge for three seconds whatever its officer ordered. Bows, guns and ships hold
 // and shoot; the rest fall back 2.4 tiles toward their own line (inside the fort, to the gate),
 // unless a foe stands behind them or there is no room: then they hold and fight where they are.
 // Two calm seconds follow before another episode. Heavy losses rattle a unit once, never while its
 // officer is awakened or his gauge is full: that moment belongs to the awakening.
 function pressured(b,u){
   if(u.pressed>b.elapsed)return true;
   if(b.elapsed<(u.calm||0))return false;
   const crowd=b.water?4.2:2.6,close=b.units.filter(q=>q.side&&q.hp&&!q.building&&distance(u,q)<crowd);
   const w=b.wake?.[u.corps||u.leader||b.command[0]],rising=!!w&&(w.until>b.elapsed||w.gauge>=100);
   const shaken=!u.rattled&&!rising&&u.hp<=u.max*.35;
   if(close.length<3&&!shaken)return false;
   if(shaken)u.rattled=true;
   u.pressed=b.elapsed+3;u.calm=u.pressed+2;u.focus=0;u.goal=null;
   const shoot=shotRange(u)>3.5;
   let x=Math.max(.9,u.x-2.4);if(u.x>gate)x=Math.max(x,gate+1.45);
   const stand=!shoot&&(u.x-x<.3||close.some(q=>q.x<u.x-.3));
   if(shoot||stand)u.mode='hold';
   else{u.mode='move';u.goal={x,y:u.y};u.lastOrder=b.elapsed;u.wind=null}
   effect(b,'press',u.x,u.y,1.2,{value:shoot?1:stand?2:0});
   return true
 }
 function steer(b){
   if(!b.auto||b.phase!=='fight'||b.result)return;
   if((b.tick=(b.tick||0)+1)%15!==1)return;
   const allies=living(b),broke=ready(b),lead=b.command[0];
   const fallback=b.plans?.[lead]||{order:'charge',cue:'now'};
   const near=(u,list)=>list.sort((x,y)=>distance(u,x)-distance(u,y))[0];
   for(const u of allies){
     if(pressured(b,u))continue;
     const plan=b.plans?.[u.corps||u.leader]||fallback;
     let mode='march',focus=0;
     if(plan.order==='hold'&&!broke&&b.elapsed<25)mode='hold';
     else if(plan.order==='breach'){
       const v=near(u,b.units.filter(q=>q.side&&q.hp&&q.building));
       if(v){mode='focus';focus=v.id}
     }else if(plan.order==='snipe'){
       const v=near(u,b.units.filter(q=>q.side&&q.hp&&!q.building&&shotRange(q)>3.5));
       if(v){mode='focus';focus=v.id}
     }
     if(mode==='focus'){if(u.mode!=='focus'||u.focus!==focus){u.mode='focus';u.focus=focus;u.goal=null}}
     else if(u.mode!==mode){u.mode=mode;u.focus=0;u.goal=null;if(mode==='hold')u.wind=null}
   }
   const fight=engaged(b,allies);
   const health=allies.reduce((n,u)=>n+u.hp,0)/Math.max(1,allies.reduce((n,u)=>n+u.max,0));
   if(lead&&!b.secret&&b.plans?.[lead]&&!b.rescue){
     const cue=b.plans[lead].cue;
     if(fight&&(cue==='now'||cue==='crisis'&&health<.6||cue==='gate'&&broke))technique(b)
   }
   if(fight&&b.elapsed>=b.shout)power(b,'call');
   // An officer awakens once his gauge is full and his own unit is below half
   // health. Judge that before the rations below heal him.
   for(const k of Object.keys(b.wake||{})){
     const w=b.wake[k],u=allies.find(q=>q.leader===k);
     if(u&&w.gauge>=100&&w.until<=b.elapsed&&u.hp<u.max*.5)awaken(b,k)
   }
   if(b.feed&&health<.5&&b.elapsed>=b.heal&&supplies(b))power(b,'food')
 }
 function setPlan(b,k,field,value){
   if(!b.plans?.[k])return '이번 전투에 나온 장수가 아닙니다.';
   const list=field==='order'?A.orders:A.cues;
   if(!list[value])return '알 수 없는 전략입니다.';
   if(field==='cue'&&!A.cueFits(k,value))return '공성 독려는 성문·방책이 서 있을 때만 쓸 수 있습니다.';
   b.plans[k][field]=value;b.tick=0;
   if(!b.temp&&A.stateOf().leaders[k])A.setPlan(k,field,value);
   message(b,A.heroes[k][0]+'　·　'+(field==='order'?'전략 '+A.orders[value][0]:'전술 시점 '+A.cues[value][0]));
   return ''
 }
 function provision(b,on){
   b.feed=!!on;
   if(!b.temp)A.stateOf().feed=b.feed;
   message(b,b.feed?'군량 자동 · 체력이 절반 아래면 군량을 씁니다.':'군량 자동 끔 · 군량을 아낍니다.');
   return ''
 }
 function automate(b,on){
   if(b.result)return '';
   b.auto=!!on;b.tick=0;
   if(!b.temp)A.stateOf().auto=b.auto;
   message(b,b.auto?'자동 전투 · 장수들이 전략대로 싸웁니다.':'직접 지휘 · 부대를 골라 명령하세요.');
   return ''
 }
 // After the battle every allied unit is rated. Fallen units count as killed in
 // action; the missing men of surviving units are wounded and will recover.
 function appraise(b,win){
   const ours=b.units.filter(u=>!u.side),top=win?5:3;
   const list=ours.map(u=>{
     const used=u.leader&&b.wake?.[u.leader]?b.wake[u.leader].used:0;
     return {id:u.id,dealt:u.dealt,named:!!u.leader,score:Math.round((u.kills*3+(u.siege||0)/50+(u.hp?5:0)+2*used-2*(u.breaks||0))*10)/10}
   }).sort((x,y)=>y.score-x.score||y.dealt-x.dealt);
   // Stars follow the rank of each distinct score, so equal scores earn equal
   // stars. Officers are real people: their units never drop below two stars,
   // and neither does any unit that scored at least as well as one of them.
   const marks=[...new Set(list.map(x=>x.score))],floor=Math.min(...list.filter(x=>x.named).map(x=>x.score));
   const rank=score=>{const i=marks.indexOf(score);return top-(marks.length>1?Math.round(2*i/(marks.length-1)):0)};
   return {
     dead:ours.filter(u=>!u.hp).reduce((n,u)=>n+(u.men??men[u.k]??0),0),
     hurt:ours.filter(u=>u.hp).reduce((n,u)=>n+(u.men??men[u.k]??0)-headcount(u),0),
     ratings:list.map(({id,score})=>({id,score,stars:Math.max(rank(score),score>=floor?2:1)}))
   }
 }
 function finish(b,win,reason){
   if(b.result)return;
   const alive=living(b);
   const r=state.realm,m=A.stateOf(),d=D.deed(b.from);
   const report={number:b.number,win,reason,to:b.to,from:b.from,water:b.water,
    elapsed:Math.round(b.elapsed),tax:0,occupied:false,award:0,broken:0,veterans:0,fallen:b.dropped,
    kills:b.units.filter(u=>u.side&&!u.hp&&!u.building).length,razed:b.units.filter(u=>u.side&&!u.hp&&u.building).length,survivors:alive.length,
    flag:Math.min(b.need,b.capture),practice:b.practice,rescue:b.rescue,...appraise(b,win)};
   b.phase='over';b.result=report;b.shots=[];b.fx=[];
   if(b.practice)return;
   // Commit once before opening the results window. Loading this screen cannot
   // distribute the same prize twice, nor remit taxes on an abandoned expedition.
   r.turns=b.number;d.fought++;const shut=d.fallen;
   if(!b.rescue){
     for(const q of b.units){
       if(q.side||q.k==='guard')continue;
       const member=(b.water?m.fleet:m.army).find(v=>v.id===q.ref);
       if(!member)continue;
       if(b.water&&!q.hp){member.broken=true;report.broken++}
       const crew=b.water?A.crew(member):[];
       for(const v of [member,...crew]){
         if(q.hp&&win&&v.wins<5){v.wins++;report.veterans++}
         if(!q.hp)v.wins=Math.max(0,v.wins-1)
       }
     }
     for(const key of b.command){
       const u=alive.find(q=>q.leader===key);
       if(win&&u)m.leaders[key].wins++
     }
     // Officers who took the field earn experience; a fallen officer earns half.
     report.growth=b.command.filter(key=>m.leaders[key]).map(key=>{
       const g=m.leaders[key],mine=b.units.find(q=>!q.side&&q.leader===key);
       const exp=Math.round(((win?b.threat*1.5+80:b.threat*.5+30)+15*(mine?.kills||0))*(mine?.hp?1:.5));
       const from=g.lv,up=A.grant(key,exp);
       return {k:key,exp,from,to:from+up}
     })
   }
   settle(b,win,report,m);
   if(win){
     d.losses=0;d.fallen=false;d.wins++;
     if(!b.rescue){
       if(A.posts[b.to])m.posts[b.to]=b.number;
       else r.lands[b.to]=D.fresh();
       report.award=Math.round(b.threat*1.75);state.money+=report.award
     }
   }else if(!b.rescue){
     d.stolen+=d.hold;report.tax=d.hold;d.hold=0;d.losses++;
     if(d.losses>=2){d.fallen=true;report.occupied=true}
   }
   r.chronicle.unshift(report);if(r.chronicle.length>24)r.chronicle.length=24;
   // 조보: the realm's first battle won (a 의병 rising that retakes its own town is the 탈환 only), first town fallen,
   // first town retaken.
   if(win&&!b.rescue)gazette.first('win',b.from,report);
   // 봉화 (건-24): a battle won lights the 남한산성 beacon by 40.
   if(win&&!b.rescue)raid.kindle(40);
   if(win&&shut)gazette.first('retake',b.from,report);
   if(report.occupied)gazette.first('fall',b.from,report)
 }
 // 원정 장부 (건-18). A defeat or a timed-out draw gathers 위로 의병: two volunteers for every market
 // day (60 s of town clock) since the last 위로, at least 4 once a full day has passed, 40 waiting at
 // most, for the next land battle. A victory brings the home town fame (평판) of 6 × enemy/own strength
 // (0.5 to 3; 강적 from 1.5). A conquest recommends the officer of a neighbouring land (천거) and hardens
 // the enemy still standing. A relief rising, won or lost, settles nothing but the militia who joined it.
 const around=to=>A.posts[to]?[...D.towns.filter(A.expedition),...Object.keys(A.posts).filter(k=>k!==to)]:
   [...D.neighbors(to),...(A.expedition(to)?['tsushima']:[])];
 function settle(b,win,report,m){
   const c=A.ledger(),now=state.calendar?.t||0;
   if(b.militia)report.joined=b.militia;
   if(b.rescue)return;
   if(!win){
     const days=Math.floor((now-c.solace)/60);
     if(days<1){report.solace=0;report.militia=c.militia;return}
     const total=Math.min(40,c.militia+limit(2*days,4,40));
     report.solace=total-c.militia;report.militia=total;c.militia=total;c.solace=now;return
   }
   // A battle saved before the 전쟁 점수 has no base; its might had no bonus in it.
   const odds=limit(b.threat/Math.max(1,b.base??b.might),.5,3),trade=state.villages?.[b.from]?.trade;
   report.fame=Math.round(6*odds);report.strong=odds>=1.5;
   if(trade)trade.fame=Math.min(100,(trade.fame||0)+report.fame);
   c.conquests++;report.harder=Math.round(100*A.harder());
   const pick=around(b.to).map(id=>Object.keys(A.homes).find(k=>A.homes[k]===id)).find(k=>k&&!m.leaders[k]&&!c.recruits.includes(k));
   if(pick){c.recruits.push(pick);report.recruit=pick}
 }
 function frame(b){
   b.elapsed+=step;
   b.fx=b.fx.filter(f=>f.end>b.elapsed);
   steer(b);
   impacts(b);
   for(const u of b.units)if(u.hp)act(b,u,step);
   spread(b);steady(b);press(b);
   const allies=living(b);
   if(!allies.length){finish(b,false,'전원 퇴각');return}
   if(b.elapsed>=b.limit){finish(b,false,'점령 시간 초과');return}
   if(!ready(b))return;
   const taken=allies.some(p=>distance(p,flag)<range(b));
   b.rivals=living(b,1).some(p=>distance(p,flag)<range(b));
   if(taken&&!b.rivals){
     b.capture+=step;
     if(b.capture+1e-6>=b.need){b.capture=b.need;finish(b,true,'깃발 점령')}
   }else if(!taken)b.capture=Math.max(0,b.capture-step*1.56)
 }
 // A battle saved before momentum and awakening existed starts them now, with
 // a gauge for every officer still on the field.
 function migrate(b){
   b.surge??=fresh();for(const s of b.surge)s.hits??=[];
   if(!b.wake){b.wake={};for(const u of living(b))if(u.leader)b.wake[u.leader]??={gauge:0,until:0,used:0}}
 }
 function advance(b,dt){
   if(b?.phase!=='fight')return;
   migrate(b);
   b.carry+=dt*b.speed;
   while(b.carry>=step-1e-9&&b.phase==='fight'){
     b.carry-=step;frame(b)
   }
 }
 function retreat(b){if(b&&!b.result)finish(b,false,'작전 중단')}
 function aftermath(b){
   if(!b.result)return '';
   const next=b.result.win&&!b.practice&&!b.rescue&&!A.posts[b.to]?b.to:b.from;
   state.realm.battle=null;return next
 }
 return {gate,flag,halfWidth,opening,range,title,shotRange,unit,living,door,ready,barrier,opponents,sceneName,officers,roster,open,advance,
   arrange,hold,resume,retreat,aftermath,selected,select,group,config,order,power,supplies,has,restriction,setPlan,automate,provision,
   men,headcount,troops,hurt,pushing,awake,awaken,appraise,migrate}
})();
