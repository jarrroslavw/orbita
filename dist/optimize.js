// Local least-squares geometry refinement. Scores are dimensionless, not energies.
function optimizeGeometry(record,{radii,pins=[],target=null,monitor=target,lift=false,limit=480},progress=()=>{}){
 const {atoms,bonds}=record,n=atoms.length,N=3*n
 const flat=!lift&&record.from2D&&atoms.every(a=>a[3]===0)
 const start=Float64Array.from(atoms.flatMap(a=>a.slice(1,4)))
 const frozen=new Set(pins),graph=atoms.map(()=>[]),connected=new Set()
 const key=(i,j)=>Math.min(i,j)*n+Math.max(i,j)
 for(const [i,j,o] of bonds){
  if(!graph[i]||!graph[j]||i===j||connected.has(key(i,j))||![1,2,3].includes(o))
   throw Error('Проверь номера атомов и порядки связей.')
  graph[i].push([j,o]);graph[j].push([i,o]);connected.add(key(i,j))
 }
 const scratch=structuredClone(record)
 const ring=ringGeometry.constrain(scratch,flat)
 const lengths=[],angles=[],planes=[],contacts=[],hand=[]
 const radius=atoms.map(([z])=>radii[z]||1.12)
 const delta=(x,i,j)=>[x[i]-x[j],x[i+1]-x[j+1],x[i+2]-x[j+2]]
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
 const norm=u=>Math.sqrt(dot(u,u))
 const rad=Math.PI/180
 const metal=z=>z>=21&&z<=30||z>=39&&z<=48||z>=57&&z<=80||z>=89&&z<=112
 const trigonal=graph.map((links,i)=>atoms[i][0]===6&&links.length<=3&&links.reduce((s,[,o])=>s+o-1,0)===1)
 // Planarity across C=C, C=N and conjugated C–N amide bonds.
 const amide=(i,j)=>atoms[i][0]===6&&atoms[j][0]===7&&graph[j].length<=3&&!atoms[j][4]&&
  graph[i].some(([k,o])=>o===2&&atoms[k][0]===8)
 const amideN=new Set()
 for(const [i,j,o] of bonds){
  const a=atoms[i][0],b=atoms[j][0]
  const coordinated=metal(a)||metal(b)
  const original=norm(delta(start,3*i,3*j))
  const d=ring.length(i,j)??(coordinated&&original>.5?original:(radius[i]+radius[j])*[0,1,.88,.78][o])
  lengths.push([3*i,3*j,d,8])
  const peptide=amide(i,j)||amide(j,i)
  if(peptide)amideN.add(a===7?i:j)
  if(!flat&&(peptide||o===2&&[6,7].includes(a)&&[6,7].includes(b))&&
     ![i,j].some(k=>graph[k].filter(([,v])=>v===2).length>1)){
   for(const [u] of graph[i])for(const [v] of graph[j])
    if(u!==j&&v!==i&&u!==v)planes.push([3*i,3*j,3*u,3*v])
  }
 }
 for(let i=0;i<n;i++)for(let j=0;j<i;j++){
  if(!connected.has(key(i,j)))contacts.push([3*i,3*j,1.12*(radius[i]+radius[j]),2])
 }
 let untyped=0
 graph.forEach((links,k)=>{
  const [z,,,,q]=atoms[k],m=links.length
  if(m<2)return
  const extra=links.reduce((s,[,o])=>s+o-1,0)
  const tri=trigonal[k]||z===5&&m===3||amideN.has(k)||z===7&&extra===1&&m<=3
  let angle=null
  if(m===2&&extra>=2&&[6,7].includes(z))angle=180
  else if(tri)angle=120
  else if(m<=4&&[5,6,7,8,14,15,16].includes(z)){
   if(z===8&&m===2&&!q)angle=104.5
   else if(z===7&&m<=3&&!q)angle=106.7
   else if(m===4||[6,14].includes(z))angle=Math.acos(-1/3)/rad
  }
  if(target?.k===k){
   for(const [i,j,deg] of target.pairs)angles.push([3*k,3*i,3*j,deg*rad,12])
  }else if(angle!=null){
   for(let i=0;i<m;i++)for(let j=0;j<i;j++)
    angles.push([3*k,3*links[i][0],3*links[j][0],angle*rad,1])
  }else untyped++
  if(!flat&&tri&&m===3)planes.push([3*k,...links.map(([i])=>3*i)])
  if(!flat&&m===4&&[6,14].includes(z)){
   const ids=links.map(([i])=>3*i)
   const [a,b,c,d]=ids
   const volume=dot(delta(start,b,a),cross(delta(start,c,a),delta(start,d,a)))
   if(Math.abs(volume)>.01)hand.push([...ids,Math.sign(volume)])
  }
 })
 function evaluate(x){
  const g=new Float64Array(N)
  let score=0,err=0,focus=0,stretch=0
  function pair(i,j,d,w,repel){
   const a=x[i]-x[j],b=x[i+1]-x[j+1],c=x[i+2]-x[j+2],rr=a*a+b*b+c*c
   if(repel&&rr>=d*d)return
   const r=Math.sqrt(rr),e=r-d,t=w*e/Math.max(r,1e-12)
   score+=w*e*e
   if(!repel)stretch+=e*e
   g[i]+=t*a;g[i+1]+=t*b;g[i+2]+=t*c
   g[j]-=t*a;g[j+1]-=t*b;g[j+2]-=t*c
  }
  for(const [i,j,d,w] of lengths)pair(i,j,d,w,false)
  for(let k=0;k<contacts.length;k++){
   const p=contacts[k]
   if(Math.abs(x[p[0]]-x[p[1]])<p[2])pair(p[0],p[1],p[2],p[3],true)
  }
  for(const [k,i,j,ref,w] of angles){
   const a=delta(x,i,k),b=delta(x,j,k),u=Math.max(norm(a),1e-12),v=Math.max(norm(b),1e-12)
   const cos=Math.max(-1,Math.min(1,dot(a,b)/(u*v))),theta=Math.acos(cos),e=theta-ref
   score+=w*e*e;err+=e*e
   const t=-w*e/Math.max(Math.sin(theta),1e-10)
   for(let h=0;h<3;h++){
    const p=t*(b[h]/v-cos*a[h]/u)/u,q=t*(a[h]/u-cos*b[h]/v)/v
    g[i+h]+=p;g[j+h]+=q;g[k+h]-=p+q
   }
  }
  // Keep the same neighbour-to-template mapping throughout the run.
  if(monitor)for(const [i,j,deg] of monitor.pairs){
   const u=delta(x,3*i,3*monitor.k),v=delta(x,3*j,3*monitor.k)
   const e=Math.atan2(norm(cross(u,v)),dot(u,v))-deg*rad
   focus+=e*e
  }
  // Signed tetrahedral volume. Zero for coplanar sites, either orientation allowed.
  for(const [k,i,j,l] of planes){
   const a=delta(x,i,k),b=delta(x,j,k),c=delta(x,l,k)
   const p=cross(b,c),q=cross(c,a),r=cross(a,b),v=dot(a,p),t=.3*v
   score+=t*v
   for(let h=0;h<3;h++){
    g[i+h]+=t*p[h];g[j+h]+=t*q[h];g[l+h]+=t*r[h]
    g[k+h]-=t*(p[h]+q[h]+r[h])
   }
  }
  for(const [a,b,c,d,sign] of hand)
   if(sign*dot(delta(x,b,a),cross(delta(x,c,a),delta(x,d,a)))<=0)score=Infinity
  for(const i of frozen)g.fill(0,3*i,3*i+3)
  if(flat)for(let i=2;i<N;i+=3)g[i]=0
  return {x,g,score:score/2,angle:Math.sqrt(err/(angles.length||1))/rad,
   local:Math.sqrt(focus/(monitor?.pairs.length||1))/rad,bond:Math.sqrt(stretch/(lengths.length||1))}
 }
 const initial=evaluate(start),frames=[start]
 let current=initial,best=initial
 const accept=s=>{
  if(s.score<best.score&&(!monitor||s.local<=initial.local+1e-8))best=s
 }
 // Only seed a symmetry-breaking direction if the new minimum improves the original.
 let seed=start.slice()
 const useRing=!target||ring.fixed.has(target.k)&&target.pairs.every(p=>Math.abs(p[2]-120)<1e-6)
 if(!pins.length&&useRing)for(const i of ring.fixed)seed.set(scratch.atoms[i].slice(1,4),3*i)
 if(!pins.length&&!useRing)for(const [i,...v] of target.sites)seed.set(v,3*i)
 for(let i=0;i<n;i++){
  if(frozen.has(i)||ring.fixed.has(i)||!graph[i].length)continue
  const adj=graph[i],p=3*i
  const same=atoms.some((_,j)=>j!==i&&norm(delta(start,p,3*j))<1e-7)
  const collinear=adj.length>1&&adj.every(([j])=>norm(cross(delta(start,p,3*j),delta(start,p,3*adj[0][0])))<1e-8)
  const planar=adj.length>=2&&adj.every(([j,o])=>o===1&&Math.abs(start[p+2]-start[3*j+2])<1e-9)
  if(!flat&&planar&&adj.length>=3&&!amideN.has(i)&&[6,7,14].includes(atoms[i][0])){
   const axis=delta(start,3*adj[0][0],p)
   const opposite=adj.slice(1).sort(([a],[b])=>dot(axis,delta(start,3*a,p))-dot(axis,delta(start,3*b,p)))[0][0]
   adj.forEach(([j],index)=>{
    const above=adj.length===3||!index||j===opposite
    if(!frozen.has(j)&&!ring.fixed.has(j))seed[3*j+2]+=above ? .09 : -.09
   })
  }
  if(same||collinear||(!flat&&planar&&!amideN.has(i)&&[6,7,14].includes(atoms[i][0]))){
   for(let h=0;h<(flat?2:3);h++)seed[p+h]+=.025*Math.sin((p+h+1)*7)
  }
 }
 const trial=evaluate(seed)
 if(Number.isFinite(trial.score)&&initial.score>1e-15&&(trial.score<=initial.score||trial.score-initial.score<.5*n)){
  current=trial;accept(current)
 }
 const inner=(a,b)=>{let t=0;for(let i=0;i<N;i++)t+=a[i]*b[i];return t}
 const add=(a,b,t)=>{for(let i=0;i<N;i++)a[i]+=t*b[i]}
 const history=[]
 let steps=0,reason='limit',last=0
 // Limited-memory BFGS with Armijo backtracking and bounded displacement.
 for(;steps<limit;steps++){
  if(current.score<1e-16||inner(current.g,current.g)<1e-15){reason='done';break}
  const d=current.g.slice()
  for(let j=history.length-1;j>=0;j--){
   const h=history[j]
   h.alpha=inner(h.s,d)/h.sy;add(d,h.y,-h.alpha)
  }
  const tail=history.at(-1)
  if(tail){const scale=tail.sy/inner(tail.y,tail.y);for(let i=0;i<N;i++)d[i]*=scale}
  for(const h of history)add(d,h.s,h.alpha-inner(h.y,d)/h.sy)
  const slope=inner(d,current.g)
  let t=Math.min(1,.3/Math.max(1e-12,...d.map(Math.abs))),next
  for(let j=0;j<23;j++,t*=.5){
   const x=current.x.slice();add(x,d,-t)
   const candidate=evaluate(x)
   if(candidate.score<current.score-.0001*t*slope){next=candidate;break}
  }
  if(!next){reason='stalled';break}
  const s=next.x.map((v,i)=>v-current.x[i]),y=next.g.map((v,i)=>v-current.g[i]),sy=inner(s,y)
  if(sy>1e-14){history.push({s,y,sy});if(history.length>8)history.shift()}
  current=next;accept(current)
  if(best===current&&frames.length<38&&steps>=last){
   frames.push(current.x);last=steps+1+Math.floor(steps/5)
  }
  if(steps%20===0)progress(steps,best.score)
 }
 const changed=initial.score-best.score>Math.max(1e-13,initial.score*1e-10)&&
  best.x.every(x=>Number.isFinite(x)&&Math.abs(x)<=999)
 if(!changed)best=initial
 if(best!==initial&&frames.at(-1)!==best.x)frames.push(best.x)
 const stats=({score,angle,local,bond})=>({score,angle,local,bond})
 return {changed,frames:changed?frames:[start],before:stats(initial),after:stats(best),steps,reason,flat,
  unknown:atoms.some(a=>!radii[a[0]]),untyped,angles:angles.length,limited:best!==current&&!!monitor}
}
