'use strict'
// Extensive inventories in mmol. The dilute model uses 1 g water per ml.
const VirtualLab=(()=>{
 const stocks={AgNO3:['Ag+','NO3-'],NaCl:['Na+','Cl-'],NH3:['NH3'],HNO3:['H+','NO3-'],H2O:[]}
 const empty=()=>({ml:20,solid:0,filter:0,total:{}})
 const start=()=>[empty(),empty()]
 function validate(a){
  if(!a||![0,1].includes(a.at)||!['add','pour','filter'].includes(a.op))throw Error('Проверь действие и стакан.')
  if(a.op!=='filter'&&!(Number.isFinite(a.ml)&&a.ml>=.01&&a.ml<=200))throw Error('Объём от 0,01 до 200 мл.')
  if(a.op==='add'&&(!Object.hasOwn(stocks,a.f)||typeof a.f!=='string'||!Number.isFinite(a.c)||
   (a.f==='H2O'?a.c!==0:a.c<.00001||a.c>.1)))throw Error('Выбери раствор от 0,00001 до 0,1 моль/л.')
 }
 function change(state,a){
  validate(a)
  const next=state.map(v=>({...v,total:{...v.total}}))
  const src=next[a.at],dst=next[1-a.at]
  if(a.op==='add'){
   src.ml+=a.ml
   for(const f of stocks[a.f])src.total[f]=(src.total[f]||0)+a.ml*a.c
  }else if(a.op==='pour'){
   if(src.ml-a.ml<.01-1e-10)throw Error('Оставь в стакане хотя бы 0,01 мл.')
   for(const [f,n] of Object.entries(src.total)){
    const fluid=n-(['Ag+','Cl-'].includes(f)?src.solid:0)
    const portion=Math.max(0,fluid)*a.ml/src.ml
    src.total[f]-=portion
    if(portion)dst.total[f]=(dst.total[f]||0)+portion
   }
   src.ml-=a.ml
   dst.ml+=a.ml
  }else{
   if(!src.solid)throw Error('В этом стакане нет осадка.')
   for(const f of ['Ag+','Cl-'])src.total[f]=Math.max(0,src.total[f]-src.solid)
   src.filter+=src.solid
  }
  if(next.some(v=>v.ml>200+1e-10))throw Error('Вместимость стакана 200 мл.')
  return next
 }
 function input(v,bank){
  const silver=v.total['Ag+'],chloride=v.total['Cl-'],ammonia=v.total.NH3
  const lines=[534]
  if(ammonia)lines.push(3416)
  if(ammonia&&silver)lines.push(3424,3432)
  if(silver&&chloride)lines.push(2094,2102,2110,2118,11412)
  const reactions=lines.map(i=>Reactions.parse(bank.get('minteq.v4:'+i)))
  const feed={},spectators=[]
  for(const [f,n] of Object.entries(v.total)){
   if(!n)continue
   const s=Species.get(f)
   feed[s.id]=n/v.ml
   if(!reactions.some(r=>r.parts.some(p=>p.s.id===s.id)))spectators.push(s)
  }
  return {reactions,feed,options:{model:'davies',spectators}}
 }
 function resolve(v,r){
  const solid=(r.phases[0]?.n||0)*v.ml
  if(solid>Math.min(v.total['Ag+']||0,v.total['Cl-']||0)+1e-10)throw Error('Нарушен баланс осадка.')
  const ph=-r.a[r.particles.findIndex(s=>s.id==='H+(aq)')]
  return {...v,solid,ph,result:r}
 }
 return {stocks,start,validate,change,input,resolve}
})()
