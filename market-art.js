'use strict';
// Blender camera: 45° azimuth, 30° elevation. Positive Blender Y points up-right.
// Products, clerks and customers have distinct layers and share one world projection.
function createMarketPainter(art,biz){
 const metre=48*Math.SQRT2,vertical=metre*Math.sqrt(.75),foot=.669;
 const rooms=['home','inn','herbs','workshop','bazaar','salon','mine','forge','barracks'];
 const names=[...rooms,...rooms.map(s=>s+'Up'),'counter','depot','mill','tilled','road','meal','tea','tavern','soban','moonRoom','musicians','course','council','shipyard','survey','diners','resting','dinersB','restingB','rest','garden','board','light0','light1','light2','light3',
  ...Array.from({length:4},(_,i)=>'produce'+i),...Array.from({length:17},(_,i)=>'guest'+i),...villageArtKeys];
 const goodsAt=Object.keys(biz.catalog);
 const scaleOf=k=>biz.small({k})?4.08:k==='mill'||k==='depot'?6.68:6.15;
 const counters=['stall','fishmonger','butcher','fairground'];
 const objectName=b=>{
  if(b.k==='wood')return 'mill';if(b.k==='store')return 'depot';if(b.k==='field')return 'tilled';
  const k=b.k==='stall'?'bazaar':b.k;
  return k+(b.lv>1&&art[k+'Up']?'Up':'')
 };
 const xy=(x,y,u,v,z=0)=>[x+48*(u+v),y+24*(u-v)-vertical*z];
 function put(im,x,y,w,base=foot){
  ctx.drawImage(im,x-w/2,y-w*base,w,w)
 }
 // The bake tool trims only transparent margins. Keep the same position and
 // size as the 256/244-pixel authoring frames at every zoom level.
 function seated(sheet,frame,kind,x,y,size){
   if(kind>=6){sheet=sheet===art.resting?art.restingB:art.dinersB;kind-=6}
   const k=size/244;
   ctx.drawImage(sheet,104*frame,164*kind,104,164,x+54*k,y+48*k,104*k,164*k)
 }
 function person(g,x,y,clerk=false){
  const kind=g.kind|0,alt=!clerk&&!g.staff&&kind>=6,page=alt?kind+2:kind;
  const sheet=art['guest'+page];
  const h=171*(g.scale||1),dx=g.dx||0,dy=g.dy||0;
  const col=Math.round(Math.atan2(Math.abs(dx-dy),dx+dy)*4/Math.PI);
  const stride=1.235*h/(3.2*metre);
  const frame=(g.action==='walk'?8+Math.floor((Math.abs(g.distance||0)/stride%1)*14):
    g.action==='buy'?22+Math.floor(((g.age-(g.begin??0))/1.42%1)*8):
    Math.floor(((g.age/2.42+kind*.149)%1)*8));
  if(!clerk)shadow(x,y,25,9);
  ctx.save();ctx.translate(x,y);
  if(dx<dy)ctx.scale(-1,1);
  const idx=frame*5+col;
   ctx.drawImage(sheet,(idx%10)*128,Math.floor(idx/10)*192,128,192,-h*.25,-h*(page>=8?166:170)/256,h*.5,h*.75);
  ctx.restore()
 }
 function steam(x,y,s,age,drift=0){
   ctx.save();
   for(let i=0;i<5;i++){
    const t=(age*.46+i/5)%1,r=(3.2+t*10)*s,wx=x+Math.sin(t*6+age*1.7)*s*4.1+t*drift,wy=y-71*t*s;
    const vap=ctx.createRadialGradient(wx,wy,0,wx,wy,r*1.34);
    vap.addColorStop(0,'#fff8df');vap.addColorStop(.4,'#f9faff86');vap.addColorStop(1,'#f9faff00');
    ctx.globalAlpha=Math.sin(Math.PI*t)*.54;ellipse(ctx,wx,wy,r*1.36,r*1.6,vap)
   }
   ctx.restore()
 }
 function glow(x,y,age,k=1){
   ctx.save();ctx.globalCompositeOperation='lighter';
   const halo=ctx.createRadialGradient(x,y,0,x,y,42*k);
   halo.addColorStop(0,'#ffe47faa');halo.addColorStop(.45,'#ff9b3548');halo.addColorStop(1,'#ff891400');
   ctx.globalAlpha*=.58+.14*Math.cos(age*6.71)+.05*Math.sin(age*11.9);
   ellipse(ctx,x,y,46*k,46*k,halo);ctx.restore()
 }
 function serving(a,b,slot){
   return a.trade.guests.find(g=>g.target===b.id&&g.slot===slot&&g.state==='serve')
 }
 function merchant(a,b,x,y){
   const two=biz.clerks(b)>1||serving(a,b,1);
   const age=a.trade.time;
   if(!b.paused){
    for(let i=0;i<(two?2:1);i++){
     const sale=serving(a,b,i),q=two?(i?-.62:.62):0;
     const [u,v]=xy(x,y,q,-.65,.203);
     person({kind:6+i,dx:i?0:.08,dy:1,scale:.776,action:sale?'buy':'idle',
       age:sale?sale.age:age+b.id*.36,begin:sale?.begin},u,v,true)
    }
   }
   put(art.counter,x,y,metre*6.15);
   const left=goodsAt.map(k=>b.shelf?.[k]||0),wares=[];
   // One basket per product first, then use the other spots for additional stock.
   for(let q=0;q<4;q++)for(let i=0;i<left.length&&wares.length<4;i++)if(left[i]>q)wares.push(i);
   for(let i=0;i<wares.length;i++){
    const [px,py]=xy(x,y,(i-(wares.length-1)*.5)*.689,-1.21,.805);
    shadow(px,py,14,5);put(art['produce'+wares[i]],px,py,86.89,.682)
   }
   if(!b.paused){
    for(let i of [-1,1])glow(...xy(x,y,1.477*i,-.835,1.65),age,.77)
   }
 }
 function model(a,b,x,y,ghost){
   const key=objectName(b),im=art[key],age=a.trade.time,small=biz.small(b);
   if(!ghost&&b.phase==='build'){
    const scale=small?.51:1;shadow(x,y,151*scale,60*scale);
    if(b.time<b.max*.33)put(art.foundation,x,y,386*scale,.567);
    else put(art.frame,x,y,364*scale,.66);
    if(b.worker&&b.time>.01){
      for(let i=0;i<8;i++){
        const q=(b.time*1.62+i*.287)%1;
        const s=(i%2?-1:1)*scale,dx=(82+q*33)*s,dy=(17-(i%4)*13-30*q)*scale;
        ellipse(ctx,x+dx,y+dy,(2.7+8*q)*scale,(1.8+6*q)*scale,'rgba(255,229,173,'+(.43*(1-q))+')')
      }
    }
    return
   }
   if(b.k==='field'){if(ghost)put(art.tilled,x,y,metre*6.15);return}
   const w=metre*scaleOf(key);
   projectedShadow(ctx,im,x,y,w,foot,.24);shadow(x,y,small?75:174,small?33:78);put(im,x,y,w);
   if(counters.includes(b.k))merchant(a,b,x,y);
   // 숙련: a ▲ bobs over the roof once the next rank is ready, until it is taken. Not in a fallen town, whose clicks are refused (dominion.held).
   if(!ghost&&dominion.held(a.id)&&biz.rankReady(b)){const [u,v]=xy(x,y,0,0,4.1+.12*Math.sin(age*4.2));text(ctx,'▲',u,v,'#ffd84a',46,'#5a2a0c',7)}
   if(ghost||b.paused)return;
   if(b.k==='garden'){
     for(let i=0;i<3;i++){
       const t=age*1.63+b.x*5.31+b.y*7.18+i*2.09;
       const u=x+45*Math.sin(t*.74)+7*Math.sin(t*2.49),v=y-55+18*Math.cos(1.34*t)+17*Math.sin(.916*t);
       const wing=1+3.18*Math.abs(Math.sin(age*19+i*4));
       ctx.save();ctx.translate(u,v);ctx.rotate(.39*Math.sin(t*1.13));
       for(const j of [-1,1]){
         ellipse(ctx,wing*j,0,wing,4.23,'#73441b');
         ellipse(ctx,wing*j,-.57,wing*.89,3.64,i===1?'#fce4ff':'#fff08d');
         ellipse(ctx,wing*.86*j,3.4,wing*.66,2.39,i===1?'#e42989':'#dea91c')
       }ctx.restore()
     }
   }
   if(b.k==='board'&&b.invite>=0)for(let s of [-1,1])glow(...xy(x,y,s*.846,-.126,1.285),age,.728);
   if(b.k==='mine'){
     for(const i of [-1,1])glow(...xy(x,y,-.22+i*.973,-.774,1.312),age+i,.763);
     if(b.phase==='mining'&&b.worker)for(let j=0;j<9;j++){
       const f=(age*1.055+j*.111)%1;
       const [dx,dy]=xy(x,y,-.26,-1.287,.756);
       ellipse(ctx,dx+41*Math.sin(8.22*j)*f,dy-36*f,9*f+1,6*f+1,'rgba(192,174,150,'+(.31*(1-f))+')')
     }
   }
   if(b.k==='forge'){
     const [fx,fy]=xy(x,y,-.62,-1.128,.667);
     glow(fx,fy,age,1.164);
     steam(...xy(x,y,-.62,-.466,3.239),b.worker?1.217:.67,age,17);
     if(b.worker&&b.phase==='craft'){
       const [a1,a2]=xy(x,y,.603,-1.401,.932);
       const f=age*1.75%1;
       glow(a1,a2,age,.331+.866*(1-f));
       for(let j=0;j<10;j++){
        const u=(j+1)*31.678;
        ellipse(ctx,a1+f*33*Math.cos(u),a2-f*(29+16*Math.sin(u))+26*f*f,1.661*(1-f),2.945*(1-f),j%2?'#fff7a0':'#ff9e39')
       }
     }
   }
   if(b.k==='salon'||b.k==='council'){
     const performance=b.k==='salon'&&biz.row(a,b).some(g=>g.state==='serve');
     for(const s of [-1,1])glow(...xy(x,y,s*(b.k==='salon'?1.425:.924),-1.196,b.k==='salon'?1.724+(b.lv===2?.292:0):1.881),age+s,performance?1.33:.741);
     if(performance)for(let i=0;i<3;i++){
       const phase=(age*.463+i*.333)%1;
       ctx.save();ctx.globalAlpha*=Math.sin(Math.PI*phase);
       text(ctx,i%2?'♩':'♪',x-43+39*i+Math.sin(age*2+i)*10,y-118-phase*93,'#ffe6a2',21,'#571d26',2);
       ctx.restore()
     }
   }
   if(b.k==='home')steam(...xy(x,y,-1.69,.614,3.39),1.17,age+b.id,32);
   if(b.k==='inn'||b.k==='herbs'){
    const inn=b.k==='inn',stock=biz.count(b);
    const [u,v]=inn?xy(x,y,1.632,-1.378,.72):xy(x,y,1.69,-1.321,.54);
    if(stock>0){
      steam(u,v,serving(a,b,0)?1.15:.79,age);glow(u,v+33,age,.83);
      if(b.k==='inn')steam(...xy(x,y,-.736,-1.612,.69),.59,age)
    }
    if(serving(a,b,0)||serving(a,b,1)){
     put(inn?art.meal:art.tea,...xy(x,y,.638,-1.569,.172),89,.682)
    }
   }
   if(b.lv>1&&b.k==='wood')put(art.produce3,x+57,y+40,109,.682)
 }
 function indoors(a,g){return g.state==='serve'&&['inn','salon'].includes(biz.site(a,g.target)?.k)&&g.age>g.begin+.39&&g.service-g.age>.46}
 function motion(a,g,x,y,focus){
   if(g.state==='sitting'){
     const b=biz.site(a,g.bench);
     if(b){
       const q=clamp(Math.min(g.age-g.restBegan,g.standUp-g.age)/.535,0,1);
       const n=q<1?Math.floor(q*8):8+Math.floor((g.age/2.438%1)*10);
       const u=x+(sx(b.x,b.y)-8-x)*q,v=y+(sy(b.x,b.y)+4-28-sy(g.x,g.y))*q;
       if(g===focus)ellipse(ctx,u,v,39,14,'#ffe178ad');
       shadow(u,v,27,12);seated(art.resting,n,g.kind,u-86,v-128,172);
       return {x:u,y:v}
     }
   }
   if(g===focus){
    ctx.save();ctx.translate(x,y);ctx.scale(1,.45);
    ctx.lineWidth=4;ctx.strokeStyle='#fffacc';ctx.beginPath();ctx.arc(0,0,36,0,6.284);ctx.stroke();
    ctx.lineWidth=2.2;ctx.strokeStyle='#fdad3c';ctx.beginPath();ctx.arc(0,0,40,0,6.284);ctx.stroke();
    ctx.restore()
   }
   person(g,x,y);
   if(g.state==='paid'){
    const q=Math.min(1,(g.age-g.paidAt)/1.1);
    if(q<1){
     ctx.save();ctx.globalAlpha*=Math.sin(q*Math.PI);
     for(let i=-1;i<=1;i++){
      const xx=x+12+i*q*29,yy=y-49-36*q-17*Math.sin((q+i*.11)*Math.PI);
      const w=2.7+4.6*Math.abs(Math.cos(q*9+i));
      ellipse(ctx,xx,yy,w,7.8,'#995418');ellipse(ctx,xx-1,yy-1,w*.94,7.2,'#ffdb51');
      ctx.fillStyle='#63381a';ctx.fillRect(xx-w*.34-1,yy-3,w*.62,4);
      ellipse(ctx,xx-w*.45-1,yy-5,1.9,1.6,'#fffccd')
     }
     ctx.restore()
    }
   }
 }

 // Lay out labels in screen pixels, even when viewing a full town. Prefer a
 // short leader over hiding another transaction, and keep unselected sites quiet.
 // The boxes given to reset (the see-through sheets over the map) take no label; covered() asks a fixed sign.
 const occupied=[],covers=[];
 function reset(over=[]){occupied.length=covers.length=0;occupied.push(...over);covers.push(...over)}
 function covered(x,y,w,h,zoom){const u=x*zoom,v=y*zoom;return covers.some(p=>Math.abs(p.u-u)<(p.w+w)/2&&Math.abs(p.v-v)<(p.h+h)/2)}
 function place(x,y,w,h,zoom,options){
   for(const [dx,dy] of options){
    const u=x*zoom+dx,v=y*zoom+dy;
    if(occupied.some(p=>Math.abs(p.u-u)<(p.w+w)/2+3&&Math.abs(p.v-v)<(h+p.h)/2+3))continue;
    occupied.push({u,v,w,h});return [dx,dy]
   }
   return null
 }
 function chat(actor,s,zoom,kind){
   const x=sx(actor.x,actor.y),y=sy(actor.x,actor.y)-95;
   ctx.save();ctx.font='bold 13px "Malgun Gothic",Gulim';
   const width=Math.ceil(ctx.measureText(s).width)+19;
   const v=place(x,y,width,23,zoom,[[0,-16],[0,-44],[width*.51,-18],[-width*.51,-18],[0,-71]]);
   if(!v){ctx.restore();return}
   const [dx,dy]=v;
   const [bg,stroke,fg]=({pay:['#ffdc74','#974017','#532800'],lost:['#fff5e5','#9f4325','#a42d1c'],
     visit:['#fff9db','#72502a','#523115'],tag:['#d6f4eb','#365d56','#12382c'],job:['#efebcd','#634c21','#603819']})[kind];
   ctx.translate(x,y);ctx.scale(1/zoom,1/zoom);ctx.translate(dx,dy);
   ctx.fillStyle='#1e130c4a';ctx.beginPath();ctx.roundRect(1-width*.5,-9,width,23,6);ctx.fill();
   ctx.fillStyle=bg;ctx.strokeStyle=stroke;ctx.lineWidth=1.45;
   ctx.beginPath();ctx.roundRect(-width*.5,-11.5,width,23,6);ctx.fill();ctx.stroke();
   const arrow=clamp(-dx*.64,-width*.5+12,width*.5-12);
   ctx.beginPath();ctx.moveTo(arrow-5,10.5);ctx.lineTo(arrow-dx*.16,17);ctx.lineTo(arrow+4,10.5);ctx.fill();ctx.stroke();
   text(ctx,s,0,4.9,fg,13,'',0);
   ctx.restore();
   hit.push({o:actor,x:x+dx/zoom,y:y+dy/zoom,w:width/zoom,top:11/zoom,bottom:11/zoom})
 }
 function chatter(a,zoom,focus,editing){
   const queue=a.trade.guests.filter(g=>!indoors(a,g)&&(g.bubble&&g.sayUntil>g.age||g===focus));
   const priority=g=>g===focus?10:g.state==='paid'?9:g.state==='serve'?8:g.state==='rest'?7:0;
   for(const g of queue.sort((a,b)=>priority(b)-priority(a))){
     if(g.bubble&&g.sayUntil>g.age)chat(g,g.bubble,zoom,g.state==='paid'?'pay':g.state==='pass'?'lost':g.visits>1?'tag':'visit');
     else if(g===focus)chat(g,g.name+' · '+biz.states[g.state],zoom,'tag')
   }
   if(!editing)return;
   for(const p of a.workers){
    if(p!==focus&&(!p.job&&!p.freight||p.action==='walk'||p.action==='idle'))continue;
    const load=p.freight&&a.trade.freight.find(f=>f.id===p.freight);
    const tending=p.action==='farm'&&a.sites.some(s=>s.id===p.job&&s.phase==='tend');
    const job=tending?'돌보기':({build:'작업',walk:'이동',carry:'운반',harvest:'수확',farm:'파종',idle:'산책'})[p.action];
    const active=load?load.phase==='pickup'?'짐 받으러 가는 중':goods[load.item]+' 배달':job;
    if(p===focus||p.freight||zoom>.81&&p.job)chat(p,(p===focus?p.name+' · ':'')+active,zoom,'job')
   }
 }
 return {indoors,seated,names,model,motion,person,steam,glow,chatter,reset,place,covered,objectName}
}
