'use strict'
// Extensive inventories in mmol. The dilute model uses 1 g water per ml.
const VirtualLab=(()=>{
 const stocks={
  H2O:[],HCl:['H+','Cl-'],NaOH:['Na+','OH-'],KOH:['K+','OH-'],HNO3:['H+','NO3-'],
  NaCl:['Na+','Cl-'],KCl:['K+','Cl-'],NaNO3:['Na+','NO3-'],KNO3:['K+','NO3-'],
  NH3:['NH3'],NH4Cl:['NH4+','Cl-'],NH4NO3:['NH4+','NO3-'],
  NaHCO3:['Na+','HCO3-'],Na2CO3:['Na+','Na+','CO3-2'],CaCl2:['Ca+2','Cl-','Cl-'],
  NaH2PO4:['Na+','H2PO4-'],Na2HPO4:['Na+','Na+','HPO4-2'],H3PO4:['H3PO4'],
  Na2SO4:['Na+','Na+','SO4-2'],BaCl2:['Ba+2','Cl-','Cl-'],NaF:['Na+','F-'],
  AgNO3:['Ag+','NO3-'],KBr:['K+','Br-'],KI:['K+','I-'],'Pb(NO3)2':['Pb+2','NO3-','NO3-']
 }
 const salts=[
  [11412,'AgCl','Ag+','Cl-'],[11524,'AgBr','Ag+','Br-'],[11584,'AgI','Ag+','I-'],
  [11548,'PbI2','Pb+2','I-','I-'],[11316,'CaF2','Ca+2','F-','F-'],
  [11980,'BaSO4','Ba+2','SO4-2'],[11700,'CaCO3','Ca+2','CO3-2']
 ]
 function dissociate(f){
  if(typeof f!=='string'||f.length>160)throw Error('Проверь формулу раствора.')
  if(Object.hasOwn(stocks,f))return stocks[f]
  if(!f.includes('='))throw Error('Укажи состав раствора, например MgCl2 = Mg^2+ + Cl-.')
  const {coeff,species,split}=Chem.balance(f)
  if(split!==1||species[0].z||coeff[0]!==1||species.length<3||coeff.reduce((a,b)=>a+b)>100)
   throw Error('Укажи одно нейтральное вещество и его ионы.')
  return species.slice(1).flatMap((s,i)=>{
   if(!s.z)throw Error('Справа должны быть только ионы.')
   return Array(coeff[i+1]).fill(Species.get(s.display).formula)
  })
 }
 // Track mineral-forming components in the same basis as dissolution equations.
 function components(f){
  return dissociate(f).flatMap(s=>s==='HCO3-'?['H+','CO3-2']:s==='HSO4-'?['H+','SO4-2']:s)
 }
 const empty=()=>({ml:20,solid:0,filter:0,total:{},solids:{},filters:{}})
 const start=()=>[empty(),empty()]
 function validate(a){
  if(!a||![0,1].includes(a.at)||!['add','pour','filter'].includes(a.op))throw Error('Проверь действие и стакан.')
  if(a.op!=='filter'&&!(Number.isFinite(a.ml)&&a.ml>=.01&&a.ml<=200))throw Error('Объём от 0,01 до 200 мл.')
  if(a.op==='add'){
   components(a.f)
   if(!Number.isFinite(a.c)||(a.f==='H2O'?a.c!==0:a.c<=0||a.c>.1))throw Error('Концентрация должна быть положительной и не превышать 0,1 моль/л.')
  }
 }
 function change(state,a){
  validate(a)
  const next=state.map(v=>({...v,total:{...v.total},filters:{...v.filters}}))
  const src=next[a.at],dst=next[1-a.at]
  if(a.op==='add'){
   src.ml+=a.ml
   for(const f of components(a.f))src.total[f]=(src.total[f]||0)+a.ml*a.c
  }else{
   const bound={}
   for(const [,name,...ions] of salts){
    const n=src.solids[name]||0
    if(!n)continue
    for(const f of ions)bound[f]=(bound[f]||0)+n
    if(a.op==='filter')src.filters[name]=(src.filters[name]||0)+n
   }
   if(a.op==='pour'){
    if(src.ml-a.ml<.01-1e-10)throw Error('Оставь в стакане хотя бы 0,01 мл.')
    for(const [f,n] of Object.entries(src.total)){
     const portion=Math.max(0,n-(bound[f]||0))*a.ml/src.ml
     src.total[f]-=portion
     if(portion)dst.total[f]=(dst.total[f]||0)+portion
    }
    src.ml-=a.ml
    dst.ml+=a.ml
   }else{
    if(!src.solid)throw Error('В этом стакане нет осадка.')
    for(const [f,n] of Object.entries(bound))src.total[f]=Math.max(0,src.total[f]-n)
    src.filter+=src.solid
   }
  }
  if(next.some(v=>v.ml>200+1e-10))throw Error('Вместимость стакана 200 мл.')
  return next
 }
 function input(v,bank){
  const t=v.total,ammonia=t.NH3||t['NH4+']
  const lines=[534]
  if(ammonia)lines.push(3416)
  if(ammonia&&t['Ag+'])lines.push(3424,3432)
  if(t['Ag+']&&t['Cl-'])lines.push(2094,2102,2110,2118)
  if(t['CO3-2'])lines.push(4600,4608)
  if(t.H3PO4||t['H2PO4-']||t['HPO4-2']||t['PO4-3'])lines.push(4256,4264,4272)
  if(t['F-'])lines.push(1342)
  if(t['SO4-2'])lines.push(2960)
  for(const [id,,cation,anion] of salts){
   if(t[cation]&&t[anion])lines.push(id)
  }
  const reactions=lines.map(i=>Reactions.parse(bank.get('minteq.v4:'+i)))
  const feed={},spectators=[]
  for(const [f,n] of Object.entries(t)){
   if(!n)continue
   const s=Species.get(f)
   feed[s.id]=n/v.ml
   if(!reactions.some(r=>r.parts.some(p=>p.s.id===s.id)))spectators.push(s)
  }
  return {reactions,feed,options:{model:'davies',spectators}}
 }
 function resolve(v,r){
  const solids={}
  for(const p of r.phases){
   const f=p.id.split('(s)')[0]
   if(!salts.some(([,name])=>name===f))throw Error('Неизвестный состав осадка.')
   if(p.n>0)solids[f]=p.n*v.ml
  }
  const solid=Object.values(solids).reduce((a,b)=>a+b,0)
  const ph=-r.a[r.particles.findIndex(s=>s.id==='H+(aq)')]
  const inert=r.particles.filter(s=>s.phase==='aq'&&!r.adjusted.some(a=>a.parts.some(p=>p.s.id===s.id))).map(s=>s.formula)
  return {...v,solid,solids,ph,result:r,inert}
 }
 return {stocks,start,validate,change,input,resolve,components}
})()
