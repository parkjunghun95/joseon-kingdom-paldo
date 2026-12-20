'use strict';
// Biomes are placed in world space, so shade, falling leaves and flowers move with the camera.
const canopies={
 songni:['Maple','Pine','Ginkgo'],seorak:['Maple','Maple','Pine','Ginkgo'],juwang:['Maple','Pine','Maple'],charyeong:['Ginkgo','Tree','Ginkgo'],pass:['Ginkgo','Maple','Tree'],jiri:['Tree','Pine','Tree'],taebaek:['Pine','Pine','FrostFir'],snow:['FrostFir'],sobaek:['Plum','Pine','Plum','Tree'],
 stars:['Plum','Tree','Ginkgo'],tomb:['Pine','Ginkgo','Tree'],pond:['Plum','Maple','Tree'],lake:['Tree','Plum'],hahoe:['Ginkgo','Tree','Maple'],
 ham:['FrostFir','Pine'],pyong:['Ginkgo','Tree'],daedong:['Ginkgo','Tree','Pine'],jeonju:['Ginkgo','Maple','Plum'],jeju:['Citron'],port:['Pine','Tree'],incheon:['Pine','Ginkgo'],gangneung:['Pine'],farm:['Ginkgo','Tree'],market:['Tree','Ginkgo'],nakdong:['Tree','Maple'],jail:['Pine','Ginkgo']
};
const windColor={Maple:['#cf2916','#f56717','#ffb426'],Plum:['#ffd2db','#fff8f3','#ff9ebe'],Ginkgo:['#ffdd33','#f3ad0b','#ffed79'],Citron:['#95d02d','#d5e845','#fff7c6']};
let breeze=[],flowerHeads=[],skyPets=[],observatory;
function regionalDetails(id){
 const options=canopies[id],rand=seed(250+places[id][1]*50+places[id][2]);
 breeze=[];flowerHeads=[];skyPets=[];observatory=null;
 if(plates[id]||id==='fort')return;
 const pair=places[id][5]==='산';
 if(id==='jeju'){
  // Beside the north and south gates, which a 읍성 board moves out by d tiles.
  const d=townReach(id)-10;
  for(const side of [-1,1]){
   structure('Basalt',side*2.94,-10.97-d,.68,.68,164,.79);
   const plant=tree(side*4.29,10.91+d,false,275);plant.act='pickFruit';plant.name='감귤나무';
  }
 }
 if(id==='stars'){
   observatory=objects.find(o=>o.key==='Tower');
   tree(-6.64,-4.8,true,369);tree(.21,-8.62,false,269);
 }
 if(id==='seorak'||id==='juwang'||id==='pass'||id==='songni'||id==='sobaek'||id==='snow'||id==='taebaek'||id==='jiri'||id==='charyeong'){
   const left=id==='seorak'||id==='sobaek'||id==='charyeong'||id==='jiri';
   let j=left?-1:1;
   for(let [a,b,size] of [[3.73,-4.94,320],[-3.85,3.55,273],[3.48,8.87,297]]){
    let x=a*j;if(openAt(x,b)&&objects.every(o=>dist(o,{x,y:b})>1.46))tree(x,b,false,size)
   }
 }
 let index=0;
 for(const o of objects){
   if(o.key==='Bunny'){
     o.w=108+rand()*14;o.anchor=.775;o.name=id==='snow'?'눈토끼':'당근토끼';
     o.clock=rand()*4;o.anim=0;o.flip=o.x<0;
   }
   if(o.key==='Bloom'&&rand()>.64)flowerHeads.push(o);
   if(!o.trunk)continue;
   if(options)o.key=options[groundType==='street'?Math.floor(rand()*options.length):index++%options.length];
   if(groundType==='street'&&id!=='jeju'&&id!=='ham'&&rand()<.19)o.key='Plum';
   if(pair&&o.w<226)o.w*=1.21;
   if(o.key==='Citron'){o.act='pickFruit';o.name='감귤나무'}
   if(windColor[o.key])breeze.push(o);
 }
 if(['jeju','incheon','port','gangneung','lake','river','nakdong'].includes(id)){
   for(let j=0;j<4;j++)skyPets.push({k:rand()*6+2,x:rand()*420-210,y:rand()*143})
 }
}
// Hares travel only while airborne. A target can finish an existing hop before turning.
function hop(m,dt){
 const duration=1.39;
 m.clock=(m.clock+dt)%duration;
 let p=m.clock/duration;
 m.anim=Math.min(15,Math.floor(p*16));
 if(!m.jump){
   m.jump={x:m.x,y:m.y,dx:0,dy:0};
 }
 if(p<.1875){
   if(m.aimed)return;
   m.aimed=true;
   let a=1.42*t+m.phase,dx=m.origin.x+.85*Math.cos(a)-m.x,dy=m.origin.y+.67*Math.sin(a)-m.y;
   if(target===m||!openAt(m.x+dx,m.y+dy))dx=dy=0;
   if(Math.abs(dx-dy)>.01)m.flip=dx>dy;
   m.jump={x:m.x,y:m.y,dx,dy}
 }else{
   m.aimed=false;
   const u=Math.min(1,(p-.1875)/.5625);
   m.x=m.jump.x+u*m.jump.dx;m.y=m.jump.y+u*m.jump.dy
 }
}
function forestWind(){
 ctx.save();
 for(const o of breeze){
   const x=sx(o.x,o.y),y=sy(o.x,o.y);
   if(x< -300||x>W+300||y<0||y>H+360)continue;
   for(let i=0;i<12;i++){
     let a=i*2.39+o.x*2+o.y+100;
     let f=(t*(.105+i%3*.062)+a)%1;
     let X=x+Math.sin(a)*o.w*.218+Math.sin(t*1.6+a)*14+f*45,Y=y-o.w*(.518-f*.52)+Math.cos(a)*14;
     ctx.save();ctx.translate(X,Y);ctx.rotate(Math.sin(t*3+a)*2.44);
     ctx.globalAlpha=.95*Math.sin(f*Math.PI);ctx.fillStyle=windColor[o.key][i%3];
     ctx.beginPath();ctx.moveTo(0,3);
     if(o.key==='Maple'){ctx.lineTo(-4,0);ctx.lineTo(-2,-1);ctx.lineTo(-2,-4);ctx.lineTo(0,-2);ctx.lineTo(2,-5);ctx.lineTo(3,-1);ctx.lineTo(5,0)}
     else ctx.bezierCurveTo(-6,0,-3,-5,0,-3);
     ctx.quadraticCurveTo(4,-1,0,3);ctx.fill();ctx.restore()
   }
 }
 if(zone==='snow')for(let i=0;i<128;i++){
  const u=1300+i*1.778,x=((1800+camX*.36+u*328+t*6)%(W+30))-15+13*Math.sin(t+u),y=(1500+camY*.36+u*148+t*(17+i%5*9))%(H+50)-25;
  ellipse(ctx,x,y,1.22+i%3*.45,1.54+i%3*.42,'#ffffffe5')
 }
 for(const o of flowerHeads){
   const x=sx(o.x,o.y),y=sy(o.x,o.y);
   if(x< -130||x>W+130||y<0||y>H+200)continue;
   const u=t*.953+o.x*4+o.y,wing=1+Math.abs(Math.sin(t*14+o.y))*4;
   const X=x+38*Math.cos(u),Y=y-40-19*Math.sin(2*u)-Math.sin(u*5)*5;
   ellipse(ctx,X,Y,1,3,'#443817');
   for(let side of [1,-1]){
    ellipse(ctx,X+side*wing*.84,Y-2,wing,3.21,o.y>0?'#ffe767':'#a7eeff');
    ellipse(ctx,X+side*wing*.64,Y+2,.72*wing,2.75,o.y>0?'#ffac13':'#5b9cfa');
    ellipse(ctx,X+side*wing,Y-2,1,.95,'#fffeed')
   }
 }
 for(const p of skyPets){
   let x=((t*42+p.x+camX*.52+2100)%(W+280))-140,y=H*.22+Math.sin(p.k+t*.62)*51+p.y+camY*.21-107;
   if(x< -25||x>W+25)continue;
   ctx.lineCap='round';
   for(let s of [-1,1]){
    const rise=7*Math.sin(4*t+p.k);
    ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+s*6,y-rise-3,x+s*12,y-rise+1);
    ctx.strokeStyle='#48516b8c';ctx.lineWidth=3;ctx.stroke();
    ctx.strokeStyle='#fff9dc';ctx.lineWidth=1.8;ctx.stroke()
   }
 }
 if(observatory){
   let x=sx(observatory.x,observatory.y),y=sy(observatory.x,observatory.y);
   for(let i=0;i<9;i++){
    const a=t*1.33+Math.PI*2*i/9,r=116+9*Math.sin(i*5),f=2.8+2*Math.cos(4*t+2*i);
    ctx.save();ctx.translate(x+r*Math.cos(a),y-196+Math.sin(a)*33+7*Math.sin(t*4+i));
    ctx.rotate(a*.35);ctx.beginPath();
    for(let j=0;j<8;j++){let s=j%2?f*.33:f*1.44;ctx.lineTo(s*Math.cos(j*Math.PI/4),s*Math.sin(j*Math.PI/4))}
    ctx.shadowBlur=6;ctx.shadowColor='#ff7e14';ctx.fillStyle=i%2?'#fffbdc':'#ffe265';ctx.fill();ctx.restore()
   }
 }
 ctx.restore()
}
