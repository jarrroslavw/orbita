'use strict'
// Only specified ligand notation identifies the donors. A composition is not a structure.
const CoordinationSeries=(()=>{
 const en='NH2CH2CH2NH2'
 const ligands=new Map([
  ['NH3',{name:'Аммиак',symbol:'NH₃',donor:'N',d:1,cid:222}],
  [en,{name:'Этилендиамин',symbol:'en',donor:'N',d:2}],
  ['Cl-',{name:'Хлорид',symbol:'Cl⁻',donor:'Cl',d:1,cid:312}],
  ['OH-',{name:'Гидроксид',symbol:'OH⁻',donor:'O',d:1,cid:961}]
 ])
 const source='https://chem.libretexts.org/Bookshelves/Analytical_Chemistry/Analytical_Chemistry_2.1_by_David_Harvey/Analytical_Chemistry_Volume_I_%28Harvey%29/10%3A_Appendix/10.12%3A_Formation_Constants'
 const constants=new Map([['NH3',[2.72,2.17,1.66,1.12,.67,-.03]],[en,[7.38,6.18,4.11]]])
 function nickel(ligand){
  let previous='Ni+2'
  return constants.get(ligand).map((log,i)=>{
   const form='Ni('+ligand+')'+(i?i+1:'')+'+2'
   const eq=previous+' + '+ligand+' ⇌ '+form
   previous=form
   return {eq,log,temp:298.15,standard:'thermo',source,id:'Harvey · '+ligands.get(ligand).symbol+' · '+(i+1)}
  })
 }
 return {ligands,en,source,nickel}
})()
