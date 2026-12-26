'use strict'
importScripts('system-check.js?v=e1e3feba0c84','matrix.js?v=e1932651f357','newton.js?v=9c699dfdbd8c')
onmessage=({data})=>{
 try{postMessage({result:aqueousSystem(data.reactions,data.feed,data.options)})}
 catch(error){postMessage({error:error.message})}
}
