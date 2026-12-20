'use strict';
// The orthographic camera is 30° above the XY plane. One level metre
// projects to 24√6 logical pixels. Keep the same projection for clicks.
const paldoScenes=['palace','hall','town','masks','river','southgate','rampart','refuge'], plates={}, profiles={}, zBuffers={};
const faceOf={
 '대전 승지':'Eunuch','승정원 도승지':'Clerk','내금위장':'Captain','수문장 강무영':'Watch','수문장':'Watch',
 '길잡이 소담':'Sodam','수라간 나인':'Maiden','보부상 조만복':'Seller',
 '이조판서':'Ijo','호조판서':'Hojo','예조판서':'Yejo','병조판서':'Byungjo','형조판서':'Hyungjo','공조판서':'Gongjo',
 '시전 행수':'Silk','의녀 연화':'Medic','사또':'Governor','어부 장칠복':'Fisher','어부':'Fisher','약초꾼':'Herbs',
 '농부 만석':'Grower','탈 장인':'Dancer','관상감 관원':'Sage'
};
const ZPX=24*Math.sqrt(6);
function groundZ(x,y){
 if(zone==='river'&&Math.abs(x+3)<1.7)return .048+.525*Math.max(0,1-((y+4)/4.25)**2);
 if(zone!=='palace')return 0;
 if(Math.abs(x)>2.82)return y<=-9.55?1.54:0;
 return 1.54*clamp((-y-6.36)/3.168,0,1)
}
function floorPoint(u,v){
 let p=unproj(u,v);
 if(zone==='river'&&Math.abs(p.x+3)<2.45){
   // Solve the deck height first, then test the recovered position against the rails.
   let m=0;for(let n=0;n<10;n++)m=groundZ(-3,p.y+m)*ZPX/48;
   return Math.abs(p.x+m+3)<1.7?heroAt(p.x+m,p.y+m):p
 }
 if(zone!=='palace')return p;
 const rise=1.54*ZPX/48, q=rise*clamp((-p.y-6.36)/(3.168+rise),0,1);
 return heroAt(p.x+q,p.y+q)
}
function artLoad(src){
 return new Promise((resolve,reject)=>{
  let im=new Image();im.onload=()=>resolve(im);im.onerror=()=>reject(Error('이미지 '+src.slice(0,70)));im.src=src
 })
}
// The atlas has one destination for the three connected Namhansanseong scenes.
function siegePlate(key){
 plates.fort=plates[key];
 zBuffers.fort=zBuffers[key];
 miniDirty=true
}
async function loadCourt(){
 await Promise.all([...new Set(Object.values(faceOf))].map(async k=>profiles[k]=await artLoad('hi/'+k+'.png')));
 await Promise.all(paldoScenes.map(async k=>{
   const [plate,dep]=await Promise.all([artLoad('hi/'+k+'.webp'),artLoad(window[k+'Heights'])]);
   plates[k]=plate;
   const tmp=sheet(3840,2496),g=tmp.getContext('2d',{willReadFrequently:true});
   g.drawImage(dep,0,0);
   let raw=g.getImageData(0,0,tmp.width,tmp.height).data,z=zBuffers[k]=new Uint8Array(tmp.width*tmp.height);
   for(let i=0;i<z.length;i++)z[i]=raw[i*4];
   tmp.width=tmp.height=1;delete window[k+'Heights']
 }));
 siegePlate('southgate');
}
function plateClip(x,y,w,h,destX,destY){
 const plate=plates[zone],factor=plate.naturalWidth/3840;
 ctx.drawImage(plate,x*factor,y*factor,w*factor,h*factor,destX,destY,w,h)
}
function nearOcclusion(x,y,p){
 const depth=zBuffers[zone];if(!depth)return;
 // Replace the slices of a sprite hidden by higher geometry with the original
 // colour pass. A faint silhouette remains visible for player navigation.
 const player=p===hero,rider=player&&state.mounted;
 const w=rider?220:player?136:98,h=rider?196:player?145:122;
 const rise=rider?167:player?130:112,left=x-w/2,top=y-rise;
 const ix=Math.round(left-camX+1920),iy=Math.round(top-camY+1440);
 const z=groundZ(p.x,p.y)+.277;
 let any=false;
 for(let v=0;v<h;v+=2){
  let threshold=(z+Math.max(0,rise-v)/ZPX)*21.25;
  let i=(iy+v)*3840+ix,start=-1;
  for(let u=0;u<=w;u+=2){
    if(u<w&&depth[i+u]>threshold){if(start===-1)start=u}
    else if(start!==-1){
      if(!any){ctx.save();ctx.beginPath();any=true}
      ctx.rect(left+start,top+v,u-start,Math.min(2,h-v));start=-1
    }
  }
 }
 if(any){
   ctx.clip();ctx.globalAlpha=p===hero?.505:1;
   plateClip(ix,iy,w,h,left,top);ctx.restore()
 }
}
// Each FBX rig has 16 looping idle poses and its own 24-pose action.
// The two clips meet at the neutral poses, frames 0 and 8. The feet never
// move relative to the base of the sprite. See tools/royal/gestures.py.
const gestureSheets=Object.create(null), actorMotion=new WeakMap();
const palaceWalks=new WeakMap();
async function loadGestures(){
 // A titled duplicate (수문장, 어부) shares a face, so each sheet keeps the index it had before.
 await Promise.all([...new Set(Object.values(faceOf)),'WalkSeller','WalkWatch'].map(async(id,index)=>{
   try{
     const image=await artLoad('gestures/'+id+'.webp');
     if(image.width!==1536||image.height!==960)throw Error('Unexpected gesture sheet size');
     gestureSheets[id]={image,index}
   }catch(e){
     // A partial asset update can still use this character's original portrait.
     console.warn('NPC 동작 대신 기본 자세 사용',id,e)
   }
 }))
}
// Convert two 16-frame Blender strides to game coordinates through the
// sprite's scale, so each stance foot stays planted.
const patrolScale=2*(138/2.42)/(48*Math.SQRT2);
function tickPalaceWalks(dt){
 if(zone!=='palace')return;
 for(const o of objects){
   if(!o.actor)continue;
   const id=faceOf[o.label],seller=id==='Seller';
   if(!seller&&id!=='Watch')continue;
   const patrolLength=(seller?.8125:.9375)*patrolScale;
   const sheet=gestureSheets[seller?'WalkSeller':'WalkWatch'];
   if(!sheet||!gestureSheets[id])continue;
   let w=palaceWalks.get(o);
   if(!w){
     w={x:o.x,y:o.y,wait:seller?5.75:8.1,turn:0,dir:1,progress:0,frame:-1,sheet};
     palaceWalks.set(o,w)
   }
   const busy=target===o||mouse===o||dist(o,hero)<2.48;
   const motion=actorMotion.get(o);
   if(busy)w.wait=Math.max(w.wait,1.1);
   w.wait-=dt;
   if(w.wait>0||(!w.turn&&w.frame<0&&motion&&motion.action>=0&&t-motion.last<.18)){
     w.turn=Math.max(0,w.turn-dt/.37);
     w.frame=w.turn>0?32+Math.min(7,Math.floor(8*w.turn)):-1;
     continue
   }
   if(w.frame<0)actorMotion.delete(o);
   if(w.dir===1&&w.turn<1){
     w.turn=Math.min(1,w.turn+dt/.37);
     w.frame=32+Math.min(7,Math.floor(8*w.turn));
     continue
   }
   // Ease at both ends. Drive the rendered phase from distance, including
   // a partial journey resumed after the player interrupted a patrol.
   const speed=seller?.90:1.06;
   const ease=Math.min(1,.36+Math.min(w.progress,1-w.progress)*8);
   const q=clamp(w.progress+w.dir*dt*speed*ease/patrolLength,0,1);
   const x=w.x-(seller?q*patrolLength:0),y=w.y-(seller?0:q*patrolLength);
   if(!openAt(x,y)||objects.some(a=>a!==o&&a.actor&&Math.hypot(x-a.x,y-a.y)<1.14)){
     w.dir=-w.dir;w.wait=4.5;continue
   }
   w.progress=q;o.x=x;o.y=y;
   w.frame=(w.dir===1?0:16)+(Math.round((w.dir===1?q:1-q)*32)%16);
   if(q===1||q===0){
     w.dir=-w.dir;
     w.wait=seller?(q?5.7:6.4):(q?4.7:5.4)
   }
 }
}
function gesturePose(o,asset){
 let s=actorMotion.get(o);
 if(!s){
   const i=asset.index,r=seed(65981+i*20917);
   // Stagger the cast so the court never bows in unison.
   s={r,phase:r()*16,idle:7.9+r()*1.6,action:-1,last:t,near:false,focus:false,
      due:t+.2+((i*5+1)%7)*.81+r()*.29,rest:0,cooldown:0};
   actorMotion.set(o,s)
 }
 const dt=clamp(t-s.last,0,.07);s.last=t;
 const d=dist(o,hero),near=d<(s.near?3.1:2.15);
 const focus=mouse===o||(target===o&&d<4);
 if(((near&&!s.near)||(focus&&!s.focus))&&t>=s.cooldown&&s.action<0){
   s.due=t;s.rest=0
 }
 s.near=near;s.focus=focus;
 if(s.action>=0){
   s.action+=dt*s.fps;
   if(s.action<24)return 16+Math.floor(s.action);
   s.action=-1;s.phase=0;s.rest=t+.19+s.r()*.26;
   s.cooldown=t+.85;s.due=t+(near?2.55:3.24)+s.r()*3.51
 }
 if(t>=s.due){
   // On approach, settle through the closest neutral frame before responding.
   const delta=Math.round(s.phase/8)*8-s.phase;
   if(Math.abs(delta)<=Math.max(.49,25*dt)){
     s.action=0;s.fps=13.2+s.r()*2.5;
     return 16
   }
   s.phase+=Math.sign(delta)*25*dt
 }else if(t>=s.rest){
   s.phase+=dt*s.idle;
   if(s.phase>=16){
     s.phase=0;s.idle=7.9+s.r()*1.6;s.rest=t+.08+s.r()*.44
   }
 }
 return Math.round(s.phase)&15
}
function portraitActor(o,x,y){
 const id=faceOf[o.label],walk=palaceWalks.get(o),moving=walk&&walk.frame>=0;
 const clip=moving?walk.sheet:gestureSheets[id],im=clip?.image||profiles[id];
 if(!im)return false;
 const h=o.act==='training'?144:o.act==='guide'?130:138;
 ctx.save();
 ctx.globalAlpha=.44;
 ctx.translate(x,y);ctx.rotate(.38);shadow(13,-2,33,9);
 ctx.restore();
 const opacity=zone==='hall'?.17:.33;
 if(clip){
   const pose=moving?walk.frame:gesturePose(o,clip),col=pose%8,row=Math.floor(pose/8);
   // Cache a smaller silhouette source for the soft moving shadow.
   if(!clip.mask){
     clip.mask=sheet(512,320);
     clip.mask.getContext('2d').drawImage(im,0,0,512,320)
   }
   projectedShadow(ctx,clip.mask,x,y,h,.81,opacity,col,row,64);
   shadow(x,y,22,7.6);
   ctx.drawImage(im,col*192,row*192,192,192,x-h/2,y-h*.81,h,h)
 }else{
   projectedShadow(ctx,im,x,y,h,.81,opacity);shadow(x,y,22,7.6);
   ctx.drawImage(im,x-h/2,y-h*.81,h,h)
 }
 nearOcclusion(x,y,o);
 sign(o,x,y-100);
 // The body takes a click 72 px wide; only the band of the name plate (117 to 96 px over the feet) is as wide as the plate.
 hit.push({o,x,y,w:72,top:zone==='river'&&!o.mark?119:139,bottom:10},{o,x,y,w:Math.max(84,o.label.length*15+24),top:117,bottom:-96});
 return true
}
function fallingPetals(){
 if(zone!=='palace'&&zone!=='town'&&zone!=='river')return;
 const origins=zone==='river'?[[-8.7,-8.35],[4.96,-8.244],[-7.66,5.41],[6.76,5.08]]:zone==='palace'?[[-7.85,-3.09],[13.5,4.96],[-10.87,10.62],[7.718,12.664],[-7.8,-14.89]]:[[-10.21,5.43],[12.89,8.32],[-10.35,-8.905],[-3.395,-9.826]];
 ctx.save();
 for(const [a,b] of origins){
   let left=sx(a,b),ground=sy(a,b);
   if(left<-360||left>W+330||ground<-50||ground>H+390)continue;
   for(let i=0;i<31;i++){
     const f=(t*(.113+(i%4)*.022)+i*.61735)%1;
     const x=left+Math.sin(i*41.18)*107+Math.sin(t*1.3+i)*17+f*112,y=ground-254+f*267+19*Math.cos(i*78+t);
     ctx.globalAlpha=.85*Math.min(1,f*6,(1-f)*6);
     ctx.fillStyle=['#ffe7df','#ffb7ca','#fff5e9'][i%3];
     ctx.beginPath();ctx.ellipse(x,y,2.7,1+Math.sin(t*3+i)*.65,i+t*1.8,0,Math.PI*2);ctx.fill()
   }
 }
 ctx.restore()
}
function incense(){
 if(zone!=='palace'&&zone!=='hall')return;
 for(let s of [-1,1]){
  let x=zone==='palace'?sx(4.21*s,-10.52):sx(5.46*s,-6.95);
  let y=(zone==='palace'?sy(4.21*s,-10.52)-74:sy(5.46*s,-6.95)-97);
  for(let i=0;i<18;i++){
   let f=(t*.271+i/18)%1,u=x+f*(Math.cos(f*7+t)*9-18),v=y-f*83;
   let g=ctx.createRadialGradient(u,v,0,u,v,4+f*12);
   g.addColorStop(0,'rgba(237,240,250,'+(.14*(1-f))+')');g.addColorStop(1,'#ffffff00');
   ellipse(ctx,u,v,4+f*12,4+f*12,g)
  }
 }
}
function courtObject(o,x,y){
 if(zone==='river')return landingObject(o,x,y);
 if(o.actor||o.key==='portal')return false;
 if(o.label&&o.act){
    let frame=o.key==='Drum'?128:o.key==='Throne'?193:o.key==='Royal'?238:205;
    let dy=o.key==='Throne'?42:o.key==='Drum'?9:23;
    if(zone==='town'&&o.label==='관청'){x-=72;dy=98}
    if(!o.to||mouse===o)sign(o,x,y-dy);
    hit.push({o,x,y,w:frame,top:o.key==='Drum'?164:150,bottom:31})
 }
 return true
}
function courtMini(g){
 g.drawImage(plates[zone],-7,-10,286,186);
 if(zone==='town')for(let o of objects){
   if(!o.actor&&o.act&&o.key!=='portal'&&o.label&&!o.to){
     let x=136+(o.x-o.y)*3.575,y=97.35+(o.x+o.y)*1.787;
     ellipse(g,x,y,3.2,3.2,'#372007');ellipse(g,x,y,2.2,2.2,'#ffdf85')
   }
 }
}
function boundaries(id){
 if(id==='palace'){
  barriers.length=0;
  block(0,-15.63,10.07,5.89);block(0,14.82,9.24,4.45);
  block(5.896,1.845,3.18,3.1);
  for(const s of [-1,1]){
   block(s*9.25,-8.19,14.08,3.53);
   block(s*3.52,-6.67,1.68,1.7);
   block(s*12.8,-3.14,4.5,6.22);
   block(s*10.1,-3.14,1.041,2.57);
   for(let y of [-3.96,5.04,10.01])if(!(s===1&&y<0))block(s*5.99,y,.52,.52);
   for(let x of [4.21,10.16])block(s*x,-10.52,1.4,1.4);
   for(let i=0;i<4;i++)block(s*3.2,8.43+i*1.368,.634,.584)
   block(s*7.97,6.13,.71,.71);
   block(s*9.61,7.42,1.54,1.72)
  }
  for(let [x,y] of [[-7.85,-3.09],[13.5,4.96],[-10.87,10.62],[7.718,12.664],[-7.8,-14.89],[-9,3.23],[13.25,11.9],[8.18,-14.8],[13.94,-14.65],[-14.55,-15.18],[-14.22,6.41],[-12.96,4.23],[14.14,7.43]])block(x,y,.844,.844)
 }else if(id==='hall'){
  barriers.length=0;block(0,-6.534,5.72,5.636);
  for(let s of [-1,1]){
    for(let y of [-3.89,0,3.89])block(s*3.73,y,1.07,2.05);
    block(s*3.63,-6.36,1.31,1.32);
    block(s*5.464,-6.95,.96,.91);
    for(let y of [-5.04,6.21])block(s*5.82,y,.51,.51)
  }
 }else if(id==='town'){
   for(let [x,y] of [[-10.21,5.43],[12.89,8.32],[-10.35,-8.905],[-3.4,-9.83],[10.67,-3.75],[-11.37,-3.77],[12.49,3.84],[-11.88,9.78],[6.59,11.62],[-12.42,4.62],[12.02,-10.96]])block(x,y,.9,.9);
   block(8.53,.31,3.32,2.34);block(-8.84,-.23,2.264,3.27);
   block(6.88,-2.18,1.38,.71);block(3.93,-2.13,1.22,.87);
   block(9.76,-8.79,2.32,2.34);block(-8.66,4.39,1.84,1.95);
   for(let s of [-1,1])for(let j of [-1,1])block(3.177*s,3.01*j,.5,.5)
 }
}

