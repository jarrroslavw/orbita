'use strict'
// One viewer per solve. Displayed steps always come from the actual reaction basis.
function mountCoordination(panel,series){
 const q=sel=>panel.querySelector(sel)
 const display=f=>Species.get(f).display
 const ligand=g=>CoordinationSeries.ligands.get(g.ligand)
 const symbol=g=>ligand(g)?.symbol||display(g.ligand)
 const title=g=>display(g.metal)+' + '+symbol(g)
 const name=(g,s)=>ComplexStructures.resolve(g,s)?.name||display(s.form)
 const amount=s=>num(s.molal*1000,6)
 const percent=x=>num(100*x,5)+' %'
 const choices=series.map((g,i)=>'<option value="'+i+'">'+esc(title(g))+'</option>').join('')
 panel.innerHTML='<div class="seriesHead"><select aria-label="Металл и лиганд">'+choices+'</select><strong></strong></div>'+
  '<div class="coordStage"><canvas tabindex="0" aria-label="Модель комплекса. Вращай стрелками или перетаскиванием"></canvas>'+
  '<div class="coordTools"><button type="button">Центр</button><button type="button">Доноры</button><button type="button">Полиэдр</button><button type="button">Угол</button><button type="button">Сброс</button></div><select aria-label="Угол между донорами" hidden></select></div>'+
  '<div class="stepReadout" aria-live="polite"></div>'+
  '<div class="navSteps"><button aria-label="Предыдущая форма">←</button><strong></strong><button aria-label="Следующая форма">→</button></div>'+
  '<div class="stepPlot" aria-label="Доли всего металла"></div><p class="remainder"></p>'+
  '<details><summary>Данные и источники</summary><div class="evidence"></div></details>'
 const canvas=q('canvas'),select=q('select'),stage=q('.coordStage')
 const pair=q('.coordStage select')
 const [center,donors,poly,angles,reset]=panel.querySelectorAll('.coordTools button')
 const [prev,next]=panel.querySelectorAll('.navSteps button')
 const initial={angle:.54,tilt:-.42,zoom:1,labels:false,picked:[0]}
 const view={...initial}
 const labels={1:'H',6:'C',7:'N',8:'O',17:'Cl',28:'Ni',29:'Cu',47:'Ag'}
 const colors={1:'#dfebff',6:'#586e90',7:'#558cff',8:'#ff6556',17:'#62dc9b',28:'#52d6c2',29:'#ff9e67',47:'#c1d1ee'}
 let g,steps,index,scene,shape,points=[],layer='center'
 function underlay(ctx,positions,w,h,scale){
  ctx.save();ctx.lineWidth=1
  ctx.strokeStyle='#adcaff26'
  for(const r of [.39,.406]){
   ctx.beginPath();ctx.arc(w/2,h/2-10,Math.min(h,w)*r,0,Math.PI*2);ctx.stroke()
   ctx.setLineDash([2,6])
  }
  ctx.setLineDash([])
  if(layer==='angles'){
   const {i,j,actual}=shape.pairs[+pair.value]
   const c=positions[0],a=positions[shape.links[i].i],b=positions[shape.links[j].i]
   // Project a circular arc in the bond plane. For opposite directions
   // use a perpendicular in the screen plane (the plane is not unique).
   const u=[a.x-c.x,a.y-c.y].map(x=>x/shape.lengths[i])
   const v=[b.x-c.x,b.y-c.y].map(x=>x/shape.lengths[j])
   const theta=actual*Math.PI/180,ratio=scale/Math.max(1e-8,Math.hypot(...u))
   const t=Math.abs(Math.sin(theta))<1e-7?[-u[1]*ratio,u[0]*ratio]:v.map((x,k)=>(x-u[k]*Math.cos(theta))/Math.sin(theta))
   ctx.beginPath()
   for(let k=0;k<=48;k++){
    const phi=theta*k/48
    const [x,y]=u.map((d,j)=>1.25*(d*Math.cos(phi)+t[j]*Math.sin(phi)))
    ctx.lineTo(c.x+x,c.y+y)
   }
   ctx.strokeStyle='#ffad7c';ctx.lineWidth=2.4;ctx.stroke()
  }
  if(layer==='poly'){
   const c=positions[0]
   const sites=shape.links.map(({i},k)=>{
    const v=positions[i],factor=2/shape.lengths[k]
    return {x:c.x+(v.x-c.x)*factor,y:c.y+(v.y-c.y)*factor,z:v.z}
   })
   for(const face of shape.faces){
    ctx.beginPath()
    face.forEach((i,j)=>{const p=sites[i];if(j)ctx.lineTo(p.x,p.y);else ctx.moveTo(p.x,p.y)})
    ctx.closePath()
    ctx.fillStyle=face.reduce((z,i)=>z+sites[i].z,0)>0?'#62ceff36':'#6784ff1c'
    ctx.strokeStyle='#84d9ffbd';ctx.lineWidth=1.4;ctx.fill();ctx.stroke()
   }
  }
  ctx.restore()
 }
 function draw(){
  if(!canvas.isConnected){resize.disconnect();return}
  if(!scene)return
  points=paintStructure(canvas,scene,view,false,{color:n=>colors[n],label:(n,i)=>{
   const k=shape.links.findIndex(l=>l.i===i)
   return layer==='angles'&&k>=0?labels[n]+(k+1):labels[n]
  },underlay}).positions
 }
 function highlight(mode){
  layer=mode
  for(const [btn,key] of [[center,'center'],[donors,'donors'],[poly,'poly'],[angles,'angles']])btn.setAttribute('aria-pressed',String(mode===key))
  view.picked=mode==='center'?[0]:mode==='donors'?[...scene.donors,...scene.solvent]:[]
  pair.hidden=mode!=='angles'
  if(mode==='angles'){
   const {i,j}=shape.pairs[+pair.value]
   view.picked=[shape.links[i].i,shape.links[j].i]
  }
  if(mode==='poly')view.picked=[0,...scene.donors,...scene.solvent]
  view.labels=false
  draw()
 }
 rotatePanel(canvas,view,draw,(x,y)=>{
  const hit=points.filter(p=>Math.hypot(x-p.x,y-p.y)<=p.r+3).sort((a,b)=>b.z-a.z)[0]
  if(hit)highlight(hit.i===0?'center':'donors')
 })
 center.onclick=()=>highlight('center')
 donors.onclick=()=>highlight('donors')
 poly.onclick=()=>highlight('poly')
 angles.onclick=pair.onchange=()=>highlight('angles')
 reset.onclick=()=>{Object.assign(view,initial);highlight('center')}
 function choose(i){
  index=i
  const s=steps[i],record=ComplexStructures.resolve(g,s),l=ligand(g)
  prev.disabled=i===0;next.disabled=i===steps.length-1
  q('.navSteps strong').textContent=s.n?'Ступень '+s.n+' · '+symbol(g):'Свободный металл'
  panel.querySelectorAll('.stepPlot button').forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))
  panel.querySelectorAll('.bindingGroup:not([hidden]) tbody tr').forEach((r,j)=>r.classList.toggle('activeStep',i===j))
  stage.hidden=!record
  scene=record?ComplexStructures.scene(record):null
  let info='Для этой формы нет проверенной модели. По составу нельзя установить координационное число и расположение доноров.'
  if(record){
   shape=geometryFit.inspect(scene,0)
   const atom=i=>labels[scene.atoms[i][0]]
   const id=k=>atom(shape.links[k].i)+(k+1)
   pair.replaceChildren(...shape.pairs.map(({i,j,actual},k)=>new Option(id(i)+'–'+atom(0)+'–'+id(j)+' · '+num(actual,6)+'°',k)))
   poly.hidden=!shape.faces.length
   highlight(poly.hidden&&layer==='poly'?'center':layer)
   const donor=[record.count?record.count+' '+l.donor:'',record.water?record.water+' O воды':''].filter(Boolean).join(' + ')
   info='КЧ '+record.cn+' · '+record.shape+' · '+donor
   if(s.n)info+='<br>'+s.n+' × '+l.symbol+' · дентатность '+l.d
   if(record.ligand===CoordinationSeries.en&&s.n)info+=' · этилендиамин без H на схеме'
   if(!matchMedia('(prefers-reduced-motion: reduce)').matches)canvas.animate([{opacity:.65},{opacity:1}],{duration:220})
  }
  if(!record)canvas.getContext('2d').clearRect(0,0,canvas.width,canvas.height)
  if(!record&&s.n&&l)info+=' Свободный лиганд · '+l.name.toLowerCase()+'.'
  q('.stepReadout').innerHTML='<div class="coordName">'+esc(name(g,s))+'</div><p>'+info+'</p>'+
   '<div class="coordValues">'+[['ммоль/кг H₂O',amount(s)],['доля металла',percent(s.fraction)],['lg Kᵢ',num(s.step,6)],['lg βᵢ',num(s.beta,6)]].map(([k,v])=>'<div>'+v+'<span>'+k+'</span></div>').join('')+'</div>'
  q('.sources').innerHTML=(record?'<p>Идеальная модель Orbita. Длины условны. Вода на схеме не входит в число лигандов '+esc(symbol(g))+
   '. Показан один вариант расположения. Расчёт не определяет изомер. Грани соединяют направления на общей сфере. Запись COD при наличии относится к кристаллу.</p>'+structuralLinks(g,s):'')+
   (l?.cid?'<p><a target="_blank" rel="noopener" href="./#db?cid='+l.cid+'">Свободный лиганд · PubChem CID '+l.cid+' ↗</a></p>':'')
 }
 function changeSeries(){
  g=series[+select.value];steps=[g.free,...g.steps]
  q('.seriesHead strong').textContent='n̄ = '+num(g.average,5)
  q('.stepPlot').innerHTML=steps.map((s,i)=>'<button aria-label="'+esc(name(g,s)+' · '+percent(s.fraction))+'" title="'+esc(display(s.form))+'"><span><i style="height:'+Math.min(100,100*s.fraction)+'%"></i></span>'+s.n+'</button>').join('')
  q('.remainder').textContent='Столбцы · доля всего металла (0–100 %). В комплексах ряда '+percent(g.fraction)+', свободно '+percent(g.free.fraction)+(g.other?', в остальных формах '+percent(g.other):'')+'.'
  panel.querySelectorAll('.bindingGroup').forEach((el,i)=>el.hidden=i!==+select.value)
  const supported=steps.filter(s=>s.n&&ComplexStructures.resolve(g,s))
  const pool=supported.length?supported:g.steps
  choose(steps.indexOf(pool.reduce((a,b)=>a.fraction>b.fraction?a:b)))
 }
 q('.evidence').innerHTML='<div class="sources"></div>'+series.map(group=>'<div class="bindingGroup" hidden>'+
  table(['Форма','ммоль/кг','lg Kᵢ','lg βᵢ'],[group.free,...group.steps].map(s=>[s.form,amount(s),num(s.step,7),num(s.beta,7)]))+'</div>').join('')
 select.value=String(Math.max(0,series.findIndex(group=>group.steps.some(s=>ComplexStructures.resolve(group,s)))))
 select.onchange=changeSeries
 prev.onclick=()=>choose(index-1)
 next.onclick=()=>choose(index+1)
 q('.stepPlot').onclick=e=>{
  const b=e.target.closest('button')
  if(b)choose([...q('.stepPlot').children].indexOf(b))
 }
 const resize=new ResizeObserver(draw)
 changeSeries()
 resize.observe(canvas)
 return ()=>resize.disconnect()
}
