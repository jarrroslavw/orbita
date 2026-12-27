// Keep drafts, MOL export and undo history untouched until the preview completes.
;(()=>{
 const run=$('optRun'),bar=$('optProgress'),phase=$('optPhase'),report=$('optResult')
 const speed=$('optSpeed'),button=$('relax'),finish=$('optFinish')
 const motion=matchMedia('(prefers-reduced-motion: reduce)')
 if(motion.matches)speed.value='0'
 const field=$('optMode'),count=$('ffCount')
 function settings(){
  const local=field.value==='local'
  $('localSettings').hidden=!local
  $('ffSettings').hidden=local
  button.textContent=local?'Оптимизировать геометрию':'Найти конформеры'
  $('relaxHint').textContent=local?'Длины, углы, плоскости и близкие контакты. Без расчёта энергии.':'Расчёт на устройстве · энергия в ккал/моль'
  report.hidden=true;invalidate()
 }
 field.onchange=count.onchange=settings
 let job,highlight
 window.paintTorsion=()=>{
  if(job||report.hidden||!highlight||drag?.group)return
  const sites=highlight.map(i=>positions[i])
  if(sites.some(p=>!p))return
  ctx.save()
  ctx.lineWidth=2;ctx.strokeStyle='#81efd4'
  ctx.setLineDash([4,4]);ctx.beginPath()
  for(const p of sites)ctx.lineTo(p.x,p.y)
  ctx.stroke();ctx.setLineDash([])
  sites.forEach((p,k)=>{
   ctx.strokeStyle=k===1||k===2?'#81efd4':'#ffac83'
   ctx.beginPath();ctx.arc(p.x,p.y,p.r+5,0,Math.PI*2);ctx.stroke()
  })
  ctx.restore()
 }
 function stop(message=''){
  if(!job)return
  job.worker?.terminate()
  cancelAnimationFrame(job.frame)
  anchor=job.anchor
  report.hidden=job.hidden
  job=null
  finish.onclick=null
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
  report.replaceChildren();highlight=null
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
 function showSearch(search,index,axisIndex=0){
  report.replaceChildren();highlight=null
  const {items,field,version,hits,generated,count,added}=search
  const item=items[index]
  report.append(el('b',field+' · RDKit '+version))
  report.append(el('small','Стартов '+count+' · получено '+generated+' · сошлось '+hits.length+' · разных '+items.length+(added?' · добавлено H '+added:'')))
  const list=el('section');list.className='ffList'
  const header=el('div')
  for(const s of ['№','E, ккал/моль','ΔE'])header.append(el('span',s))
  list.append(header)
  items.forEach((entry,i)=>{
   const row=el('button')
   row.setAttribute('aria-pressed',i===index)
   for(const s of [i+1,fmt(entry.energy,3),fmt(entry.energy-items[0].energy,3)])row.append(el('span',String(s)))
   row.onclick=()=>{
    if(job||i===index||report.hidden)return
    start(null)
    choose(search,i,axisIndex)
   }
   list.append(row)
  })
  report.append(list,el('small','Нажми на строку для просмотра. Совпадения до 0,25 Å по тяжёлым атомам объединены.'))
  const axes=conformers.torsions(item.record)
  if(axes.length){
   if(axes.every(a=>a.alkane&&a.terms.length===9)){
    const total=axes.reduce((sum,axis)=>sum+conformers.contribution(axis,field),0)
    report.append(el('small','Сумма торсионных вкладов '+fmt(total,3)+' ккал/моль'))
   }
   const picker=el('select')
   picker.id='ffAxis';picker.setAttribute('aria-label','Торсионный угол')
   const name=i=>sym(item.record.atoms[i][0])+(i+1)
   axes.forEach(({ids},k)=>picker.add(new Option(ids.map(name).join('–'),k)))
   picker.selectedIndex=Math.min(axisIndex,axes.length-1)
   const details=el('section')
   picker.onchange=()=>{
    axisIndex=picker.selectedIndex
    const axis=axes[axisIndex],v=conformers.contribution(axis,field)
    highlight=axis.ids;invalidate()
    details.replaceChildren(el('b','Двугранный угол '+fmt(axis.phi,1)+'°'))
    if(v==null){
     details.append(el('small','Торсионные члены учтены в общей энергии. Отдельный вклад доступен для ациклических алканов.'))
     return
    }
    details.append(el('small','Торсионный вклад связи '+fmt(v,3)+' ккал/моль'))
    const chart=el('canvas')
    chart.width=560;chart.height=200;chart.id='ffPlot'
    chart.setAttribute('aria-label','Торсионный вклад при жёстком вращении от −180 до 180 градусов')
    const ctx=chart.getContext('2d')
    const series=Array.from({length:181},(_,i)=>conformers.contribution(axis,field,2*i-180-axis.phi))
    const low=Math.min(...series),high=Math.max(...series)
    const y=e=>144-115*(e-low)/(high-low||1)
    ctx.strokeStyle='#394e68';ctx.lineWidth=2
    ctx.beginPath();ctx.moveTo(24,144);ctx.lineTo(536,144);ctx.stroke()
    ctx.fillStyle='#abbcd3';ctx.font='22px system-ui'
    ctx.fillText('−180°',12,183);ctx.fillText('0°',270,183);ctx.fillText('180°',492,183)
    ctx.strokeStyle='#87dfce';ctx.lineWidth=4;ctx.beginPath()
    series.forEach((e,i)=>ctx.lineTo(24+512*i/180,y(e)));ctx.stroke()
    ctx.beginPath();ctx.arc(24+512*(axis.phi+180)/360,y(v),8,0,Math.PI*2);ctx.fillStyle='#ff906d';ctx.fill()
    details.append(chart,el('small','Жёсткое вращение · от '+fmt(low,2)+' до '+fmt(high,2)+' ккал/моль. Только торсионный член. Точка показывает текущий угол.'))
   }
   report.append(picker,details)
   picker.onchange()
  }else report.append(el('small','Нет открытых одинарных связей с определённым двугранным углом.'))
  report.hidden=false
  list.scrollTop=Math.max(0,list.children[index+1].offsetTop-list.children[1].offsetTop-44)
 }
 function choose(search,index,axisIndex=0){
  const record=structuredClone(search.items[index].record)
  conformers.align(record,draft)
  const source=draft.atoms.map(a=>a.slice(1,4))
  for(let i=source.length;i<record.atoms.length;i++){
   const bond=record.bonds.find(([a,b])=>a===i||b===i)
   const parent=bond[0]===i?bond[1]:bond[0]
   source.push(source[parent]||record.atoms[i].slice(1,4))
  }
  const frames=[Float64Array.from(source.flat()),Float64Array.from(record.atoms.flatMap(a=>a.slice(1,4)))]
  window.refinementPreview=structuredClone(record)
  play({frames,changed:true,record,search,index,axisIndex})
 }
 function play(r,goal){
  const {frames}=r,last=frames.at(-1)
  function apply(){
   const lifted=job.lift
   stop()
   if(r.changed)change(()=>{
    if(r.record)draft=structuredClone(r.record)
    else draft.atoms.forEach((a,i)=>a.splice(1,3,...last.subarray(3*i,3*i+3)))
    if(lifted)draft.from2D=false
    anchor=null
   })
   if(r.search)showSearch(r.search,r.index,r.axisIndex)
   else show(r,goal)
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
   if(initial&&initial.n===view.atoms.length&&initial.W===canvas.clientWidth&&initial.H===canvas.clientHeight){
    const {W,H,n}=initial
    const C=[1,2,3].map(k=>view.atoms.reduce((s,a)=>s+a[k],0)/n)
    const R=Math.max(1.4,...view.atoms.map(a=>Math.hypot(...C.map((v,k)=>a[k+1]-v))))
    const S=Math.min(W*.45,(H-(W<560?162:145))*.5)/(R+.45)
    anchor={W,H,n,C:C.map((v,k)=>initial.C[k]*(1-u)+v*u),S:initial.S*(1-u)+S*u}
   }
   bar.value=t
   phase.textContent=(r.search?'Переход · ':'Выравнивание · ')+Math.floor(t*100)+'%'
   invalidate()
   job.frame=requestAnimationFrame(animate)
  }
  finish.onclick=apply
  job.frame=requestAnimationFrame(animate)
 }
 function start(worker,lift=false){
  job={worker,anchor,lift,ms:+speed.value,hidden:report.hidden}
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
 }
 function begin(){
  if(job||!draft.bonds.length||drag)return
  const ff=field.value!=='local'
  if(ff){
   try{conformers.validate(draft,field.value,+count.value)}
   catch(e){$('notice').textContent=e.message;return}
  }
  const pins=$('optPin').checked?picked.slice():[]
  const goal=fitLayer.goal()
  const target=$('optTarget').checked?goal:null
  const style=$('fitStyle').value
  const explicit=style!=='off'&&(style!=='geometry'||$('fitTemplate').value!=='auto')
  const monitor=target||(explicit||goal?.rms<=.1?goal:null)
  const lift=!$('optLiftRow').hidden&&$('optLift').checked
  const note=$('notice')
  if(!ff&&$('optPin').checked&&!pins.length){note.textContent='Выбери атомы для фиксации.';return}
  if(!ff&&$('optTarget').checked&&!target){note.textContent='Выбери центр с доступной формой в «Окружении атома».';return}
  note.textContent=''
  let worker
  try{worker=new Worker(ff?'force-worker.js?v=5d62419ad337':'opt-worker.js?v=9ac71ebbaf19')}
  catch{note.textContent='Браузер не запустил модуль оптимизации.';return}
  start(worker,lift)
  worker.onerror=()=>{if(job?.worker===worker)stop('Ошибка модуля оптимизации. Координаты сохранены.') }
  worker.onmessage=({data})=>{
   if(job?.worker!==worker)return
   if(data.error){stop(data.error);return}
   if(data.phase){phase.textContent=data.phase;return}
   if(data.search){
    worker.terminate()
    try{choose(conformers.prepare(data.search,draft,parseMol),0)}
    catch(e){stop(e.message)}
    return
   }
   if(data.result){worker.terminate();play(data.result,monitor)}
   else phase.textContent='Расчёт · '+data.step
  }
  if(ff)worker.postMessage({block:molBlock({...draft,dim:draft.from2D&&draft.atoms.every(a=>a[3]===0)?2:3}),field:field.value,count:+count.value})
  else worker.postMessage({record:draft,options:{pins,target,monitor,lift,radii}})
 }
 button.onclick=begin
})()
