// Geometry of isolated six-carbon rings. No CID or atom-order assumptions.
// The reference dimensions are an idealization for substituted phenyl groups.
// Benzene, NIST CCCBDB https://cccbdb.nist.gov/expgeom2x.asp?casno=71432
const ringGeometry=(()=>{
 const cc=1.397,ch=1.084
 const hex=Array.from({length:6},(_,i)=>[Math.cos(i*Math.PI/3),Math.sin(i*Math.PI/3),0])
 function cycles({atoms,bonds}){
  const graph=atoms.map(()=>[])
  for(const [i,j,order] of bonds){
   graph[i].push([j,order]);graph[j].push([i,order])
  }
  const carbon=i=>atoms[i][0]===6&&atoms[i][4]===0&&graph[i].length<=4
  const rings=[]
  // Reject fused and bridged cycles. An external path must not re-enter the ring.
  function isolated(ids){
   const seen=new Set(ids)
   for(const i of ids)for(const [j] of graph[i]){
    if(ids.includes(j))continue
    if(seen.has(j))return false
    const queue=[j];seen.add(j)
    for(const k of queue)for(const [l] of graph[k]){
     if(ids.includes(l)&&!(k===j&&l===i))return false
     if(!seen.has(l)){seen.add(l);queue.push(l)}
    }
   }
   return true
  }
  function walk(path,orders){
   const first=path[0],last=path.at(-1)
   for(const [i,order] of graph[last]){
    if(order!==1&&order!==2)continue
    if(path.length<6){
     if(i>first&&carbon(i)&&!path.includes(i))walk([...path,i],[...orders,order])
     continue
    }
    if(i!==first||last<path[1])continue
    const all=[...orders,order]
    if(path.some(k=>graph[k].filter(([j])=>path.includes(j)).length!==2))continue
    const alternating=all.every((o,k)=>o!==all[(k+1)%6])&&path.every(k=>
     graph[k].length<=3&&graph[k].every(([j,o])=>path.includes(j)||o===1))
    if(!alternating&&!all.every(o=>o===1))continue
    if(!isolated(path))continue
    const hydrogens=path.map(k=>graph[k].find(([j])=>atoms[j][0]===1&&graph[j].length===1)?.[0])
    rings.push({ids:path,alternating,hydrogens})
   }
  }
  for(let i=0;i<atoms.length;i++)if(carbon(i)&&graph[i].length>=2)walk([i],[])
  return rings
 }
 function frame(atoms,ids){
  const center=[1,2,3].map(k=>ids.reduce((s,i)=>s+atoms[i][k],0)/6)
  const coords=ids.map(i=>center.map((v,k)=>atoms[i][k+1]-v))
  const axes=geometryFit.rotation(hex,coords)
  const [a,b]=axes
  const normal=a.map((_,k)=>(a[(k+1)%3]*b[(k+2)%3]-a[(k+2)%3]*b[(k+1)%3])/Math.sin(Math.PI/3))
  return {center,axes,normal}
 }
 function constrain(record,flat){
  const fixed=new Set(),lengths=new Map()
  const {atoms}=record
  const key=(i,j)=>Math.min(i,j)*atoms.length+Math.max(i,j)
  for(const {ids,hydrogens,alternating} of cycles(record)){
   if(!alternating)continue
   const {center,axes}=frame(atoms,ids)
   function place(i,v,length){
    fixed.add(i)
    v.forEach((x,k)=>{atoms[i][k+1]=flat&&k===2?0:center[k]+length*x})
   }
   ids.forEach((i,k)=>{
    place(i,axes[k],cc)
    lengths.set(key(i,ids[(k+1)%6]),cc)
    const h=hydrogens[k]
    if(h!=null){
     place(h,axes[k],cc+ch)
     lengths.set(key(i,h),ch)
    }
   })
  }
  return {fixed,length:(i,j)=>lengths.get(key(i,j))}
 }
 // Depth in projection.js is dot(position, [-sin(a)cos(t), sin(t), cos(a)cos(t)]).
 function view(record,index,side){
  const rings=cycles(record)
  const ring=rings.find(r=>r.ids.includes(index)||r.hydrogens.some(h=>h!=null&&h===index))||rings[0]
  const [x,y,z]=ring?frame(record.atoms,ring.ids).normal:[0,0,1]
  return {angle:Math.atan2(-x,z),tilt:Math.atan2(y,Math.hypot(x,z))-(side?Math.PI/2:0)}
 }
 return {constrain,view,cycles}
})()