// Reuse the alpha silhouette as a sun shadow on the unbaked field tiles.
// The sun and orthographic projection are shared with tools/royal/base.py.
const shades=new WeakMap();
function projectedShadow(c,sprite,x,y,h,foot,opacity=.32,frame=0,row=0,cell=0){
 if(!sprite)return;
 let image=shades.get(sprite);
 if(!image){
  image=sheet(sprite.width,sprite.height);const g=image.getContext('2d');
  g.drawImage(sprite,0,0);g.globalCompositeOperation='source-in';g.fillStyle='#251716';g.fillRect(0,0,image.width,image.height);
  shades.set(sprite,image)
 }
 c.save();c.globalAlpha*=opacity;c.translate(x,y+1);
 c.transform(.76,.362,-.579,-.076,0,0);
 if(cell)c.drawImage(image,cell*frame,cell*row,cell,cell,-h/2,-h*foot,h,h);
 else c.drawImage(image,-h/2,-h*foot,h,h);
 c.restore()
}
function landscapeShadows(){
 if(plates[zone])return;
 fo.save();
 fo.translate(floor.width/2,floor.height/2);
 for(const o of objects){
  if(o.actor||o.to&&o.key==='portal'||o.key==='sign'||o.frames||['Farm','Rail','Boat','Bloom','Bridge','Wall','Steps'].includes(o.key))continue;
  const [x,y]=proj(o.x,o.y);
  projectedShadow(fo,img[o.key+'0'],x,y,o.w,o.anchor,o.trunk?.31:.177)
 }
 fo.restore()
}
