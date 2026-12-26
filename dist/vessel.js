'use strict'
const reagents={
 HCl:{cl:1},NaOH:{na:1},NaCl:{na:1,cl:1},CaCl2:{ca:1,cl:2},'Ca(OH)2':{ca:1},
 CH3COOH:{acetate:1},CH3COONa:{na:1,acetate:1},NH3:{nitrogen:1},NH4Cl:{nitrogen:1,cl:1},
 H3PO4:{phosphate:1},NaH2PO4:{na:1,phosphate:1},Na2HPO4:{na:2,phosphate:1},
 CO2:{carbon:1},NaHCO3:{na:1,carbon:1},Na2CO3:{na:2,carbon:1}
}
const number=(x,min=0,max=1)=>assertRange(typeof x==='string'&&x.trim()?Number(x.replace(',','.')):NaN,min,max)
function composition(actions){
 let water=0
 const totals={}
 if(!Array.isArray(actions)||actions.length>100)throw Error('До 100 добавлений.')
 for(const {f,n,w} of actions){
  water+=assertRange(w,0,1000)
  assertRange(n,0,1000)
  if(f==='H2O')continue
  if(!Object.hasOwn(reagents,f))throw Error('Неизвестный реагент.')
  for(const [key,factor] of Object.entries(reagents[f]))totals[key]=(totals[key]||0)+factor*n
 }
 if(!water)throw Error('Добавь воду.')
 return {water,input:Object.fromEntries(Object.entries(totals).map(([k,v])=>[k,v/water]))}
}
let actions=[{f:'H2O',n:0,w:.1}],activeWorker,lastExperiment
function runBatch(cases,show){
 lastExperiment=null
 activeWorker?.terminate()
 const w=activeWorker=new Worker('aq-worker.js?v=049d498f60a4')
 const target=$('article')
 target.textContent='Расчёт…'
 function finish({error,results}){
  w.terminate()
  if(w!==activeWorker||!target.isConnected)return
  if(error){target.textContent=error;return}
  try{show(results,target);lastExperiment={cases,results}}catch(e){target.textContent=e.message}
 }
 w.onmessage=e=>finish(e.data)
 w.onerror=()=>finish({error:'Не удалось запустить расчёт. Проверь доступ к модулям лаборатории.'})
 w.postMessage(cases)
}
function report(r){
 return '<small>25 °C · '+version+'</small><h2>pH '+num(r.ph,7)+'</h2><p>Ионная сила '+num(r.strength)+' моль/кг. '+(r.adjustment?'Внешнее регулирование '+num(Math.abs(r.adjustment))+' моль/кг '+(r.adjustment>0?'NaOH':'HCl')+'.':'')+'</p>'+
 table(['Частица','моль/кг','γ','Активность'],r.ions.filter(i=>i.m>0).map(i=>[i.name,num(i.m),num(i.a/i.m),num(i.a)]))+
 '<p>Зарядовая невязка '+num(Math.abs(r.charge)/r.total)+' · материальная '+num(r.residual)+' · итераций '+r.iteration+'.</p><p>Только растворённые формы по модели. Активность воды 1. Без ионных пар и проверки осаждения, если не указано иное.</p><a href="#constants">Константы и источники →</a>'
}
const modelField=()=>field('model','Активности','Дэвис',models)
pages.vessel=['Растворы',()=>{
 $('#surface').innerHTML='<section><h2>Сосуд</h2><form>'+field('f','Вещество','NaCl',['H2O',...Object.keys(reagents)])+field('method','Добавить','Навеска',['Навеска','Раствор'])+field('size','Масса, г или объём раствора, мл','0.05844')+field('C','Молярность раствора, моль/л','0.1')+'<button>Добавить</button></form><div class="line"><button id="undo">Отменить</button><button id="clear">Очистить</button></div>'+modelField()+'<div id="doses"></div><p>Модель разбавленного раствора. Для порции 1 мл принято 1 г растворителя. Вода вводится в граммах. Навеска считается полностью растворённой.</p></section><article aria-live="polite"></article>'
 function update(){
  lastExperiment=null
  activeWorker?.terminate()
  $('#doses').innerHTML=table(['Добавлено','ммоль','Вода, г'],actions.map(a=>[a.f,num(1000*a.n),num(a.w*1000)]))
  try{
   const {water,input}=composition(actions)
   input.model=$('[name=model]').value
   runBatch([input],([r],out)=>out.innerHTML='<p>Вода '+num(water*1000)+' г · '+input.model+'</p>'+report(r))
  }catch(e){activeWorker?.terminate();lastExperiment=null;$('article').textContent=e.message}
 }
 $('form').onsubmit=e=>{
  e.preventDefault()
  try{
   const v=Object.fromEntries(new FormData(e.target)),size=number(v.size,1e-10,10000),stock=v.method==='Раствор'
   const n=v.f==='H2O'?0:stock?number(v.C)*size/1000:size/Chem.formula(v.f).mass
   if(actions.length>=100)throw Error('До 100 добавлений.')
   actions.push({f:v.f,n,w:v.f==='H2O'||stock?size/1000:0});update()
  }catch(e){activeWorker?.terminate();lastExperiment=null;$('article').textContent=e.message}
 }
 $('#undo').onclick=()=>{actions.pop();update()}
 $('#clear').onclick=()=>{actions=[];update()}
 $('[name=model]').onchange=update;update()
}]
