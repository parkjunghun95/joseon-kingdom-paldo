'use strict';
// One atlas marker, three separate fields. No progress towards an unfinished
// assault is stored in the general world save. A retry starts at the same gate.
const raid=(()=>{
 const names=['남한산성 남문','남한산성 성곽길','남한산성 행궁'];
 const platesByStage=['southgate','rampart','refuge'];
 const gold='#f6d18a',pale='#fff5db',tau=2*Math.PI,limit=90;
 const xy=(u,d)=>heroAt((d+u)/Math.SQRT2,(d-u)/Math.SQRT2);
 const local=o=>[(o.x-o.y)/Math.SQRT2,(o.x+o.y)/Math.SQRT2];
 const doors=()=>objects.filter(o=>o.raid==='door');
 const men=()=>objects.filter(o=>o.raid==='watch'&&!o.dead);
 const ready=()=>killed>=4&&commanderDown;
 let step=0,king,art,clock=0,chief=null,fight=null,found=false,killed=0,commanderDown=false,fxs=[],cool=0;
 // 봉화 (건-24): 실전 승리 +40 (siege, never a 연습 or a 탈환), 토벌 성공 +15 (armory.returned) and +5 a 장
 // (armory.duty), out of 100. Every 20 is a column of smoke and a stage (1~5단 = 1~5줄), so the 토벌 tab, the stage
 // line, the sign over the gate and the guide all read smoke() of the one score; the south gate opens at 100, five
 // columns. A new game starts dark (newGame sets it). A save from before it had the gate open, so one that won here,
 // came to the gate or has a battle won in its 전황 기록 (not a 탈환) is lit. A save from the 25·60·100 stages keeps
 // its score, read at 20 a column.
 const lines=['연기 없음','연기 한 줄','연기 두 줄','연기 세 줄','연기 네 줄','연기 다섯 줄'],top=lines.length-1;
 const stageOf=n=>Math.max(0,Math.min(top,Math.floor((+n||0)/20)));
 const smoke=n=>'봉화 '+(n?n+'단 · ':'· ')+lines[n];
 function beacon(){
   if(!state)return {fill:0,stage:0};
   if(!state.beacon){
     const won=state.siegeWins||state.visit?.fort||state.realm?.chronicle?.some(q=>q.win&&!q.rescue);
     state.beacon={fill:won?100:0,stage:0}
   }
   const b=state.beacon;b.stage=stageOf(b.fill);
   return b
 }
 const lit=()=>beacon().fill>=100;
 // A new stage is told once, as a 전쟁 notice keyed 'beacon': behind the town desk or the war room it waits and a
 // newer stage takes its place, so back on the road the court box shows the stage the beacon is at, once.
 function kindle(n){
   if(!state||state.academy||!(n>0))return;
   const b=beacon(),from=b.stage;
   b.fill=Math.min(100,(+b.fill||0)+n);b.stage=stageOf(b.fill);
   if(b.stage>from)queueNotice(smoke(b.stage)+(b.stage<top?' · 다섯 줄이면 남한산성 남문이 열립니다':' · 남한산성 남문이 열렸습니다'),'war','beacon')
 }
 async function load(){
   [king,...art]=await Promise.all(['monarch.png','watch0.webp','watch1.webp','watch2.webp'].map(file=>artLoad('raid/'+file)))
 }
 function open(x,y){
   if(step===0)return x>=-5.95&&x<=7.85&&y>=-4.55&&y<=7.75&&x*x+(y+5.45)**2>4.2&&
    [[-3.83,.6,.27],[-4.99,-2.22,.27],[6.7,3.6,.54],[-5.9,7.7,.57]].every(([a,b,r])=>(x-a)**2+(y-b)**2>=r*r);
   if(step===1)return x>=-10&&y>=-10&&x<=9&&y<=9&&(x<=.6||y<=.6);
   const [u,d]=local({x,y});return Math.abs(u)<=6.55&&d>=-.88&&d<=8.68
 }
 function camera(){
   if(step===0)camY+=49;
   if(step===2){camX=Math.round(W/2);camY=Math.round(H/2+72)}
 }
 function setup(id){
   // Every travel lays out its map before marking the place visited, so a save is read before this trip counts.
   if(state)beacon();
   step=0;clock=0;chief=fight=null;fxs=[];cool=0;
   if(id==='fort'){
     killed=0;commanderDown=false;found=false;
     rooms(0)
   }
 }
 function door(id,name,x,y){
   return add('passage',x,y,112,.5,{id,raid:'door',act:'raid',name,label:name,depth:-.25})
 }
 function soldier(x,y,type,i,dx,dy){
   const lv=Math.min(15,state.lv-1), n=[35,46,94][type]+lv*(type===2?5:2);
   return add('patrol',x,y,[161,164,191][type],.811,{
    actor:true,raid:'watch',act:'hunt',name:['성문 수비병','순라군','수어장'][type],
    hp:n,max:n,type,i,base:heroAt(x,y),dx,dy,vx:1,vy:1,move:0,stride:0,
    next:0,swing:-10,hit:-10,aggro:false,patrol:i*1.47
   })
 }
 function rooms(n,returning=false){
   step=n;clock=0;cool=0;chief=null;fight=null;fxs=[];
   objects=[];portals=[];mobs=[];flashes=[];route=[];target=null;keys.clear();
   mouse=null;going=false;resetStride();lastStrike=t-.8;clearNotices();
   siegePlate(platesByStage[n]);
   if(n===0){
     killed=0;commanderDown=false;found=false;
     gate(-1.9,4.6,'town','한양으로');
     door('in','남한산성',0,-3.48);
     hero=heroAt(0,0);facing=5
   }else if(n===1){
     door('out','성 밖으로',-9.94,7);
     door('hall',ready()?'행궁 진입':'행궁 문',6.7,-9.93);
     if(!found)door('cell','지하감옥',-7,-9.9);
     hero=returning?heroAt(4.3,-6.5):heroAt(-4.25,3.7);facing=5;
     if(!returning||!ready()){
       killed=0;commanderDown=false;
       [[-6.8,4.6,0,.28,1.3],[-3,1.1,1,1.62,-.31],[-1.3,3.2,0,.18,1.73],
        [-6,-1.8,1,1.19,-.38],[-3.8,-4.4,0,-.11,1.87],[-7,-6.2,0,1.27,.23],
        [-.8,-6.3,1,.83,1.34],[1.8,-3.7,0,1.82,-.24],[4,-5.35,1,.53,1.56],
        [6.55,-7.48,2,1.03,.29]].forEach(([x,y,a,u,v],i)=>soldier(x,y,a,i,u,v));
       log('성곽길을 지나 오른쪽 위 행궁 문으로 가자. 수어장을 포함해 네 명을 쓰러뜨리면 문이 열린다.','사냥');
       firstTip('siegeSpace')
     }
   }else{
     hero=xy(0,4.45);facing=4;
     const p=xy(0,-3.57),hp=550+Math.min(15,state.lv-1)*19;
     chief=add('monarch',p.x,p.y,206,.98,{actor:true,raid:'injo',name:'인조',act:'hunt',hp,max:hp});
     for(const s of [-1,1]){
       const p=xy(3.28*s,1.31);
       let o=soldier(p.x,p.y,0,10+s,.5,-.5);o.name='내금위';o.vx=-s+1;o.vy=s+1
     }
     const exit=xy(5.28,7.68);door('return','성곽길로',exit.x,exit.y);
     state.hp=hpCap();
     log('눈 덮인 행궁에서 인조와 마주했다. 왕을 지키는 호위진을 돌파하라.','사냥')
   }
   if(panel)closeUI();
   if(n||returning){updateHUD();save();drum(99)}
 }
 function arrival(pos){
   // Old saves used a different geometry. Never load a throne position at the south gate.
   return pos&&open(pos.x,pos.y)&&Math.abs(pos.x)+Math.abs(pos.y)<2?pos:heroAt(0,0)
 }
 function enter(o){
   if(!objects.includes(o))return;
   if(o.id==='in'&&!lit()){
     // A click or Space reaches here as well as walking in (cross), so the shut gate keeps the same two-second pause.
     if(clock<cool)return;
     cool=clock+2;flash(hero,smoke(beacon().stage)+' · 다섯 줄이면 열립니다',gold);drum(52);
     log('남문이 닫혀 있다. 승전과 토벌로 봉화를 다섯 줄 올리면 열린다.','사냥');return
   }
   if(o.id==='in')rooms(1);
   if(o.id==='out')rooms(0,true);
   if(o.id==='return')rooms(1,true);
   if(o.id==='cell'){
     found=true;objects=objects.filter(p=>p!==o);state.hp=hpCap();
     flash(hero,'체력 회복',gold);log('옥졸이 남긴 쌍화탕으로 체력을 모두 회복했다.','사냥');updateHUD()
   }
   if(o.id==='hall'){
     if(ready())rooms(2);
     else{cool=clock+2;flash(hero,commanderDown?'남은 병사 '+(4-killed)+'명':'수어장을 먼저 처치하세요',gold);drum(52)}
   }
 }
 function cross(){
   const o=doors().find(o=>o.id!=='cell'&&dist(o,hero)<.66&&clock>cool);
   if(!o)return false;
   keys.clear();enter(o);return true
 }
 function shortcut(code){
   if(code!=='Space')return false;
   const nearest=men().sort((a,b)=>dist(hero,a)-dist(hero,b))[0];
   if(step===0||step===1&&ready()){
     const o=doors().find(o=>o.id===(step?'hall':'in'));walkTo(o,o)
   }else if(nearest)walkTo(nearest,nearest);
   else if(chief)walkTo(chief,chief);
   return true
 }
 function drum(hz){
   if(!soundOn)return;
   try{
     ac=ac||new AudioContext();
     const now=ac.currentTime;
     for(let j=0;j<3;j++){
       const osc=ac.createOscillator(),v=ac.createGain(),f=hz*[1,1.54,2.16][j];
       osc.frequency.setValueAtTime(f*1.47,now);
       osc.frequency.exponentialRampToValueAtTime(f,now+.089);
       v.gain.setValueAtTime(.084/(j+1),now);
       v.gain.exponentialRampToValueAtTime(.0001,now+.72);
       osc.connect(v);v.connect(sfx.out());osc.start();osc.stop(now+.74)
     }
   }catch{}
 }
 function start(){
   if(!chief||fight)return;
   fight={time:0,phase:1,next:2.55,casts:[],hits:0,safe:0,pattern:0};
   clearNotices();drum(84);
   log('인조가 내금위를 불러들였다. 붉은 문양을 벗어나고 호위진이 풀릴 때 왕을 노리자.','사냥')
 }
 function restart(){rooms(step)}
 function back(){rooms(Math.max(0,step-1),true)}
 function finish(won,why){
   const b=fight, elapsed=b?Number(b.time.toFixed(1)):0;
   // 다시 대결 pays a fifth of the first win, 끝수 버림. The wins are in the save (siegeWins), so a save that won
   // before this counts its first win as taken.
   const first={money:650,xp:150,loot:3},again=state.siegeWins>0;
   const prize=again?{money:Math.floor(first.money/5),xp:Math.floor(first.xp/5),loot:Math.floor(first.loot/5)}:first;
   const gift=prize.money+'전　·　경험치 '+prize.xp+(prize.loot?'　·　'+goods.dokkaebi_bead+' '+prize.loot+'개':'');
   if(won){
     state.siegeWins=(state.siegeWins||0)+1;state.siegeBest=Math.min(elapsed,state.siegeBest??Infinity);
     state.money+=prize.money;if(prize.loot)give('dokkaebi_bead',prize.loot);earn(prize.xp);skill(2);
     log('인조 레이드 승리　'+gift,'사냥');sound(392);sound(587)
   }else{drum(54);log('남한산성에서 물러났다. '+why,'사냥')}
   const sub=step===2?'인조':'남한산성 성곽길',where=step;
   // Closing the result leaves the party at a safe checkpoint.
   if(won)rooms(1,true);else rooms(where);
   state.hp=hpCap();save();updateHUD();
   win('siege','병자호란　·　남한산성',
    '<div class="siegeResult">'+(where===2?'<div class="royalPrint"><img src="raid/monarch.png" alt="행궁의 인조"></div>':'')+'<small>'+sub+'　/　'+(b?'행궁':'성곽길')+'</small>'+
    '<h2>'+(won?'왕의 마지막 호위진이 무너졌다':why)+'</h2>'+
    (won?'“성문이 닫힌 지 오래거늘… 내 앞까지 이른 자가 있구나. 다들 물러가라.”':where===2?'내금위가 남아 있으면 왕에게 피해를 줄 수 없습니다. 바닥의 붉은 문양에서 벗어나세요.':'먼저 순찰대 한 명을 유인하세요. 북서쪽 지하감옥에서 체력을 회복할 수 있습니다.')+
    (b?'<p>전투 '+elapsed+'초　·　회피 '+b.safe+'회　·　피격 '+b.hits+'회</p>':'')+
    (won?'<strong>'+gift+'</strong><small>'+(again?'다시 대결 보상 · 첫 승리의 1/5':'첫 승리 보상 · 다시 대결은 그 1/5')+'</small><p>누적 '+state.siegeWins+'승　·　최단 '+state.siegeBest.toFixed(1)+'초</p>':'')+
    '<small>병자호란을 배경으로 한 가상의 전투입니다.</small></div>'+
    '<div class="row" style="margin-top:12px;justify-content:flex-end;gap:9px">'+
    (won?button('close','성곽길로')+button('againKing','다시 대결'):button('backToPass','물러나기')+button('raidStart','재도전'))+'</div>','siegePanel')
 }
 function again(){if(step===1&&ready())rooms(2)}
 function pulse(o,id){
   fxs.push({x:o.x,y:o.y,id,at:clock})
 }
 function hurt(amount){
   state.hp=Math.max(0,state.hp-Math.max(1,amount-(state.gear.armor?3:0)));
   flash(hero,'−'+Math.max(1,amount-(state.gear.armor?3:0)),'#ff9677');updateHUD();
   if(!state.hp){finish(false,'체력 소진');return true}
   return false
 }
 function attack(o){
   if(!objects.includes(o)||o.dead){target=null;return}
   if(step===2)start();
   if(o===chief&&men().length){
     const n=men().sort((a,b)=>dist(a,hero)-dist(b,hero))[0];walkTo(n,n);
     flash(hero,'내금위 돌파',gold);return
   }
   lastStrike=t;
   const [dx,dy]=proj(o.x-hero.x,o.y-hero.y);
   facing=(Math.round(Math.atan2(-dx,dy*2)*4/Math.PI)+8)%8;
   const power=Math.min(54,17+state.lv*4+(state.gear.hat?9:0));
   o.hp=Math.max(0,o.hp-power);
   drum(o===chief?131:163);pulse(o,'impact');flash(o,'−'+power,gold);
   if(o===chief){
     if(!o.hp){finish(true);return}
     const next=o.hp<=o.max*.32?3:o.hp<=o.max*.67?2:1;
     if(fight.phase<next){
        fight.phase=next;fight.next=fight.time+1.25;fight.casts=[];drum(73);
        if(next===2){
          for(const s of [-1,1]){
            let p=xy(4.76*s,1.41),m=soldier(p.x,p.y,1,16+s,0,0);
            m.name='내금위 별장';pulse(m,'reinforce')
          }
          target=null;flash(hero,'증원군 도착',gold)
        }else flash(hero,'최후의 어명',gold)
     }
     return
   }
   o.aggro=true;o.hit=clock+.105;
   if(!o.hp){
     o.dead=true;target=null;pulse(o,'fall');
     if(step===1){
       killed++;if(o.type===2)commanderDown=true;
       // A guard's purse (10 · 20 · 30전) comes the first time his post falls. Out of the gate and in again the guards
       // are back; one at a post that already paid gives a fifth, as a 다시 대결 does. state.siegePaid keeps the posts
       // (bits 0~9); a save that won here before has seen them all fall.
       const paid=state.siegePaid??=state.siegeWins>0?1023:0,purse=10+o.type*10;
       state.money+=paid>>o.i&1?Math.floor(purse/5):purse;state.siegePaid|=1<<o.i;state.kills++;earn(8+o.type*4);
       if(ready()){
         const pass=doors().find(o=>o.id==='hall');pass.name=pass.label='행궁 진입';
         if(killed===4||o.type===2){flash(hero,'행궁 문 개방',gold);sound(637)}
       }
       updateHUD();save()
     }else if(!men().length){drum(109);flash(hero,'호위진 돌파',gold)}
   }
 }

 // Guards pursue within their watch sector. Run cycles use actual ground displacement.
 // On the 성곽길 a guard sees the hero 4 tiles off while he is inside the guard's beat (6 of its post) and comes at
 // him, so nobody has to be fetched one by one; none moves while the hero still stands at the top of the stair.
 function patrol(o,dt){
   const d=dist(hero,o),isPass=step===1;
   const visible=isPass?d<4&&dist(o.base,hero)<6:!!fight;
   if((visible&&(!isPass||target||killed||Math.hypot(hero.x+4.25,hero.y-3.7)>1))||target===o)o.aggro=true;
   if(isPass&&d>5.8&&target!==o)o.aggro=false;
   if(o.blow&&clock>=o.swing+.231){
     o.blow=false;
     if(d<1.85){
       pulse(hero,'clash');drum(88);
       if(hurt(isPass?4+o.type*2:6))return true
     }
   }
   let a=0,b=0;
   if(o.aggro){
     o.vx=hero.x-o.x;o.vy=hero.y-o.y;
     if(d<1.39&&clock>=o.next){
       o.next=clock+1.72;o.swing=clock;o.blow=true
     }
     if(d>1.17&&clock-o.swing>.53){
       const f=Math.min(1.96*dt,d-1.17)/d;
       a=o.vx*f;b=o.vy*f
     }
   }else if(isPass){
     const p=clock*.66+o.patrol,
         x=o.base.x+o.dx*Math.sin(p),y=o.base.y+o.dy*Math.sin(p);
     const f=Math.min(1,1.14*dt/Math.max(.001,Math.hypot(x-o.x,y-o.y)));
     a=(x-o.x)*f;b=(y-o.y)*f
   }
   if(open(o.x+a,o.y))o.x+=a;else a=0;
   if(open(o.x,o.y+b))o.y+=b;else b=0;
   const len=Math.hypot(a,b);
   o.move=len>dt*.134;
   if(o.move){o.vx=a;o.vy=b;o.stride+=len/2.1}
 }
 function warn(b){
   const [u,d]=local(hero),phase=b.phase,mode=phase===1?'seal':phase===2?'lanes':b.pattern%2?'surge':'seal';
   b.pattern++;
   const radius=phase===3?2.32:1.91;
   const c={u,d,mode,start:clock,dur:[0,2.02,1.83,1.61][phase],radius};
   if(mode==='lanes')c.u=clamp(Math.round(u/4)*4,-4,4);
   if(mode==='surge')c.d=clamp(d,-.29,8.14);
   b.casts=[c];drum(66)
 }
 function tick(dt){
   if(zone!=='fort')return;
   clock+=dt;fxs=fxs.filter(f=>clock-f.at<.57);
   if(step===0)return;
   if(step===2&&target?.act==='hunt'&&!fight)start();
   for(const o of men())if(patrol(o,dt))return;
   const b=fight;if(!b)return;
   b.time+=dt;if(b.time>=limit){finish(false,'제한 시간 종료');return}
   const c=b.casts[0];
   if(!c){if(b.time>=b.next)warn(b);return}
   if(clock-c.start<c.dur)return;
   const [x,y]=local(hero);
   const struck=c.mode==='seal'?Math.hypot(x-c.u,y-c.d)<=c.radius:
      c.mode==='surge'?Math.abs(y-c.d)<1.97:Math.abs(x-c.u)<1.49;
   b.casts=[];b.next=b.time+(b.phase===3?.91:1.36);drum(70);
   fxs.push({...c,...xy(c.u,c.d),id:'command',at:clock});
   if(struck){
     b.hits++;if(hurt(Math.round(hpCap()*(b.phase===3?.28:.212))))return
   }else{b.safe++;flash(hero,'회피','#abe1ff');sound(406)}
 }
 function bar(x,y,w,f,color){
   ctx.fillStyle='#1c1212';ctx.fillRect(x-w*.5-1,y-1,w+2,7);
   ctx.fillStyle=color;ctx.fillRect(x-w*.5,y,w*f,5);
   ctx.fillStyle='#ffffff77';ctx.fillRect(x-w*.5,y,w*f,1)
 }
 function omen(c,p,after){
   const a=xy(c.u,c.d),x=sx(a.x,a.y),y=sy(a.x,a.y);
   ctx.save();ctx.globalAlpha=after?1-p:1;
   ctx.lineWidth=2;
   ctx.strokeStyle=after?'#ffdcae':'#ff9a63';
   ctx.fillStyle=after?'#ff6825a6':'#ec242c61';
   const e=48*Math.SQRT2;
   if(c.mode==='seal'){
     ctx.translate(x,y);ctx.scale(1,.5);ctx.rotate(clock*.5);
     let r=e*c.radius;
     ctx.beginPath();ctx.arc(0,0,r,0,tau);ctx.fill();ctx.stroke();
     ctx.lineWidth=4;
     ctx.beginPath();ctx.arc(0,0,r*(after?1+p*.27:p),0,tau);ctx.stroke();
     ctx.lineWidth=1.4;
     for(let i=0;i<12;i++){
       ctx.rotate(tau/12);ctx.strokeRect(-6,r-18,12,12);
       ctx.beginPath();ctx.moveTo(0,-r+23);ctx.lineTo(22,-r*.51);ctx.lineTo(0,-r*.28);ctx.lineTo(-22,-r*.51);ctx.closePath();ctx.stroke()
     }
   }else{
     const lane=c.mode==='lanes',w=e*(lane?2.98:13.15),h=e*(lane?10:3.94)*.5;
     ctx.translate(lane?x:camX,lane?camY+e*2.06:y);ctx.beginPath();ctx.rect(-w/2,-h/2,w,h);ctx.fill();ctx.stroke();ctx.clip();
     ctx.fillStyle='#ff431856';ctx.fillRect(-w/2,-h/2,lane?w*p:w,lane?h:h*p);
     for(let i=-36;i<=36;i++){
       ctx.strokeStyle='#ffb57570';ctx.beginPath();ctx.moveTo(i*30-h,-h);ctx.lineTo(i*30+h,h);ctx.stroke()
     }
   }
   ctx.restore()
 }
 function ground(){
   if(zone!=='fort'||step===0)return;
   if(fight)for(const c of fight.casts)omen(c,clamp((clock-c.start)/c.dur,0,1),false);
   for(const f of fxs)if(f.id==='command')omen(f,Math.min((clock-f.at)/.57,1),true);
   if(target?.raid==='watch'&&!target.dead){
     ctx.save();ctx.strokeStyle='#ffcd62';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(sx(target.x,target.y),sy(target.x,target.y),37,17,0,0,tau);ctx.stroke();ctx.restore()
   }
 }
 function draw(o,x,y){
   if(o.raid==='door'){
     const outer=o.id==='in',h=outer?155:o.id==='return'?48:92;

     const tx=x+(o.id==='out'?-54:o.id==='hall'||o.id==='cell'?54:0);sign(o,tx,y-h);hit.push({o,x:tx,y,w:outer?166:133,top:h+52,bottom:12});return
   }
   if(o===chief){
     // Fixed portrait on the step of the rostrum. All effects belong to the hall.
     const base=y-39;
     shadow(x,base-9,116,24);
     ctx.drawImage(king,x-o.w/2,base-o.w,o.w,o.w);
     hit.push({o,x,y:base,w:o.w*.92,top:o.w,bottom:31});return
   }
   if(x< -128||x>W+128||y< -26||y>H+161)return;
   const w=o.w,row=clock-o.swing<.516?18+Math.min(5,Math.floor((clock-o.swing)*11.6)):o.move?8+Math.floor(o.stride%1*10):Math.floor((clock*5+o.i*2.3)%8);
   const dx=o.vx-o.vy,dy=o.vx+o.vy,col=Math.round(Math.atan2(Math.abs(dx),dy)*4/Math.PI);
   shadow(x,y,35,13);ctx.save();ctx.translate(x,y);if(dx<0)ctx.scale(-1,1);
   if(o.hit>clock)ctx.filter='brightness(1.68)';
   ctx.drawImage(art[o.type],col*192,row*192,192,192,-w*.5,-w*.811,w,w);ctx.restore();
   nearOcclusion(x,y,o);
   if(o.type===2||target===o||mouse===o||o.aggro||step===2){
     const top=y-w*.645;
     text(ctx,o.name,x,top-5,o.type===2?gold:pale,14,'#100d13',3);
     if(o.hp<o.max||target===o||o.aggro)bar(x,top,64,o.hp/o.max,'#d14030')
   }
   hit.push({o,x,y,w:83,top:w*.72+10,bottom:10})
 }
 function mini(g){
   for(const o of objects){
     if(!o.raid||o.dead)continue;
     const x=136+(o.x-o.y)*3.59,y=98+(o.x+o.y)*1.81;
     if(o.raid==='watch'){
       const r=o.type===2?4.67:2.34;
       ellipse(g,x,y,r,r,o.type===2?'#ffd047':'#ff6547');continue
     }
     ellipse(g,x,y,3.15,3.15,'#ffe2a3');
     let tx=x,ty=y-8;
     if(o.id==='cell'){tx-=30;ty+=1}
     if(o.id==='return'||o.id==='out')ty=y+17;
     if(o.id==='in'){tx+=12;ty=y-16}
     text(g,o===chief?'인조':o.name,tx,ty,pale,12,'#160c0e',3)
   }
 }

 function sparks(){
   for(const f of fxs){
     if(f.id==='command')continue;
     const p=(clock-f.at)/.57,kingHit=f.id==='impact'&&f.x===chief?.x&&f.y===chief?.y;
     const x=sx(f.x,f.y),y=sy(f.x,f.y)-(kingHit?20:f.id==='reinforce'?6:52);
     ctx.save();ctx.translate(x,y);ctx.globalCompositeOperation='lighter';ctx.globalAlpha=(1-p)**2;
     for(let i=0;i<16;i++){
       let a=i*2.399,r=12+Math.sqrt(p)*(57+(i%5)*13);
       const z=f.id==='reinforce'||f.id==='fall';
       // A blow on the hero rings pale steel: no red splash (no blood in this hall).
       ctx.beginPath();ctx.strokeStyle=f.id==='clash'?'#dfe9f5':i%2?'#feb759':'#fff3ac';ctx.lineWidth=2.5*(1-p);
       ctx.moveTo(r*Math.cos(a)*.72,r*Math.sin(a)*.55-(z?120*p:0));ctx.lineTo(r*Math.cos(a),r*Math.sin(a)*.74-(z?150*p:0));ctx.stroke()
     }
     ctx.restore()
   }
 }
 // The beacon over the south gate: five columns (lit ones rise pale over an ember), the gauge and what opens it,
 // and at the foot of the same dark band the line that says what this is: a challenge, made up on 병자호란.
 function signal(){
   const b=beacon(),w=Math.max(330,Math.min(470,W-700)),x=Math.max(432+w/2,W/2),y=26,left=x-w/2,on=b.stage;
   ctx.save();
   const g=ctx.createLinearGradient(left,0,left+w,0);
   for(const [p,col] of [[0,'#110e0c00'],[.13,'#110e0ce3'],[.87,'#110e0ce3'],[1,'#110e0c00']])g.addColorStop(p,col);
   ctx.fillStyle=g;ctx.fillRect(left,y,w,86);
   ctx.lineCap='round';
   for(let i=0;i<5;i++){
     const cx=left+58+i*17,base=y+54;
     ctx.fillStyle=i<on?'#ff9a4a':'#4a3a30';ctx.fillRect(cx-4,base,8,4);
     if(i>=on)continue;
     ctx.strokeStyle='#e9e1d2c4';ctx.lineWidth=3.2;ctx.beginPath();ctx.moveTo(cx,base);
     for(let k=1;k<=6;k++)ctx.lineTo(cx+Math.sin(clock*2.1+i*1.7+k*.9)*2.6*k/6,base-k*7);
     ctx.stroke()
   }
   const gx=left+160,gw=w-200;
   text(ctx,(b.stage?'':'남한산성 ')+smoke(b.stage),gx+gw/2,y+21,lit()?gold:pale,15,'#0d0d12',2);
   ctx.fillStyle='#3a2a22';ctx.fillRect(gx,y+30,gw,8);
   ctx.fillStyle=lit()?'#ffc46a':'#e07a3c';ctx.fillRect(gx,y+30,gw*b.fill/100,8);
   ctx.strokeStyle='#c69760';ctx.lineWidth=1;ctx.strokeRect(gx,y+30,gw,8);
   for(let n=1;n<top;n++){ctx.fillStyle='#ffe3ac';ctx.fillRect(gx+gw*n/top,y+30,1.5,8)}
   text(ctx,lit()?'남문이 열렸습니다 · 성문을 눌러 들어가세요':b.fill+' / 100 · 다섯 줄이 오르면 남문이 열립니다',gx+gw/2,y+55,'#f1e3c4',13,'#0d0d12',2);
   // A little left of the centre and a size down, so it ends short of the gate-tower roof in the arrival view.
   text(ctx,'도전 · 창작 설정　병자호란을 배경으로 한 가상의 전투입니다',x-14,y+77,'#e8d6ae',12,'#0d0d12',3);
   ctx.restore()
 }
 function hud(){
   if(zone!=='fort')return;
   sparks();
   if(step===0){signal();return}
   const w=Math.min(522,W-738),x=Math.max(432+w/2,W/2),y=28,left=x-w*.5;
   if(step===1){
     const guide=ready()?'행궁 문이 열렸다　·　오른쪽 문으로 이동  [Space]':'성곽길　　병사 '+Math.min(3,killed-Number(commanderDown))+'/3　　수어장 '+Number(commanderDown)+'/1';
     ctx.save();
     const g=ctx.createLinearGradient(left,0,left+w,0);
     for(const [p,col] of [[0,'#110e0c00'],[.18,'#110e0cd9'],[.82,'#110e0cd9'],[1,'#110e0c00']])g.addColorStop(p,col);
     ctx.fillStyle=g;ctx.fillRect(left,y,w,37);text(ctx,guide,x,y+24,pale,15,'#0d0d12',2);
     ctx.restore();return
   }
   const b=fight,c=b?.casts[0],shield=men().length;
   ctx.save();
   ctx.translate(x,y);
   const r=w*.5;
   ctx.beginPath();
   for(const [u,v] of [[-r+19,0],[r-19,0],[r,17],[r-18,46],[18,46],[0,51],[-18,46],[-r+18,46],[-r,17]])ctx.lineTo(u,v);
   ctx.closePath();
   const bg=ctx.createLinearGradient(0,0,0,51);
   bg.addColorStop(0,'#361f20');bg.addColorStop(1,'#0d090d');
   ctx.fillStyle=bg;ctx.fill();ctx.strokeStyle='#d6a75b';ctx.lineWidth=1.5;ctx.stroke();
   ctx.textBaseline='alphabetic';
   text(ctx,'인 조',0,23,pale,22,'#0e090a',2);
   text(ctx,b?'제 '+b.phase+' 진':'병자호란',-r+66,21,gold,14,'#120c0c',2);
   text(ctx,b?Math.ceil(limit-b.time)+'초':'행궁',r-61,21,gold,14,'#120c0c',2);
   const width=w-66,l=-width*.5;
   ctx.fillStyle='#392322';ctx.fillRect(l,29,width,10);
   const fill=ctx.createLinearGradient(0,29,0,40);
   fill.addColorStop(0,'#ff8c54');fill.addColorStop(.38,'#bf2720');fill.addColorStop(1,'#7a0d12');
   ctx.fillStyle=fill;ctx.fillRect(l,29,width*chief.hp/chief.max,10);
   ctx.strokeStyle='#c69760';ctx.lineWidth=1;ctx.strokeRect(l,29,width,10);
   for(let i=1;i<12;i++){
     ctx.fillStyle=(i%4?'#4c222291':'#ffe3ac');ctx.fillRect(l+i*width/12,29,i%4?1:2,10)
   }
   ctx.restore();
   let msg=!b?'인조와 대결　·　클릭 또는 Space':shield?'내금위 '+shield+'명 남음　·　호위진을 돌파하라':'호위진 해제　·　인조를 공격하라';
   if(c)msg=({seal:'어인의 낙인',surge:'혹한의 물결',lanes:'어명의 길'})[c.mode]+'　·　붉은 문양을 벗어나라　'+(c.dur+c.start-clock).toFixed(1)+'초';
   const cy=sy(hero.x,hero.y)>H-190&&Math.abs(sx(hero.x,hero.y)-x)<210?camY+60:Math.min(H-130,camY+248);
   if(!b){
     if(cy>camY+150)text(ctx,'“이 깊은 산성까지 어찌 발을 들였느냐.”',x,cy-39,gold,16,'#200d0b',3)
   }
   const g=ctx.createLinearGradient(x-218,cy,x+218,cy);
   for(const [p,col] of [[0,'#09060900'],[.19,'#10090ae8'],[.81,'#10090ae8'],[1,'#09060900']])g.addColorStop(p,col);
   ctx.fillStyle=g;ctx.fillRect(x-218,cy-24,436,36);text(ctx,msg,x,cy,c?'#ffb388':pale,16,'#140b09',2)
 }
 return {load,setup,arrival,attack,enter,tick,mini,draw,ground,hud,open,camera,cross,shortcut,restart,again,back,beacon,kindle,smoke,get lit(){return lit()},
   get guide(){return step===0?lit()?'남문을 클릭해 입장하세요.　[Space]':smoke(beacon().stage)+' · 다섯 줄이 오르면 남문이 열립니다.':step===1?ready()?'행궁 문이 열렸습니다.　[Space]':'수어장과 병사 셋을 처치하세요.　[Space]':'왕과 호위대를 상대하세요.　[1] 쌍화탕'},get stage(){return step},get location(){return names[step]}}
})();
