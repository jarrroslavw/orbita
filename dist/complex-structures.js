'use strict'
// Each key is an aqueous species, never a sum formula search. All coordinates
// here are unitless teaching models. COD identifiers point to separate salts.
const ComplexStructures=(()=>{
 const {en,ligands}=CoordinationSeries
 const primer='https://sitesmedia.s3.amazonaws.com/chem/files/2013/01/Coordination_chemistry_Primer.pdf'
 const mit='https://chem.libretexts.org/Ancillary_Materials/Laboratory_Experiments/Wet_Lab_Experiments/MIT_Labs/Lab_1%3A_Chemical_Equilibrium/Experiment_1%3A_Coordination_Chemistry_-_Nickel_Complexes'
 const copper='https://chemguide.co.uk/inorganic/complexions/ligandexch.html'
 const records=new Map()
 function register(metal,ligand,n,z,cn,shape,source,cod){
  const center=Species.get(metal),l=ligands.get(ligand)
  const symbol=Object.keys(center.atoms)[0],base=ligand.replace(/-$/,'')
  const charge=center.z+n*Species.get(ligand).z
  const suffix=charge?(charge>0?'+':'-')+(Math.abs(charge)>1?Math.abs(charge):''):''
  const count=n*l.d,water=cn===6?cn-count:0
  const name=Species.get('['+symbol+(n?'('+base+')'+(n>1?n:''):'')+(water?'(H2O)'+(water>1?water:''):'')+']'+suffix).display.replace('NH₂CH₂CH₂NH₂','en').replace('(Cl)','Cl')
  const record={metal,ligand,n,z,cn,shape,source,cod,count,water,name,symbol}
  const stems=n?[symbol+'('+base+')'+(n>1?n:'')]:[symbol]
  if(n===1||base==='Cl')stems.push(symbol+base+(n>1?n:''))
  for(const stem of stems)for(const f of [stem,'['+stem+']']){
   const species=Species.get(f+suffix)
   records.set([metal,ligand,n,species.id].join('|'),record)
  }
 }
 // Element data load asynchronously in the laboratory.
 function init(){
  for(const ligand of ['NH3',en]){
   const end=6/ligands.get(ligand).d
   for(let n=0;n<=end;n++)register('Ni+2',ligand,n,28,6,'октаэдр',ligand===en?mit:primer,
    !n?1001170:n===end?(ligand===en?2208391:1010638):null)
  }
  register('Ag+','NH3',2,47,2,'линия','https://chem.libretexts.org/Courses/University_of_California_Davis/Chem_124A%3A_Fundamentals_of_Inorganic_Chemistry/08%3A_Coordination_Chemistry/8.02%3A_Structure_and_Nomenclature_of_Coordination_Compounds/8.2.02%3A_Coordination_Numbers_and_Geometry/8.2.2.02%3A_Molecular_Examples',1010670)
  register('Cu+2','Cl-',4,29,4,'тетраэдр',copper,2001811)
  register('Cu+2','NH3',4,29,6,'вытянутый октаэдр',copper)
 }
 function resolve(g,s){
  if(!records.size)init()
  return records.get([g.metal,g.ligand,s.n,s.form+'(aq)'].join('|'))
 }
 // Keep adjacent sites for both nitrogens of each chelate. A representative
 // isomer is drawn; the equilibrium network does not distinguish isomers.
 function scene(record){
  const {z,cn,count,ligand}=record
  const dirs=localShapes.directions[cn]
  const order=cn!==6?dirs.map((_,i)=>i):z===29?[0,1,2,3,4,5]:[0,2,4,1,3,5]
  const atoms=[[z,0,0,0,0]],bonds=[],donors=[],solvent=[],bridges=[]
  const add=(element,v,parent)=>{
   const i=atoms.push([element,...v,0])-1
   bonds.push([parent,i,1])
   return i
  }
  const vec=(v,r)=>v.map(x=>x*r)
  const sum=(u,v)=>u.map((x,i)=>x+v[i])
  for(const [i,key] of order.entries()){
   const u=dirs[key],water=i>=count,elementNumber=water?8:ligand==='Cl-'?17:7
   const point=vec(u,water&&z===29?2.55:2)
   const id=add(elementNumber,point,0)
   ;(water?solvent:donors).push(id)
   if(elementNumber===17)continue
   if(!water&&ligand===en){
    if(i%2){
     const v=dirs[order[i-1]]
     const a=add(6,sum(vec(v,2.42),vec(u,1.14)),donors[i-1])
     const b=add(6,sum(vec(u,2.42),vec(v,1.14)),id)
     bonds.push([a,b,1]);bridges.push(a,b)
    }
    continue
   }
   // N and O lie on Cartesian axes in the line and octahedron templates.
   const axis=u.findIndex(x=>Math.abs(x)>.99)
   for(let j=0;j<(water?2:3);j++){
    const theta=water?(j?1:-1)*52.25*Math.PI/180:Math.acos(1/3)
    const phi=water?.58:j*2*Math.PI/3+(i%2)*Math.PI/3
    const h=vec(u,Math.cos(theta))
    h[(axis+1)%3]=Math.sin(theta)*Math.cos(phi)
    h[(axis+2)%3]=Math.sin(theta)*Math.sin(phi)
    add(1,sum(point,vec(h,.88)),id)
   }
  }
  return {atoms,bonds,donors,solvent,bridges,dim:3}
 }
 return {resolve,scene}
})()
