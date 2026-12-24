const sound=(()=>{
 let ctx,master,current='quiet',muted=localStorage.getItem('muted')==='1'
 let inactive=false,started=false
 const buffers={},loops={},pending=new Set(),effects=new Set()
 const mixes={eyes:{},home:{home:1.55},street:{home:2},shop:{shop:.85},job:{job:.29,roll:0},quiet:{}}
 const button=document.querySelector('#audio')
 const visible=()=>!document.hidden&&!inactive
 function label(){
  button.textContent=muted?'Звук выкл.':ctx?.state==='running'?'Звук вкл.':'Включить звук'
 }
 label()
 // Blend the tail into the intro so the wind has no hard seam.
 function soften(buffer){
  const n=Math.min(Math.floor(buffer.sampleRate*1.5),Math.floor(buffer.length/4))
  const out=ctx.createBuffer(buffer.numberOfChannels,buffer.length-n,buffer.sampleRate)
  for(let ch=0;ch<buffer.numberOfChannels;ch++){
   const a=buffer.getChannelData(ch),b=out.getChannelData(ch)
   b.set(a.subarray(n))
   for(let i=0;i<n;i++){
    const angle=i/(n-1)*Math.PI/2
    const j=b.length-n+i
    b[j]=b[j]*Math.cos(angle)+a[i]*Math.sin(angle)
   }
  }
  return out
 }
 async function load(name){
  if(buffers[name]||pending.has(name))return
  pending.add(name)
  try{
   const r=await fetch(window.audioFiles?.[name]||name+(['win','loss'].includes(name)?'.wav':'.mp3'),{signal:AbortSignal.timeout(15000)})
   if(!r.ok)throw Error('HTTP '+r.status)
   const buf=await ctx.decodeAudioData(await r.arrayBuffer())
   buffers[name]=name==='home'?soften(buf):buf
   update()
  }catch(e){console.warn('Аудио',name,e.message)}
  finally{pending.delete(name)}
 }
 function unlock(){
  if(!visible()||muted)return
  if(!ctx||ctx.state==='closed'){
   const Engine=window.AudioContext||window.webkitAudioContext
   if(!Engine)return
   ctx=new Engine()
   master=ctx.createGain();master.connect(ctx.destination)
   ctx.onstatechange=()=>{
    label()
    if(ctx.state==='closed')reset()
    else if(ctx.state==='running')update()
   }
  }
  started=true
  if(ctx.state!=='running')ctx.resume().catch(()=>label())
  for(const name of Object.keys(mixes[current]))load(name)
  if(current==='home'){load('party');load('creak')}
  if(current==='eyes'){load('win');load('loss')}
  if(current==='job'){load('slap');load('blade');load('fx')}
  update()
 }
 function play(name,volume,loop=false){
  if(!buffers[name]||!visible()||muted||ctx?.state!=='running')return
  const source=ctx.createBufferSource(),gain=ctx.createGain()
  source.buffer=buffers[name];source.loop=loop
  gain.gain.value=volume
  source.connect(gain)
  if(name==='party'||name==='home'){
   const filter=ctx.createBiquadFilter()
   filter.type='lowpass';filter.frequency.value=name==='party'?550:3200
   filter.Q.value=.4
   gain.connect(filter);filter.connect(master)
  }else gain.connect(master)
  const clip={source,gain}
  if(!loop)effects.add(clip)
  source.onended=()=>{
   effects.delete(clip)
   if(loops[name]===clip){delete loops[name];update()}
  }
  source.start()
  return clip
 }
 function stop(clip,fade=true){
  const {source,gain}=clip
  effects.delete(clip)
  if(!fade){source.stop();return}
  gain.gain.setTargetAtTime(0,ctx.currentTime,.045)
  source.stop(ctx.currentTime+.28)
 }
 function reset(){
  for(const clip of effects)stop(clip,false)
  for(const name in loops){stop(loops[name],false);delete loops[name]}
 }
 function update(){
  if(ctx?.state!=='running'||!visible()||muted)return
  const mix=mixes[current]
  for(const name in loops){
   if(name in mix)continue
   stop(loops[name]);delete loops[name]
  }
  for(const [name,volume] of Object.entries(mix)){
   if(!loops[name]&&buffers[name])loops[name]=play(name,0,true)
   if(name!=='roll')loops[name]?.gain.gain.setTargetAtTime(volume,ctx.currentTime,.2)
  }
 }
 let creak,party
 function occasional(name,interval,volume){
  const timer=setTimeout(()=>{
   if(current!=='home')return
   play(name,volume)
   occasional(name,30000+Math.random()*24000,volume)
  },interval)
  if(name==='party')party=timer
  else creak=timer
 }
 function scene(name){
  if(current!==name){
   for(const clip of effects)stop(clip)
   current=name
   clearTimeout(creak);clearTimeout(party)
   if(name==='home'){
    occasional('creak',15000+Math.random()*13000,.26)
    occasional('party',7500+Math.random()*9000,.32)
   }
  }
  if(started||name!=='quiet')unlock()
 }
 button.onclick=()=>{
  muted=!muted&&ctx?.state==='running'
  localStorage.setItem('muted',muted?'1':'0')
  if(muted)reset()
  else unlock()
  label()
 }
 function gesture(e){if(e.target!==button)unlock()}
 for(const type of ['pointerdown','touchend','keydown','click'])document.addEventListener(type,gesture,true)
 function restore(){
  if(!visible()){
   reset()
   if(ctx&&ctx.state!=='closed')ctx.suspend().catch(()=>{})
  }else if(started)unlock()
 }
 function active(){inactive=false;restore()}
 function hide(){inactive=true;restore()}
 document.addEventListener('visibilitychange',restore)
 window.addEventListener('pageshow',active)
 window.addEventListener('pagehide',hide)
 window.addEventListener('focus',restore)
 window.addEventListener('online',restore)
 window.Telegram?.WebApp?.onEvent?.('activated',active)
 window.Telegram?.WebApp?.onEvent?.('deactivated',hide)
 return {scene,play,roll(speed){
  const node=loops.roll
  if(!node)return
  const amount=Math.min(1,speed/260)
  node.gain.gain.setTargetAtTime(speed<7?0:amount*.46,ctx.currentTime,.06)
  node.source.playbackRate.setTargetAtTime(.62+amount,ctx.currentTime,.05)
 }}
})()
