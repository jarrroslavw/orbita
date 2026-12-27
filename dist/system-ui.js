'use strict'
const examples31={
 nickel:{label:'Ni²⁺ · шесть ступеней с NH₃',series:'NH3',feed:{'Ni+2':.001,NH3:.04,'NO3-':.002}},
 chelate:{label:'Ni²⁺ · хелаты с этилендиамином',series:'NH2CH2CH2NH2',feed:{'Ni+2':.001,NH2CH2CH2NH2:.002,'NO3-':.002}},
 competition:{label:'Ag⁺ и Cu²⁺ · NH₃ и Cl⁻',file:'minteq.v4',lines:[534,3416,3424,3432,3472,878,886,838,846,854,862,2038,2046,2054,2062,2094,2102,2110,2118,11412],feed:{'Ag+':.001,'Cu+2':.0001,'Cl-':.0012,NH3:.003,'NH4+':.01,'NO3-':.01}},
 water:{label:'Вода · автопротолиз',file:'phreeqc',lines:[212],feed:{}},
 agcl:{label:'AgCl · растворимость',file:'minteq.v4',lines:[11412],feed:{'AgCl(s)@Cerargyrite':.001}},
 rain:{label:'CO₂ и вода',file:'minteq.v4',lines:[534,4600,4608,12625],feed:{'CO2(g)':.001}},
 halides:{label:'Осадки AgCl и AgBr',file:'minteq.v4',lines:[11412,11524],feed:{'Ag+':.002,'Cl-':.001,'Br-':.001}},
 lime:{label:'Кальцит и арагонит',file:'phreeqc',lines:[212,235,242,970,975],feed:{'Ca+2':.001,'HCO3-':.002,'Na+':.002,'Cl-':.002}},
 dissolve:{label:'AgCl в аммиаке',file:'minteq.v4',lines:[534,3416,3424,3432,2094,2102,2110,2118,11412],feed:{'AgCl(s)@Cerargyrite':.001,NH3:.01}},
 phosphate:{label:'Дигидрофосфат натрия',file:'minteq.v4',lines:[534,4256,4264,4272],feed:{'Na+':.01,'H2PO4-':.01}},
 ammonia:{label:'Аммиачный буфер',file:'minteq.v4',lines:[534,3416],feed:{NH3:.01,'NH4+':.01,'Cl-':.01}},
 silver:{label:'Амминные комплексы серебра',file:'minteq.v4',lines:[534,3416,3424,3432],feed:{NH3:.01,'Ag+':.001,'NO3-':.001}}
}
const activityLabels={ideal:'Идеальный раствор',limit:'Предельный закон Дебая — Хюккеля',davies:'Дэвис',extended:'Расширенный Дебай — Хюккель',sit:'SIT · пары противоионов'}
function activityControls(T){
 return '<div class="amountGrid">'+field('temperature','Температура, K',T)+
  '<label>Активности<select id="activity">'+Object.entries(activityLabels).map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join('')+'</select></label></div>'+
  '<label hidden id="coeffField">Свои параметры · по одному в строке<textarea id="coeff" rows="3"></textarea></label>'+
  '<details><summary>Метод, допущения и параметры</summary><p>Активность воды равна 1. Стандарт раствора 1 моль/кг. Для нейтральных форм γ = 1. Поправки при 298,15 K. Ограничения по I в моль/кг · предельный закон 0,001, Дэвис и расширенный закон 0,1, SIT 0,5. Идеальная модель для концентрированных растворов ненадёжна.</p>'+
  '<p>Для расширенного закона укажи размер в Å, например Ag+ 3. Для SIT укажи катион, анион и ε в кг/моль, например Ag+ Cl- 0.031. Введённые параметры заменяют табличные. В SIT учитываются только противоположные заряды. Нет параметра — расчёт остановится.</p>'+
  '<p>Температурный пересчёт в пределах 278,15–323,15 K использует полиномы или постоянную энтальпию, если доступны. Проверь диапазон в источнике. Пересчёт ориентировочный.</p>'+
  '<a href="https://github.com/usgs-coupled/phreeqc3/blob/'+bankRevision+'/database/phreeqc.dat">Размеры ионов и полиномы</a> · <a href="https://github.com/usgs-coupled/phreeqc3/blob/'+bankRevision+'/database/sit.dat">SIT</a></details>'
}
function readCoefficients(model){
 const params={}
 if(!['extended','sit'].includes(model))return params
 for(const line of $('#coeff').value.split(/\r?\n/)){
  if(!line.trim())continue
  const fields=line.trim().split(/\s+/)
  if(fields.length!==(model==='sit'?3:2))throw Error('Проверь формат параметров.')
  const v=number(fields.pop(),model==='sit'?-100:1e-8,100)
  const ions=fields.map(f=>Species.get(f))
  if(!ions[0].z||model==='sit'&&!(ions[0].z>0&&ions[1].z<0))throw Error('Проверь знаки зарядов параметров.')
  params[ions.map(s=>s.formula).join(' ')]=v
 }
 return params
}
function presentSolution(r,series){
 const reactions=r.adjusted
 const labels=r.particles.map(s=>s.id)
 const ph=labels.indexOf('H+(aq)')
 const linear=row=>row.map((v,i)=>v?num(v)+' × '+labels[i]:'').filter(Boolean).join(' + ')
 return '<small>1 кг воды · '+num(reactions[0].temp)+' K</small><h2>'+(ph<0?'Равновесный состав':'pH '+num(-r.a[ph],8))+'</h2>'+
 '<p>'+activityLabels[r.model]+' · I = '+num(r.I,8)+' моль/кг · итераций по активностям '+r.iteration+'</p>'+
 bindingReport(series)+
 (r.used.length?table(['Ион или пара',r.model==='sit'?'ε, кг/моль':'Размер, Å'],r.used.map(([id,v])=>[id,num(v,9)])):'')+
 (r.gases?.length?table(['Газ','Давление, атм'],r.gases.map(g=>[g.id,num(g.pressure,8)]))+'<p>Сумма парциальных давлений · '+num(r.pressure,8)+' атм. Газ идеальный, пары воды исключены.</p>':'')+
 (r.phases?.length?'<h3>Твёрдые фазы</h3>'+table(['Фаза','моль','Δn, моль','SI до','SI'],r.phases.map(p=>[p.id,num(p.n,8),num(p.delta),num(p.before),num(p.si)]))+
 (r.baselineError?'<p>'+esc(r.baselineError)+'</p>':'')+'<p>SI до · гипотетическое полное растворение всего запаса. Δn &gt; 0 означает осаждение. При наличии фазы SI ≈ 0, при отсутствии SI ≤ 0. Кинетика не учитывается.</p>'+
 phaseLinks(r.phases):'')+
 table(['Частица','моль','lg a'],labels.map((s,i)=>[s,num(r.n[i],8),num(r.a[i],8)]))+
 '<p>Итераций Ньютона · '+r.iterations+'. Оценка по отношению диагоналей QR · '+num(r.ratio)+'.</p>'+
 table(['Невязка','Максимум'],[['Баланс',num(r.mass)],['Заряд',num(r.charge)],['lg Q − lg K',num(r.action)]])+
 '<details><summary>Уравнения и источники</summary><p>Σ νᵢ lg aᵢ = lg K. Балансы приведены для количеств в моль.</p>'+
 table(['Реакция','lg K','Метод','Источник'],reactions.map(v=>[v.eq,num(v.k,10),v.method,v.source]))+
 table(['Сохраняемая сумма','Итого'],r.B.map((v,i)=>[linear(v),num(r.total[i],9)]))+'</details>'
}
async function systemScreen(params){
 const root=$('#surface')
 root.innerHTML='<section><h2>Система</h2><label>Исходные реакции<select id="recipe"><option value="mine">Мои реакции</option>'+
 Object.entries(examples31).map(([id,e])=>'<option value="'+id+'">'+e.label+'</option>').join('')+
 '</select></label><label>Подбор<select id="selection"><option value="manual">Ручной</option><option value="guided">С подтверждением</option><option value="auto">Автоматический</option></select></label>'+
 '<p>Подбор предлагает автопротолиз и известные ступени протонирования аммиака, карбоната и фосфата в той же базе. Список ограничен. Проверь полноту модели.</p><div id="pick"></div>'+
 '<a href="#mine">Изменить набор →</a></section><article><div id="settings"></div><div role="status" id="answer">Загрузка…</div></article>'
 const output=$('#answer'),settings=$('#settings'),pick=$('#pick')
 const fail=e=>{output.textContent=e.message}
 let entries=[],chosen=[],particles=[],worker,disposeView
 try{entries=await readBank()}catch{pick.textContent='Не удалось загрузить банк.'}
 if(!output.isConnected)return
 const byId=new Map(entries.map(r=>[r.id,r]))
 const recipe=$('#recipe'),selection=$('#selection')
 if(Object.hasOwn(examples31,params.get('example')))recipe.value=params.get('example')
 function stop(){
  disposeView?.();disposeView=null;worker?.terminate();worker=null;output.textContent=''
 }
 function build(){
  stop();settings.replaceChildren();pick.replaceChildren()
  try{
   const sample=examples31[recipe.value]
   if(recipe.value==='competition')pick.innerHTML='<p>Сокращённая модель MINTEQ v4. Для Cu включена только первая ступень связывания NH₃. Учитываются гидролиз, хлорокомплексы и AgCl. Другие осадки исключены.</p>'
   let rows
   if(sample?.series){
    rows=CoordinationSeries.nickel(sample.series)
    pick.innerHTML='<p>Модель замещения воды · 25 °C. Учитываются только ступени связывания нейтрального лиганда. Протонирование, гидролиз и осадки исключены. Результат описывает заданную сеть.</p>'+
     '<a target="_blank" rel="noopener" href="'+CoordinationSeries.source+'">Martell и Smith · таблица Harvey ↗</a>'+
     '<p>lg K при I → 0. В пределе разбавления принято 1 л воды ≈ 1 кг. Для концентрированных растворов это приближение ненадёжно.</p>'
   }
   else if(sample)rows=sample.lines.map(i=>byId.get(sample.file+':'+i))
   else{
    const set=JSON.parse(localStorage.getItem(shelfKey)||'null')
    if(!set?.rows?.length)throw Error('Добавь реакции из банка или выбери пример.')
    if(set.revision!==bankRevision||set.format!=='orbita-reactions/1')throw Error('Проверь версию набора.')
    rows=set.rows.map(item=>typeof item==='string'?byId.get(item):customReaction(item))
   }
   if(rows.some(r=>!r))throw Error('Нет записи банка. Проверь подключение и открой раздел ещё раз.')
   if(rows.length>100)throw Error('Для расчёта выбери набор до 100 реакций.')
   const base=rows.length
   selection.disabled=!!sample?.series
   if(!sample?.series&&selection.value!=='manual'){
    const file=rows.find(r=>r.file)?.file||'phreeqc'
    const forms=rows.flatMap(r=>Reactions.inspect(r).reaction?.parts.map(p=>p.s.formula)||[])
    const choices=file==='phreeqc'?[212,309,[235,242],[337,343,349]]:file==='minteq.v4'?[534,3416,[4600,4608],[4256,4264,4272]]:[6437]
    const extra=[choices[0]]
    if(choices.length>1){
     if(forms.some(s=>['NH3','NH4+'].includes(s)))extra.push(choices[1])
     if(forms.some(s=>['CO3-2','HCO3-','CO2','H2CO3'].includes(s)))extra.push(...choices[2])
     if(forms.some(s=>s.includes('PO4')))extra.push(...choices[3])
    }
    for(const i of extra){
     const r=byId.get(file+':'+i)
     if(r&&!rows.includes(r))rows.push(r)
    }
   }
   chosen=rows.map((row,i)=>{
    const {reaction,error}=Reactions.inspect(row)
    const line=document.createElement('div')
    line.innerHTML='<label class="choice"><input type="checkbox" '+(error?'disabled':i<base||selection.value==='auto'?'checked':'')+'><span>'+esc(row.eq)+'</span></label><small>'+esc(error||((i>=base?'Подбор · ':'')+(row.id||'Своя')+' · lg K '+num(reaction.k,9)))+'</small>'+
      (error?'':'<button type="button" class="turn">Развернуть</button>')
    pick.append(line)
    const entry={line,reaction}
    if(!error)line.querySelector('button').onclick=()=>{
     entry.reaction=Reactions.reverse(entry.reaction)
     line.querySelector('span').textContent=entry.reaction.eq
     line.querySelector('small').textContent=(row.id||'Своя')+' · lg K '+num(entry.reaction.k,9)
     configure()
    }
    return entry
   })
   configure()
  }catch(e){fail(e)}
 }
 function selected(){return chosen.filter(x=>x.line.querySelector('input').checked).map(x=>x.reaction)}
 function configure(){
  stop()
  const old=Object.fromEntries([...settings.querySelectorAll('[data-id]')].map(e=>[e.dataset.id,e.value]))
  settings.replaceChildren()
  try{
   const sample=examples31[recipe.value],net=checkNetwork(selected())
   particles=net.species.filter(s=>s.phase!=='l')
   const spectators=Object.entries(sample?.feed||{}).filter(([f])=>!particles.some(s=>s.formula===f||s.id===f))
   settings.innerHTML='<h2>Начальные количества</h2><p>1 кг воды, a(H₂O) = 1. Ввод в моль до перераспределения. Учитываются только отмеченные равновесия.</p>'+
    '<p>'+esc(net.warnings.join(' '))+'</p><div class="amountGrid">'+particles.map(s=>'<label>'+esc(s.id)+'<input data-id="'+esc(s.id)+'" value="'+esc(old[s.id]??sample?.feed[s.id]??sample?.feed[s.formula]??0)+'"></label>').join('')+'</div>'+
    field('inert','Инертные ионы, моль · пример Na+ 0.01; Cl- 0.01',spectators.map(([f,v])=>f+' '+v).join('; '))+
    '<div id="physics"></div><button id="solveSystem">Рассчитать систему</button>'
   if(particles.some(s=>s.phase==='g')){
    $('#physics').innerHTML='<label>Газовая фаза<select id="boundary"><option value="closed">Закрытая · фиксированный объём</option><option value="open">Открытая · заданное давление</option></select></label>'+
     field('volume','Объём над водой, л','1')+field('pressure','Парциальное давление, атм','0.00042')+
     '<p>Для закрытого объёма задай количество газа выше. Открытый резервуар поддерживает давление одного газа. Ограничение · 1 атм.</p>'
    const toggle=()=>{
     const open=$('#boundary').value==='open'
     $('[name=volume]').parentElement.hidden=open
     $('[name=pressure]').parentElement.hidden=!open
     settings.querySelectorAll('[data-id]').forEach((el,i)=>el.parentElement.hidden=open&&particles[i].phase==='g')
    }
    $('#boundary').onchange=toggle;toggle()
   }
   $('#physics').insertAdjacentHTML('beforeend',activityControls(net.independent[0].temp))
   $('#activity').onchange=()=>{
    $('#coeffField').hidden=!['extended','sit'].includes($('#activity').value)
    $('#coeff').value=''
    $('#coeff').placeholder=$('#activity').value==='sit'?'Ag+ Cl- 0.031':'Ag+ 3'
   }
   $('#solveSystem').onclick=calculateSystem
  }catch(e){fail(e)}
 }
 async function calculateSystem(){
  stop()
  try{
   const reactions=selected()
   const feed=Object.fromEntries([...settings.querySelectorAll('[data-id]')].map(e=>[e.dataset.id,e.parentElement.hidden?0:number(e.value,0,100)]))
   const spectators=[]
   for(const token of $('[name=inert]').value.split(';').filter(s=>s.trim())){
    const fields=token.trim().split(/\s+/)
    if(fields.length!==2)throw Error('Для каждого иона укажи формулу и количество через пробел.')
    const s=Species.get(fields[0])
    if(!s.z||s.phase!=='aq'||Object.hasOwn(feed,s.id))throw Error('Укажи уникальные инертные ионы вне системы реакций.')
    feed[s.id]=number(fields[1],1e-20,100);spectators.push(s)
   }
   const all=[...particles,...spectators]
   const charge=all.reduce((a,s)=>a+s.z*feed[s.id],0)
   if(Math.abs(charge)>1e-10*all.reduce((a,s)=>a+Math.abs(s.z)*feed[s.id],0))throw Error('Начальный заряд '+num(charge)+' моль. Добавь противоионы.')
   const model=$('#activity').value,params=readCoefficients(model)
   const T=number($('[name=temperature]').value,.01,10000)
   const gasMode=$('#boundary')?.value
   const volume=gasMode==='closed'?number($('[name=volume]').value,1e-6,1e6):null
   const pressure=gasMode==='open'?number($('[name=pressure]').value,1e-15,1):null
   const curves={}
   if(reactions.some(r=>r.temp!==T&&r.analytical)){
    const marker=output.appendChild(document.createTextNode('Температурные данные…'))
    const response=await fetch('temperature.json?rev='+bankRevision)
    const data=await response.json()
    if(!marker.isConnected)return
    if(data.revision!==bankRevision)throw Error('Несовместимая версия температурных данных.')
    for(const r of reactions)if(r.file&&data.curves[r.id])curves[r.id]=data.curves[r.id]
   }
   const w=activeWorker=worker=new Worker('system-worker.js?v=35df30030088')
   output.textContent='Расчёт…'
   w.onerror=()=>{w.terminate();output.textContent='Не удалось запустить решатель.'}
   w.onmessage=({data})=>{
    w.terminate()
    if(w!==worker||!output.isConnected)return
    if(data.error)output.textContent=data.error
    else{
     const series=bindingSeries(data.result)
     output.innerHTML=presentSolution(data.result,series)
     if(series.length)disposeView=mountCoordination(output.querySelector('.ligandView'),series)
    }
   }
   w.postMessage({reactions,feed,options:{spectators,gasMode,volume,pressure,T,curves,params,model}})
  }catch(e){fail(e)}
 }
 recipe.onchange=()=>{history.replaceState(null,'','#system?example='+recipe.value);build()}
 selection.onchange=build;pick.onchange=configure;settings.oninput=stop;build()
}
