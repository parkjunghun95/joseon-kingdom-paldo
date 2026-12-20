'use strict';
// 효과음 (출-02): short synthesized cues on the one AudioContext (ac, ui.js); no sound files. Each lasts under 0.6 s.
// Every cue, and sound(hz), goes through one gain: the 효과음 크기 of the menu, 0~100 %, kept on this machine.
// A cue is written to sfx.log (the last 80) and sfx.counts; it is played only with 효과음 on (the checks turn it off).
// The same cue again within its GAP is dropped, so a battle or a 난장 never piles up sounds.
// 엽전 소리 사다리 (건-26): a payment that follows the last within 1.5 s rings one step higher on 궁상각치우 (do re mi
// sol la, two octaves: eight steps, then the top holds); a quiet 1.5 s starts again at 궁. sfx.till counts every one.
const sfx=(()=>{
 const KEY='kj.sfx',ON='kj.sfx.on',STEPS=[0,2,4,7,9,12,14,16],TING=784;
 // Shortest time between two of the same cue, in seconds of the frame clock t. 0.125 s: eight coins a second.
 const GAP={coin:.125,click:.04,hit:.08,volley:.1,blast:.18,gate:.4};
 // Each cue's loudest moment (its parts that sound together, added) and its length in seconds.
 const SIZE={coin:[.062,.2],click:[.03,.035],fail:[.06,.37],build:[.18,.26],done:[.165,.55],rankup:[.1,.46],nanjang:[.072,.45],
   paper:[.09,.35],hit:[.19,.08],volley:[.28,.18],blast:[.266,.5],gate:[.44,.55]};
 const last={},log=[],counts={};
 let level=100,bus=null,grain=null,step=-1,paid=-9,till=0,ringing=[];
 // A browser that refuses storage keeps the full 100 %.
 try{const kept=parseInt(localStorage.getItem(KEY),10);if(Number.isFinite(kept))level=clamp(kept,0,100)}catch{}
 // 효과음 끄기 (soundOn, ui.js) is kept too, as 음악 끄기 is: on unless turned off here before.
 try{soundOn=localStorage.getItem(ON)!=='0'}catch{}
 function enable(v){soundOn=!!v;try{localStorage.setItem(ON,soundOn?'1':'0')}catch{}return soundOn}
 function out(){
   ac=ac||new AudioContext();
   // A new graph for ac (the film check records into its own) gets its own gain.
   if(bus?.context!==ac.destination.context){bus=ac.createGain();bus.gain.value=level/100;bus.connect(ac.destination)}
   return bus
 }
 // Only a running context plays. One the browser holds suspended is asked to resume and this sound is skipped,
 // so nothing waits to ring all at once when it wakes (as the steps and the 주막 music do).
 function live(){
   out();if(ac.state==='running')return true;
   try{ac.resume().catch(()=>{})}catch{}
   return false
 }
 // What rings now never adds up past full: a sound that would take it over 1 is skipped (a battle frame with a
 // blow, a volley and the gate at once).
 const loud=()=>{const now=ac?.currentTime??0;ringing=ringing.filter(r=>r.end>now);return ringing.reduce((n,r)=>n+r.peak,0)};
 function room(peak,len){
   if(loud()+peak>1)return false;
   ringing.push({end:ac.currentTime+len,peak});return true
 }
 function osc(type,f0,f1,at,len,peak){
   const o=ac.createOscillator(),g=ac.createGain();o.type=type;
   o.frequency.setValueAtTime(f0,at);if(f1!==f0)o.frequency.exponentialRampToValueAtTime(f1,at+len);
   g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(peak,at+.004);g.gain.exponentialRampToValueAtTime(.0001,at+len);
   o.connect(g).connect(out());o.start(at);o.stop(at+len+.01)
 }
 // White noise made once (its own seed, so Math.random is never touched), shaped by a filter for each cue.
 function hiss(at,len,peak,kind,f0,f1=f0,q=1,rise=.006){
   if(!grain){grain=ac.createBuffer(1,Math.round(ac.sampleRate*.6),ac.sampleRate);const d=grain.getChannelData(0),r=seed(905);for(let i=0;i<d.length;i++)d[i]=r()*2-1}
   const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();
   s.buffer=grain;f.type=kind;f.Q.value=q;f.frequency.setValueAtTime(f0,at);if(f1!==f0)f.frequency.exponentialRampToValueAtTime(f1,at+len);
   g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(peak,at+rise);g.gain.exponentialRampToValueAtTime(.0001,at+len);
   s.connect(f).connect(g).connect(out());s.start(at,0,len+.01)
 }
 const recipes={
   coin:(n,hz)=>{osc('triangle',hz,hz,n,.2,.05);osc('sine',hz*2.76,hz*2.7,n,.09,.012)},
   click:n=>osc('sine',1320,760,n,.035,.03),
   fail:n=>{osc('triangle',233,226,n,.15,.06);osc('triangle',175,170,n+.17,.2,.06)},
   // 망치 두 번.
   build:n=>{for(const d of [0,.17]){hiss(n+d,.06,.09,'bandpass',1900,1300,2.5);osc('sine',190,85,n+d,.09,.09)}},
   // 징처럼 낮게 울림.
   done:n=>{osc('sine',110,104,n,.55,.11);osc('sine',265,252,n,.4,.035);osc('sine',344,330,n+.01,.3,.02)},
   // 궁 · 각 · 치, 올라가는 세 음.
   rankup:n=>[523,659,784].forEach((hz,i)=>osc('triangle',hz,hz,n+i*.12,.22,.05)),
   // 꽹과리: 쇳소리 여섯 번, 셋씩 끊어 침.
   nanjang:n=>[0,.07,.14,.25,.32,.39].forEach((d,i)=>{const a=i%3?.6:1;osc('square',1180,1120,n+d,.06,.022*a);hiss(n+d,.06,.05*a,'highpass',4200)}),
   // 종이 넘김.
   paper:n=>{hiss(n,.16,.05,'bandpass',1400,3600,1.2,.05);hiss(n+.15,.2,.04,'bandpass',3200,1500,1.4,.06)},
   hit:n=>{hiss(n,.08,.12,'lowpass',2600,900);osc('sine',210,70,n,.07,.07)},
   // 조총 팡.
   volley:n=>{hiss(n,.18,.16,'highpass',900,500,.7);osc('sine',130,48,n,.14,.12)},
   blast:n=>{osc('sine',167,33,n,.5,.116);hiss(n,.42,.15,'lowpass',3400,600)},
   // 성문 부서짐: 낮은 굉음과 뒤따르는 부스러짐.
   gate:n=>{hiss(n,.55,.2,'lowpass',1100,240);osc('sine',72,34,n,.5,.16);hiss(n+.12,.25,.08,'bandpass',700,400,1.5)}
 };
 function play(k,more){
   if(!recipes[k]||t-(last[k]??-9)<(GAP[k]||.1))return false;
   const e={k,at:t,...more};last[k]=t;counts[k]=(counts[k]||0)+1;log.push(e);if(log.length>80)log.shift();
   if(soundOn&&level)try{if(live()&&room(...SIZE[k])){recipes[k](ac.currentTime,more?.hz);e.heard=true}}catch{}
   return true
 }
 function coin(){
   till++;if(t-paid>=1.5)step=-1;paid=t;
   const next=Math.min(step+1,STEPS.length-1);
   if(play('coin',{step:next,hz:Math.round(TING*2**(STEPS[next]/12))}))step=next
 }
 function volume(n){
   if(n===undefined)return level;
   level=clamp(Math.round(+n)||0,0,100);
   try{localStorage.setItem(KEY,String(level))}catch{}
   if(bus)bus.gain.value=level/100;return level
 }
 return {play,coin,volume,enable,out,live,room,log,counts,get till(){return till},get loud(){return loud()}}
})();
