importScripts('constants.js?v=2d93a259fb39','equilibrium.js?v=0e0a8f05d32d')
onmessage=({data})=>{
 try{postMessage({results:data.map(x=>solve(x))})}
 catch(e){postMessage({error:e.message})}
}
