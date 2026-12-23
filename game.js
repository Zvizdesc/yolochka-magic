'use strict'
// IDs belong to saved inventories. Add new IDs, never reuse or remove old ones.
// Optional sale fields: starts, ends (ISO date-times with timezone, end exclusive), season (shelf label).
const catalog=[
 {id:0,type:'tree',name:'Ель лесная',price:220,color:'#299466',size:1},
 {id:1,type:'tree',name:'Голубая ель',price:740,color:'#4298ae',size:1.14,model:'blue'},
 {id:2,type:'tree',name:'Пихта снежная',price:1280,color:'#548479',size:1.24,model:'snow'},
 {id:3,type:'toy',name:'Рубиновый шар',price:27,color:'#ed384b'},
 {id:4,type:'toy',name:'Мандарин',price:32,color:'#ff912a'},
 {id:5,type:'toy',name:'Бирюзовый шар',price:35,color:'#38daca'},
 {id:6,type:'toy',name:'Слива',price:32,color:'#bb77de'},
 {id:7,type:'toy',name:'Звезда',price:60,color:'#ffda46',model:'star'},
 {id:8,type:'toy',name:'Леденец',price:48,color:'#ff5362',model:'candy'},
 {id:9,type:'toy',name:'Бант',price:42,color:'#e13a62',model:'bow'},
 {id:10,type:'lights',name:'Свечи',price:135,color:['#ffce58']},
 {id:11,type:'lights',name:'Карнавал',price:215,color:['#ff5b50','#46ffac','#61bfff','#ffbd42']},
 {id:12,type:'lights',name:'Иней',price:170,color:['#a0faff','#daefff']}
]
const goods=[]
for(const item of catalog){
 if(goods[item.id])throw Error('Повторяется номер товара')
 goods[item.id]=item
}
function onSale(item,now=Date.now()){
 return !!item&&(!item.starts||Date.parse(item.starts)<=now)&&(!item.ends||now<Date.parse(item.ends))
}
function rubles(value){return value.toLocaleString('ru-RU')+' ₽'}
const cities=[['Москва',55.75,37.61],['Казань',55.79,49.12],['Санкт-Петербург',59.94,30.32],['Екатеринбург',56.84,60.61],['Новосибирск',55.03,82.92],['Владивосток',43.12,131.9],['Иркутск',52.28,104.3],['Сочи',43.59,39.73],['Красноярск',56.01,92.86],['Омск',54.99,73.37],['Самара',53.2,50.14],['Пермь',58,56.26],['Уфа',54.73,55.97],['Тюмень',57.15,65.53],['Калининград',54.71,20.5]]
const newFlat=()=>({money:80,owned:goods.map(()=>0),tree:-1,x:200,y:451,decor:[],lights:-1,best:0,city:0})
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b))
const levels=[
 {name:'Лёгкая',rate:2,speed:.72,warning:1.55},
 {name:'Средняя',rate:2.7,speed:1,warning:1.15},
 {name:'Сложная',rate:3.5,speed:1.28,warning:.88}
]
function wage(ms,level=1){return Math.floor(ms/1000*levels[level].rate)}
function applyMove(p,a){
 const {id,x,y,slot}=a
 function check(ok){if(!ok)throw Error('Действие недоступно')}
 const index=(n,max)=>Number.isInteger(n)&&n>=0&&n<max
 const validPoint=()=>Number.isFinite(x)&&Number.isFinite(y)
 switch(a.type){
 case 'address':{
  check(!p.place)
  const {lat,lon,city,street,house}=a.place
  check(Number.isFinite(lat)&&Math.abs(lat)<=85&&Number.isFinite(lon)&&Math.abs(lon)<=180)
  check([city,street,house].every(t=>typeof t==='string'&&t.trim()&&t.length<=100)&&/\d/.test(house))
  p.place={lat,lon,city,street,house}
  break
 }
 case 'pay':
  check(Number.isInteger(a.ms)&&a.ms>=0&&a.ms<=3600000)
  p.best=Math.max(p.best,a.ms)
  check(a.level===undefined||index(a.level,3))
  p.money+=wage(a.ms,a.level)
  break
 case 'buy':
  check(index(id,goods.length)&&onSale(goods[id])&&p.money>=goods[id].price&&(goods[id].type==='toy'||!p.owned[id]))
  p.money-=goods[id].price
  p.owned[id]=(p.owned[id]||0)+1
  break
 case 'tree':
  check(id===-1||index(id,goods.length)&&goods[id]?.type==='tree'&&p.owned[id])
  p.tree=id
  break
 case 'city':check(!p.place&&index(id,cities.length));p.city=id;break
 case 'lights':check(id===-1||index(id,goods.length)&&goods[id]?.type==='lights'&&p.owned[id]);p.lights=id;break
 case 'move':
  check(validPoint())
  p.x=clamp(x,30,370);p.y=clamp(y,421,488)
  break
 case 'hang':
  check(index(id,goods.length)&&goods[id]?.type==='toy'&&p.owned[id]&&p.tree>=0)
  p.owned[id]--
  p.decor.push({id,x:0,y:-140})
  break
 case 'drag':{
  check(index(slot,p.decor.length)&&validPoint())
  const item=p.decor[slot]
  item.y=clamp(y,-261,-29)
  const width=15+(261+item.y)*.39
  item.x=clamp(x,-width,width)
  break
 }
 case 'remove':
  check(index(slot,p.decor.length))
  p.owned[p.decor.splice(slot,1)[0].id]++
  break
 default:throw Error('Неизвестный ход')
 }
}
if(typeof module!=='undefined')module.exports={newFlat,applyMove}
