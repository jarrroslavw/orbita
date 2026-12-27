// MMFF94 at the supplied Cartesian coordinates. No embedding, atom creation or rounding.
const poseEngine=(()=>{
 const dot=(a,b)=>{let s=0;for(let i=0;i<a.length;i++)s+=a[i]*b[i];return s}
 const axpy=(a,b,k)=>{for(let i=0;i<a.length;i++)a[i]+=k*b[i]}
 const xyz=(x,i)=>Array.from(x.subarray(3*i,3*i+3))
 const angle=(x,ids)=>spatial.measure('torsion',ids.map(i=>xyz(x,i)))
 const wrap=d=>d-360*Math.floor((d+180)/360)
 const initial=p=>Float64Array.from(p.atoms.flatMap(a=>a.slice(1,4)))
 function field(O,p){
  const m=new O.Molecule(0,0)
  // OCL groups ordinary H at the end. Keep an explicit bidirectional map.
  const ids=p.atoms.map((_,i)=>i).sort((i,j)=>(p.atoms[i][0]===1)-(p.atoms[j][0]===1))
  const index=[]
  for(const i of ids){
   const [z,x,y,h,q]=p.atoms[i],k=m.addAtom(z)
   index[i]=k
   m.setAtomCharge(k,q);m.setAtomX(k,x);m.setAtomY(k,y);m.setAtomZ(k,h)
  }
  for(const [i,j,o] of p.bonds){
   const k=m.addBond(index[i],index[j])
   m.setBondType(k,[0,O.Molecule.cBondTypeSingle,O.Molecule.cBondTypeDouble,O.Molecule.cBondTypeTriple][o])
  }
  if(ids.some((i,k)=>m.getImplicitHydrogens(k)>0))
   throw Error('Нужны явные H. Нажми «Дополнить водородом» и проверь валентности.')
  let f
  try{f=new O.ForceFieldMMFF94(m,'MMFF94').oclMmff}
  catch{throw Error('MMFF94 не удалось назначить типы атомов. Проверь состав, заряды и кратности.')}
  const perm=ids.flatMap(i=>[3*i,3*i+1,3*i+2])
  const x0=initial(p)
  if(perm.some((i,j)=>Math.abs(f.mPos[j]-x0[i])>1e-9))throw Error('Не удалось сохранить соответствие координат.')
  const terms=[],torsions=[]
  const it=f.mEnergies.iterator()
  while(it.hasNext_0()){
   const t=it.next_3()
   terms.push(t)
   if(t.v1!=null&&t.v2!=null&&t.v3!=null)torsions.push({
    ids:[t.a1,t.a2,t.a3,t.a4].map(i=>ids[i]),coeff:[t.v1,t.v2,t.v3]})
  }
  if(!terms.length)throw Error('Нет параметров MMFF94 для этой структуры.')
  function evaluate(x){
   const a=Float64Array.from(perm,i=>x[i]),g=new Float64Array(a.length),grad=g.slice()
   const energy=f.getTotalEnergy_1(a)
   for(const t of terms)t.getGradient(a,g)
   perm.forEach((i,j)=>grad[i]=g[j])
   return {x,energy,g:grad}
  }
  return {evaluate,torsions}
 }
 // Central differences for the one scalar dihedral constraint, only 12 coordinates.
 function normal(x,ids){
  const g=new Float64Array(x.length),h=1e-5
  for(const i of ids)for(let k=3*i;k<3*i+3;k++){
   const v=x[k]
   x[k]=v+h;const plus=angle(x,ids)
   x[k]=v-h;const minus=angle(x,ids)
   x[k]=v
   if(plus==null||minus==null)return null
   g[k]=wrap(plus-minus)/(2*h)
  }
  return dot(g,g)>1e-10?g:null
 }
 function constrain(x,{ids,goal}){
  for(let k=0;k<9;k++){
   const phi=angle(x,ids)
   if(phi==null)return false
   const delta=wrap(goal-phi)
   if(Math.abs(delta)<1e-6)return true
   const n=normal(x,ids)
   if(!n)return false
   axpy(x,n,delta/dot(n,n))
  }
  return false
 }
 function minimize(ff,x,{pins=[],lock=null,limit=400}={},emit=()=>{}){
  const hist=[]
  function project(v,pos){
   for(const i of pins)v.fill(0,3*i,3*i+3)
   if(lock){
    const n=normal(pos,lock.ids)
    if(!n)throw Error('Не определён двугранный угол.')
    axpy(v,n,-dot(v,n)/dot(n,n))
   }
  }
  function state(pos){
   const r=ff.evaluate(pos)
   if(!Number.isFinite(r.energy)||!r.g.every(Number.isFinite))return null
   project(r.g,pos)
   r.rms=Math.sqrt(dot(r.g,r.g)/Math.max(1,pos.length-3*pins.length-(lock?1:0)))
   return r
  }
  let current=state(x),step=0,reason='limit'
  if(!current)throw Error('Вырожденная геометрия. Проверь совпадающие атомы и линейные фрагменты.')
  const before=current.energy
  function send(){emit({x:current.x,energy:current.energy,rms:current.rms,step})}
  send()
  while(step<limit){
   if(current.rms<1e-3){reason='converged';break}
   const d=current.g.slice()
   for(let j=hist.length-1;j>=0;j--){
    const h=hist[j]
    h.alpha=dot(h.s,d)/h.sy;axpy(d,h.y,-h.alpha)
   }
   const tail=hist.at(-1)
   if(tail){
    const scale=tail.sy/dot(tail.y,tail.y)
    for(let k=0;k<d.length;k++)d[k]*=scale
   }
   for(const h of hist)axpy(d,h.s,h.alpha-dot(h.y,d)/h.sy)
   project(d,current.x)
   if(dot(d,current.g)<=0){d.set(current.g);hist.length=0}
   const slope=dot(d,current.g)
   let t=Math.min(1,.12/Math.max(...d.map(Math.abs))),next
   for(let j=0;j<24;j++,t*=.5){
    const a=current.x.slice()
    axpy(a,d,-t)
    if(lock&&!constrain(a,lock))continue
    if(!a.every(v=>Math.abs(v)<=999))continue
    const r=state(a)
    if(r&&r.energy<current.energy-.0001*t*slope){next=r;break}
   }
   if(!next){reason='stalled';break}
   const s=next.x.map((v,i)=>v-current.x[i]),y=next.g.map((v,i)=>v-current.g[i]),sy=dot(s,y)
   if(sy>1e-14){hist.push({s,y,sy});if(hist.length>9)hist.shift()}
   current=next;step++;send()
  }
  return {x:current.x,before,energy:current.energy,rms:current.rms,step,reason:current.rms<1e-3?'converged':reason}
 }
 function rotate(p,ids,goal){
  const x=initial(p),[,b,c]=ids
  const group=new Set([c])
  for(const i of group)for(const [j,k] of p.bonds){
   if(j!==i&&k!==i)continue
   const v=i===j?k:j
   if(i!==c||v!==b)group.add(v)
  }
  if(group.has(b))throw Error('Ось входит в цикл.')
  const o=xyz(x,b),u=xyz(x,c).map((v,i)=>v-o[i]),len=Math.hypot(...u)
  const axis=u.map(v=>v/len),phi=angle(x,ids)
  if(phi==null)throw Error('Не определён двугранный угол.')
  const t=wrap(goal-phi)*Math.PI/180,co=Math.cos(t),si=Math.sin(t)
  for(const i of group){
   const a=xyz(x,i).map((v,k)=>v-o[k]),proj=dot(a,axis)
   for(let k=0;k<3;k++){
    const j=(k+1)%3,l=(k+2)%3
    x[3*i+k]=o[k]+co*a[k]+(1-co)*proj*axis[k]+si*(axis[j]*a[l]-axis[l]*a[j])
   }
  }
  if(Math.abs(wrap(angle(x,ids)-goal))>1e-4)throw Error('Не удалось задать угол.')
  return x
 }
 function scan(ff,p,ids,spacing,notify){
  if(![15,30,60].includes(spacing))throw Error('Неверный шаг сканирования.')
  const points=[]
  for(let goal=-180;goal<180;goal+=spacing){
   const x=rotate(p,ids,goal)
   const r=minimize(ff,x,{lock:{ids,goal},limit:240})
   points.push({...r,goal,actual:angle(r.x,ids)})
   notify(points.length,360/spacing)
  }
  return points
 }
 return {initial,field,minimize,scan,rotate,angle}
})()
