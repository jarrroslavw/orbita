const phases=['Кальцит','Арагонит','Обе фазы']
const phaseName=v=>v==='Арагонит'?'aragonite':'calcite'
function saturation(r){
 const row=(name,si)=>[name,num(si,6),si===null?'Q = 0':Math.abs(si)<1e-7?'Насыщение':si>0?'Пересыщение':'Недонасыщение']
 return table(['Фаза','SI','Состояние'],[row('Кальцит',r.calcite),row('Арагонит',r.aragonite)])
}
function phaseReport({initial,final,x,remaining},phase){
 return '<small>До контакта с фазой · pH '+num(initial.ph)+'</small>'+saturation(initial)+
 '<h2>'+num(remaining*Chem.formula('CaCO3').mass)+' г CaCO₃</h2><p>Остаток твёрдой фазы на 1 кг воды. '+(x>=0?'Осаждение':'Растворение')+' '+num(Math.abs(x)*1000)+' ммоль/кг. '+(phase===phases[2]?'При обеих разрешённых фазах равновесие ограничивает кальцит с меньшим Ksp.':'Разрешена одна фаза.')+'</p>'+
 '<small>После установления равновесия</small>'+saturation(final)+report(final)
}
pages.solid=['Осаждение',()=>experiment('CaCO₃ в воде',
 field('ca','CaCl₂, ммоль/кг','1')+field('c','NaHCO₃, ммоль/кг','2')+field('solid','Исходная твёрдая фаза, ммоль/кг','0')+
 field('salt','Фон NaCl, ммоль/кг','0')+field('phase','Разрешить','Кальцит',phases)+modelField(),v=>{
 const ca=number(v.ca,0,100)/1000,carbon=number(v.c,0,100)/1000,salt=number(v.salt,0,100)/1000
 runBatch([{ca,carbon,cl:2*ca+salt,na:carbon+salt,model:v.model,phase:phaseName(v.phase),solid:number(v.solid,0,100)/1000}],([r],out)=>out.innerHTML=phaseReport(r,v.phase)+phaseLinks(['Calcite','Aragonite'].filter((s,i)=>v.phase===phases[2]||v.phase===phases[i]).map(name=>Species.get('CaCO3','s',name))))
},'Закрытая система. SI = lg(a(Ca²⁺) · a(CO₃²⁻) / Ksp). Пересыщение не определяет время появления осадка. При выборе обеих фаз исходная твёрдая фаза — кальцит.')]
