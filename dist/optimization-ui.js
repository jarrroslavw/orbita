// Keep drafts, MOL export and undo history untouched until the preview completes.
;(()=>{
 const run=$('optRun'),bar=$('optProgress'),phase=$('optPhase'),report=$('optResult')
 const speed=$('optSpeed'),button=$('relax'),finish=$('optFinish')
 const motion=matchMedia('(prefers-reduced-motion: reduce)')
 if(motion.matches)speed.value='0'
 const field=$('optMode'),count=$('ffCount')
 function settings(){
  const local=field.value==='local',pose=field.value==='pose'
  $('localSettings').hidden=!local&&!pose
  $('templateRow').hidden=pose
  $('localSettings').classList.toggle('poseSettings',pose)
  $('ffSettings').hidden=local||pose
  button.textContent=pose?'Минимизировать энергию':local?'Оптимизировать геометрию':'Найти конформеры'
  $('relaxHint').textContent=pose?'Из текущих XYZ · нужны явные H. Энергия в ккал/моль.':local?'Длины, углы, плоскости и близкие контакты. Без расчёта энергии.':'Расчёт на устройстве · энергия в ккал/моль'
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
  finish.onclick=null;finish.hidden=false;$('pausePose').onclick=null
  $('pausePose').hidden=true;run.classList.remove('trajectory')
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
  const temp=el('input')
  temp.type='number';temp.min='0.01';temp.max='10000';temp.step='any';temp.id='boltzmannT'
  temp.value=search.temperature??298.15
  const label=el('label','Температура, K')
  label.append(temp)
  report.append(label)
  const list=el('section');list.className='ffList weights'
  const header=el('div')
  for(const s of ['№','E','ΔE','Доля'])header.append(el('span',s))
  list.append(header)
  items.forEach((entry,i)=>{
   const row=el('button')
   row.setAttribute('aria-pressed',i===index)
   for(const s of [i+1,fmt(entry.energy,3),fmt(entry.energy-items[0].energy,3),'—'])row.append(el('span',String(s)))
   row.onclick=()=>{
    if(job||i===index||report.hidden)return
    start(null)
    choose(search,i,axisIndex)
   }
   list.append(row)
  })
  temp.oninput=()=>{
   const w=temp.validity.valid&&conformers.populations(items.map(a=>a.energy),temp.valueAsNumber)
   if(w)search.temperature=temp.valueAsNumber
   temp.setAttribute('aria-invalid',String(!w))
   items.forEach((_,i)=>list.children[i+1].lastChild.textContent=w?fmt(100*w[i],1)+'%':'—')
  }
  temp.oninput()
  report.append(list,el('small','E и ΔE в ккал/моль. Доли Больцмана по найденным минимумам при равных весах, без энтропии и растворителя.'),el('small','Нажми на строку для просмотра. Совпадения до 0,25 Å по тяжёлым атомам объединены.'))
  if(field==='MMFF94'&&!search.params){
   const analyze=el('button','Разложить торсионную энергию')
   analyze.id='typeTorsions'
   analyze.onclick=()=>launchPose({analyze:true},terms=>{
    search.params=terms
    showSearch(search,index,axisIndex)
   })
   report.append(analyze)
  }
  axesPanel(item,field,axisIndex,search.params)
  report.hidden=false
  list.scrollTop=Math.max(0,list.children[index+1].offsetTop-list.children[1].offsetTop-44)
 }
 function axesPanel(item,field,axisIndex=0,params){
  const axes=conformers.torsions(item.record)
  axes.forEach(a=>conformers.assign(a,params))
  if(params?.length){
   const box=el('details'),groups=new Map()
   let total=0,skipped=0
   for(const {ids,coeff} of params){
    const phi=spatial.measure('torsion',ids.map(i=>item.record.atoms[i].slice(1,4)))
    if(phi==null){skipped++;continue}
    const e=conformers.contribution({typed:[{phi,coeff}]},field)
    const key=ids.slice(1,3).sort((a,b)=>a-b).map(i=>sym(item.record.atoms[i][0])+(i+1)).join('–')
    groups.set(key,(groups.get(key)||0)+e)
    total+=e
   }
   box.id='torsionTerms'
   box.append(el('summary','Торсии MMFF94 · '+fmt(total,3)+' ккал/моль'))
   box.append(el('small','Вклад по центральным связям · OpenChemLib'+(skipped?' · пропущено '+skipped:'')))
   for(const [name,e] of groups)box.append(el('div',name+' · '+fmt(e,4)))
   report.append(box)
  }
  if(axes.length){
   if(!params&&axes.every(a=>a.alkane&&a.terms.length===9)){
    const total=axes.reduce((sum,axis)=>sum+conformers.contribution(axis,field),0)
    report.append(el('small','Сумма торсионных вкладов '+fmt(total,3)+' ккал/моль'))
   }
   const picker=el('select')
   picker.id='ffAxis';picker.setAttribute('aria-label','Торсионный угол')
   const name=i=>sym(item.record.atoms[i][0])+(i+1)
   axes.forEach(({ids},k)=>picker.add(new Option(ids.map(name).join('–'),k)))
   picker.selectedIndex=Math.min(axisIndex,axes.length-1)
   const details=el('section'),scan=el('section')
   scan.id='scanArea'
   picker.onchange=()=>{
    axisIndex=picker.selectedIndex
    const axis=axes[axisIndex],v=conformers.contribution(axis,field)
    highlight=axis.ids;invalidate()
    scan.replaceChildren()
    if(field==='MMFF94')scanControls(scan,axis)
    details.replaceChildren(el('b','Двугранный угол '+fmt(axis.phi,1)+'°'))
    if(v==null){
     details.append(el('small','Торсионные члены учтены в общей энергии. Отдельный вклад для этой связи не определён.'))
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
   report.append(picker,details,scan)
   picker.onchange()
  }else report.append(el('small','Нет открытых одинарных связей с определённым двугранным углом.'))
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
   if(r.scan){r.scan();return}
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
  if(field.value==='pose'){
   const pins=$('optPin').checked?picked.slice():[]
   if($('optPin').checked&&!pins.length){$('notice').textContent='Выбери атомы для фиксации.';return}
   launchPose({pins})
   return
  }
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
 function curve(values,label,selected=-1){
  const c=el('canvas');c.className='posePlot'
  c.width=550;c.height=148;c.setAttribute('aria-label',label)
  const ctx=c.getContext('2d'),valid=values.filter(Number.isFinite)
  const lo=Math.min(...valid),hi=Math.max(...valid)
  const x=i=>14+i*522/Math.max(1,values.length-1),y=v=>130-110*(v-lo)/(hi-lo||1)
  ctx.strokeStyle='#263c53';ctx.lineWidth=2
  for(const v of [20,75,130]){ctx.beginPath();ctx.moveTo(14,v);ctx.lineTo(536,v);ctx.stroke()}
  ctx.strokeStyle='#83e4cd';ctx.lineWidth=4;ctx.beginPath()
  let gap=true
  values.forEach((v,i)=>{
   if(!Number.isFinite(v)){gap=true;return}
   if(gap)ctx.moveTo(x(i),y(v));else ctx.lineTo(x(i),y(v))
   gap=false
  })
  ctx.stroke()
  if(selected>=0&&Number.isFinite(values[selected])){
   ctx.fillStyle='#ff9268';ctx.beginPath();ctx.arc(x(selected),y(values[selected]),8,0,2*Math.PI);ctx.fill()
  }
  return c
 }
 function scanControls(root,axis){
  const spacing=el('select');spacing.id='scanStep';spacing.setAttribute('aria-label','Шаг сканирования')
  for(const v of [60,30,15])spacing.add(new Option(v+'°',v))
  spacing.value='30'
  const startScan=el('button','Сканировать');startScan.id='scanRun'
  const row=el('div'),box=el('section')
  row.append(spacing,startScan)
  root.append(el('b','Релаксированное сканирование'),el('small','Фиксируется только угол. Остальные координаты свободны.'),row,box)
  startScan.onclick=()=>launchPose({axis:axis.ids,spacing:+spacing.value},points=>{
   const good=points.filter(p=>p.reason==='converged')
   if(!good.length){box.replaceChildren(el('small','Нет сошедшихся точек.'));return}
   const low=Math.min(...good.map(p=>p.energy))
   const values=points.map(p=>p.reason==='converged'?p.energy-low:null)
   const select=el('select');select.id='scanPoint';select.setAttribute('aria-label','Точка профиля')
   points.forEach((p,i)=>{
    const option=new Option(p.goal+'° · '+(values[i]===null?'нет сходимости':'ΔE '+fmt(values[i],3)),i)
    option.disabled=values[i]===null
    select.add(option)
   })
   select.selectedIndex=values.indexOf(0)
   const plot=el('section'),apply=el('button','Применить выбранную позу')
   apply.id='scanApply'
   select.onchange=()=>{
    const i=select.selectedIndex
    plot.replaceChildren(curve([...values,values[0]],'Энергия после релаксации',i),
     el('small','−180°  ·  0°  ·  +180°   /   ΔE до '+fmt(Math.max(...values),2)+' ккал/моль'),
     el('small','Сошлось '+good.length+' из '+points.length+' · E '+fmt(points[i].energy,3)+' ккал/моль'))
   }
   select.onchange()
   apply.onclick=()=>{
    const p=points[select.selectedIndex]
    const record=structuredClone(draft)
    record.atoms.forEach((a,i)=>a.splice(1,3,...p.x.subarray(3*i,3*i+3)))
    const frames=[Float64Array.from(draft.atoms.flatMap(a=>a.slice(1,4))),p.x]
    start(null)
    play({changed:true,frames,record,scan:()=>{
     report.replaceChildren(el('b','MMFF94 · '+p.goal+'°'),el('small','E '+fmt(p.energy,3)+' ккал/моль · угол зафиксирован'))
     report.hidden=false;highlight=axis.ids;invalidate()
    }})
   }
   box.replaceChildren(plot,select,apply)
  })
 }
 function launchPose(options,onScan){
  const note=$('notice')
  note.textContent=''
  try{conformers.validate(draft,'MMFF94',1)}catch(e){note.textContent=e.message;return}
  if(draft.from2D&&draft.atoms.every(a=>!a[3])){note.textContent='Для минимизации нужны 3D-координаты. Сначала построй 3D или найди конформер.';return}
  if(options.pins?.length===draft.atoms.length){note.textContent='Освободи хотя бы один атом.';return}
  let worker
  try{worker=new Worker('pose-worker.js?v=06d93ce12753')}catch{note.textContent='Не удалось открыть модуль MMFF94.';return}
  start(worker)
  const active=job,frames=[],pause=$('pausePose')
  let answer,index=0,elapsed=0,lastTime,paused=false
  phase.textContent='MMFF94 · подготовка'
  if(onScan)finish.hidden=true
  else{
   pause.hidden=!active.ms
   pause.textContent='Пауза'
   run.classList.add('trajectory')
   pause.onclick=()=>{
    paused=!paused;lastTime=undefined
    pause.textContent=paused?'Продолжить':'Пауза'
   }
  }
  finish.onclick=()=>{active.ms=0;paused=false;phase.textContent='Завершение…'}
  function complete(){
   const {pose:r,terms}=answer
   stop()
   if(r.step)change(()=>{
    draft.atoms.forEach((a,i)=>a.splice(1,3,...r.x.subarray(3*i,3*i+3)))
    anchor=null
   })
   const reason={converged:'Достигнута сходимость',limit:'Предел итераций',stalled:'Шаг остановлен до сходимости'}
   report.replaceChildren(el('b','MMFF94 · '+r.step+' шагов'),
    el('small',fmt(r.before,4)+' → '+fmt(r.energy,4)+' ккал/моль'),
    curve(frames.map(f=>f.energy),'Энергия по принятым шагам',r.step),
    el('small',reason[r.reason]+' · RMS градиента '+fmt(r.rms,5)+' ккал/(моль·Å)'))
   highlight=null
   axesPanel({record:draft},'MMFF94',0,terms)
   report.hidden=false;invalidate()
  }
  // The queue contains every accepted state including the exact input at step zero.
  // Drive the camera preview from adjacent iterates, never a start/end morph.
  function tick(time){
   if(job!==active)return
   if(answer&&(!active.ms||index===frames.length-1&&!paused)){complete();return}
   if(!paused&&active.ms&&frames.length){
    const duration=active.ms===4000?85:26
    if(index+1<frames.length)elapsed+=Math.min(time-(lastTime??time),2*duration)
    while(elapsed>=duration&&index+1<frames.length){index++;elapsed-=duration}
    const a=frames[index],b=frames[index+1]||a,t=Math.min(1,elapsed/duration)
    window.refinementPreview.atoms.forEach((atom,i)=>{
     for(let h=0;h<3;h++){
      const k=i*3+h
      atom[1+h]=a.x[k]+t*(b.x[k]-a.x[k])
     }
    })
    phase.textContent='Шаг '+a.step+' · '+fmt(a.energy,4)+' ккал/моль'
    if(answer)bar.value=index/Math.max(1,answer.pose.step)
    invalidate()
   }
   lastTime=time
   active.frame=requestAnimationFrame(tick)
  }
  worker.onerror=()=>{if(job===active)stop('Не удалось выполнить расчёт MMFF94.')}
  worker.onmessage=({data})=>{
   if(job!==active)return
   if(data.error){stop(data.error);return}
   if(data.phase)phase.textContent=data.phase
   if(data.frame)frames.push(data.frame)
   if(data.pose){answer=data;worker.terminate()}
   if(data.analysis){stop();onScan(data.analysis)}
   if(data.points){stop();onScan(data.points)}
  }
  if(!onScan)active.frame=requestAnimationFrame(tick)
  worker.postMessage({record:draft,...options})
 }

 button.onclick=begin
})()
