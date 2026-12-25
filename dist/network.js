const pathways=[
 ['HCl + NaOH → NaCl + H2O','Разбавленные растворы, нейтрализация. Тепловой эффект не рассчитывается.'],
 ['CaCO3 + HCl → CaCl2 + H2O + CO2','Избыток кислоты, выход CO₂ из раствора.'],
 ['Ca(OH)2 + CO2 → CaCO3 + H2O','Известковая вода. При достаточном пересыщении возможно помутнение.'],
 ['CaCO3 + CO2 + H2O → Ca^2+ + HCO3^-','В избытке CO₂ возможно растворение осадка.'],
 ['CH3COOH + NaOH → CH3COONa + H2O','При частичной нейтрализации образуется буфер.'],
 ['NH3 + HCl → NH4Cl','Протонирование аммиака в воде.'],
 ['CuSO4 + NaOH → Cu(OH)2 + Na2SO4','При превышении произведения растворимости возможен голубой осадок.'],
 ['Cu(OH)2 + NH3 → [Cu(NH3)4]^2+ + OH^-','Избыток аммиака способствует образованию синего комплекса. Вода в координационной сфере опущена.']
]
function reactions(f){
 const matches=pathways.filter(([eq])=>!f||eq.split(/ (?:→|\+) /).includes(f))
 return matches.map(([eq,note])=>{
  const names=eq.split(/ (?:→|\+) /)
  return '<h3>'+Chem.balance(eq).text+'</h3><p>'+note+'</p><div class="line"><a href="#balance?eq='+encodeURIComponent(eq)+'">Стехиометрия →</a>'+names.filter(x=>x in book).map(x=>'<a href="#passport?f='+encodeURIComponent(x)+'">'+x+'</a>').join('')+'</div>'
 }).join('<hr>')
}
pages.network=['Превращения',s=>tool('Сеть реакций',field('f','Фильтр по участнику',s.get('f')||'Все',['Все',...new Set(pathways.flatMap(([e])=>e.split(/ (?:→|\+) /)))]),v=>reactions(v.f==='Все'?'':v.f),'Учебные уравнения для водных систем. Вклад активностей и конкурирующих равновесий см. в разделе «Константы».')]
