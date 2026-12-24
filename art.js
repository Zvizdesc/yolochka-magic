const canvas=document.querySelector('#room')
const ctx=canvas.getContext('2d')
let c=ctx
function rect(x,y,w,h,t){c.fillStyle=t;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))}
function dot(x,y,r,t){c.fillStyle=t;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()}
function gradient(x,y,x2,y2,...colors){
 const g=c.createLinearGradient(x,y,x2,y2)
 colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v))
 return g
}
function glow(x,y,r,color){
 const g=c.createRadialGradient(x,y,0,x,y,r)
 g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00')
 dot(x,y,r,g)
}
function random(seed){
 return ()=>{seed=seed*16807%2147483647;return seed/2147483647}
}
function skyline(x,y,w,h){
 const rand=random(13)
 c.save();c.beginPath();c.rect(x,y,w,h);c.clip()
 rect(x,y,w,h,gradient(0,y,0,y+h,'#172049','#485ca0','#e79398'))
 for(let i=0;i<100;i++)rect(x+w*rand(),y+rand()*h,2,2,'#d7eaff88')
 for(let j=0;j<2;j++){
  for(let a=x-3;a<x+w;){
   const b=y+h*(.37+rand()*.31+j*.18),d=16+rand()*27
   const color=j?'#1e2b51':'#394775'
   rect(a,b,d,h,color);rect(a+6,b-6,9,7,color)
   rect(a,b,d,2,'#9bbae3')
   for(let xx=a+4;xx<a+d-4;xx+=7)for(let yy=b+6;yy<y+h;yy+=10)
     rect(xx,yy,4,5,rand()>.69?'#ffc579':'#839bcd55')
   a+=d+2
  }
 }
 c.restore()
}
const backdrop=document.createElement('canvas')
backdrop.width=400;backdrop.height=520
function buildRoom(){
 c=backdrop.getContext('2d')
 const rand=random(712)
 skyline(0,0,400,260)
 dot(325,39,19,'#fff2bb');glow(325,39,54,'#ffecac66')
 for(let i=0;i<60;i++)rect(rand()*400,rand()*110,2,2,'#fffaf2')
 // Roof and snow
 rect(25,82,350,410,'#342130');rect(56,44,32,55,'#693e45')
 for(let i=0;i<5;i++){rect(56,48+i*9,32,2,'#422d40');rect(63+i%2*13,48+i*9,2,8,'#422d40')}
 rect(52,40,40,9,'#362a41');rect(51,37,42,6,'#e4f0ff')
 rect(10,77,380,22,'#251d34');rect(12,75,376,9,'#7c5260')
 rect(8,68,384,12,'#b3c9f0');rect(8,66,384,9,'#f3f5ff')
 for(let x=10;x<385;x+=6){rect(x,65-rand()*4,7,8,'#f3f5ff');if(rand()<.21)rect(x,78,3,rand()*14,'#adc7eb')}
 rect(0,95,400,425,'#201929')
 rect(10,105,380,320,gradient(15,100,390,400,'#97675d','#edb276','#b97c5b'))
 for(let x=10;x<390;x+=13)rect(x,105,5,316,'#843a3f16')
 for(let y=115;y<420;y+=22)for(let x=19;x<392;x+=26){
  rect(x,y,3,5,'#73424b23');rect(x-1,y+2,5,1,'#73424b23')
 }
 rect(10,105,380,54,gradient(0,105,0,159,'#4a243b90','#53233400'))
 rect(10,107,380,5,'#693d3e');rect(10,112,380,3,'#fdd291')
 rect(10,400,380,28,'#794137');rect(10,399,380,5,'#ffcd85')
 for(let x=10;x<390;x+=17)rect(x,407,2,15,'#462c2d')
 // Window, frosted panes, radiator
 rect(201,170,155,192,'#73433a66');rect(194,164,154,186,'#703f34')
 rect(198,166,146,181,'#ffe0a6');rect(204,171,134,173,'#623a3d')
 skyline(207,174,128,165)
 for(let i=0;i<82;i++)rect(208+rand()*124,176+rand()*160,2,2,'#fff9e2')
 for(const x of [248,291]){rect(x,171,7,171,'#7b4741');rect(x,172,4,169,'#ffdc9e')}
 rect(204,219,134,8,'#79473f');rect(204,219,134,5,'#ffdda0')
 rect(188,340,166,12,'#93553d');rect(186,338,168,7,'#ffe6b4')
 rect(215,369,174,5,'#71493b')
 for(let x=216;x<331;x+=10){
  rect(x,359,9,48,'#794c40');rect(x,359,7,44,'#eab681');rect(x,360,3,41,'#ffe0ad')
 }
 // Entry door
 rect(29,208,112,218,'#65393a');rect(32,211,105,211,'#fad19c')
 rect(38,217,93,207,'#452e37');rect(42,221,85,200,'#416563')
 for(const y of [228,324]){
  rect(49,y,71,86,'#263f45');rect(51,y+2,67,84,'#77918a')
  rect(54,y+4,62,78,'#365655')
 }
 rect(101,310,14,24,'#252938');rect(103,311,10,19,'#bf7b45');rect(96,315,14,4,'#ffe3a0')
 rect(70,254,30,17,'#162f3a');c.fillStyle='#ffde9d';c.font='bold 11px monospace';
 rect(152,313,13,16,'#975848');rect(152,312,12,14,'#ffe4b2')
 // Floorboards
 for(let j=0;j<6;j++){
  const y=423+j*14
  rect(10,y,380,14,'#59303a')
  for(let x=10-(j%3)*36;x<390;x+=110){
   const a=Math.max(10,x),w=Math.min(x+108,390)-a
   rect(a,y+1,w,12,['#af6342','#c27e4f','#b57346','#ce8650'][Math.floor(rand()*4)])
   rect(a,y+1,w,2,'#f1ab66')
   for(let i=0;i<6;i++)rect(a+rand()*w*.65,y+4+rand()*7,rand()*w*.3,1,'#75383664')
  }
 }
 rect(9,506,382,14,'#352136')
 // Light fixture
 rect(167,112,4,47,'#403040')
 glow(169,171,127,'#ffca5688')
 dot(169,174,10,'#fff6bd')
 for(let k=0;k<8;k++)rect(160-k*3,151+k*3,18+k*6,3,k===7?'#ffc363':'#355054')
 glow(169,180,51,'#ffda7188')
 // Moving boxes
 for(const [x,y,w] of [[315,391,62],[340,361,42]]){
  rect(x,y,w,w*.76,'#653a35');rect(x+2,y+2,w-4,w*.76-4,'#be7944')
  rect(x+2,y+2,w-4,5,'#edac63');rect(x+w*.44,y+2,9,17,'#ffe7a7')
  rect(x+7,y+16,13,9,'#ffda93')
 }
 c=ctx
}
function ornament(id,x,y,scale=1,src){
 if(id===13)return photoFrame(x,y,scale,src)
 c.save();c.translate(x,y);c.scale(scale,scale)
 const color=goods[id].color
 if(goods[id].model==='star'){
  c.beginPath()
  for(let i=0;i<10;i++){const a=i*Math.PI/5,r=i%2?6:14;c.lineTo(Math.sin(a)*r,-Math.cos(a)*r)}
  c.closePath();c.fillStyle=color;c.fill();glow(0,0,22,'#ffcc4480')
 }else if(goods[id].model==='candy'){
  c.rotate(.4);for(let i=0;i<8;i++)rect(-5,9-i*3,6,3,i%2?color:'#fff5da')
  rect(-4,-13,11,4,'#fff5da');rect(4,-11,5,6,color)
 }else if(goods[id].model==='bow'){
  for(let i=0;i<6;i++)for(const side of [-1,1])rect(side*(11-i*2)-1,-8+i,3,16-i*2,color)
  rect(-3,-4,6,8,'#ffba70')
 }else{
  rect(-3,-13,6,5,'#edba60');dot(0,1,11,'#482841');dot(0,0,10,color)
  dot(-3,-4,3,'#fff7dd');rect(3,3,3,3,'#ffd3b9')
 }
 c.restore()
}
function pine(id,lights){
 const rand=random(217+id)
 const green=goods[id].color
 rect(-10,-52,20,51,'#583633');rect(-30,-6,60,7,'#562d25')
 for(let i=5;i>=0;i--){
  const w=(goods[id].model==='snow'?24:29)+i*(goods[id].model==='blue'?12:15)
  const top=-267+i*33
  for(let k=0;k<30;k++){
   const a=Math.round((k+1)/30*w)
   rect(-a,top+k*3,a*2,4,green)
   rect(0,top+k*3,a,4,'#082f3044')
  }
  for(let j=0;j<95;j++){
   const v=rand(),x=(rand()*2-1)*v*w,y=top+v*88
   const tone=rand()<.48?'#ceffcf28':'#082f3055'
   for(let f=0;f<3;f++)rect(x+Math.sign(x)*2*f,y+f*2,4,3,tone)
  }
  for(let x=-w;x<w;x+=5){
   const y=top+82+Math.cos(x/10)*4+rand()*7
   rect(x,y-8,5,12,'#12473e');rect(x,y-10,5,8,goods[id].model==='snow'?'#dcf6ef':green)
  }
 }
 if(lights>=0){
  const colors=goods[lights].color
  for(let j=0;j<5;j++){
   const w=24+16*j
   for(let x=-w;x<=w;x+=3){
    const y=-206+37*j+15*Math.cos(x/w*1.6)+x*.08
    rect(x,y,4,2,'#5c4728')
    if((x+w)%15===0){
     const color=colors[Math.floor((x+w)/15)%colors.length]
     glow(x,y,14,color+'99');dot(x,y,3.8,color);dot(x-1,y-1,1.8,'#fffce7')
    }
   }
  }
 }
}
function paint(p){
 c=ctx;c.drawImage(backdrop,0,0)
 c.save();c.fillStyle='#ffde9d';c.font='bold 11px monospace';c.textAlign='center'
 c.fillText(p.place?.unit||guest?.place?.unit||'24',85,266,28);c.restore()
 for(const o of p.furniture||[])if(goods[o.id].type==='lamp'&&o.id===20)furnishing(o.id,o.x,o.y)
 if(p.tree>=0){
 c.save();c.beginPath();c.rect(10,110,380,395);c.clip()
 c.translate(p.x,p.y);const size=goods[p.tree].size;c.scale(size,size)
 c.fillStyle='#28172766';c.beginPath();c.ellipse(0,0,68,9,0,0,7);c.fill()
 pine(p.tree,p.lights)
 for(const item of p.decor)ornament(item.id,item.x,item.y,1,p.picture)
 c.restore()
 }
 for(const o of roomOrder(p))if(o.id!==20)furnishing(o.id,o.x,o.y)
}
function previewItem(id){
 const icon=document.createElement('canvas')
 icon.width=100;icon.height=100;c=icon.getContext('2d')
 if(goods[id].w)furnishing(id,50,94,Math.min(1.65,92/goods[id].w,88/goods[id].h))
 else if(id===13)photoFrame(50,56,1.7,flat.picture)
 else if(goods[id].type==='tree'){c.translate(50,94);c.scale(.32,.32);pine(id,-1)}
 else if(goods[id].type==='toy')ornament(id,50,53,2.4)
 else for(let j=0;j<5;j++){
  const t=goods[id].color,color=t[j%t.length],y=40+Math.sin(j*.78)*18
  glow(14+j*18,y,19,color+'aa');dot(14+j*18,y,7,color)
 }
 c=ctx;return icon
}
buildRoom()
