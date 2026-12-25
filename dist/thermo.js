'use strict'
// Formation enthalpy in kJ/mol, absolute entropy in J/(mol K), 298.15 K and 1 bar.
const standard={'H₂O(ж)':[-285.830,69.95],'H₂O(г)':[-241.826,188.835],'H₂(г)':[0,130.68],'O₂(г)':[0,205.152]}
const thermalCases={
 'Испарение воды':{'H₂O(г)':1,'H₂O(ж)':-1},
 'Образование воды':{'H₂O(ж)':1,'H₂(г)':-1,'O₂(г)':-.5},
 'Образование пара':{'H₂O(г)':1,'H₂(г)':-1,'O₂(г)':-.5}
}
function thermo(name,T,Q){
 if(!Object.hasOwn(thermalCases,name)||!(T>=275&&T<=450)||!(Q>0&&Number.isFinite(Q)))throw Error('Нужны T от 275 до 450 K и Q > 0.')
 const terms=Object.entries(thermalCases[name])
 const sum=i=>terms.reduce((s,[x,n])=>s+n*standard[x][i],0)
 const H=sum(0),S=sum(1),G=H-T*S/1000,RT=.008314462618*T
 return {H,S,G,actual:G+RT*Math.log(Q),logK:-G/RT/Math.LN10}
}
if(typeof pages!=='undefined')pages.thermo=['Термодинамика',()=>tool('Энергия Гиббса',field('name','Процесс','Испарение воды',Object.keys(thermalCases))+field('T','Температура, K','298.15')+field('Q','Безразмерное Q','1'),v=>{
 const T=Number(v.T.replace(',','.')),Q=Number(v.Q.replace(',','.'))
 const r=thermo(v.name,T,Q)
 return '<small>ΔᵣG · кДж/моль</small><h2>'+num(r.actual,7)+'</h2><p>'+(Math.abs(r.actual)<1e-8?'Равновесие':r.actual<0?'Выгодно прямое направление':'Выгодно обратное направление')+'. Вывод относится к заданному Q, а не к скорости.</p>'+
 table(['Вещество','ν','ΔfH°, кДж/моль','S°, Дж/(моль·K)'],Object.entries(thermalCases[v.name]).map(([x,n])=>[x,n,...standard[x]]))+
 '<p>ΔᵣH° = ΣνΔfH° = '+num(r.H)+' кДж/моль. ΔᵣS° = ΣνS° = '+num(r.S)+' Дж/(моль·K).<br>ΔᵣG° ≈ ΔᵣH° − TΔᵣS° = '+num(r.G)+' кДж/моль.<br>ΔᵣG = ΔᵣG° + RT ln Q. lg K = −ΔᵣG°/(RT ln 10) = '+num(r.logK)+'.</p>'+
 table(['T, K','ΔᵣG°, кДж/моль'],[275,298.15,325,350,375,400,425,450].map(t=>[t,num(thermo(v.name,t,Q).G)]))+
 '<p>Исходные данные при 298,15 K и 1 бар. ΔCₚ принято равным нулю, экстраполяция ориентировочная. Для испарения Q ≈ p(H₂O)/1 бар. Для образования Q = a(H₂O)/(a(H₂)√a(O₂)).</p><a href="'+sources.NIST+'">NIST · H₂O</a> · <a href="https://webbook.nist.gov/cgi/cbook.cgi?ID=C1333740&Mask=1">H₂</a> · <a href="https://webbook.nist.gov/cgi/cbook.cgi?ID=C7782447&Mask=1">O₂</a>'
})]
