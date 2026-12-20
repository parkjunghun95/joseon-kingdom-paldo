// Eight directions from five rendered views. Each row is a new articulated pose.
const creatures=(()=>{
 const types={
  Bunny:{size:115,top:76,time:.51,color:'#ffc05c',pace:1.23},
  Dokkaebi:{size:162,top:113,time:.94,color:'#5ee9ff',pace:1.76},
  Jade:{size:135,top:94,time:.81,color:'#6bffe5',pace:1.19},
  Totem:{size:139,top:97,time:.92,color:'#ff9842',pace:1.28}
 };
 const cell=160,foot=.785,impact=.28,duration=.55;
 async function load(){
  await Promise.all(Object.entries(types).map(async ([name,s])=>{
   const image=await artLoad('creatures/'+name+'.webp');
   if(image.width!==cell*5||image.height!==cell*22)throw Error('몬스터 프레임 오류 '+name);
   s.image=image
  }))
 }
 function face(m,x,y){
  let dx=x-m.x,dy=y-m.y;
  if(Math.hypot(dx,dy)<.015)return;
  m.column=Math.round(Math.atan2(Math.abs(dx-dy),dx+dy)*4/Math.PI);
  m.mirror=dx<dy;
 }
 function roam(m,s,dt){
  m.rest-=dt;
  if(m.rest<=0&&!m.step){
   const a=Math.random()*Math.PI*2,
    x=m.x*.55+m.origin.x*.45+Math.cos(a)*s.pace,
    y=m.y*.55+m.origin.y*.45+Math.sin(a)*s.pace;
   m.rest=.7+Math.random()*1.7;
   if(zone==='practice'&&(Math.abs(x)>7.05||Math.abs(y)>6.85))return;
   if(mobs.some(o=>o!==m&&!o.dead&&Math.hypot((o.step?.x??o.x)-x,(o.step?.y??o.y)-y)<.93))return;
   if(Math.hypot(hero.x-x,hero.y-y)<.88)return;
   for(let i=1;i<=7;i++)if(!openAt(m.x+(x-m.x)*i/7,m.y+(y-m.y)*i/7))return;
   face(m,x,y);m.step={x,y,fromX:m.x,fromY:m.y,p:0}
  }
  const step=m.step;
  if(!step){
   if(dist(m,hero)<3.75)face(m,hero.x,hero.y);
   return
  }
  step.p=Math.min(1,step.p+dt/s.time);
  const p=m.key==='Bunny'?clamp((step.p-.06)/.86,0,1):step.p;
  m.x=step.fromX+(step.x-step.fromX)*p;
  m.y=step.fromY+(step.y-step.fromY)*p;
  if(step.p>=1)m.step=null
 }
 function retaliate(m){
  face(m,hero.x,hero.y);
  m.step=null;
  m.counter={age:0,x:hero.x,y:hero.y}
 }
 function tick(dt){
  for(const m of mobs){
   const s=types[m.key];if(!s)continue;
   if(m.dead){
    m.counter=null;m.step=null;
    if(t>m.dead){
     m.dead=0;m.hp=m.max;m.damage=0;m.column=null;
     m.x=m.origin.x;m.y=m.origin.y;m.appear=t
    }
    continue
   }
   if(m.column==null){face(m,hero.x,hero.y);m.column??=0;m.rest=Math.random()*1.55}
   m.damage=Math.max(0,(m.damage||0)-dt);
   if(m.counter){
    const a=m.counter;a.age+=dt;
    if(a.age>=impact&&!a.hit){
     a.hit=true;
     if(dist(hero,m)>reach(m)+.24||dist(hero,a)>1.03)flash(hero,'회피','#b9ffff');
     else{
      const damage=Math.max(1,4*m.lvl-(state.gear.armor?9:0));
      state.hp=Math.max(0,state.hp-damage);flash(hero,'−'+damage,'#ff8b7f');
      if(!state.hp){state.hp=hpCap();state.mp=80;travel('palace');notify('쓰러져 경복궁에서 깨어났습니다.');return}
     }
    }
    if(a.age>=duration)m.counter=null;
   }else if(target===m){
    m.step=null;m.rest=.86;face(m,hero.x,hero.y)
   }else roam(m,s,dt)
  }
 }
 function pose(m){
  if(m.counter)return 14+Math.min(7,Math.floor(m.counter.age*8/duration));
  if(m.step)return 6+Math.min(7,Math.floor(m.step.p*8));
  return Math.floor((t*(m.key==='Bunny'?3.34:4.14)+Math.abs(m.phase)*4)%6)
 }
 // Aimed at the captured position, so moving out of a wind-up really dodges it.
 function trail(m,x,y,s){
  const a=m.counter,u=(a.age-impact)/(duration-impact);
  const endX=sx(a.x,a.y)-x,endY=sy(a.x,a.y)-y-41;
  ctx.save();ctx.translate(x,y);
  if(u<0){
   ctx.strokeStyle=s.color;ctx.globalAlpha=.72;ctx.lineWidth=2;
   ctx.beginPath();ctx.ellipse(endX,endY+42,9-18*u,4-9*u,0,0,Math.PI*2);ctx.stroke();
  }
  // Release just before impact. The leading spark reaches the marked point at the hit frame.
  const release=impact-.136;
  if(a.age>=release){
   ctx.globalAlpha=1-Math.max(0,u)**2;
   for(let j=0;j<10;j++){
    const q=(a.age-release)/(impact-release)-j*.06;
    if(q<0)continue;
    const k=Math.min(q,1),scatter=26*Math.max(0,q-1)**.69;
    const px=endX*k+Math.cos(j*2.4)*scatter;
    const py=endY*k-s.top*.49*(1-k)-Math.sin(Math.PI*k)*20+Math.sin(j*2.4)*scatter;

    ctx.save();ctx.translate(px,py);ctx.rotate(q*8+j*.11);
    ctx.fillStyle=j>2?s.color:'#fff7ca';
    if(m.key==='Dokkaebi'){
     ctx.shadowColor=s.color;ctx.shadowBlur=8;
     ctx.beginPath();ctx.arc(0,0,7-j*.58,0,Math.PI*2);ctx.fill()
    }else if(m.key==='Bunny'){
     ctx.fillRect(-2,-4,4,8);ctx.fillRect(-4,-2,8,4)
    }else{
     ctx.beginPath();ctx.moveTo(-6,0);ctx.quadraticCurveTo(-2,-7,6,0);ctx.quadraticCurveTo(2,7,-6,0);ctx.fill()
    }
    ctx.restore()
   }
  }
  ctx.restore()
 }
 function draw(m,x,y){
  const s=types[m.key];if(!s||!s.image||x< -176||x>W+176||y< -176||y>H+176)return;
  const w=s.size,death=m.dead?clamp((t+12-m.dead)/.66,0,1):0;
  if(death>=1)return;
  const frame=m.column??0,row=m.dead?15:pose(m);
  ctx.save();
  ctx.globalAlpha=(1-death)*clamp((t-(m.appear??-2))/.32,0,1);
  projectedShadow(ctx,s.image,x,y,w,foot,.21,frame,row,cell);
  shadow(x,y,w*.158,w*.056);
  ctx.translate(x,y);
  // The staff sits on the goblin's right, so that atlas was shot from the opposite side.
  if(Boolean(m.mirror)!==(m.key==='Dokkaebi'))ctx.scale(-1,1);
  const punch=m.dead?0:m.damage>0?Math.sin(m.damage/.17*Math.PI):0;
  ctx.rotate(-punch*.17-death*1.1);ctx.translate(-punch*6,-punch*5);
  if(punch>.3)ctx.filter='brightness(1.64) saturate(.72)';
  ctx.drawImage(s.image,cell*frame,cell*row,cell,cell,-w/2,-w*foot,w,w);
  ctx.restore();
  if(m.dead){
   ctx.save();ctx.globalAlpha=Math.sin(death*Math.PI);
   for(let j=0;j<15;j++){
    const a=2.4*j;
    ctx.fillStyle=j%2?s.color:'#fff7b2';
    ctx.save();ctx.translate(x+death*Math.cos(a)*58,y-27-death*(25+52*Math.sin(a)));
    ctx.rotate(a+death*6);ctx.fillRect(-2,-5,4,10);ctx.fillRect(-5,-1,10,2);ctx.restore()
   }
   ctx.restore();return
  }
  if(m.counter)trail(m,x,y,s);
  nearOcclusion(x,y,m);
  if(m.hp<m.max||target===m||mouse===m){
   text(ctx,m.name,x,y-s.top-10,'#fff6ca',13);
   ctx.fillStyle='#311b18';ctx.fillRect(x-28,y-s.top,56,7);
   ctx.fillStyle='#e74136';ctx.fillRect(x-27,y-s.top+1,54*m.hp/m.max,5)
  }
  hit.push({o:m,x,y,w:Math.round(w*.55),top:s.top,bottom:10})
 }
 return {load,tick,draw,retaliate}
})();
