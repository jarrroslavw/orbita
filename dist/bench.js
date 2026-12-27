'use strict'
const $=s=>document.querySelector(s)
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const num=(x,d=5)=>Number.isFinite(x)?x!==0&&(Math.abs(x)<.0001||Math.abs(x)>1e6)?x.toExponential(d-1).replace('.',','):Number(x.toPrecision(d)).toLocaleString('ru-RU',{maximumSignificantDigits:d,useGrouping:false}):'—'
const table=(head,rows)=>'<table><thead><tr>'+head.map(x=>'<th>'+esc(x)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(x=>'<td>'+esc(x)+'</td>').join('')+'</tr>').join('')+'</tbody></table>'
const field=(key,label,value,options)=>'<label>'+label+(options?'<select name="'+key+'">'+options.map(o=>'<option '+(o===value?'selected':'')+'>'+esc(o)+'</option>').join('')+'</select>':'<input autocomplete="off" name="'+key+'" value="'+esc(value)+'">')+'</label>'
const pages={}
function tool(title,fields,calculate,help=''){
 $('#surface').innerHTML='<section><h2>'+title+'</h2><form>'+fields+'<button>Рассчитать</button></form><p>'+help+'</p></section><article aria-live="polite"></article>'
 const form=$('form')
 function run(){
  try{$('article').innerHTML=calculate(Object.fromEntries(new FormData(form)))}
  catch(e){$('article').innerHTML='<p class="error">'+esc(e.message)+'</p>'}
 }
 form.onsubmit=e=>{e.preventDefault();run()}
 form.onchange=run;run()
}
pages.formula=['Состав',s=>tool('Разбор формулы',field('f','Вещество',s.get('f')||'CuSO4·5H2O'),({f})=>{
 const x=Chem.formula(f)
 return '<small>Молярная масса · г/моль</small><h2>'+x.display+' · '+num(x.mass,7)+'</h2>Заряд по записи '+x.z+
 (x.inside?'<p>Группа в скобках '+esc(x.inside)+'</p>':'')+table(['Состав','Атомы','г/моль','ω, %'],x.parts.map(p=>[p.key,p.n,num(p.m),num(100*p.m/x.mass)]))+
 '<p>Массы из таблицы PubChem в Orbita. Для радиоактивных элементов без стандартной массы значение условно. Масса электронов не учитывается.</p><a href="./#table">Таблица элементов →</a>'
},'Примеры: [Co(NH3)6]Cl3, NH4+, Fe^3+, [Fe(CN)6]3−, ¹³CH4. Поддержаны ²H, ¹³C, ¹⁵N, ¹⁸O. Вода отделяется знаком ·.')]
function route(event,virtualSteps){
 const [key,query]=location.hash.slice(1).split('?')
 $('#projectLink').hidden=true
 $('#projectStatus').textContent=''
 if(key==='project'){
  if(!$('#surface section')){history.replaceState(null,'','#formula');route()}
  return openProject(new URLSearchParams(query).get('state'))
 }
 const active=Object.hasOwn(pages,key)?key:['bank','mine','system'].includes(key)?key:'home'
 activeWorker?.terminate()
 lastExperiment=null
 $('#surface').replaceChildren()
 $('#labHome').hidden=active!=='home'
 $('#workspace').hidden=active==='home'
 document.title='Orbita · '+(pages[active]?.[0]||({home:'Химическая лаборатория',bank:'Банк равновесий',mine:'Мои реакции',system:'Решатель'})[active])
 window.scrollTo(0,0)
 if(active==='home')return
 const bank=['bank','mine','system'].includes(active)
 $('#project').hidden=bank
 const group=labGroups.find(g=>g.keys.includes(active))
 $('#labTitle').textContent=group.title
 const items=group.keys.map(id=>[id,pages[id]||[id==='bank'?'Банк равновесий':id==='mine'?'Мои реакции':'Решатель']])
 $('#instruments').innerHTML=items.map(([id,[label]])=>'<a href="#'+id+'" '+(active===id?'aria-current="page"':'')+'>'+label+'</a>').join('')+lessonLinks(group)
 if(active==='system')return systemScreen(new URLSearchParams(query))
 if(bank)return openBank(active,new URLSearchParams(query))
 pages[active][1](new URLSearchParams(query),virtualSteps)
 inspectCalculation(active)
}
window.addEventListener('DOMContentLoaded',()=>{renderLabHome();fetch('elements.json').then(r=>r.json()).then(data=>{Chem.setElements(data);window.onhashchange=route;route()}).catch(e=>{ $('#labHome').hidden=true;$('#workspace').hidden=false;$('#surface').textContent='Ошибка запуска. '+e.message })})

pages.balance=['Реакции',s=>tool('Баланс реакции',field('eq','Схема без коэффициентов',s.get('eq')||'FeS2 + O2 → Fe2O3 + SO2')+field('amounts','Реагенты по порядку, моль через ;','')+field('yield','Выход продукта, %','100'),v=>{
 const {coeff,species,split,text}=Chem.balance(v.eq)
 const lines=species.map((p,i)=>[p.display,coeff[i],p.z])
 let out='<small>Баланс атомов и заряда</small><h2>'+text+'</h2>'+table(['Частица','Коэфф.','Заряд'],lines)
 if(v.amounts.trim()){
  const a=v.amounts.split(';').map(x=>Number(x.trim().replace(',','.'))),y=Number(v.yield.replace(',','.'))
  if(a.length!==split||a.some(x=>!(x>0&&Number.isFinite(x)))||!v.yield.trim()||!(y>=0&&y<=100))Chem.fail('Проверь количества и выход от 0 до 100 %.')
  const ext=a.map((x,i)=>x/coeff[i]),e=Math.min(...ext)
  out+='<p>Лимитирует '+ext.map((x,i)=>x===e?species[i].display:'').filter(Boolean).join(', ')+'. Степень протекания ξ = min(nᵢ/νᵢ) = '+num(e)+' моль.</p>'+table(['Продукт','Теория, моль','При выходе, г'],species.slice(split).map((p,i)=>[p.display,num(e*coeff[i+split]),num(e*coeff[i+split]*p.mass*y/100)]))
 }
 return out+'<p>Атомы и заряд сохранены. Возможность реакции и её скорость требуют отдельной проверки.</p>'
},'Разделяй вещества пробелами вокруг +. Для полуреакций указывай e-, H+, H2O или OH- явно. Пример Fe^2+ → Fe^3+ + e-.')]

pages.units=['Единицы',()=>tool('Перевод единиц',field('from','Исходная величина','25 °C')+field('to','Результат в','K',Object.keys(Chem.units)),v=>'<h2>'+num(Chem.convert(v.from,v.to),10)+' '+esc(v.to)+'</h2>','Используй обозначения из списка. Примеры: 250 мл, 0,15 М, 98 кПа. Моляльность C(m) задаётся на килограмм растворителя.')]
