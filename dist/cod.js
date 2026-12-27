const cod=(()=>{
 const names={'кварц':'Quartz','корунд':'Corundum','перовскит':'Perovskite','барит':'Barite','флюорит':'Fluorite','брусит':'Brucite','касситерит':'Cassiterite','куприт':'Cuprite','анатаз':'Anatase','гипс':'Gypsum','магнетит':'Magnetite','тенорит':'Tenorite','цинкит':'Zincite','гематит':'Hematite','сфалерит':'Sphalerite','вюрцит':'Wurtzite','доломит':'Dolomite','галенит':'Galena','графит':'Graphite','кальцит':'Calcite','арагонит':'Aragonite','пирит':'Pyrite','галит':'Halite','берилл':'Beryl','оливин':'Olivine','сильвин':'Sylvite','рутил':'Rutile','шпинель':'Spinel','малахит':'Malachite','алмаз':'Diamond','поваренная соль':'NaCl','хлорид натрия':'NaCl','диоксид титана':'TiO2','оксид кремния':'SiO2','карбонат кальция':'CaCO3'}
 const title=r=>{
  if(chemistry.row(r[0]))return chemistry.title(r)
  const ru=Object.keys(names).find(k=>names[k].toLowerCase()===r[2].toLowerCase())
  return ru?ru[0].toUpperCase()+ru.slice(1):r[2]||r[1]||'COD '+r[0]
 }
 const sys=['','Триклинная','Моноклинная','Ромбическая','Тетрагональная','Тригональная','Гексагональная','Кубическая']
 const status=s=>$('codStatus').textContent=s,fmt=n=>n.toLocaleString('ru-RU')
 let worker,query,sequence=0,active=0,current,raw,cache,slot,examples
 let liveID=0,remoteRows=null
 const endpoint='https://www.crystallography.net/cod/'
 const get=async url=>{
  const r=await fetch(url,{signal:AbortSignal.timeout(24000)})
  if(!r.ok)throw Error('Не удалось загрузить данные. Повтори запрос или открой запись COD.')
  return r
 }
 function show(rows,append=false){
  if(!append)$('codList').replaceChildren()
  for(const row of rows){
   const b=el('button',title(row));b.dataset.id=row[0]
   b.append(el('em',row[1]+'  ·  '+(row[3]||'—')+'  ·  '+(row[5]||'—')),el('small','COD '+row[0]+(row[6]?'   /   3D в атласе':'   /   Запрос CIF')))
   b.onclick=()=>choose(row);$('codList').append(b)
  }
  if(!append)$('codList').scrollTop=0
 }
 function render(repeat=1){
  const [cell,sites,doi]=raw
  const g=cellGeometry(raw,repeat),r=current
  const p={...g,raw,dim:3,bonds:[],cell:true,CID:'COD '+r[0],source:'COD',Title:title(r),MolecularFormula:r[1],url:endpoint+r[0]+'.html',IUPACName:'Линии обозначают ближайших соседей по расстоянию. Граничные узлы повторяются. Объём и параметры относятся к одной ячейке.'}
  if(!$('neighbors').checked)p.edges=[]
  display(p)
  facts('facts',[['Формула COD',r[1]],['Группа',r[3]],['Номер группы',r[4]||'—'],['Год',r[5]],['a · b · c, Å',cell.slice(0,3).map(x=>+x.toFixed(5)).join(' · ')],['α · β · γ, °',cell.slice(3).map(x=>+x.toFixed(4)).join(' · ')],['Объём, Å³',g.volume.toFixed(2)],['Узлов в ячейке',sites.length]])
  $('codInfo').textContent='COD '+r[0]+' · '+(r[6]?'Координаты из локальной подборки COD':'Модель из CIF')+' · условия измерения см. в источнике'+(doi?' · DOI '+doi:'')
  const topic=chemistry.lesson('cod',r[0])
  if(topic)$('codInfo').textContent='COD '+r[0]+' · координаты из CIF с учётом симметрии. Условия измерения в подборке не указаны. '+chemistry.lessons[topic].note+(doi?' · DOI '+doi:'')
  $('compareCell').hidden=!r[6]
  $('compareCell').href=comparison.from(r[0])
  $('repeatCell').value=repeat
  $('cellTools').hidden=false
 }
 async function choose(r,manual=true){
  const token=++active
  current=r;raw=null
  chemistry.back($('saltBack'),chemistry.lesson('cod',r[0]))
  $('work').classList.toggle('saltCell',!!chemistry.row(r[0]))
  for(const b of $('codList').children)b.classList.toggle('on',+b.dataset.id===r[0])
  $('cellTools').hidden=true
  $('codInfo').textContent='Загрузка COD '+r[0]+'…'
  $('rawCif').href=endpoint+r[0]+'.cif'
  $('codRecord').href=endpoint+r[0]+'.html'
  $('codLinks').hidden=false
  $('work').classList.add('noCell')
  try{
   let result
   if(r[6]){
    if(slot!==r[6]){
     const data=await (await get('cod/cells'+r[6]+'.json')).json()
     if(token!==active)return
     cache=data;slot=r[6]
    }
    result=cache[r[0]]
   }else{
    let source
    try{
     if(r[7]==null)throw Error()
     const url='https://datasets-server.huggingface.co/rows?dataset=LMucko%2Fcrystallography-open-database&config=default&split=train&offset='+r[7]+'&length=1'
     const body=await (await get(url)).json()
     const rec=body.rows[0].row
     if(+rec.file!==r[0]||!rec.cif_text)throw Error()
     source=rec.cif_text
    }catch{
     source=await (await get(endpoint+r[0]+'.cif')).text()
     if(!source.includes('data_'+r[0]))throw Error('Не удалось подтвердить номер COD.')
    }
    if(token!==active)return
    result=readCODCell(source)
   }
   if(token!==active)return
   if(!result)throw Error('Координаты отсутствуют в локальной подборке.')
   raw=result
   $('work').classList.remove('noCell')
   render()
   if(manual&&innerWidth<=780)$('viewport').scrollIntoView({block:'center'})
  }catch(e){
   if(token!==active)return
   raw=null
   $('work').classList.add('noCell')
   $('codInfo').textContent=title(r)+' · COD '+r[0]+' · '+r[1]+' · '+r[3]+' · '+(r[5]||'')+'. '+(r[6]?'Не удалось открыть локальную ячейку. Повтори поиск или открой CIF.':e instanceof TypeError||e.name==='TimeoutError'?'Сервер CIF не отвечает. Попробуй позже или открой файл напрямую.':e.message||'Нет доступной 3D-модели.')
  }
 }
 function remoteParams(q){
  const p=new URLSearchParams(),id=q.text.replace(/^COD\s*/i,'')
  const parts=q.text.replace(/\s/g,'').match(/[A-Z][a-z]?(?:\d+(?:\.\d+)?)?/g)
  if(/^\d{7}$/.test(id))p.set('id',id)
  else if(q.text&&parts?.join('')===q.text.replace(/\s/g,'')){
   const carbon=parts.some(x=>/^C(?![a-z])/.test(x))
   const rank=x=>carbon&&/^C(?![a-z])/.test(x)?0:carbon&&/^H(?![a-z])/.test(x)?1:2
   p.set('formula',parts.sort((a,b)=>rank(a)-rank(b)||a.replace(/[.0-9]/g,'').localeCompare(b.replace(/[.0-9]/g,''))).join(' '))
  }else if(q.text)p.set('text',q.text)
  q.els.split(/[,;\s]+/).filter(Boolean).slice(0,8).forEach((e,i)=>p.set('el'+(i+1),e[0].toUpperCase()+e.slice(1).toLowerCase()))
  if(q.year)p.set('year',q.year)
  return p
 }
 async function online(){
  const params=remoteParams(query)
  if(!query.text){$('liveNote').textContent='Укажи формулу, название или номер COD и нажми «Найти».';return}
  const token=++liveID
  $('liveNote').textContent='Запрос на основной сервер COD…'
  params.set('format','json')
  try{
   const payload=await (await get(endpoint+'result?'+params)).json()
   const list=Array.isArray(payload)?payload:payload.data
   if(!Array.isArray(list))throw Error()
   if(token!==liveID)return
   const rows=list.filter(x=>/^\d{7}$/.test(x.file)).map(x=>[+x.file,String(x.formula||'').replace(/[ -]/g,''),String(x.mineral||x.commonname||x.chemname||''),String(x.sg||''),+x.sgNumber||0,+x.year||0,0,null])
   if(!rows.length){$('liveNote').textContent='Новых результатов от сервера нет. Ниже — локальный поиск.';return}
   sequence++;query.id=sequence
   remoteRows=rows
   show(rows.slice(0,40));choose(rows[0],false)
   $('codMore').hidden=rows.length<=40
   status('Ответ сервера COD · '+fmt(rows.length))
   $('liveNote').textContent='Сервер учитывает запрос, элементы и год. Для остальных фильтров нажми «Найти».'
  }catch{
   if(token===liveID)$('liveNote').textContent='Основной сервер COD недоступен. Результаты снимка сохранены.'
  }
 }
 function search(){
  liveID++;remoteRows=null
  $('liveNote').textContent=''
  $('serverSearch').hidden=true
  const q=normal($('codQ').value)
  query={id:++sequence,text:names[q.toLowerCase()]||q,els:$('codEls').value,only:$('onlyCells').checked,sg:$('codGroup').value.toLowerCase().replace(/\s+/g,''),year:+$('codYear').value,sy:+$('codSystem').value,start:0}
  $('liveCOD').href=endpoint+'result?'+remoteParams(query)
  $('codMore').hidden=true
  status('Поиск по индексу COD…')
  if(!worker){
   worker=new Worker('cod-worker.js?v=d6aeab54daf1')
   worker.onerror=()=>{worker?.terminate();worker=null;status('Ошибка индекса. Повтори поиск.')}
   worker.onmessage=({data:d})=>{
    if(d.failed)return worker.onerror()
    if(d.loaded)return status('Загружено '+fmt(d.loaded)+' из 533 486 записей…')
    if(!query||d.id!==query.id||remoteRows)return
    if(!d.start){
     $('serverSearch').hidden=!query.text
     status(d.total?'Найдено '+fmt(d.total)+' · локальных моделей '+fmt(d.models):'Совпадений нет. Проверь формулу или убери фильтры.')
     if(d.rows.length){if(!$('codPanel').hidden)choose(d.rows[0],false)}
     else if(!$('codPanel').hidden){active++;current=raw=null;$('saltBack').hidden=true;$('work').classList.remove('saltCell');$('work').classList.add('noCell');$('codInfo').textContent='';$('codLinks').hidden=true;$('cellTools').hidden=true}
    }
    show(d.rows,d.start>0)
    for(const b of $('codList').children)b.classList.toggle('on',+b.dataset.id===current?.[0])
    query.start=d.start+d.rows.length
    $('codMore').hidden=query.start>=d.total
    $('codMore').disabled=false
   }
  }
  worker.postMessage(query)
 }
 function init(){
  $('work').insertAdjacentHTML('afterbegin',`<section id="codPanel" hidden>
   <small>Кристаллы · 533 486 записей</small><h1>Поиск COD</h1>
   <a href="#compare" class="compareLink">Сравнить кристаллы →</a><form id="codForm"><div class="row"><input type="search" id="codQ" maxlength="130" placeholder="Кварц, TiO₂, 9000629" aria-label="Минерал, формула или COD ID"><button class="hot">Найти</button></div>
   <div id="codQuick"></div>
   <div id="codGrid"><label>Есть элементы<input id="codEls" placeholder="Fe, O"></label><label>Сингония<select id="codSystem"><option value="0">Все</option></select></label>
   <label>Группа<input id="codGroup" placeholder="225 или Fm-3m"></label><label>Год статьи<input id="codYear" type="number" placeholder="Любой"></label></div>
   <label class="codToggle"><input type="checkbox" id="onlyCells"> Только 11 960 локальных 3D-моделей</label></form>
   <button type="button" id="serverSearch" hidden>Обновить с сервера COD</button><p id="liveNote" role="status"></p>
   <div id="codStatus" role="status"></div><div id="codList"></div><button id="codMore" hidden>Ещё 40</button>
   <p class="note">Снимок COD от 06.07.2026 · <a href="https://huggingface.co/datasets/LMucko/crystallography-open-database" target="_blank" rel="noopener">Источник</a> · <a id="liveCOD" target="_blank" rel="noopener" href="https://www.crystallography.net/cod/search.html">Поиск на сайте COD ↗</a></p></section>`)
  $('work').querySelector('article').insertAdjacentHTML('afterbegin',`<div id="codView" hidden><a id="saltBack" class="returnLink" href="#salt" hidden>← К опыту «Растворение NaCl»</a><div id="codLinks" hidden><a id="codRecord" target="_blank" rel="noopener">Карточка COD ↗</a><a id="rawCif" target="_blank" rel="noopener">Файл CIF ↗</a></div><p id="codInfo" role="status"></p>
  <div id="cellTools" hidden><a class="compareLink" id="compareCell">Сравнить →</a><select id="repeatCell" aria-label="Число ячеек"><option value="1">1 × 1 × 1</option><option value="2">2 × 2 × 2</option><option value="3">3 × 3 × 3</option></select><label class="codToggle"><input type="checkbox" id="neighbors" checked> Соседи</label></div></div>`)
  sys.slice(1).forEach((s,i)=>$('codSystem').add(new Option(s,i+1)))
  for(const q of ['NaCl','SiO₂','TiO₂','CaCO₃','Алмаз','Сбросить']){
   const b=el('button',q);b.type='button';b.onclick=()=>{$('codForm').reset();$('codQ').value=q==='Сбросить'?'':q;search()};$('codQuick').append(b)
  }
  $('codForm').onsubmit=e=>{e.preventDefault();search()}
  $('serverSearch').onclick=online
  $('codMore').onclick=()=>{
   if(remoteRows){
    const i=$('codList').children.length
    show(remoteRows.slice(i,i+40),true)
    $('codMore').hidden=i+40>=remoteRows.length
    return
   }
   $('codMore').disabled=true;worker.postMessage(query)}
  for(const id of ['onlyCells','codSystem','codYear','codGroup','codEls'])$(id).onchange=search
  $('codQ').oninput=()=>{$('serverSearch').hidden=true;liveID++}
  $('repeatCell').onchange=$('neighbors').onchange=()=>{
   try{render(+$('repeatCell').value)}catch(e){render();$('codInfo').textContent=e.message}
  }
 }
 async function enter(on){
  active++
  $('codPanel').hidden=$('codView').hidden=!on
  $('work').classList.toggle('noCell',on)
  if(!on){liveID++;$('work').classList.remove('saltCell');return}
  const state=new URLSearchParams(location.hash.split('?')[1]),q=state.get('q')
  const pinned=chemistry.row(q)
  if(pinned){
   liveID++;query=null;remoteRows=null
   worker?.terminate();worker=null
   $('codForm').reset();$('codQ').value=q
   $('codMore').hidden=$('serverSearch').hidden=true
   $('liveNote').textContent=''
   $('liveCOD').href=endpoint+'result?id='+q
   status(chemistry.title(pinned)+' · локальная ячейка COD')
   show([pinned]);choose(pinned,false)
   requestAnimationFrame(()=>{if(!$('codView').hidden)$('saltBack').focus({preventScroll:true})})
   return
  }
  if(q){$('codForm').reset();$('codQ').value=q;search();return}
  if(current&&raw){chemistry.back($('saltBack'),chemistry.lesson('cod',current[0]));$('work').classList.toggle('saltCell',!!chemistry.row(current[0]));$('work').classList.remove('noCell');render();return}
  if(query)return search()
  const token=active
  try{
   examples??=await (await get('cod/examples.json')).json()
   if(token!==active||query)return
   status('Подборка минералов · для поиска по всей базе нажми «Найти»')
   show(examples);choose(examples.find(r=>r[2]==='Halite'),false)
  }catch{status('Нажми «Найти» для загрузки индекса COD.')}
 }
 return {init,enter}
})()
