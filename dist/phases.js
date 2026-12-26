'use strict'
// For an inactive phase, transfer its entire initial inventory to the fluid
// using the signed dissolution equation. Active phases have unit activity.
function phaseSystem(reactions,feed,options={}){
 const {species,independent,warnings}=checkNetwork(reactions)
 const T=independent[0].temp
 const {fixed,offsets}=gasBoundary(species,feed,options,T)
 Object.assign(offsets,options.correction)
 const fluid=species.filter(s=>s.phase==='aq'||s.phase==='g'&&!Object.hasOwn(fixed,s.id))
 const solids=species.filter(s=>s.phase==='s')

 for(const s of options.spectators||[]){
  if(s.phase!=='aq'||species.some(p=>p.id===s.id))throw Error('Проверь инертные ионы.')
  fluid.push(s)
 }
 if(fluid.length+solids.length>80||solids.length>6)throw Error('Допустимо до 80 частиц и шести твёрдых фаз.')
 const all=[...species,...(options.spectators||[])]
 for(const [id,n] of Object.entries(feed))if(!all.some(s=>s.id===id)||!Number.isFinite(n)||n<0)throw Error('Проверь начальные количества.')
 const mineral=solids.map(s=>{
  const list=independent.filter(r=>r.parts.some(p=>p.s.id===s.id))
  if(list.length!==1)throw Error('Нужна одна независимая реакция на каждую твёрдую фазу.')
  const r=list[0],divisor=-r.parts.find(p=>p.s.id===s.id).nu
  return {s,r,divisor}
 })
 const homogeneous=independent.filter(r=>!r.parts.some(p=>p.s.phase==='s'))

 let failure,initialSI
 const limit=options.onlyFluid?1:1<<solids.length
 for(let mask=0;mask<limit;mask++){
  const inventory={...feed},particles=fluid.slice(),eq=homogeneous.slice()
  mineral.forEach(({s,r,divisor},j)=>{
   if(mask&(1<<j)){particles.push(s);eq.push(r)}
   else for(const p of r.parts)if(p.s.phase!=='s')
    inventory[p.s.id]=(inventory[p.s.id]||0)+(feed[s.id]||0)*p.nu/divisor
  })
  const initial=particles.map(s=>inventory[s.id]||0)
  let result
  try{result=equilibriumNewton(particles,eq,initial,offsets,fixed)}
  catch(e){failure??=e;continue}
  const index=new Map(particles.map((s,i)=>[s.id,i]))
  const phases=mineral.map(({s,r,divisor},j)=>{
   const si=(r.parts.reduce((sum,p)=>sum+p.nu*(fixed[p.s.id]??result.a[index.get(p.s.id)]??0),0)-r.k)/divisor
   const n=index.has(s.id)?result.n[index.get(s.id)]:0
   return {id:s.id,si,n,delta:n-(feed[s.id]||0),before:initialSI?.[j],cod:s.cod}
  })
  if(!mask)initialSI=phases.map(p=>p.si)
  if(options.onlyFluid)return {...result,phases,warnings}
  if(phases.some(p=>!(p.n>=0&&p.si<=1e-8&&Math.abs(p.n*p.si)<1e-7)))continue
  if(!mask)phases.forEach(p=>p.before=p.si)
  const gases=species.filter(s=>s.phase==='g').map(s=>({id:s.id,pressure:10**(fixed[s.id]??result.a[index.get(s.id)])}))
  const pressure=gases.reduce((v,s)=>v+s.pressure,0)
  if(pressure>1.0000001)throw Error('Суммарное давление выше ограничения идеальной модели (1 атм). Увеличь объём.')
  return {...result,phases,warnings,gases,pressure}
 }
 throw failure||Error('Не найден устойчивый набор фаз. Проверь доступные количества и равновесия.')
}
