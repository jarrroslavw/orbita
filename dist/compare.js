const comparison=(()=>{
 const root=$('compare')
 const q=s=>root.querySelector(s)
 const source='https://www.crystallography.net/cod/'
 const presets=[
  ['NaCl и CsCl',9008678,9008789],
  ['Две структуры CsCl',9008789,9008620],
  ['Кальцит и арагонит',9000095,9000226],
  ['AgCl и AgBr',9008597,9008596],
  ['Две структуры AgI',9008859,9008829],
  ['Политипы PbI₂',9009114,9009140],
  ['Две записи барита',9000159,9004122],
  ['Флюорит и галит',9009005,9008678]
 ]
 let panels=[],generation=0,worker
 const link=(a,b)=>'#compare?a='+a+'&b='+b
 function from(id){
  const pair=presets.find(p=>p.includes(id))
  return link(id,pair?pair.find(x=>typeof x==='number'&&x!==id):9008678)
 }
 const version='1-20260706',storageKey='orbita.comparisons.v1'
 let ready=false
 function restore(state,i){
  const values=key=>(state.get(key+i)||'').split(',').map(v=>v===''?null:Number(v))
  const [a,t,z]=values('view')
  const view={angle:Number.isFinite(a)?a:.36,tilt:Number.isFinite(t)?t:-.31,zoom:z>=.42&&z<=5?z:1,picked:[]}
  const [center,cutoff]=values('shell')
  return {view,center,cutoff,kind:state.get('kind'+i),ids:values('points')}
 }
 function persist(){
  if(!ready||root.hidden)return
  const valid=panels.length===2&&panels.every(p=>p.measure&&p.analysis?.cutoff!=null)
  q('.copy').disabled=q('.save').disabled=!valid
  if(!valid)return
  const params=new URLSearchParams({a:panels[0].id,b:panels[1].id,v:version})
  for(const name of ['sync','same','symbols'])params.set(name,Number(q('.'+name).checked))
  panels.forEach(({analysis:s,measure:m,view:v},i)=>{
   params.set('shell'+i,[s.center,s.cutoff].join(','))
   params.set('kind'+i,m.kind)
   params.set('points'+i,m.ids.join(','))
   params.set('view'+i,[v.angle,v.tilt,v.zoom].join(','))
  })
  const hash='#compare?'+params
  if(location.hash!==hash){
   history.replaceState(history.state,'',hash)
   q('.message').textContent=''
   q('.manualLink').hidden=true
  }
 }
 function savedList(){
  try{
   const data=JSON.parse(localStorage.getItem(storageKey)||'[]')
   return Array.isArray(data)?data.filter(v=>typeof v==='string'&&v.startsWith('#compare?')):[]
  }catch{return []}
 }
 function showSaved(){
  const list=q('.savedLinks')
  list.replaceChildren()
  for(const hash of savedList()){
   const s=new URLSearchParams(hash.split('?')[1])
   const a=el('a',s.get('a')+' / '+s.get('b')+' · '+[0,1].map(i=>spatial.modes[s.get('kind'+i)]?.[0]).join(' и '))
   a.href=hash;list.append(a)
  }
  q('.recent').hidden=!list.children.length
 }
 function sharing(){
  q('.save').onclick=()=>{
   try{
    const list=[location.hash,...savedList().filter(v=>v!==location.hash)]
    localStorage.setItem(storageKey,JSON.stringify(list.slice(0,12)))
    showSaved();q('.message').textContent='Сохранено в этом браузере.'
   }catch{q('.message').textContent='Хранилище недоступно. Скопируй ссылку.'}
  }
  q('.copy').onclick=async()=>{
   const url=location.href
   try{
    await navigator.clipboard.writeText(url)
    q('.message').textContent='Ссылка скопирована.'
   }catch{
    const field=q('.manualLink')
    field.value=url;field.hidden=false;field.focus();field.select()
    q('.message').textContent='Скопируй выделенную ссылку.'
   }
  }
  showSaved()
 }
 function init(){
  root.innerHTML=`<div class="rowTools"><a class="returnLink" href="#cod">← К поиску COD</a><small>Структурный анализ</small></div>
  <h1>Сравнение кристаллов</h1>
  <div class="rowTools pairs"></div>
  <form class="rowTools">
   <label>A · COD <input required pattern="[0-9]{7}" maxlength="7" inputmode="numeric" name="left"></label>
   <label>B · COD <input required pattern="[0-9]{7}" maxlength="7" inputmode="numeric" name="right"></label>
   <button class="hot">Сравнить</button>
  </form>
  <div class="hint">Введи номера двух локальных 3D-моделей из поиска COD. Снимок от 06.07.2026.</div>
  <div class="rowTools syncTools"><label><input type="checkbox" class="sync" checked> Вращать вместе</label>
   <label><input type="checkbox" class="same"> Единый масштаб</label>
   <label><input type="checkbox" class="symbols"> Символы</label>
   <button type="button" class="resetView">Сбросить вид</button></div>
  <div class="rowTools shareTools"><button class="copy" disabled>Скопировать ссылку</button>
   <button class="save" disabled>Сохранить</button><span class="message" role="status"></span>
   <input class="manualLink" aria-label="Ссылка на сравнение" hidden readonly></div>
  <details class="recent" hidden><summary>Последние 12 сравнений на устройстве</summary><div class="savedLinks"></div></details>
  <div class="paired"></div><div class="summary"></div>`
  sharing()
  for(const [name,a,b] of presets){
   const item=el('a',name);item.href=link(a,b);q('.pairs').append(item)
  }
  q('form').onsubmit=e=>{
   e.preventDefault()
   const dest=link(q('[name=left]').value,q('[name=right]').value)
   if(location.hash===dest)enter(true)
   else location.hash=dest
  }
  q('.same').onchange=()=>move(panels[0])
  q('.symbols').onchange=draw
  q('.sync').onchange=()=>move(panels[0])
  q('.resetView').onclick=()=>{
   for(const p of panels)Object.assign(p.view,{angle:.36,tilt:-.31,zoom:1})
   draw()
  }
  window.addEventListener('resize',()=>{if(!root.hidden)draw()})
 }
 function move(p){
  if(p)for(const other of panels){
   const {angle,tilt,zoom}=p.view
   if(q('.sync').checked)Object.assign(other.view,{angle,tilt,zoom})
   else if(q('.same').checked)other.view.zoom=zoom
  }
  draw()
 }
 function draw(){
  const ready=panels.filter(p=>p.model)
  const shared=q('.same').checked?Math.min(...ready.map(p=>Math.min(p.canvas.clientWidth*.45,(p.canvas.clientHeight-18)*.49)/(p.radius+.55))):null
  for(const p of ready){
   p.view.labels=q('.symbols').checked
   p.view.scale=shared
   p.positions=paintStructure(p.canvas,p.model,p.view).positions
   p.env?.draw()
  }
  persist()
 }
 function summary(){
  persist()
  const box=q('.summary')
  box.replaceChildren()
  if(panels.length!==2||!panels.every(p=>p.model&&p.analysis&&p.measure))return
  const table=el('table')
  for(const [title,fn] of [
   ['Параметр',p=>'COD '+p.id],
   ['Группа',p=>p.row[3]+' · '+p.row[4]],
   ['a, b, c · Å',p=>p.raw[0].slice(0,3).join(' · ')],
   ['α, β, γ · °',p=>p.raw[0].slice(3).join(' · ')],
   ['Объём · Å³',p=>p.model.volume.toFixed(2)],
   ['Центр',p=>sym(p.raw[1][p.analysis.center][0])+' · '+(p.analysis.center+1)],
   ['Соседи',p=>p.analysis.group||'—'],
   ['Радиус · Å',p=>p.analysis.r?.toFixed(4)??'—'],
   ['КЧ по радиусу',p=>p.analysis.count??'—'],
   ['Форма',p=>p.analysis.geometry||'—'],
   ['Расстояния',p=>p.analysis.range||'—'],
   ['Измерение',p=>p.measure.title+' · '+p.measure.result]
  ]){
   const tr=el('tr')
   tr.append(el('th',title),...panels.map(p=>el(title==='Параметр'?'th':'td',fn(p))))
   table.append(tr)
  }
  box.append(el('h2','Результаты'),table,el('p','Сравнивай параметры с учётом условий измерения. В локальной подборке температура и давление не указаны. Объём относится к ячейке, число формульных единиц может различаться.'))
 }
 function slot(id,i){
  const node=el('section')
  node.innerHTML=`<small></small><h2></h2><div class="rowTools sources"></div><div class="loadNote" role="status">Поиск записи…</div>`
  const find=s=>node.querySelector(s)
  find('small').textContent=(i?'B':'A')+'  /  COD '+id
  for(const [text,href] of [['В просмотрщик','#cod?q='+id],['Запись ↗',source+id+'.html'],['CIF ↗',source+id+'.cif']]){
   const a=el('a',text);a.href=href
   if(href.startsWith('https')){a.target='_blank';a.rel='noopener'}
   find('.sources').append(a)
  }
  q('.paired').append(node)
  return {id,node,find}
 }
 async function load(p,row,token){
  const {node,find}=p,note=find('.loadNote')
  if(!row?.[6]){note.textContent='В локальной подборке нет этой ячейки. Проверь номер или открой CIF.';return}
  p.row=row
  find('h2').textContent=chemistry.title(row)
  note.textContent='Загрузка координат…'
  try{
   const res=await fetch('cod/cells'+row[6]+'.json',{signal:AbortSignal.timeout(20000)})
   if(!res.ok)throw Error()
   const raw=(await res.json())[p.id]
   if(token!==generation)return
   const model={...cellGeometry(raw,1),CID:'COD '+p.id,dim:3,cell:true}
   p.raw=raw
   note.textContent=row[3]+'  ·  '+(row[5]||'год неизвестен')+'  ·  координаты из CIF'
   if(raw[2]){
    const a=el('a','DOI ↗');a.href='https://doi.org/'+raw[2];a.target='_blank';a.rel='noopener';find('.sources').append(a)
   }
   node.insertAdjacentHTML('beforeend',`<canvas class="crystalCanvas" tabindex="0" aria-label="Ячейка COD ${p.id}. Вращение стрелками"></canvas>
    <div class="rowTools zoomTools"><button aria-label="Уменьшить">−</button><button aria-label="Увеличить">+</button><div class="key"></div></div>
    <div class="ruler"></div><div class="coord"></div>`)
   p.canvas=find('.crystalCanvas')
   const center=[1,2,3].map(k=>model.atoms.reduce((s,a)=>s+a[k],0)/model.atoms.length)
   p.radius=Math.max(1.4,...model.atoms.map(a=>Math.hypot(...center.map((x,k)=>a[k+1]-x))))
   p.model=model
   for(const z of new Set(model.atoms.map(a=>a[0]))){
    const tag=el('span',sym(z));tag.style.borderColor=palette(z);find('.key').append(tag)
   }
   node.querySelectorAll('.zoomTools button').forEach((b,i)=>b.onclick=()=>{
    p.view.zoom=Math.max(.42,Math.min(5,p.view.zoom*(i?1.25:.8)));move(p)
   })
   p.env=coordination(find('.coord'),raw,s=>{p.analysis=s;summary()},p.initial)
   const tool=ruler(find('.ruler'),model,m=>{
    if(p.measure&&m.ids[0]!=null&&m.ids[0]!==p.measure.ids[0])p.env.center(model.siteIndex[m.ids[0]])
    p.measure=m;p.view.picked=m.ids.filter(i=>i!==null)
    summary();draw()
   },p.initial)
   rotatePanel(p.canvas,p.view,()=>move(p),(x,y)=>{
    const hit=p.positions.filter(a=>Math.hypot(x-a.x,y-a.y)<=a.r+3).sort((a,b)=>b.z-a.z)[0]
    tool.pick(hit?.i)
   })
   draw()
  }catch{
   if(token!==generation)return
   p.model=null
   note.textContent='Не удалось построить ячейку. Проверь CIF или повтори загрузку.'
   const retry=el('button','Повторить');retry.onclick=()=>enter(true);note.append(retry)
  }
 }
 function enter(on){
  ready=false
  const token=++generation
  worker?.terminate();worker=null
  root.hidden=!on
  if(!on)return
  if(!root.children.length)init()
  const state=new URLSearchParams(location.hash.split('?')[1])
  q('.copy').disabled=q('.save').disabled=true
  q('.message').textContent='';q('.manualLink').hidden=true
  for(const name of ['sync','same','symbols'])q('.'+name).checked=state.has(name)?state.get(name)==='1':name==='sync'
  const ids=['a','b'].map((key,i)=>state.get(key)??String(presets[0][i+1]))
  q('.paired').replaceChildren();q('.summary').replaceChildren();panels=[]
  ids.forEach((v,i)=>q(i?'[name=right]':'[name=left]').value=v.slice(0,7))
  if(ids.some(v=>!/^\d{7}$/.test(v))){
   q('.summary').textContent='Укажи семизначные номера COD.';return
  }
  if(state.has('v')&&state.get('v')!==version){
   q('.summary').textContent='Версия данных или метода отличается. Нажми «Сравнить» для нового расчёта.';return
  }
  panels=ids.map((id,i)=>{
   const initial=restore(state,i)
   return {...slot(Number(id),i),initial,view:initial.view}
  })
  ready=true
  const pending=[]
  for(const p of panels){
   const row=chemistry.row(p.id)
   if(row)load(p,row,token)
   else pending.push(p)
  }
  if(!pending.length)return
  const fail=()=>{
   if(token!==generation)return
   worker?.terminate();worker=null
   for(const p of pending)p.find('.loadNote').textContent='Индекс недоступен. Повтори поиск или открой запись COD.'
  }
  try{
   worker=new Worker('cod-worker.js?v=d6aeab54daf1')
   worker.onerror=fail
   worker.onmessage=({data})=>{
    if(token!==generation)return
    if(data.failed)return fail()
    if(!data.byId)return
    worker.terminate();worker=null
    pending.forEach((p,i)=>load(p,data.byId[i],token))
   }
   worker.postMessage({ids:pending.map(p=>p.id)})
  }catch{fail()}
 }
 return {enter,from}
})()
