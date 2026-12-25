'use strict'
// Explicit 25 °C log K entries, not PHREEQC's temperature-polynomial overrides.
const constants={
 water:[-14,'H₂O ⇌ H⁺ + OH⁻','Учебное округление',['H2O']],
 carbon1:[10.329-16.681,'CO₂* + H₂O ⇌ H⁺ + HCO₃⁻','PHREEQC',['CO2','CaCO3']],
 carbon2:[-10.329,'HCO₃⁻ ⇌ H⁺ + CO₃²⁻','PHREEQC',['CO2','CaCO3']],
 calcite:[-8.45,'CaCO₃ (кальцит) ⇌ Ca²⁺ + CO₃²⁻','PHREEQC',['CaCO3']],
 aragonite:[-8.336,'CaCO₃ (арагонит) ⇌ Ca²⁺ + CO₃²⁻','PHREEQC',['CaCO3']],
 gas:[-1.468,'CO₂ (газ) ⇌ CO₂* (водн.)','PHREEQC',['CO2']],
 ammonium:[-9.252,'NH₄⁺ ⇌ NH₃ + H⁺','PHREEQC',['NH3']],
 phos1:[19.553-21.721,'H₃PO₄ ⇌ H⁺ + H₂PO₄⁻','PHREEQC',['H3PO4']],
 phos2:[12.346-19.553,'H₂PO₄⁻ ⇌ H⁺ + HPO₄²⁻','PHREEQC',['H3PO4']],
 phos3:[-12.346,'HPO₄²⁻ ⇌ H⁺ + PO₄³⁻','PHREEQC',['H3PO4']],
 acetate:[Math.log10(1.8e-5),'CH₃COOH ⇌ H⁺ + CH₃COO⁻','OpenStax',['CH3COOH']],
 cu:[Math.log10(1.7e13),'Cu²⁺ + 4NH₃ ⇌ [Cu(NH₃)₄]²⁺','LibreTexts',['CuSO4','NH3']],
 fe:[Math.log10(890),'Fe³⁺ + SCN⁻ ⇌ [FeSCN]²⁺','LibreTexts',[]],
 cuoh:[Math.log10(2.2e-20),'Cu(OH)₂ ⇌ Cu²⁺ + 2OH⁻','Растворимость',['CuSO4']]
}
const sources={
 PHREEQC:'https://github.com/usgs-coupled/phreeqc3/blob/ad051df9e511c5d3636386b4cf19fa0f8dd1903d/database/phreeqc.dat',
 OpenStax:'https://openstax.org/books/chemistry-2e/pages/h-ionization-constants-of-weak-acids',
 LibreTexts:'https://chem.libretexts.org/Courses/City_College_of_San_Francisco/Chemistry_101B/11%3A_Appendices/11.03%3A_Formation_Constants_for_Complex_Ions',
 Растворимость:'https://chem.libretexts.org/Courses/University_of_Florida/CHM2047%3A_One-Semester_General_Chemistry_%28Kleiman%29/14%3A_Chemical_Equilibrium_in_Solutions/14.03%3A_Solubility_and_Precipitation_Equilibria/14.3.E%3A_Solubility_and_Precipitation_%28Exercises%29',
 NIST:'https://webbook.nist.gov/cgi/cbook.cgi?ID=C7732185&Mask=2025'
}
const version='aq-1'
const K=Object.fromEntries(Object.entries(constants).map(([name,[log]])=>[name,10**log]))
function constantInfo(f){
 const rows=Object.values(constants).filter(r=>!f||r[3].includes(f))
 if(!rows.length)return '<p>Константы для этой записи в подборке отсутствуют.</p>'
 return table(['Равновесие','lg K','Источник'],rows.map(([log,eq,src])=>[eq,num(log,7),src]))+
 '<p>'+version+' · 25 °C, 1 атм. Стандарт раствора 1 моль/кг, газ — фугитивность относительно 1 атм. Активности воды и чистых твёрдых фаз приняты равными 1. Для PHREEQC взяты явные log_k, без температурных полиномов. Учебные константы OpenStax и LibreTexts используем как приближения для разбавленных растворов. Неопределённости не заданы.</p><div class="line">'+Object.entries(sources).map(([k,url])=>'<a target="_blank" rel="noopener" href="'+url+'">'+k+' ↗</a>').join('')+'</div>'
}
if(typeof pages!=='undefined')pages.constants=['Константы',()=>{$('#surface').innerHTML='<section><h2>Константы</h2>Значения относятся к уравнениям в указанном направлении.</section><article>'+constantInfo()+'</article>'}]
