'use strict';
const frostScale=48*Math.SQRT2;
function firelight(stage){
 ctx.save();ctx.globalCompositeOperation='lighter';
 function glow(x,y,r,warm=true){
   if(x< -r||x>W+r||y< -r||y>H+r)return;
   const p=1+.05*Math.sin(t*11+x)+.028*Math.sin(t*19-y);
   const g=ctx.createRadialGradient(x,y,1,x,y,r*p);
   g.addColorStop(0,warm?'#ff8d40a2':'#8acbfa68');g.addColorStop(.28,warm?'#eb451b49':'#5888f43e');g.addColorStop(1,'#ae350500');
   ctx.fillStyle=g;ctx.fillRect(x-r*1.1,y-r*1.1,r*2.2,r*2.2)
 }
 if(stage===0){
   for(const [x,y,z] of [[-6.487,.708,1.33],[3.744,-4.785,1.367],[8.149,-4.785,1.367]])glow(sx(x,y),sy(x,y)-z*ZPX,53,false)
 }else if(stage===1){
   for(const [x,y] of [[-10.9,4.35],[-10.9,-3],[-3.75,-10.9],[4.15,-10.9],[9.25,-10.9]])glow(sx(x,y),sy(x,y)-2.3*ZPX,92)
 }else{
   for(const s of [-1,1]){
     for(const [a,b,z,n] of [[2.864,3.414,.825,5],[7.284,1.153,0,4],[7.284,-4.477,0,4],[7.284,-10.107,0,4]]){
       const x=camX+frostScale*s*a,y=camY-b*frostScale*.5-ZPX*z;
       glow(x,y-78,118);
       for(let j=0;j<n;j++)for(let m of [-1,1]){
         const u=x+frostScale*m*(.595-.103*j),v=y-ZPX*(.868+j*.353);
         glow(u,v,18);
         ellipse(ctx,u+Math.sin(t*11+v),v-2,1.82,4+Math.sin(t*13-u)*2,'#ffdf9a8d')
       }
     }
     for(let j=0;j<3;j++)glow(camX+s*frostScale*8.35,camY-(1.153-j*5.63)*frostScale*.5-4*ZPX,91)
   }
 }
 ctx.restore()
}
function winterNight(stage){
 if(stage===0)return;
 ctx.save();
 const x=W*.5,y=H*.46,end=Math.min(W*.58,836);
 const v=ctx.createRadialGradient(x,y,212,x,y,end);
 v.addColorStop(0,'#04051a00');v.addColorStop(.58,'#04091519');v.addColorStop(1,stage===1?'#01051586':'#02010bf5');ctx.fillStyle=v;ctx.fillRect(0,0,W,H);
 for(let i=0;i<(stage===1?252:49);i++){
   const z=.21+.79*((i*.81278)%1);
   if(stage===1){
     const u=((i*i*7.278+24*z*(t+Math.sin(t*.6)*.77)+Math.sin(t*1.5+i)*6+camX*.82)%(W+22)+W+22)%(W+22)-11;
     const w=(((i+10)*117.433+t*(19+57*z)+Math.cos(i+t)*4+camY*.82)%(H+20)+H+20)%(H+20)-10;
     ctx.globalAlpha=z*.71;ctx.beginPath();ctx.moveTo(u,w);ctx.lineTo(u+z*2,w+z*3.41);
     ctx.lineWidth=1.5*z+.25;ctx.strokeStyle='#ebf4ff';ctx.stroke()
   }else{
     const f=(t*.175+i*.772)%1,u=x+(i%2?-1:1)*(184+(i*229)%380)+f*Math.cos(i+t)*13;
     ctx.globalAlpha=z*.62*Math.sin(f*Math.PI);
     ellipse(ctx,u,y+340-(i*313)%474-f*190,1.52*z,1.8*z,'#ffe0a3')
   }
 }
 ctx.restore()
}
