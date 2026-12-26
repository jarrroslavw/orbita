'use strict'
// Gas standard state 1 atm. Closed volume refers to headspace above 1 kg water.
function gasBoundary(species,feed,options,T){
 const gases=species.filter(s=>s.phase==='g'),offsets={},fixed={}
 if(!gases.length)return {offsets,fixed}
 const {gasMode,volume,pressure}=options
 if(gasMode==='open'){
  if(gases.length!==1||!(pressure>0&&pressure<=1))throw Error('Для открытой системы задай давление одного газа от 0 (не включая) до 1 атм.')
  if(feed[gases[0].id])throw Error('Для открытого газа задают давление, а не количество.')
  fixed[gases[0].id]=Math.log10(pressure)
 }else{
  if(gasMode!=='closed'||!(volume>0&&Number.isFinite(volume)))throw Error('Задай положительный объём газовой фазы в литрах.')
  for(const s of gases)offsets[s.id]=Math.log10(.08205736608*T/volume)
 }
 return {offsets,fixed}
}
