// Shared by the periodic table, lessons, editor and molecule viewer.
// Cartesian forms on the unit sphere, each normalized for display separately.
// https://openmopac.net/Manual/real_spherical_harmonics.html
const localShapes=(()=>{
 const harmonics={
  s:{s:()=>1},
  p:{'pₓ':x=>x,'pᵧ':(x,y)=>y,'p𝓏':(x,y,z)=>z},
  d:{'d xy':(x,y)=>x*y,'d yz':(x,y,z)=>y*z,'d xz':(x,y,z)=>x*z,
   'd x²−y²':(x,y)=>x*x-y*y,'d z²':(x,y,z)=>3*z*z-1},
  f:{'f xyz':(x,y,z)=>x*y*z,'f z³':(x,y,z)=>z*(5*z*z-3),
   'f xz²':(x,y,z)=>x*(5*z*z-1),'f yz²':(x,y,z)=>y*(5*z*z-1),
   'f z(x²−y²)':(x,y,z)=>z*(x*x-y*y),'f x(x²−3y²)':(x,y)=>x*(x*x-3*y*y),
   'f y(3x²−y²)':(x,y)=>y*(3*x*x-y*y)}
 }
 function levels(rows,z){
  const config=rows[z-1][5],core=config.match(/^\[(\w+)\]/)
  const groups=core?levels(rows,rows.findIndex(row=>row[1]===core[1])+1):[]
  for(const [,n,l,count] of config.matchAll(/(\d)([spdf])(\d+)/g))
   groups.push({n:+n,l,count:+count})
  return groups
 }
 // Lone pairs occupy the last sites. AX2E4 retains two opposite vertices.
 const ring=n=>Array.from({length:n},(_,i)=>[Math.cos(i*2*Math.PI/n),Math.sin(i*2*Math.PI/n),0])
 const poles=[[0,0,1],[0,0,-1]]
 const directions={
  2:[[1,0,0],[-1,0,0]],3:ring(3),
  4:[[1,1,1],[1,-1,-1],[-1,1,-1],[-1,-1,1]].map(v=>v.map(x=>x/Math.sqrt(3))),
  5:[...poles,...ring(3)],6:[...[0,2,1,3].map(i=>ring(4)[i]),...poles]
 }
 const geometries={
  2:['Линейная'],3:['Треугольная плоская','Угловая'],
  4:['Тетраэдрическая','Тригональная пирамида','Угловая'],
  5:['Тригональная бипирамида','Качели','Т-образная','Линейная'],
  6:['Октаэдрическая','Квадратная пирамида','Квадратная плоская','Т-образная','Линейная']
 }
 function environment(record,k){
  const [z,,,,q]=record.atoms[k],links=[]
  for(const [a,b,order] of record.bonds){
   if(a===k||b===k)links.push({i:a===k?b:a,order})
  }
  const x=links.length
  const valence={5:3,6:4,7:5,8:6,9:7,14:4,15:5,16:6,17:7,33:5,34:6,35:7,52:6,53:7,54:8}
  const e=(valence[z]-q-links.reduce((s,b)=>s+b.order,0))/2
  const domains=x+e
  const valid=Number.isInteger(q)&&Number.isInteger(e)&&e>=0&&x>=2&&
   domains<=(z<=9?4:6)&&links.every(b=>[1,2,3].includes(b.order))
  return {links,x,e:valid?e:null}
 }
 return {harmonics,levels,directions,geometries,environment}
})()
