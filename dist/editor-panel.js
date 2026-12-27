// Reuse the same scene and geometry controls in the catalogue and editor.
const editorPanel=(()=>{
 const layer=$('fitStyle').parentElement,home=layer.parentElement,next=layer.nextElementSibling
 const viewport=$('viewport'),depth=$('depthDrag'),expand=$('expandView')
 const depthActive=()=>depth.getAttribute('aria-pressed')==='true'
 depth.onclick=()=>depth.setAttribute('aria-pressed',String(!depthActive()))
 expand.hidden=!document.fullscreenEnabled||!viewport.requestFullscreen
 expand.onclick=async()=>{
  try{
   if(document.fullscreenElement===viewport)await document.exitFullscreen()
   else await viewport.requestFullscreen()
  }catch{$('notice').textContent='Полноэкранный режим недоступен в этом браузере.'}
 }
 document.addEventListener('fullscreenchange',()=>{
  const active=document.fullscreenElement===viewport
  expand.title=active?'Выйти из полноэкранного режима':'На весь экран'
  expand.setAttribute('aria-label',expand.title)
  invalidate()
 })
 new ResizeObserver(()=>{if(mode==='build')invalidate()}).observe(viewport)
 const labelFor=i=>sym(draft.atoms[i][0])+(i+1)
 const first=$('pickAtom'),second=$('pickSecond')
 const buttons=[...$('bondOrders').children]
 let pickKey=''
 const centers=new WeakMap()
 function setCenter(record,index){centers.set(record,index)}
 function initialCenter(record){
  const index=centers.get(record)
  centers.delete(record)
  return record.atoms[index]?index:0
 }
 function moving(index){
  const coords=draft.atoms[index].slice(1,4)
  $('sceneTip').textContent=labelFor(index)+' · '+coords.map(x=>x.toFixed(2)).join('   /   ')+' Å'
  if(first.value===String(index))coords.forEach((x,i)=>$('coords').querySelectorAll('input')[i].value=+x.toFixed(4))
 }
 function mount(edit){
  if(!edit)depth.setAttribute('aria-pressed','false')
  if(edit)$('sceneLayer').append(layer)
  else home.insertBefore(layer,next)
  $('fitStyle').setAttribute('aria-label','Гибридизация и форма')
 }
 function select(ids){
  picked=ids;selection()
  if(ids.length===1&&$('fitCenter').value!==String(ids[0])){
   $('fitCenter').value=ids[0];$('fitCenter').onchange()
  }
 }
 function material(){
  $('placing').textContent=names[element-1]
  $('attach').textContent=(picked.length?'Присоединить ':'Добавить ')+sym(element)
  $('replace').textContent='Заменить на '+sym(element)
  for(const b of document.querySelectorAll('[data-z]'))b.setAttribute('aria-pressed',b.classList.contains('on'))
 }
 function sync(){
  const atoms=draft.atoms,k=targetAtom(),v=atoms[k],two=picked.length===2
  const i=bondIndex(),bond=draft.bonds[i],n=atoms.length
  const key=atoms.map(a=>a[0]).join(',')
  if(key!==pickKey||!first.options.length){
   pickKey=key
   for(const control of [first,second]){
    control.replaceChildren(new Option(control===first?'Выбрать атом':'Второй атом',''),
     ...atoms.map(([z],j)=>new Option(labelFor(j)+' · '+names[z-1],j)))
   }
  }
  first.value=picked[0]??'';second.value=picked[1]??''
  first.disabled=!n;second.disabled=!v||n<2
  for(const o of second.options)o.disabled=o.value!==''&&o.value===first.value
  $('sceneFormula').textContent=formula()
  $('sceneFormula').title=formula()
  const q=atoms.reduce((s,a)=>s+(a[4]||0),0)
  $('sceneLayer').hidden=!n
  depth.hidden=!n
  $('drawBond').hidden=n<2
  if(n<2)$('drawBond').setAttribute('aria-pressed','false')
  $('sceneCounts').textContent='Атомов '+n+' · связей '+draft.bonds.length+' · заряд '+(q>0?'+':'')+q
  $('sceneTip').textContent='Начни с выбора элемента'
  $('selectionTitle').textContent=two?'Пара атомов':v?'Выбранный атом':'Выделение'
  $('deselect').hidden=!v
  $('atomBadge').textContent=v?sym(v[0]):'+'
  $('atomBadge').style.setProperty('--element',v?palette(v[0]):'#7187a1')
  $('selectionName').textContent=two?picked.map(labelFor).join(' — '):v?names[v[0]-1]+' · '+labelFor(k):n?'Атом не выбран':'Новый черновик'
  let stats=n?'Выбери атом или добавь отдельный фрагмент.':'Добавь первый атом или открой MOL.'
  if(two){
   const u=atoms[picked[0]]
   const length=Math.hypot(...[1,2,3].map(d=>u[d]-v[d]))
   stats=(bond?'Порядок связи '+bond[2]:'Нет связи')+(draft.from2D&&atoms.every(a=>a[3]===0)?' · 2D':' · '+length.toFixed(3).replace('.',',')+' Å')
  }else if(v)stats='№ '+v[0]+' · соседей '+neighbors(k).length+' · заряд '+(v[4]||0)
  $('atomStats').textContent=stats
  $('atomFields').hidden=!v||two
  $('orderPanel').hidden=!n
  $('pick').textContent=two?'Новый атом присоединится к '+labelFor(k)+'.':''
  $('bondPanel').hidden=!two
  $('disconnect').hidden=$('disconnect').disabled=!bond
  $('connect').hidden=!!bond
  $('connect').textContent='Связать с порядком '+order
  $('bondOrders').hidden=!bond
  buttons.forEach((b,j)=>b.setAttribute('aria-pressed',j+1===bond?.[2]))
  $('write').disabled=$('blank').disabled=$('saturate').disabled=!n
  $('relax').disabled=!draft.bonds.length
  $('optLiftRow').hidden=!(draft.from2D&&atoms.every(a=>a[3]===0))
  if($('optLiftRow').hidden)$('optLift').checked=false
  $('remove').textContent=picked.length>1?'Удалить выделение ('+picked.length+')':'Удалить атом'
  $('atomActions').hidden=!v
  $('replace').hidden=picked.length>1
  if(picked.length>2){
   $('selectionTitle').textContent='Группа атомов'
   $('selectionName').textContent='Выбрано · '+picked.length
   $('atomStats').textContent='Тяни любой выделенный атом'
   $('atomFields').hidden=true
  }
  if(n)$('sceneTip').textContent=picked.length>1?'Тяни группу за атом · Esc снимает выделение':'Удерживай фон для рамки · ПКМ по связи уменьшает кратность'
  material()
 }
 first.onchange=()=>select(first.value===''?[]:[+first.value])
 second.onchange=()=>select(second.value===''?[+first.value]:[+first.value,+second.value])
 $('deselect').onclick=()=>select([])
 buttons.forEach((b,j)=>b.onclick=()=>{
  const i=bondIndex()
  if(i>=0&&draft.bonds[i][2]!==j+1)change(()=>{draft.bonds[i][2]=j+1;picked.forEach(check)})
 })
 window.addEventListener('keydown',e=>{
  if(mode!=='build'||e.defaultPrevented||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||$('work').classList.contains('studying'))return
  if(e.key==='Escape'&&!drag)select([])
 })
 return {mount,sync,material,select,moving,setCenter,initialCenter,depthActive}
})()

