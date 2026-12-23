const $=s=>document.querySelector(s)
const tg=window.Telegram?.WebApp,dialog=$('dialog'),body=$('article')
const demo=location.protocol==='file:'||location.hostname==='127.0.0.1'
const key='flat-2-'+(demo?'demo':tg?.initDataUnsafe?.user?.id||'local')
const query=new URLSearchParams(location.search)
let data=JSON.parse(localStorage.getItem(key)||'null')||{flat:newFlat(),device:crypto.randomUUID(),seq:0,pending:[],friends:[]}
let flat=data.flat,guest=null,origin='',timer,toastTimer,working=false,first=true,map
function el(tag,text,parent=body,cls=''){
 const e=document.createElement(tag);e.className=cls;e.textContent=text;parent.append(e);return e
}
function btn(text,fn,primary=false,parent=body){
 const b=el('button',text,parent,primary?'primary':'');b.onclick=fn;return b
}
const info=t=>el('p',t)
function say(t){
 const e=$('#toast');(dialog.open?dialog:document.body).append(e);e.textContent=t
 clearTimeout(toastTimer);toastTimer=setTimeout(()=>e.textContent='',2600)
}
function sheet(t){
 map?.remove();map=null
 $('h2').textContent=t;body.replaceChildren()
 if(!dialog.open)dialog.showModal()
 dialog.scrollTop=0;tg?.BackButton?.show()
}
function close(){dialog.close()}
$('#close').onclick=close
dialog.onclick=e=>{if(e.target===dialog)close()}
dialog.onclose=()=>{if(!dialog.open)tg?.BackButton?.hide()}
tg?.BackButton?.onClick(close)
function save(){localStorage.setItem(key,JSON.stringify(data))}
function move(action){
 applyMove(flat,action)
 if(!demo)data.pending.push({...action,seq:++data.seq})
 save();render()
 if(!demo){$('#sync').textContent='Сохранено на устройстве';schedule(400)}
}
function schedule(delay){clearTimeout(timer);timer=setTimeout(sync,delay)}
async function connect(){
 const host=query.get('server')
 if(!/^[a-z0-9-]+(?:\.app)?\.lhr\.life$/.test(host))throw Error()
 const url='https://'+host
 const challenge=crypto.randomUUID()
 const response=await fetch(url+'/hello?challenge='+challenge,{redirect:'error',cache:'no-store',signal:AbortSignal.timeout(14000)})
 const pub=await crypto.subtle.importKey('jwk',{kty:'EC',crv:'P-256',x:'12Q2JgREqZ-5fbsTPWAtqIHgLYMhlpRH78y1B23QjHQ',y:'IExqGlqNQlJYuufHgIRfmhbQD8xOZ4Id9ZbOYYYoElY'},{name:'ECDSA',namedCurve:'P-256'},false,['verify'])
 if(!await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},pub,await response.arrayBuffer(),new TextEncoder().encode(url+'|'+challenge)))throw Error()
 origin=url
}
async function sync(){
 if(working||demo||!tg?.initData)return
 working=true
 try{
  if(!origin)await connect()
  const response=await fetch(origin+'/play',{method:'POST',redirect:'error',headers:{'Content-Type':'text/plain'},signal:AbortSignal.timeout(18000),body:JSON.stringify({auth:tg.initData,first,device:data.device,actions:data.pending.slice(0,100)})})
  const result=await response.json()
  if(!response.ok)throw Error()
  const pending=data.pending.filter(a=>a.seq>result.seq)
  for(const a of pending)applyMove(result.flat,a)
  data={...result,device:data.device,seq:Math.max(data.seq,result.seq),pending}
  flat=data.flat;save()
  if(!drag)render()
  $('#sync').textContent=pending.length?'Сохранено на устройстве':'Синхронизировано'
  const arrival=result.arrival||(first&&query.get('visit'))
  first=false
  if(arrival&&!dialog.open&&$('#work').hidden&&!drag)showMap(arrival)
  else if($('#map')?.isConnected&&dialog.open)showMap()
  if(pending.length)schedule(150)
 }catch{
  origin=''
  $('#sync').textContent='Нет связи · повторить подключение'
  schedule(20000)
 }finally{working=false}
}
$('#sync').onclick=sync
function address(person){
 const n=parseInt(person.code.slice(0,8),16)
 return cities[person.city][0]+', ул. Снежная, д. '+(1+n%150)+', кв. 24'
}
function render(){
 const p=guest?.room||flat
 paint(p)
 $('#money').textContent=guest?'В гостях':flat.money
 $('#city').textContent=guest?address(guest):cities[flat.city][0]+'  ·  Квартира 24'
 $('h1').textContent=guest?guest.name:'Моя квартира'
 $('#hint').textContent=guest?'Только просмотр':flat.tree<0?'За ёлкой — в магазин. За монетами — на работу.':'Тяни ёлку за ветки, игрушку — за неё саму'
 const nav=$('nav');nav.replaceChildren()
 if(guest){
  btn('Домой',()=>{guest=null;render()},true,nav);btn('Карта',()=>showMap(),false,nav)
 }else{
  btn('Мои вещи',inventory,false,nav);btn('Выйти',street,true,nav);btn('Друзья',sharing,false,nav)
 }
}
let drag=null
function point(e){
 const r=canvas.getBoundingClientRect()
 return [(e.clientX-r.left)*400/r.width,(e.clientY-r.top)*520/r.height]
}
canvas.onpointerdown=e=>{
 if(guest||drag)return
 const [x,y]=point(e)
 if(flat.tree>=0){
  const k=goods[flat.tree][3],dx=(x-flat.x)/k,dy=(y-flat.y)/k
  let slot=-1,best=21
  flat.decor.forEach((v,i)=>{const d=Math.hypot(v.x-dx,v.y-dy);if(d<=best){slot=i;best=d}})
  if(slot>=0||dy>=-274&&dy<=14&&Math.abs(dx)<32+(dy+274)*.33){
   drag={slot,x,y,k,start:{...(slot>=0?flat.decor[slot]:flat)}}
   canvas.setPointerCapture(e.pointerId);return
  }
 }
 if(x>30&&x<145&&y>205&&y<425)street()
}
canvas.onpointermove=e=>{
 if(!drag)return
 const [x,y]=point(e),d=drag,k=d.slot<0?1:d.k
 if(Math.hypot(x-d.x,y-d.y)<2&&!d.action)return
 d.action={type:d.slot<0?'move':'drag',slot:d.slot,x:d.start.x+(x-d.x)/k,y:d.start.y+(y-d.y)/k}
 const temp={...flat,decor:flat.decor.map(i=>({...i}))}
 applyMove(temp,d.action);paint(temp)
}
canvas.onpointerup=canvas.onpointercancel=()=>{
 if(!drag)return
 const d=drag;drag=null
 if(d.action)move(d.action)
 else if(d.slot>=0){sheet(goods[flat.decor[d.slot].id][0]);btn('Снять игрушку',()=>{move({type:'remove',slot:d.slot});close()})}
 else inventory()
}
function street(){
 sheet('Куда пойдём?')
 btn('Домой',()=>{guest=null;close();render()})
 btn('Леруа Мерлен',()=>shop(0),true);btn('Работа',job);btn('Карта России',()=>showMap())
}
function job(){
 const jobs=['Испытатель на заводе']
 sheet(jobs[Math.floor(Math.random()*jobs.length)])
 info('Держи телефон экраном вверх. Наклоняй его, чтобы увести шарик от лезвий. Красный круг предупреждает о запуске. Можно управлять и пальцем.')
 info('За 10 секунд — 27 монет. Рекорд — '+(flat.best/1000).toFixed(1)+' с.')
 btn('Начать смену',startShift,true);btn('В город',street)
}
function shop(tab){
 sheet('Леруа Мерлен')
 el('strong','Баланс · '+flat.money+' монет')
 const tabs=el('div','',body,'line')
 ;['Ёлки','Игрушки','Гирлянды'].forEach((t,i)=>btn(t,()=>shop(i),i===tab,tabs))
 const grid=el('div','',body,'grid')
 goods.forEach(([name,price],id)=>{
  if((id<3?0:id<10?1:2)!==tab)return
  const owned=flat.owned[id]&&tab!==1
  const b=btn('',()=>{
   if(flat.money<price)return say('Не хватает монет · '+(price-flat.money))
   move({type:'buy',id});shop(tab);say(name+' · в твоих вещах')
  },false,grid)
  b.append(previewItem(id));el('span',name,b);el('strong',owned?'Куплено':price+' монет',b);b.disabled=!!owned
 })
 btn('Мои вещи',inventory,true);btn('В город',street)
}
function inventory(){
 sheet('Мои вещи')
 if(!flat.owned.some(Boolean))info('После переезда здесь пока пусто.')
 const grid=el('div','',body,'grid')
 goods.forEach(([name],id)=>{
  if(!flat.owned[id])return
  const active=id<3?flat.tree===id:flat.lights===id
  const b=btn('',()=>{
   if(id>=3&&flat.tree<0)return say('Сначала поставь ёлку')
   move({type:id<3?'tree':id<10?'hang':'lights',id:active?-1:id})
   close()
   if(id>=3&&id<10)say('Перетащи игрушку с середины ёлки')
  },false,grid)
  b.append(previewItem(id));el('span',name,b)
  el('strong',active?'Убрать':id<3?'Поставить':id<10?'Повесить · '+flat.owned[id]:'Включить',b)
 })
 btn('В магазин',()=>shop(0),true)
 if(data.letter)btn('Письмо для Леры',()=>{sheet('Для Леры');info(data.letter)})
}
function share(keys){
 if(!data.pass||demo)return say('Приглашения доступны после подключения в Telegram')
 const payload=keys?'key_'+data.pass:'addr_'+data.me.code
 const link='https://t.me/YolochkaMagicBot?start='+payload
 tg.openTelegramLink('https://t.me/share/url?url='+encodeURIComponent(link)+'&text='+encodeURIComponent(keys?'Вот ключи от моей квартиры. Заходи!':'Мой игровой адрес на карте'))
}
function sharing(){
 sheet('Друзья и ключи')
 info(data.me?address({...data.me,city:flat.city}):'Мой игровой адрес')
 const select=el('select','')
 cities.forEach(([city],id)=>select.add(new Option(city,id,false,flat.city===id)))
 select.onchange=()=>{move({type:'city',id:Number(select.value)});sharing()}
 info('Адрес показывает дом на карте. С ключами любой получатель ссылки сможет заглянуть внутрь.')
 btn('Поделиться адресом',()=>share(false));btn('Дать адрес и ключи',()=>share(true),true)
 btn('Карта России',()=>showMap())
}
function showMap(focus){
 sheet('Карта России')
 const target=el('div','');target.id='map'
 const people=[...(data.me?[{...data.me,city:flat.city,self:true}]:[]),...data.friends]
 if(window.L){
  map=L.map(target,{minZoom:2,maxZoom:18,attributionControl:true}).setView([61,98],2)
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'}).addTo(map)
 }
 const detail=el('div','')
 function show(person){
  const [,lat,lon]=cities[person.city],n=parseInt(person.code.slice(0,8),16)
  const pos=[lat+(n%101-50)/1700,lon+(Math.floor(n/101)%101-50)/900]
  const inspect=()=>{
   detail.replaceChildren();el('strong',person.self?'Мой дом':person.name,detail);el('p',address(person),detail)
   if(person.self||person.key)btn('Войти',()=>{guest=person.self?null:person;close();render()},true,detail)
   else el('p','Есть адрес. Для входа нужны ключи.',detail)
   map?.setView(pos,15)
  }
  if(map){
   const icon=el('div','',document.createDocumentFragment(),'marker')
   const fallback=()=>el('i',person.name.replace('@','')[0].toUpperCase(),icon)
   if(person.photo){const img=el('img','',icon);img.onerror=()=>{img.remove();icon.prepend(fallback())};img.src=person.photo}
   else fallback()
   el('span',person.self?'Мой дом':person.name,icon)
   L.marker(pos,{icon:L.divIcon({html:icon,className:'pin',iconSize:[108,68],iconAnchor:[54,22]})}).addTo(map).on('click',inspect)
  }
  btn((person.self?'Мой дом':person.name)+' · '+cities[person.city][0],inspect)
  if(focus===person.code)inspect()
 }
 people.forEach(show)
 if(!data.friends.length)info('Дома друзей появятся после открытия их ссылок.')
 btn('Обновить карту',async()=>{await sync();if(dialog.open&&target.isConnected)showMap()})
 requestAnimationFrame(()=>map?.invalidateSize())
}
tg?.ready();tg?.expand()
if(tg?.isVersionAtLeast('7.7'))tg.disableVerticalSwipes()
render()
if(!demo&&!tg?.initData){sheet('Новоселье');btn('Играть в Telegram',()=>location.assign('https://t.me/YolochkaMagicBot'),true)}
else if(!demo){$('#sync').textContent='Подключение…';sync()}
else $('#sync').textContent='Демо на устройстве'
