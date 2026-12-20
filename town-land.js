'use strict';
// Town ground is painted once at full resolution. Movement, building plots,
// the bridge and river banks use the same coordinates as the rendered map.
const townLand=(()=>{
 const coast=['jeju','port','incheon','gangneung'];
 // 부산 has both: the 낙동강 to the west and the sea to the east.
 const river=['farm','market','jeonju','pyong','ham','port'];
 const active=(id=zone)=>coast.includes(id)||river.includes(id);
 const channel=id=>river.includes(id),coastal=id=>coast.includes(id);
 const names=['bank0','bank1','bank2','bank3','bank4','reeds','lotus','woodbridge','well','flowers','basalt','wagon',...['boundary','entrance'].flatMap(k=>[0,1,2].map(n=>k+n))];
 const base={bank0:.577,bank1:.577,bank2:.577,bank3:.577,bank4:.577,reeds:.71,lotus:.55,woodbridge:.523,well:.741,flowers:.701,basalt:.63,wagon:.57};
 const sizes={bank0:154,bank1:169,bank2:157,bank3:162,bank4:171,reeds:177,lotus:133,woodbridge:457,well:271,flowers:144,basalt:217,wagon:263};
 const flora={},pools=[],stoneRoad=[];
 const load=()=>Promise.all(names.map(async k=>flora[k]=await artLoad('village/'+k+'.webp')));
 // A 읍성 board (townReach 16) moves the water and the scenery ring out by `edge` tiles.
 const edge=(id=zone)=>townReach(id)-10;
 const seaBank=y=>13.49+edge()+.244*Math.sin(y*.79)+.145*Math.cos(y*1.422);
 const riverBank=y=>-12.629-edge()+.216*Math.sin(y*.86)+.114*Math.sin(y*2.82)+.141*Math.sin(1.84*y);
 const bank=(y,sea)=>sea?seaBank(y):riverBank(y);
 const far=y=>-16.39-edge()-.388*Math.sin(y*.966)+.209*Math.sin(y*1.87);
 const bridgeX=()=>-14.56-edge();
 const aboveBridge=(x,y)=>river.includes(zone)&&Math.abs(y)<1.01&&Math.abs(x-bridgeX())<2.72;
 function blocks(x,y){
  if(coast.includes(zone)&&x>seaBank(y)+.123)return true;
  return river.includes(zone)&&x<riverBank(y)-.067&&x>far(y)+.058&&!aboveBridge(x,y)
 }
 // Below 읍성 the navigable threshold and walls stay put; only the construction and silhouette change with
 // the rank, so delivery routes survive promotion mid-journey. 읍성 widens the board (townReach) and the
 // town is laid out again with the walls six tiles out.
 function boundary(kind){
   if(!active())return null;
   const rank=dominion.deed(zone)?.rank??0;
   if(kind==='Gate'){
     if(rank===3)return null;
     return {sprite:flora['entrance'+rank],w:9.76*48*Math.SQRT2,anchor:.691}
   }
   if(rank===2)return null;
   return {sprite:flora['boundary'+Math.min(2,rank)],w:4.919*48*Math.SQRT2,anchor:.694}
 }
 function gate(id,index){
  const d=edge(id);
  return [[0,-11.5-d],channel(id)?[-17-d,0]:[-11.5-d,0],[11.5+d,0],[0,11.5+d]][index]
 }
 function make(key,x,y,w,depth=0,extra={}){
  return add(key,x,y,w||sizes[key],base[key],{ty:'land',depth,...extra})
 }
 function scenery(id,r){
  pools.length=0;stoneRoad.length=0;
  if(!active(id))return;
  const shore=coast.includes(id),fresh=river.includes(id);
  // Outer ring: radial +d, and the long side stretched with the board. Identity at d=0.
  const d=edge(id),k=1+d/10,ring=(x,y,stretch=1)=>d?Math.abs(x)>=Math.abs(y)?[x+Math.sign(x)*d,stretch?y*k:y]:[stretch?x*k:x,y+Math.sign(y)*d]:[x,y];
  // Order matters: each town replays the same random sequence every visit.
  const sides=[...(shore?[true]:[]),...(fresh?[false]:[])];
  // Deliberately uneven thickets leave view corridors at intersections and at the quays.
  for(const i of [-1,1])for(const j of [-1,1]){
   const waterSide=shore&&i>0||fresh&&i<0;
   for(let n=0;n<5;n++){
    const u=(2.377+n*2.18+.99*r())*j;
    if(!waterSide||n===2||n===4){
     const x=waterSide?i*11.73:i*(11.71+r()*1.717);
     const w=(i+j>0?213:245)+r()*135;
     tree(...ring(x,u),false,w)
    }
    if(n!==2&&(!waterSide||n!==4)){
     const a=(2.711+n*2.26+r()*.67)*i;
     if(j>0||Math.abs(a)>4.5)tree(...ring(a,(j>0?12.052+1.81*r():11.71+r()*.396)*j),n===2,191+r()*153)
    }
   }
  }
  if(fresh){
   // The western road continues over a real walkable arched bridge.
   const out=portals.find(o=>o.x===-11-d&&o.y===0);
   if(out)out.x=-17.21-d;
   make('woodbridge',bridgeX(),0,458,-4);
   // Fish along the river stretch with the board, the last ones keep their margin to the walk limit.
   for(const y of [-10,-5.13,-2.19,2.56,6.54,10.17,14.91]){
    water(-14.46-d+r()*.52,(Math.abs(y)>10?y+Math.sign(y)*d:y*k)+r()*.71);
   }
  }
  for(const sea of sides)for(const y0 of [-10.93,-8.89,-6.32,-3.71,-1.69,1.78,3.92,6.137,9.435,11.69,13.082]){
   const y=y0*k,x=bank(y,sea),u=sea?1:-1;
   if(!sea)make('lotus',x+u*(.79+.32*r()),y+.3,82+r()*49,-1);
   if(r()>.22)make('reeds',x+u*.085,y,95+r()*69);
   make(r()>.55?'bank3':'bank4',x-u*.449,y-.328,103+r()*72)
  }
  for(const s of [-1,1]){
   if(id==='jeju'){
    for(let i=0;i<3;i++)make('basalt',...ring(s*(2.978+2.951*i),11.27),217,.18,{flip:s<0})
   }
   if(id==='pyong'||id==='jeonju')make('flowers',...ring(s*2.06,-11.62,0),151,.06);
   if(id==='farm'||id==='market')make('wagon',...ring(s*2.41,s<0?10.971:-11.514,0),224,0,{flip:s<0});
   make('bank1',...ring(s*1.92,-11.134,0),124,.07)
  }
  // A shared village well beside the south lane, outside all editable plots.
  const well=ring(-2.319,11.217,0);make('well',...well,239,.45);block(...well,1.224,1.136);
  if(id==='ham'){
    for(let i=0;i<4;i++)make('bank3',...ring(11.727,-6.76+i*2),161)
  }
  for(const sea of sides)for(let j=0;j<(sea?128:96);j++){
   const y=(-17+34*r())*k,x=bank(y,sea)+(sea?1:-1)*(.189+r()*(sea?4.4:2.99));
   if(!aboveBridge(x,y))pools.push({x,y,p:r()*10,s:4+r()*15})
  }
 }
 function draw(o,x,y){
   const w=o.w;
   ctx.save();ctx.translate(x,y);if(o.flip)ctx.scale(-1,1);
   if(o.key!=='lotus'&&o.key!=='woodbridge')shadow(0,0,w*.287,w*.078);
   const bob=o.key==='lotus'?Math.sin(t*1.95+o.x)*1.72:0;
   ctx.drawImage(flora[o.key],-w*.5,bob-w*o.anchor,w,w);
   ctx.restore()
 }
 function grassStamp(swatch,x,y,w,r,opacity=1){
   const a=proj(x,y);fo.save();fo.resetTransform();fo.translate(floor.width/2+a[0],floor.height/2+a[1]);
   fo.globalAlpha*=opacity;
   if(r()<.5)fo.scale(-1,1);
   const shadow=fo.createRadialGradient(0,0,0,0,0,w*.353);
   shadow.addColorStop(0,'#20410570');shadow.addColorStop(1,'#23330700');
   fo.save();fo.scale(1,.404);ellipse(fo,1,3,w*.361,w*.354,shadow);fo.restore();
   fo.drawImage(flora[swatch],-w*.5,-w*base[swatch],w,w);fo.restore()
 }
 function blob(x,y,rx,ry,texture,opacity,r){
   fo.save();fo.translate(x,y);fo.beginPath();
   for(let i=0;i<18;i++){
    const a=2*Math.PI*i/18,m=.78+r()*.32;
    const u=Math.cos(a)*rx*m,v=Math.sin(a)*ry*m;
    if(i)fo.lineTo(u,v);else fo.moveTo(u,v)
   }
   fo.closePath();fo.globalAlpha=opacity;fo.fillStyle=textures[texture]||texture;fo.fill();fo.restore()
 }
 function gravel(x,y,s,r){
   fo.save();fo.translate(x,y);fo.rotate(r()*.92-.44);
   ellipse(fo,.024,.017,s,s*.63,'#85522253');
   ellipse(fo,0,0,s,s*.632,r()<.4?'#bb8b52':'#e1b47c');
   ellipse(fo,-s*.26,-s*.24,s*.52,s*.28,'#fff4b88c');
   fo.restore()
 }
 function band(shape,begin,end,top,bottom,fillStyle,al=1){
   fo.save();fo.globalAlpha*=al;fo.beginPath();
   for(let i=0;i<=shape;i++){const x=begin+(end-begin)*i/shape;fo.lineTo(x,top(x,i))}
   for(let i=shape;i>=0;i--){const x=begin+(end-begin)*i/shape;fo.lineTo(x,bottom(x,i))}
   fo.closePath();fo.fillStyle=textures[fillStyle]||fillStyle;fo.fill();fo.restore()
 }
 function approach(dir,r){
   const k=1+edge()/10;
   fo.save();if(dir)fo.rotate(Math.PI*.5);
   const wave=x=>Math.sin(.521*x+dir*.34)*.106+Math.sin(2.619*x+dir)*.053;
   const e=(x,s)=>wave(x)+s*(1.179+.14*Math.sin(1.69*x+dir)+.223*Math.cos(x*.83-dir)+.774*Math.exp(-x*x*.163));
   for(let i=5;i>=0;i--){
    const top=x=>e(x,-1)-i*.097-r()*.134,low=x=>e(x,1)+i*.097+r()*.119;
    band(764,-24*k,24*k,top,low,i<2?'road':'sand',i<1?.994:.416)
   }
   for(const s of [-1,1]){
    for(let n=0;n<294;n++){
      const x=(-18+r()*36)*k;
      if(Math.abs(x)<2.13)continue;
      const y=e(x,s);
      if(r()<.48)leaves(x,y+s*(.241+r()*.247),.063+r()*.15,r);
      if(r()<.62)gravel(x,y-s*r()*.817,.026+r()*.052,r)
    }
    for(let j=0;j<8;j++){
      const tire=x=>s*.581+.087*Math.sin(x*.886)+j*.009;
      band(334,-18*k,18*k,x=>tire(x)-.033-r()*.018,x=>tire(x)+.047+r()*.018,j%3?'#8a551206':'#ffe7ae11')
    }
   }
   for(let i=0;i<46;i++){
     const x=(r()*28-14)*k,y=(r()-.5)*1.46;
     if(Math.abs(x)<2.03)continue;
     const n=r()*6;
     for(let j=0;j<n;j++)gravel(x+r()*.493,y+r()*.246,r()*.063+.03,r)
   }
   fo.restore()
 }
 function watercourse(r,sea){
   // Work in the cross-stream coordinate; banks and solids call the same sampler.
   const k=1+edge()/10;
   fo.save();fo.transform(0,1,1,0,0,0);
   const lo=sea?seaBank:far,hi=sea?()=>40:riverBank;
   for(let i=6;i>=0;i--){
    const edge=i*.189;
    band(1160,-40,40,y=>lo(y)-edge-r()*.16,y=>hi(y)+edge+r()*.146,i>3?'sand':i>0?'road':'#976231',i>2?.35:.68)
   }
   band(1144,-40,40,y=>lo(y),y=>hi(y),'pond',1);
   for(let i=0;i<9;i++){
     const edge=i*.111;
     band(1070,-40,40,y=>lo(y)+edge+r()*.057,y=>hi(y)-edge-r()*.057,sea?'#037ebf':'#0097ba',.071);
     for(const side of [1,-1]){
       const hf=side>0?lo:hi;
       band(690,-27,27,y=>hf(y)-side*.14+r()*.106,y=>hf(y)+side*(.072+edge)+r()*.107,'#86fbe7',.069*(1-i/11));
     }
   }
   for(let i=0;i<(sea?2954:1103);i++){
     const u=(r()*41-20.49)*k,v=lo(u)+r()*(sea?8.8:hi(u)-lo(u));
     path([[u,v],[u+.112,v+.128],[u+.151,v+.133],[u+.302,v+.278]],i%4?'#a9ffff39':'#056d9921',.012+r()*.03)
   }
   for(let i=0;i<520;i++){
     const y=(-20+40*r())*k,side=sea||r()<.5?1:-1;
     const x=side===1?lo(y):hi(y);
     if(r()<.44)gravel(y,x-side*(.094+r()*.307),r()*.131+.032,r);
     const u=x+side*r()*.18;
     path([[y,u],[y+.077,u+.029],[y+.22,u+.019]],'#fefff3ad',.017+r()*.027)
   }
   fo.restore()
 }
 function meadow(r){
   const north=zone==='ham',autumn=zone==='jeonju'||zone==='pyong',island=zone==='jeju';
   const d=edge(),k=1+d/10;
   fill(-40,-40,80,80,north?'grass':'leaf');
   for(let i=0;i<995;i++){
    let x=(r()*46-23)*k,y=(r()*46-23)*k;
    blob(x,y,.45+r()*3.1,.428+r()*2.1,r()<.53?'grass':'leaf',.086+r()*.39,r);
   }
   if(autumn||north||island)fill(-35,-35,70,70,north?'#bdd9e065':island?'#2088722a':'#eaac2430');
   for(let i=0;i<3400*k*k;i++){
    const x=(r()*40-20)*k,y=(r()*40-20)*k;
    const n=r()>.75?4:2;
    for(let j=0;j<n;j++){
      const a=x+r()*.508,b=y+r()*.431;
      if(r()<.288)leaves(a,b,.041+r()*.072,r);
      else if(r()<.12)rosette(a,b,.045+r()*.022,r()<.5?'#ffefa3a2':'#ffffddad',5);
      else{
       const h=.05+r()*.089;
       path([[a-.049,b-.02],[a,b],[a-h*.2,b-h]],i%4?'#43640e41':'#e2ff764e',.017)
      }
    }
   }
   approach(0,r);approach(1,r);
   for(let i=0;i<2;i++){
    fo.save();if(i)fo.rotate(Math.PI*.5);
    for(let side of [-1,1])for(let j=0;j<33;j++){
      const x=(r()*22-11)*k;if(Math.abs(x)<2.00)continue;
      const y=(1.846+r()*.601)*side;
      for(let k=0;k<7;k++)leaves(x+r()*.431,y+(r()-.5)*.244,.103+r()*.135,r)
    }
    fo.restore()
   }
   // Heavy stone threshold and worn central carriage crossing.
   for(let i=-3;i<3;i++){
    for(let j=0;j<3;j++)slab(i*.69,-13.5-d+j*.735,.686,.729,'grey',r,.036)
   }
   for(let j=-3;j<3;j++)for(let i=-3;i<3;i++){
     if(Math.abs(i+.5)+Math.abs(j+.5)>4)continue;
     slab(i*.519,j*.519,.518,.517,'road',r,.029)
   }
   for(let s of [-1,1])for(let k of [-1,1])rosette(s*.772,k*.772,.205,'#83552497',8);
   rosette(0,0,.443,'#8f66388c',12);
   for(let j=0;j<50;j++){
     const x=(r()*7.47+2.456)*(r()<.5?k:-k),y=(r()*7.54+2.501)*(r()<.5?k:-k);
     grassStamp('bank'+(j%3),x,y,31+r()*41,r,.887)
   }
   if(coast.includes(zone))watercourse(r,true);
   if(river.includes(zone))watercourse(r,false);
   // Localised clusters, not an impassable wall of identical trees.
   for(let i=0;i<392*k*k;i++){
    const x=(r()*37-18.5)*k,y=(r()*37-18.5)*k;
    if(Math.min(Math.abs(x),Math.abs(y))<1.51||Math.max(Math.abs(x),Math.abs(y))<10.19+d||blocks(x,y)||aboveBridge(x,y))continue;
    const name='bank'+Math.floor(r()*5);
    grassStamp(name,x,y,61+r()*132,r)
   }
   const types=canopies[zone]||['Tree','Pine'];
   // Distant treetops lie beyond the walkable terrain. They make the transition
   // to the forest continuous when the player zooms out to place buildings.
   const thickets=[];
   for(let i=0;i<442*k*k;i++){
    const x=(r()*56-28)*k,y=(r()*56-28)*k;
    if(Math.max(Math.abs(x),Math.abs(y))<16.96+d||blocks(x,y)||Math.min(Math.abs(x),Math.abs(y))<1.56)continue;
    thickets.push({x,y,w:227+r()*259,key:types[Math.floor(r()*types.length)]})
   }
   fo.save();fo.resetTransform();
   for(const o of thickets.sort((a,b)=>a.x+a.y-b.x-b.y)){
    const [u,v]=proj(o.x,o.y);
    if(Math.abs(u)>floor.width/2+188||Math.abs(v)>floor.height/2+405)continue;
    const w=o.w;fo.drawImage(img[o.key+'0'],floor.width/2+u-w*.5,floor.height/2+v-w*.734,w,w)
   }
   fo.restore()
 }
 function animations(){
   if(!active())return;
   for(const q of pools){
    const x=sx(q.x,q.y),y=sy(q.x,q.y),n=(t*.48+q.p)%1;
    if(!tycoon.editing&&(x<0||x>W||y<0||y>H))continue;
    const u=x+n*6,alpha=.665*Math.sin(Math.PI*n),v=y+Math.sin(2*t+q.p)*1.38;
    ellipse(ctx,u,v,1+q.s*alpha,.464+alpha,'rgba(230,255,254,'+alpha+')')
   }
 }
 function stamp(x,y,k,w,mirror=false){
   ctx.save();ctx.translate(x,y);if(mirror)ctx.scale(-1,1);
   ctx.drawImage(flora[k],-w/2,-w*base[k],w,w);ctx.restore()
 }
 return {active,channel,coastal,boundary,gate,blocks,aboveBridge,load,scenery,meadow,animations,draw,stamp}
})();
