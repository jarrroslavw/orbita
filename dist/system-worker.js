'use strict'
importScripts('activities.js?v=59598874e217','gas.js?v=3cf761bd6928','phases.js?v=8eef18c06186','system-check.js?v=e1e3feba0c84','matrix.js?v=e1932651f357','newton.js?v=df701269cfcc')
onmessage=({data})=>{
 try{postMessage({result:solveSystem(data.reactions,data.feed,data.options)})}
 catch(error){postMessage({error:error.message})}
}
