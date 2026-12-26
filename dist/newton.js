'use strict'
// Decimal log amounts for dissolved / gaseous species. Pure solids use signed
// trial amounts so a negative trial can trigger removal from the active set.
function equilibriumNewton(particles,reactions,initial,offsets={},fixed={}){
 const {dot,matrix,qr}=Algebra,{B,nu}=matrix(reactions,particles)
 const total=B.map(v=>dot(v,initial))
 const targets=reactions.map(r=>r.k-r.parts.reduce((s,p)=>s+p.nu*(fixed[p.s.id]??0),0))
 const pure=particles.map(s=>s.phase==='s')
 const scale=Math.max(...initial,1e-7)
 const x0=initial.map((v,i)=>pure[i]?v/scale:Math.log10(v>0?v:Math.min(scale,1e-4)))
 const logA=x=>x.map((v,i)=>pure[i]?0:v+(offsets[particles[i].id]??0))
 function evaluate(x,goals){
  const n=x.map((v,i)=>pure[i]?v*scale:10**v)
  const a=logA(x),f=[],J=[]
  for(const [j,row] of nu.entries()){
   f.push(dot(row,a)-goals[j])
   J.push(row.map((v,i)=>pure[i]?0:v))
  }
  for(const [j,row] of B.entries()){
   // Scale differences by the two sides of the balance, including tiny pools.
   let plus=Math.max(0,-total[j]),minus=Math.max(0,total[j])
   row.forEach((v,i)=>{const y=v*n[i];if(y>0)plus+=y;else minus-=y})
   if(!(plus>0&&minus>0))throw Error('Для одного из компонентов нет запаса. Проверь состав и выбранные реакции.')
   f.push(Math.log10(plus/minus))
   J.push(row.map((v,i)=>v*(pure[i]?scale/Math.LN10:n[i])/(v*n[i]>0?plus:minus)))
  }
  return {n,a,f,J,norm:Math.max(...f.map(Math.abs))}
 }
 let iterations=0,ratio=1
 function solve(x,goals){
  for(let iter=0;iter<100;iter++){
   const r=evaluate(x,goals)
   if(r.norm<5e-12)return {x,...r}
   const step=qr(r.J,r.f.map(y=>-y))
   ratio=Math.max(ratio,step.ratio);iterations++
   let alpha=Math.min(1,8/Math.max(...step.x.map((v,i)=>pure[i]?0:Math.abs(v))))
   let moved=false
   for(let j=0;j<30;j++,alpha/=2){
    const y=x.map((v,i)=>v+alpha*step.x[i])
    if(y.some((v,i)=>!Number.isFinite(v)||!pure[i]&&(v>50||v< -290)))continue
    let trial
    try{trial=evaluate(y,goals)}catch{continue}
    if(dot(trial.f,trial.f)<dot(r.f,r.f)){
     moved=true;x=y;break
    }
   }
   if(!moved)break
  }
  throw Error('Нет сходимости Ньютона. Проверь состав и масштаб констант.')
 }
 let result
 try{result=solve(x0,targets)}
 catch(first){
  const start=nu.map(row=>dot(row,logA(x0)))
  let t=0,h=.125
  result=solve(x0,start)
  while(t<1){
   const next=Math.min(1,t+h)
   try{result=solve(result.x,start.map((k,i)=>k+(targets[i]-k)*next))}
   catch{h/=2;if(h<1/1024)throw first;continue}
   t=next;h=Math.min(.25,h*1.6)
  }
 }
 const {n,a}=result
 const residual=(coeff,target)=>{
  const sum=coeff.reduce((s,c,i)=>s+Math.abs(c*n[i]),Math.abs(target))
  return Math.abs(dot(coeff,n)-target)/(sum||1)
 }
 const mass=Math.max(0,...B.map((row,j)=>residual(row,total[j])))
 const charge=residual(particles.map(s=>s.z),0)
 const action=Math.max(0,...nu.map((row,i)=>Math.abs(dot(row,a)-targets[i])))
 if(!(charge<=1e-8&&mass<=1e-8&&action<=1e-7))throw Error('Не пройдена проверка невязок. Проверь заряд и количества реагентов.')
 return {particles,n,a,B,nu,total,iterations,ratio,mass,charge,action}
}
function aqueousSystem(reactions,feed,options={}){
 const {species,independent,warnings}=checkNetwork(reactions)
 if(species.some(s=>!['aq','l'].includes(s.phase)))throw Error('Включи только водные равновесия.')
 const particles=species.filter(s=>s.phase==='aq')
 for(const s of options.spectators||[]){
  if(s.phase!=='aq'||particles.some(p=>p.id===s.id))throw Error('Повтор или неверный тип инертной частицы.')
  particles.push(s)
 }
 if(particles.length>80)throw Error('Предел модели — 80 частиц.')
 const initial=particles.map(s=>feed[s.id]??0)
 if(initial.some(x=>!Number.isFinite(x)||x<0))throw Error('Количества должны быть неотрицательными числами.')
 if(Object.keys(feed).some(id=>!particles.some(s=>s.id===id)))throw Error('Неизвестный компонент.')
 return {...equilibriumNewton(particles,independent,initial),warnings}
}
