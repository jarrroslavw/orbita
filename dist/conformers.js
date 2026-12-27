// Geometry comparisons use the original atom mapping and proper rotations.
const conformers=(()=>{
 const graph=p=>{
  const g=p.atoms.map(()=>[])
  for(const [i,j] of p.bonds){g[i].push(j);g[j].push(i)}
  return g
 }
 function validate(p,field,count){
  const g=graph(p),seen=new Set([0])
  for(const i of seen)for(const j of g[i])seen.add(j)
  if(seen.size!==p.atoms.length)throw Error('Оставь один связный фрагмент. Межмолекулярные взаимодействия не рассчитываются.')
  const heavy=p.atoms.filter(a=>a[0]!==1).length
  if(!heavy||heavy>120||heavy>60&&count>8)throw Error('Выбери 1–120 тяжёлых атомов. Для 61–120 доступны до 8 стартов.')
  // The WASM binding cannot certify complete UFF typing for arbitrary metals.
  if(field==='UFF'&&p.atoms.some(([z])=>![1,5,6,7,8,9,14,15,16,17,35,53].includes(z)))
   throw Error('Для этого состава полнота параметров UFF не подтверждена. Выбери другой метод.')
 }
 const xyz=a=>a.slice(1,4)
 function align(p,ref){
  let ids=ref.atoms.map((_,i)=>i).filter(i=>ref.atoms[i][0]!==1)
  if(ids.length<2)ids=ref.atoms.map((_,i)=>i)
  const center=q=>[1,2,3].map(k=>ids.reduce((s,i)=>s+q.atoms[i][k],0)/ids.length)
  const a=center(p),b=center(ref)
  const local=(q,i,c)=>c.map((v,k)=>q.atoms[i][k+1]-v)
  const all=p.atoms.map((_,i)=>local(p,i,a))
  const order=ids.concat(p.atoms.map((_,i)=>i).filter(i=>!ids.includes(i)))
  const target=order.map((i,k)=>k<ids.length?local(ref,i,b):[0,0,0])
  const rotated=geometryFit.rotation(order.map(i=>all[i]),target)
  let sum=0
  order.forEach((i,k)=>{
   rotated[k].forEach((x,j)=>{
    if(k<ids.length)sum+=(x-target[k][j])**2
    p.atoms[i][1+j]=x+b[j]
   })
  })
  return Math.sqrt(sum/ids.length)
 }
 function prepare(search,source,parse){
  const items=[]
  for(const hit of search.hits){
   const record=parse(hit.block)
   const n=source.atoms.length
   const edges=new Set(record.bonds.map(([i,j])=>Math.min(i,j)*500+Math.max(i,j)))
   if(source.atoms.some(([z,,,,q],i)=>record.atoms[i]?.[0]!==z||record.atoms[i][4]!==q)||
      source.bonds.some(([i,j])=>!edges.has(Math.min(i,j)*500+Math.max(i,j)))||
      record.atoms.slice(n).some(a=>a[0]!==1)||record.bonds.length-source.bonds.length!==record.atoms.length-n)
    throw Error('Изменился состав или порядок атомов. Исходная модель сохранена.')
   // Keep the user's Kekulé representation, adding only newly generated H bonds.
   record.bonds=source.bonds.concat(record.bonds.filter(([i,j])=>i>=n||j>=n))
   record.from2D=false
   if(items.some(x=>align(record,x.record)<.25))continue
   align(record,source)
   items.push({record,energy:hit.energy})
  }
  return {...search,items,added:items[0].record.atoms.length-source.atoms.length}
 }
 // For a single non-ring bond choose heavy terminal neighbours when possible.
 function torsions(p){
  const g=graph(p),z=i=>p.atoms[i][0],out=[]
  const alkane=p.bonds.length===p.atoms.length-1&&p.bonds.every(b=>b[2]===1)&&
   p.atoms.every(([num,,,,q],i)=>!q&&(num===6&&g[i].length===4||num===1&&g[i].length===1))
  for(const [b,c,o] of p.bonds){
   if(o!==1||g[b].length<2||g[c].length<2)continue
   const seen=new Set([b])
   for(const k of seen)for(const j of g[k])if(!(k===b&&j===c))seen.add(j)
   if(seen.has(c))continue
   const exterior=(i,j)=>g[i].filter(k=>k!==j).sort((u,v)=>(z(u)===1)-(z(v)===1))
   const left=exterior(b,c),right=exterior(c,b)
   const terms=[]
   for(const i of left)for(const j of right){
    const ids=[i,b,c,j],phi=spatial.measure('torsion',ids.map(k=>xyz(p.atoms[k])))
    if(phi!=null)terms.push({ids,phi,h:+(z(i)===1)+ +(z(j)===1)})
   }
   if(terms.length)out.push({...terms[0],terms,alkane})
  }
  return out.sort((a,b)=>a.h-b.h)
 }
 // RDKit GetMMFFTorsionParams and GetUFFTorsionParams, saturated acyclic
 // hydrocarbons only. Sum all nine terminal pairs around this C(sp3)-C(sp3).
 function populations(energies,kelvin){
  if(!energies.length||!Number.isFinite(kelvin)||kelvin<=0)return null
  const low=Math.min(...energies)
  const w=energies.map(e=>Math.exp(-(e-low)/(.00198720425864083*kelvin)))
  const total=w.reduce((s,v)=>s+v,0)
  return w.map(v=>v/total)
 }
 function assign(axis,params){
  if(!params)return
  const [,b,c]=axis.ids
  const matches=params.filter(({ids:[,j,k]})=>j===b&&k===c||j===c&&k===b)
  const mapped=matches.map(({ids,coeff})=>{
   const term=axis.terms.find(t=>t.ids.every((id,k)=>id===ids[k])||t.ids.every((id,k)=>id===ids[3-k]))
   return term&&{phi:term.phi,coeff}
  })
  if(mapped.length&&mapped.every(Boolean))axis.typed=mapped
 }
 function contribution(axis,field,shift=0){
  if(axis.typed)return axis.typed.reduce((s,{phi,coeff:[a,b,c]})=>{
   const t=(phi+shift)*Math.PI/180
   return s+.5*(a*(1+Math.cos(t))+b*(1-Math.cos(2*t))+c*(1+Math.cos(3*t)))
  },0)
  if(!axis.alkane||axis.terms.length!==9)return null
  const coeff=[[.103,.681,.332],[.639,-.630,.264],[.284,-1.386,.314]]
  return axis.terms.reduce((s,{phi,h})=>{
   const t=(phi+shift)*Math.PI/180
   const [a,b,c]=field==='UFF'?[0,0,2.119/9]:coeff[h]
   return s+.5*(a*(1+Math.cos(t))+b*(1-Math.cos(2*t))+c*(1+Math.cos(3*t)))
  },0)
 }
 return {validate,align,prepare,torsions,contribution,populations,assign}
})()
