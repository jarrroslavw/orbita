'use strict'
// Project a formation equation onto the same augmented basis as checkNetwork.
// Only exact single-metal ML_i reactions are assigned a formation constant.
function bindingSeries(r){
 const {species,basis}=checkNetwork(r.adjusted)
 const amounts=new Map(r.particles.map((s,i)=>[s.id,r.n[i]]))
 const aq=species.filter(s=>s.phase==='aq')
 const series=[]
 for(const m of aq){
  const element=m.formula.split('+')[0]
  if(!/^[A-Z][a-z]?$/.test(element)||element==='H'||m.z<=0)continue
  const total=r.particles.reduce((sum,s,i)=>sum+(s.atoms[element]||0)*r.n[i],0)
  if(!total)continue
  const forms=aq.filter(s=>s.atoms[element]===1&&s.id!==m.id)
  for(const ligand of aq){
   if(ligand.atoms[element]||ligand.formula==='H+')continue
   const atom=Object.keys(ligand.atoms)[0]
   const steps=[]
   for(const form of forms){
    const n=form.atoms[atom]/ligand.atoms[atom]
    if(!Number.isInteger(n)||n<1||form.z!==m.z+n*ligand.z)continue
    if([...new Set([...Object.keys(form.atoms),...Object.keys(ligand.atoms)])].some(e=>
     e!==element&&(form.atoms[e]||0)!==n*(ligand.atoms[e]||0)))continue
    const row=species.map(s=>s.id===form.id?1:s.id===m.id?-1:s.id===ligand.id?-n:0)
    let beta=0
    for(const b of basis){
     const scale=row[b.pivot]
     beta+=scale*b.k
     for(let j=0;j<row.length;j++)row[j]-=scale*b.a[j]
    }
    if(row.some(x=>Math.abs(x)>1e-8))continue
    const molal=amounts.get(form.id)
    steps.push({n,form:form.formula,beta,molal,fraction:molal/total})
   }
   if(!steps.length)continue
   steps.sort((a,b)=>a.n-b.n)
   for(const s of steps){
    const prev=steps.filter(t=>t.n===s.n-1)
    s.step=s.n===1?s.beta:prev.length===1?s.beta-prev[0].beta:null
   }
   const free=amounts.get(m.id)
   series.push({metal:m.formula,ligand:ligand.formula,total,steps,
    free:{n:0,form:m.formula,molal:free,fraction:free/total,beta:0,step:null},
    average:steps.reduce((sum,s)=>sum+s.n*s.fraction,0),
    fraction:steps.reduce((sum,s)=>sum+s.fraction,0)})
  }
 }
 return series
}
function structuralLinks(g,s){
 const record=ComplexStructures.resolve(g,s)
 if(!record)return ''
 const comparison=record.cod?'<a target="_blank" rel="noopener" href="./#cod?q='+record.cod+'">Соль для сравнения · COD '+record.cod+' ↗</a>':''
 return '<div class="line"><a target="_blank" rel="noopener" href="'+record.source+'">Основание модели ↗</a>'+comparison+'</div>'
}
function bindingReport(r){
 const series=bindingSeries(r)
 if(!series.length)return ''
 return '<div class="binding"><h3>Распределение комплексов</h3>'+series.map(g=>
  '<div class="bindingGroup"><strong>'+esc(g.metal+' + '+g.ligand)+'</strong> · n̄ = '+num(g.average,6)+
  '<p>В этом ряду '+num(g.fraction*100)+' % металла</p>'+
  g.steps.map(s=>'<div class="bindingBar"><span>'+esc(s.form)+'</span><meter max="1" value="'+s.fraction+'"></meter><span>'+num(100*s.fraction)+' %</span></div>').join('')+
  table(['Форма','ммоль/кг','lg Kᵢ','lg βᵢ'],g.steps.map(s=>[s.form,num(1000*s.molal,7),num(s.step,7),num(s.beta,7)]))+
  g.steps.map(s=>ligandModel(s)+structuralLinks(g,s)).join('')+'</div>').join('')+
  '<p>Геометрия показана только для форм с отдельной моделью. Остальные формулы описывают состав.</p><details><summary>Как читать ряды</summary>Для M + iL ⇌ MLᵢ константы получены сложением уравнений по lg K при выбранной температуре. lg Kᵢ = lg βᵢ − lg βᵢ₋₁. Пропущенная или неоднозначная предыдущая ступень отмечена прочерком. n̄ = Σ i·m(MLᵢ)/mΣ(M). Доли и среднее относятся ко всему металлу, включая осадок. В числитель каждого ряда входят только его одноядерные формы с одним типом лиганда. Смешанные комплексы учитываются в балансе. Число лигандов не определяет число донорных атомов.</details></div>'
}
function seriesRows(v){
 const metal=Species.get(v.metal),ligand=Species.get(v.ligand)
 if(!/^[A-Z][a-z]?\+\d*$/.test(metal.formula)||metal.formula==='H+'||ligand.phase!=='aq'||ligand.atoms[Object.keys(metal.atoms)[0]])throw Error('Укажи одноатомный катион металла и свободный лиганд.')
 const lines=v.steps.trim().split(/\r?\n/)
 if(lines.length>100)throw Error('До 100 ступеней.')
 let previous=v.metal.trim()
 return lines.map((line,i)=>{
  const parts=line.trim().split(/\s+/)
  if(parts.length!==2)throw Error('Ступень '+(i+1)+' · укажи формулу и логарифм константы.')
  const [form,log]=parts
  const left=v.kind==='lg βᵢ'?v.metal.trim():previous
  const row=customReaction({eq:left+' + '+v.ligand.trim()+' ⇌ '+form,log,temp:v.temp,standard:'thermo',conditions:v.conditions,source:v.source})
  const reaction=Reactions.parse(row)
  const factor=s=>reaction.parts.find(p=>p.s.id===s.id)?.nu
  if(factor(Species.get(left))!==-1||factor(ligand)!==-(v.kind==='lg βᵢ'?i+1:1)||factor(Species.get(form))!==1||Species.get(form).phase!=='aq')
   throw Error('Проверь стехиометрию ступени '+(i+1)+'.')
  previous=form
  return row.raw
 })
}

function phaseLinks(phases){
 const unique=new Map(phases.map(p=>[p.id,p]))
 if(!unique.size)return ''
 return '<div class="phaseLinks"><strong>Кристаллические структуры</strong>'+
 [...unique.values()].map(p=>{
  const [formula,mineral]=p.id.split('(s)@')
  const entry=Species.solids[mineral]
  if(!p.cod||entry?.[1]!==p.cod||entry[2]!==formula){
   return '<p>'+esc(p.id)+' · <a target="_blank" rel="noopener" href="./#cod?q='+encodeURIComponent(formula.split('(s)')[0])+'">Подобрать запись COD по формуле ↗</a></p>'
  }
  const [title,id,,other]=entry
  return '<div><p>'+esc(formula+' · '+title)+'</p><div class="line">'+
   '<a target="_blank" rel="noopener" href="./#cod?q='+id+'">Ячейка COD '+id+' ↗</a>'+
   '<a target="_blank" rel="noopener" href="https://www.crystallography.net/cod/'+id+'.cif">CIF ↗</a>'+
   '<a target="_blank" rel="noopener" href="./#compare?a='+id+'&amp;b='+other+'">Сравнить с COD '+other+' ↗</a></div></div>'
 }).join('')+'<p>Записи COD показывают примеры структур. Расчёт равновесия не устанавливает структуру полученного образца. Условия измерений смотри в CIF.</p></div>'
}
