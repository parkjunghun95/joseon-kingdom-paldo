'use strict';
// Towns use a half-tile lattice, including the long approach across the western
// bridge. Build its geometry once per layout. The simulation and the survey
// share these edge costs. A trial layout owns a separate, disposable graph.
function createTownPaths(allowed,speed){
 const graphs=new WeakMap(),lattices={};
 const weight=Math.SQRT2*.5;
 // A 읍성 board (townReach 16) needs a wider lattice: rows of 128, d tiles more each way.
 // Built on first use, so towns below 읍성 never allocate it.
 function lattice(reach){
   if(lattices[reach])return lattices[reach];
   const d=reach-10,bits=d?7:6,ox=37+2*d,oy=25+2*d,stride=1<<bits,size=stride*(51+4*d);
   return lattices[reach]={bits,stride,size,
     cell:(x,y)=>Math.round(2*x)+ox+(Math.round(2*y)+oy)*stride,
     X:i=>((i%stride)-ox)*.5,Y:i=>((i>>bits)-oy)*.5,
     offsets:[1,-1,stride,-stride,1+stride,1-stride,stride-1,-stride-1],
     // Search scratch is reused between requests. Returned paths are plain data.
     score:new Float64Array(size),estimate:new Float64Array(size),prev:new Int16Array(size),
     heap:new Int16Array(size+1),slot:new Int16Array(size),count:0}
 }
 function build(a,L){
   const {size,cell,X,Y,offsets}=L;
   const open=new Uint8Array(size),links=new Float32Array(size*8);
   for(let i=0;i<size;i++)open[i]=+allowed(a,X(i),Y(i));
   for(let i=0;i<size;i++){
     if(!open[i])continue;
     for(let j=0;j<8;j++){
       const b=i+offsets[j];if(!open[b])continue;
       if(j>=4&&(!open[cell(X(i),Y(b))]||!open[cell(X(b),Y(i))]))continue;
       links[8*i+j]=(j<4?.5:weight)/speed(a,(X(i)+X(b))*.5,(Y(i)+Y(b))*.5)
     }
   }
   const graph={open,links,L};graphs.set(a.trade,graph);return graph
 }
 // A board that widened since the graph was built gets a fresh one on the wider lattice.
 function graphOf(a){
   const L=lattice(townReach(a.id)),graph=graphs.get(a.trade);
   return graph&&graph.L===L?graph:build(a,L)
 }
 function queue(L,i){
   const {heap,slot,estimate}=L;
   let n=slot[i]||++L.count;
   while(n>1&&estimate[heap[n>>1]]>estimate[i]){
     heap[n]=heap[n>>1];slot[heap[n]]=n;n>>=1
   }
   heap[n]=i;slot[i]=n
 }
 function pop(L){
   const {heap,slot,estimate}=L;
   const i=heap[1],end=heap[L.count--];slot[i]=-1;
   const count=L.count;
   if(count){
     let n=1;
     while(2*n<=count){
       let t=n*2;
       if(t<count&&estimate[heap[t]]>estimate[heap[t+1]])t++;
       if(estimate[heap[t]]>=estimate[end])break;
       heap[n]=heap[t];slot[heap[n]]=n;n=t
     }
     heap[n]=end;slot[end]=n
   }
   return i
 }
 function walk(a,p,d){
   if(!d)return null;
   const {open,links,L}=graphOf(a),{stride,bits,cell,X,Y,offsets,score,estimate,prev,slot}=L;
   let first=cell(p.x,p.y),last=cell(d.x,d.y);
   if(!open[last])return null;
   if(!open[first]){
     const start=first;let near=.82;
     for(const delta of offsets){
       const q=start+delta;
       if(open[q]){
         const r=Math.hypot(p.x-X(q),p.y-Y(q));if(r<near){near=r;first=q}
       }
     }
     if(!open[first])return null
   }
   const hx=last%stride,hy=last>>bits;
   slot.fill(0);score.fill(Infinity);L.count=0;
   score[first]=0;estimate[first]=0;queue(L,first);
   while(L.count){
     const i=pop(L);
     if(i===last){
       const out=[];
       for(let u=i;u!==first;u=prev[u])out.push({x:X(u),y:Y(u)});
       if(Math.hypot(X(first)-p.x,Y(first)-p.y)>.35)out.push({x:X(first),y:Y(first)});
       return out.reverse()
     }
     for(let j=0;j<8;j++){
       const step=links[8*i+j];if(!step)continue;
       const b=i+offsets[j];if(slot[b]<0)continue;
       const g=score[i]+step;if(g>=score[b])continue;
       const dx=Math.abs(hx-b%stride),dy=Math.abs(hy-(b>>bits));
       score[b]=g;prev[b]=i;
       estimate[b]=g+(Math.max(dx,dy)+.41421356*Math.min(dx,dy))*(.5/1.48);
       queue(L,b)
     }
   }
   return null
 }
 // Which lattice points can be walked to from one start point. Cached with the
 // graph, so the placement checks that call it every frame stay cheap.
 const floods=new WeakMap();
 function reaches(a,p,q){
   if(!q)return false;
   const graph=graphOf(a),{size,cell,offsets}=graph.L;
   let seen=floods.get(graph);
   if(!seen){
     seen=new Uint8Array(size);
     const start=cell(p.x,p.y),stack=[start];
     if(graph.open[start])seen[start]=1;else stack.pop();
     while(stack.length){
       const i=stack.pop();
       for(let j=0;j<8;j++){
         if(!graph.links[8*i+j])continue;
         const b=i+offsets[j];if(!seen[b]){seen[b]=1;stack.push(b)}
       }
     }
     floods.set(graph,seen)
   }
   return !!seen[cell(q.x,q.y)]
 }
 return {walk,reaches,reset:a=>graphs.delete(a.trade)}
}
