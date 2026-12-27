const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const read=name=>fs.readFileSync(__dirname+'/../dist/'+name,'utf8')
const {measure}=vm.runInNewContext(read('spatial.js')+';spatial')
const O=[0,0,0],X=[1,0,0],Y=[0,1,0],Z=[0,0,1]
assert.equal(measure('distance',[O,[3,4,0]]),5)
assert.equal(measure('angle',[X,O,Y]),90)
assert.equal(measure('angle',[X,O,[-1,0,0]]),180)
assert.equal(measure('plane',[X,Y,O,[0,0,-2]]),2)
assert.equal(measure('plane',[X,X,O,Y]),null)
assert.equal(measure('torsion',[X,O,Y,[0,1,1]]),-90)
assert.equal(measure('torsion',[X,O,Y,[0,1,-1]]),90)
assert.equal(measure('torsion',[X,X,Y,O]),null)
console.log('Spatial measurements OK')

const {shell,cellGeometry}=vm.runInNewContext(read('cif.js')+read('spatial.js')+';({cellGeometry,shell:spatial.shell})')
for(const [id,file,z,n,shape] of [[9008678,14,17,6,'октаэдр'],[9008789,14,17,8,'куб'],[9008620,14,17,6,'октаэдр'],[9011352,17,8,6,'октаэдр'],[9000095,7,8,6,'октаэдр'],[9000226,7,8,9,'']]){
 const raw=JSON.parse(read('cod/cells'+file+'.json'))[id]
 const s=shell(raw,0)
 assert.equal(s.neighbors.length,n)
 assert.equal(s.geometry,shape)
 assert.ok(s.neighbors.every(h=>h.z===z))
 if(id===9008678){
  assert.ok(Math.abs(s.neighbors[0].d-2.82028)<1e-8)
  assert.equal(shell(raw,0,2).neighbors.length,0)
  assert.equal(shell(raw,0,4).neighbors.length,18)
  assert.equal(cellGeometry(raw,2).siteIndex.filter(i=>i===0).length,27)
 }
}
const skew=[[2,4,8,90,90,10],[[6,0,0,0]]]
assert.equal(shell(skew,0,.8).neighbors.length,2) // translations ±(2,-1,0)
for(const [id,file,z] of [[1010638,4,7],[1001170,1,8]]){
 const raw=JSON.parse(read('cod/cells'+file+'.json'))[id]
 const site=raw[1].findIndex(a=>a[0]===28)
 const sphere=shell(raw,site)
 assert.equal(sphere.neighbors.length,6)
 assert.ok(sphere.neighbors.every(n=>n.z===z))
}
console.log('Periodic coordination OK')
