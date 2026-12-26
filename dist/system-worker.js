'use strict'
importScripts('phases.js?v=9034436bb3d7','system-check.js?v=e1e3feba0c84','matrix.js?v=e1932651f357','newton.js?v=df701269cfcc')
onmessage=({data})=>{
 try{postMessage({result:phaseSystem(data.reactions,data.feed,data.options)})}
 catch(error){postMessage({error:error.message})}
}
