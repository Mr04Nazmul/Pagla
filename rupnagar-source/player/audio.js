export function sound(s){
 let ctx,analyser,source,buf
 const audio=new Audio()
 let url
 const resume=()=>{if(!window.AudioContext)return;ctx??=new AudioContext();ctx.resume()}
 function play(id){
  if(!ctx||!s.volume)return
  let [f,d,amp]=({grass:[190,.16,.48],soil:[280,.13,.5],concrete:[510,.09,.38],wood:[345,.12,.55],jump:[230,.17,.42],land:[142,.22,.88],door:[710,.31,.22],pickup:[1200,.08,.15],rice:[2600,.22,.11],water:[802,.24,.2],breath:[900,.48,.085],cloth:[2400,.13,.04],hoe:[440,.23,.42]})[id]||[640,.15,.18]
  const n=ctx.createBufferSource(),g=ctx.createGain(),lp=ctx.createBiquadFilter()
  if(!buf){buf=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);let a=buf.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1}
  n.buffer=buf;lp.frequency.value=f;lp.Q.value=2
  g.gain.setValueAtTime(amp*s.volume,ctx.currentTime);g.gain.exponentialRampToValueAtTime(.0001,ctx.currentTime+d)
  n.connect(lp).connect(g).connect(ctx.destination);n.start(0,Math.random()*.33,d)
 }
 let out
 function input(file){
  resume()
  if(url)URL.revokeObjectURL(url)
  url=URL.createObjectURL(file);audio.src=url
 }
 function talk(){
  resume();if(!ctx)return
  analyser??=ctx.createAnalyser();analyser.fftSize=512
  if(!out){out=ctx.createGain();analyser.connect(out).connect(ctx.destination)}
  out.gain.value=s.volume
  if(url){
   source??=ctx.createMediaElementSource(audio);source.disconnect();source.connect(analyser);audio.currentTime=0;audio.play().catch(()=>{})
  }else{
   // Synthetic calibration syllables, no recorded voice.
   for(let j=0;j<8;j++){
    let o=ctx.createOscillator(),g=ctx.createGain(),start=ctx.currentTime+.36*j
    o.frequency.value=180+28*(j%3);o.type='triangle';g.gain.setValueAtTime(.002,start);g.gain.linearRampToValueAtTime(.15,start+.07);g.gain.exponentialRampToValueAtTime(.001,start+.27);o.connect(g).connect(analyser);o.start(start);o.stop(start+.3)
   }
  }
 }
 const a=new Float32Array(512)
 return {resume,play,talk,input,get duration(){return Number.isFinite(audio.duration)?audio.duration:3},stop(){audio.pause();if(out)out.gain.value=0},level(){if(!analyser)return 0;analyser.getFloatTimeDomainData(a);let x=0;for(let n of a)x+=n*n;return Math.min(1,Math.sqrt(x/512)*11)}}
}
