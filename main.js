const $=s=>document.querySelector(s)
const tg=window.Telegram?.WebApp,dialog=$('dialog'),body=$('article')
const demo=location.protocol==='file:'||location.hostname==='127.0.0.1'
const playerKey=demo?'demo':tg?.initDataUnsafe?.user?.id||'local'
const key='flat-3-'+playerKey
const query=new URLSearchParams(location.search)
let data=JSON.parse(localStorage.getItem(key)||'null')||{flat:newFlat(),device:crypto.randomUUID(),seq:0,pending:[],friends:[]}
let focusCode,needsRefresh=false,failures=0
let flat=data.flat,guest=null,origin='',timer,toastTimer,working=false,first=true,map
let visitAfterMove=data.waitingVisit,eyesInvite=query.get('eyes')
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
 exitEyes()
 sound.scene(t==='Куда пойдём?'||t==='Карта России'?'street':flat.place?'home':'quiet')
 $('#close').hidden=!flat.place&&t!=='Выбери дом'
 dialog.classList.remove('atlas');map?.remove();map=null
 $('h2').textContent=t;body.replaceChildren()
 if(!dialog.open)dialog.showModal()
 dialog.scrollTop=0;tg?.BackButton?.show()
}
function close(){
 exitEyes()
 if(!flat.place){locate();return}
 dialog.close()
 sound.scene('home')
}
dialog.addEventListener('cancel',e=>{e.preventDefault();close()})
$('#close').onclick=close
dialog.onclick=e=>{if(e.target===dialog)close()}
dialog.addEventListener('close',()=>{
 if(!dialog.open&&!flat.place&&(demo||tg?.initData))locate()
 if(!dialog.open&&!inShop)tg?.BackButton?.hide()
})
tg?.BackButton?.onClick(()=>inShop?leaveShop():close())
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
 if(demo||!tg?.initData)return
 if(working){needsRefresh=true;return}
 working=true
 try{
  if(!origin)await connect()
  const response=await fetch(origin+'/play',{method:'POST',redirect:'error',headers:{'Content-Type':'text/plain'},signal:AbortSignal.timeout(18000),body:JSON.stringify({version:3,auth:tg.initData,first,ackArrival:data.seenInvite,device:data.device,actions:data.pending.slice(0,100)})})
  const result=await response.json()
  if(!response.ok)throw Error()
  const pending=data.pending.filter(a=>a.seq>result.seq)
  for(const a of pending)if(a.type!=='address'||!result.flat.place)applyMove(result.flat,a)
  if(result.cleanStart){
   localStorage.removeItem('flat-2-'+playerKey)
   localStorage.removeItem('flat-2-'+playerKey+'-asked')
  }
  const wasChoosing=!flat.place
  const arrival=(!result.arrivalId||result.arrivalId!==data.seenInvite?result.arrival:null)||(first&&query.get('visit'))
  failures=0
  data={...result,waitingVisit:arrival||data.waitingVisit,seenInvite:result.arrivalId||data.seenInvite,device:data.device,seq:Math.max(data.seq,result.seq),pending}
  flat=data.flat;save()
  if(!drag)render()
  $('#sync').textContent=pending.length?'Сохранено на устройстве':'Синхронизировано'
  visitAfterMove=data.waitingVisit
  first=false
  if(wasChoosing&&flat.place)close()
  if(visitAfterMove&&flat.place&&!inShop&&!match&&(!dialog.open||dialog.classList.contains('atlas'))&&$('#work').hidden&&!drag){
   const code=visitAfterMove;showMap(code);visitAfterMove=data.waitingVisit=null;save()
  }
  else if(!focusCode&&$('#map')?.isConnected&&dialog.open&&!dialog.querySelector('.mapPanel input, .mapPanel select'))showMap()
  if(eyesInvite&&flat.place&&!pending.length&&!match&&!inShop&&$('#work').hidden){
   const code=eyesInvite;eyesInvite=null;openEyes(code)
  }
  if(pending.length)schedule(150)
 }catch{
  origin=''
  $('#sync').textContent='Нет связи · повторить подключение'
  failures++
  if(failures>=3)$('#sync').textContent='Нет связи · открой «Играть» заново в чате'
  schedule(Math.min(60000,2000*2**Math.min(failures-1,5)))
 }finally{working=false;if(needsRefresh){needsRefresh=false;schedule(250)}}
}
$('#sync').onclick=sync
function resumeSync(){
 if(!demo&&!document.hidden&&!match&&tg?.initData)schedule(350)
}
window.addEventListener('online',resumeSync)
document.addEventListener('visibilitychange',resumeSync)
tg?.onEvent?.('activated',resumeSync)
function render(){
 if(inShop){refreshShop();return}
 const p=guest?.room||flat
 paint(p)
 $('#money').textContent=guest?'В гостях':rubles(flat.money)
 $('#city').textContent=guest?formatPlace(guest.place):flat.place?formatPlace(flat.place):'Новоселье'
 $('h1').textContent=guest?guest.name:'Моя квартира'
 $('#hint').textContent=guest?'Только просмотр':flat.tree<0?'За ёлкой — в магазин. Заработай на неё на работе.':'Тяни ёлку за ветки, игрушку — за неё саму'
 const nav=$('nav');nav.replaceChildren()
 if(guest){
  btn('Домой',()=>{guest=null;render()},false,nav);btn('Карта',()=>showMap(),false,nav)
 }else{
  btn('Мои вещи',inventory,false,nav);btn('Выйти',street,false,nav);btn('Мой дом',sharing,false,nav)
 }
}
let drag=null
function point(e){
 const r=canvas.getBoundingClientRect()
 return [(e.clientX-r.left)*400/r.width,(e.clientY-r.top)*520/r.height]
}
canvas.onclick=e=>{
 if(!guest)return
 const [x,y]=point(e),r=guest.room,k=goods[r.tree]?.size
 if(k&&r.picture&&r.decor.some(o=>o.id===13&&Math.abs((x-r.x)/k-o.x)<27&&Math.abs((y-r.y)/k-o.y)<23))showPicture(r.picture)
}
canvas.onpointerdown=e=>{
 if(inShop||drag)return
 const [x,y]=point(e)
 if(guest)return
 const hit=roomOrder(flat).reverse().find(o=>Math.abs(x-o.x)<goods[o.id].w/2+3&&y>=o.y-goods[o.id].h&&y<=o.y+5)
 if(hit){
  drag={f:true,slot:flat.furniture.indexOf(hit),x,y,k:1,start:{...hit}}
  canvas.setPointerCapture(e.pointerId);return
 }
 if(flat.tree>=0){
  const k=goods[flat.tree].size,dx=(x-flat.x)/k,dy=(y-flat.y)/k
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
 d.action={type:d.f?'furnish':d.slot<0?'move':'drag',slot:d.slot,x:d.start.x+(x-d.x)/k,y:d.start.y+(y-d.y)/k}
 const temp={...flat,furniture:(flat.furniture||[]).map(o=>({...o})),decor:flat.decor.map(i=>({...i}))}
 applyMove(temp,d.action);paint(temp)
}
canvas.onpointerup=canvas.onpointercancel=()=>{
 if(!drag)return
 const d=drag;drag=null
 if(d.action)move(d.action)
 else if(d.f){sheet(goods[d.start.id].name);btn('Убрать в мои вещи',()=>{move({type:'pack',slot:d.slot});close()})}
 else if(d.slot>=0&&d.start.id===13)frameMenu(d.slot)
 else if(d.slot>=0){sheet(goods[flat.decor[d.slot].id].name);btn('Снять игрушку',()=>{move({type:'remove',slot:d.slot});close()})}
 else inventory()
}
function street(){
 sheet('Куда пойдём?')
 btn('Домой',()=>{guest=null;close();render()})
 btn('Леруа Мерлен',enterShop);btn('Работа',job);btn('Поспорить',disputes);btn('Карта России',()=>showMap())
}
function job(){
 sheet('Сложность смены')
 info('Удержи шарик на столе. За жёлтой линией он упадёт. Уходи от лезвий и хлопков ладони. Кружки отталкивают шарик.')
 levels.forEach((level,i)=>btn(level.name+' · '+rubles(Math.round(level.rate*10))+' за 10 с',()=>startShift(i)))
 btn('В город',street)
}
function inventory(){
 sheet('Мои вещи')
 if(!flat.owned.some(Boolean))info('После переезда здесь пока пусто.')
 const grid=el('div','',body,'grid')
 catalog.forEach(({name,id,type})=>{
  if(!flat.owned[id])return
  const active=type==='tree'?flat.tree===id:flat.lights===id
  const b=btn('',()=>{
   if(goods[id].w){move({type:'place',id});close();return say('Перетащи предмет на нужное место')}
   if(id===13)return frameMenu()
   if(type!=='tree'&&flat.tree<0)return say('Сначала поставь ёлку')
   move({type:type==='tree'?'tree':type==='toy'?'hang':'lights',id:active?-1:id})
   close()
   if(type==='toy')say('Перетащи игрушку с середины ёлки')
  },false,grid)
  b.append(previewItem(id));el('span',name,b)
  el('strong',goods[id].w?'Поставить · '+flat.owned[id]:id===13?'Выбрать фото':active?'Убрать':type==='tree'?'Поставить':type==='toy'?'Повесить · '+flat.owned[id]:'Включить',b)
 })
 if(flat.furniture?.length){
  btn('Расставленная мебель',()=>{
   sheet('Мебель в квартире')
   flat.furniture.forEach((o,slot)=>btn('Убрать · '+goods[o.id].name,()=>{move({type:'pack',slot});inventory()}))
  })
 }
 btn('В магазин',enterShop)
 if(data.letter)btn('Письмо для Леры',()=>{sheet('Для Леры');info(data.letter)})
}
function invite(){
 if(!flat.place)return locate()
 sheet('Поделиться домом')
 info(formatPlace(flat.place))
 info('Адрес показывает дом на карте. С ключами получатель ссылки сможет заглянуть внутрь.')
 btn('Поделиться только адресом',()=>share(false))
 btn('Поделиться адресом и ключами',()=>share(true))
}
function share(keys){
 if(demo)return say('Приглашения доступны в Telegram')
 if(!data.pass||data.pending.some(a=>a.type==='address')){sync();return say('Адрес сохраняется. Повтори через несколько секунд.')}
 const payload=keys?'key_'+data.pass:'addr_'+data.me.code
 const link='https://t.me/YolochkaMagicBot?start='+payload
 tg.openTelegramLink('https://t.me/share/url?url='+encodeURIComponent(link)+'&text='+encodeURIComponent(keys?'Вот ключи от моей квартиры. Заходи!':'Мой адрес на карте'))
}
function sharing(){
 sheet('Мой дом')

 info(flat.place?formatPlace(flat.place):'Выбери дом для первой квартиры.')
 btn('Поделиться домом',invite)
 btn('Карта России',()=>showMap())
}
function formatPlace(p){return p.city+', '+p.street+', д. '+p.house+(p.unit?', кв. '+p.unit:'')}
function locate(){
 if(flat.place)return
 sheet('Выбери первый дом')
 info('По геолокации найдём дом рядом. Для поиска отправим округлённую точку на сервер игры и в OpenStreetMap. Адрес увидят те, кому ты дашь ссылку.')
 info('После подтверждения квартира навсегда закрепится по этому адресу.')
 btn('Найти по геолокации',geo)
 btn('Выбрать дом на карте',()=>showMap(null,true))
}
function geo(){
 const status=el('small','Определяем местоположение…')
 let finished=false
 function done(lat,lon){
  if(finished||!status.isConnected)return
  finished=true
  if(Number.isFinite(lat)&&Number.isFinite(lon))showMap(null,true,[lat,lon])
  else status.textContent='Геолокация недоступна. Выбери точку на карте.'
 }
 setTimeout(()=>done(),17000)
 const manager=tg?.isVersionAtLeast('8.0')&&tg.LocationManager
 try{
  if(manager){
   const ask=()=>manager.isLocationAvailable?manager.getLocation(p=>done(p?.latitude,p?.longitude)):done()
   if(manager.isInited)ask()
   else manager.init(ask)
  }else if(navigator.geolocation)navigator.geolocation.getCurrentPosition(p=>done(p.coords.latitude,p.coords.longitude),()=>done(),{enableHighAccuracy:true,timeout:14000})
  else done()
 }catch{done()}
}
function showMap(focus,pick=false,initial){
 focusCode=focus
 if(pick&&flat.place)return
 sheet(pick?'Выбери дом':'Карта России')
 dialog.classList.add('atlas')
 const target=el('div','');target.id='map'
 const people=[...(flat.place?[{...data.me,place:flat.place,self:true,name:'Я'}]:[]),...data.friends.filter(p=>p.place)]
 const selected=people.find(p=>p.code===focus)||people[0]
 const center=initial||(selected?[selected.place.lat,selected.place.lon]:null)
 const detail=el('div','',body,'mapPanel')
 if(!window.L){el('p','Карта не загрузилась. Открой игру ещё раз.',detail);return}
 const view=map=L.map(target,{minZoom:2,maxZoom:19,zoomControl:false,attributionControl:true}).setView(center||[61,98],center?18:2)
 L.control.zoom({position:'topright'}).addTo(view)
 L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxNativeZoom:19,maxZoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'}).addTo(view)
 view.attributionControl.setPrefix(false)
 requestAnimationFrame(()=>view.invalidateSize())
 function centerOn(pos,zoom=18){
  view.invalidateSize()
  view.setView(pos,zoom,{animate:false})
  view.panBy([0,Math.round(detail.offsetHeight*.35)],{animate:false})
 }
 if(pick){
  let marker,number=0
  const choose=async(lat,lon)=>{
   const current=++number
   marker?.remove()
   const point=[lat,lon]
   marker=L.circleMarker(point,{radius:10,color:'#fff',fillColor:'#c63634',fillOpacity:1,weight:3}).addTo(view)
   detail.replaceChildren()
   el('strong','Ищем номер дома…',detail)
   centerOn(point)
   let found
   try{
    if(!demo){
     if(!origin)await connect()
     const lookup={lat:+lat.toFixed(3),lon:+lon.toFixed(3)}
     const r=await fetch(origin+'/play',{method:'POST',redirect:'error',body:JSON.stringify({lookup,auth:tg.initData}),signal:AbortSignal.timeout(14000)})
     found=(await r.json()).place
    }
   }catch{}
   if(current!==number||!dialog.open||map!==view)return
   const precise=found?.house&&Math.hypot(found.lat-lat,(found.lon-lon)*Math.cos(lat*Math.PI/180))<.003
   const coords=precise?[found.lat,found.lon]:point.map(v=>+v.toFixed(5))
   marker.setLatLng(coords)
   detail.replaceChildren()
   el('strong',precise?'Проверь найденный дом':'Введи адрес выбранной точки',detail)
   const fields=['Город или посёлок','Улица','Дом'].map((name,i)=>{
    const input=el('input','',detail)
    input.placeholder=name;input.setAttribute('aria-label',name);input.maxLength=100
    input.value=[found?.city,found?.street,precise?found.house:''][i]||''
    return input
   })
   btn('Выбрать этот дом',()=>{
    const [city,street,house]=fields.map(f=>f.value.trim())
    if(!city||!street||!(/\d/.test(house)))return say('Укажи город, улицу и номер дома')
    const place={city,street,house,lat:coords[0],lon:coords[1]}
    unitForm(detail,unit=>{
    place.unit=unit
    detail.replaceChildren()
    el('strong',formatPlace(place),detail)
    el('p','После заселения изменить адрес будет нельзя.',detail)
    btn('Заселиться навсегда',()=>{
     if(flat.place)return
     move({type:'address',place})
     close()
     if(visitAfterMove){showMap(visitAfterMove);visitAfterMove=data.waitingVisit=null;save()}
    },true,detail)
    btn('Выбрать другое место',()=>showMap(null,true,coords),false,detail)
    },place,()=>choose(...coords))
   },true,detail)
   centerOn(coords)
  }
  el('p','Приблизь карту и коснись нужного дома.',detail)
  const citiesList=el('select','',detail)
  citiesList.add(new Option('Перейти к городу',''))
  cities.forEach(([name],i)=>citiesList.add(new Option(name,i)))
  citiesList.onchange=()=>{if(citiesList.value)centerOn(cities[citiesList.value].slice(1),14)}
  view.on('click',e=>{
   const {lat,lng}=e.latlng.wrap()
   if(view.getZoom()<16){centerOn([lat,lng],Math.min(view.getZoom()+4,17));return}
   choose(lat,lng)
  })
  if(initial)choose(...initial)
  return
 }
 const strip=el('div','',detail,'strip')
 const card=el('div','',detail,'houseCard')
 btn('Вся Россия',()=>{card.replaceChildren();centerOn([61,98],2)},false,strip)
 function inspect(person){
  const pos=[person.place.lat,person.place.lon]
  card.replaceChildren()
  el('strong',person.self?'Мой дом':person.name,card)
  el('p',formatPlace(person.place),card)
  if(person.self||person.key)btn('Войти',()=>{guest=person.self?null:person;close();render()},true,card)
  else el('small','Для входа нужны ключи от хозяина',card)
  centerOn(pos)
 }
 for(const person of people){
  const icon=el('div','',document.createDocumentFragment(),'marker')
  const fallback=()=>el('i',person.name.replace('@','')[0]?.toUpperCase()||'Я',icon)
  if(person.photo){const img=el('img','',icon);img.onerror=()=>{img.remove();icon.prepend(fallback())};img.src=person.photo}
  else fallback()
  el('span',person.self?'Мой дом':person.name,icon)
  L.marker([person.place.lat,person.place.lon],{icon:L.divIcon({html:icon,className:'pin',iconSize:[108,68],iconAnchor:[54,22]})}).addTo(view).on('click',()=>inspect(person))
  btn(person.self?'Мой дом':person.name,()=>inspect(person),false,strip)
 }
 if(!flat.place)btn('Выбрать дом',locate,false,strip)
 btn('Обновить',()=>sync(),false,strip)
 if(selected)requestAnimationFrame(()=>{if(map===view)inspect(selected)})
 else el('p','Дома появятся после выбора адреса или приглашения друга.',card)
}
tg?.ready();tg?.expand()
if(tg?.isVersionAtLeast('7.7'))tg.disableVerticalSwipes()
render()
if(!demo&&!tg?.initData){sheet('Новоселье');btn('Играть в Telegram',()=>location.assign('https://t.me/YolochkaMagicBot'),true)}
else {
 if(!flat.place)locate()
 else sound.scene('home')
 if(!demo){$('#sync').textContent='Подключение…';sync()}
 else $('#sync').textContent='Демо на устройстве'
}
