'use strict'
const goods=[
 ['Ель лесная',220,'#299466',1],['Голубая ель',740,'#4298ae',1.14],['Пихта снежная',1280,'#548479',1.24],
 ['Рубиновый шар',27,'#ed384b'],['Мандарин',32,'#ff912a'],['Бирюзовый шар',35,'#38daca'],['Слива',32,'#bb77de'],['Звезда',60,'#ffda46'],['Леденец',48,'#ff5362'],['Бант',42,'#e13a62'],
 ['Свечи',135,['#ffce58']],['Карнавал',215,['#ff5b50','#46ffac','#61bfff','#ffbd42']],['Иней',170,['#a0faff','#daefff']]
]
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
  check(index(id,goods.length)&&p.money>=goods[id][1]&&(!(id<3||id>=10)||!p.owned[id]))
  p.money-=goods[id][1]
  p.owned[id]++
  break
 case 'tree':
  check(id===-1||index(id,3)&&p.owned[id])
  p.tree=id
  break
 case 'city':check(!p.place&&index(id,cities.length));p.city=id;break
 case 'lights':check(id===-1||index(id,goods.length)&&id>=10&&p.owned[id]);p.lights=id;break
 case 'move':
  check(validPoint())
  p.x=clamp(x,30,370);p.y=clamp(y,421,488)
  break
 case 'hang':
  check(index(id,10)&&id>=3&&p.owned[id]&&p.tree>=0)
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
