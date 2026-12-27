// MMFF94 reference: RDKit 2026.09.3, explicit H, ETKDG seed 42, 6 decimal Å.
// For the torsion reference only the MMFF torsion term was enabled.
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync,readFileSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import vm from 'node:vm'
const temp=mkdtempSync(join(tmpdir(),'orbita-mmff-'))
const read=n=>readFileSync(new URL('../dist/'+n+'.js',import.meta.url),'utf8')
async function module(n){
 const file=join(temp,n+'.mjs')
 writeFileSync(file,read(n))
 return import(pathToFileURL(file))
}
try{
 const O=await module('ocl926')
 O.Resources.register((await module('mmff926')).default)
 const {poseEngine:e,conformers:c}=vm.runInNewContext(['spatial','conformers','pose'].map(read).join(';')+';({poseEngine,conformers})')
 const records=JSON.parse(readFileSync(new URL('mmff-fixtures.json',import.meta.url)))
 for(const p of records){
  const f=e.field(O,p),x=e.initial(p),steps=[]
  const r=e.minimize(f,x,{},frame=>steps.push(frame))
  assert.equal(r.reason,'converged',p.title)
  assert.deepEqual([...steps[0].x],p.atoms.flatMap(a=>a.slice(1,4)))
  assert.ok(steps.every((a,i)=>!i||a.energy<steps[i-1].energy))
  assert.ok(Math.abs(r.before-p.energy)<1e-5,p.title)
  assert.ok(Math.abs(r.energy-p.min)<.001,p.title)
  const total=f.torsions.reduce((s,{ids,coeff})=>s+c.contribution({typed:[{phi:e.angle(x,ids),coeff}]},'MMFF94'),0)
  assert.ok(Math.abs(total-p.torsion)<.001,p.title)
  assert.equal(e.minimize(f,r.x).step,0)
  if(p.title==='CCO'){
   const axes=c.torsions(p)
   axes.forEach(a=>c.assign(a,f.torsions))
   assert.ok(axes.every(a=>a.typed?.length))
   const pinned=e.minimize(f,x,{pins:[0,1]})
   assert.deepEqual(pinned.x.slice(0,6),x.slice(0,6))
   assert.ok(pinned.energy<p.energy)
   const mixed=structuredClone(p)
   const swap=i=>i===0?4:i===4?0:i
   mixed.atoms=p.atoms.map((a,i)=>p.atoms[swap(i)])
   mixed.bonds=p.bonds.map(([i,j,o])=>[swap(i),swap(j),o])
   assert.ok(Math.abs(e.field(O,mixed).evaluate(e.initial(mixed)).energy-p.energy)<1e-5)
  }
  if(p.title==='CCCC'){
   const scan=e.scan(f,p,[0,1,2,3],30,()=>{})
   assert.equal(scan.length,12)
   assert.ok(scan.every(s=>s.reason==='converged'&&s.energy<=s.before+1e-8&&Math.abs(Math.sin((s.actual-s.goal)*Math.PI/360))<1e-6))
   assert.ok(Math.abs(scan[0].energy+5.07597)<.001)
   assert.ok(scan[6].energy-scan[0].energy>5)
  }
 }
 const w=c.populations([-5,-4,-4],298.15)
 assert.ok(Math.abs(w.reduce((a,b)=>a+b,0)-1)<1e-12&&w[1]===w[2])
 assert.ok(c.populations([10000,10001,10001],700)[0]<w[0])
 assert.equal(c.populations([1],0),null)
 console.log('MMFF94 current poses, torsions, pins, scan and populations OK')
}finally{rmSync(temp,{recursive:true,force:true})}
