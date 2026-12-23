function bounceCup(ball,cup){
 const dx=ball.x-cup.x,dy=ball.y-cup.y
 const distance=Math.hypot(dx,dy)
 if(distance>=cup.r+11)return
 const nx=distance?dx/distance:1,ny=distance?dy/distance:0
 ball.x=cup.x+nx*(cup.r+11)
 ball.y=cup.y+ny*(cup.r+11)
 const impulse=1.55*Math.min(0,nx*ball.vx+ny*ball.vy)
 ball.vx-=impulse*nx
 ball.vy-=impulse*ny
}
function drawObstacle(g,b,time){
 const left=b.drop-time
 g.save()
 g.translate(b.x,b.y)
 if(left>0){
  const color=b.cup?'#ffe593':'#ff7162'
  dot(0,0,b.r,color+'44')
  g.strokeStyle=color;g.lineWidth=3
  g.beginPath();g.arc(0,0,b.r,-Math.PI/2,Math.PI*2*left/b.delay-Math.PI/2);g.stroke()
  g.globalAlpha=.6
  const zoom=.54+.25*Math.min(1,left)
  g.scale(zoom,zoom)
 }
 if(b.cup){
  dot(3,6,32,'#071d2977')
  dot(30,0,12,'#ffc775');dot(30,0,6,'#244753')
  dot(0,0,31,'#b46839');dot(0,-3,30,'#ffbd67')
  dot(0,-3,26,'#ffebc5');dot(0,-3,23,'#57332a')
  dot(-9,-12,4,'#bc8358');dot(-2,-16,2,'#d69866')
 }else{
  g.rotate(-.25)
  const k=b.r/60
  g.scale(k,k)
  for(const [color,d] of [['#74343b',4],['#ffb37c',0]]){
   g.fillStyle=color
   for(const [x,y,w,h] of [[-33,-10,71,59],[-33,-44,16,50],[-15,-58,17,68],[4,-52,16,60],[22,-38,15,51],[-49,1,25,29]]){
    g.beginPath();g.roundRect(x,y+d,w,h,9);g.fill()
   }
  }
  rect(-25,40,58,14,'#dc5551');rect(-25,40,58,4,'#ffe9b5')
  rect(-17,10,33,3,'#d08057')
  if(left<=0){g.strokeStyle='#ffce80';g.lineWidth=3;g.beginPath();g.arc(0,0,61-left*75,0,7);g.stroke()}
 }
 g.restore()
}
async function startShift(level=1){
 const rules=levels[level]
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
 sound.scene('job')
 $('#work').hidden=false
 $('#controls').textContent='Наклоняй телефон'
 let x=180,y=250,vx=0,vy=0,time=-2.5,last=performance.now(),next=2
 let fall=0
 const edge=17
 const blades=[]
 const obstacles=[]
 let cupAt=3.6,handAt=6/rules.speed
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
  if(ms>0)move({type:'pay',ms,level})
  sheet(fall?'Шарик упал со стола':'Смена завершена')
  info(rules.name+' · '+(ms/1000).toFixed(1)+' с\nЗаработок  ·  '+rubles(wage(ms,level))+'\nЛичный рекорд  ·  '+(flat.best/1000).toFixed(1)+' с')
  btn('Ещё смена',()=>startShift(level),true);btn('Сменить сложность',job);btn('В город',street)
 }
 const hide=()=>{if(document.hidden)end()}
 document.addEventListener('visibilitychange',hide)
 $('#finish').onclick=end
 function step(dt){
  if(fall){
   fall+=dt/.43
   if(fall>=1)end()
   return
  }
  time+=dt
  if(time<0)return
  if(time>=3600)return end()
  const ax=finger?clamp((finger.x-x)/100,-.6,.6):input?.x||0
  const ay=finger?clamp((finger.y-y)/100,-.6,.6):input?.y||0
  vx=(vx+ax*2450*dt)*Math.exp(-3.1*dt)
  vy=(vy+ay*2450*dt)*Math.exp(-3.1*dt)
  x+=vx*dt;y+=vy*dt
  if(x<edge||x>360-edge||y<edge||y>500-edge){
   fall=.001
   sound.roll(0)
   tg?.HapticFeedback?.impactOccurred('medium')
   return
  }
  if(time>=cupAt){
   const cup={x:82+Math.random()*196,y:82+Math.random()*336,cup:true,r:31,delay:1,drop:time+1}
   if(obstacles.every(o=>!o.cup||Math.hypot(o.x-cup.x,o.y-cup.y)>100))obstacles.push(cup)
   cupAt=time+(7+Math.random()*3)/rules.speed
  }
  if(time>=handAt){
   obstacles.push({x:clamp(x+vx*.12,24,336),y:clamp(y+vy*.12,24,476),r:48+level*7,delay:rules.warning,drop:time+rules.warning})
   handAt=time+(4.5+Math.random()*3)/rules.speed
  }
  for(let i=obstacles.length-1;i>=0;i--){
   const o=obstacles[i],age=time-o.drop
   if(age>(o.cup?10:.32)){obstacles.splice(i,1);continue}
   if(age<0)continue
   if(!o.sounded){
    o.sounded=true
    sound.play(o.cup?'fx':'slap',.7)
   }
   if(!o.cup){
    if(age<.15&&Math.hypot(x-o.x,y-o.y)<o.r+7)return end()
   }else{
    const ball={x,y,vx,vy}
    bounceCup(ball,o)
    ;({x,y,vx,vy}=ball)
   }
  }
  if(time>=next){spawn();next=time+Math.max(2.2,4.4-time*.038)/rules.speed}
  while(blades.length&&time-blades[0].born>8.3)blades.shift()
  for(const b of blades){
   b.angle+=b.omega*dt*rules.speed
   if(time-b.born<rules.warning)continue
   if(!b.sounded){b.sounded=true;sound.play('blade',.44)}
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
  if(!fall)sound.roll(Math.hypot(vx,vy))
  rect(0,0,360,500,'#0d1421')
  rect(edge,edge+7,360-2*edge,500-2*edge,'#563829')
  g.save()
  g.beginPath();g.rect(edge,edge,360-2*edge,500-2*edge);g.clip()
  rect(0,0,360,500,gradient(0,0,360,500,'#346469','#14343f'))
  g.lineWidth=4;g.strokeStyle='#ffcb6e';g.stroke()
  for(let i=10;i<360;i+=20)for(let j=10;j<500;j+=20)rect(i,j,1,1,'#ffffff3a')
  for(const b of blades){
   const warning=time-b.born<rules.warning
   g.save();g.translate(b.x,b.y);g.rotate(b.angle)
   if(warning){dot(0,0,b.len,'#ff815533');g.strokeStyle='#ffae73';g.setLineDash([6,5]);g.stroke();g.globalAlpha=.5}
   for(let j=0;j<2;j++){
    g.rotate(Math.PI)
    rect(0,-5,b.len,10,'#641f35');rect(0,-4,b.len,7,'#ff6251');rect(0,-4,b.len,2,'#fff4cd')
    for(let k=9;k<b.len-3;k+=9)rect(k,2,5,4,'#ffae84')
   }
   dot(0,0,9,'#172431');dot(0,0,5,'#ffc677');g.restore()
  }
  for(const o of obstacles)drawObstacle(g,o,time)
  g.restore()
  g.save()
  g.translate(x+Math.sign(vx)*fall*12,y+Math.sign(vy)*fall*10+fall*fall*15)
  g.scale(1-fall,1-fall)
  if(!fall)dot(3,5,11,'#08182277')
  dot(0,0,11,gradient(-7,-8,6,9,'#ffffff','#b0d7e8','#5f7894','#deecff'));dot(-4,-4,3,'white')
  g.restore()
  if(time<0){g.textAlign='center';g.fillStyle='white';g.font='bold 34px monospace';g.fillText(Math.ceil(-time),180,195)}
  c=ctx
  $('#clock').textContent=Math.max(time,0).toFixed(1)+' с   ·   '+rubles(wage(Math.max(0,time)*1000,level))
  requestAnimationFrame(frame)
 }
 requestAnimationFrame(frame)
}
