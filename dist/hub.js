'use strict'
const labGroups=[
 {title:'Практикум',art:0,tone:'109 170 255',keys:[],lessons:[
  ['h2','Связь в H₂'],['geometry','Геометрия молекул'],['atom','Орбитали'],['hybrid','Гибридизация'],['salt','Растворение NaCl'],
  ['complex','Аквакомплекс'],['cell','Элемент Даниэля'],['rate','Кинетика']]},
 {title:'Растворы',art:1,tone:'255 133 76',keys:['virtual','vessel','acids','titrate','graph']},
 {title:'Равновесия и константы',art:7,tone:'246 107 108',keys:['bank','mine','system','constants']},
 {title:'Осадки и комплексы',art:4,tone:'176 146 255',keys:['solid','carbon','complexes']},
 {title:'Состав веществ',art:5,tone:'245 192 101',keys:['formula','passport','units']},
 {title:'Реакции и энергия',art:6,tone:'94 216 192',keys:['balance','network','thermo']}
]
function renderLabHome(){
 const names={system:'Решатель',vessel:'Сосуд',bank:'Банк равновесий',mine:'Мои реакции',constants:'Константы aq-1',formula:'Разбор формулы',balance:'Баланс реакций'}
 $('#labTiles').innerHTML=labGroups.map(g=>{
  const items=g.lessons?.slice()||g.keys.map(k=>[k,names[k]||pages[k][0]])
  if(g.lessons)items.push(['atlas?explore=1','Разбор молекул'])
  const href=id=>(g.lessons?'./#':'#')+id
  return '<div class="portal" style="--tone:'+g.tone+'"><a href="'+href(items[0][0])+'"><div class="illustration"><canvas width="840" height="400" aria-hidden="true"></canvas></div><h2>'+g.title+'</h2></a><div class="shortcuts">'+items.map(([k,label])=>'<a href="'+href(k)+'">'+label+'</a>').join('')+'</div></div>'
 }).join('')
 document.querySelectorAll('#labTiles canvas').forEach((el,i)=>window.orbitaArt(el,8+i))
}
