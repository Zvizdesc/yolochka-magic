'use strict'
let match=null
const eyesKey='eyes-'+(window.Telegram?.WebApp?.initDataUnsafe?.user?.id||'local')
function disputes(){
 sheet('Поспорить')
 btn('Поспорить в гляделки',()=>openEyes(localStorage.getItem(eyesKey)||'',false))
 btn('В город',street)
}
function release(m){
 clearTimeout(m.timer);cancelAnimationFrame(m.frame)
 m.stream?.getTracks().forEach(t=>t.stop())
 m.video?.pause()
 m.detector?.close()
 m.stream=m.detector=m.video=null
}
function exitEyes(){
 const m=match
 if(!m)return
 match=null
 dialog.classList.remove('eyes')
 release(m)
 if(m.id&&m.joined&&!m.done){
  sendEyes(m,'leave').catch(()=>{}).finally(()=>sync())
 }
 if(m.joined||m.done)localStorage.removeItem(eyesKey)
}
async function sendEyes(m,op,extra={}){
 if(!origin)await connect()
 const before=Date.now()
 const response=await fetch(origin+'/play',{method:'POST',redirect:'error',headers:{'Content-Type':'text/plain'},
  signal:AbortSignal.timeout(6500),body:JSON.stringify({auth:tg.initData,duel:{id:m.id,op,...extra}})})
 const d=await response.json()
 if(!response.ok||!d.id)throw Error(d.error||'Обнови игру')
 const delay=Date.now()-before
 if(!m.delay||delay<m.delay){
  m.delay=delay
  m.offset=d.now-before-delay/2
 }
 return d
}
function openEyes(id='',incoming=true){
 if(!flat.place)return
 sheet('Гляделки')
 if(demo)return info('Вызов другу доступен в Telegram.')
 if(data.pending.length){sync();return info('Дождись сохранения игры и открой спор ещё раз.')}
 sound.scene('eyes')
 dialog.classList.add('eyes')
 const m=match={id,joined:false,offset:0}
 const art=el('div','',body,'gaze')
 el('i','',art);el('i','',art)
 const title=el('h3','Готовим встречу…')
 const note=el('p','')
 const panel=el('div','',body,'stakes')
 const error=el('small','')
 function view(key,text,description){
  title.textContent=text;note.textContent=description
  if(m.view===key)return false
  m.view=key;panel.replaceChildren()
  return true
 }
 function action(label,op,extra={},primary=false){
  return btn(label,()=>run(op,extra),primary,panel)
 }
 function show(d){
  m.state=d;m.joined=d.joined;m.id=d.id
  if(d.joined)localStorage.setItem(eyesKey,d.id)
  if(d.end){
   m.done=true;release(m);art.classList.remove('warn','live')
   localStorage.removeItem(eyesKey)
   const won=d.result==='win',lost=d.result==='loss'
   art.classList.add(d.result)
   const why={cancel:'Спор отменён',expired:'Время приглашения истекло',money:'Не хватает игровых рублей',time:'90 секунд без моргания',tie:'Почти одновременно!',offline:'Связь прервалась',face:won?'Соперник вышел из кадра':'Лицо пропало из кадра',left:won?'Соперник вышел из игры':'Вы вышли из игры',blink:won?'Соперник моргнул раньше':'Вы моргнули раньше'}
   view('end',won?'Вы выиграли!':lost?'Вы проиграли':d.start?'Ничья':'Спор завершён',why[d.reason]+'\n'+(won?'+'+rubles(d.amount):lost?'−'+rubles(d.amount):d.start?'Ставки возвращены':'Деньги не списаны')+' · Баланс '+rubles(d.money))
   if(won||lost)sound.play(d.result,.52)
   flat.money=d.money;save();render();sync()
   btn('В город',street,true,panel)
  }else if(!d.joined){
   if(view('join',d.other+' вызывает тебя','Кто моргнёт первым, проиграет. Ставку выберете вместе.')){
    action('Принять вызов','join',{},true);btn('Отказаться',close,false,panel)
   }
  }else if(!d.other){
   if(view('invite','Кто кого переглядит?','Первый друг, принявший вызов, станет соперником. Ссылка действует 10 минут.')){
    const link='https://t.me/YolochkaMagicBot?start=eyes_'+d.id
    btn('Отправить вызов',()=>tg.openTelegramLink('https://t.me/share/url?url='+encodeURIComponent(link)+'&text='+encodeURIComponent('Сыграем в гляделки? Кто первый моргнёт, тот проиграл!')),true,panel)
    btn('Скопировать ссылку',async()=>{try{await navigator.clipboard.writeText(link);say('Ссылка скопирована')}catch{note.textContent=link}},false,panel)
   }
  }else if(d.start){
   if(!m.video&&!m.out&&Date.now()+m.offset>=d.start){m.out={reason:'face',time:Date.now()+m.offset}}
   if(m.view!=='running'&&view('running','Смотри в камеру','Банк '+rubles(d.amount*2)))art.classList.add('live')
   if(m.out||d.out)title.textContent='Сверяем время…'
   if(flat.money!==d.money){flat.money=d.money;save();render()}
  }else if(m.video&&d.mine===d.theirs&&m.amount===d.mine){
   if(m.view!=='ready')view('ready','Посмотри в камеру','Проверяем положение глаз…')
  }else{
   if(m.stream&&(d.mine!==d.theirs||m.amount!==d.mine)){release(m);m.calibrated=false}
   const agreed=d.mine&&d.mine===d.theirs
   if(view('bets'+d.mine+'-'+!!agreed,'Против тебя · '+d.other,'Баланс '+rubles(d.money)+'\nТвоя ставка: '+(d.mine?rubles(d.mine):'—')+' · Соперник: '+(d.theirs?rubles(d.theirs):'—'))){
    const row=el('div','',panel,'betrow')
    const input=el('input','',row)
    input.type='number';input.inputMode='numeric';input.min=1;input.max=d.money;input.value=d.mine||d.theirs||Math.min(10,d.money)
    input.setAttribute('aria-label','Ставка в игровых рублях')
    btn('Поставить ₽',()=>run('bet',{amount:Number(input.value)}),false,row)
    if(agreed){
     el('p','Оба ставят по '+rubles(d.mine)+'. Камера работает только на телефоне. Видео не отправляется. После старта выход или потеря лица на 2 секунды — проигрыш.',panel)
     btn('Включить камеру и играть',async e=>{
      e.currentTarget.disabled=true
      m.amount=d.mine;error.textContent='Загружаем проверку глаз…'
      try{
       await camera(m)
       if(match!==m||m.done||!m.video)return
       error.textContent=''
       watch(m,title,note,art,run)
      }catch{
       release(m);m.view='';if(match===m&&!m.done){show(m.state);error.textContent='Не удалось запустить камеру. Проверь доступ, интернет и обновление Telegram.'}
      }
     },true,panel)
    }else el('p','Укажите одинаковые ставки в игровых рублях.',panel)
   }
  }
 }
 async function run(op='poll',extra={}){
  if(match!==m||m.done)return
  if(m.busy){if(op!=='poll')m.next=[op,extra];return}
  clearTimeout(m.timer);m.busy=true
  if(m.out&&m.state?.start&&!m.state.out){op='out';extra=m.out}
  else if(op==='poll'&&m.calibrated&&!m.state?.start){op='ready';extra={amount:m.amount}}
  try{
   const d=await sendEyes(m,op,extra)
   if(match!==m){if(d.joined&&!d.end)sendEyes({...m,id:d.id},'leave').catch(()=>{});return}
   if(m.network||op==='bet'){error.textContent='';m.network=false}
   show(d)
  }catch(e){
   if(match!==m)return
   error.textContent=/^[А-ЯЁ]/.test(e.message)?e.message:'Нет связи с сервером игры'
   m.network=true
   if(!m.joined){
    if(!incoming)localStorage.removeItem(eyesKey)
    view('fail','Вызов недоступен','Вернись в город и создай новый спор.')
    btn('В город',street,false,panel);return
   }
  }finally{m.busy=false}
  if(match!==m||m.done||!m.joined)return
  if(m.next){const next=m.next;m.next=null;return run(...next)}
  m.timer=setTimeout(run,m.state?.start?420:m.video?700:1300)
 }
 run(id?'peek':'create')
}
async function camera(m){
 const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:480},height:{ideal:360}},audio:false})
 if(match!==m||m.done||m.state.mine!==m.state.theirs||m.amount!==m.state.mine){stream.getTracks().forEach(t=>t.stop());return}
 m.stream=stream
 const video=document.createElement('video')
 video.muted=true;video.playsInline=true;video.srcObject=stream
 await video.play()
 const {FilesetResolver,FaceLandmarker}=await import('./vision/vision_bundle.mjs')
 const files=await FilesetResolver.forVisionTasks(new URL('./vision/wasm',location.href).href)
 const detector=await FaceLandmarker.createFromOptions(files,{baseOptions:{modelAssetPath:'./vision/face.task'},runningMode:'VIDEO',numFaces:1,outputFaceBlendshapes:true})
 if(match!==m||m.done||!m.stream){detector.close();return}
 m.video=video;m.detector=detector
}
function watch(m,title,note,art,run){
 let last=-1,seen=Date.now(),openSince=0
 function frame(t){
  if(!m.video||match!==m||m.done||m.out)return
  m.frame=requestAnimationFrame(frame)
  const now=Date.now(),start=m.state?.start,elapsed=now+m.offset-start
  const playing=elapsed>=0
  let blink=false,open=false
  if(last!==m.video.currentTime&&m.video.readyState>=2){
   last=m.video.currentTime
   let scores
   try{scores=m.detector.detectForVideo(m.video,t).faceBlendshapes[0]?.categories}catch{}
   if(scores){
    const left=scores.find(s=>s.categoryName==='eyeBlinkLeft')?.score
    const right=scores.find(s=>s.categoryName==='eyeBlinkRight')?.score
    blink=Math.min(left,right)>.42&&(left+right)>.99
    open=Math.max(left,right)<.32
    if(Number.isFinite(left+right))seen=now
   }
   if(!start){
    openSince=open?openSince||now:0
    m.calibrated=!!openSince&&now-openSince>650
   }
  }
  if(now-seen>350)m.calibrated=false
  art.classList.toggle('warn',now-seen>350)
  if(!start){
   title.textContent=m.calibrated?'Ждём соперника':'Посмотри в камеру'
   note.textContent=m.calibrated?'Глаза видны. Держи телефон ровно.':'Держи глаза открытыми при хорошем свете.'
  }else if(!playing){
   title.textContent='Приготовься · '+Math.ceil(-elapsed/1000)
   note.textContent='Смотри в камеру'
   seen=Math.max(seen,now-100)
  }else{
   title.textContent=now-seen>350?'Вернись в кадр!':'Не моргай!'
   note.textContent=(elapsed/1000).toFixed(1)+' с · Банк '+rubles(m.state.amount*2)
   if(blink||now-seen>2000){
    m.out={reason:blink?'blink':'face',time:now+m.offset}
    title.textContent='Сверяем время…'
    release(m);run()
   }
  }
 }
 m.frame=requestAnimationFrame(frame)
}
function eyesHidden(){
 if(match?.stream&&!match.done)close()
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)eyesHidden()})
window.addEventListener('pagehide',eyesHidden)
window.Telegram?.WebApp?.onEvent?.('deactivated',eyesHidden)

