const sound=(()=>{
 let ctx,master,current='quiet',muted=localStorage.getItem('muted')==='1'
 const buffers={},loops={}
 const names=['home','party','creak','shop','job','slap','blade','fx','roll']
 const button=document.querySelector('#audio')
 function label(){button.textContent=muted?'Звук выкл.':'Звук вкл.'}
 label()
 function unlock(){
  if(!ctx){
   const Engine=window.AudioContext||window.webkitAudioContext
   if(!Engine)return
   ctx=new Engine()
   master=ctx.createGain();master.connect(ctx.destination)
   master.gain.value=muted?0:1
   for(const name of names){
    fetch(window.audioFiles?.[name]||name+'.mp3').then(r=>r.arrayBuffer()).then(raw=>ctx.decodeAudioData(raw)).then(buffer=>{
     buffers[name]=buffer
     update()
    }).catch(()=>{})
   }
  }
  if(!document.hidden&&ctx.state!=='running')ctx.resume().catch(()=>{})
 }
 function play(name,volume,loop=false){
  if(!buffers[name]||document.hidden)return
  const source=ctx.createBufferSource(),gain=ctx.createGain()
  source.buffer=buffers[name];source.loop=loop
  gain.gain.value=volume
  source.connect(gain);gain.connect(master)
  source.start()
  return {source,gain}
 }
 function update(){
  if(!ctx)return
  const mix={home:{home:.48},street:{home:.6},shop:{shop:.34},job:{job:.29,roll:0},quiet:{}}[current]
  for(const name in loops){
   if(name in mix)continue
   const {source,gain}=loops[name]
   gain.gain.setTargetAtTime(0,ctx.currentTime,.065)
   source.stop(ctx.currentTime+.4)
   delete loops[name]
  }
  for(const [name,volume] of Object.entries(mix)){
   if(!loops[name]&&buffers[name])loops[name]=play(name,0,true)
   if(name!=='roll')loops[name]?.gain.gain.setTargetAtTime(volume,ctx.currentTime,.18)
  }
 }
 let creak,party,neighbor
 function occasional(name,interval,volume){
  if(current!=='home')return
  const timer=setTimeout(()=>{
   if(current!=='home')return
   if(!muted){const clip=play(name,volume);if(name==='party')neighbor=clip}
   occasional(name,name==='party'?24000+Math.random()*13000:interval,volume)
  },interval)
  if(name==='party')party=timer
  else creak=timer
 }
 function scene(name){
  if(current===name)return
  current=name
  clearTimeout(creak);clearTimeout(party);neighbor?.source.stop();neighbor=null
  if(name==='home'){
   occasional('creak',7000+Math.random()*8000,.15)
   occasional('party',4500,.09)
  }
  update()
 }
 button.onclick=()=>{
  unlock();muted=!muted;label();localStorage.setItem('muted',muted?'1':'0')
  if(ctx)master.gain.setTargetAtTime(muted?0:1,ctx.currentTime,.04)
 }
 document.addEventListener('pointerdown',unlock,true)
 document.addEventListener('visibilitychange',()=>{
  if(!ctx)return
  if(document.hidden)ctx.suspend()
  else{unlock();update()}
 })
 return {scene,play,roll(speed){
  const node=loops.roll
  if(!node)return
  const amount=Math.min(1,speed/260)
  node.gain.gain.setTargetAtTime(speed<7?0:amount*.46,ctx.currentTime,.06)
  node.source.playbackRate.setTargetAtTime(.62+amount,ctx.currentTime,.05)
 }}
})()
