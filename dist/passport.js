'use strict'
// Explicit record links; do not infer crystal phase or charge from a molecular formula.
const book={
 H2O:['Вода',962,'Растворитель','Автопротолиз и фазовое равновесие'],
 H2:['Водород',783,'Простое вещество','Связь H–H',[], 'h2'],
 NaCl:['Хлорид натрия',5234,'Соль','Диссоциация, гидратация ионов',[9008678],'salt'],
 CaCO3:['Карбонат кальция',10112,'Соль','Растворимость зависит от фазы и состава раствора',[9000095,9000226]],
 HCl:['Хлороводород',313,'Водный раствор — сильная кислота','Нейтрализация'],
 NaOH:['Гидроксид натрия',14798,'Щёлочь','Нейтрализация'],
 CH3COOH:['Уксусная кислота',176,'Слабая кислота','Ацетатный буфер'],
 NH3:['Аммиак',222,'Слабое основание','Лиганд, аммонийный буфер'],
 CO2:['Диоксид углерода',280,'Кислотный оксид','Равновесие с растворённым углеродом'],
 H3PO4:['Ортофосфорная кислота',1004,'Трёхосновная кислота','Ступенчатая диссоциация'],
 CuSO4:['Сульфат меди(II)',24462,'Соль','Образование гидроксида и амминных комплексов'],
 'MgCl2·6H2O':['Бишофит',null,'Кристаллогидрат','Окружение магния в кристалле',[9011352],'complex']
}
pages.passport=['Паспорт',s=>tool('Вещество',field('f','Подборка',s.get('f')||'CaCO3',Object.keys(book)),({f})=>{
 const [title,cid,category,detail,cells=[],topic]=book[f],x=Chem.formula(f)
 return '<small>'+category+'</small><h2>'+title+' · '+x.display+'</h2><p>'+detail+'</p><div class="line">'+
 '<a href="#formula?f='+encodeURIComponent(f)+'">'+num(x.mass,7)+' г/моль · состав</a>'+
 (cid?'<a href="https://pubchem.ncbi.nlm.nih.gov/compound/'+cid+'">PubChem CID '+cid+' ↗</a>':'')+
 cells.map(id=>'<a href="./#cod?q='+id+'">COD '+id+'</a>').join('')+
 (cells.length===2?'<a href="./#compare?a='+cells[0]+'&b='+cells[1]+'">Сравнить фазы</a>':'')+
 (topic?'<a href="./#'+topic+'">Практикум</a>':'')+'</div>'+moreInfo(f)
},'Паспорт связывает конкретные записи. Условия и источники свойств указаны рядом с величинами.')]
function moreInfo(f){return (['CO2','CaCO3'].includes(f)?'<p><a href="#carbon">Открыть опыт с известковой водой →</a></p>':'')+constantInfo(f)+reactions(f)}
