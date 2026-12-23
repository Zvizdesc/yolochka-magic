async function startShift(){
 const field=$('#table'),g=field.getContext('2d')
 const sensor=tg?.isVersionAtLeast('8.0')?tg.DeviceOrientation:null
 let input=null,finger=null,active=true
 const tilt=(a,b)=>{
   if(!Number.isFinite(a)||!Number.isFinite(b))return
   const angle=(screen.orientation?.angle||window.orientation||0)*Math.PI/180
   input={x:Math.sin(a)*Math.cos(angle)+Math.sin(b)*Math.sin(angle),y:Math.sin(b)*Math.cos(angle)-Math.sin(a)*Math.sin(angle)}
 }
 const native=()=>tilt(sensor.gamma,sensor.beta)
 const orientation=e=>{if(e.gamma!=null&&e.beta!=null)tilt(e.gamma*Math.PI/180,e.beta*Math.PI/180)}
 try{
  if(sensor){
   tg.onEvent('deviceOrientationChanged',native)
   sensor.start({refresh_rate:25,need_absolute:false})
  }else{
   if(window.DeviceOrientationEvent?.requestPermission)await DeviceOrientationEvent.requestPermission()
   window.addEventListener('deviceorientation',orientation)
  }
 }catch{}
 close()
 $('#work').hidden=false
 let x=180,y=250,vx=0,vy=0,time=-2.5,last=performance.now(),next=2
 const blades=[]
 function spawn(){
  const target=Math.random()<.54
  const side=Math.random()<.5
  const px=clamp((target?x:180)+Math.random()*144-72,55,305)
  const py=clamp((target?y:250)+Math.random()*152-76,58,442)
  blades.push({x:px,y:py,angle:Math.random()*Math.PI,omega:(side?1:-1)*(1.55+Math.random()+Math.min(time/75,1.3)),len:60+Math.random()*29,born:time,dx:Math.cos(time)*24,dy:Math.sin(time)*27})
 }
 function pointer(e){
  const r=field.getBoundingClientRect()
  finger={x:(e.clientX-r.left)*360/r.width,y:(e.clientY-r.top)*500/r.height}
 }
 field.onpointerdown=e=>{field.setPointerCapture(e.pointerId);pointer(e)}
 field.onpointermove=e=>{if(finger)pointer(e)}
 field.onlostpointercapture=field.onpointercancel=field.onpointerup=()=>finger=null
 function end(){
  if(!active)return
  active=false
  window.removeEventListener('deviceorientation',orientation)
  if(sensor){tg.offEvent('deviceOrientationChanged',native);try{sensor.stop()}catch{}}
  document.removeEventListener('visibilitychange',hide)
  $('#work').hidden=true
  const ms=Math.max(0,Math.floor(time*1000))
  if(ms>0)move({type:'pay',ms})
  sheet('Смена завершена')
  info('Время на столе  ·  '+(ms/1000).toFixed(1)+' с\nЗаработок  ·  '+wage(ms)+' монет\nЛичный рекорд  ·  '+(flat.best/1000).toFixed(1)+' с')
  btn('Ещё смена',startShift,true);btn('В город',street)
 }
 const hide=()=>{if(document.hidden)end()}
 document.addEventListener('visibilitychange',hide)
 $('#finish').onclick=end
 function step(dt){
  time+=dt
  if(time<0)return
  if(time>=3600)return end()
  const ax=finger?clamp((finger.x-x)/100,-.6,.6):input?.x||0
  const ay=finger?clamp((finger.y-y)/100,-.6,.6):input?.y||0
  vx=(vx+ax*2450*dt)*Math.exp(-3.1*dt)
  vy=(vy+ay*2450*dt)*Math.exp(-3.1*dt)
  x+=vx*dt;y+=vy*dt
  if(x<=11||x>=349)vx*=-.48
  if(y<=11||y>=489)vy*=-.48
  x=clamp(x,11,349);y=clamp(y,11,489)
  if(time>=next){spawn();next=time+Math.max(1.55,3.8-time*.047)}
  while(blades.length&&time-blades[0].born>8.3)blades.shift()
  for(const b of blades){
   b.angle+=b.omega*dt
   if(time-b.born<1.2)continue
   b.x+=b.dx*dt;b.y+=b.dy*dt
   if(b.x<40||b.x>320)b.dx*=-1
   if(b.y<40||b.y>460)b.dy*=-1
   const cos=Math.cos(b.angle),sin=Math.sin(b.angle)
   const t=clamp((x-b.x)*cos+(y-b.y)*sin,-b.len,b.len)
   if(Math.hypot(x-b.x-t*cos,y-b.y-t*sin)<15)return end()
  }
 }
 function frame(now){
  if(!active)return
  let delta=Math.min(.09,(now-last)/1000);last=now
  while(delta>0&&active){const dt=Math.min(.008,delta);step(dt);delta-=dt}
  if(!active)return
  c=g;g.setTransform(2,0,0,2,0,0)
  rect(0,0,360,500,gradient(0,0,360,500,'#346469','#14343f'))
  for(let i=10;i<360;i+=20)for(let j=10;j<500;j+=20)rect(i,j,1,1,'#ffffff3a')
  for(const b of blades){
   const warning=time-b.born<1.2
   g.save();g.translate(b.x,b.y);g.rotate(b.angle)
   if(warning){dot(0,0,b.len,'#ff815533');g.strokeStyle='#ffae73';g.setLineDash([6,5]);g.stroke();g.globalAlpha=.5}
   for(let j=0;j<2;j++){
    g.rotate(Math.PI)
    rect(0,-5,b.len,10,'#641f35');rect(0,-4,b.len,7,'#ff6251');rect(0,-4,b.len,2,'#fff4cd')
    for(let k=9;k<b.len-3;k+=9)rect(k,2,5,4,'#ffae84')
   }
   dot(0,0,9,'#172431');dot(0,0,5,'#ffc677');g.restore()
  }
  dot(x+3,y+5,11,'#08182277');dot(x,y,11,gradient(x-7,y-8,x+6,y+9,'#ffffff','#b0d7e8','#5f7894','#deecff'));dot(x-4,y-4,3,'white')
  if(time<0){g.textAlign='center';g.fillStyle='white';g.font='bold 34px monospace';g.fillText(Math.ceil(-time),180,195)}
  c=ctx
  $('#clock').textContent=Math.max(time,0).toFixed(1)+' с   ·   '+wage(Math.max(0,time)*1000)+' монет'
  $('#controls').textContent=input?'Наклоняй телефон, чтобы катить шарик':'Для управления веди пальцем по столу'
  requestAnimationFrame(frame)
 }
 requestAnimationFrame(frame)
}
