const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const read=name=>fs.readFileSync(__dirname+'/../dist/'+name+'.js','utf8')
const run=vm.runInNewContext(['local-shapes','fit','ring-geometry','optimize'].map(read).join(';')+';optimizeGeometry',{structuredClone})
const radii={1:.31,6:.76,7:.71,8:.66,28:1.24,17:1.02}
const star=(z,ligand,sites,order=1)=>({dim:3,atoms:[[z,0,0,0,0],...sites.map(v=>[ligand,...v,0])],bonds:sites.map((_,i)=>[0,i+1,order])})
const solve=(record,options={})=>{
 const before=structuredClone(record)
 const result=run(record,{radii,...options})
 assert.deepEqual(before,record)
 assert.ok(result.frames.every(frame=>frame.every(Number.isFinite)))
 assert.ok(result.after.score<=result.before.score)
 const x=result.frames.at(-1)
 record.atoms.forEach((a,i)=>a.splice(1,3,...x.subarray(3*i,3*i+3)))
 return result
}
const line=[[1,0,0],[-1,0,0]],square=[...line,[0,1,0],[0,-1,0]]
const methane=star(6,1,square)
methane.from2D=true
solve(methane)
assert.ok(methane.atoms.every(a=>a[3]===0))
assert.ok(solve(methane,{lift:true}).after.angle<.001)
assert.ok(methane.atoms.some(a=>Math.abs(a[3])>.1))
const water=star(8,1,line)
assert.ok(solve(water).after.angle<.001)
assert.ok(!solve(water).changed)
const co2=star(6,8,[[1,0,0],[-1,.2,.1]],2)
assert.ok(solve(co2).after.angle<.001)
const ammonia=star(7,1,[[1,0,0],[-.5,.9,0],[-.5,-.9,0]])
assert.ok(solve(ammonia).after.angle<.001)
const overlap=star(6,6,[[0,0,0]])
assert.ok(solve(overlap,{pins:[0]}).after.bond<.001)
assert.deepEqual(overlap.atoms[0],[6,0,0,0,0])
const nickel=star(28,17,[[2,0,.1],[-2,0,0],[0,2,0],[.2,-2,0]])
const target={k:0,pairs:[],sites:square.map((v,i)=>[i+1,...v.map(x=>2*x)])}
for(let i=0;i<4;i++)for(let j=0;j<i;j++)target.pairs.push([i+1,j+1,i+j===1||i+j===5?180:90])
assert.ok(solve(nickel,{target}).after.local<.001)
// A small perturbation of one C-H direction produces an RMS of 0.09° at C1.
const benzene={dim:3,atoms:[],bonds:[]}
for(const r of [1.397,2.481])for(let i=0;i<6;i++){
 const t=i*Math.PI/3+(i===0&&r>2?.09*Math.sqrt(1.5)*Math.PI/180*1.084/r:0)
 benzene.atoms.push([r>2?1:6,r*Math.cos(t),r*Math.sin(t),0,0])
 if(r<2)benzene.bonds.push([i,(i+1)%6,1+i%2],[i,6+i,1])
}
const monitor={k:0,pairs:[[1,5,120],[1,6,120],[5,6,120]]}
const first=solve(benzene,{monitor})
assert.ok(Math.abs(first.before.local-.09)<.0001)
assert.ok(first.after.local<1e-7)
for(let i=0;i<5;i++)assert.equal(solve(benzene,{monitor}).changed,false)
console.log('Optimization OK',first.before.local,first.after.local)
