// Offline checks for COD search and unit cell expansion.
const fs=require('node:fs'), assert=require('node:assert/strict'),vm=require('node:vm')
const read=path=>JSON.parse(fs.readFileSync('dist/'+path))
let message
const scope=vm.createContext({elements:read('elements.json'),fetch:async path=>({ok:true,json:async()=>read(path)}),postMessage:m=>{message=m}})
const run=code=>vm.runInContext(code,scope)
run(fs.readFileSync('dist/cif.js','utf8'))
run(fs.readFileSync('dist/cod-worker.js','utf8'))
setImmediate(()=>{
 function find(text,filters={}){
  scope.onmessage({data:{text,els:'',id:1,start:0,...filters}})
  assert.ok(message.rows)
  return message
 }
 const ti=find('TiO2')
 assert.equal(ti.total,40)
 for(const phase of ['Anatase','Brookite','Rutile'])assert(ti.rows.some(x=>x[2]===phase))
 assert.equal(find('O2Ti').total,ti.total)
 assert.equal(find('COD 9000629',{els:'Na, Cl',sg:'225',sy:7,year:1978,only:true}).total,1)
 assert.equal(find('9000629',{els:'Fe'}).total,0)
 assert.equal(find('9000629',{sy:2}).total,0)
 assert.equal(find('5000035').rows[0][7],70982)
 assert.equal(find('',{only:true}).total,11960)
 for(const row of read('cod/examples.json')){
  const [id,,,,,,file]=row
  scope.input=read('cod/cells'+file+'.json')[id]
  const m=run('cellGeometry(input,1)')
  assert.ok(m.volume>0&&m.frame.length===12)
  if(id===9000629){
   assert.equal(m.atoms.length,27)
   assert.equal(run('cellGeometry(input,2)').atoms.length,125)
  }
 }
 console.log('COD search, filters, 30 minerals and cell repetition OK')
})
