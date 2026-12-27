'use strict'
const labGroups=[
 {title:'Строение и связь',tone:'109 170 255',keys:[],lessons:[
  ['h2','Связь в H₂'],['geometry','Геометрия молекул'],['atom','Орбитали'],['hybrid','Гибридизация'],['atlas?explore=1','Разбор молекул']]},
 {title:'Растворы',tone:'255 133 76',keys:['acids','titrate','graph','vessel','virtual'],lessons:[['salt','Растворение NaCl']]},
 {title:'Равновесия и константы',tone:'246 107 108',keys:['bank','mine','system','constants']},
 {title:'Осадки и комплексы',tone:'176 146 255',keys:['solid','carbon','complexes'],lessons:[['complex','Аквакомплекс']]},
 {title:'Состав веществ',tone:'245 192 101',keys:['formula','passport','units']},
 {title:'Реакции и энергия',tone:'94 216 192',keys:['balance','network','thermo'],lessons:[['cell','Электрохимия'],['rate','Кинетика']]}
]
function lessonLinks(group){
 return (group.lessons||[]).map(([key,label])=>'<a class="lessonLink" href="./#'+key+'">3D · '+label+'</a>').join('')
}
function renderLabHome(){
 const names={system:'Решить систему',bank:'Найти равновесие',mine:'Мои реакции',constants:'Константы aq-1',formula:'Разобрать формулу',balance:'Уравнять реакцию',acids:'Рассчитать pH',virtual:'Смешать растворы',units:'Перевести единицы'}
 const hints={acids:'кислота основание буфер',titrate:'титрование',formula:'масса состав',solid:'осадок растворимость',balance:'баланс коэффициенты',cell:'эдс',thermo:'энтальпия гиббс'}
 const tasks=[]
 $('#labTiles').innerHTML=labGroups.map(g=>{
  const items=g.keys.map(k=>[k,names[k]||pages[k][0]])
  if(g.keys.includes('complexes'))items.push(['system?example=nickel','3D · Ступени с NH₃'],['system?example=chelate','3D · Хелаты никеля'],['system?example=competition','Конкуренция лигандов'])
  for(const [id,label] of items)tasks.push(['#'+id,label,[label,pages[id]?.[0],g.title,hints[id]].join(' ')])
  for(const [id,label] of g.lessons||[])tasks.push(['./#'+id,label,[label,g.title,hints[id]].join(' ')])
  const href=items.length?'#'+items[0][0]:'./#geometry'
  return '<div class="portal" style="--tone:'+g.tone+'"><a href="'+href+'"><div class="illustration"><canvas width="840" height="400" aria-hidden="true"></canvas></div><h2>'+g.title+'</h2></a><div class="shortcuts">'+items.map(([k,label])=>'<a href="#'+k+'">'+label+'</a>').join('')+lessonLinks(g)+'</div></div>'
 }).join('')
 document.querySelectorAll('#labTiles canvas').forEach((el,i)=>window.orbitaArt(el,8+i))
 const input=$('#taskSearch'),results=$('#taskResults')
 let records,failed=false
 function search(){
  const raw=input.value.trim(),q=searchable(raw),url=encodeURIComponent(raw)
  results.replaceChildren()
  function link(href,label){
   const a=document.createElement('a')
   a.href=href;a.textContent=label;results.append(a)
  }
  if(!q){
   link('#bank',records?'Банк равновесий · '+records.length.toLocaleString('ru-RU')+' записей PHREEQC':failed?'Справочник недоступен · повторить в банке':'Открыть банк равновесий')
   link('#mine','Мои реакции')
   return
  }
  for(const [href,label,key] of tasks)if(searchable(key).includes(q))link(href,label)
  if(records){
   const hits=records.filter(r=>bankMatch(r,q))
   if(hits.length){
    link('#bank?q='+url,'Все совпадения · '+hits.length)
    for(const r of hits.slice(0,4))link('#bank?q='+encodeURIComponent(r.eq)+'&file='+encodeURIComponent(r.file),[r.phase,r.eq,r.file].filter(Boolean).join(' · '))
   }else results.append('В банке равновесий совпадений нет.')
  }else link('#bank?q='+url,failed?'Повторить поиск в банке':'Поиск в банке…')
  try{Chem.formula(raw);link('#formula?f='+url,'Разобрать формулу '+raw)}catch{}
 }
 input.oninput=search
 input.onkeydown=e=>{if(e.key==='Enter')results.querySelector('a')?.click()}
 search()
 readBank().then(data=>{records=data;search()}).catch(()=>{failed=true;search()})
}
