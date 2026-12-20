'use strict';
// World coordinates mirror Blender's Y axis. All entries use the traversable
// threshold as a destination, and several hit bands for taller roof sections.
function hanLanding(){
 groundType='river';
 const arch=gate(-3,-12.16,'town','한양');
 arch.landing=true;
 gate(-3,8.12,'farm');
 block(-3,-15.12,8.02,4.28);
 for(let side of [-1,1]){
  block(-3+side*2.45,-12.654,2.73,1.287);
  block(-3+side*2.741,-10.658,1.355,1.36);
  block(-3+side*2.05,-11.97,.353,.35);
  block(-3+side*1.6,-4,.28,8.63);
  block(-3+side*2.89,1.11,.453,.453);
  block(-3+side*3.31,-8.37,.453,.453);
 }
 for(const x of [-10.54,4.66]){
   block(x,-13.615,5.46,4.67);
   for(let s of [-1,1])block(x+s*2.28,-10.485,1.67,1.63);
   const tavern=x<0;
   add('Quay',x,-11.075,336,.72,{act:tavern?'heal':'fish',label:tavern?'나루 주막':'뱃사공집'})
 }
 for(let [x,y] of [[-8.7,-8.35],[4.96,-8.244],[-7.66,5.41],[6.76,5.08],[-13.82,-9.29],[8.265,-9.61],[-9.06,.73],[2.78,.63],[-6.624,10.44],[2.615,8.2],[-12.44,4.95],[12.413,6],[-8,5.47],[3.1,5.28],[-5.284,8.27],[-.723,8.27]])block(x,y,.76,.76);
 for(let [x,y] of [[-11.9,-3.1],[-9,-5.63],[-7.28,-2.48],[.642,-4.25],[5.74,-2.28],[9.9,-4.961]])water(x,y);
 add('Boat',3.85,-4.72,221,.78);
 npc('Merchant',-5.83,-9.25,'어부 장칠복','fish','?');
 npc('Guard',-1.37,-9.51,'수문장','atlas');
 add('sign',2.04,-2.27,104,.56,{label:'한강',act:'fish'});
}
function landingView(){
 const approach=clamp((-hero.y-1.2)/6.6,0,1);
 const focus=approach*approach*(3-2*approach);
 // Pan so the whole roof is visible at the bridgehead, then ease out in the arch.
 const reach=clamp((hero.y+12.55)/4.35,0,1);
 camX-=Math.round((95+60*reach)*focus);camY+=Math.round((149+90*reach)*focus);
 camX=clamp(camX,W-1918,1918);camY=clamp(camY,H-1055,1439);
}
function landingObject(o,x,y){
 if(o.key==='Quay'){
   hit.push({o,x,y,w:238,top:178,bottom:32},{o,x:x+80,y:y-142,w:248,top:104,bottom:3});
   if(mouse===o||target===o)sign(o,x,y-26);
   if(o.x<0){
     ctx.save();
     for(let i=0;i<14;i++){
      const f=(i/14+t*.26)%1;ctx.globalAlpha=.208*Math.sin(f*Math.PI);
      ellipse(ctx,x+44+f*21+Math.cos(t*1.24+f*5)*11,y-213-103*f,4+13*f,7+11*f,'#fffbef')
     }ctx.restore()
   }
   return true
 }
 if(!o.landing)return false;
 const focus=target===o||mouse===o;
 hit.push({o,x,y,w:177,top:162,bottom:27},
          {o,x:x+86,y:y-158,w:371,top:138,bottom:24},
          {o,x:x+104,y:y-292,w:278,top:151,bottom:3});
 ctx.save();
 let g=ctx.createRadialGradient(x,y-42,2,x,y-42,68);
 g.addColorStop(0,focus?'#ffe77c75':'#ffb83a34');g.addColorStop(1,'#ffc44a00');
 ctx.fillStyle=g;ctx.fillRect(x-68,y-110,136,136);
 ctx.shadowColor='#ffbf44';ctx.shadowBlur=6;
 for(let i=0;i<17;i++){
   const p=(i/17+t*.283)%1;
   ctx.globalAlpha=(focus?1:.76)*Math.sin(p*Math.PI);
   let u=Math.cos(i*21)*37;
   ellipse(ctx,x+u+4*Math.sin(t*2+i),y+u*.49-80*p,1.44,1.91,'#ffefa6')
 }
 ctx.restore();
 // One scroll at the arch, no remote teleport disk or second town sign.
 sign({...o,label:focus?'한양 입장':'한양'},x+2,y-117);
 return true
}
