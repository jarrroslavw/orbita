// Index position also identifies the row in the pinned COD snapshot.
const data=[]
let matches=[],ready=false,last
const clean=s=>s.toLowerCase().replace(/\s+/g,'')
function signature(s){
 const terms=s.match(/[A-Z][a-z]?(?:\d+(?:\.\d+)?)?/g)
 if(!terms||terms.join('')!==s)return ''
 return terms.map(x=>x.replace(/([a-zA-Z])1$/,'$1')).sort().join(' ')
}
const system=n=>n<1?0:n<=2?1:n<=15?2:n<=74?3:n<=142?4:n<=167?5:n<=194?6:7
function search(q){
 if(q.ids)return postMessage({byId:q.ids.map(id=>data.find(r=>r[0]===id))})
 const {text,only,sy,sg,els,year}=q
 const code=text.replace(/^COD\s*/i,'')
 const formula=signature(text.replace(/\s/g,''))
 const terms=els.split(/[,;\s]+/).filter(Boolean).map(e=>e[0].toUpperCase()+e.slice(1).toLowerCase())
 const number=/^\d{7}$/.test(code),name=text.toLowerCase()
 const local=[],other=[]
 for(let i=0;i<data.length;i++){
  const r=data[i]
  if(only&&!r[6]||sy&&system(r[4])!==sy||year&&year!==r[5])continue
  if(sg&&String(r[4])!==sg&&clean(r[3])!==sg)continue
  if(number?r[0]!==+code:formula?signature(r[1])!==formula:name&&!r[2].toLowerCase().includes(name)&&!String(r[0]).startsWith(name))continue
  if(terms.length){
   const symbols=r[1].match(/[A-Z][a-z]?/g)||[]
   if(!terms.every(e=>symbols.includes(e)))continue
  }
  ;(r[6]?local:other).push(i)
 }
 matches=local.concat(other)
 page(q,local.length)
}
function page(q,models){
 postMessage({id:q.id,start:q.start,total:matches.length,models,rows:matches.slice(q.start,q.start+40).map(i=>[...data[i],i])})
}
onmessage=({data:q})=>{
 last=q
 if(ready)q.start?page(q):search(q)
}
async function load(){
 for(let i=0;i<9;i++){
  const res=await fetch('cod/index'+i+'.json')
  if(!res.ok)throw Error()
  for(const row of await res.json())data.push(row)
  postMessage({loaded:data.length})
 }
 if(data.length!==533486)throw Error()
 ready=true
 if(last)search(last)
}
load().catch(()=>postMessage({failed:true}))
