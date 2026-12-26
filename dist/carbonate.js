const carbonateModes=['Закрытая','Открытая по CO₂','Заданный pH']
function carbonateCase(v){
 const ca=number(v.ca,0,20)/1000,salt=number(v.salt,0,20)/1000
 const input={ca,na:salt,cl:salt,model:v.model,phase:phaseName(v.phase)}
 if(v.mode===carbonateModes[1])input.gas=number(v.gas,0,1)
 else input.carbon=number(v.dose,0,100)/1000
 if(v.mode===carbonateModes[2])input.ph=number(v.ph,2,12)
 return input
}
pages.carbon=['Карбонаты',s=>{
 const f=(key,label,value,options)=>field(key,label,s.get(key)??value,options)
 experiment('Известковая вода',f('mode','Условия',carbonateModes[0],carbonateModes)+
 f('ca','Исходный Ca(OH)₂, ммоль/кг','2')+f('dose','Поглощённый CO₂, ммоль/кг','2')+
 f('gas','Давление CO₂, атм','0.00042')+f('ph','Регулируемый pH','8')+
 f('salt','Фон NaCl, ммоль/кг','0')+f('phase','Твёрдая фаза','Обе фазы',phases)+f('model','Активности','Дэвис',models),v=>{
 const input=carbonateCase(v)
 const open=v.mode===carbonateModes[1]
 for(const [name,on] of [['dose',!open],['gas',open],['ph',v.mode===carbonateModes[2]]])$('[name='+name+']').parentNode.hidden=!on
 history.replaceState(null,'','#carbon?'+new URLSearchParams(v))
 const scan=span(0,open?Math.max(.001,input.gas):Math.max(.001,input.carbon,4*input.ca),32)
 runBatch([input,...scan.map(x=>({...input,[open?'gas':'carbon']:x}))],([r,...series],out)=>{
  out.innerHTML='<small>Равновесная масса · мг/кг воды</small><h2>'+num(r.remaining*Chem.formula("CaCO3").mass*1000)+'</h2><p>Кривая показывает серию независимых равновесий. Текущие параметры и состав раствора приведены ниже.</p>'
  graph(out,open?'pCO₂, атм':'Поглощённый CO₂, ммоль/кг',['CaCO₃, мг/кг'],series.map((a,i)=>[scan[i]*(open?1:1000),a.remaining*Chem.formula("CaCO3").mass*1000]),(i,p)=>p.textContent='pH '+num(series[i].final.ph)+' · SI кальцита до осаждения '+num(series[i].initial.calcite))
  const items=r.final.ions.filter(a=>['CO₂*','HCO₃⁻','CO₃²⁻'].includes(a.name))
  const ct=items.reduce((s,a)=>s+a.m,0)
  const result=document.createElement('div')
  result.innerHTML='<h3>Состав при заданных условиях</h3>'+table(['Форма','ммоль/кг','% растворённого C'],items.map(a=>[a.name,num(1000*a.m),num(100*a.m/ct)]))+
   '<div class="line"><a href="./#cod?q=9000095">Кальцит</a><a href="./#cod?q=9000226">Арагонит</a><a href="./#compare?a=9000095&b=9000226">Сравнить в 3D →</a></div><p>Вернуться к текущим условиям можно кнопкой «Назад».</p>'+phaseReport(r,v.phase)
  out.append(result)
 })
 },'1 кг воды, 25 °C. В закрытой системе задаётся общее количество поглощённого CO₂. В открытой активность CO₂* равна KH · pCO₂ / 1 атм. При фиксированном pH добавляется эквивалент NaOH или HCl. Скорость газообмена и зародышеобразования не рассчитывается.')
}]