// Coordinates are CSS pixels. The canvas already accounts for the device pixel ratio.
const assembly = (() => {
  const tool = $('drawBond')
  let gesture = null
  let suppressClick = false
  $('palettePanel').addEventListener('click',e => {
    if (suppressClick && e.detail) {
      e.preventDefault()
      e.stopImmediatePropagation()
    }
    suppressClick = false
  },true)
  const linking = () => tool.getAttribute('aria-pressed') === 'true'
  tool.onclick = () => tool.setAttribute('aria-pressed', String(!linking()))

  function project(point) {
    const [x,y,z] = point.map((value,i) => value - anchor.C[i])
    const depth = z*Math.cos(angle) - x*Math.sin(angle)
    return {
      x: anchor.W/2 + viewScale*(x*Math.cos(angle) + z*Math.sin(angle)),
      y: anchor.H/2 + (anchor.W < 560 ? 13 : 0) - viewScale*(y*Math.cos(tilt) - depth*Math.sin(tilt))
    }
  }

  function onPlane(x,y) {
    const right = (x - anchor.W/2)/viewScale
    const up = (anchor.H/2 + (anchor.W < 560 ? 13 : 0) - y)/viewScale
    return [
      anchor.C[0] + right*Math.cos(angle) + up*Math.sin(tilt)*Math.sin(angle),
      anchor.C[1] + up*Math.cos(tilt),
      anchor.C[2] + right*Math.sin(angle) - up*Math.sin(tilt)*Math.cos(angle)
    ]
  }

  function preview(e) {
    const rect = canvas.getBoundingClientRect()
    const x = e.clientX - rect.left, y = e.clientY - rect.top
    if (x < 0 || x >= rect.width || y < 0 || y >= rect.height || !anchor) return null
    const target = atomAt(x,y)
    const {source,z,order} = gesture
    if (source != null) {
      const valid = target && target.i !== source && !neighbors(source).some(b => b[0] === target.i || b[1] === target.i)
      return {start:positions[source], end:target || {x,y}, target, valid}
    }
    const point = target ? neighborPoint(target.i,z,order) : onPlane(x,y)
    return {start:target, end:project(point), target, point, valid:true}
  }

  function paint() {
    if (!gesture?.preview) return
    const {start,end,target,valid} = gesture.preview
    ctx.save()
    ctx.strokeStyle = valid ? '#ffad81' : '#a7b5c8'
    ctx.lineWidth = 2
    if (start) {
      ctx.setLineDash([6,4])
      ctx.beginPath()
      ctx.moveTo(start.x,start.y)
      ctx.lineTo(end.x,end.y)
      ctx.stroke()
      ctx.setLineDash([])
    }
    if (target) {
      ctx.beginPath()
      ctx.arc(target.x,target.y,target.r+6,0,2*Math.PI)
      ctx.stroke()
    }
    if (gesture.z) {
      ctx.globalAlpha = .68
      ctx.fillStyle = palette(gesture.z)
      ctx.beginPath()
      ctx.arc(end.x,end.y,Math.max(10,viewScale*(gesture.z===1?.23:gesture.z===6?.36:.39)),0,2*Math.PI)
      ctx.fill()
      ctx.stroke()
      ctx.globalAlpha = 1
      ctx.fillStyle = '#101828'
      ctx.font = 'bold 14px system-ui'
      ctx.textAlign = 'center'
      ctx.fillText(sym(gesture.z),end.x,end.y+5)
    }
    ctx.restore()
  }

  function cancel() {
    if (!gesture) return
    const {handle,id} = gesture
    gesture = null
    if (handle.hasPointerCapture(id)) handle.releasePointerCapture(id)
    invalidate()
  }

  function start(e,options) {
    if (mode !== 'build' || drag || gesture || e.button !== 0 || !e.isPrimary) return
    spin = false
    $('spin').classList.remove('on')
    const handle = e.target
    suppressClick = false
    gesture = {handle,id:e.pointerId,x:e.clientX,y:e.clientY,order,...options}
    handle.setPointerCapture(e.pointerId)
  }

  $('palettePanel').addEventListener('pointerdown', e => {
    if (e.isPrimary) suppressClick = false
    const button = e.target.closest('#quick button, #atomGrid button, #attach')
    if (button) start(e,{z:button === $('attach') ? element : +button.dataset.z})
  })
  canvas.addEventListener('pointerdown', e => {
    if (mode !== 'build' || !linking()) return
    const atom = atomAt(e.offsetX,e.offsetY)
    if (!atom) return
    e.stopImmediatePropagation()
    start(e,{source:atom.i})
  },true)
  window.addEventListener('pointermove', e => {
    if (gesture?.id !== e.pointerId) return
    if (Math.hypot(e.clientX-gesture.x,e.clientY-gesture.y)>4) suppressClick = true
    gesture.preview = preview(e)
    invalidate()
  },true)
  window.addEventListener('pointerup', e => {
    if (gesture?.id !== e.pointerId) return
    const {source,z,order} = gesture
    const pending = preview(e)
    if (pending) suppressClick = true
    cancel()
    if (!pending?.valid || mode !== 'build') return
    const index = pending.target?.i
    change(() => {
      if (source != null) {
        draft.bonds.push([source,index,order])
        picked = [source,index]
        picked.forEach(check)
      } else {
        picked = [insertAtom(index,z,order,pending.point)]
        anchor.n = draft.atoms.length
      }
    })
  },true)
  for (const event of ['pointercancel','lostpointercapture']) {
    window.addEventListener(event,e => {
      if (gesture?.id !== e.pointerId) return
      suppressClick = true
      cancel()
    },true)
  }
  window.addEventListener('keydown',e => {
    if (e.key === 'Escape' && gesture) {
      e.preventDefault()
      suppressClick = true
      cancel()
    }
  },true)
  window.addEventListener('blur',cancel)
  window.addEventListener('hashchange',cancel)
  return {paint}
})()
