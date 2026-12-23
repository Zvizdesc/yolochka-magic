'use strict'
const $=s=>document.querySelector(s)
const tg=window.Telegram?.WebApp
const demo=location.protocol==='file:'
const dialog=$('dialog')
const body=$('#body')
const paths={
  mail:'M3 5h18v14H3z M3 6l9 7 9-7',
  share:'M12 15V2m-5 5 5-5 5 5 M6 10H4v11h16V10h-2',
  ornament:'M10 6V4h4v2 M12 4Q10 1 14 1 M20 14a8 8 0 1 1-16 0 8 8 0 1 1 16 0 M5 12l4 3 3-3 3 3 4-3',
  gift:'M4 10v11h16V10 M2 6h20v4H2z M12 6v15 M12 6C1 7 5-5 12 6C19-5 23 7 12 6',
  friends:'M13 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M2 20v-1a7 5 0 0 1 14 0v1 M16 5a4 4 0 0 1 0 7 M18 15q4 1 4 5',
  cup:'M6 3h12v5q0 7-6 7T6 8z M6 5H2q0 7 5 7 M18 5h4q0 7-5 7 M12 15v5 M7 21h10',
  home:'M2 11l10-9 10 9 M5 10v11h14V10 M10 21v-7h4v7',
  heart:'M12 21C-9 7 6-2 12 6C18-2 33 7 12 21z'
}
const tops=['⭐','🎀','❄️','🌟']
const lightNames=['Медовая','Разноцветная','Ледяная','Выключить']
let state, busy=false, timer, preview
let api=''
async function connectGame(){
  if(demo || location.hostname==='127.0.0.1')return true
  const host=new URLSearchParams(location.search).get('server')
  if(!tg?.initData || !host){
    sheet('Новогодняя ёлочка')
    info('Загляни в Telegram и нажми «Играть», чтобы нарядить свою ёлку.')
    button('Открыть в Telegram',()=>location.assign('https://t.me/YolochkaMagicBot'),'primary')
    return false
  }
  if(!/^[a-z0-9-]+(?:\.app)?\.lhr\.life$/.test(host))throw Error('Неверный адрес')
  const origin='https://'+host
  const challenge=crypto.randomUUID()
  const response=await fetch(origin+'/hello?challenge='+challenge,{
    redirect:'error',cache:'no-store',signal:AbortSignal.timeout(15000)
  })
  if(!response.ok)throw Error('Сервер недоступен')
  const key=await crypto.subtle.importKey('jwk',{
    kty:'EC',crv:'P-256',x:'12Q2JgREqZ-5fbsTPWAtqIHgLYMhlpRH78y1B23QjHQ',
    y:'IExqGlqNQlJYuufHgIRfmhbQD8xOZ4Id9ZbOYYYoElY'
  },{name:'ECDSA',namedCurve:'P-256'},false,['verify'])
  const valid=await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},key,
    await response.arrayBuffer(),new TextEncoder().encode(origin+'|'+challenge))
  if(!valid)throw Error('Адрес изменился')
  api=origin
  return true
}
function el(tag,text,cls=''){
  const node=document.createElement(tag)
  node.className=cls
  if(text!==undefined) node.textContent=text
  return node
}
function button(label,fn,cls='',parent=body){
  const node=el('button',label,cls)
  node.onclick=fn
  parent.append(node)
  return node
}
function icon(name){
  return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[name]+'"/></svg>'
}
function toast(text){
  const t=$('#toast')
  clearTimeout(timer)
  t.textContent=text
  ;(dialog.open?dialog:document.body).append(t)
  t.className='active'
  timer=setTimeout(()=>t.className='',3000)
}
function sheet(title){
  $('h2').textContent=title
  body.replaceChildren()
  if(!dialog.open) dialog.showModal()
  $('.sheet').scrollTop=0
  tg?.BackButton?.show()
}
function closeSheet(){dialog.close()}
$('#close').onclick=closeSheet
dialog.onclick=e=>{if(e.target===dialog)closeSheet()}
dialog.onclose=()=>tg?.BackButton?.hide()
tg?.BackButton?.onClick(closeSheet)
function info(text){body.append(el('p',text))}
function demoTurn(request){
  if(!preview){
    try{preview=JSON.parse(localStorage.getItem('yolka-v1'))}catch{}
    if(!preview){
      preview={}
      const me=addPlayer(preview,1,'Лера','lera')
      me.special=true
      me.tree[4]=12
      me.bag[7]++
      for(const [id,name,code] of [[2,'Аня','anya'],[3,'Полина','polina']]){
        const friend=addPlayer(preview,id,name,code)
        friend.public=true
        friend.top=id-1
        friend.lights=id-1
        friend.tree=friend.tree.map((v,i)=>(i+id)%10)
        me.friends.push(code)
      }
    }
  }
  const result=play(preview,preview[1],request)
  try{localStorage.setItem('yolka-v1',JSON.stringify(preview))}catch{}
  return {...snapshot(preview,preview[1],request.code,window.demoLetter),...result}
}
async function turn(act,params={},after=closeSheet){
  if(busy)return
  busy=true
  const waiting=setTimeout(()=>toast(act==='view'?'Загружаем ёлочку…':'Сохраняем…'),350)
  try{
    const req={act,auth:tg?.initData,rev:state?.me.rev,code:state?.guest?.code,
      nonce:crypto.randomUUID(),...params}
    let result
    if(demo) result=demoTurn(req)
    else{
      const response=await fetch(api+'/play',{method:'POST',redirect:'error',headers:{'Content-Type':'text/plain;charset=UTF-8'},
        body:JSON.stringify(req),signal:AbortSignal.timeout(15000)})
      result=await response.json()
      if(result.error)throw Error(result.error)
    }
    clearTimeout(waiting)
    if(['Загружаем ёлочку…','Сохраняем…'].includes($('#toast').textContent))$('#toast').className=''
    state=result
    draw()
    if(act!=='view')tg?.HapticFeedback?.selectionChanged()
    after(result)
  }catch(error){
    clearTimeout(waiting)
    $('#toast').className=''
    sheet('Снежная заминка')
    info(/^[А-ЯЁ]/.test(error.message)?error.message:'Проверь интернет и обнови ёлку.')
    button('Обновить',()=>turn('view',params.code?{code:params.code}:{}),'primary')
  }finally{clearTimeout(waiting);busy=false}
}
function toy(i){
  if(i<0)return el('span','+')
  if(i>5)return el('span',toys[i][1])
  const ball=el('span',undefined,'ball')
  ball.style.setProperty('--tone',toys[i][1])
  return ball
}
let lastLights
function lights(mode){
  if(mode===lastLights)return
  lastLights=mode
  const ctx=$('#garland').getContext('2d')
  ctx.setTransform(.5,0,0,.5,0,0)
  ctx.clearRect(0,0,1024,1536)
  if(mode===3)return
  const colors=[['#ffbf43','#ffe291'],['#ff4959','#f9ca4c','#65edff','#b98aff'],['#6fceff','#f4faff']][mode]
  for(const [row,width] of [[28,117],[37,188],[46,270],[55,330],[65,404],[74,430]]){
    const count=Math.floor(width/17)
    const point=t=>[512+width*(2*t-1),row*15.36+58*Math.sin(Math.PI*t)+(row===74?65*(t-0.8):24*(row%2?t:1-t))]
    ctx.beginPath()
    for(let i=0;i<=60;i++)ctx.lineTo(...point(i/60))
    ctx.lineWidth=4
    ctx.strokeStyle='#c0833b'
    ctx.stroke()
    for(let i=0;i<=count;i++){
      const [x,y]=point(i/count)
      const c=colors[i%colors.length]
      const glow=ctx.createRadialGradient(x,y,1,x,y,39)
      glow.addColorStop(0,c)
      glow.addColorStop(1,c+'00')
      ctx.fillStyle=glow
      ctx.fillRect(x-40,y-40,80,80)
      ctx.fillStyle='#fff9d6'
      ctx.beginPath()
      ctx.arc(x,y,6,0,Math.PI*2)
      ctx.fill()
    }
  }
}
function draw(){
  const {me,guest}=state
  const p=guest||me
  $('h1').textContent=guest?'В гостях':'Моя ёлочка'
  $('#sub').textContent=guest?p.name+'  ·  ♥ '+p.score:(demo?'Демо  ·  ':'')+'✦  Игрушки '+p.tree.filter(i=>i>=0).length+' / '+spots.length+'  ✦'
  $('#mail').innerHTML=icon(guest?'home':'mail')
  $('#mail').setAttribute('aria-label',guest?'Домой':'Почта')
  $('#mail').onclick=guest?home:inbox
  const unread=me.mail.filter(m=>!m.read).length
  if(!guest && unread)$('#mail').append(el('b',unread,'badge'))
  $('#share').innerHTML=icon('share')
  $('#share').onclick=share
  lights(p.lights)
  const branches=$('#branches')
  branches.replaceChildren()
  function place(x,y,label,fn,cls=''){
    const b=button('',fn,'spot '+cls,branches)
    b.style.left=x+'%'
    b.style.top=y+'%'
    b.setAttribute('aria-label',label)
    return b
  }
  place(50,16.9,'Верхушка',guest?()=>toast('Ёлочка '+p.name):crown,'crown').textContent=tops[p.top]
  spots.forEach(([x,y],slot)=>{
    const i=p.tree[slot]
    const label=toys[i]?.[0]||'Свободная ветка'
    const click=guest?()=>toast(label):i===12?letter:()=>choose(slot)
    if(i!==-1 || !guest)place(x,y,label,click,i===-1?'empty':'').append(toy(i))
  })
  const nav=$('nav')
  nav.replaceChildren()
  function tab(name,title,fn,n){
    const b=button(title,fn,'',nav)
    b.insertAdjacentHTML('afterbegin',icon(name))
    if(n)b.append(el('b',n,'badge'))
  }
  if(guest){
    tab('home','Домой',home)
    tab('gift','Подарить',()=>choose(null,true))
    tab('mail','Написать',wish)
    if(p.public)tab('heart',p.voted?'Голос отдан':'Голосовать',vote)
    else tab('friends','Друзья',friends)
  }else{
    tab('ornament','Нарядить',decorate)
    tab('gift','Подарки',gifts,3-me.opened.length)
    tab('friends','Друзья',friends)
    tab('cup','Конкурс',contest)
  }
  $('#boxes').onclick=guest?()=>choose(null,true):gifts
  $('#fox').onclick=()=>toast(['Лисёнок нашёл мандаринку! 🍊','Фыр-фыр! С Новым годом!','Лисёнок ловит снежинки ❄️'][Math.floor(Math.random()*3)])
}
function home(){turn('view',{code:''})}
function letter(){
  sheet('Для Леры 💌')
  body.append(el('div',state.me.letter,'letter'))
  if(state.me.tree.includes(12))button('Заменить сердечко',()=>choose(state.me.tree.indexOf(12)))
}
function decorate(){
  sheet('Нарядить ёлку')
  info('Коснись игрушки на ёлке, чтобы снять её или заменить.')
  button('🎄  Выбрать ветку',closeSheet,'primary')
  button('✨  Гирлянда · '+lightNames[state.me.lights],()=>{
    sheet('Гирлянда')
    lightNames.forEach((name,value)=>button(name,()=>turn('lights',{value}),state.me.lights===value?'selected':''))
  })
  button(tops[state.me.top]+'  Верхушка',crown)
  button('Мои игрушки',()=>choose(null))
  if(state.me.letter)button('💖  Письмо для Леры',letter)
}
function crown(){
  sheet('Верхушка')
  tops.forEach((symbol,value)=>button(symbol+'  '+['Звезда','Бант','Снежинка','Сияние'][value],()=>turn('top',{value}),state.me.top===value?'selected':''))
}
function choose(slot,give=false){
  const {me,guest}=state
  sheet(give?'Подарок · '+guest.name:slot===null?'Мои игрушки':'Выбери игрушку')
  if(give && me.sent['gift'+guest.code])return info('Подарок уже отправлен. Завтра можно подарить ещё один!')
  if(give)info('Выбери одну игрушку из своей коробки.')
  if(slot===null && !give)info('Выбери игрушку, затем коснись нужной ветки.')
  const grid=el('div',undefined,'grid')
  body.append(grid)
  me.bag.forEach((n,item)=>{
    if(!n || (give && item===12))return
    const [name]=toys[item]
    const b=button('',()=>{
      if(give){
        sheet('Подарить «'+name+'»?')
        info(guest.name+' получит игрушку из твоей коробки.')
        button('Подарить',()=>turn('gift',{item},()=>{closeSheet();toast('Подарок доставлен!')}),'primary')
        button('Назад',()=>choose(null,true))
      }else if(slot===null){
        closeSheet()
        selectPrize(item)
      }else turn('wear',{slot,item})
    },'',grid)
    const sample=el('div',undefined,'sample')
    sample.append(toy(item))
    b.append(sample,el('span',name),el('small',rarity(item)+' ×'+n))
  })
  if(!grid.children.length)info('В коробке пусто. Сними игрушку с ёлки или открой подарок.')
  if(slot!==null && me.tree[slot]!==-1)button('Снять с ветки',()=>turn('wear',{slot,item:-1}))
}
function gifts(){
  sheet('Под ёлкой')
  info('Каждый день тебя ждут три подарка. Открой любой!')
  const grid=el('div',undefined,'grid')
  body.append(grid)
  for(let slot=0;slot<3;slot++){
    const used=state.me.opened.includes(slot)
    const b=button('',()=>turn('open',{slot},({prize})=>{
      sheet('Новая игрушка!')
      const sample=el('div',undefined,'sample')
      sample.style.fontSize='75px'
      sample.append(toy(prize))
      body.append(sample,el('div',toys[prize][0],'big'))
      info(rarity(prize)+' · Уже в твоей коробке')
      button('Повесить на ёлку',()=>{
        closeSheet()
        selectPrize(prize)
      },'primary')
      button('К подаркам',gifts)
    }), '',grid)
    b.disabled=used
    b.append(el('span',used?'✓':'🎁','sample'),el('span',used?'Открыт':'Открыть'))
  }
  info('Новые подарки появятся в 00:00 по Москве.')
  button('Мои игрушки',()=>choose(null))
  button('Обновить подарки',()=>turn('view',{},gifts))
}
function selectPrize(item){
  toast('Коснись нужной ветки')
  $('#branches').querySelectorAll('.spot:not(.crown)').forEach((node,slot)=>{
    node.onclick=()=>turn('wear',{slot,item})
  })
  $('nav').replaceChildren()
  button('Отменить выбор · '+toys[item][0],draw,'',$('nav'))
}
function visit(code){turn('visit',{code})}
function list(players,rank=false){
  players.forEach((p,i)=>{
    const b=button('',()=>visit(p.code),'row')
    b.append(el('span',(rank?(i+1)+'. ':'')+p.name+(p.code===state.me.code?' (ты)':'')),el('span','♥ '+p.score+'   ›'))
  })
}
function share(){
  if(demo){sheet('Пригласить друзей');info('В Telegram здесь откроется выбор чата. В демо можно заглянуть к Ане и Полине.');button('В гости',friends,'primary');return}
  const link='https://t.me/'+state.username+'?start=tree_'+state.me.code
  tg.openTelegramLink('https://t.me/share/url?url='+encodeURIComponent(link)+'&text='+encodeURIComponent('Загляни на мою ёлку! 🎄 Давай обменяемся игрушками'))
}
function friends(){
  sheet('Друзья')
  button('Поделиться своей ёлкой',share,'primary')
  info('Здесь появятся ёлки, на которых ты побываешь.')
  list(state.friends)
  button('Обновить список',()=>turn('view',{},friends))
}
function contest(){
  sheet('Самая красивая ёлка')
  info('В конкурсе твоё имя и ёлку увидят все игроки. Загляни в гости и подари сердечко каждой ёлке, которая тебе нравится.')
  button(state.me.public?'Выйти из конкурса':'Участвовать',()=>turn('join',{},contest),state.me.public?'':'primary')
  if(!state.board.length)info('Пока нет участников. Твоя ёлка может стать первой!')
  list(state.board,true)
  button('Обновить рейтинг',()=>turn('view',{},contest))
}
function vote(){
  if(state.guest.voted)return toast('Твой голос уже учтён')
  turn('vote',{},()=>toast('Голос учтён ♥'))
}
function wish(){
  sheet('Пожелание · '+state.guest.name)
  if(state.me.sent['wish'+state.guest.code])return info('Ты уже оставила пожелание сегодня.')
  const field=el('textarea')
  field.placeholder='В новом году желаю тебе…'
  field.maxLength=180
  body.append(field)
  button('Оставить под ёлкой',()=>turn('wish',{value:field.value},()=>{closeSheet();toast('Письмо доставлено!')}),'primary')
}
function inbox(){
  turn('read',{},()=>{
    sheet('Новогодняя почта')
    if(state.me.letter)button('💖  Письмо для Леры',letter,'primary')
    if(!state.me.mail.length)info('Здесь будут пожелания и подарки от друзей.')
    for(const m of state.me.mail){
      const b=button('',()=>visit(m.from))
      b.append(el('div',m.name+' · '+m.day.slice(5).split('-').reverse().join('.')),el('p',m.text||'🎁 '+toys[m.item][0]),el('small','В гости →'))
    }
  })
}
for(let n=0;n<28;n++){
  const flake=el('i')
  const size=1+Math.random()*3
  Object.assign(flake.style,{left:Math.random()*100+'%',height:size+'px',width:size+'px',opacity:.25+Math.random()*.6,
    animationDuration:8+Math.random()*12+'s',animationDelay:-Math.random()*20+'s'})
  $('#snow').append(flake)
}
tg?.ready()
tg?.expand()
if(tg?.isVersionAtLeast('6.1'))tg.setHeaderColor('#161b43')
if(tg?.isVersionAtLeast('7.7'))tg.disableVerticalSwipes()
async function startGame(){
  $('#sub').textContent='Подключаемся…'
  try{
    if(await connectGame())await turn('view',{first:true,code:new URLSearchParams(location.search).get('visit')||''})
  }catch{
    $('#sub').textContent='Нет связи с сервером'
    sheet('Ёлочка пока недоступна')
    info('Если сервер перезапустился, зайди через «Играть» в меню бота или отправь /start.')
    button('Попробовать снова',()=>{closeSheet();startGame()},'primary')
    button('Вернуться в Telegram',()=>tg?.close())
  }
}
startGame()

