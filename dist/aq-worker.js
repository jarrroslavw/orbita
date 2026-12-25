importScripts('constants.js?v=2d93a259fb39','equilibrium.js?v=d50fab544b12')
onmessage=({data})=>{
 try{postMessage({results:data.map(x=>solve(x))})}
 catch(e){postMessage({error:e.message})}
}
