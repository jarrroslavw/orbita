'use strict'
// Reduce augmented rows together so scaling a reaction scales log K too.
function checkNetwork(reactions){
 if(!reactions.length)throw Error('Добавь равновесия.')
 if(reactions.length>100)throw Error('До 100 равновесий за один расчёт.')
 const files=new Set(reactions.map(r=>r.file).filter(Boolean))
 if(files.size>1)throw Error('Выбери одну базу констант. Смешение баз отключено.')
 const species=[...new Map(reactions.flatMap(r=>r.parts.map(({s})=>[s.id,s]))).values()]
 const basis=[],independent=[],warnings=[]
 for(const [index,r] of reactions.entries()){
  if(r.standard!=='thermo')throw Error('№ '+(index+1)+'. Нужна термодинамическая K на моляльной шкале.')
  if(r.temp!==reactions[0].temp)throw Error('Разные температуры. Приведи константы к одной температуре.')
  const a=species.map(s=>r.parts.find(p=>p.s.id===s.id)?.nu||0)
  let k=r.k
  for(const b of basis){
   const f=a[b.pivot]
   for(let j=0;j<a.length;j++)a[j]-=f*b.a[j]
   k-=f*b.k
  }
  const pivot=a.reduce((p,x,i)=>Math.abs(x)>Math.abs(a[p])?i:p,0)
  const scale=a[pivot]
  if(Math.abs(scale)<1e-10){
   if(Math.abs(k)>1e-7)throw Error('Противоречие в реакции № '+(index+1)+'. Невязка цикла по lg K = '+k.toPrecision(6))
   warnings.push('№ '+(index+1)+' повторяет или следует из предыдущих уравнений. Исключена из базиса.')
  }else{
   basis.push({pivot,a:a.map(x=>x/scale),k:k/scale})
   independent.push(r)
  }
 }
 return {species,independent,warnings,basis}
}
function describeReaction(row){
 const {error,reaction:r}=Reactions.inspect(row)
 if(error)return '<p class="error">Только справка · '+esc(error)+'</p>'
 const rows=r.parts.map(({s,nu})=>[s.id,nu,s.z,num(s.mass,7)])
 return '<details class="speciesInfo"><summary>'+esc(r.family)+' · частицы и фазы</summary>'+
 table(['ID','ν','Заряд','г/моль'],rows)+r.parts.map(({s})=>'<p>'+esc([s.ru,s.en,...s.aliases].filter(Boolean).join(' · '))+
 (s.cod?' <a href="./#cod?q='+s.cod+'">COD '+s.cod+'</a>':'')+(s.cid?' <a href="./#db?cid='+s.cid+'">CID '+s.cid+'</a>':'')+'</p>').join('')+'</details>'
}
function networkReport(rows){
 try{
  const result=checkNetwork(rows.map((row,i)=>{
   if(!row)throw Error('Ожидание данных банка.')
   const {reaction,error}=Reactions.inspect(row)
   if(error)throw Error('№ '+(i+1)+'. '+error)
   return reaction
  }))
  return '<p>Независимых реакций · '+result.independent.length+'. Частиц · '+result.species.length+'. '+esc(result.warnings.join(' '))+'</p>'
 }catch(e){return '<p class="error">'+esc(e.message)+'</p>'}
}
