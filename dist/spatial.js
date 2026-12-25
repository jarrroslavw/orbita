// Coordinates in Å. Angles are returned in degrees, torsion around B → C.
const spatial=(()=>{
 const sub=(a,b)=>a.map((x,i)=>x-b[i])
 const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0)
 const cross=([x,y,z],[u,v,w])=>[y*w-z*v,z*u-x*w,x*v-y*u]
 const norm=a=>Math.hypot(...a)
 const unit=a=>norm(a)<1e-10?null:a.map(x=>x/norm(a))
 const modes={
  distance:['Расстояние',2,'Å','Выбери два атома.'],
  angle:['Угол',3,'°','Выбери три атома. Вершина угла — второй.'],
  torsion:['Торсионный угол',4,'°','Выбери A, B, C, D. Ось вращения B → C.'],
  plane:['До плоскости',4,'Å','Первые три атома задают плоскость. Четвёртый — точка.']
 }
 function measure(kind,[a,b,c,d]){
  const u=sub(a,b)
  if(kind==='distance')return norm(u)
  const v=sub(c,b),n=cross(u,v)
  if(kind==='angle')return unit(u)&&unit(v)?Math.atan2(norm(n),dot(u,v))*180/Math.PI:null
  if(!unit(n))return null
  if(kind==='plane')return Math.abs(dot(unit(n),sub(d,b)))
  const m=cross(sub(d,c),v)
  return unit(m)?Math.atan2(dot(cross(n,m),unit(v)),dot(n,m))*180/Math.PI:null
 }
 // Reciprocal vectors bound all integer translations that can fit in a sphere,
 // including cells whose basis is oblique. Each site and translation counts once.
 function shell(raw,center,cutoff=0){
  const [cell,sites]=raw,origin=sites[center],cart=cellTransform(raw).cart
  const a=cart(1,0,0),b=cart(0,1,0),c=cart(0,0,1),volume=dot(a,cross(b,c))
  if(!origin||!Number.isFinite(cutoff)||cutoff<0||cutoff>8)throw Error('Выбери радиус до 8 Å.')
  const radius=cutoff||8
  const limits=[cross(b,c),cross(c,a),cross(a,b)].map(n=>radius*norm(n)/volume+1e-8)
  if(!Number.isFinite(volume)||volume<=0||limits.reduce((s,n)=>s*(2*Math.ceil(n)+1),sites.length)>300000)
   throw Error('Слишком много периодических копий. Уменьши радиус.')
  const hits=[]
  sites.forEach((site,index)=>{
   const delta=sub(site.slice(1),origin.slice(1))
   const lo=limits.map((v,i)=>Math.ceil(-v-delta[i])),hi=limits.map((v,i)=>Math.floor(v-delta[i]))
   for(let x=lo[0];x<=hi[0];x++)for(let y=lo[1];y<=hi[1];y++)for(let z=lo[2];z<=hi[2];z++){
    if(index===center&&!x&&!y&&!z)continue
    const xyz=cart(x+delta[0],y+delta[1],z+delta[2]),d=norm(xyz)
    if(d>1e-7&&d<=radius+1e-8)hits.push({index,z:site[0],xyz,d,shift:[x,y,z]})
   }
  })
  hits.sort((a,b)=>a.d-b.d)
  if(!cutoff&&(!hits.length||hits[0].d*1.14>radius))throw Error('Автоматической области поиска недостаточно. Задай радиус вручную.')
  const r=cutoff||hits[0].d*1.14
  const neighbors=hits.filter(h=>h.d<=r+1e-8)
  return {r,neighbors,geometry:shape(neighbors)}
 }
 // Classify only regular octahedral and cubic directions within cosine tolerance.
 function shape(hits){
  if(![6,8].includes(hits.length))return ''
  const axes=hits.map(h=>unit(h.xyz))
  const ideal=hits.length===6?[-1,0,0,0,0]:[-1,-1/3,-1/3,-1/3,1/3,1/3,1/3]
  const regular=axes.every(u=>axes.filter(v=>v!==u).map(v=>dot(u,v)).sort((a,b)=>a-b).every((x,i)=>Math.abs(x-ideal[i])<=.08))
  return regular?(hits.length===6?'октаэдр':'куб'):''
 }
 return {modes,measure,shell}
})()
