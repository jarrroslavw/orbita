'use strict'
const bankRevision='ad051df9e511c5d3636386b4cf19fa0f8dd1903d'
const shelfKey='orbita.reaction-set.1'
let bankCache
async function readBank(){
 if(bankCache)return bankCache
 const r=await fetch('equilibria.json?rev='+bankRevision)
 if(!r.ok)throw Error('Справочник недоступен.')
 const data=await r.json()
 if(data.revision!==bankRevision)throw Error('Версия справочника изменилась.')
 const entries=[]
 for(const file of ['phreeqc','minteq.v4','llnl']){
  for(const [line,phase,eq,log,analytic] of data.records[file]){
   entries.push({id:file+':'+line,file,line,phase,eq,log,analytic})
  }
 }
 if(entries.length!==4500)throw Error('Справочник загружен не полностью.')
 for(const r of entries)r.valid=!!Reactions.inspect(r).reaction
 bankCache=entries
 return entries
}
function customReaction(v){
 const fields=['eq','log','temp','conditions','source']
 if(!v||fields.some(k=>typeof v[k]!=='string'||v[k].length>500))throw Error('Проверь поля реакции (до 500 символов).')
 const eq=v.eq.trim().replace('⇌','→')
 const states=[]
 const plain=eq.split(/(\s+\+\s+|->|→|=)/).map((token,i)=>{
  if(i%2)return token
  states.push(token.trim().match(/\((aq|s|l|g)\)$/)?.[0]||'')
  return token.trim().replace(/\((aq|s|l|g)\)$/,'')
 }).join('')
 const {coeff,species,split}=Chem.balance(plain)
 const terms=species.map((s,i)=>(coeff[i]===1?'':coeff[i]+' ')+s.display+states[i])
 const log=v.log.trim()?number(v.log,-10000,10000):null
 const temp=number(v.temp,0.01,10000)
 if(log!==null&&(!v.source.trim()||!v.conditions.trim()))throw Error('Для lg K укажи источник и условия.')
 const standard=v.standard==='thermo'?'thermo':v.standard==='conditional'?'conditional':'unknown'
 return {standard,eq:terms.slice(0,split).join(' + ')+(log===null?' → ':' ⇌ ')+terms.slice(split).join(' + '),
  log,temp,conditions:v.conditions,source:v.source,plain,raw:{...Object.fromEntries(fields.map(k=>[k,v[k]])),standard}}
}
function reactionCard(row,index,personal){
 const known=!!row.file
 const value=row.analytic??row.log
 const calculator=value===null?'':'<details class="drive"><summary>Проверить направление</summary><label>lg Q для этого уравнения<input data-q="'+index+'" inputmode="text" placeholder="Например, −3"></label><output aria-live="polite"></output><p>ΔᵣG = RT ln(10) (lg Q − lg K). Применимо для термодинамической K и безразмерного Q из активностей при одинаковых условиях. Не используй условные концентрационные константы.</p></details>'
 const source=known?'<a target="_blank" rel="noopener" href="https://github.com/usgs-coupled/phreeqc3/blob/'+bankRevision+'/database/'+row.file+'.dat#L'+row.line+'">'+row.file+'.dat · строка '+row.line+' ↗</a>':esc(row.source||'Собственная запись')
 const detail=known?(row.analytic!==null?'По температурной формуле. Исходный log_k = '+num(row.log,9)+'.':'Табличный log_k.'):'Условия · '+esc(row.conditions||'не указаны')
 return '<div class="reaction"><small>'+esc(known?(row.phase||'Водные формы'):'Своя реакция')+'</small><h3>'+esc(row.eq)+'</h3>'+
 '<strong>'+(value===null?'Константа не задана':'lg K = '+num(value,10)+' · '+num(row.temp??298.15)+' K')+'</strong><p>'+detail+' '+source+'</p>'+calculator+describeReaction(row)+
 '<div class="line">'+(row.phase==='Calcite'||row.phase==='Aragonite'?'<a href="#carbon?phase='+encodeURIComponent(row.phase==='Calcite'?'Кальцит':'Арагонит')+'">Карбонатный опыт · aq-1 →</a>':'')+(known?'':'<a href="#balance?eq='+encodeURIComponent(row.plain)+'">Стехиометрия →</a>')+
 '<button data-row="'+index+'">'+(personal?'Убрать из набора':'В мой набор')+'</button>'+(personal?'':'<button data-use="'+index+'">В систему →</button>')+'</div></div>'
}
const phaseNames=new Map([['кальцит','calcite'],['арагонит','aragonite'],['гипс','gypsum'],['галит','halite'],['флюорит','fluorite']])
function bankMatch(r,q){
 return phaseNames.has(q)?searchable(r.phase)===phaseNames.get(q):searchable(r.phase+' '+r.eq).includes(q)
}
function searchable(x){
 return x.toLowerCase().replace(/[₀-₉]/g,c=>'₀₁₂₃₄₅₆₇₈₉'.indexOf(c)).replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]*[⁺⁻]/g,s=>(s.endsWith('⁺')?'+':'-')+[...s.slice(0,-1)].map(c=>'⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c)).join('')).replaceAll('−','-')
}
function openBank(active,params){
 const personal=active==='mine',surface=$('#surface')
 surface.innerHTML='<section>'+(personal?
 '<h2>Мои реакции</h2><label>Найти в банке<input id="quickBank" type="search" placeholder="Формула, ион или фаза"></label><div id="quickHits"></div><details id="seriesBox"><summary>Добавить ряд комплексов</summary><form id="seriesForm">'+
 field('metal','Катион металла','Ag+')+field('ligand','Свободный лиганд','NH3')+field('kind','Константы','lg Kᵢ',['lg Kᵢ','lg βᵢ'])+
 '<label>По строке на ступень, начиная с ML<textarea name="steps" rows="4" placeholder="AgNH3+ 3.31&#10;Ag(NH3)2+ 3.91"></textarea></label><p>Формула и десятичный логарифм через пробел. Активности на моляльной шкале. Для заряда 2+ используй ^2+.</p>'+
 field('temp','Температура, K','298.15')+field('conditions','Условия','')+field('source','Источник','')+
 '<button>Добавить ряд</button><p role="status"></p></form></details><hr><form id="newReaction">'+field('eq','Своя схема без коэффициентов','')+
 field('log','lg K (необязательно)','')+'<div id="constantFields" hidden>'+field('temp','Температура, K','298.15')+
 '<label>Стандарт константы<select name="standard"><option value="unknown">Не указан</option><option value="thermo">Активности · 1 моль/кг, газ 1 атм</option><option value="conditional">Условная концентрационная</option></select></label>'+
 field('conditions','Фаза, среда и стандартное состояние','')+field('source','Источник или обоснование','')+
 '</div><details><summary>Как записать реакцию</summary><p>Разделяй вещества пробелами вокруг +. Заряд записывай как Fe^3+. Можно указать (aq), (s), (l), (g). Значение lg K относится к показанным ниже минимальным коэффициентам.</p></details><div id="preview" role="status"></div><button>Добавить в набор</button></form>'+
 '<hr><button id="exportSet">Скачать набор JSON</button><label>Добавить из файла<input type="file" id="importSet" accept=".json"></label><p>Набор хранится в этом браузере. Импорт добавляет записи без повторов. Собственные значения не изменяют модель aq-1.</p>':
 '<h2>Поиск</h2>'+field('search','Формула, ион или фаза',params.get('q')||'')+
 field('file','База','Все',['Все','phreeqc','minteq.v4','llnl'])+field('kind','Тип','Все',['Все','Водные формы','Фазы'])+
 '<div class="line">'+['Кальцит','AgCl','Cu+2','NH4+'].map(q=>'<button data-example="'+q+'">'+q+'</button>').join('')+'</div>'+
 '<p>В обозначениях PHREEQC Ca+2 означает Ca²⁺. Поиск по фрагменту формулы. Фазы можно искать по английским названиям.</p>')+
 '<details><summary>Константы и условия</summary><p>lg K относится к реакции слева направо. Перед сравнением проверь уравнение и стандартные состояния. Для справочных записей при 25 °C температурная формула имеет приоритет над log_k. Наборы данных могут расходиться.</p></details>'+(personal?'':'<a href="#mine">Мои реакции →</a>')+'<p role="status" id="bankStatus"></p></section>'+
 '<article><div id="bankInfo"></div><div id="bankRows"></div><button id="more" hidden>Ещё 20</button></article>'
 const output=$('#bankRows'),info=$('#bankInfo'),status=$('#bankStatus')
 let entries=[],matches=[],shown=20,unavailable=false,collection=[]
 function decode(raw){
  const set=JSON.parse(raw)
  if(set.format!=='orbita-reactions/1'||set.revision!==bankRevision||!Array.isArray(set.rows)||set.rows.length>5000)throw Error('Несовместимый набор реакций.')
  return set.rows.map(item=>{
   if(typeof item==='string'){
    if(!/^(phreeqc|minteq\.v4|llnl):\d+$/.test(item)||entries.length&&!entries.some(r=>r.id===item))throw Error('Неизвестная запись банка.')
    return item
   }
   return customReaction(item).raw
  })
 }
 const encode=rows=>JSON.stringify({format:'orbita-reactions/1',revision:bankRevision,rows})
 let writable=true
 try{
  const saved=localStorage.getItem(shelfKey)
  if(saved)collection=decode(saved)
 }catch{writable=false;status.textContent='Не удалось прочитать локальный набор. Он не будет перезаписан.'}
 function save(next){
  try{
   if(!writable)throw Error('Локальное сохранение недоступно.')
   if(next.length>5000)throw Error('Предел набора — 5000 записей.')
   localStorage.setItem(shelfKey,encode(next))
   collection=next
   status.textContent='Сохранено в наборе · '+collection.length
   render()
  }catch(e){status.textContent=e.message}
 }
 function add(items){
  const unique=new Map([...collection,...items].map(item=>[JSON.stringify(item),item]))
  save([...unique.values()])
 }
 function render(){
  let count
  if(personal){
   const byId=new Map(entries.map(r=>[r.id,r]))
   matches=collection.map(item=>typeof item==='string'?byId.get(item):customReaction(item))
   $('#quickBank').oninput?.()
   count='В наборе · '+matches.length
  }else{

   const val=k=>$('[name='+k+']').value
   const q=searchable(val('search').trim()),file=val('file'),kind=val('kind')
   history.replaceState(null,'','#bank?'+new URLSearchParams({q:val('search'),file,kind}))
   matches=entries.filter(r=>(file==='Все'||r.file===file)&&(kind==='Все'||!!r.phase===(kind==='Фазы'))&&bankMatch(r,q))
   count='Найдено '+matches.length+' из '+entries.length
  }
  info.innerHTML=(unavailable?'<p class="error">Банк недоступен. <button id="retry">Повторить</button></p>':'')+'<h2>'+count+'</h2>'
  if(personal&&matches.length)info.insertAdjacentHTML('beforeend','<a href="#system">Собрать систему →</a><div id="networkReport">'+networkReport(matches)+'</div>')
  if(!personal&&entries.length)info.insertAdjacentHTML('beforeend','<p>Проверку состава и заряда прошли '+entries.filter(r=>r.valid).length+' из '+entries.length+'. Для совместного расчёта проверь набор.</p>')
  if(unavailable)$('#retry').onclick=route
  output.innerHTML=matches.slice(0,shown).map((r,i)=>r?reactionCard(r,i,personal):'<p>Запись '+esc(collection[i])+(unavailable?' недоступна.':' загружается…')+'</p>').join('')
  $('#more').hidden=matches.length<=shown
 }
 output.oninput=e=>{
  const field=e.target
  if(field.dataset.q==null)return
  const row=matches[+field.dataset.q],out=field.closest('details').querySelector('output')
  if(!field.value.trim()){out.textContent='';return}
  try{
   const q=number(field.value.replace('−','-'),-10000,10000)
   const d=q-(row.analytic??row.log)
   const energy=8.31446261815324*(row.temp??298.15)*Math.LN10*d/1000
   out.textContent='ΔᵣG ≈ '+num(energy,6)+' кДж/моль · '+(Math.abs(d)<1e-8?'равновесие в пределах точности':d<0?'выгодно прямое направление':'выгодно обратное направление')
  }catch{out.textContent='Введи число от −10000 до 10000.'}
 }
 $('#more').onclick=()=>{shown+=20;render()}
 output.onclick=e=>{
  if(e.target.dataset.use!=null){
   const item=matches[+e.target.dataset.use]
   add([item.id])
   if(collection.includes(item.id))location.hash='system'
   return
  }
  if(e.target.dataset.row==null)return
  const i=+e.target.dataset.row
  if(personal)save(collection.filter((_,j)=>i!==j))
  else add([matches[i].id])
 }
 if(personal){
  const form=$('#newReaction')
  const series=$('#seriesForm')
  series.onsubmit=e=>{
   e.preventDefault()
   const note=series.querySelector('[role=status]')
   try{
    const items=seriesRows(Object.fromEntries(new FormData(series)))
    add(items)
    note.textContent=status.textContent
   }catch(e){note.textContent=e.message}
  }
  const search=$('#quickBank'),hits=$('#quickHits')
  search.oninput=()=>{
   const q=searchable(search.value.trim())
   hits.replaceChildren()
   if(!q)return
   if(unavailable||!entries.length){hits.textContent=unavailable?'Банк недоступен.':'Загрузка…';return}
   const found=entries.filter(r=>searchable(r.phase+' '+r.eq).includes(q))
   if(!found.length)hits.textContent='Совпадений нет'
   for(const r of found.slice(0,6)){
    const b=document.createElement('button')
    b.disabled=collection.includes(r.id)
    b.textContent=(b.disabled?'✓ ':'+ ')+r.eq+' · '+r.id+' · lg K '+num(r.analytic??r.log,8)
    b.onclick=()=>add([r.id])
    hits.append(b)
   }
   if(found.length>6){
    const link=document.createElement('a')
    link.href='#bank?q='+encodeURIComponent(search.value.trim())
    link.textContent='Все результаты · '+found.length
    hits.append(link)
   }
  }
  form.elements.eq.placeholder='H2 + O2 → H2O'
  function preview(){
   $('#constantFields').hidden=!form.elements.log.value.trim()
   if(!form.elements.eq.value.trim()){$('#preview').textContent='';return}
   try{
    const r=customReaction(Object.fromEntries(new FormData(form)))
    $('#preview').textContent=r.eq
    return r.raw
   }catch(e){$('#preview').textContent=e.message}
  }
  form.oninput=preview;preview()
  form.onsubmit=e=>{e.preventDefault();const raw=preview();if(raw)add([raw])}
  $('#exportSet').onclick=()=>saveFile('reactions.json',encode(collection),'application/json')
  $('#importSet').onchange=async e=>{
   const file=e.target.files[0];if(!file)return
   e.target.value=''
   try{
    if(file.size>16000000)throw Error('Файл больше 16 МБ.')
    const raw=await file.text()
    if(output.isConnected)add(decode(raw))
   }catch(err){status.textContent=err.message}
  }
  render()
 }else{
  for(const key of ['file','kind']){
   const select=$('[name='+key+']')
   if([...select.options].some(o=>o.value===params.get(key)))select.value=params.get(key)
  }
  $('section').oninput=()=>{shown=20;render()}
  document.querySelectorAll('[data-example]').forEach(b=>b.onclick=()=>{$('[name=search]').value=b.dataset.example;shown=20;render()})
  info.textContent='Загрузка банка…'
 }
 readBank().then(data=>{entries=data}).catch(()=>{unavailable=true}).finally(()=>{if(output.isConnected)render()})
}
