importScripts('spatial.js?v=ed29a1553a2d','pose.js?v=5d5119b8fc7e')
onmessage=async({data:{record,pins,axis,spacing,analyze}})=>{
 try{
  const O=await import('./ocl926.js?v=0b2de8f99986')
  O.Resources.register((await import('./mmff926.js?v=2ed8f9743bb5')).default)
  const f=poseEngine.field(O,record)
  if(analyze){postMessage({analysis:f.torsions});return}
  if(axis){
   const points=poseEngine.scan(f,record,axis,spacing,(i,n)=>postMessage({phase:'Сканирование · '+i+' / '+n}))
   postMessage({points})
  }else{
   const result=poseEngine.minimize(f,poseEngine.initial(record),{pins},frame=>postMessage({frame}))
   postMessage({pose:result,terms:f.torsions})
  }
 }catch(e){postMessage({error:e instanceof Error?e.message:'Расчёт MMFF94 недоступен для этой структуры.'})}
}
