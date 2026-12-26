'use strict'
const silverDemo=['AgNO3','NaCl','NH3','HNO3'].map((f,i)=>({at:0,op:'add',f,ml:[5,5,50,51][i],c:i<2?.01:.1}))
function describeStep(a){
 const name=a.at?'B':'A'
 if(a.op==='filter')return name+' · фильтрация'
 if(a.op==='pour')return name+' → '+(a.at?'A':'B')+' · '+num(a.ml)+' мл'
 return name+' + '+num(a.ml)+' мл '+a.f+(a.c?' · '+num(a.c)+' М':'')
}
function glass(v,i){
 const y=154-130*v.ml/200
 const ticks=[1,2,3,4].map(n=>'<path d="M37 '+(154-n*32.5)+'h12"/><text x="54" y="'+(158-n*32.5)+'">'+n*50+'</text>').join('')
 const mg=n=>num(n*Chem.formula('AgCl').mass,6)
 return '<div class="glass"><b>Стакан '+(i?'B':'A')+'</b>'+
 '<svg viewBox="0 0 200 176" aria-hidden="true"><rect x="34" y="'+y+'" width="132" height="'+(155-y)+'" fill="#538bc766"/>'+
 '<ellipse cx="100" cy="'+y+'" rx="66" ry="4" fill="#83d3ff"/>'+
 (v.solid?'<path d="M35 152Q56 142 84 148T165 146V154H35Z" fill="#f3f5ff"/>':'')+
 '<g stroke="#c3d6ec" stroke-width="2" fill="none"><path d="M20 13L33 24V144Q33 156 45 156H155Q167 156 167 144V13H174"/>'+ticks+'</g></svg>'+
 '<strong>'+num(v.ml)+' мл</strong><br>pH '+num(v.ph,6)+'<p>AgCl · '+mg(v.solid)+' мг<br>На фильтре · '+mg(v.filter)+' мг</p></div>'
}
function virtualReport(history){
 const {pair,action}=history.at(-1)
 const balance=['Ag+','Cl-'].map((f,i)=>{
  const entered=history.slice(1).reduce((n,{action:a})=>n+(a.op==='add'&&VirtualLab.stocks[a.f].includes(f)?a.ml*a.c:0),0)
  const recovered=pair.reduce((n,v)=>n+v.filter+v.result.particles.reduce((sum,s,j)=>sum+(s.atoms[i?'Cl':'Ag']||0)*v.result.n[j]*v.ml,0),0)
  return [i?'Cl':'Ag',num(entered,8),num(recovered,8),num(Math.abs(recovered-entered),3)]
 })
 let explanation=''
 if(action){
  const before=history.at(-2).pair[action.at],now=pair[action.at]
  if(action.op==='filter')explanation='Осадок перешёл на фильтр. Растворённое серебро осталось в стакане.'
  else if(action.op==='pour')explanation='В другой стакан перешли только растворённые формы. Оба раствора пересчитаны.'
  else if(now.solid>before.solid+1e-10)explanation=(action.f==='HNO3'&&now.total.NH3?'Кислота протонирует NH₃, доля серебра в амминных комплексах уменьшается. ':'')+'Часть Ag⁺ и Cl⁻ образовала твёрдый AgCl.'
  else if(now.solid<before.solid-1e-10)explanation=(action.f==='NH3'?'Аммиак связывает Ag⁺ в комплексы. ':'')+'Часть AgCl перешла в раствор.'
 }

 return '<div class="glassPair">'+pair.map(glass).join('')+'</div><p class="outcome">'+explanation+'</p>'+
 '<p>Высота жидкости отражает объём. Цвет и слой осадка условны. Показано равновесие после каждого шага, без кинетики.</p>'+
 '<h2>Ход опыта</h2>'+table(['Шаг','pH A / B','AgCl, ммоль A / B'],history.map(({pair,action},i)=>[
  i?i+'. '+describeStep(action):'Вода',pair.map(v=>num(v.ph)).join(' / '),pair.map(v=>num(v.solid)).join(' / ')]))+
 '<details><summary>Баланс Ag и Cl · ммоль</summary><p>Учтены оба раствора, осадки и фильтры.</p>'+table(['Элемент','Введено','Найдено','Разница'],balance)+'</details>'+
 pair.map((v,i)=>'<details><summary>Стакан '+(i?'B':'A')+' · состав и константы</summary><p>Масса воды '+num(v.ml)+' г. I = '+num(v.result.I)+' моль/кг. SI AgCl = '+num(v.result.phases[0]?.si)+'.</p>'+
 table(['Частица','ммоль','lg a'],v.result.particles.map((s,j)=>[s.id,num(v.result.n[j]*v.ml,7),num(v.result.a[j])]))+
 table(['Запись','Реакция','lg K'],v.result.adjusted.map(r=>[r.id,r.eq,num(r.k,8)]))+'</details>').join('')+
 '<p>25 °C · Дэвис · 1 мл ≈ 1 г воды, объёмы аддитивны. Активность воды и чистого AgCl равна 1. Учтены только перечисленные формы. Оксид серебра, летучесть NH₃ и обмен с воздухом исключены.</p>'+
 '<a href="https://github.com/usgs-coupled/phreeqc3/blob/'+bankRevision+'/database/minteq.v4.dat" target="_blank" rel="noopener">MINTEQ v4 · исходные константы ↗</a>'
}
pages.virtual=['Виртуальная лаборатория',(params,steps)=>{
 const root=$('#surface')
 root.innerHTML='<section><small>AgCl · 25 °C</small><h2>Виртуальная лаборатория</h2>'+
 '<p>В каждом стакане по 20 мл воды. Смешай AgNO₃ и NaCl. Что произойдёт с осадком в избытке аммиака и после подкисления?</p>'+
 '<button id="demoStep"></button><form id="pipette">'+field('cup','Стакан','A',['A','B'])+
 field('stock','Раствор','AgNO3',Object.keys(VirtualLab.stocks))+field('molar','Концентрация, моль/л','0.01')+
 field('dose','Объём порции, мл','5')+'<div class="line"><button>Добавить</button><button type="button" id="pour">Перенести в B</button><button type="button" id="filterAg">Отфильтровать</button></div></form>'+
 '<p>Переносится указанная порция прозрачной жидкости. Осадок остаётся. Фильтр отделяет весь AgCl без потерь жидкости.</p>'+
 '<div class="line"><button id="backStep">Отменить</button><button id="nextStep">Повторить</button><button id="wash">Сначала</button></div><p role="status" id="virtualStatus"></p></section><article></article>'
 const view=$('article'),status=$('#virtualStatus'),form=$('#pipette'),controls=form.elements
 const demo=$('#demoStep'),undo=$('#backStep'),redo=$('#nextStep')
 let history=[],future=[],busy=false,bank
 function refresh(){
  for(const el of root.querySelectorAll('section button,form input,form select'))el.disabled=busy
  undo.disabled=busy||history.length<2
  redo.disabled=busy||!future.length
  const next=silverDemo[history.length-1]
  demo.hidden=!next||history.slice(1).some(({action},i)=>Object.keys(silverDemo[i]).some(k=>action[k]!==silverDemo[i][k]))
  if(next)demo.textContent='Шаг '+history.length+' из 4 · '+describeStep(next)
  controls.molar.parentElement.hidden=controls.stock.value==='H2O'
  $('#pour').textContent='Перенести в '+(controls.cup.value==='A'?'B':'A')
 }
 function draw(){
  view.innerHTML=virtualReport(history)
  $('#projectLink').hidden=true
  $('#projectStatus').textContent=''
  const {action,pair}=history.at(-1)
  const v=action&&pair[action.at]
  status.textContent=action?describeStep(action)+' · pH '+num(v.ph)+' · AgCl '+num(v.solid)+' ммоль':'Готово к опыту'
  refresh()
 }
 function compute(worker,v){
  return new Promise((resolve,reject)=>{
   worker.onmessage=({data})=>data.error?reject(Error(data.error)):resolve(data.result)
   worker.onerror=()=>reject(Error('Не удалось запустить решатель.'))
   worker.postMessage(VirtualLab.input(v,bank))
  }).then(r=>VirtualLab.resolve(v,r))
 }
 async function perform(steps,reset=false){
  if(busy)return
  const focused=document.activeElement
  busy=true;refresh()
  status.textContent='Расчёт…'
  if(!history.length)view.textContent='Расчёт…'
  let worker
  try{
   if(!bank)bank=new Map((await readBank()).map(r=>[r.id,r]))
   if(!view.isConnected)return
   worker=activeWorker=new Worker('system-worker.js?v=506d0b7561a9')
   const next=reset?[]:history.slice()
   if(!next.length){
    const pair=VirtualLab.start()
    for(const i of [0,1])pair[i]=await compute(worker,pair[i])
    next.push({pair})
   }
   for(const action of steps){
    if(next.length>50)throw Error('До 50 действий в опыте.')
    const pair=VirtualLab.change(next.at(-1).pair,action)
    for(const i of [0,1])if(i===action.at||action.op==='pour')pair[i]=await compute(worker,pair[i])
    next.push({pair,action})
   }
   history=next;future=[];draw()
  }catch(e){
   status.textContent=e.message
   if(!history.length)view.textContent='Опыт недоступен. Проверь данные и нажми «Сначала».'
  }finally{
   worker?.terminate();busy=false
   if(view.isConnected){
    refresh()
    if(root.contains(focused)&&document.activeElement===document.body)(focused.hidden?undo:focused).focus({preventScroll:true})
   }
  }
 }
 form.onchange=refresh
 form.onsubmit=e=>{e.preventDefault();act('add')}
 function act(op){
  try{
   const f=controls.stock.value
   const a={op,at:controls.cup.selectedIndex}
   if(op!=='filter')a.ml=number(controls.dose.value,.01,200)
   if(op==='add'){a.f=f;a.c=f==='H2O'?0:number(controls.molar.value,.00001,.1)}
   perform([a])
  }catch(e){status.textContent=e.message}
 }
 $('#pour').onclick=()=>act('pour')
 $('#filterAg').onclick=()=>act('filter')
 demo.onclick=()=>perform([silverDemo[history.length-1]])
 undo.onclick=()=>{future.push(history.pop());draw()}
 redo.onclick=()=>{history.push(future.pop());draw()}
 $('#wash').onclick=()=>perform([],true)
 view.steps=()=>{
  if(busy||!history.length)throw Error('Дождись завершения расчёта.')
  return history.slice(1).map(row=>row.action)
 }
 perform(steps??(params.get('example')==='silver'?silverDemo.slice(0,2):[]),true)
}]
