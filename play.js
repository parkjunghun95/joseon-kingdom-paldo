'use strict';
const world=$('world'),ctx=world.getContext('2d',{alpha:false}),img={},keys=new Set(),mini=$('mini'),mg=mini.getContext('2d'),miniBase=sheet(272,195);
let pixelScale=1;
let W=1200,H=900,scale=1,camX,camY,hit=[],last=0,mouse=null,walking=0,fx=0,active=true;
function resize(){
 scale=Math.min(innerWidth/1200,innerHeight/900);W=Math.round(innerWidth/scale);H=Math.round(innerHeight/scale);
 let el=$('stage');el.style.cssText='width:'+W+'px;height:'+H+'px;transform:scale('+scale+')';
 if(warRoom.on)warRoom.sizeDesk();
 pixelScale=clamp(scale*devicePixelRatio,1,1.5);
 world.style.width=W+'px';world.style.height=H+'px';
 world.width=Math.round(W*pixelScale);world.height=Math.round(H*pixelScale);
 ctx.setTransform(pixelScale,0,0,pixelScale,0,0);ctx.imageSmoothingQuality='high';
}
function pos(e){let r=$('stage').getBoundingClientRect();return [(e.clientX-r.left)/scale,(e.clientY-r.top)/scale]}
const sx=(x,y)=>Math.round(camX+(x-y)*px),sy=(x,y)=>Math.round(camY+(x+y)*py-ZPX*groundZ(x,y));
function ellipse(c,x,y,w,h,col){c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fillStyle=col;c.fill()}
function shadow(x,y,r,h){
 ctx.save();ctx.translate(x+r*.09,y+3);ctx.scale(r,h);let fill=ctx.createRadialGradient(0,0,.07,0,0,1);fill.addColorStop(0,'#29190494');fill.addColorStop(.66,'#2d1c0640');fill.addColorStop(1,'#0000');ellipse(ctx,0,0,1,1,fill);ctx.restore()
}
function text(c,a,x,y,col='#fff',size=15,stroke='#142736',sw=3){
 c.lineJoin='round';c.font='bold '+size+'px "Malgun Gothic",Gulim';c.textAlign='center';c.lineWidth=sw;
 if(stroke){c.strokeStyle=stroke;c.strokeText(a,x,y)}
 c.fillStyle=col;c.fillText(a,x,y)
}
// The ?·! over an actor's name plate, until its errand is done.
// The 승지 marks a first errand and a reward waiting (팔도 순행 4/5); not an errand under way or done.
const markShown=o=>!!o.mark&&!(o.act==='main'&&state.quest>0&&state.quest!==4)&&!(o.act==='maskQuest'&&state.maskDone);
function sign(o,x,y){
 let n=o.label||o.name;if(!n)return;
 let w=Math.max(84,n.length*15+24);
 if(o.actor){
  const g=ctx.createLinearGradient(x-w/2,0,x+w/2,0);g.addColorStop(0,'#55bbe6');g.addColorStop(.4,'#22568c');g.addColorStop(1,'#092143');
  ctx.fillStyle=g;ctx.fillRect(x-w/2,y-17,w,21);ctx.strokeStyle='#85e9ff';ctx.lineWidth=1;ctx.strokeRect(x-w/2,y-17,w,21);
  for(let d of [-1,1]){
   let p=x+d*(w/2+3);ctx.fillStyle='#369ce0';ctx.fillRect(p-2,y-17,4,22);
   for(let j=0;j<3;j++)ellipse(ctx,p+d*4,y-15+j*9,3,2.5,'#60ddff')
  }
  text(ctx,n,x,y,'#fff3e6',14,'#201329',2.5);
  if(markShown(o)){
    let g=ctx.createLinearGradient(0,y-55,0,y);g.addColorStop(0,'#fff');g.addColorStop(.35,o.mark==='!'?'#ff56ee':'#17e9ff');g.addColorStop(1,o.mark==='!'?'#ab099e':'#1471be');
    ctx.save();ctx.shadowColor='#a7faff';ctx.shadowBlur=7;text(ctx,o.mark,x,y-17+Math.sin(t*3+o.x)*4,g,48,'#ccffff',2);ctx.restore()
  }
 }else{
  let g=ctx.createLinearGradient(0,y-28,0,y+13);g.addColorStop(0,'#ac6a31');g.addColorStop(.42,'#ffe1a8');g.addColorStop(1,'#ce925b');
  ctx.fillStyle=g;ctx.fillRect(x-w/2,y-24,w,34);ctx.strokeStyle='#633217';ctx.strokeRect(x-w/2,y-24,w,34);
  for(let d of [-1,1]){
   let p=x+d*w/2;ctx.fillStyle='#682c0e';ctx.fillRect(p-3,y-31,6,47);ctx.fillStyle='#206035';ctx.fillRect(p-5,y-26,10,38);ctx.strokeStyle='#f5ce86';ctx.strokeRect(p-5,y-26,10,38);ctx.fillStyle='#79a444';ctx.fillRect(p-3,y-25,2,36)
  }
  text(ctx,n,x,y,'#2a180b',15,'#ffe4b9',2)
 }
}
function player(x,y){
 const {row,offset:dx,ride}=drawRunner(x,y);
 if(state.gear.armor||state.gear.hat){
  ctx.save();const rad=facing*Math.PI/4;
  const bounce=row<16?(ride?-3:3.7)*Math.sin(row*Math.PI/4):0;
  const shift=(ride?-8:0)+(going?5:0);
  ctx.translate(x+dx-Math.sin(rad)*shift,y-(ride?35:7)+bounce+.5*Math.cos(rad)*shift);let gold=ctx.createLinearGradient(-18,0,18,0);['#92380a','#ffcf22','#fff5bc','#ffab0b','#a44308'].forEach((v,i)=>gold.addColorStop(i*.25,v));
  if(state.gear.armor){for(let i=0;i<4;i++){ctx.fillStyle=gold;ctx.strokeStyle='#67341b';ctx.beginPath();ctx.roundRect(-14-i,-40+i*6,28+i*2,8,4);ctx.fill();ctx.stroke()}
   for(let s of [-1,1]){ellipse(ctx,s*16,-38,9,7,'#7e3906');ellipse(ctx,s*16,-39,8,6,gold)}ellipse(ctx,0,-32,5,6,'#1c6fb2')}
  if(state.gear.hat){ctx.fillStyle=gold;ctx.beginPath();ctx.arc(0,-68,20,Math.PI,Math.PI*2);ctx.fill();ellipse(ctx,0,-67,24,4,gold);ellipse(ctx,0,-84,5,7,'#eb4345')}
  ctx.restore()
 }
 nearOcclusion(x,y,hero);
 text(ctx,'Lv.'+state.lv,x,y+16,'#120f0b',14,'#fff5b973',2);text(ctx,'['+state.name+']',x,y+32,'#15100a',15,'#fff8c9bd',2)
}
function draw(o){
 const x=sx(o.x,o.y),y=sy(o.x,o.y);
 if(tycoon.editing&&(o.actor||o.key==='portal'))return;
 if(o.raid){if(!o.dead)raid.draw(o,x,y);return}
 if(o.act==='hunt'&&o.origin){creatures.draw(o,x,y);return}
 if(o.ty==='land'){townLand.draw(o,x,y);return}
 if(o.ty){tycoon.draw(o,x,y);return}
 if(o===hero){if(townLand.aboveBridge(hero.x,hero.y)){player(x,y-20*(1-((hero.x+14.56+(townReach(zone)-10))/2.72)**2));return}if(tycoon.editing){drawRunner(x,y);return}player(x,y-(zone!=='river'&&groundType==='river'&&Math.abs(hero.x+3)<1.7?Math.round(29*Math.max(0,1-((hero.y+4)/4.23)**2)):0));return}
 const edge=(o.key==='Gate'||o.key==='Wall')&&townLand.boundary(o.key);
 const w=edge?edge.w:o.w,h=w*(edge?edge.anchor:o.anchor);
 if(o.dead||!tycoon.editing&&(x<-w||x>W+w||y<-w||y>H+w))return;
 if(o.actor&&portraitActor(o,x,y))return;
 if(plates[zone]&&courtObject(o,x,y))return;
 if(zone==='fort'&&o.key==='portal'){
    sign(o,x,y-45);hit.push({o,x,y,w:128,top:73,bottom:15});return
 }
 if(o.key==='portal'){
  ctx.save();ctx.translate(x,y);ctx.scale(.829,.399);ctx.rotate(t*.7);
  ctx.strokeStyle='#c0faffde';ctx.shadowColor='#ffaaff';ctx.shadowBlur=7;
  for(let k of [38,49,54,57]){ctx.lineWidth=k===49?5:2;ctx.beginPath();ctx.arc(0,0,k,0,6.29);ctx.stroke()}
  for(let i=0;i<12;i++){ctx.rotate(Math.PI/6);ctx.strokeRect(37,-4,8,8)}
  ctx.restore();sign(o,x,y-37)
 }else if(o.key==='sign'){sign(o,x,y)}
 else{
  let frame=o.frames?Math.floor((t*(o.key==='Carp'?.42:.69)+(o.phase||0)+10)*o.frames)%o.frames:0;
  let sprite=edge?edge.sprite:img[o.key==='Farm'&&state.harvest===day()?'Tilled0':o.key+frame],bob=o.actor?Math.sin(t*3+o.y)*1.4:0;
  if(o.key==='Bunny'){sprite=img['Sprout'+o.anim];bob=0}
  if(o.key==='Boat')bob=Math.sin(t*2.21+o.x)*4;
  if(o.key==='Carp'){
    const u=(t*.42+(o.phase||0)+10)%1;bob=-Math.max(0,Math.sin(u*Math.PI*2))*25;
    if(u<.18||u>.45&&u<.78){
      let f=u<.18?u/.18:(u-.45)/.33;
      ctx.save();ctx.translate(x,y);ctx.globalAlpha=.88*(1-f);
      for(let i=0;i<2;i++){
        ctx.strokeStyle=i?'#a6ffff':'#fff';ctx.lineWidth=1.6-i*.5;
        ctx.beginPath();ctx.ellipse(0,1,(13+f*29)*(1-i*.26),(5+f*10)*(1-i*.26),0,0,6.29);ctx.stroke()
      }
      for(let i=0;i<9;i++){
        const d=i*2.396;
        ellipse(ctx,Math.cos(d)*f*32,Math.sin(d)*f*12-Math.sin(f*3.142)*(7+i*2),1.3,2.3,'#dbffff')
      }
      ctx.restore()
    }
  }
  ctx.save();
  if(!tycoon.editing&&(o.trunk||!o.actor&&w>260&&o.key!=='Bridge'&&o.key!=='Rail'&&o.key!=='Spring'&&o.key!=='Farm'&&o.key!=='Steps')&&Math.abs(x-W/2)<105&&y>H/2+3&&y-w*.65<H/2)ctx.globalAlpha=.38;
  if(o.actor){projectedShadow(ctx,sprite,x,y,w,o.anchor,.25);shadow(x,y,24,9)}
  else if(o.key==='Bridge'){ctx.save();ctx.translate(x,y+10);ctx.rotate(-.464);shadow(0,0,289,104);ctx.restore()}
  else if(edge){ctx.save();ctx.translate(x,y+7);ctx.rotate(.46365);shadow(0,0,w*(o.key==='Wall'?.29:.327),o.key==='Wall'?17:53);ctx.restore()}
  else if(!['Spring','Farm','Carp','Bloom','Steps','Rail','Bridge'].includes(o.key))shadow(x,y,w*(o.trunk?.23:.354),w*.13);
  ctx.translate(x,y+bob);if(o.flip&&!edge)ctx.scale(-1,1);
  if(o.damage>0)ctx.globalAlpha=.52;
  if(sprite)ctx.drawImage(sprite,-w/2,-h,w,w);
  ctx.restore();
  if(o.actor)nearOcclusion(x,y,o);
  if(o.key==='Gate'&&townLand.active()){
     if(tycoon.editing)sign({label:places[zone][0]+' '+dominion.ranks[dominion.deed(zone)?.rank||0]},x,y-24)
  }else if(o.label&&(!tycoon.editing||o.key!=='Boat'))sign(o,x,y-(o.actor?91:25));
  if(o.hp&& (o.hp<o.max||target===o||mouse===o)){
   text(ctx,o.name,x,y-88,'#fff6ca',13);ctx.fillStyle='#311b18';ctx.fillRect(x-28,y-84,56,7);ctx.fillStyle='#fa3531';ctx.fillRect(x-27,y-83,54*o.hp/o.max,5)
  }
 }
 if(o.act)hit.push({o,x,y,w:o.actor?69:Math.min(w*.71,275),top:o.actor?133:o.key==='Farm'?131:o.key==='portal'?72:h*.82,bottom:o.actor?12:o.key==='Farm'?102:w*.122})
}
function minimap(){
 if(miniDirty){
  const g=miniBase.getContext('2d');g.fillStyle='black';g.fillRect(0,0,272,195);g.imageSmoothingQuality='high';
  if(plates[zone])courtMini(g);else{
  g.drawImage(floor,(floor.width-3584)/2,(floor.height-1872)/2,3584,1872,2,27,268,141);
  for(let o of objects){if(o.actor||o.key==='Carp'||o.key==='Bloom')continue;
    let x=136+(o.x-o.y)*3.59,y=98+(o.x+o.y)*1.81-groundZ(o.x,o.y)*4.38,w=o.w*.076;
    const edge=(o.key==='Gate'||o.key==='Wall')&&townLand.boundary(o.key);
    if(edge)w=edge.w*.076;
    let sprite=edge?edge.sprite:img[o.key==='Farm'&&state.harvest===day()?'Tilled0':o.key+0];
    if(sprite){g.save();g.translate(x,y);if(o.flip&&!edge)g.scale(-1,1);g.drawImage(sprite,-w/2,-w*(edge?edge.anchor:o.anchor),w,w);g.restore()}
  }}miniDirty=false
 }
 mg.drawImage(miniBase,0,0);
 tycoon.mini(mg);if(zone==='fort')raid.mini(mg);
 for(let o of portals){
   let x=136+(o.x-o.y)*3.59,y=98+(o.x+o.y)*1.81-groundZ(o.x,o.y)*4.38;
   if(plates[zone]){
     ellipse(mg,x,y,3.3,3.3,'#211533');ellipse(mg,x,y,2,2,'#cafbff');
     x+=Math.sign(x-136)*(zone==='town'?29:17);y+=y>98?14:-6
   }
   text(mg,o.label,x,y,'#fff7da',11,'#24180d',3)
 }
 let x=136+(hero.x-hero.y)*3.59,y=98+(hero.x+hero.y)*1.81-groundZ(hero.x,hero.y)*4.38;
 ellipse(mg,x,y,10,10,'#ffefd1');ellipse(mg,x,y,8,8,'#9a361c');mg.drawImage(img.FieldHero,32,192*state.id+22,128,104,x-12,y-10,24,20);
 $('coords').textContent=(zone==='fort'?raid.location:places[zone][0])+'  ('+Math.round(hero.x+18)+', '+Math.round(hero.y+18)+')';
}
function render(){
 pumpNotices();gazette.paint();if(warRoom.on){warRoom.draw();return}
 let [dx,dy]=proj(hero.x,hero.y);camX=Math.round(W*.5-dx);camY=Math.round(H*.498-dy+ZPX*groundZ(hero.x,hero.y));
 if(zone==='river')landingView();
 if(zone==='fort')raid.camera();
 ctx.fillStyle='#03030a';ctx.fillRect(0,0,W,H);tycoon.camera();if(plates[zone]){
   plateClip(1920-camX,1440-camY,W,H,0,0);incense()
 }else ctx.drawImage(floor,camX-floor.width/2,camY-floor.height/2);
 if(groundType==='river')for(let i=0;i<180;i++){let a=32*((t*.01+i*.893)%1)-16,b=(i*1.344%6)-7;if(Math.abs(a+3)>2.45)ellipse(ctx,sx(a,b),sy(a,b),6+Math.sin(t*2+i)*5,1,'#d8ffff85')}
 if(zone==='fort')firelight(raid.stage);
 hit=[];townLand.animations();tycoon.ground();raid.ground();groundTrace();
 if(route.length){let q=route.at(-1);ctx.strokeStyle='#ffffa9';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(sx(q.x,q.y),sy(q.x,q.y),16,8,0,0,Math.PI*2);ctx.stroke()}
 const list=[...objects,hero,...tycoon.visible()];list.sort((a,b)=>(a.x+a.y+(a.depth||0))-(b.x+b.y+(b.depth||0)));
 for(let o of list)draw(o);tycoon.labels();fallingPetals();forestWind();if(zone==='fort')winterNight(raid.stage);sayings.draw();
 for(let q of flashes){if(t-q.at>=1.26)continue;text(ctx,q.text,sx(q.x,q.y),sy(q.x,q.y)-68-38*(t-q.at),q.color,21,'#401e29',3)}
 flashes=flashes.filter(q=>t-q.at<1.26);
 if(tycoon.editing){tycoon.finish();return}
 if(t<notifyUntil)text(ctx,notice+(noticeCount>1?'　×'+noticeCount:''),W/2,H*.16,'#fff6c4',17,'#331d0c',3);
 minimap();raid.hud()
}
function flash(p,txt,color='#fff695'){flashes.push({x:p.x,y:p.y,text:txt,color,at:t})}
function findPath(p,dst,canWalk=openAt,costAt=null){
 let start={x:Math.round(p.x*2)/2,y:Math.round(p.y*2)/2,g:0,f:0};
 if(!canWalk(start.x,start.y)){
  let near=[];for(let x of [-.5,0,.5])for(let y of [-.5,0,.5]){let a=heroAt(start.x+x,start.y+y);if(canWalk(a.x,a.y))near.push(a)}
  if(near.length)Object.assign(start,near.sort((a,b)=>dist(a,p)-dist(b,p))[0])
 }
 let best=start,low=dist(p,dst);
 let todo=[start],seen=new Set(),score=new Map();
 function push(node){
   let i=todo.length;todo.push(node);
   while(i>0){let j=(i-1)>>1;if(node.f>=todo[j].f)break;todo[i]=todo[j];i=j}
   todo[i]=node
 }
 function pop(){
   let first=todo[0],tail=todo.pop();if(!todo.length)return first;
   let i=0;
   while(i*2+1<todo.length){
     let j=i*2+1;
     if(j+1<todo.length&&todo[j+1].f<todo[j].f)j++;
     if(tail.f<=todo[j].f)break;todo[i]=todo[j];i=j
   }
   todo[i]=tail;return first
 }
 while(todo.length&&seen.size<5350){
  let n=pop(),id=n.x*256+n.y;
  if(seen.has(id))continue;seen.add(id);
  let d=dist(n,dst);if(d<low){best=n;low=d}if(d<.3)break;
  for(let i=-.5;i<=.5;i+=.5)for(let j=-.5;j<=.5;j+=.5){
   let x=n.x+i,y=n.y+j;if(seen.has(x*256+y)||!canWalk(x,y)||(i*j&&(!canWalk(n.x,y)||!canWalk(x,n.y))))continue;
   let g=n.g+Math.hypot(i,j)*(costAt?costAt(x,y):1);if(g>=(score.get(x*256+y)??Infinity))continue;score.set(x*256+y,g);push({x,y,g,f:g+Math.hypot(dst.x-x,dst.y-y)*(costAt?.68:1.2),prev:n})
  }
 }
 let pts=[];while(best.prev){pts.push(heroAt(best.x,best.y));best=best.prev}if(dist(start,p)>.35)pts.push(start)
 return pts.reverse()
}
function reach(obj){
 if(obj.key==='Throne')return 3.56;
 if(obj.key==='Carp')return 4.48;
 if(obj.key==='Boat')return 3.66;
 if(obj.landing)return .56;
 if(obj.key==='portal')return 1.05;
 if(obj.raid==='door')return 1.13;
 if(obj.raid==='injo')return 4.74;
 if(obj.act==='hunt')return 1.99;
 if(obj.actor)return 1.66;
 return Math.max(2.32,obj.w/107)
}
function walkTo(dest,o=null){
 target=o;let end=dest;
 if(o&&(!openAt(dest.x,dest.y)||o.key==='Carp')){
   let opts=[];for(let i=-4.5;i<=4.5;i+=.5)for(let j=-4.5;j<=4.5;j+=.5){let p=heroAt(Math.round(o.x*2)/2+i,Math.round(o.y*2)/2+j);if(dist(p,o)<reach(o)-.04&&openAt(p.x,p.y))opts.push(p)}
   opts.sort((a,b)=>dist(a,o)+dist(a,hero)*.71-dist(b,o)-dist(b,hero)*.71);end=opts[0]||dest
 }
 route=findPath(hero,end)
}
function move(dx,dy,step){
 let length=Math.hypot(dx,dy);if(!length)return;
 let a=dx/length*Math.min(step,length),b=dy/length*Math.min(step,length);

 if(openAt(hero.x+a,hero.y))hero.x+=a;else a=0;
 if(openAt(hero.x,hero.y+b))hero.y+=b;else b=0;
 stride(a,b)
}
function sim(dt){
 if(warRoom.on){warRoom.sim(dt);return}
 tycoon.tick(dt);
 // A march may land inside tycoon.tick and open its battle; the town step ends there.
 if(warRoom.on)return;
 if(tycoon.editing){going=false;return}
 raid.tick(dt);if(zone==='palace'&&typeof tickPalaceWalks==='function')tickPalaceWalks(dt);
 fx=Math.max(0,fx-dt);going=false;
 let dx=+(keys.has('KeyD')||keys.has('ArrowRight'))-+(keys.has('KeyA')||keys.has('ArrowLeft'));
 let dy=+(keys.has('KeyS')||keys.has('ArrowDown'))-+(keys.has('KeyW')||keys.has('ArrowUp'));
 advanceTravel(dx,dy,dt);
 creatures.tick(dt);
 if(target){
   let obj=target,d=dist(hero,obj),range=reach(obj);
   if(d<range){route=[];if(obj.act==='hunt'){if(t-lastStrike>.59)attack(obj)}
    else {target=null;interact(obj)}}
   else if(obj.raid==='watch'&&!obj.dead&&!route.length)walkTo(obj,obj);
   else if(!route.length){target=null;notify('조금 더 가까이 다가가세요.')}
 }
 if((dx||dy)&&!panel&&zone==='fort'&&raid.cross())return;
 if((dx||dy)&&!panel)for(let p of portals)if(dist(p,hero)<(p.landing?.58:.7)){keys.clear();travel(p.to);return}
 if(t>timer){timer=t+.25;updateHUD()}
}
function getHit(x,y){return hit.findLast(k=>Math.abs(x-k.x)<k.w/2&&y>k.y-k.top&&y<k.y+k.bottom)?.o}
world.onpointermove=e=>{let [x,y]=pos(e);if(tycoon.editing){tycoon.point(x,y);return}mouse=getHit(x,y);world.style.cursor=mouse?'pointer':'default';$('hint').textContent=mouse?(mouse.name||mouse.label||'잉어')+(mouse.ty?'　·　클릭하여 관리':'　·　클릭하여 접근'):'마우스 이동　·　G 상호작용　·　M 지도'};
world.oncontextmenu=e=>e.preventDefault();
world.onpointerdown=e=>{
 if(!state)return;if(panel){closeUI();return}
 $('chatInput').blur();let [x,y]=pos(e);if(tycoon.editing){if(e.button===1)e.preventDefault();tycoon.press(x,y,e.button);return}
 let o=getHit(x,y);if(o?.ty){tycoon.show(o);return}if(!o&&e.button===0&&!target&&sayings.tapHero(x,y))return;walkTo(o||floorPoint(x-camX,y-camY),o)
};
mini.onclick=e=>{let [x,y]=pos(e);let r=mini.getBoundingClientRect();x-=r.left/scale;y-=r.top/scale;walkTo(floorPoint((x-136)/.0749,(y-98)/.075))};
onkeydown=e=>{
 if(panel==='home')return;
 if(panel==='shop'&&$('overlay').classList.contains('purchaseDesk')){
   if(e.code==='Escape'||(e.code==='KeyT'&&!e.target.matches('input'))){e.preventDefault();closeUI()}return
 }
 if(!panel&&state&&!e.target.matches('input,select')&&tycoon.key(e))return;
 if(e.code==='Escape'){if(panel==='home')return;panel?closeUI():ui('menu');return}
 if(e.target.matches('input,select')||!state||e.repeat)return;
 if(e.code==='Enter'&&!panel){e.preventDefault();$('chatInput').focus();return}
 if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault();
 // Browser and OS shortcuts (Ctrl+C, Alt+D, …) never open game windows.
 if(e.ctrlKey||e.metaKey||e.altKey)return;
 const a={KeyM:'atlas',KeyB:'bag',KeyI:'bag',KeyC:'status',KeyQ:'tasks',KeyT:'shop',F1:'help',Digit1:'potion'}[e.code];
 if(a){if(panel===a)closeUI();else ui(a);return}
 if(e.code==='KeyH'&&!panel){ui('mount');return}
 if(panel)return;keys.add(e.code);
 if(e.code==='KeyG'||e.code==='Space'){
 if(zone==='fort'&&raid.shortcut(e.code))return;
 let nearest=objects.filter(o=>o.act&&!o.dead&&(e.code!=='Space'||o.act==='hunt')).sort((a,b)=>dist(hero,a)-dist(hero,b))[0];
 if(nearest)walkTo(nearest,nearest)
 }
};
onkeyup=e=>keys.delete(e.code);onblur=()=>{keys.clear();warRoom.suspend();save()};onresize=resize;
// A slow frame keeps its time, so ×1·×2·×4 on the speed bar is the speed played: the frame's real time, at most
// .25 s (a tab shown again is not played in one go), runs in slices of .06 s or less, each simulated rate times.
// A frame under .06 s is one slice, the same steps as before. A window or the 포폄 card (tycoon.held) opened mid-frame
// stops the rest, and the war room opened by a march landing runs the rest at its own pace (rate 0: one step a slice).
function loop(now){
 const real=Math.min(.25,Math.max(0,(now-last)/1000)),slices=Math.max(1,Math.ceil(real/.06)),dt=real/slices;last=now;t+=real;
 if(state&&panel!=='home'){if(!panel&&!tycoon.held){let previous=day();for(let i=0;i<slices&&!panel&&!tycoon.held;i++){const rate=tycoon.rate;for(let step=0;step<Math.max(rate,1)&&!panel&&!tycoon.held;step++){sim(dt);if(rate)state.seconds+=dt;if(rate&&!tycoon.rate)break}}if(day()!==previous)miniDirty=true}render()}
 bgm.tick();requestAnimationFrame(loop)
}
async function start(){
 resize();initGround();
 let files='Maple Ginkgo FrostFir Citron Basalt RidgeB SnowB HillsB Dokkaebi Bandit Manor Inn MaskGate MaskStage Talisman Shed Dock Rail Pine Mound Ridge Snow Tilled Steps Bridge Boat Pagoda Throne Bloom Bunny Desk Drum Face Farm Fort Gate Guard Guide Hall Hills Hut Jail Lion Market Mask Merchant Officer Plum Royal Shop Spirit Start Tree Wall'.split(' ').map(k=>k+'0');
 for(let [k,n] of Object.entries({Sprout:16,Totem:8,Jade:8,Tower:12,Spring:16,Carp:12,Straw:8}))for(let i=0;i<n;i++)files.push(k+i);
 files.push('FieldHero');
 await Promise.all([creatures.load(),labor.load(),townLand.load(),tycoon.load(),loadStrides(),loadCourt(),raid.load(),typeof loadGestures==='function'?loadGestures():null,...files.map(k=>new Promise((ok,no)=>{let a=img[k]=new Image;a.onload=ok;a.onerror=()=>no(k);a.src='art/'+k+'.png'}))]);
 $('splash').hidden=true;$('splash').style.display='none';home();requestAnimationFrame(loop);setInterval(save,5000)
}
start().catch(e=>{$('splash').textContent='불러오기 오류　'+e;console.error(e)})
