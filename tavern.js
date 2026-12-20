'use strict';
// Interior projection. All customer times and seats belong to the live market
// order. Entering or leaving this view never creates orders, stock or payment.
function createTavern(art,biz,paint,btn){
 const pads=[[-1.621,.063],[1.464,-.481]];
 const xy=(u,v,z=0)=>[(u+v)*48,(u-v)*24-z*58.788];
 const content=a=>!!a&&['inn','salon'].includes(a.k)&&a.phase==='done';
 const inside=(g,b)=>b&&content(b)&&g.state==='serve'&&g.target===b.id;
 const action=(g,b)=>g.state==='serve'?(g.age-g.begin>=2.38&&g.service-g.age>=2.38?(b.k==='salon'?'공연 감상':'식사 중'):g.service-g.age<2.65?'계산대로 이동':'착석 중'):biz.states[g.state];
 const tab=(a,b)=>biz.listed(a,b).filter(g=>g.state==='serve');
 // Each inn diner is labelled with the dish on the table: 한 상 차림, 달걀찜 상, 장국밥 or 생선구이 상.
 const meal=(g,b)=>b.k==='inn'&&g.item?biz.name(b,g.item)+' · ':'';
 let seats=[],beat=-1,heardAt=-1;
 function music(time,playing){
    const idx=Math.floor(time/.324);
    // While this performance is heard (its clock moving, 효과음 on and above 0) the 배경음악 steps back (bgm.js);
    // held (Space, Ⅱ) or at 효과음 크기 0 it is not heard, and half a second on the music is back.
    if(playing&&soundOn&&sfx.volume()&&time!==heardAt)bgm.hush();
    heardAt=time;
    if(idx===beat||!playing||!soundOn||!ac||ac.state!=='running')return;
    beat=idx;
    const score=[293.66,329.63,392,0,440,392,329.63,293.66,220,246.94,293.66,0,392,329.63,0,220,
        293.66,0,440,493.88,587.33,493.88,440,0,392,329.63,293.66,246.94,220,0,196,0];
    const hz=score[idx%score.length],now=ac.currentTime;
    function pluck(p,vol,time,drum=false){
      const o=ac.createOscillator(),g=ac.createGain();o.type=drum?'sine':'triangle';
      o.frequency.setValueAtTime(p,now);o.frequency.exponentialRampToValueAtTime(p*(drum?.52:.988),now+time);
      g.gain.setValueAtTime(.00001,now);g.gain.exponentialRampToValueAtTime(vol,now+.012);g.gain.exponentialRampToValueAtTime(.00001,now+time);
      o.connect(g);g.connect(sfx.out());o.start(now);o.stop(now+time+.015)
    }
    if(hz){pluck(hz,.031,.95);pluck(hz*2.006,.011,.29)}
    if([0,3,6].includes(idx%8))pluck(idx%8?181:134,.046,.224,true)
 }
 function display(a,b,watch){
  const width=Math.min((W-358)/.885,(H-241)/.677,1720),mid=(W-302)/2,centre=H*.527+.063*width;
  const k=width/(13.12*48*Math.SQRT2);
  const age=a.trade.time,salon=b.k==='salon';
  const padsHere=salon?[[-1.75,-.958],[1.14,-1.572]]:pads;
  const customers=tab(a,b);
  const count=biz.clerks(b);
  const waiting=biz.row(a,b).filter(g=>g.state==='line');
  seats=[];
  ctx.save();
  const bg=ctx.createRadialGradient(mid,centre,48,mid,centre,Math.max(W*.58,H*.56));
  bg.addColorStop(0,'#75451ef0');bg.addColorStop(.6,'#271c17e9');bg.addColorStop(1,'#0d1014f8');
  ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
  ctx.translate(mid,centre);ctx.scale(k,k);
  const w=13.12*48*Math.SQRT2;
  shadow(0,64,443,221);ctx.drawImage(salon?art.moonRoom:art.tavern,-w/2,-w*.575,w,w);
  for(const [x,y] of [[-2.45,3.063],[2.721,3.063],[-3.825,-2.94],[-3.825,1.47],[3.62,-3.19],[-3.62,-3.19]]){
   paint.glow(...xy(x,y,y===-3.19?1.213:2.29),age+x*2,1.27)
  }
  if(!salon&&!b.paused&&biz.count(b)){
   paint.steam(...xy(3.133,2.542,1.0),1.16,age,16);paint.glow(...xy(3.375,2.251,.214),age,1.321)
  }
  const parts=[],labels=[];
  function pose(row,frame,dx,dy,size){
    ctx.drawImage(art.musicians,224*(frame%16),224*row,224,224,dx-.5*size,dy-.779*size,size,size)
  }
  if(salon&&!b.paused){
   const playing=customers.some(g=>g.action==='eat');
   music(age,playing);
   for(let i=0;i<2;i++){
    const x=i?1.073:-1.656,y=2.086;
    parts.push({depth:x-y,run(){
      const [cx,cy]=xy(x,y,.474);
      shadow(cx,cy+2,48,18);
      pose(i,playing?Math.floor((age/(.324*4)%1)*16):Math.floor((age/7.5%1)*16),cx,cy,218)
    }})
   }
  }
  // Workers fetch dishes at the kitchen and walk them to their own tables.
  for(let i=0;i<2;i++){
    const c=customers.find(g=>g.slot===i),[x,y]=padsHere[i];
    if(!salon&&(i<count||c)&&!b.paused){
     const q=c?c.age-c.begin:0,remain=c?c.service-c.age:0;
     const leg=Math.min(q,remain);
     const f=c?clamp(Math.min((leg-.35)/1.73,(4.64-leg)/1.76),0,1):0;
     const from=i?[2.328,1.842]:[-1.54,1.941],to=i?[2.563,-.657]:[-2.995,-.71];
     const u=from[0]+f*(to[0]-from[0]),v=from[1]+f*(to[1]-from[1]);
     const moving=f>.01&&f<.99;
     const sign=(q<remain?1:-1)*(leg<2.4?1:-1);
     const model={staff:true,kind:i?6:7,age:age+.27*i,dx:moving?(to[0]-from[0])*sign:(i?-1:1)*f,dy:moving?(from[1]-to[1])*sign:1,
       distance:(sign<0?1-f:f)*Math.hypot(from[1]-to[1],to[0]-from[0]),scale:.949,action:moving?'walk':c?'buy':'idle'};
     parts.push({depth:u-v,run(){paint.person(model,...xy(u,v))}})
    }
    if(!c){
      if(i>=count||!b.paused)labels.push({u:x,v:y,level:.294,name:i>=count?'두 번째 자리 · '+(b.lv===1?'증축 필요':'점원 대기'):'빈 방석',quiet:true});
      continue
    }
    const elapsed=Math.max(0,c.age-c.begin),remaining=Math.max(0,c.service-c.age);
    const dt=Math.min(elapsed,remaining),f=clamp(dt/1.82,0,1),up=elapsed<remaining;
    const onMat=dt>=1.82;
    const step=clamp((dt-1.82)/.56,0,1);
    const pathA=i?.202:-.202,pathB=-3.133,dd=Math.hypot(x-pathA,y-pathB);
    const u=pathA+f*(x-pathA),v=pathB+f*(y-pathB);
    parts.push({depth:u-v,run(){
     const [dx,dy]=xy(u,v,.17*step);
     if(c===watch)ellipse(ctx,dx,dy,43,21,'#f8df7280');
     if(!onMat){
      const facing=up?1:-1;
      paint.person({...c,action:'walk',dx:facing*(x-pathA),dy:facing*(pathB-y),distance:(up?f:1-f)*dd,scale:.924},dx,dy)
     }else{
      const frame=step<1?Math.min(7,Math.floor(step*8)):8+Math.floor(((elapsed-2.38)/1.42%1)*14);
      const size=3.075*48*Math.SQRT2*.924;
      shadow(dx,dy+4,33,15);
      if(salon&&step>=1)pose(c.kind===9?3:2,Math.floor(((elapsed-2.38)/2.44%1)*16),dx,dy,size);
      else paint.seated(art.diners,frame,c.kind,dx-size/2,dy-size*.746,size)
     }
     seats.push({g:c,x:mid+dx*k,y:centre+(dy-35)*k,w:68*k,h:92*k})
    }});
    if(dt>2.32){
     const [a1,a2]=salon?xy(x+(c.kind===9?-.285:.517),y+.634,.099):xy(x,y-.717,.095);
     parts.push({depth:x-y+(salon?-.15:1),run(){
       if(salon){shadow(a1,a2,38,16);ctx.drawImage(art.course,a1-58.2,a2-74.83,116.4,116.4);return}
       shadow(a1,a2,42,17);ctx.drawImage(art.soban,a1-49.4,a2-57.87,98.8,98.8);
       paint.steam(...xy(x-.101,y-.608,.658),.47,age+i,1)
     }})
    }
    if(onMat)labels.push({u:u+.31,v:v+.31,level:1.7,name:c.name+' · '+meal(c,b)+action(c,b),g:c})
  }
  for(let i=0;i<Math.min(waiting.length,3);i++){
    const g=waiting[i],u=3.54,v=-.116-.823*i;
    const [x,y]=xy(u,v,.588),s=144;
    parts.push({depth:u-v+.53,run(){
      ctx.save();ctx.translate(x,y);ctx.scale(-1,1);
      paint.seated(art.diners,8,g.kind,-s/2,-s*.746,s);ctx.restore()
    }})
  }
  for(const part of parts.sort((a,b)=>a.depth-b.depth))part.run();
  for(const item of labels){
    const [x,y]=xy(item.u,item.v,item.level);
    ctx.save();ctx.translate(x,y);ctx.scale(1/k,1/k);
    ctx.font='bold 14px "Malgun Gothic"';const len=ctx.measureText(item.name).width+24;
    ctx.fillStyle=item.quiet?'#25140cc9':item.g===watch?'#874216fa':'#164038f5';
    ctx.strokeStyle=item.quiet?'#ad804a':'#f9cf7c';ctx.lineWidth=1.4;
    ctx.beginPath();ctx.roundRect(-len*.5,-15,len,26,5);ctx.fill();ctx.stroke();text(ctx,item.name,0,3.6,'#fff3d9',14,'',0);
    ctx.restore()
  }
  ctx.restore()
 }
 function target(x,y){return seats.find(s=>Math.abs(x-s.x)<s.w/2&&Math.abs(y-s.y)<s.h*.72)?.g}
 function panel(a,b,watch){
  const customers=biz.listed(a,b);
  const here=customers.filter(g=>g.state==='serve'),others=customers.filter(g=>g.state!=='serve');
  const salon=b.k==='salon',title=salon?'기방 · 월향루':'주막',key=salon?'wild_berry':'rice';
  const menu=salon?[key]:biz.types.inn.filter(k=>k===key||b.shelf[k]||biz.inbound(a,b,k)),more=menu.filter(k=>k!==key&&state.bag[k]);
  return '<h3>'+title+'<span>'+biz.clerks(b)+'상 운영</span></h3>'+
    (salon?'<p class="marketHint">가야금과 장구의 합주 · 양반과 선비가 산딸기 다과를 즐깁니다. 공연이 끝나면 계산합니다.</p>':'')+
    '<div class="turnover"><span>'+title+' 매출</span><b>'+b.sales.toLocaleString()+'전</b></div>'+
    menu.map(k=>'<p class="amount">'+goods[k]+' '+(b.shelf[k]||0)+'개　운반 '+biz.inbound(a,b,k)+'개<strong>'+(k===key?'한 상':biz.name(b,k))+' '+biz.price(b,k,a)+'전</strong></p>').join('')+
    '<div class="choice">'+btn('supply:'+key,goods[key]+' 출고')+btn('bulk:'+key,'×5')+more.map(k=>btn('supply:'+k,goods[k]+' 출고')).join('')+btn('outside','바깥으로','picked')+'</div>'+
    '<h4>안에 있는 손님　'+here.length+'명</h4>'+
    (here.length?here.map(g=>btn('table:'+g.id,g.name+'　'+meal(g,b)+action(g,b)+' <span>'+Math.ceil(g.service-g.age)+'초</span>','visitorLine'+(g===watch?' picked':''))).join(''):'<p class="marketHint">'+(b.paused?'영업을 멈췄습니다. 바깥에서 재개할 수 있습니다.':biz.count(b)?'다음 손님을 기다리고 있습니다.':salon?'산딸기를 출고하면 다과를 준비합니다.':'쌀을 출고하면 밥을 짓고, 달걀·고기·생선이 들어오면 새 차림을 냅니다.')+'</p>')+
    (watch&&inside(watch,b)?'<div class="guestHead"><div><strong>'+watch.name+'</strong>　'+biz.roles[watch.role]+'<br>'+watch.from+' 출발 · '+watch.visits+'번째 방문<br>계산할 금액　'+watch.price+'전<br>기다린 시간　'+watch.wait.toFixed(1)+'초</div></div>':'')+
    '<h4>오는 길과 대기 줄　'+others.length+'명</h4>'+
    (others.length?others.map(g=>'<p class="amount">'+g.name+'<strong>'+biz.states[g.state]+'</strong></p>').join(''):'<p class="marketHint">기다리는 손님이 없습니다.</p>')+
    '<h4>최근 결제</h4>'+
    (a.trade.book.filter(q=>q.tag==='결제'&&q.shop===b.id).slice(0,4).map(q=>'<p class="marketHint">'+q.msg+'</p>').join('')||'<p class="marketHint">손님이 계산하면 매출에 반영됩니다.</p>')
 }
 return {display,target,panel,inside,content}
}
