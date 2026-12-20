'use strict';
// Every public work is commissioned by the player. Only valid edges of the
// river / jetty are offered. These parcels are outside private building plots.
function townWorks({art,tier,advance,pathTo,say,canPay,fee,merit,announce,btn,ranks,milestones,painter}){
 const sprite=(im,x,y,w,anchor)=>ctx.drawImage(im,x-w*.5,y-w*anchor,w,w);
 const assets=['foundation','quay','quayUp',...Array.from({length:16},(_,i)=>'wheel'+i)];
 const charge=[220,3],coastal=a=>townLand.coastal(a.id),complete=a=>a?.works?.phase==='done';
 const title=a=>coastal(a)?'나루 증축':'물레방아';
 const pier={x:13.43,y:-2.46},banks=[{x:-13.73,y:-4.24},{x:-13.73,y:4.12}];
 // A 읍성 board (townReach 16) moves the river bank and jetty out with it.
 const points=a=>{const d=townReach(a.id)-10;return (coastal(a)?[pier]:banks).map(p=>({...p,x:p.x+Math.sign(p.x)*d}))};
 const end=(a,o)=>({x:coastal(a)?11.87+(townReach(a.id)-10):-10.5-(townReach(a.id)-10),y:coastal(a)?-2.5:o.i?4:-4});
 const pct=o=>Math.min(100,Math.round(100*o.time/o.max));
 function start(a,i){
   if(a.works)return;
   if(tier(a)<1){say('장터마을부터 공동 공사를 시작할 수 있어요.');return}
   if(!canPay(charge)){say('공사에는 220전과 목재 3개가 필요합니다.');return}
   const p=points(a)[i];if(!p)return;
   const o={ty:'civic',k:coastal(a)?'quay':'wheel',phase:'build',time:0,max:9,worker:0,i,...p};
   const probe={x:0,y:0,path:[]};if(!pathTo(a,probe,end(a,o))){say('물가까지 갈 길을 먼저 연결해 주세요.');return}
   a.works=o;fee(charge);say(title(a)+' 공사를 시작합니다.');sfx.play('build')
 }
 // Finish whatever the chosen worker is already carrying before assigning a civic job.
 function work(a,p,dt){
   const o=a?.works;
   if(!o||o.phase==='done'){if(p.civic)delete p.civic;return false}
   if(o.worker&&!a.workers.some(w=>w.id===o.worker))o.worker=0;
   if(o.worker&&o.worker!==p.id||p.freight||p.job)return false;
   const q=end(a,o);
   if(!o.worker){
     if(!pathTo(a,p,q))return false;
     o.worker=p.id;p.civic=true;p.action='walk';p.delay=0
   }
   if(p.path.length){advance(a,p,dt);return true}
   if(dist(p,q)>.46){if(!pathTo(a,p,q)){delete p.civic;o.worker=0}return true}
   p.dx=o.x-p.x;p.dy=o.y-p.y;p.action='build';
   o.time+=dt;
   if(o.time>=o.max){
      o.time=o.max;o.phase='done';o.worker=0;p.action='idle';p.delay=.25;delete p.civic;
      merit(a,6);announce(a,title(a)+' 완공 · '+(coastal(a)?'다음 장부터 뱃손님 두 명':'다음 파종부터 재배 시간 25% 단축'));
      log(places[a.id][0]+' · '+title(a)+' 완공','임무')
   }
   return true
 }
 function water(a,b){
  const irrigate=b?.k==='field'&&complete(a)&&!coastal(a);
  if(irrigate)a.works.crops=(a.works.crops||0)+1;
  return irrigate?.75:1
 }
 function scene(a,list,mode){
    const p=points(a),w=a.works;
    if(w){
     // Works built on the 10-tile board follow the bank out when the town reaches 읍성. A works saved
     // before it kept its index takes the nearest bank or pier.
     w.i??=p.reduce((n,q,i)=>Math.hypot(q.x-w.x,q.y-w.y)<Math.hypot(p[n].x-w.x,p[n].y-w.y)?i:n,0);
     const q=p[w.i]||p[0];w.x=q.x;w.y=q.y;list.push(w)
    }
    else if(coastal(a))list.push({ty:'civic',...p[0],k:'quay',i:0,phase:'first',preview:mode});
    else if(mode)for(let i=0;i<2;i++)list.push({ty:'civic',...p[i],k:'wheel',i,phase:'first',preview:true})
 }
 function spray(x,y,age){
    for(let i=0;i<22;i++){
       const t=(age*1.164+i*.18582)%1,s=(i%5)*8;
       const u=x-17+s+(.5-t)*41+Math.sin(i*1.349)*14;
       const v=y-5+.42*s-(9+(i%7)*2)*4*t*(1-t);
       if(t<.8)ellipse(ctx,u,v,(1-t)*2.38,(1-t)*3.4,'#e6ffffce');
       else ellipse(ctx,u,v+3,(t-.8)*35,.76,'#ceffff9f')
    }
 }
 const signs=[];
 function signsOnTop(zoom){
   for(const {o,x,y,s,done} of signs){
     ctx.save();ctx.font='bold 13px "Malgun Gothic"';
     const w=ctx.measureText(s).width+20;
     const offset=painter.place(x,y,w,22,zoom,[[0,0],[0,26],[0,-25]]);
     if(offset){
       const [dx,dy]=offset;
       ctx.translate(x,y);ctx.scale(1/zoom,1/zoom);ctx.translate(dx,dy);
       ctx.fillStyle=done?'#133d36f5':'#4b351def';ctx.strokeStyle='#f3d398';ctx.lineWidth=1.5;
       ctx.beginPath();ctx.roundRect(-w/2,-11,w,23,3);ctx.fill();ctx.stroke();
       text(ctx,s,0,4.6,'#ffe49e',13,'',0);
       hit.push({o,x:x+dx/zoom,y:y+dy/zoom,w:w/zoom,top:12/zoom,bottom:12/zoom})
     }
     ctx.restore()
   }
   signs.length=0
 }
 function draw(a,o,x,y,mode){
    const jet=o.k==='quay',age=a.trade.time,progress=o.phase==='build'?pct(o):0,done=o.phase==='done';
    ctx.save();
    if(o.preview&&mode){ellipse(ctx,x,y,135,59,'#ffe69565');ellipse(ctx,x,y,65,32,'#27616799')}
    if(jet){
      shadow(x,y+6,123,53);sprite(art[done?'quayUp':'quay'],x,y,393,.645);
      if(done){painter.glow(x-25,y-109,age,.82);painter.glow(x+67,y-60,age+2,.82)}
    }else{
      const i=Math.floor(age*19.2)%16;
      if(o.preview)ctx.globalAlpha=.52;
      if(o.phase==='build'){shadow(x,y,80,31);sprite(progress<31?art.foundation:art.frame,x,y,219,progress<31?.567:.66)}
      else{
        shadow(x,y+9,71,31);sprite(art['wheel'+i],x,y,347,.658);
        if(done)spray(x-8,y-4,age)
      }
    }
    ctx.globalAlpha=1;
    if(o.phase==='build'||mode){
     const s=o.phase==='build'?title(a)+'　'+progress+'%':done?title(a)+' · 운영':jet?'나루 증축 터':o.i?'다리 아래쪽':'다리 위쪽';
     signs.push({o,x,y:y+68,s,done})
    }
    hit.push({o,x,y,w:jet?211:158,top:jet?100:149,bottom:mode?85:35});
    ctx.restore()
 }
 function panel(a){
  const o=a.works,lv=tier(a),jet=coastal(a),ranksInfo=['첫 밭 무료 · 주민 세 명','주막 · 탄광 · 공방 · 마을 공사','기와집 · 기방 · 군영과 조선소','인접 고을 함락전 · 바닷길 원정'];
  const project=title(a),desc=jet?'기와지붕을 올려 뱃손님을 맞습니다. 다음 장부터 두 명이 나루에 더 내립니다.':'물길을 내고 논밭에 물을 댑니다. 다음 파종부터 모든 밭의 재배 시간이 25% 줄어듭니다.';
  const header='<h3>마을 공사<span>'+(o?complete(a)?'완공':'공사 '+pct(o)+'%':'장터마을부터')+'</span></h3>';
  const action=!o?(lv<1?'<p class="marketHint">초가집 완공, 번영 10, 손님 결제 3건이 필요합니다.</p>':
    '<p class="worksCost">공사비　220전 · 목재 3개</p>'+btn('worksite:0',jet?'나루 증축하기':'다리 위쪽에 짓기','wide picked')+(jet?'':btn('worksite:1','다리 아래쪽에 짓기','wide'))):
    complete(a)?'<p class="worksCost">'+(jet?'배로 온 손님 '+(o.arrivals||0)+'명':'물을 댄 횟수 '+(o.crops||0)+'회')+'</p>'+btn('viewwork',title(a)+' 보러 가기','wide'): 
    o.worker?btn('worker:'+o.worker,a.workers.find(p=>p.id===o.worker)?.name+' · 공사 보러 가기','wide'):'<p class="marketHint">짐을 다 나른 일손이 공사를 맡습니다.</p>';
  return header+'<div class="vProject"><img src="village/'+(jet?'quayUp':'wheel4')+'.webp" alt=""><b>'+project+'</b></div><p>'+desc+'</p>'+action+
   '<h3>고을의 성장<span>번영 '+a.score+'</span></h3>'+
   ranks.map((n,i)=>'<div class="rankStep'+(i<=lv?' attained':'')+'"><b>'+(i<lv?'✓':i===lv?'◆':'◇')+'　'+n+'</b><span>번영 '+milestones[i]+'</span><p>'+ranksInfo[i]+'</p></div>').join('')+
   '<p class="marketHint">시설을 짓거나 증축하고, 상품을 팔고, 정착할 식구를 받으면 번영이 오릅니다.</p>'
 }
 return {assets,start,work,complete,water,scene,draw,panel,title,end,signsOnTop}
}
