const base='https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/'
const fields='Title,MolecularFormula,MolecularWeight,IUPACName,Charge,ConnectivitySMILES,ExactMass,TPSA,XLogP,HBondDonorCount,HBondAcceptorCount,InChIKey,RotatableBondCount'
function compact(c){
 const xyz=c.coords?.[0],v=xyz?.conformers?.[0],at=c.atoms,b=c.bonds
 if(!v||!at||!v.x||!v.y)return
 const idx=new Map(at.aid.map((k,i)=>[k,i])), charges=new Map((at.charge||[]).map(o=>[o.aid,o.value])),pos=new Map(xyz.aid.map((k,i)=>[k,i]))
 const atoms=at.aid.map((k,i)=>{let j=pos.get(k);return [at.element[i],v.x[j],v.y[j],v.z?v.z[j]:0,charges.get(k)||0]})
 if(atoms.some(a=>!a.every(Number.isFinite)))return
 return {CID:c.id.id.cid,dim:v.z?3:2,atoms,bonds:(b?.aid1||[]).map((k,i)=>[idx.get(k),idx.get(b.aid2[i]),b.order[i]]).filter(([i,j])=>i!=null&&j!=null)}
}
