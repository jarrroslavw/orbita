'use strict'
function balanceAudit(eq){
 const {species,coeff,split}=Chem.balance(eq)
 const keys=[...new Set(species.flatMap(s=>Object.keys(s.atoms))),'Заряд']
 const rows=keys.map(k=>{
  const terms=species.map((s,i)=>BigInt(coeff[i])*BigInt(k==='Заряд'?s.z:s.atoms[k]||0))
  const sum=a=>a.reduce((x,y)=>x+y,0n)
  return [k,sum(terms.slice(0,split)),sum(terms.slice(split))]
 })
 const pyrite=split===2&&species.map(s=>s.display).join(' ')==='FeS₂ O₂ Fe₂O₃ SO₂'
 return '<p>Для каждого элемента и заряда сумма νᵢNᵢ слева равна сумме справа. Целочисленное исключение даёт минимальные положительные коэффициенты при единственном отношении.</p>'+
 table(['Баланс','Слева','Справа'],rows)+(pyrite?'<p>В пирите Fe(+II) и дисульфид S₂²⁻. Четыре Fe отдают 4 e⁻, восемь S(−I) при переходе в S(+IV) отдают 40 e⁻. В 11 O₂ кислород принимает 44 e⁻.</p>':'')
}
function solutionAudit(active){
 const {cases,results}=lastExperiment
 const index=Number($('article [type=range]')?.value||0)
 function point(i){
  const entry=results[i],r=entry.final||entry,input=cases[i],h=r.ions[0]
  const model=input.model||models[0]
  const law=['γ = 1','lg γ = −0,509 z² (√I/(1 + √I) − 0,3 I)','lg γ = −0,509 z² √I'][models.indexOf(model)]
  let html='<p>'+version+' · 25 °C · '+model+'. '+law+'. I = ½ Σ mᵢzᵢ² = '+num(r.strength,8)+' моль/кг. В законе для γ используется численное значение I в моль/кг.</p>'+
   '<p>При m° = 1 моль/кг активность aᵢ = γᵢmᵢ/m°. '+(input.ph==null?'pH найден делением интервала пополам по балансу зарядов.':'pH задан, заряд компенсирован внешним реагентом.')+
   ' pH = −lg a(H⁺) ≈ −lg('+num(h.a/h.m,8)+' × '+num(h.m,8)+') = '+num(r.ph,8)+'.</p>'
  if(entry.final){
   const a=name=>r.ions.find(ion=>ion.name===name).a
   html+='<p>После обмена с фазой Δn = '+num(entry.x)+' моль/кг (плюс при осаждении). SI = lg(a(Ca²⁺) a(CO₃²⁻) / Kₛₚ). Произведение активностей '+num(a('Ca²⁺'))+' × '+num(a('CO₃²⁻'))+'. При нуле логарифм не определён.</p>'+
    table(['Фаза','Kₛₚ','SI до','SI после'],['calcite','aragonite'].map((k,j)=>[j?'Арагонит':'Кальцит',num(K[k]),num(entry.initial[k]),num(r[k])]))
  }
  return html+'<p>Итераций по I '+r.iteration+'. Относительная невязка заряда |Σ mᵢzᵢ| / Σ mᵢ|zᵢ| = '+num(Math.abs(r.charge)/r.total)+'. Максимальная относительная невязка сумм форм с заданным общим содержанием '+num(r.residual)+'. Допуск 10⁻⁸.</p><a href="#constants">Константы и источники</a>'
 }
 return active==='carbon'?'<h3>Заданные условия</h3>'+point(0)+'<h3>Точка кривой № '+(index+1)+'</h3>'+point(index+1):point(index)
}
function inspectCalculation(active){
 const section=$('#surface section'),article=$('article')
 const panel=document.createElement('details')
 panel.className='inspector'
 panel.innerHTML='<summary>Как получен результат?</summary><div></div>'
 section.append(panel)
 function refresh(){
  if(!panel.open)return
  const fields=[...section.querySelectorAll('[name]')].filter(el=>!el.parentElement.hidden)
  let info=''
  if(!article.querySelector('h2,table')&& !lastExperiment)info='Нет готового расчёта.'
  else if(active==='balance')info=balanceAudit($('[name=eq]').value)
  else if(active==='formula'){
   const f=Chem.formula($('[name=f]').value)
   info='M = Σ nᵢMᵢ ≈ '+f.parts.map(p=>p.n+' × '+num(p.m/p.n,8)).join(' + ')+' = '+num(f.mass,8)+' г/моль. Массовая доля ωᵢ = nᵢMᵢ / M.'
  }else if(lastExperiment)info=solutionAudit(active)
  else info=({
   virtual:'Количество добавленного вещества в ммоль равно произведению молярности на объём в мл. Для равновесия решаются балансы и уравнения lg Q = lg K. Для присутствующей чистой твёрдой фазы SI = 0. Перечень учтённых реакций приведён отдельно для каждого стакана.',
   complexes:'[MLₙ] = β[M][L]ⁿ. Численно решается баланс LΣ = [L] + [протонированные формы] + n[MLₙ]. Для Cu дополнительно [Cu²⁺][OH⁻]² ≤ Kₛₚ. Здесь используются численные значения концентраций в моль/л.',
   thermo:'ΔᵣG = ΔᵣH° − TΔᵣS° + RT ln Q. Для кДж/моль значения энтропии и R в Дж/(моль·K) делятся на 1000.',
   units:'Пересчёт через базовую единицу одной размерности. T/K = t/°C + 273,15.'
  })[active]||'Для справочных данных проверяй источник и условия в записи.'
  panel.lastChild.innerHTML=table(['Параметр','Ввод'],fields.map(el=>[el.parentElement.firstChild.textContent,el.value]))+info
 }
 panel.ontoggle=refresh
 new MutationObserver(refresh).observe(article,{childList:true,subtree:true})
}
