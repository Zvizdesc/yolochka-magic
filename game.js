'use strict'
const toys = [
  ['Клюква', '#ef3445'], ['Мёд', '#ffb522'], ['Льдинка', '#4ebdfc'],
  ['Зефир', '#ff8cb5'], ['Мята', '#37d9a8'], ['Слива', '#aa72ff'],
  ['Бантик', '🎀'], ['Колокольчик', '🔔'], ['Пряник', '🍪'],
  ['Луна', '🌙'], ['Мишка', '🧸'], ['Алмаз', '💎'], ['Сердечко', '💖']
]
const spots = [
  [49,26],[42,34],[58,35],[35,43],[50,44],[65,43],
  [27,52],[42,53],[58,54],[73,52],[20,62],[35,63],[50,64],
  [65,63],[80,62],[14,72],[29,74],[43,73],[57,74],[71,73],[86,72]
]
const rarity = i => i===12?'Только для Леры':i>=9?'Легендарная':i>=6?'Редкая':'Обычная'
const dayKey = () => new Date(Date.now()+10800000).toISOString().slice(0,10)
function addPlayer(db,id,name,code) {
  db[id] = {
    name, code, tree:[1,0,2,3,7,0,1,2,0,1,3,0,1,4,0,2,1,3,0,1,2],
    bag:[2,2,2,2,2,2,1,1,1,0,0,0,0], top:0, lights:0,
    votes:[], mail:[], friends:[], public:false, sent:{}, seen:[], rev:0
  }
  return db[id]
}
function resetDay(p) {
  if (p.day !== dayKey()) {
    p.day=dayKey()
    p.opened=[]
    p.sent={}
  }
}
function findTree(db,code) {
  return Object.values(db).find(p=>p.code===code)
}
function play(db,me,request) {
  const {act,code,item,slot,value,nonce,rev} = request
  const guest = findTree(db,code)
  const check=(ok,message='Обнови ёлку и попробуй ещё раз')=>{ if (!ok) throw Error(message) }
  resetDay(me)
  if (act==='view') return {}
  if (act==='visit') {
    check(guest,'Ёлка не найдена')
    if (guest!==me && !me.friends.includes(code)) me.friends.unshift(code)
    return {}
  }
  check(typeof nonce==='string' && nonce.length<=48)
  if (me.seen.includes(nonce)) return {}
  check(rev===me.rev,'Ёлка изменилась. Открой её заново')
  const valid=(n,max)=>Number.isInteger(n) && n>=0 && n<max
  let prize
  switch(act) {
    case 'open': {
      check(valid(slot,3) && !me.opened.includes(slot),'Подарок уже открыт')
      me.opened.push(slot)
      const roll=Math.random()
      prize=roll<.10?9+Math.floor(Math.random()*3):roll<.40?6+Math.floor(Math.random()*3):Math.floor(Math.random()*6)
      me.bag[prize]++
      break
    }
    case 'wear': {
      check(valid(slot,spots.length) && (item===-1 || (valid(item,toys.length) && me.bag[item]>0)))
      const old=me.tree[slot]
      if(old!==-1) me.bag[old]++
      if(item!==-1) me.bag[item]--
      me.tree[slot]=item
      break
    }
    case 'top': case 'lights':
      check(valid(value,4))
      me[act]=value
      break
    case 'join': me.public=!me.public; break
    case 'vote':
      check(guest && guest!==me && guest.public,'Эта ёлка вне конкурса')
      if (!guest.votes.includes(me.code)) guest.votes.push(me.code)
      break
    case 'read': me.mail.forEach(m=>m.read=true); break
    case 'gift': case 'wish': {
      check(guest && guest!==me)
      const key=act+code
      check(!me.sent[key],'На сегодня всё. Загляни завтра!')
      const entry={from:me.code, day:me.day}
      if (act==='gift') {
        check(valid(item,12) && me.bag[item]>0,'Выбери игрушку из коробки')
        me.bag[item]--
        guest.bag[item]++
        entry.item=item
      } else {
        check(typeof value==='string' && value.trim() && value.length<=180,'Напиши до 180 символов')
        entry.text=value.trim()
      }
      guest.mail.unshift(entry)
      guest.mail.length=Math.min(guest.mail.length,80)
      me.sent[key]=true
      break
    }
    default: throw Error('Неизвестный ход')
  }
  me.rev++
  me.seen=[nonce,...me.seen.slice(0,39)]
  return {prize}
}
function snapshot(db,p,code,letter) {
  resetDay(p)
  const summary=q=>({code:q.code,name:q.name,score:q.votes.length,public:q.public,voted:q.votes.includes(p.code)})
  const detail=q=>({...summary(q),tree:q.tree,lights:q.lights,top:q.top})
  const guest=findTree(db,code)
  return {
    me:{...detail(p),bag:p.bag,rev:p.rev,opened:p.opened,sent:p.sent,
      mail:p.mail.map(m=>({...m,name:findTree(db,m.from)?.name || 'Гость'})),
      letter:p.special?letter:undefined},
    friends:p.friends.map(c=>findTree(db,c)).filter(Boolean).map(summary),
    board:Object.values(db).filter(q=>q.public).map(summary).sort((a,b)=>b.score-a.score),
    guest:guest && guest!==p ? detail(guest):null
  }
}
if (typeof module!=='undefined') module.exports={play,addPlayer,snapshot,resetDay}

