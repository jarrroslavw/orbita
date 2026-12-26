'use strict'
// 298.15 K, molal activities. Only the size parameter of -gamma is used
// in extended Debye-Huckel (no empirical WATEQ b term).
const ionSizes={'H+':9,'OH-':3.5,'Na+':4.08,'Ca+2':5,'Cl-':3.5,'CO3-2':5.4,'HCO3-':5.4,'HPO4-2':5,'H2PO4-':5.4}
const interaction={'Ag+ Cl-':.031,'Ca+2 Cl-':.14,'Na+ Cl-':.03,'H+ Cl-':.12,'NH4+ Cl-':-.01,'Na+ OH-':.04}
const enthalpies={'phreeqc:337':-3.53*4.184,'phreeqc:343':-4.52*4.184,'phreeqc:349':-10.1,
 'minteq.v4:534':55.81,'minteq.v4:3416':52,'minteq.v4:4256':-15,'minteq.v4:4264':-18,'minteq.v4:4272':-10.1,
 'minteq.v4:4600':-14.6,'minteq.v4:4608':-23.76,'minteq.v4:12625':4.06}
function adjustConstant(r,T,curves){
 if(T===r.temp)return {...r,method:r.analytical?'Полином':'Ввод / таблица'}
 if(!(T>=278.15&&T<=323.15))throw Error('Для пересчёта выбери 278,15–323,15 K.')
 const key=r.file?r.id:'',a=curves?.[key],h=enthalpies[key]
 const sign=r.reversed?-1:1
 if(a){
  const basis=[1,T,1/T,Math.log10(T),1/T**2,T**2]
  return {...r,temp:T,k:sign*a.reduce((v,c,i)=>v+c*basis[i],0),method:'Полином'}
 }
 if(Number.isFinite(h)&&!r.analytical){
  const k=r.k-sign*h*1000/(8.31446261815324*Math.LN10)*(1/T-1/r.temp)
  return {...r,temp:T,k,method:'Вант-Гофф · ΔH° '+(sign*h).toFixed(3)+' кДж/моль'}
 }
 throw Error('Нет температурной зависимости для '+r.id+'. Верни исходную температуру.')
}
function coefficients(r,model,params){
 const ions=r.particles.map((s,i)=>({...s,m:r.n[i]})).filter(s=>s.phase==='aq'&&s.z)
 const I=ions.reduce((a,s)=>a+.5*s.m*s.z*s.z,0)
 const root=Math.sqrt(I),values={},used=new Map()
 for(const s of ions){
  const law=-.509*s.z*s.z*root
  let v=0
  if(model==='limit')v=law
  if(model==='davies')v=law/(1+root)+.509*s.z*s.z*.3*I
  if(model==='extended'){
   const size=params[s.formula]??ionSizes[s.formula]
   if(!(size>0&&size<=100))throw Error('Нужен размер иона в Å · '+s.formula)
   used.set(s.formula,size)
   v=law/(1+.328*size*root)
  }
  if(model==='sit'){
   v=law/(1+1.5*root)
   for(const t of ions)if(s.z*t.z<0){
    const pair=(s.z>0?[s.formula,t.formula]:[t.formula,s.formula]).join(' ')
    const epsilon=params[pair]??interaction[pair]
    if(!Number.isFinite(epsilon))throw Error('Нужен параметр ε, кг/моль · '+pair)
    used.set(pair,epsilon)
    v+=epsilon*t.m
   }
  }
  values[s.id]=v
 }
 return {values,I,used:[...used]}
}
function solveSystem(reactions,feed,options={}){
 const {model='ideal',params={},T=reactions[0].temp,curves}=options
 const limits={ideal:Infinity,limit:.001,davies:.1,extended:.1,sit:.5}
 if(!Object.hasOwn(limits,model))throw Error('Неизвестная модель активностей.')
 if(model!=='ideal'&&T!==298.15)throw Error('Коэффициенты активности заданы только при 298,15 K.')
 const adjusted=reactions.map(r=>adjustConstant(r,T,curves))
 const correction={}
 let iterations=0
 for(let iteration=1;iteration<=100;iteration++){
  const result=phaseSystem(adjusted,feed,{...options,correction})
  iterations+=result.iterations
  const {values,I,used}=coefficients(result,model,params)
  let error=0
  for(const [id,value] of Object.entries(values)){
   const diff=value-(correction[id]||0)
   error=Math.max(error,Math.abs(diff))
   correction[id]=value-.35*diff
  }
  if(error<1e-11){
   if(I>limits[model])throw Error('Модель ограничена I ≤ '+limits[model]+' моль/кг.')
   if(result.phases.length&&!options.onlyFluid){
    // Solve the hypothetical dissolved inventory at its own ionic strength.
    let baseline
    try{baseline=solveSystem(reactions,feed,{...options,onlyFluid:true})}
    catch(e){result.baselineError=e.message}
    result.phases.forEach((p,i)=>p.before=baseline?.phases[i].si??null)
   }
   return {...result,iterations,iteration,I,used,adjusted,model,error}
  }
 }
 throw Error('Поправки активностей не сошлись.')
}
