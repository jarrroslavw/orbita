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
 return {modes,measure}
})()
