importScripts('constants.js?v=2d93a259fb39','equilibrium.js?v=dbb5f1334c11')
onmessage=({data})=>{
 try{postMessage({results:data.map(x=>x.phase?mineral(x):solve(x))})}
 catch(e){postMessage({error:e.message})}
}
