'use strict';
// Distances match the authored ankle and hoof contacts in tools/royal/strides.py.
const shoeBonus=Object.freeze({boots:5,silkBoots:12,cloudBoots:20});
const gait={base:5.15,rate:0,distance:0,phase:0,last:0,puffs:[],heading:0,step:0};
const mounted=()=>!!state?.mounted;
function shoeEquipped(){
 return Object.keys(shoeBonus).find(k=>state?.gear[k]&&state?.bag[k]>0);
}
function footRate(){return Math.min(120,100+(shoeBonus[shoeEquipped()]||0))}
function topRate(){return mounted()?145:footRate()}
function equipFeet(k){
 const wear=!state.gear[k];
 for(const id of Object.keys(shoeBonus))delete state.gear[id];
 if(wear)state.gear[k]=true;
 gait.rate=Math.min(gait.rate,topRate());
 notify(goods[k]+(wear?' 착용':' 해제')+'　·　달리기 '+footRate()+'%'+(mounted()?'　·　하마 시 적용':''));
}
function togglePony(){
 if(!state)return;
 state.mounted=!mounted();gait.rate=Math.min(gait.rate,topRate());
 gait.phase=0;gait.puffs=[];
 notify(mounted()?'제주 조랑말에 올라탔습니다.　이동 속도 145%':'말에서 내렸습니다.　달리기 '+footRate()+'%');
 if(panel==='status'||panel==='bag')ui(panel)
}
function paintPace(){
 const label=(mounted()?'승마':'달리기')+' '+(going?Math.round(gait.rate):topRate())+'%';
 if($('pace').textContent!==label)$('pace').textContent=label;
 const button=$('mount');
 button.classList.toggle('on',mounted());
 const name=mounted()?'말 내리기':'말 타기';
 if(button.querySelector('b').textContent!==name)button.querySelector('b').textContent=name;
 button.dataset.tip=mounted()?'내리면 달리기 '+footRate()+'%':'제주 조랑말　·　승마 145%';
}
function stride(a,b){
 const len=Math.hypot(a,b);
 if(!len)return;
 const v=proj(a,b);
 facing=(Math.round(Math.atan2(-v[0],v[1]*2)*4/Math.PI)+8)%8;
 const cycle=mounted()?2.56:2.16;
 const touch=mounted()?2/16:1/16;
 const was=Math.floor((gait.phase+1-touch)*2)%2;
 gait.distance+=len;gait.phase=(gait.phase+len/cycle)%1;
 going=true;
 const contact=(gait.phase+1-touch)*2;
 if(was!==Math.floor(contact)%2){
   const side=was===1?1:-1,across=-side*(mounted()?.158:.104);
   const q=(mounted()?.46:.16)-(contact%1)*cycle/2;
   let u=hero.x+(a*q-b*across)/len,w=hero.y+(b*q+a*across)/len;
   gait.puffs.push({x:u,y:w,when:t,side,hoof:mounted()});
   if(gait.puffs.length>7)gait.puffs.shift();
   stepAudio(mounted(),side)
 }
}
function stepAudio(hoof,side){
 if(!soundOn||!ac||ac.state!=='running'||ac.currentTime-gait.last<.106)return;
 gait.last=ac.currentTime;
 const start=ac.currentTime;
 function tap(delay,freq,duration,gain){
   const tone=ac.createOscillator(),volume=ac.createGain(),time=start+delay;
   tone.type='triangle';tone.frequency.value=freq+side*8;tone.frequency.exponentialRampToValueAtTime(52,time+duration);
   volume.gain.setValueAtTime(.001,time);volume.gain.exponentialRampToValueAtTime(gain,time+.004);volume.gain.exponentialRampToValueAtTime(.0001,time+duration);
   tone.connect(volume).connect(sfx.out());tone.start(time);tone.stop(time+duration)
 }
 if(hoof){tap(0,324,.089,.038);tap(.053,242,.063,.026)}
 else tap(0,groundType==='wood'?208:146,.069,.018)
}
function groundTrace(){
 const trail=shoeEquipped();
 const earth=groundType==='country'||groundType==='river'||zone==='farm';
 const snow=zone==='snow';
 for(const e of gait.puffs){
  const p=(t-e.when)/.36;if(p<0||p>=1)continue;
  let x=sx(e.x,e.y),y=sy(e.x,e.y);
  if(groundType==='river'&&Math.abs(e.x+3)<1.83&&Math.abs(e.y+4)<4.32)continue;
  ctx.save();ctx.globalAlpha=(1-p)*.37;
  if(earth)for(let i=0;i<(e.hoof?5:3);i++){
   ellipse(ctx,x+Math.cos(i*4)*p*15,y-p*(i*3+6),2+p*4,1.6+p*2,snow?'#fafcff':'#f5dc9e')
  }else{
   ctx.strokeStyle='#f2ddb0';ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(x,y,3+p*10,1.8+p*5,0,0,Math.PI*2);ctx.stroke()
  }
  if(!e.hoof&&trail&&trail!=='boots'){
   ctx.fillStyle=trail==='silkBoots'?'#ffc1de':'#c6f7ff';ctx.globalAlpha=(1-p)*.86;
   for(let i=0;i<3;i++){
    const u=x+Math.cos(i*2+e.side)*p*16,v=y-(5*i+9)*p,k=(1-p)*(i===1?3.8:2.1);
    ctx.beginPath();ctx.moveTo(u,v-k);ctx.lineTo(u+k*.32,v-.27*k);ctx.lineTo(u+k,v);
    ctx.lineTo(u+.32*k,v+.24*k);ctx.lineTo(u,v+k);ctx.lineTo(u-.32*k,v+.24*k);ctx.lineTo(u-k,v);ctx.lineTo(u-.32*k,v-.24*k);ctx.fill()
   }
  }
  ctx.restore()
 }
}
function advanceTravel(dx,dy,dt){
 if(!(dx||dy||route.length)){gait.rate=0;return}
 const cap=topRate();
 const start=mounted()?105:92;
 const acceleration=mounted()?94:75;
 gait.rate=Math.min(cap,(gait.rate||start)+dt*acceleration);
 let remaining=gait.base*gait.rate/100*dt;
 if(dx||dy){target=null;route=[];move(dy+dx,dy-dx,remaining)}
 else while(remaining>1e-6&&route.length){
   const p=route[0],d=dist(hero,p);
   if(d<.0001){route.shift();continue}
   const previous=gait.distance;
   move(p.x-hero.x,p.y-hero.y,remaining);
   const len=gait.distance-previous;
   if(len<.0001){route=[];break}
   remaining-=len;
   if(dist(hero,p)<.0001)route.shift();
 }
 if(!going)gait.rate=0
}
function resetStride(){
 Object.assign(gait,{rate:0,distance:0,phase:0,puffs:[]})
}
const heroShadow=sheet(212,212);
function drawRunner(x,y){
 const ride=mounted(),tag=ride?'ride':'run',atlas=img[tag+state.id]||img[tag+0];
 const size=atlas.width/8;
 const row=going?Math.round(gait.phase*16)%16:16+[0,1,2,3,4,5,4,3,2,1][Math.floor(t*5)%10];
 const h=(ride?3.62:2.88)*48*Math.SQRT2,foot=ride?.786:.811;
 const offset=fx>0?Math.sin(fx*15)*7:0;
 const g=heroShadow.getContext('2d');
 g.globalCompositeOperation='copy';g.drawImage(atlas,size*facing,size*row,size,size,0,0,212,212);
 g.globalCompositeOperation='source-in';g.fillStyle='#251716';g.fillRect(0,0,212,212);
 ctx.save();ctx.globalAlpha=zone==='hall'?.17:.34;ctx.translate(x,y+1);ctx.transform(.76,.362,-.579,-.076,0,0);
 ctx.drawImage(heroShadow,-h/2,-h*foot,h,h);ctx.restore();
 shadow(x,y,ride?55:27,ride?14:9);
 ctx.drawImage(atlas,size*facing,size*row,size,size,x-h*.5+offset,y-h*foot,h,h);
 return {row,offset,ride}
}

const runningSheets=new Map();
function loadStrides(id=0){
 if(!runningSheets.has(id))runningSheets.set(id,Promise.all(['ride','run'].map(async tag=>{
   img[tag+id]=await artLoad('motion/'+tag+id+'.webp');
 })));
 return runningSheets.get(id)
}
