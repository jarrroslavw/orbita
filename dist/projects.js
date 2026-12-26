'use strict'
const projectKey='orbita.lab.v1'
const projectFields=()=>[...document.querySelectorAll('#surface section [name]')]
const curveChecks=()=>[...document.querySelectorAll('article input[type=checkbox]')]
function currentProject(){
 const page=$('#instruments [aria-current]').hash.slice(1)
 const fields=Object.fromEntries(projectFields().map(el=>[el.name,el.value]))
 const range=$('article [type=range]')
 const graph=range?{point:+range.value,checks:curveChecks().map(el=>el.checked),trace:$('article select')?.selectedIndex||0}:null
 if(!$('article h2,article table,article a')||$('article .error'))throw Error('Для сохранения нужен завершённый расчёт. Проверь ввод.')
 const state={format:'orbita-lab/1',method:'engine-1',data:version,page,fields,graph,inspector:$('.inspector').open}
 if(page==='vessel')state.actions=actions
 if(page==='virtual'){
  state.actions=$('article').steps()
  state.method='virtual-2'
  state.data=bankRevision
 }
 validateState(state)
 return state
}
function validateState(s){
 const fail=()=>{throw Error('Проверь формат, версию и параметры проекта Orbita.')}
 if(!s||s.format!=='orbita-lab/1'||(s.page==='virtual'?!['virtual-1','virtual-2'].includes(s.method)||s.data!==bankRevision:s.method!=='engine-1'||s.data!==version)||
  typeof s.page!=='string'||!Object.hasOwn(pages,s.page)||!s.fields||typeof s.fields!=='object'||
  Array.isArray(s.fields)||Object.values(s.fields).some(x=>typeof x!=='string'||x.length>1000||/[\r\n]/.test(x))||
  typeof s.inspector!=='boolean'||(s.notes!=null&&(typeof s.notes!=='string'||s.notes.length>4000)))fail()
 if(s.page==='vessel'){
  composition(s.actions)
  if(s.actions.some(a=>typeof a.f!=='string'||(a.f==='H2O'&&a.n!==0)))fail()
 }
 if(s.page==='virtual'){
  if(s.graph||!Array.isArray(s.actions)||s.actions.length>50)fail()
  s.actions.forEach(VirtualLab.validate)
 }
 if(s.graph){
  const {point,trace,checks}=s.graph
  if(!Number.isInteger(point)||point<0||point>600||![0,1,2].includes(trace)||
   !Array.isArray(checks)||checks.some(x=>typeof x!=='boolean'))fail()
 }
}
function restoreGraph(g){
 if(!g)return
 const trace=$('article select')
 if(trace){trace.selectedIndex=g.trace;trace.dispatchEvent(new Event('change'))}
 const range=$('article [type=range]'),checks=curveChecks()
 if(!range||g.point>+range.max||checks.length!==g.checks.length)throw Error('Не удалось восстановить точку кривой.')
 checks.forEach((el,i)=>el.checked=g.checks[i])
 range.value=g.point
 range.dispatchEvent(new Event('input',{bubbles:true}))
}
function projectMessage(message){
 $('#project').open=true
 $('#projectStatus').textContent=message
}
function openProject(raw){
 try{
  if(!raw)throw Error('Сохранённого проекта нет.')
  if(raw.length>1000000)throw Error('Слишком большой проект.')
  const s=JSON.parse(raw)
  validateState(s)
  history.replaceState(null,'','#'+s.page)
  route(null,s.page==='virtual'?s.actions:undefined)
  const fields=projectFields()
  if(fields.length!==Object.keys(s.fields).length||fields.some(el=>!Object.hasOwn(s.fields,el.name)||
   (el.options&&![...el.options].some(o=>o.value===s.fields[el.name]))))throw Error('Поля проекта несовместимы.')
  fields.forEach(el=>el.value=s.fields[el.name])
  $('#notes').value=s.notes||''
  $('.inspector').open=s.inspector
  if(s.page==='vessel'){
   actions=s.actions.map(({f,n,w})=>({f,n,w}))
   $('[name=model]').dispatchEvent(new Event('change'))
  }else $('form')?.dispatchEvent(new Event('change'))
  const article=$('article')
  function finish(){
   if(!article.isConnected)return
   try{
    if(!article.querySelector('h2,table,a')||article.querySelector('.error'))throw Error('Расчёт не выполнен. Проверь условия.')
    restoreGraph(s.graph)
    const changed=typeof s.result==='string'&&s.result!==resultText(article,s.page)
    projectMessage(changed?'Проект пересчитан. Текст результата изменился, сверь его с файлом.':'Проект открыт. Результат получен заново.')
   }catch(e){projectMessage(e.message)}
  }
  if(article.textContent==='Расчёт…'){
   projectMessage('Пересчитываю…')
   const observer=new MutationObserver(()=>{observer.disconnect();finish()})
   observer.observe(article,{childList:true})
  }else finish()
 }catch(e){projectMessage('Не удалось открыть проект. '+e.message)}
}
function resultText(article,page){
 if(page!=='virtual')return article.innerText
 // Include all balance and species tables regardless of expanded panels.
 const closed=[...article.querySelectorAll('details:not([open])')]
 try{
  closed.forEach(el=>el.open=true)
  return article.innerText
 }finally{closed.forEach(el=>el.open=false)}
}
function projectReport(state){
 const article=$('article')
 const index=state.graph?.point||0
 const selected=lastExperiment?.results[state.page==='carbon'?index+1:index]
 return {...state,selected,main:state.page==='carbon'?lastExperiment?.results[0]:undefined,
  explanation:state.inspector?$('.inspector div').innerText:undefined,notes:$('#notes').value,title:$('section h2').textContent,
  parameters:projectFields().filter(el=>!el.parentElement.hidden).map(el=>[el.parentElement.firstChild.textContent,el.value]),
  conditions:$('section p')?.textContent||'',result:resultText(article,state.page),
  references:[...article.querySelectorAll('a')].map(a=>[a.textContent,a.href]),
  constants:lastExperiment?constants:undefined,sources:lastExperiment?sources:undefined,
  series:article.chartData,inputs:lastExperiment?.cases}
}
function projectAction(action){
 try{
  if(action==='load')return openProject(localStorage.getItem(projectKey))
  const state=currentProject()
  if(action==='share'){
   const url=new URL(location.href)
   url.hash='project?'+new URLSearchParams({state:JSON.stringify(state)})
   const link=$('#projectLink')
   link.hidden=false;link.value=url.href;link.select()
   return projectMessage('Скопируй выделенную ссылку. Заметки в неё не входят.')
  }
  const report=projectReport(state)
  const data=JSON.stringify(report,null,2)
  if(new Blob([data]).size>1000000)throw Error('Размер проекта превышает 1 МБ.')
  if(action==='save'){
   localStorage.setItem(projectKey,data)
   projectMessage('Проект сохранён в этом браузере.')
  }else if(action==='print')window.print()
  else if(action==='tex'){
   const text=[report.title,state.method+' · '+state.data,...report.parameters.map(row=>row.join(' = ')),
    $('#doses')?.innerText,report.conditions,report.result,report.explanation,report.notes,...report.references.map(row=>row.join(' '))].filter(Boolean).join('\n')
   const escaped=text.replace(/[\\{}%_$#&^~]/g,c=>({'\\':'\\textbackslash{}','^':'\\textasciicircum{}','~':'\\textasciitilde{}'}[c]||'\\'+c)).replaceAll('\n','\\par\n')
   saveFile('orbita.tex','% XeLaTeX\n\\documentclass{article}\n\\usepackage{fontspec}\n\\setmainfont{DejaVu Sans}\n\\begin{document}\n'+escaped+'\n\\end{document}\n','text/plain')
  }else saveFile('experiment.'+action,data,'application/json')
 }catch(e){projectMessage(e.message)}
}
$('#project').addEventListener('click',e=>{
 if(e.target.dataset.action)projectAction(e.target.dataset.action)
})
$('#projectFile').onchange=async e=>{
 const file=e.target.files[0]
 if(!file)return
 e.target.value=''
 if(file.size>1000000)return projectMessage('Предел размера файла — 1 МБ.')
 try{openProject(await file.text())}catch{projectMessage('Не удалось прочитать файл.')}
}
$('#surface').addEventListener('input',()=>$('#projectLink').hidden=true)
