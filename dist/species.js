'use strict'
// Preserve connectivity notation. Equal element counts alone do not identify isomers.
const Species=(()=>{
 const records=new Map()
 const names={
  H2O:['Вода','Water',962],NH3:['Аммиак','Ammonia',222],CO2:['Диоксид углерода','Carbon dioxide',280],
  'H+':['Протон','Proton'],'OH-':['Гидроксид','Hydroxide'],'Cl-':['Хлорид','Chloride'],
  'Ag+':['Серебро(I)','Silver(I)'],'Ca+2':['Кальций','Calcium ion'],'NH4+':['Аммоний','Ammonium'],
  'HCO3-':['Гидрокарбонат','Bicarbonate'],'CO3-2':['Карбонат','Carbonate'],
  'Ag(NH3)2+':['Диамминсеребро(I)','Diamminesilver(I)']
 }
 // Name in the equilibrium bank, representative COD cell, formula, comparison.
 const solids={
  Calcite:['Кальцит',9000095,'CaCO3',9000226],
  Aragonite:['Арагонит',9000226,'CaCO3',9000095],
  Halite:['Галит',9008678,'NaCl',9008789],
  Cerargyrite:['Хлораргирит',9008597,'AgCl',9008596],
  Bromyrite:['Бромаргирит',9008596,'AgBr',9008597],
  Iodyrite:['Йодаргирит',9008859,'AgI',9008829],
  Fluorite:['Флюорит',9009005,'CaF2',9008678],
  Barite:['Барит',9000159,'BaSO4',9004122],
  PbI2:['Иодид свинца · пример политипа',9009114,'PbI2',9009140]
 }
 solids.Chlorargyrite=solids.Cerargyrite
 solids.Bromargyrite=solids.Bromyrite
 solids.Iodargyrite=solids.Iodyrite
 function get(input,phase='',mineral=''){
  let f=input.trim().replace(/:([0-9]*H2O)$/,'·$1').replace(/\(aq\)$/,'')
  if(!phase)phase=f.match(/\((s|l|g)\)$/)?.[1]||((f==='H2O'||f==='H₂O')?'l':'aq')
  f=f.replace(/\((s|l|g)\)$/,'').replace(/([+-])(\d+)$/,'^$2$1')
  if(f==='e-')throw Error('Для электрона нужен редокс-баланс.')
  if(/^[A-Z][a-z]?\d+[+-]$/.test(f))f=f.slice(0,-1)+'^'+f.slice(-1)
  const parsed=Chem.formula(f),z=parsed.z
  const base=parsed.display.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]*[⁺⁻]$/,'').replace(/[₀-₉]/g,c=>'₀₁₂₃₄₅₆₇₈₉'.indexOf(c))
  const formula=base+(z?(z>0?'+':'-')+(Math.abs(z)>1?Math.abs(z):''):'')
  if(phase!=='aq'&&z)throw Error('Заряженная неводная фаза.')
  if(phase==='l'&&formula!=='H2O')throw Error('Жидкая фаза кроме воды не поддержана.')
  const id=formula+'('+phase+')'+(mineral?'@'+mineral:'')
  if(!records.has(id)){
   const [ru,en,cid]=names[formula]||[],solid=phase==='s'&&solids[mineral]?.[2]===formula?solids[mineral]:undefined
   records.set(id,{id,formula,phase,mineral,z,atoms:parsed.atoms,mass:parsed.mass,display:parsed.display,
    ru:solid?.[0]||ru,en:mineral||en,cid,cod:solid?.[1],aliases:[]})
  }
  const r=records.get(id)
  if(!r.aliases.includes(input))r.aliases.push(input)
  return r
 }
 return {get,records,solids}
})()
