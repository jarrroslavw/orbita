// Keep drafts, MOL export and undo history untouched until the preview completes.
;(()=>{
 const run=$('optRun'),bar=$('optProgress'),phase=$('optPhase'),report=$('optResult')
 const speed=$('optSpeed'),button=$('relax'),finish=$('optFinish')
 const motion=matchMedia('(prefers-reduced-motion: reduce)')
 if(motion.matches)speed.value='0'
 let job
 function stop(message=''){
  if(!job)return
  job.worker.terminate()
  cancelAnimationFrame(job.frame)
  anchor=job.anchor
  job=null
  window.refinementPreview=null
  run.hidden=true
  $('viewport').classList.remove('refining')
  for(const root of [$('editBar'),$('build'),$('fitLayer'),$('sceneLayer')])root.inert=false
  button.disabled=!draft.bonds.length
  if(message)$('notice').textContent=message
  invalidate()
 }
 window.stopRefinement=()=>stop()
 function cancel(){stop('Оптимизация отменена. Координаты сохранены без изменений.')}
 $('optCancel').onclick=cancel
 addEventListener('hashchange',()=>stop())
 addEventListener('keydown',e=>{
  if(job&&['Delete','z','Z'].includes(e.key)){e.preventDefault();e.stopImmediatePropagation()}
  if(job&&e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();cancel()}
 },true)
 const fmt=(x,d)=>x.toFixed(d).replace('.',',')
 function show(r,target){
  report.replaceChildren()
  const row=(label,text)=>{
   const line=el('div')
   line.append(el('span',label),el('b',text))
   report.append(line)
  }
  const metric=(label,key,d,unit)=>row(label,fmt(r.before[key],d)+' → '+fmt(r.after[key],d)+unit)
  row(r.flat?'Схема 2D':'Геометрия 3D',r.steps?r.steps+' ит.':r.changed?'Прямая подгонка':'Без шага')
  metric('Длины','bond',3,' Å')
  if(r.angles)metric('Углы','angle',2,'°')
  if(target)metric(sym(draft.atoms[target.k][0])+(target.k+1),'local',3,'°')
  if(target)report.append(el('small',target.name+' · отклонение центра'))
  const notes=[r.changed?'Можно отменить.':'Координаты оставлены без изменений.']
  if(r.limited)notes.push('Сохранён лучший шаг без ухудшения формы центра.')
  if(r.reason==='limit')notes.push('Достигнут предел итераций.')
  if(r.reason==='stalled')notes.push('Дальнейший шаг не улучшил результат.')
  if(r.after.angle>r.before.angle+.005)notes.push('Общая ошибка уменьшилась, отклонение углов выросло.')
  if(r.untyped)notes.push('Центров без угловой модели — '+r.untyped+'.')
  if(r.unknown)notes.push('Есть условные радиусы 1,12 Å.')
  report.append(el('small',notes.join(' ')))
  report.hidden=false
 }
 function play(r,goal){
  const {frames}=r,last=frames.at(-1)
  function apply(){
   const lifted=job.lift
   stop()
   if(r.changed)change(()=>{
    draft.atoms.forEach((a,i)=>a.splice(1,3,...last.subarray(3*i,3*i+3)))
    if(lifted)draft.from2D=false
    anchor=null
   })
   show(r,goal)
  }
  if(!r.changed||!job.ms){apply();return}
  const view=window.refinementPreview
  // Parameterize the accepted solver states by cumulative displacement so
  // tightly spaced final iterations do not cause a long apparent pause.
  const arc=[0]
  for(let j=1;j<frames.length;j++){
   const d=frames[j].reduce((s,v,k)=>s+(v-frames[j-1][k])**2,0)
   arc.push(arc.at(-1)+Math.sqrt(d))
  }
  const ms=job.ms,initial=job.anchor
  let start
  function animate(now){
   if(!job||mode!=='build'){stop();return}
   start??=now
   const t=Math.min(1,(now-start)/ms),u=t*t*(3-2*t),distance=u*arc.at(-1)
   if(t>=1){apply();return}
   let j=1
   while(j<arc.length-1&&arc[j]<distance)j++
   const p=(distance-arc[j-1])/(arc[j]-arc[j-1]||1)
   view.atoms.forEach((a,i)=>{
    for(let h=0;h<3;h++){
     const k=3*i+h
     a[h+1]=(1-p)*frames[j-1][k]+p*frames[j][k]
    }
   })
   // Ease away from a manually panned camera into the normal fitted view.
   anchor=null
   if(initial&&initial.W===canvas.clientWidth&&initial.H===canvas.clientHeight){
    const {W,H,n}=initial
    const C=[1,2,3].map(k=>view.atoms.reduce((s,a)=>s+a[k],0)/n)
    const R=Math.max(1.4,...view.atoms.map(a=>Math.hypot(...C.map((v,k)=>a[k+1]-v))))
    const S=Math.min(W*.45,(H-(W<560?162:145))*.5)/(R+.45)
    anchor={W,H,n,C:C.map((v,k)=>initial.C[k]*(1-u)+v*u),S:initial.S*(1-u)+S*u}
   }
   bar.value=t
   phase.textContent='Выравнивание · '+Math.floor(t*100)+'%'
   invalidate()
   job.frame=requestAnimationFrame(animate)
  }
  finish.onclick=apply
  job.frame=requestAnimationFrame(animate)
 }
 function begin(){
  if(job||!draft.bonds.length||drag)return
  const pins=$('optPin').checked?picked.slice():[]
  const goal=fitLayer.goal()
  const target=$('optTarget').checked?goal:null
  const style=$('fitStyle').value
  const explicit=style!=='off'&&(style!=='geometry'||$('fitTemplate').value!=='auto')
  const monitor=target||(explicit||goal?.rms<=.1?goal:null)
  const lift=!$('optLiftRow').hidden&&$('optLift').checked
  const note=$('notice')
  if($('optPin').checked&&!pins.length){note.textContent='Выбери атомы для фиксации.';return}
  if($('optTarget').checked&&!target){note.textContent='Выбери центр с доступной формой в «Окружении атома».';return}
  note.textContent=''
  let worker
  try{worker=new Worker('opt-worker.js?v=9ac71ebbaf19')}
  catch{note.textContent='Браузер не запустил модуль оптимизации.';return}
  job={worker,anchor,lift,ms:+speed.value}
  window.refinementPreview=structuredClone(draft)
  spin=false;$('spin').classList.remove('on')
  report.hidden=true;run.hidden=false;button.disabled=true
  $('viewport').classList.add('refining')
  for(const root of [$('editBar'),$('build'),$('fitLayer'),$('sceneLayer')])root.inert=true
  phase.textContent='Расчёт…'
  bar.removeAttribute('value')
  finish.onclick=()=>{job.ms=0;phase.textContent='Без анимации'}
  $('optCancel').focus({preventScroll:true})
  if($('viewport').getBoundingClientRect().bottom<120)$('viewport').scrollIntoView({block:'center',behavior:'instant'})
  worker.onerror=()=>{if(job?.worker===worker)stop('Ошибка модуля оптимизации. Координаты сохранены.') }
  worker.onmessage=({data})=>{
   if(job?.worker!==worker)return
   if(data.error){stop(data.error);return}
   if(data.result){worker.terminate();play(data.result,monitor)}
   else phase.textContent='Расчёт · '+data.step
  }
  worker.postMessage({record:draft,options:{pins,target,monitor,lift,radii}})
 }
 button.onclick=begin
})()
