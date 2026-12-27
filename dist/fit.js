// Compare unlabelled neighbours by all pair angles. No bond length optimization.
const geometryFit=(()=>{
 const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0)
 const scale=(v,s)=>v.map(x=>s*x)
 const angle=(u,v)=>Math.acos(Math.min(1,Math.max(-1,dot(u,v))))*180/Math.PI
 const matrix=vs=>vs.map(u=>vs.map(v=>angle(u,v)))
 const ring=(n,z=0,shift=0)=>Array.from({length:n},(_,i)=>{
  const a=(i+shift)*2*Math.PI/n,r=Math.sqrt(1-z*z)
  return [r*Math.cos(a),r*Math.sin(a),z]
 })
 const prism=(n,h,shift=0)=>ring(n,h).concat(ring(n,-h,shift))
 const poles=[[0,0,1],[0,0,-1]]
 const d=localShapes.directions
 const shapes=[
  ['line','Линия',d[2]],['bend','Угол 120°',d[3].slice(0,2)],
  ['bent','Угол 109,47°',d[4].slice(0,2)],['right','Угол 90°',ring(4).slice(0,2)],
  ['triangle','Плоский треугольник',d[3]],['pyramid','Тригональная пирамида',d[4].slice(0,3)],
  ['tee','Т-форма',d[5].slice(0,3)],
  ['tetra','Тетраэдр',d[4]],['square','Квадрат',ring(4)],['saw','Качели',d[5].slice(0,4)],
  ['bipyramid','Тригональная бипирамида',d[5]],['squareCap','Квадратная пирамида',d[6].slice(0,5)],
  ['octa','Октаэдр',d[6]],['prism','Треугольная призма',prism(3,Math.sqrt(3/7))],
  ['pentagonal','Пентагональная бипирамида',ring(5).concat(poles)],
  ['capped','Одношапочный октаэдр',d[6].concat([d[4][0]])],
  ['cube','Куб',prism(4,1/Math.sqrt(3))],
  ['antiprism','Квадратная антипризма',prism(4,Math.sqrt(1/(1+2*Math.SQRT2)),.5)]
 ].map(([id,name,sites])=>({id,name,sites,angles:matrix(sites)}))

 // Least-squares proper rotation. Diagonalize the symmetric quaternion form
 // maximizing sum(target · rotate(template)) with Jacobi plane rotations.
 function rotation(from,to){
  const m=[0,1,2].map(i=>[0,1,2].map(j=>from.reduce((s,u,k)=>s+u[i]*to[k][j],0)))
  const [[a,b,c],[d,e,f],[g,h,i]]=m
  const A=[[a+e+i,f-h,g-c,b-d],[f-h,a-e-i,b+d,c+g],
   [g-c,b+d,e-a-i,f+h],[b-d,c+g,f+h,i-a-e]]
  const V=A.map((row,r)=>row.map((_,s)=>+(r===s)))
  for(let sweep=0;sweep<12;sweep++){
   let done=true
   for(let p=0;p<3;p++)for(let q=p+1;q<4;q++){
    if(Math.abs(A[p][q])<1e-12)continue
    done=false
    const t=.5*Math.atan2(2*A[p][q],A[q][q]-A[p][p]),co=Math.cos(t),si=Math.sin(t)
    function pair(row){
     const x=row[p],y=row[q]
     row[p]=co*x-si*y;row[q]=si*x+co*y
    }
    A.forEach(pair);V.forEach(pair)
    for(let j=0;j<4;j++){
     const x=A[p][j],y=A[q][j]
     A[p][j]=co*x-si*y;A[q][j]=si*x+co*y
    }
   }
   if(done)break
  }
  const best=[1,2,3].reduce((p,q)=>A[p][p]>A[q][q]?p:q,0)
  const [w,x,y,z]=V.map(row=>row[best])
  const R=[[1-2*(y*y+z*z),2*(x*y-w*z),2*(x*z+w*y)],
   [2*(x*y+w*z),1-2*(x*x+z*z),2*(y*z-w*x)],
   [2*(x*z-w*y),2*(y*z+w*x),1-2*(x*x+y*y)]]
  return from.map(u=>R.map(v=>dot(u,v)))
 }
 function match(shape,observed,units){
  const n=units.length,path=[]
  let best=Infinity,order
  function visit(mask,sum){
   const i=path.length
   if(i===n){best=sum;order=path.slice();return}
   for(let j=0;j<n;j++){
    if(mask&(1<<j))continue
    let s=sum
    for(let k=0;k<i;k++)s+=(observed[i][k]-shape.angles[j][path[k]])**2
    if(s>=best-1e-10)continue
    path.push(j);visit(mask|(1<<j),s);path.pop()
   }
  }
  visit(0,0)
  const ideal=order.map(j=>shape.sites[j])
  // Each template has a mirror symmetry. Select the equivalent permutation
  // with the smaller rotational residual, keeping neighbour identities fixed.
  const normal=shape.id==='saw'?[0,0,1]:shape.id==='capped'||shape.id==='pyramid'?[Math.SQRT1_2,-Math.SQRT1_2,0]:
   shape.id==='tetra'||shape.id==='bent'?[0,Math.SQRT1_2,-Math.SQRT1_2]:[0,1,0]
  const mirrored=ideal.map(u=>u.map((x,i)=>x-2*dot(normal,u)*normal[i]))
  const variants=[rotation(ideal,units)]
  if(mirrored.every(u=>ideal.some(v=>dot(u,v)>1-1e-9)))variants.push(rotation(mirrored,units))
  const residual=vs=>vs.reduce((s,v,i)=>s+1-dot(v,units[i]),0)
  const aligned=variants.sort((a,b)=>residual(a)-residual(b))[0]
  const pairs=[]
  for(let i=1;i<n;i++)for(let j=0;j<i;j++)
   pairs.push({i,j,actual:observed[i][j],reference:shape.angles[order[i]][order[j]]})
  return {id:shape.id,name:shape.name,rms:Math.sqrt(best/pairs.length),aligned,pairs}
 }
 function measure(record,k){
  if(!record?.atoms[k])return {error:'Выбери центральный атом.'}
  const {links,x}=localShapes.environment(record,k)
  if(record.dim!==3||record.from2D&&record.atoms.every(a=>a[3]===0))
   return {error:'Плоская схема. Задай пространственные координаты для сравнения.'}

  if(new Set(links.map(l=>l.i)).size!==x||links.some(l=>!record.atoms[l.i]))
   return {error:'Проверь повторные связи и номера соседей.'}
  const origin=record.atoms[k].slice(1,4)
  if(origin.length!==3||[k,...links.map(l=>l.i)].some(i=>!origin.every((_,j)=>Number.isFinite(record.atoms[i][j+1]))))
   return {error:'Нужны три координаты каждого атома.'}
  const vectors=links.map(({i})=>origin.map((c,j)=>record.atoms[i][1+j]-c))
  const lengths=vectors.map(v=>Math.hypot(...v))
  if(lengths.some(x=>!Number.isFinite(x)||x<1e-7))return {error:'Координаты центра и соседа совпадают или не заданы.'}
  const units=vectors.map((v,i)=>scale(v,1/lengths[i]))
  const observed=matrix(units)
  const pairs=[]
  for(let i=0;i<x;i++)for(let j=i+1;j<x;j++)pairs.push({i,j,actual:observed[i][j]})
  return {k,links,lengths,units,observed,pairs}
 }
 // Convex hull of unit directions. On a sphere every distinct point is
 // extreme. Group coplanar triples to avoid false diagonals on square faces.
 function faces(vs){
  const eps=1e-8,planes=new Map()
  const sub=(a,b)=>a.map((x,i)=>x-b[i])
  const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a]
  if(vs.some((v,i)=>vs.slice(0,i).some(u=>Math.hypot(...sub(v,u))<eps)))return []
  for(let i=0;i<vs.length;i++)for(let j=0;j<i;j++)for(let k=0;k<j;k++){
   const n=cross(sub(vs[j],vs[i]),sub(vs[k],vs[i])),norm=Math.hypot(...n)
   if(norm<eps)continue
   const dist=vs.map(v=>dot(n,sub(v,vs[i]))/norm)
   if(Math.min(...dist)<-eps&&Math.max(...dist)>eps)continue
   const ids=dist.flatMap((d,l)=>Math.abs(d)<=eps?[l]:[])
   const key=ids.join(',')
   if(planes.has(key))continue
   const center=[0,1,2].map(d=>ids.reduce((sum,l)=>sum+vs[l][d],0)/ids.length)
   const u=sub(vs[i],center),v=cross(scale(n,1/norm),u)
   const azimuth=l=>Math.atan2(dot(v,sub(vs[l],center)),dot(u,sub(vs[l],center)))
   planes.set(key,ids.sort((a,b)=>azimuth(a)-azimuth(b)))
  }
  return [...planes.values()]
 }
 function inspect(record,k){
  const result=measure(record,k)
  if(result.error)return result
  const {links,units,observed}=result,x=links.length
  if(x>8)return {...result,error:'Шаблоны рассчитаны на 2–8 соседей. Сейчас '+x+'.'}
  if(x<2)return {...result,error:'Для угла нужны хотя бы два соседа. Сейчас '+x+'.'}
  const fits=shapes.filter(s=>s.sites.length===x).map(s=>match(s,observed,units)).sort((a,b)=>a.rms-b.rms)
  return {...result,fits,faces:faces(units)}
 }
 // Complete an ideal s/p frame from two or more fitted bond directions.
 function completeFrame(vs,count){
  if(vs.length===count)return vs
  const sum=vs.reduce((s,v)=>s.map((x,i)=>x-v[i]),[0,0,0])
  if(count-vs.length===1)return [...vs,sum]
  const [[x,y,z],[a,b,c]]=vs
  const normal=[y*c-z*b,z*a-x*c,x*b-y*a]
  const offset=scale(normal,Math.sqrt(2/3)/Math.hypot(...normal))
  return [...vs,...[-1,1].map(sign=>sum.map((x,i)=>x/2+sign*offset[i]))]
 }
 return {inspect,measure,faces,shapes,completeFrame,rotation}
})()
