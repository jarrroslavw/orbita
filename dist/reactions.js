'use strict'
const Reactions=(()=>{
 function parse(row){
  const k=row.analytic??row.log
  if(!Number.isFinite(k))throw Error('Не задана lg K.')
  const sides=row.eq.split(/\s*(?:⇌|→|=)\s*/)
  if(sides.length!==2)throw Error('Нет однозначного уравнения.')
  const terms=new Map(),residual={charge:0}
  sides.forEach((side,j)=>side.split(/\s+\+\s+/).forEach((term,i)=>{
   const [,n,f]=term.match(/^(\d+(?:\.\d+)?)?\s*(\S+)$/)||[]
   if(!f||Number(n)<=0)throw Error('Неизвестный формат коэффициента.')
   const phase=row.phase&&!j&&!i?row.phase:''
   const gas=phase&&/\(g\)$/i.test(phase)
   const particle=Species.get(f,phase?(gas?'g':'s'):'',gas?'':phase)
   const nu=(j?1:-1)*Number(n||1)
   if(!Number.isFinite(nu))throw Error('Некорректный коэффициент.')
   terms.set(particle,(terms.get(particle)||0)+nu)
   residual.charge+=nu*particle.z
   for(const [atom,count] of Object.entries(particle.atoms))residual[atom]=(residual[atom]||0)+nu*count
  }))
  for(const [key,value] of Object.entries(residual))if(Math.abs(value)>1e-8)
   throw Error('Нарушен баланс '+(key==='charge'?'заряда':key)+'.')
  const parts=[...terms].filter(([,n])=>n!==0).map(([s,nu])=>({s,nu}))
  if(!parts.length)throw Error('Тождественная реакция.')
  const solids=parts.filter(p=>p.s.phase==='s')
  if(solids.length>1)throw Error('Разделите обмен между твёрдыми фазами на реакции растворения.')
  const family=solids.length?'Твёрдая фаза':parts.some(p=>p.s.phase==='g')?'Газ':
   parts.some(p=>['OH-','H+'].includes(p.s.formula))?'С участием H⁺ или OH⁻':'Водное равновесие'
  return {id:row.id||row.eq,eq:row.eq,file:row.file||'',source:row.source||row.id,
   temp:row.temp??298.15,standard:row.standard|| (row.file?'thermo':'unknown'),
   k,rawK:row.log,analytical:row.analytic!=null,parts,family}
 }
 function inspect(row){
  try{return {reaction:parse(row)}}catch(e){return {error:e.message}}
 }
 function reverse(r){
  return {...r,eq:r.eq.split(/\s*(?:⇌|→|=)\s*/).reverse().join(' ⇌ '),k:-r.k,
   parts:r.parts.map(p=>({...p,nu:-p.nu})),reversed:!r.reversed}
 }
 return {parse,inspect,reverse}
})()
