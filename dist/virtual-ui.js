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
 const mass=items=>Object.entries(items).map(([f,n])=>f+' · '+num(n*Chem.formula(f).mass,6)+' мг').join('<br>')
 return '<div class="glass"><b>Стакан '+(i?'B':'A')+'</b>'+
 '<svg viewBox="0 0 200 176" aria-hidden="true"><rect x="34" y="'+y+'" width="132" height="'+(155-y)+'" fill="#538bc766"/>'+
 '<ellipse cx="100" cy="'+y+'" rx="66" ry="4" fill="#83d3ff"/>'+
 (v.solid?'<path d="M35 152Q56 142 84 148T165 146V154H35Z" fill="#f3f5ff"/>':'')+
 '<g stroke="#c3d6ec" stroke-width="2" fill="none"><path d="M20 13L33 24V144Q33 156 45 156H155Q167 156 167 144V13H174"/>'+ticks+'</g></svg>'+
 '<strong>'+num(v.ml)+' мл</strong><br>pH '+num(v.ph,6)+'<p>'+(mass(v.solids)||'Без осадка')+(v.filter?'<br>На фильтре · '+mass(v.filters):'')+'</p></div>'
}
function virtualReport(history){
 const {pair,action}=history.at(-1),entered={}
 for(const {action:a} of history.slice(1))if(a.op==='add'){
  for(const f of VirtualLab.components(a.f))for(const [e,n] of Object.entries(Species.get(f).atoms)){
   if(!['H','O'].includes(e))entered[e]=(entered[e]||0)+n*a.ml*a.c
  }
 }
 const balance=Object.entries(entered).map(([e,total])=>{
  let recovered=0
  for(const v of pair){
   for(const [f,n] of Object.entries(v.filters))recovered+=(Chem.formula(f).atoms[e]||0)*n
   v.result.particles.forEach((s,j)=>recovered+=(s.atoms[e]||0)*v.result.n[j]*v.ml)
  }
  return [e,num(total,8),num(recovered,8),num(Math.abs(recovered-total),3)]
 })
 const changes=[]
 for(const [i,v] of pair.entries()){
  const old=history.at(-2)?.pair[i].solids||{}
  for(const name of new Set([...Object.keys(v.solids),...Object.keys(old)])){
   const diff=(v.solids[name]||0)-(old[name]||0)
   if(Math.abs(diff)>1e-10)changes.push((i?'B':'A')+' · '+name+' · '+(diff>0?'осаждение':action.op==='filter'?'фильтрация':'растворение')+' · '+num(Math.abs(diff))+' ммоль')
  }
 }
 const spectators=pair.map((v,i)=>v.inert.length?(i?'B':'A')+' · '+v.inert.join(', '):'').filter(Boolean)
 return '<div class="glassPair">'+pair.map(glass).join('')+'</div>'+
 phaseLinks(pair.flatMap(v=>v.result.phases.filter(p=>p.n>0||v.filters[p.id.split('(s)')[0]])))+
 (changes.length?'<p class="outcome">'+changes.join('<br>')+'</p>':'')+
 (spectators.length?'<p>Без реакций в модели · '+esc(spectators.join(' / '))+'</p>':'')+
 (action?'<h3>Ход опыта</h3>'+table(['Шаг','pH A / B','Осадок, ммоль A / B'],history.map(({pair,action},i)=>[
  i?i+'. '+describeStep(action):'Вода',pair.map(v=>num(v.ph)).join(' / '),pair.map(v=>num(v.solid)).join(' / ')])):'')+
 (balance.length?'<details><summary>Баланс элементов · ммоль</summary><p>Оба раствора, осадки и фильтры. H и O исключены из-за обмена с растворителем.</p>'+table(['Элемент','Введено','Найдено','Разница'],balance)+'</details>':'')+
 pair.map((v,i)=>'<details><summary>Стакан '+(i?'B':'A')+' · состав и константы</summary><p>Масса воды '+num(v.ml)+' г. I = '+num(v.result.I)+' моль/кг.</p>'+
 bindingReport(v.result)+
 (v.result.phases.length?table(['Фаза','SI'],v.result.phases.map(p=>[p.id,num(p.si)])):'')+
 table(['Частица','ммоль','lg a'],v.result.particles.map((s,j)=>[s.id,num(v.result.n[j]*v.ml,7),num(v.result.a[j])]))+
 table(['Запись','Реакция','lg K'],v.result.adjusted.map(r=>[r.id,r.eq,num(r.k,8)]))+'</details>').join('')+
 '<details><summary>Условия и границы расчёта</summary><p>25 °C · Дэвис · 1 мл ≈ 1 г воды, объёмы аддитивны. Цвет и слой осадка условны. Переносится прозрачная жидкость, осадок остаётся. Фильтр отделяет твёрдые фазы без потерь жидкости.</p>'+
 '<p>Активность воды и чистых твёрдых фаз равна 1. Рассматриваются AgCl, AgBr, AgI, PbI₂, CaF₂, BaSO₄ и кальцит. Расчёт учитывает только указанные равновесия, без кинетики и газообмена. Отсутствие осадка в расчёте не гарантирует его отсутствие в опыте.</p>'+
 '<a href="https://github.com/usgs-coupled/phreeqc3/blob/'+bankRevision+'/database/minteq.v4.dat" target="_blank" rel="noopener">MINTEQ v4 · исходные константы ↗</a></details>'
}
pages.virtual=['Виртуальная лаборатория',(params,steps)=>{
 const root=$('#surface')
 root.innerHTML='<section><small>25 °C · Дэвис</small><h2>Виртуальная лаборатория</h2>'+
 '<form id="pipette">'+field('cup','Стакан','A',['A','B'])+
 '<label>Раствор<input name="stock" autocomplete="off" list="stockList" placeholder="Формула или состав" value=""></label><datalist id="stockList">'+Object.keys(VirtualLab.stocks).map(f=>'<option value="'+f+'"></option>').join('')+'</datalist>'+
 '<details><summary>Свой электролит</summary><p>Введи в поле раствора формулу и ионы без коэффициентов. Например MgCl2 = Mg^2+ + Cl-. Предполагается полная диссоциация. Реакции доступны только для поддержанных частиц.</p></details>'+
 '<div class="amountGrid">'+field('molar','Молярность, моль/л','0.01')+field('dose','Порция, мл','5')+'</div>'+
 '<div class="line"><button>Добавить</button><button type="button" id="pour">Перенести в B</button><button type="button" id="filterAg">Отфильтровать</button></div></form>'+
 '<div class="line"><button id="backStep">Отменить</button><button id="nextStep">Повторить</button><button id="wash">Сначала</button></div><p role="status" id="virtualStatus"></p>'+
 '<details id="guidedLab"><summary>Опыт с подсказками</summary><p>Растворение хлорида серебра в аммиаке</p><button id="demoStep"></button><a href="#virtual?example=silver">Начать с осадка →</a></details></section><article></article>'
 if(params.get('example')==='silver')$('#guidedLab').open=true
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
  status.textContent=action?describeStep(action)+' · pH '+num(v.ph)+(v.solid?' · осадок '+num(v.solid)+' ммоль':''):'Готово к опыту'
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
   worker=activeWorker=new Worker('system-worker.js?v=35df30030088')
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
 form.oninput=refresh
 form.onchange=refresh
 controls.stock.onfocus=()=>controls.stock.select()
 form.onsubmit=e=>{e.preventDefault();act('add')}
 function act(op){
  try{
   const f=controls.stock.value.trim()
   if(op==='add'&&!f)throw Error('Выбери раствор или укажи его состав.')
   const a={op,at:controls.cup.selectedIndex}
   if(op!=='filter')a.ml=number(controls.dose.value,.01,200)
   if(op==='add'){a.f=f;a.c=f==='H2O'?0:number(controls.molar.value,1e-12,.1)}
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
