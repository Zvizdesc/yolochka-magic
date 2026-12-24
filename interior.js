'use strict'
function unitForm(parent,done,place,back){
 parent.replaceChildren()
 if(place)el('strong',formatPlace(place),parent)
 el('p','Введи игровой номер квартиры. Его увидят те, кому ты отправишь адрес. После подтверждения номер закрепится за квартирой.',parent)
 const field=el('input','',parent,'unit')
 field.placeholder='Номер квартиры';field.inputMode='numeric';field.maxLength=5
 field.setAttribute('aria-label',field.placeholder)
 btn('Проверить адрес',()=>{
  if(!/^[1-9]\d{0,4}$/.test(field.value.trim()))return say('Введи число от 1 до 99999')
  done(field.value.trim())
 },true,parent)
 if(back)btn('Назад',back,false,parent)
 parent.scrollTop=0
}
function showPicture(src){
 sheet('Фото на ёлке')
 el('img','',body,'picture').src=src
}
function frameMenu(slot){
 sheet('Рамка с фото')
 if(flat.picture)el('img','',body,'picture').src=flat.picture
 info('Когда рамка на ёлке, гости с ключами могут нажать на неё и рассмотреть фото.')
 const file=el('input','',body)
 file.hidden=true;file.type='file';file.accept='image/*'
 btn(flat.picture?'Заменить фото':'Выбрать из галереи',()=>file.click())
 file.onchange=async()=>{
  if(!file.files[0])return
  const url=URL.createObjectURL(file.files[0])
  try{
   const img=new Image();img.src=url;await img.decode()
   if(!file.isConnected||!dialog.open)return
   const out=document.createElement('canvas')
   out.width=240;out.height=180
   const g=out.getContext('2d'),s=Math.min(240/img.width,180/img.height)
   g.fillStyle='#242237';g.fillRect(0,0,240,180)
   g.drawImage(img,(240-img.width*s)/2,(180-img.height*s)/2,img.width*s,img.height*s)
   let src
   for(const q of [.9,.78,.62,.45,.28]){
    src=out.toDataURL('image/jpeg',q)
    if(src.length<=32000)break
   }
   if(src.length>32000)throw Error()
   showPicture(src)
   btn('Сохранить фото',()=>{
    if(data.pending.filter(a=>a.type==='photo').length>=2)return say('Дождись сохранения предыдущего фото')
    move({type:'photo',src});frameMenu(slot)
   },true)
   btn('Отмена',()=>frameMenu(slot))
  }catch{say('Не удалось открыть фото. Попробуй JPEG или PNG.')}
  finally{URL.revokeObjectURL(url);file.value=''}
 }
 if(slot!==undefined)btn('Снять с ёлки',()=>{move({type:'remove',slot});close()})
 else if(flat.picture)btn('Повесить на ёлку',()=>{
  if(flat.tree<0)return say('Сначала поставь ёлку')
  move({type:'hang',id:13});close();say('Перетащи рамку за край')
 },true)
}
const frames=new Map()
function photoFrame(x,y,k,src){
 c.save();c.translate(x,y);c.scale(k,k)
 for(let i=0;i<17;i++)for(const d of [-1,1])rect(i*d,-32+i,2,2,'#ffe9a7')
 rect(-24,-19,48,39,'#522c21');rect(-23,-18,46,36,'#dc8940');rect(-22,-17,44,34,'#fff0bd')
 rect(-20,-15,40,30,'#385173')
 if(src&&!frames.has(src)){
  const img=new Image()
  if(frames.size>=12)frames.delete(frames.keys().next().value)
  frames.set(src,img);img.onload=()=>{if(!drag&&!inShop)paint(guest?.room||flat)};img.src=src
 }
 const img=frames.get(src)
 if(img?.naturalWidth)c.drawImage(img,-20,-15,40,30)
 else{
  dot(9,-7,4,'#ffe292')
  for(let i=-20;i<20;i++){
   const h=Math.max(2,20-Math.abs(i+7),15-Math.abs(i-11))
   rect(i,15-h,1,h,'#80c5ad')
  }
  rect(-6,-1,12,3,'#fff');rect(-2,-5,3,11,'#fff')
 }
 c.restore()
}
function roomOrder(p){
 return [...(p.furniture||[])].sort((a,b)=>layer(a)-layer(b)||a.y-b.y)
 function layer(o){return o.id===20?0:o.id<=15?1:o.id<=17?2:3}
}
function furnishing(id,x,y,scale=1){
 const {w,h,type}=goods[id],a=w/2
 c.save();c.translate(Math.round(x),Math.round(y));c.scale(scale,scale)
 function slab(x,y,w,h,top,face,edge='#352632'){
  rect(x,y,w,h,edge);rect(x+2,y+2,w-4,h-4,face);rect(x+2,y+1,w-4,2,top)
 }
 const light=id===15||id===17
 const oak=light?'#dca973':'#965135',rim=light?'#fff0c1':'#ffb96a'
 c.fillStyle='#20162959';c.beginPath();c.ellipse(0,0,a+3,4,0,0,7);c.fill()
 if(type==='table'||type==='chair'){
  const top=type==='table'?-h:-43
  for(const d of [-1,1]){
   const px=d*(a-9)-4
   slab(px,top+6,8,-top-5,rim,oak);rect(px+1,-6,6,4,'#543542')
  }
  if(type==='table'){
   slab(-a+6,top+8,w-12,16,rim,oak)
   if(light)for(const d of [-1,1]){
    slab(d*(a/2-3)-24,top+9,48,14,'#fff8df','#e7d9be')
    rect(d*(a/2-3)-5,top+14,10,3,'#735541')
   }
   else for(let j=0;j<3;j++)rect(-a+15+j*28,top+13,18,2,'#b66f43')
   slab(-a,top,w,11,rim,light?'#eec593':'#b96938')
  }else{
   for(const d of [-1,1])slab(d*(a-6)-3,-h+4,6,h-41,rim,oak)
   if(!light)for(let i=-8;i<=8;i+=8)rect(i-2,-h+10,4,29,'#ae6944')
   const pad=light?'#409c91':'#bd4850',shine=light?'#a6f1ce':'#ff9783'
   slab(-a+2,-h,w-4,light?30:14,shine,pad)
   if(light)for(const d of [-1,1])dot(d*8,-h+14,2,'#22646a')
   slab(-a,top,w,12,shine,pad);rect(-a+3,top+10,w-6,3,oak)
  }
 }else if(type==='vase'){
  for(let i=0;i<h;i++){
   const b=Math.round(i<4?10:i<h*.28?7:9+(a-9)*Math.sin(Math.PI*(i/h-.28)/.72))
   rect(-b,i-h,b*2,1,'#36243a')
   rect(-b+2,i-h,b*2-4,1,id===18?'#257887':'#a54334')
   rect(-b+3,i-h,b+2,1,id===18?'#4ebbb4':'#e87943')
   rect(-b+4,i-h,3,1,id===18?'#aff6ce':'#ffd192')
   if(i===5||Math.abs(i-h*.72)<2)rect(-b+1,i-h,b*2-2,2,'#ffe2a1')
  }
  rect(-9,-h,18,2,'#ffdea2')
 }else{
  const tall=id===20,shade=tall?39:28
  glow(0,-h+shade,tall?92:55,'#ffd46977')
  slab(-4,-h+shade,8,h-shade,'#ffea9a','#b87946')
  slab(-17,-8,34,8,'#ffe096','#8c5741')
  dot(0,-h+shade,7,'#fff8bd')
  for(let j=0;j<shade;j++){
   const b=Math.round(a*(.58+.42*j/shade))
   rect(-b,j-h,b*2,1,tall?'#d57436':'#ac3d47')
   rect(-b+2,j-h,b*1.5,1,tall?'#ffcd68':'#ff8065')
   rect(-b+6,j-h,5,1,tall?'#fff3ad':'#ffb480')
  }
  rect(-a,-h+shade-2,w,3,'#ffe7a2')
  if(tall){rect(15,-h+shade,1,24,'#593843');dot(15,-h+shade+24,3,'#e1ac58')}
 }
 c.restore()
}
