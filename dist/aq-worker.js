importScripts('constants.js?v=2d93a259fb39','equilibrium.js?v=c8fd1fd6be94')
onmessage=({data})=>{
 try{postMessage({results:data.map(x=>x.phase?mineral(x):solve(x))})}
 catch(e){postMessage({error:e.message})}
}
