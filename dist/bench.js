'use strict'
const $=s=>document.querySelector(s)
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const num=(x,d=5)=>Number.isFinite(x)?Number(x.toPrecision(d)).toLocaleString('ru-RU',{maximumSignificantDigits:d,useGrouping:false}):'—'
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
function route(){
 const [key,query]=location.hash.slice(1).split('?')
 const active=Object.hasOwn(pages,key)?key:'formula'
 $('nav').innerHTML=Object.entries(pages).map(([id,[label]])=>'<a href="#'+id+'" '+(active===id?'aria-current="page"':'')+'>'+label+'</a>').join('')
 pages[active][1](new URLSearchParams(query))
}
fetch('elements.json').then(r=>r.json()).then(data=>{Chem.setElements(data);window.onhashchange=route;route()}).catch(e=>$('#surface').textContent='Ошибка запуска. '+e.message)
