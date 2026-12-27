// RDKit runs in a disposable worker. A cancelled search cannot edit the draft.
async function forceSearch({block,field,count},notify=()=>{}){
 if(!['UFF','MMFF94'].includes(field)||![1,8,24].includes(count))throw Error('Проверь настройки поиска.')
 if(typeof DecompressionStream==='undefined')throw Error('Для расчёта нужен браузер с поддержкой распаковки gzip.')
 notify('Загрузка RDKit')
 const {default:init,compressed}=await import('./rdkit-v020.js?v=94bef51403a4')
 const bytes=Uint8Array.from(atob(compressed),c=>c.charCodeAt(0))
 const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
 const wasmBinary=new Uint8Array(await new Response(stream).arrayBuffer())
 const binary=await WebAssembly.compile(wasmBinary)
 const rd=await init({instantiateWasm(imports,ready){ready(new WebAssembly.Instance(binary,imports))},printErr:()=>{}})
 rd.setVerbose(false)
 notify('Поиск · '+field)
 const options={format:'molblock',sanitize:true,addHs:true,removeHs:false,randomSeed:42,
  numConfs:count,forceField:field,maxIters:800,embedParams:{enforceChirality:true}}
 let out
 try{out=JSON.parse(rd.embed(block,JSON.stringify(options)))}catch{}
 if(!out||out.error||!out.molblocks?.length)throw Error('RDKit не построил модель. Проверь валентности, заряды и связи.')
 if(out.forceField!==field)throw Error('Для этой структуры нет полного набора параметров '+field+'. Изменения не применены.')
 if(out.numAtoms>500)throw Error('После добавления водорода превышен предел 500 атомов.')
 const hits=[]
 out.energies.forEach((energy,i)=>{
  if(out.converged[i]&&Number.isFinite(energy)&&out.molblocks[i])hits.push({block:out.molblocks[i],energy})
 })
 if(!hits.length)throw Error('Нет сошедшихся минимумов за 800 итераций. Попробуй другое поле или увеличь выборку.')
 return {field,count,hits:hits.sort((a,b)=>a.energy-b.energy),version:rd.version(),generated:out.molblocks.length}
}
if(typeof self!=='undefined')self.onmessage=async({data})=>{
 try{postMessage({search:await forceSearch(data,phase=>postMessage({phase}))})}
 catch(e){postMessage({error:e.message||'Ошибка расчёта RDKit.'})}
}
