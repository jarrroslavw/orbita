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
  for(const b of $('quick').children)b.setAttribute('aria-pressed',b.classList.contains('on'))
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
  $('sceneCounts').textContent='Атомов '+n+' · связей '+draft.bonds.length+' · заряд '+(q>0?'+':'')+q
  $('sceneTip').textContent=!n?'Начни с выбора элемента':two?'Выбрана пара атомов':'Тяни фон для вращения · Клик по связи меняет её порядок'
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
  $('atomActions').hidden=!v||two
  $('orderPanel').hidden=!v
  $('pick').textContent=two?'Новый атом присоединится к '+labelFor(k)+'.':''
  $('bondPanel').hidden=!two
  $('disconnect').hidden=$('disconnect').disabled=!bond
  $('connect').hidden=!!bond
  $('connect').textContent='Связать с порядком '+order
  $('bondOrders').hidden=!bond
  buttons.forEach((b,j)=>b.setAttribute('aria-pressed',j+1===bond?.[2]))
  $('write').disabled=$('blank').disabled=$('saturate').disabled=!n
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
