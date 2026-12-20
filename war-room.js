'use strict';
// Village and battlefield never simulate simultaneously. All armament and
// combat effects are committed to the primary save, including a battle in progress.
const warRoom=(()=>{
 const D=dominion,A=armory,S=siege,F=fieldView,O=createWarOffice(),root=$('warUI');
 const {tile,pic,portrait,mark}=O;
 const btl=()=>state?.realm?.battle;
 let o,a,active=false,loading=false,drag=null,toast='',expires=0,timer=0,turn=0,confirm=false,shown=null;
 const set=(id,s)=>{const el=$(id);if(el&&el._previous!==s){el._previous=s;el.innerHTML=s}};
 const num=n=>n.toLocaleString('ko-KR');
 const stars=n=>'<em class="stars" aria-label="별 '+n+'개">'+'★'.repeat(n)+'<s>'+'☆'.repeat(5-n)+'</s></em>';
 const message=(msg,bad=false)=>{
    const el=$('warTip');
    if(el){el.textContent=msg;el.classList.toggle('warn',bad)}
    else{toast=msg;expires=t+3.7}
    if(bad)sfx.play('fail')
 };
 // Use native CSS pixels for the desks. The world camera keeps its original
 // logical grid and pointer math while a wide window gains usable space.
 function sizeDesk(){
   const z=Math.min(innerWidth/962,innerHeight/590,Math.max(1,Math.min(innerWidth/1450,innerHeight/930)));
   root.style.setProperty('--desk-scale',z/scale);
   root.style.setProperty('--desk-w',innerWidth/z+'px');
   root.style.setProperty('--desk-h',innerHeight/z+'px')
 }

 function manual(){
   const guide=$('deskManual'),el=$('warOffice');
   if(!el)return;
   if(guide){guide.remove();el.inert=false;el.querySelector('.manual')?.focus({preventScroll:true});return}
   el.inert=true;
   root.insertAdjacentHTML('beforeend','<div id="deskManual">'+O.guide()+'</div>');
   $('deskManual').querySelector('button').focus()
 }
 function office(msg='',bad=false){
   sizeDesk();
   const pane=[o.tab,({leaders:o.leader,bounty:o.job,army:o.army,fleet:o.ship,march:o.target})[o.tab]||''].join(':');
   const scroll=pane===o.pane?root.querySelector('.warDesk aside')?.scrollTop:0;
   const list=pane.split(':')[0]===o.pane?.split(':')[0]?root.querySelector('.warDesk>div')?.scrollTop:0;
   o.pane=pane;
   root.innerHTML=O.office(o,a);
   if(o.tab==='leaders')firstTip('council');
   if(o.tab==='bounty')firstTip('bounty');
   O.plotMap(o,a);
   if(scroll)root.querySelector('.warDesk aside').scrollTop=scroll;
   if(list)root.querySelector('.warDesk>div').scrollTop=list;
   if(msg)message(msg,bad);
   save()
 }
 function open(v,tab='march',to){
   if(active)return;
   a=v;active=true;confirm=false;toast='';expires=0;
   const m=A.stateOf(),fallen=D.deed(a.id).fallen;
   keys.clear();root.hidden=false;world.style.cursor='default';$('townUI').style.visibility='hidden';
   o={leader:m.active[0]||Object.keys(m.leaders)[0]||'yi',tab:fallen?'march':tab,
      ship:m.fleet[0]?.id||0,army:'shield',lend:false,
      job:'hare',hunter:m.active[0]||Object.keys(m.leaders).find(k=>!m.leaders[k].away&&!m.leaders[k].hurt)||Object.keys(m.leaders)[0]||'',
      target:fallen?a.id:to||A.targets(v.id)[0]||'drill',confirm:''};
   if(btl()){sizeDesk();S.hold(btl());enter();return}
   office()
 }
 function close(){
   if(btl())return;
   turn++;active=false;drag=null;loading=false;confirm=false;toast='';
   root.innerHTML='';root.hidden=true;$('townUI').style.visibility='';
   keys.clear();
   if(!state)return;
   if(state.academy){tycoon.leave();home();return}
   tycoon.refresh();save();render()
 }
 function call(act){
   if(loading||!active||!act)return;
   if(btl()){command(act);return}
   const [op,k]=act.split(':'),m=A.stateOf();
   if(op==='guide'){manual();return}
   if($('deskManual'))return;
   if(op==='close'){close();return}
   if(state.academy&&!['target','trainer','start'].includes(op))return;
   if(state.academy&&op==='target'&&!A.drill(k))return;
   if(op==='report'&&o.tab==='record'){O.readReport(o,+k);sound(520);return}
   if(op==='prepare'){close();tycoon.prepareMarch(k);return}
   if(op==='rice'){requisition('rice',Math.max(1,3-A.free('rice')));return}
   if(op==='market'){requisition(k||({army:A.spec[o.army][1],fleet:'cannon',leaders:'gun'})[o.tab]||'rice',1,!k);return}
   if(op==='switch'&&D.deed(k)){close();tycoon.manage(k);return}
   let err='',note='',line='';
   if((op==='release'||op==='respec'||act==='refit:retire')&&o.confirm!==act){
     o.confirm=act;office('확인 버튼을 한 번 더 누르면 실행합니다.');return
   }
   o.confirm='';o.justEquipped='';
   switch(op){
    case 'tab':
     if(!O.tabs[k])return;
     if(D.deed(a.id).fallen&&!['march','record'].includes(k))return;
     o.tab=k;break;
    case 'vacancy':{
      const waiting=Object.keys(m.leaders).find(id=>!m.active.includes(id)&&!m.leaders[id].away&&!m.leaders[id].hurt);
      o.tab='leaders';o.leader=waiting||Object.keys(A.heroes).find(id=>!m.leaders[id])||o.leader;
      note=waiting?'대기 중인 장수를 골라 출전시킬 수 있습니다.':'원하는 장수를 영입하면 빈 자리에 배치됩니다.';
      break
    }
    case 'leader':o.tab='leaders';o.leader=k;line=sayings.general(k);break;
    case 'sheet':if(['stats','gear','plan'].includes(k))o.sheet=k;break;
    case 'stat':err=A.allot(o.leader,k);note=A.traitName[k]+' +1 · 남은 보너스 '+(m.leaders[o.leader]?.pts??0);break;
    case 'study':{
      const g=m.leaders[k],lv=g?.lv;
      err=A.study(k);note=A.heroes[k][0]+' 수련 · '+(g&&g.lv>lv?'레벨 업! Lv.'+g.lv+' · 보너스 +'+A.perLevel*(g.lv-lv):'경험치 '+(g?.exp??0)+' / '+A.need(g?.lv||1));
      break
    }
    case 'respec':err=A.respec(k);note='보너스 점수를 돌려받았습니다. 다시 나눠 주세요.';break;
    case 'order':case 'cue':err=A.setPlan(o.leader,op,k);note=A.heroes[o.leader][0]+' · '+(op==='order'?'전략 '+A.orders[k]?.[0]:'전술 시점 '+A.cues[k]?.[0]);break;
    case 'corps':err=A.assign(k,o.leader);note=A.spec[k]?.[0]+' → '+A.heroes[o.leader][0]+' 배속'+(m.active.includes(o.leader)?'':' · 출전시키면 지휘합니다');break;
    case 'job':if(A.bounties[k])o.job=k;break;
    case 'hunter':if(m.leaders[k])o.hunter=k;break;
    // The bounty runs on the town clock, which stands while the 군영 is open or the town is paused (멈춤).
    case 'send':err=A.send(o.hunter,o.job);if(!err)note=A.heroes[o.hunter][0]+' · '+A.bounties[o.job][0]+' 토벌 출발 · 마을 시계로 '+A.bounties[o.job][4]+'초 뒤 돌아옵니다. 군영을 닫아야 시계가 갑니다.';break;
    case 'supply':err=A.supply(k);if(!err)note=goods[k]+' 보급 · 전쟁 점수 '+A.score()+' · 군 전력 +'+Math.round(100*A.supplyBonus())+'%';break;
    case 'mode':m.auto=k!=='manual';note=m.auto?'자동 전투 · 장수들이 전략대로 싸웁니다.':'직접 지휘 · 전장에서 부대에 명령합니다.';break;
    // The first officer hired is the one the 토벌 board offers to send, at once (it read o.hunter from opening).
    case 'hire':err=A.hire(k);if(!err&&(!m.leaders[o.hunter]||m.leaders[o.hunter].away||m.leaders[o.hunter].hurt))o.hunter=k;note=A.heroes[k][0]+' 영입 · 지휘 자리를 정하세요.';break;
    case 'toggle':case 'lead':err=A.commission(k,op==='lead');note='출전 장수 구성을 바꾸었습니다.';break;
    case 'gear':err=A.equip(o.leader,k);if(!err)o.justEquipped=k;note=goods[k]+(Object.values(m.leaders[o.leader]).includes(k)?' 착용 · '+A.perks[k]:' 해제');break;
    case 'branch':o.army=k;break;
    case 'reserve':{
      const id=+k,u=[...m.army,...m.fleet].find(q=>q.id===id);
      err=A.reserve(id);
      if(!err)note=A.spec[u.k][0]+' '+id+(A.ships.includes(u.k)?'호':'군')+(u.reserve?' · 출전에서 제외했습니다.':' · 다음 전투에 출전합니다.');
      break
    }
    case 'release':err=A.discharge(k);note='부대를 해산하고 무기를 회수했습니다.';break;
    case 'recruit':case 'drill':err=A.train(k,op==='drill');note=A.spec[k][0]+(op==='drill'?' 공동 훈련 완료':' 한 부대가 합류했습니다.');break;
    case 'build':err=A.commissionShip(k);if(!err)o.ship=m.fleet.at(-1).id;note=A.spec[k][0]+' 진수 · 함포와 궁병을 배치하세요.';break;
    case 'ship':o.tab='fleet';o.ship=+k;break;
    case 'archers':o.tab='army';o.army='bow';break;
    case 'berth':{
      const u=m.army.find(s=>s.k==='bow'&&s.id===+k);
      if(!u)return;
      const leave=u.ship===o.ship,old=u.ship;
      err=A.refit(o.ship,leave?'land':'board',u.id);
      note='궁병 '+u.id+'군 · '+(leave?old+'호 하선':(old?old+'호에서 ':'')+o.ship+'호 승선');
      break
    }
    case 'refit':
     err=A.refit(o.ship,k);note=({gun:'함포를 장착했습니다.',board:'궁병을 한 부대 태웠습니다.',unmount:'대포를 회수했습니다.',land:'궁병이 육군에 합류했습니다.',flag:'기함을 바꾸었습니다.',retire:'함선을 해체했습니다.',repair:'수리를 마쳤습니다.'})[k];
     if(!err&&k==='retire')o.ship=m.fleet[0]?.id||0;
     break;
    case 'pack':err=A.pack();note='쌀 3개로 군량 한 꾸러미를 만들었습니다.';break;
    case 'mark':
     if(k===a.id&&!D.deed(k).fallen){message('이곳은 출정지입니다. 인접 고을이나 모의 훈련을 고르세요.');return}
     if(D.deed(k)?.fallen&&k!==a.id){close();tycoon.manage(k);return}
     if(D.deed(a.id).fallen){message('먼저 이곳을 탈환하세요.');return}
     if(!A.targets(a.id).includes(k)&&!D.held(k)&&!m.posts[k]){
       if(A.posts[k])note='인천·부산·제주의 읍성에서 대마도, 하카타 순서로 나아갑니다.';
       else{const base=D.baseOf(k);note=base?D.name(base)+'에서 출정하세요. 지도에서 출정할 고을을 눌러 옮길 수 있습니다.':'이웃 고을의 영지를 먼저 확보하세요.'}
       message(note,true);return
     }
     o.target=k;o.tab='march';o.lend=false;break;
    case 'target':o.tab='march';o.target=k;o.lend=false;o.trainer='';break;
    case 'trainer':if(A.drill(o.target)&&S.officers(o.target==='seaTrial').includes(k))o.trainer=k;break;
    case 'cycle':{
      if(!A.drill(o.target))return;
      const {water,trainer}=S.roster(a,o.target,o.lend,o.trainer);
      if(!trainer)return;
      const ids=S.officers(water);
      o.trainer=ids[(ids.indexOf(trainer)+Number(k)+ids.length)%ids.length];
      note=A.heroes[o.trainer][0]+'　·　'+A.heroes[o.trainer][3];break
    }
    case 'lend':o.lend=!o.lend;break;
    case 'start':
     // An expedition marches first (campaign.js); practice and relief open at once.
     if(campaign.marches(a,o.target)){err=campaign.depart(a,o.target);if(!err){sound(730);close();return}break}
     err=S.open(a,o.target,o.lend,o.trainer);
     if(!err){save();enter();return}
     break;
    default:return
   }
   if(!err)sound(note?730:424);
   office(err||note||line,!!err)
 }
 // Battle effects and their cues (sfx.js); each cue keeps its own limit, measured in event time, not render rate.
 const cues={slash:'hit',smoke:'volley',blast:'blast',collapse:'gate'};
 async function enter(){
   const b=btl(),session=++turn;
   toast='';expires=0;loading=true;confirm=false;timer=0;shown=null;F.reset();
   root.innerHTML='<div class="battleLoading">'+S.sceneName(b)+'　·　진형을 갖추고 있습니다</div>';
   try{await Promise.all([F.load(b),F.background(b)])}
   catch(e){
      if(session!==turn)return;
      root.innerHTML='<div class="battleLoading">전장 그림을 불러오지 못했습니다. '+esc(e.message)+' '+tile('retryLoad','다시 불러오기')+'</div>';
      loading=false;return
   }
   if(!active||session!==turn)return;
   loading=false;S.migrate(b);buildHUD(b);
   // An automatic battle needs no deployment; the officers start at once.
   if(b.auto&&b.phase==='plan')S.resume(b);
   hud(b);F.draw(b);if(b.result)ending(b)
 }
 function buildHUD(b){
   const lead=b.command[0],order=A.commands[lead];
   const wakes=Object.keys(b.wake||{});
   root.innerHTML='<div id="front" aria-label="실시간 전장"></div>'+
    (lead?'<div id="frontSpecial">'+tile('secret',portrait(lead)+'<span><small>'+A.heroes[lead][0]+'　·　R</small><b>'+order[0]+'</b></span>','',order[1])+'<p>'+order[1]+'</p></div>':'')+
    // Awakening: the portrait glows once the officer's gauge is full.
    (wakes.length?'<div id="frontWake">'+wakes.map(k=>tile('wake:'+k,portrait(k)+'<span><small>'+A.heroes[k][0]+'</small><b></b><i><u></u></i></span>','',
       A.heroes[k][0]+' 각성 · 장수 부대가 맞을수록 찹니다. 가득 차면 눌러 6초간 모든 능력 +15%')).join('')+'</div>':'')+
    '<div id="frontTop"><div class="frontName">'+mark(b.water?'fleet':'march')+'<div><small>'+(b.practice?'모의 훈련':b.rescue?'의병 탈환전':b.water?'해상 함락전':'육상 함락전')+'</small><strong>'+S.sceneName(b)+'</strong></div></div>'+
    '<div id="frontGoal"></div><div id="frontTime"></div><div class="actions">'+
    (state.academy?'':tile('auto','자동','battleMode','자동 전투와 직접 지휘 바꾸기'))+
    tile('pause','시작','battlePause')+[1,2,4].map(n=>tile('speed:'+n,'×'+n)).join('')+tile('retreat',b.practice?'훈련 종료':'후퇴','danger')+'</div></div>'+
    '<div id="frontTools">'+tile('inspect','이름')+tile('aim','목표','','성문과 점령지 보기 · Tab')+tile('smaller','−')+tile('fit','전체 보기')+tile('bigger','＋')+tile('help',mark('help')+' 조작','', '전장 조작법 · F1')+'</div>'+
    '<div id="frontOrder"></div><div id="frontHint"></div>'+
    '<div id="frontBar"><div id="selection"></div><div id="squads">'+
       b.units.filter(u=>!u.side).map(u=>tile('unit:'+u.id,(u.leader&&u.k==='guard'?portrait(u.leader):pic(u.k,u.guns))+'<em hidden></em><i><b></b></i>', 'member',S.title(u))).join('')+
       '</div><div class="toolbar">'+tile('all',mark('group')+'전체 <kbd>A</kbd>')+tile('march',mark('more')+'선택 진격 <kbd>G</kbd>')+
       tile('stop',mark('army')+'사수 <kbd>S</kbd>')+tile('fallback',mark('fallback')+'후방 이동')+
       tile('shape','횡대')+tile('call','지휘')+tile('food','군량')+tile('forward',mark('advance')+'전군 진격 <kbd>F</kbd>','mainAction')+'</div>'+
       // Automatic battle: one button per officer; pressing it cycles the strategy.
       '<div class="autoBar">'+(b.command.length?b.command.map((k,i)=>tile('plan:'+k,portrait(k)+'<span><small>'+(i?'부장':'대장')+' '+A.heroes[k][0]+'</small><b></b></span>','autoPlan','눌러서 '+A.heroes[k][0]+'의 전략 바꾸기')).join(''):
         '<p>의병은 장수 없이 돌격합니다.</p>')+
         tile('feed',mark('bag')+'<span><small>군량 자동</small><b></b></span>','autoFeed','체력이 절반 아래면 군량을 씁니다')+'</div></div><div id="battleModal" hidden></div>';
   const count=$('squads').children.length;
   $('squads').style.setProperty('--cols',Math.ceil(count/2));
   if(count>=10)$('squads').classList.add('many');
   const field=$('front');
   field.oncontextmenu=e=>e.preventDefault();
   field.onpointerdown=e=>{
      if(confirm)return;
      e.preventDefault();const [x,y]=pos(e);
      if(e.button===2){direct(x,y);return}
      if(e.button!==0&&e.button!==1)return;
      drag={x,y,id:e.pointerId,pan:e.button===1||e.altKey,oldX:x,oldY:y,shift:e.shiftKey};
      field.setPointerCapture(e.pointerId)
   };
   field.onpointermove=e=>{
     const [x,y]=pos(e);
     if(drag?.pan){
        F.shift(x-drag.oldX,y-drag.oldY);drag.oldX=x;drag.oldY=y;field.style.cursor='grabbing';return
     }
     const u=S.unit(b,F.pointer(x,y));
     field.style.cursor=u?.side?'crosshair':u?'pointer':'default';
     if(drag&&Math.hypot(drag.x-x,drag.y-y)>6)F.marquee(drag)
   };
   field.onpointerup=e=>{
     if(!drag||drag.id!==e.pointerId)return;
     const [x,y]=pos(e),q=drag;drag=null;F.marquee(null);
     if(q.pan){field.style.cursor='default';return}
     if(Math.hypot(q.x-x,q.y-y)>6){
        const ids=F.inRect(b,q,{x,y});S.select(b,ids,q.shift)
     }else{
        const u=S.unit(b,F.over(x,y));
        if(!u||u.side)direct(x,y);
        else if(q.shift&&b.selected.includes(u.id))S.select(b,b.selected.filter(i=>i!==u.id));
        else S.select(b,[u.id],q.shift)
     }
     hud(b)
   };
   field.ondblclick=e=>{
     const [x,y]=pos(e),u=S.unit(b,F.over(x,y));
     if(u&&!u.side)S.select(b,S.living(b).filter(q=>q.k===u.k).map(q=>q.id));hud(b)
   };
   field.onpointercancel=()=>{drag=null;F.clear()};
   field.onpointerleave=()=>{if(!drag)F.clear()};
   field.onwheel=e=>{e.preventDefault();F.magnify(e.deltaY<0?1:-1,...pos(e))}
 }
 const autoNote='자동 전투 중입니다. 위의 [직접 지휘]를 누르면 명령할 수 있습니다.';
 function direct(x,y){
    const b=btl(),u=S.unit(b,F.over(x,y)),point=F.hitTest(x,y);
    if(!point&&!u)return;
    if(b.auto){message(autoNote);return}
    let err;
    if(u?.side&&u.hp)err=S.order(b,'focus',u.id);
    else if(point){
      if(S.ready(b)&&Math.hypot(point.x-S.flag.x,point.y-S.flag.y)<2.34)err=S.order(b,'march');
      else if(b.phase==='plan'&&point.x<6.61)err=S.arrange(b,point);
      else err=S.order(b,'move',point)
    }
    if(err)message(err,true);else sound(348);
    hud(b)
 }
 const delay=(time,b)=>Math.max(0,Math.ceil(time-b.elapsed));
 const unitMode={march:'진격',guard:'수비',focus:'집중 공격',hold:'사수',move:'이동'};
 function hud(b){
   if(loading||!$('frontGoal'))return;
   const prep=b.phase==='plan',paused=b.phase!=='fight';
   const finished=!!b.result;
   const allies=S.living(b),enemies=S.living(b,1),goal=S.ready(b),sel=S.selected(b);
   const action=(k,val,lit=false)=>{
     const btn=root.querySelector('[data-war="'+k+'"]');
     if(btn._label!==val){btn._label=val;btn.innerHTML=val}
     btn.classList.toggle('chosen',lit)
   };
   // Troop totals run down toward the real figure instead of jumping.
   const real=[S.troops(b,0),S.troops(b,1)];
   shown=shown?shown.map((n,i)=>n===real[i]?n:n+Math.sign(real[i]-n)*Math.max(1,Math.ceil(Math.abs(real[i]-n)*.3))):real;
   const surge=i=>{const n=b.surge?.[i]?.level||0;return n?'<em class="surge">기세 '+n+'</em>':''};
   // 병력 in men, not the 전력 (a strength score) of the muster screen.
   set('frontGoal','<small title="병력 · 아군 '+allies.length+'부대 · 적군 '+enemies.length+'부대">병력 <b>아군 '+num(shown[0])+'명</b>'+surge(0)+'　·　<span>적 '+num(shown[1])+'명</span>'+surge(1)+'</small><strong>'+
    (goal?b.rivals?'점령지 경합':'깃발 점령　'+b.capture.toFixed(1)+' / '+b.need+'초':S.barrier(b)+' 파괴　'+S.door(b).hp+' / '+S.door(b).max)+'</strong><div><i style="width:'+(100*(goal?b.capture/b.need:S.door(b).hp/S.door(b).max))+'%"></i></div>');
   const left=Math.ceil(b.limit-b.elapsed),clock=Math.floor(left/60)+':'+String(left%60).padStart(2,'0');
   set('frontTime','<small>'+(finished?'교전 종료':prep?'배치 중':paused?'일시 정지':'남은 시간')+'</small><strong>'+clock+'</strong>');
   action('pause',finished?'종료':prep?'교전 시작':paused?'계속':'Ⅱ 멈춤',paused);
   for(const k of [1,2,4])action('speed:'+k,'×'+k,k===b.speed);
   if(!state.academy){
     action('auto',b.auto?'직접 지휘':'자동 전투',false);
     $('frontBar').classList.toggle('auto',!!b.auto);
     for(const el of root.querySelectorAll('.autoPlan')){
       const k=el.dataset.war.split(':')[1],plan=b.plans?.[k];
       const s=plan?A.orders[plan.order][0]+(k===b.command[0]?' · '+A.cues[plan.cue][0]:''):'';
       const out=!allies.some(q=>q.leader===k);
       const label=el.querySelector('b');
       if(label.textContent!==s)label.textContent=s;
       el.classList.toggle('lost',out)
     }
     const feed=root.querySelector('.autoFeed');
     if(feed){feed.querySelector('b').textContent=b.feed?'켬':'끔';feed.classList.toggle('chosen',!!b.feed)}
   }
   const cooldown=delay(b.shout,b),heal=delay(b.heal,b);
   action('call',mark('drum')+'지휘 '+(cooldown?cooldown+'초':'<kbd>Q</kbd>'),b.boost>b.elapsed);
   action('food',mark('bag')+'군량 '+(heal?heal+'초':S.supplies(b)+' <kbd>E</kbd>'));
   action('shape',mark('formation')+({line:'횡대',file:'종대',wedge:'쐐기'})[b.formation]+' ▸');
   action('inspect',['이름 숨김','이름 표시','전부 표시'][F.labels]);
   if(b.command.length){
     const leader=b.command[0],btn=$('frontSpecial').firstElementChild;
     const left=delay(b.commandUntil||0,b);
     const present=allies.some(q=>q.leader===leader);
     const problem=present&&!b.secret?S.restriction(leader,b.water,allies):'';
     const hint=problem||A.commands[leader][1];
     const tip=$('frontSpecial').querySelector('p');
     if(tip.textContent!==hint){tip.textContent=hint;btn.title=hint}
     const detail=left?left+'초':b.secret?'사용 완료':!present?'퇴각':problem?'불가':'R';
     const label=A.heroes[leader][0]+'　·　'+detail;
     if(btn.querySelector('small').textContent!==label)btn.querySelector('small').textContent=label;
     btn.classList.toggle('chosen',!!left);
     btn.classList.toggle('used',!left&&(b.secret||!present||!!problem))
   }
   for(const el of root.querySelectorAll('#frontWake button')){
     const k=el.dataset.war.split(':')[1],w=b.wake?.[k];if(!w)continue;
     const left=delay(w.until,b),out=!allies.some(q=>q.leader===k),full=w.gauge>=100&&!left&&!out;
     const label=left?'각성 '+left+'초':out?'퇴각':full?'각성 가능':'각성 '+Math.floor(w.gauge)+'%';
     const b2=el.querySelector('b');if(b2.textContent!==label)b2.textContent=label;
     el.querySelector('u').style.width=(left?100*(w.until-b.elapsed)/6:w.gauge)+'%';
     el.classList.toggle('full',full);el.classList.toggle('chosen',!!left);el.classList.toggle('lost',out)
   }
   const last=b.alerts[0];
   const details=finished?b.result.reason:prep?'푸른 구역에 부대를 배치한 뒤 전군 진격을 누르세요.':paused?(b.auto?'일시 정지　·　장수 전략을 바꾸고 Space로 계속하세요.':'전술 정지　·　명령을 정하고 Space로 계속하세요.'):
      goal?(b.water?'항구':'성 안')+' 깃발 주변의 적을 몰아내고 '+b.need+'초간 지키세요.':b.water?'포탄의 붉은 경고 원을 피하고 항구 방책을 부수세요.':'성문을 뚫고 안쪽 깃발을 점령하세요.';
   const note=t<expires?toast:last&&last.at>b.elapsed-3.6?last.msg:details;
   set('frontOrder',esc(note));
   const u=S.unit(b,F.hover);
   set('frontHint',u?.hp?S.title(u)+(u.k==='guard'&&!u.side?'　'+(goods[u.arm]||'환도')+(u.body?' · '+goods[u.body]:''):'')+'　·　체력 '+u.hp+' / '+u.max+(u.power?'　위력 '+u.power+'　사거리 '+S.shotRange(u).toFixed(1):'')+
      (u.side?(b.auto?'':'　우클릭으로 집중 공격'):u.k==='turtle'||u.k==='panok'?'　대포 '+u.guns+'문 · 궁병 '+u.crew+'부대':'　'+(unitMode[u.mode]||'')+(b.auto&&u.corps?' · '+A.heroes[u.corps][0]+' 휘하':'')):
       b.auto?'자동 전투　·　아래 장수 단추로 전략 바꾸기　·　Space 일시 정지　·　휠 확대':
       '드래그 선택　·　우클릭 이동 / 공격　·　Ctrl+숫자 부대 지정　·　Space 전술 정지');
   const modes=[...new Set(sel.map(q=>unitMode[q.mode]))].join(' · ');
   if(b.auto)set('selection','<small>자동 전투</small><b>장수 전략대로</b><span>'+(finished?'교전 종료':paused?'일시 정지':'아군 '+allies.length+'부대 교전')+'</span>');
   else set('selection','<small>'+sel.length+' / '+allies.length+' 선택</small><b>'+
       (sel.length===1?S.title(sel[0]):sel.length===allies.length?'아군 전체':sel.length?'선택 부대':'부대 선택')+'</b><span>'+(modes||'A 전체 선택')+'</span>');
   for(const el of $('squads').children){
     const q=S.unit(b,+el.dataset.war.split(':')[1]);
     el.classList.toggle('chosen',b.selected.includes(q.id)&&!!q.hp);
     el.classList.toggle('lost',!q.hp);el.disabled=!q.hp;
     el.querySelector('i b').style.width=(100*q.hp/q.max)+'%';
     const numbers=Object.keys(b.groups).filter(n=>b.groups[n].includes(q.id));
     const label=el.querySelector('em');
     const s=numbers.length>2?numbers[0]+'+':numbers.join('·');
     if(s!==label.textContent){label.textContent=s;label.hidden=!s}
     const title=S.title(q)+(numbers.length?'　지정 '+numbers.join(' · '):'');
     if(el.title!==title)el.title=title
   }
 }
 function displayDialog(html){
   const dialog=$('battleModal');
   for(const node of root.children)if(node!==dialog)node.inert=true;
   dialog.innerHTML=html;dialog.hidden=false;
   dialog.querySelector('button')?.focus({preventScroll:true})
 }
 function hideDialog(){
   const dialog=$('battleModal');dialog.hidden=true;dialog.replaceChildren();
   for(const node of root.children)node.inert=false
 }
 function popup(b,mode){
   confirm=mode;
   S.hold(b);F.clear();drag=null;
   if(mode==='help')displayDialog(O.guide(b));
   else{
     const msg=b.practice?'훈련을 마쳐도 영지와 군량, 부대 전적은 그대로 유지됩니다.':b.rescue?'의병을 모아 다시 탈환할 수 있습니다.':
       '출정지에 보관한 세금 <b>'+D.deed(b.from).hold.toLocaleString('ko-KR')+'전</b>을 잃습니다. '+
       (D.deed(b.from).losses?'이번에 후퇴하면 고을이 함락됩니다.':'같은 출정지에서 다음 전투에도 지면 고을이 함락됩니다.');
     displayDialog('<section class="battlePanel exitBattle" role="alertdialog" aria-modal="true" aria-labelledby="battleTitle" aria-describedby="retreatCost">'+
       O.panelTitle('march',b.practice?'훈련을 마칠까요?':'후퇴하시겠습니까?',S.sceneName(b))+
       '<div class="panelBody"><p id="retreatCost">'+msg+'</p><div class="pair">'+
       tile('cancel','취소 <kbd>Esc</kbd>','mainAction')+tile('withdraw',b.practice?'훈련 종료':'후퇴 확인','danger')+'</div></div></section>')
   }
   hud(b);save()
 }
 function ending(b){
   const q=b.result,land=q.win&&!b.practice&&!q.rescue&&!A.posts[b.to];
   const title=q.win?b.practice?'훈련 성공':b.rescue?'고을 수복':A.posts[b.to]?'바닷길 확보':'함락전 승리':q.occupied?'고을 함락':b.practice?'훈련 종료':'퇴각';
   const impact=b.practice?'실전 기록과 물자는 그대로 유지됩니다.':q.win?
      q.rescue?D.name(q.from)+'의 공사와 영업을 재개합니다.':
       (land?A.label(q.to)+'의 경영권을 얻었습니다.':'새 항로가 열렸습니다. 인천·부산·제주에 뱃손님이 한 명씩 더 찾아옵니다.')+' 전리금 '+q.award+'전':
      q.rescue?'언제든 의병을 다시 모을 수 있습니다.':
        '출정지 금고에서 '+q.tax+'전을 빼앗겼습니다. '+(q.occupied?'의병으로 '+D.name(q.from)+'을 탈환하면 공사와 영업을 재개합니다.':'같은 출정지에서 한 번 더 패하면 함락됩니다.');
   // Rated units: the best three as cards, the first marked 으뜸; stars for the rest below.
   const rated=(q.ratings||[]).map(r=>({...r,u:S.unit(b,r.id)})).filter(r=>r.u);
   const rest=rated.slice(3);
   confirm=false;
   displayDialog('<section class="battlePanel report '+(q.win?'victory':'defeat')+'" role="dialog" aria-modal="true" aria-labelledby="battleTitle">'+
    O.panelTitle(b.water?'fleet':'march',title,S.sceneName(b)+' · '+q.reason)+'<div class="panelBody">'+
    // 적 격파 counts enemy units; the gate (and the harbour towers) are told apart, on the report and on each card.
    O.stats({'전투 시간':q.elapsed+'초','적 격파':q.kills,...q.razed?{[b.water?'시설 파괴':'성문 파괴']:q.razed}:{},'생존':q.survivors,'전투 불능':q.fallen,'전사':num(q.dead||0),'부상':num(q.hurt||0)})+
    '<div class="merits">'+rated.slice(0,3).map(({u,score,stars:n},i)=>'<span'+(i?'':' class="best"')+'>'+(i?'':'<mark>으뜸</mark>')+
      '<i class="meritPic">'+(u.leader?portrait(u.leader):pic(u.k,u.guns))+'</i><b>'+S.title(u)+'</b>'+stars(n)+'<small>평점 '+score+' · 격파 '+(u.kills-(u.razed||0))+(u.razed?' · '+(b.water?'시설 '+u.razed:'성문'):'')+'</small></span>').join('')+'</div>'+
    (rest.length?'<p class="ratingRest">'+rest.map(({u,score,stars:n})=>'<span>'+S.title(u)+' '+stars(n)+' <small>'+score+'</small></span>').join('')+'</p>':'')+
    '<p class="fieldGoal">'+impact+'</p>'+
    (q.growth?.length?'<div class="growthReport">'+q.growth.map(r=>'<span>'+portrait(r.k)+'<b>'+A.heroes[r.k][0]+'</b><small>경험치 +'+r.exp+
      (r.to>r.from?' · <em>레벨 업! Lv.'+r.from+' → Lv.'+r.to+' · 보너스 +'+A.perLevel*(r.to-r.from)+'</em>':' · Lv.'+r.to)+'</small></span>').join('')+'</div>':'')+
    campaignLines(q)+
    (q.broken?'<p class="aftercare">손상 군선 '+q.broken+'척 · 조선소에서 수리하세요.</p>':'')+(q.veterans?'<p class="aftercare">숙련 상승 '+q.veterans+'부대'+(b.water?' · 군선과 승선 궁병 포함':'')+'</p>':'')+
    tile('done',(state.academy?'훈련장 선택으로':land?A.label(q.to)+' 경영 시작':q.occupied?'의병 소집으로':'돌아가기')+' <kbd>Enter</kbd>','mainAction')+'</div></section>')
 }
 // 원정 장부 lines of a settled battle: militia who fought or gathered, fame by the odds, a recommended officer.
 function campaignLines(q){
   const out=[];
   if(q.joined)out.push('의병 '+q.joined+'명이 함께 싸웠습니다.');
   if(q.fame)out.push('명성 +'+q.fame+' · '+D.name(q.from)+' 평판'+(q.strong?' · <b>강적을 꺾음</b>':''));
   if(q.recruit)out.push('천거 · '+A.heroes[q.recruit][0]+' 장수가 등용 후보가 되었습니다. 비변사 영입비 40% 할인');
   if(q.harder)out.push('남은 적 진지 전력 +'+q.harder+'%');
   if(q.solace)out.push('위로 의병 '+q.solace+'명이 모였습니다 · 다음 육전에 '+q.militia+'명 합류');
   else if(q.solace===0)out.push((q.militia>=40?'위로 의병은 40명까지 모입니다':'위로 의병은 지난 위로 뒤 한 장이 지나야 모입니다')+(q.militia?' · 다음 육전에 '+q.militia+'명 합류':''));
   return out.map(s=>'<p class="aftercare campaignLine">'+s+'</p>').join('')
 }
 function resolve(b){
   if(!b.result)return;
   const q=b.result;
   const id=S.aftermath(b);
   if(!q.practice)log(S.sceneName(b)+' · '+(q.win?'승리':q.occupied?'함락':'패배')+' · '+q.reason,'임무');
   if(q.solace)queueNotice('위로 의병 '+q.solace+'명이 모였습니다 · 다음 육전에 '+q.militia+'명 합류','war');
   if(q.recruit)queueNotice('천거 · '+A.heroes[q.recruit][0]+' 장수가 비변사 등용 후보가 되었습니다','war');
   if(q.harder)once('harder',()=>queueNotice('고을을 얻을수록 남은 적 진지가 단단해집니다','war'));
   if(state.academy){
     $('battleModal').hidden=true;confirm=false;drag=null;F.clear();o.pane='';office(q.win?'점령 성공 · 다른 대장과 병종도 지휘해 보세요.':'대장과 훈련장을 골라 다시 도전할 수 있습니다.');render();return
   }
   close();tycoon.manage(id)
 }
 function command(act){
   const b=btl();if(!b)return;
   if(act==='retryLoad'){enter();return}
   if(b.result){if(act==='done')resolve(b);return}
   if(confirm){
      if(act==='withdraw'&&confirm==='retreat'){S.retreat(b);save();ending(b)}
      if(act==='cancel'){confirm=false;hideDialog();hud(b)}
      return
   }
   let [op,val]=act.split(':'),e='';
   if(b.auto&&['march','stop','fallback','forward','shape'].includes(op)){message(autoNote);hud(b);return}
   switch(op){
     case 'auto':if(state.academy)return;e=S.automate(b,!b.auto);if(!e&&b.phase==='plan'&&b.auto)S.resume(b);break;
     case 'feed':e=S.provision(b,!b.feed);break;
     case 'plan':{
       const plan=b.plans?.[val];if(!plan)return;
       const list=Object.keys(A.orders),next=list[(list.indexOf(plan.order)+1)%list.length];
       e=S.setPlan(b,val,'order',next);if(!e)message(A.heroes[val][0]+' · '+A.orders[next][0]+' · '+A.orders[next][1]);
       break
     }
     case 'retreat':popup(b,'retreat');return;
     case 'help':popup(b,'help');return;
     case 'pause':b.phase==='fight'?S.hold(b):S.resume(b);break;
     case 'speed':b.speed=[1,2,4].includes(+val)?+val:1;break;
     case 'all':S.select(b,S.living(b).map(u=>u.id));break;
     case 'unit':{
       const u=S.unit(b,+val);if(u?.hp&&!u.side){S.select(b,[u.id]);if(F.zoom>1.039)F.center(u)}
       break
     }
     case 'shape':
       S.config(b,({line:'file',file:'wedge',wedge:'line'})[b.formation]);
       message('다음 배치 또는 위치 이동 때 대형이 적용됩니다.');break;
     case 'forward':S.select(b,S.living(b).map(u=>u.id));e=S.order(b,'march',null,true);S.resume(b);break;
     case 'march':e=S.order(b,'march');break;
     case 'stop':e=S.order(b,'hold');break;
     case 'fallback':e=S.order(b,'back');break;
     case 'secret':case 'call':case 'food':e=S.power(b,op);break;
     case 'wake':e=S.awaken(b,val);break;
     case 'aim':F.objective(b);break;
     case 'fit':F.fit();break;
     case 'bigger':case 'smaller':F.magnify(op==='bigger'?1:-1);break;
     case 'inspect':F.names();break;
     default:return
   }
   if(e)message(e,true);
   else if(op==='secret'||op==='wake'){sfx.play('blast');message(b.alerts[0]?.msg||'전술 발동')}else sound(op==='call'?554:op==='food'?773:op==='forward'?292:402);
   hud(b);save()
 }
 function key(e){
   if(!active)return;
   e.preventDefault();if(loading)return;
   const b=btl(),code=e.code;
   if(!b){
     const guide=$('deskManual');
     if(guide){if(!e.repeat&&['F1','Escape','Space','Enter'].includes(code))manual();return}
     if(e.repeat)return;
     if(code==='Escape'||code==='KeyJ')close();
     else if(code==='F1')manual();
     else if(state.academy&&code==='Enter'&&!(o.tabFocus&&root.contains(e.target)))call('start');
     else if(code==='KeyT')call('market');
     else if(state.academy&&['Digit1','Digit2'].includes(code))call('target:'+(code==='Digit1'?'drill':'seaTrial'));
     else if(code==='Tab'){
       o.tabFocus=true;
       const nodes=[...root.querySelectorAll('button:not(:disabled)')],n=nodes.indexOf(document.activeElement);
       nodes[n<0?e.shiftKey?nodes.length-1:0:(n+(e.shiftKey?-1:1)+nodes.length)%nodes.length]?.focus()
     }else if((code==='Space'||code==='Enter')&&root.contains(e.target)){
       // A command may replace the entire desk (for example, recruiting a unit).
       // Restore keyboard focus to that command, not the first button in the header.
       const pick=e.target.dataset.war;
       e.target.click();
       if(active&&!btl()&&pick&&!$('deskManual')&&!e.target.isConnected){
         const next=[...root.querySelectorAll('button:not(:disabled)')].find(n=>n.dataset.war===pick);
         (next||root.querySelector('.warDesk .officer.chosen')||root.querySelector('nav .chosen'))?.focus()
       }
     }
     else if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(code)){
       const group=root.querySelector('.tutors,.heroList');
       if(!group)return;
       const cols=group.matches('.tutors')?4:5,arr=[...group.children],at=arr.findIndex(q=>q.classList.contains('chosen'));
       if(at<0)return;
       const single=code==='ArrowLeft'||code==='ArrowRight';
       const next=single?(at+(code==='ArrowLeft'?-1:1)+arr.length)%arr.length:
         at>=cols?at-cols:Math.min(at+cols,arr.length-1);
       call(arr[next].dataset.war)
     }
     return
   }
   if(b.result){if((code==='Enter'||code==='Escape')&&!e.repeat)resolve(b);return}
   if(confirm){
     if(e.repeat)return;
     if(code==='Escape'||(code==='F1'&&confirm==='help'))command('cancel');
     else if(code==='Tab'){
       const options=[...$('battleModal').querySelectorAll('button')];
       options[(options.indexOf(document.activeElement)+1)%options.length]?.focus()
     }else if((code==='Enter'||code==='Space')&&$('battleModal').contains(e.target))e.target.click();
     return
   }
   const pan={ArrowUp:[0,41],ArrowDown:[0,-41],ArrowLeft:[41,0],ArrowRight:[-41,0]}[code];
   if(pan){F.shift(...pan);return}
   if(e.repeat)return;
   if(/^Digit[1-9]$/.test(code)){
      const n=code.at(-1);S.group(b,n,e.ctrlKey);message(n+'번 부대 '+(e.ctrlKey?b.groups[n]?'지정':'해제':b.groups[n]?'선택':'없음'));hud(b);save();return
   }
   const action={Space:'pause',KeyA:'all',KeyQ:'call',KeyE:'food',KeyR:'secret',KeyG:'march',KeyS:'stop',Escape:'help',KeyF:'forward',Home:'fit',Tab:'aim',F1:'help'}[code];
   if(action)command(action)
 }
 function suspend(){if(!active)return;F.clear();drag=null;if(btl()){S.hold(btl());hud(btl())}}
 function sim(dt){
   const b=btl();if(!b||loading||b.result||!$('frontGoal'))return;
   const old=b.elapsed;
   S.advance(b,dt);
   if(b.result){hud(b);save();ending(b);sound(b.result.win?853:175);return}
   if(b.elapsed>old){
     for(const f of b.fx)if(f.start>old&&cues[f.kind])sfx.play(cues[f.kind]);
     // A rising momentum stage is met with a war cry; an automatic awakening with a bright chime.
     const rise=b.fx.find(f=>f.start>old&&f.kind==='surge'&&f.value);
     if(rise){if(rise.side)sound(185);else{sfx.play('blast');sound(622)}}
     if(b.fx.some(f=>f.start>old&&f.kind==='wake'))sound(880)
   }
   if((timer-=dt)<=0){timer=.086;hud(b)}
 }
 function draw(){if(!loading&&btl()&&$('frontGoal'))F.draw(btl())}
 function explainKit(e){
   const el=$('kitNote');if(!el)return;
   const button=e.target.closest?.('button[data-kit]'),item=button?.dataset.kit||'';
   // A redraw after unequipping produces a fresh pointerover under a stationary
   // mouse. Keep the real result until the player points somewhere else.
   if(item&&o.justEquipped===item)return;
   if(e.type!=='pointerleave')o.justEquipped='';
   const sample=root.querySelector('.escortSample');
   if((sample.dataset.shown||'')===item)return;
   sample.dataset.shown=item;
   if(!el.dataset.original)el.dataset.original=el.textContent;
   sample.innerHTML=O.retinue(o.leader,item);
   if(!item){el.textContent=el.dataset.original;return}
   const action=button.classList.contains('chosen')?'착용 중':button.dataset.war.startsWith('market:')?'대상전':'소지품';
   el.textContent=action+'　'+A.perks[item]
 }
 root.addEventListener('pointerdown',()=>{if(o)o.tabFocus=false});
 root.addEventListener('pointermove',explainKit);
 root.addEventListener('focusin',explainKit);
 root.addEventListener('pointerleave',explainKit);
 root.addEventListener('click',e=>{const btn=e.target.closest('button[data-war]');if(btn)call(btn.dataset.war)});
 root.oncontextmenu=e=>e.preventDefault();
 return {get on(){return active},sizeDesk,refresh(){if(active&&!btl())office()},open,close,sim,draw,key,suspend}
})();
