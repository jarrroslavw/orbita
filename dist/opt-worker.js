importScripts('local-shapes.js?v=2da91fd37a73','fit.js?v=045ef4a1e28c','ring-geometry.js?v=d92c98f753fd','optimize.js?v=8e15897d1c7b')
onmessage=({data})=>{
 try{
  const result=optimizeGeometry(data.record,data.options,step=>postMessage({step}))
  postMessage({result})
 }catch(e){postMessage({error:e.message})}
}
