'use strict'
const departments={
 tree:{label:'ЁЛКИ',capacity:3},
 toy:{label:'ЁЛОЧНЫЕ ИГРУШКИ',capacity:8},
 table:{label:'СТОЛЫ',capacity:2},chair:{label:'СТУЛЬЯ',capacity:2},
 vase:{label:'ВАЗЫ',capacity:2},lamp:{label:'СВЕТИЛЬНИКИ',capacity:2},
 lights:{label:'ГИРЛЯНДЫ',capacity:3}
}
let inShop=false,aisles=[],bay=0,selected=null,walkFrame,stockTimer
const market=document.querySelector('#market')
const aisle=document.querySelector('#aisle')
const walker=document.querySelector('#walker')
const shopper={x:54,goal:54,direction:1}
function arrangeStock(items,now=Date.now()){
 const groups=new Map()
 for(const item of items){
  if(!onSale(item,now))continue
  const label=item.season||departments[item.type].label
  const key=item.type+'|'+label
  if(!groups.has(key))groups.set(key,{type:item.type,label,items:[]})
  groups.get(key).items.push(item)
 }
 const result=[]
 for(const {type,label,items} of groups.values()){
  const count=departments[type].capacity
  for(let i=0;i<items.length;i+=count)result.push({type,label,items:items.slice(i,i+count)})
 }
 return result
}
function shelfLabels(page,index,targets){
 const ns='http://www.w3.org/2000/svg'
 const svg=document.createElementNS(ns,'svg')
 svg.setAttribute('viewBox','0 0 400 520')
 svg.setAttribute('aria-hidden','true')
 const measure=document.createElement('canvas').getContext('2d')
 function label(value,x,y,size,width,color){
  const node=document.createElementNS(ns,'text')
  measure.font='bold '+size+'px Arial'
  const fit=Math.min(1,width/measure.measureText(value).width)
  node.setAttribute('font-size',size*fit)
  node.setAttribute('x',x)
  node.setAttribute('y',y)
  node.setAttribute('fill',color)
  node.textContent=value
  svg.append(node)
 }
 label(String(index+1).padStart(2,'0'),109.5,88,23,36,'#165635')
 const words=page.label.trim().split(/\s+/)
 if(page.label.length>12 && words.length>1){
  const split=Math.ceil(words.length/2)
  label(words.slice(0,split).join(' '),220,78,17,168,'#fff')
  label(words.slice(split).join(' '),220,96,17,168,'#fff')
 }else label(page.label,220,88,21,168,'#fff')
 for(const {item,x,y,h} of targets)label(rubles(item.price),x,y+h-10,17,62,'#31212a')
 return svg
}
function crate(x,y,w,h){
 rect(x,y,w,h,'#815234');rect(x+2,y+2,w-4,h-4,'#bc8351')
 rect(x+2,y+2,w-4,5,'#dfaa70');rect(x+w*.4,y+2,9,h*.42,'#eed298')
 rect(x+6,y+h-14,17,8,'#f4dfb6');rect(x+8,y+h-12,9,2,'#674432')
}
function shopInterior(page,index){
 const rng=random(304+index)
 rect(0,0,400,520,'#142d37')
 for(let x=0;x<400;x+=25){
  rect(x,0,23,385,'#29434a');rect(x,120,23,260,'#52736a')
  rect(x,125,3,259,'#638275')
 }
 for(let x=0;x<400;x+=80){
  for(let y=0;y<35;y++)rect(x+y*2,y,10,3,'#112635')
  rect(x,22,400,9,'#122333');rect(x,22,400,2,'#59717a')
 }
 rect(0,44,400,8,'#142531');rect(0,53,400,4,'#926143')
 for(const x of [70,330]){
  rect(x-45,35,90,9,'#c7ded8');rect(x-43,40,86,6,'#fffada')
  glow(x,45,91,'#ffec9d48')
 }
 for(let x=3;x<400;){
  const w=Math.floor(35+rng()*38),h=Math.floor(23+rng()*33)
  crate(x,122-h,w,h);x+=w+2
 }
 for(const x of [8,382]){
  rect(x,89,11,312,'#123b37');rect(x+2,89,3,312,'#4e8f74')
  for(let y=100;y<400;y+=13)rect(x+6,y,2,5,'#0e242b')
 }
 rect(0,120,400,14,'#dc6231');rect(0,120,400,3,'#ffae55')
 for(const x of [122,278])rect(x,19,3,63,'#0d1f24')
 rect(83,62,234,54,'#113137');rect(86,64,228,48,'#207344')
 rect(86,64,228,3,'#74c47c');rect(86,108,228,4,'#125738')
 rect(90,68,39,39,'#ecf0c6')

 rect(20,134,361,242,gradient(0,134,0,375,'#17292d99','#eabe6b39','#182c31bb'))
 for(let x=20;x<382;x+=12){
  const y=135+Math.sin((x-20)*Math.PI/120)*12
  const tone=['#ffcc58','#ff7360','#86ecff','#ffdb95'][Math.floor(x/12)%4]
  glow(x,y,13,tone+'a0');dot(x,y,3,tone)
 }
 rect(0,390,400,130,gradient(0,390,0,520,'#917567','#b6a089','#857269'))
 for(const y of [398,427,466,518])rect(0,y,400,2,'#65575a')
 for(let x=-100;x<510;x+=60){
  for(let y=0;y<130;y++)rect(x+(x-200)*y/550,390+y,2,1,'#6d605d')
 }
 rect(0,407,400,4,'#f8cc6e')
 rect(0,499,400,4,'#f8cc6e')
 for(let x=6;x<400;x+=20)rect(x,511,11,3,'#564e4b')
 rect(14,364,372,32,'#172f35');rect(14,365,372,18,'#d25c2a')
 rect(14,364,372,4,'#ffb35a')
 if(page.type==='toy'){
  for(let y=163;y<361;y+=10)for(let x=29;x<375;x+=10)rect(x,y,2,2,'#284449')
  rect(16,246,368,14,'#df6f38');rect(16,246,368,3,'#ffc079')
 }
}
function drawStock(page,index){
 const canvas=document.createElement('canvas')
 canvas.width=400;canvas.height=520
 const previous=c
 c=canvas.getContext('2d')
 shopInterior(page,index)
 const targets=[]
 page.items.forEach((item,i)=>{
  const {id,type}=item
  const x=item.w?111+i*178:type==='toy'?62+i%4*92:80+i*120
  const y=type==='toy'&&i<4?246:364
  if(type==='tree'){
   rect(x-53,343,106,21,'#654438');rect(x-53,345,106,6,'#c28a4d')
   for(let j=-49;j<52;j+=18)rect(x+j,351,12,12,'#332d2c')
   c.save();c.translate(x,343);c.scale(.49,.57*item.size);pine(id,-1);c.restore()
  }else if(type==='toy'){
   rect(x-30,y-83,60,5,'#183136')
   rect(x-1,y-80,3,30,'#f4d18c')
   ornament(id,x,y-46,id===13?1.32:2.1)
  }else if(item.w){
   rect(x-75,340,150,24,'#73422e');rect(x-75,340,150,6,'#dfa35e')
   for(let j=-64;j<70;j+=22)rect(x+j,350,14,10,'#352932')
   furnishing(id,x,340,Math.min(2.35,139/item.w,171/item.h))
  }else{
   rect(x-53,165,106,146,'#192835');rect(x-51,167,102,142,'#193d42')
   for(let j=0;j<3;j++){
    for(let n=0;n<91;n++){
     const a=x-45+n,b=176+j*42+Math.sin(n*Math.PI/90)*28
     rect(a,b,1,2,'#c79c60')
     if(n%15===0){
      const color=item.color[(n/15+j)%item.color.length]
      glow(a,b+5,18,color+'cc');dot(a,b+5,4,color);dot(a-1,b+4,2,'#fffee6')
     }
    }
   }
   for(let j=-1;j<2;j++){
    rect(x+j*32-15,323,30,40,'#eee0ba');rect(x+j*32-15,323,30,8,'#398552')
    dot(x+j*32,346,8,item.color[0])
   }
  }
  rect(x-36,y-1,72,25,'#633b2a');rect(x-35,y,70,22,'#ffe294')
  const h=type==='toy'?104:223
  targets.push({item,x,y:y+21-h,w:item.w?154:type==='toy'?86:112,h})
 })
 c=previous
 return {canvas,targets}
}
function displayBay(index){
 const page=aisles[index]
 const shelf=el('div','',aisle,'shelf')
 const {canvas,targets}=drawStock(page,index)
 shelf.append(canvas,shelfLabels(page,index,targets))
 for(const {item,x,y,w,h} of targets){
  const hit=btn('',()=>{
   if(bay!==index||swiping)return
   selected=item
   shopper.goal=clamp(x-24,28,312)
   refreshShop();walk()
  },false,shelf)
  hit.setAttribute('aria-label',item.name+' · '+rubles(item.price))
  hit.dataset.item=item.id
  Object.assign(hit.style,{left:(x-w/2)/4+'%',top:y/5.2+'%',width:w/4+'%',height:h/5.2+'%'})
 }
}
function drawShopper(step){
 const previous=c
 c=walker.getContext('2d');c.clearRect(0,0,400,520)
 c.save();c.translate(Math.round(shopper.x),478)
 c.fillStyle='#24223855';c.beginPath();c.ellipse(25,1,52,6,0,0,7);c.fill()
 // Winter coat, knitted hat and boots
 for(const sign of [-1,1]){
  const x=sign*7+step*sign
  rect(x-4,-23,9,19,'#233047');rect(x-5,-6,14,7,'#171c2d')
 }
 rect(-14,-49,30,30,'#762f3c');rect(-12,-47,26,24,'#c94341')
 rect(-10,-68,24,20,'#6b3630');rect(-5,-66,21,16,'#ffc795')
 rect(9,-62,3,4,'#35253b');rect(14,-58,5,4,'#ef9868')
 rect(-13,-78,25,11,'#eb912f');rect(-16,-71,34,7,'#ffd366')
 rect(-7,-84,10,7,'#ffe898');rect(-14,-51,31,7,'#ffcc5f');rect(-17,-46,7,17,'#e59334')
 rect(5,-44,11,14,'#932e39');rect(10,-36,15,8,'#eb5841');rect(20,-36,8,7,'#263348')
 // Wire trolley
 for(const x of [39,69]){dot(x,-4,5,'#253042');dot(x,-4,2,'#a4b9b7')}
 rect(24,-36,12,5,'#255648');rect(33,-35,3,28,'#34414c');rect(34,-10,42,3,'#374953')
 rect(36,-32,45,17,'#24364566')
 for(let x=36;x<82;x+=7)rect(x,-32,2,16,'#dbe1ce')
 for(const y of [-32,-24,-17])rect(35,y,45,2,'#dbe1ce')
 rect(34,-34,49,4,'#258857')
 c.restore();c=previous
}
function walk(){
 cancelAnimationFrame(walkFrame)
 const start=performance.now(),from=shopper.x,to=shopper.goal
 const duration=Math.max(150,Math.abs(to-from)*2.1)
 function frame(now){
  if(!inShop)return
  const t=clamp((now-start)/duration,0,1)
  shopper.x=from+(to-from)*t
  drawShopper(t===1?0:Math.round(Math.sin(t*duration*.04)*4))
  if(t<1)walkFrame=requestAnimationFrame(frame)
 }
 walkFrame=requestAnimationFrame(frame)
}
function goToBay(index){
 bay=clamp(index,0,aisles.length-1)
 selected=null
 aisle.style.transform='translateX('+(-100*bay)+'%)'
 shopper.goal=54;walk();refreshShop()
}
function refreshShop(){
 $('#city').textContent='Отдел '+(bay+1)+' из '+aisles.length
 $('h1').textContent='Леруа Мерлен'
 $('#money').textContent=rubles(flat.money)
 const nav=$('nav'),hint=$('#hint')
 nav.replaceChildren();hint.replaceChildren()
 aisle.querySelectorAll('button').forEach(b=>b.classList.toggle('picked',b.dataset.item===String(selected?.id)))
 if(selected){
  const {id,name,price,type}=selected
  const owned=purchased(flat,id)
  hint.textContent=name+' · '+rubles(price)+(id===13?' · 1 на дом':type==='toy'?' за штуку':'')
  btn('Назад',()=>{selected=null;refreshShop()},false,nav)
  const buy=btn(owned?'Уже куплено':flat.money<price?'Не хватает '+rubles(price-flat.money):'Купить за '+rubles(price),()=>{
   if(!onSale(goods[id]))return rebuildShop()
   move({type:'buy',id})
   say(name+' · в твоих вещах')
  },!owned&&flat.money>=price,nav)
  buy.disabled=owned||flat.money<price
  buy.style.flex='2'
 }else{
  hint.textContent=aisles.length?'Коснись товара · Листай зал в стороны':'Отделы закрыты'
  btn('‹',()=>goToBay(bay-1),true,nav).disabled=bay===0
  btn('Выйти',leaveShop,false,nav)
  btn('Домой',()=>leaveShop(true),false,nav)
  btn('›',()=>goToBay(bay+1),true,nav).disabled=bay>=aisles.length-1
 }
}
let downX=null,swiping=false
market.onpointerdown=e=>{downX=e.clientX;swiping=false}
market.onpointermove=e=>{if(downX!==null&&Math.abs(e.clientX-downX)>10)swiping=true}
market.onpointerup=e=>{
 if(downX!==null&&Math.abs(e.clientX-downX)>34){
  swiping=true
  goToBay(bay+(downX>e.clientX?1:-1))
 }
 downX=null
}
market.onpointercancel=()=>{downX=null;swiping=false}
function rebuildShop(){
 clearTimeout(stockTimer)
 aisle.replaceChildren()
 aisles=arrangeStock(catalog)
 aisles.forEach((page,index)=>displayBay(index))
 goToBay(Math.min(bay,Math.max(0,aisles.length-1)))
 const now=Date.now()
 const next=Math.min(...catalog.flatMap(p=>[Date.parse(p.starts),Date.parse(p.ends)]).filter(t=>t>now))
 if(Number.isFinite(next))stockTimer=setTimeout(rebuildShop,Math.min(next-now+50,2147483647))
}
function enterShop(){
 inShop=true;bay=0
 dialog.close();tg?.BackButton?.show()
 canvas.hidden=true;market.hidden=false
 sound.scene('shop')
 rebuildShop()
}
function leaveShop(home=false){
 inShop=false
 cancelAnimationFrame(walkFrame);clearTimeout(stockTimer)
 market.hidden=true;canvas.hidden=false;aisle.replaceChildren()
 tg?.BackButton?.hide()
 render()
 if(home===true)sound.scene('home')
 else street()
}
document.addEventListener('keydown',e=>{
 if(!inShop)return
 if(e.key==='Escape')leaveShop()
 if(e.key==='ArrowRight'||e.key==='ArrowLeft')goToBay(bay+(e.key==='ArrowRight'?1:-1))
})
