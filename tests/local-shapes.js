const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const read=name=>fs.readFileSync(__dirname+'/../dist/'+name,'utf8')
const {levels,harmonics,directions,geometries,environment}=vm.runInNewContext(read('local-shapes.js')+';localShapes')
const rows=JSON.parse(read('elements.json'))
for(let z=1;z<=118;z++){
 const list=levels(rows,z)
 assert.equal(list.reduce((s,b)=>s+b.count,0),z)
 for(const {l,count} of list)assert.ok(count>=1&&count<=2*Object.keys(harmonics[l]).length)
}
for(const [n,dirs] of Object.entries(directions)){
 assert.equal(dirs.length,+n)
 assert.equal(geometries[n].length,+n-1)
 for(const v of dirs)assert.ok(Math.abs(Math.hypot(...v)-1)<1e-10)
}
function pairs(z,q,...orders){
 return environment({atoms:[[z,0,0,0,q]],bonds:orders.map((o,i)=>[0,i+1,o])},0).e
}
assert.equal(pairs(8,0,1,1),2)
assert.equal(pairs(7,1,1,1,1,1),0)
assert.equal(pairs(6,0,2,2),0)
assert.equal(pairs(54,0,1,1,1,1),2)
assert.equal(pairs(26,2,1,1,1,1),null)
assert.equal(pairs(7,0,2,1,1),null)
assert.equal(pairs(6,0,4,4),null)
for(const dim of [2,3]){
 const records=['pack.json','extended.json'].flatMap(name=>JSON.parse(read(name))).filter(r=>r.dim===dim)
 const candidates=records.filter(r=>r.atoms.some((_,i)=>environment(r,i).e!==null))
 console.log(dim+'D records with a candidate centre',candidates.length,'/',records.length)
}
const {context}=vm.runInNewContext(read('local-shapes.js')+';localShapes')
const record=(zs,bonds)=>({atoms:zs.map(z=>[z,0,0,0,0]),bonds})
assert.equal(context(record([8,1,1],[[0,1,1],[0,2,1]]),0).basis,'sp³')
const amide=record([7,1,1,6,8],[[0,1,1],[0,2,1],[0,3,1],[3,4,2]])
assert.equal(context(amide,0).type,'conjugated')
const metal=record([47,7,7],[[0,1,1],[0,2,1]])
assert.equal(context(metal,0).donors.length,2)
assert.equal(context(metal,1).type,'bound')
