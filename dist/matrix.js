'use strict'
const Algebra=(()=>{
 const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0)
 // Nullspace of stoichiometric rows after removing fixed reservoirs.
 function balances(rows,width){
  const a=rows.map(r=>r.slice()),pivots=[]
  for(let col=0;col<width&&pivots.length<a.length;col++){
   const k=pivots.length
   let i=k
   for(let h=k+1;h<a.length;h++)if(Math.abs(a[h][col])>Math.abs(a[i][col]))i=h
   if(Math.abs(a[i][col])<1e-11)continue
   ;[a[i],a[k]]=[a[k],a[i]]
   const scale=a[k][col]
   a[k]=a[k].map(x=>x/scale)
   for(let h=0;h<a.length;h++)if(h!==k){
    const f=a[h][col]
    a[h]=a[h].map((x,j)=>x-f*a[k][j])
   }
   pivots.push(col)
  }
  if(pivots.length!==rows.length)throw Error('После фиксации активностей уравнения зависимы. Уточни резервуары и фазы.')
  const b=[]
  for(let j=0;j<width;j++)if(!pivots.includes(j)){
   const v=Array(width).fill(0);v[j]=1
   pivots.forEach((p,i)=>v[p]=-a[i][j])
   b.push(v)
  }
  return b
 }
 function matrix(reactions,particles){
  const ids=new Map(particles.map((s,i)=>[s.id,i]))
  const nu=reactions.map(r=>{
   const row=Array(particles.length).fill(0)
   for(const {s,nu} of r.parts)if(ids.has(s.id))row[ids.get(s.id)]+=nu
   return row
  })
  const raw=balances(nu,particles.length)
  // Prefer elemental totals and charge over differences of nearly equal pools.
  const B=[],orth=[]
  function offer(row){
   if(B.length===raw.length||nu.some(v=>Math.abs(dot(v,row))>1e-10))return
   let a=row.slice()
   for(const v of orth){
    const c=dot(a,v)
    a=a.map((x,j)=>x-c*v[j])
   }
   const norm=Math.hypot(...a)
   if(norm<=1e-10*Math.max(1,Math.hypot(...row)))return
   orth.push(a.map(x=>x/norm));B.push(row)
  }
  offer(particles.map(s=>s.z))
  const elements=new Set(particles.flatMap(s=>Object.keys(s.atoms)))
  for(const key of elements)offer(particles.map(s=>s.atoms[key]||0))
  raw.forEach(offer)
  if(B.length!==raw.length)throw Error('Не удалось выделить независимые балансы.')
  return {nu,B}
 }
 // Householder QR with column pivoting; square, row-scaled Jacobian.
 function qr(rows,rhs){
  const a=rows.map(r=>r.slice()),b=rhs.slice(),n=a.length
  const p=a.map((_,i)=>i),x=Array(n)
  let max=0,min=Infinity
  for(let j=0;j<n;j++){
   let pivot=j,norm=0
   for(let c=j;c<n;c++){
    let sq=0
    for(let i=j;i<n;i++)sq+=a[i][c]**2
    if(sq>norm){pivot=c;norm=sq}
   }
   norm=Math.sqrt(norm)
   max=Math.max(norm,max);min=Math.min(norm,min)
   if(!(norm>max*1e-13))throw Error('Вырожденная система. Проверь нулевые запасы, зависимости и масштаб.')
   for(const row of a)[row[j],row[pivot]]=[row[pivot],row[j]]
   ;[p[j],p[pivot]]=[p[pivot],p[j]]
   const u=a.map((row,i)=>i<j?0:row[j])
   u[j]+=u[j]>=0?norm:-norm
   const beta=2/dot(u,u)
   for(let c=j;c<=n;c++){
    let v=0
    for(let i=j;i<n;i++)v+=u[i]*(c===n?b[i]:a[i][c])
    for(let i=j;i<n;i++){
     if(c===n)b[i]-=beta*v*u[i]
     else a[i][c]-=beta*v*u[i]
    }
   }
  }
  for(let i=n-1;i>=0;i--){
   let v=b[i]
   for(let j=i+1;j<n;j++)v-=a[i][j]*x[p[j]]
   x[p[i]]=v/a[i][i]
  }
  return {x,ratio:max/min}
 }
 return {dot,balances,matrix,qr}
})()
