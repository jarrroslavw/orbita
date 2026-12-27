const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const read=name=>fs.readFileSync(__dirname+'/../dist/'+name+'.js','utf8')
const {inspect,shapes}=vm.runInNewContext(read('local-shapes')+';'+read('fit')+';geometryFit')
const record=vs=>({dim:3,atoms:[[6,0,0,0,0],...vs.map(v=>[1,...v,0])],bonds:vs.map((_,i)=>[i+1,0,1])})
for(const {id,sites} of shapes){
 for(let shift=0;shift<sites.length;shift++){
  const vectors=sites.map((_,i)=>{
   const [x,y,z]=sites[(i+shift)%sites.length]
   return [-y,.6*x-.8*z,.8*x+.6*z]
  }).reverse()
  const result=inspect(record(vectors),0)
  const fit=result.fits[0]
  assert.equal(fit.id,id)
  assert.ok(fit.rms<1e-5)
  fit.aligned.forEach((v,i)=>assert.ok(Math.hypot(...v.map((x,j)=>x-vectors[i][j]))<1e-6,id+' '+shift))
 }
}
assert.ok(inspect(record([[0,0,0],[0,1,1]]),0).error)
assert.ok(inspect({...record([[0,1,0],[0,-1,0]]),from2D:true},0).error)
assert.ok(inspect(record([[1,0,0]]),0).error)
const bent=inspect(record([[1,0,0],[Math.cos(1.8),Math.sin(1.8),0]]),0)
assert.ok(Math.abs(bent.fits[0].rms-(Math.acos(-1/3)-1.8)*180/Math.PI)<1e-6)
console.log('Geometry fits OK')
const {completeFrame}=vm.runInNewContext(read('local-shapes')+';'+read('fit')+';geometryFit')
for(const [id,n] of [['bend',3],['bent',4],['pyramid',4]]){
 const frame=completeFrame(shapes.find(s=>s.id===id).sites,n)
 assert.equal(frame.length,n)
 for(const a of frame)for(const b of frame)
  assert.ok(Math.abs(a.reduce((s,x,k)=>s+x*b[k],0)-(a===b?1:-1/(n-1)))<1e-8)
}

// Different bond lengths, a translated origin and a double bond.
const tri=record([[2,0,0],[0,3,0],[-4,0,0]])
tri.bonds[0][2]=2
tri.atoms.forEach(a=>a[1]+=17)
const measured=inspect(tri,0)
assert.deepEqual([...measured.lengths],[2,3,4])
assert.deepEqual(Array.from(measured.pairs,p=>p.actual),[90,180,90])
assert.equal(inspect(tri,1).lengths[0],2)
assert.ok(inspect({...tri,dim:2},0).error)
assert.ok(inspect(record([[null,1,0],[1,0,0]]),0).error)
assert.ok(inspect({...tri,bonds:[...tri.bonds,tri.bonds[0]]},0).error)

for(const [id,count,vertices] of [['line',0],['triangle',1,3],['square',1,4],['tetra',4,3],['octa',8,3],['cube',6,4],['antiprism',10]]){
 const vs=shapes.find(s=>s.id===id).sites.map((v,i)=>v.map(x=>x*(i+1))).reverse()
 const result=inspect(record(vs),0)
 assert.equal(result.faces.length,count,id)
 if(vertices)assert.ok(result.faces.every(face=>face.length===vertices),id)
 assert.ok(result.fits[0].rms<1e-5)
}
const distorted=inspect(record([[1,0,0],[0,1,0],[-1,0,.15],[0,-1,0]]),0)
assert.equal(distorted.fits[0].id,'square')
assert.ok(Math.abs(distorted.fits[0].rms-Math.atan(.15)*180/Math.PI/Math.sqrt(6))<1e-6)

// A tilted phenyl ring with shuffled indices and a substituent outside its plane.
{
 const rings=vm.runInNewContext(read('local-shapes')+';'+read('fit')+';'+read('ring-geometry')+';ringGeometry')
 const ids=[4,2,3,0,5,1],atoms=[],bonds=[]
 ids.forEach((i,k)=>{
  const t=k*Math.PI/3
  atoms[i]=[6,2,Math.cos(t),Math.sin(t),0]
  bonds.push([i,ids[(k+1)%6],1+k%2])
 })
 atoms.push([1,2.2,2,0,0],[6,3,1,1,0])
 bonds.push([4,6,1],[2,7,1])
 const ring={atoms,bonds}
 const {fixed}=rings.constrain(ring,false)
 assert.equal(fixed.size,7)
 assert.deepEqual(atoms[7],[6,3,1,1,0])
 for(const i of fixed)assert.ok(Math.abs(atoms[i][1]-2)<1e-9)
 for(const [i,j] of bonds.slice(0,6)){
  assert.ok(Math.abs(Math.hypot(...[1,2,3].map(k=>atoms[i][k]-atoms[j][k]))-1.397)<1e-9)
 }
 for(const edit of [
  r=>r.bonds.push([4,0,1]),r=>r.bonds.push([7,5,1]),
  r=>r.atoms[4][4]=1,r=>r.atoms[4][0]=7,r=>r.bonds[1][2]=1,
  r=>r.bonds.forEach(b=>b[2]=1)
 ]){
  const copy=structuredClone(ring)
  edit(copy)
  assert.equal(rings.constrain(copy,false).fixed.size,0)
 }
 for(const a of atoms)a.splice(1,3,a[2],a[3],0)
 rings.constrain(ring,true)
 assert.ok(atoms.every(a=>a[3]===0))
}
