'use strict'
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict')
const read=name=>fs.readFileSync(__dirname+'/../dist/'+name,'utf8')
const ctx=vm.createContext({console})
const run=s=>vm.runInContext(s,ctx)
const load=name=>run(read(name+'.js'))
load('core')
run('Chem').setElements(JSON.parse(read('elements.json')))
load('species')
const S=run('Species').get
assert.equal(S('Ca^2+'),S('Ca+2'))
assert.equal(S('NH4+').z,1)
assert.equal(S('CO3-2').atoms.O,3)
assert.equal(S('SO₄²⁻').z,-2)
assert.notEqual(S('AgCl'),S('AgCl(s)'))
assert.notEqual(S('CaCO3','s','Calcite'),S('CaCO3','s','Aragonite'))
assert.equal(S('CaSO4:2H2O').atoms.O,6)
assert.throws(()=>S('e-'))
const near=(a,b,tol=1e-8)=>assert.ok(Math.abs(a-b)<=tol,a+' vs '+b)
console.log('Species registry OK')
load('reactions')
const R=run('Reactions')
const data=JSON.parse(read('equilibria.json'))
const rows=Object.entries(data.records).flatMap(([file,rs])=>rs.map(([line,phase,eq,log,analytic])=>({file,line,id:file+':'+line,phase,eq,log,analytic})))
const byId=id=>rows.find(r=>r.id===id)
const reaction=id=>R.parse(byId(id))
const cases=rows.map(R.inspect)
assert.equal(cases.length,4500)
assert.ok(cases.every(c=>c.error||c.reaction))
console.log('Parsed',cases.filter(c=>c.reaction).length,'of',cases.length)
const calcite=reaction('phreeqc:970')
near(calcite.k,-8.447933552)
near(R.reverse(calcite).k,8.447933552)
assert.equal(calcite.parts[0].s.cod,9000095)
assert.equal(reaction('minteq.v4:12625').parts[0].s.phase,'g')
assert.ok(R.inspect(byId('phreeqc:256')).error)
const own=(eq,log)=>R.parse({eq,log,standard:'thermo'})
assert.throws(()=>own('H+ = H2',2))
assert.throws(()=>own('Fe^2+ = Fe^3+',1))
near(own('H2(g) + 0.5 O2(g) = H2O(l)',40).parts[1].nu,-.5)
assert.ok(reaction('minteq.v4:3432').parts.length===4)

load('system-check')
const audit=run('checkNetwork')
assert.equal(audit([calcite,R.reverse(calcite)]).warnings.length,1)
assert.throws(()=>audit([calcite,{...calcite,k:0}]),/Противоречие/)
assert.throws(()=>audit([calcite,reaction('llnl:10872')]),/баз/)
assert.throws(()=>audit([{...calcite,standard:'conditional'}]),/моляльной/)
const ammonia=[reaction('minteq.v4:3416'),reaction('minteq.v4:3432')]
assert.equal(audit([...ammonia,own('Ag+ + 2 NH3 = Ag(NH3)2^+',7.22)]).warnings.length,1)
assert.throws(()=>audit([...ammonia,own('Ag+ + 2 NH3 = Ag(NH3)2^+',7.21)]))
assert.equal(cases.filter(c=>c.reaction).length,3440)

load('matrix')
const alg=run('Algebra')
const answer=alg.qr([[0,2,1],[1,-1,0],[1,1,2]],[4,-1,3])
near(answer.x[1]-answer.x[0],1)
near(answer.x[0]+answer.x[1]+2*answer.x[2],3)
assert.throws(()=>alg.qr([[1,2],[2,4]],[1,2]))
const water=own('H2O(l) = H+ + OH-',-14)
const acid=own('CH3COOH = H+ + CH3COO-',Math.log10(1.8e-5))
const species=audit([water,acid]).species.filter(s=>s.phase==='aq')
const mat=alg.matrix([water,acid],species)
assert.equal(mat.B.length,2)
for(const v of mat.B)for(const r of mat.nu)near(alg.dot(v,r),0)

load('newton')
const aq=run('aqueousSystem')
const value=(q,id)=>q.n[q.particles.findIndex(s=>s.id===id)]
const ph=q=>-Math.log10(value(q,'H+(aq)'))
near(ph(aq([water],{})),7)
near(ph(aq([water,acid],{'CH3COOH(aq)':.01})),3.3816,.001)
assert.throws(()=>aq([water,acid],{}))
assert.throws(()=>aq([water],{'H+(aq)':1e-3}))
const weak=own('HAuCl4 = H+ + AuCl4^-',-40)
near(value(aq([weak],{'HAuCl4(aq)':.01}),'H+(aq)'),1e-21,1e-30)
for(const concentration of [1e-9,1e-6,.001,.1]){
 const r=aq([water,acid],{'CH3COOH(aq)':concentration})
 near(value(r,'CH3COOH(aq)')+value(r,'CH3COO-(aq)'),concentration,concentration*1e-8)
 assert.ok(r.mass<1e-8&&r.action<1e-7&&r.charge<1e-8)
}
console.log('Newton, trace amounts and balances OK')

const phosphate=[534,4256,4264,4272].map(n=>reaction('minteq.v4:'+n))
const phosph=aq(phosphate,{'H2PO4-(aq)':.01,'Na+(aq)':.01},{spectators:[S('Na+')]})
const h=10**-ph(phosph),weights=[1,h*10**12.375,h*h*10**19.573,h**3*10**21.721]
near(h+.01,10**-13.997/h+.01*(3+2*weights[1]+weights[2])/weights.reduce((a,b)=>a+b),1e-12)
load('gas')
load('phases')
const phases=run('phaseSystem')
const chlor=reaction('minteq.v4:11412'),brom=reaction('minteq.v4:11524')
const ions={'Ag+(aq)':.002,'Cl-(aq)':.001,'Br-(aq)':.001}
const two=phases([chlor,brom],ions)
const silver=Math.sqrt(10**-9.75+10**-12.3)
near(value(two,'Ag+(aq)'),silver,1e-12)
assert.ok(two.phases.every(p=>p.n>0&&Math.abs(p.si)<1e-8))
near(two.phases[0].n+two.phases[1].n+silver,.002)
const salt=chlor.parts[0].s.id
for(const n of [1e-7,.01]){
 const q=phases([chlor],{[salt]:n})
 near(value(q,'Ag+(aq)'),Math.min(n,Math.sqrt(10**-9.75)),1e-12)
 near(q.phases[0].n+value(q,'Ag+(aq)'),n,1e-12)
}
const carbonates=[212,235,242,975,970].map(n=>reaction('phreeqc:'+n))
const both=phases(carbonates,{'Ca+2(aq)':.002,'CO3-2(aq)':.002})
assert.equal(both.phases[0].n,0)
assert.ok(both.phases[1].n>0)
near(both.phases[0].si,-.111873524)
const ag=[534,3416,3424,3432,2094,2102,2110,2118,11412].map(i=>reaction('minteq.v4:'+i))
const remaining=n=>phases(ag,{[salt]:.001,'NH3(aq)':n}).phases[0].n
assert.ok(remaining(.0001)>remaining(.01))
assert.equal(remaining(.1),0)
console.log('Phase selection and dissolution OK')

const co2=own('CO2(g) = CO2(aq)',-1.468)
const closed={volume:1,gasMode:'closed'}
const gasFeed={'CO2(g)':.001}
const sealed=phases([co2],gasFeed,closed)
const KH=10**-1.468
near(sealed.pressure,.001/(KH+1/(.08205736608*298.15)),1e-10)
near(value(sealed,'CO2(g)')+value(sealed,'CO2(aq)'),.001,1e-12)
const open={gasMode:'open',pressure:.00042}
const vented=phases([co2],{},open)
near(value(vented,'CO2(aq)'),KH*open.pressure,1e-12)
assert.throws(()=>phases([co2],gasFeed,open))
assert.throws(()=>phases([co2],gasFeed,{...closed,volume:0}))
const rain=phases([co2,...carbonates.slice(0,3)],{},open)
near(ph(rain),5.60,.03)
console.log('Open and closed gas balances OK')

const gasNetwork=[534,4600,4608,12625].map(i=>reaction('minteq.v4:'+i))
const wet=phases(gasNetwork,{},open)
near(ph(wet),5.60,.03)
const dry=phases(gasNetwork,gasFeed,closed)
near(['CO2(g)','HCO3-(aq)','CO3-2(aq)','H2CO3(aq)'].reduce((sum,id)=>sum+value(dry,id),0),.001,1e-10)
console.log('Rain pH',ph(wet),ph(dry))

load('activities')
const solve=run('solveSystem'),curves=JSON.parse(read('temperature.json')).curves
const control={'Ca+2(aq)':.001,'HCO3-(aq)':.002,'Na+(aq)':.002,'Cl-(aq)':.002}
const davies={spectators:[S('Na+'),S('Cl-')],model:'davies'}
const after=solve(carbonates,control,davies)
const before=solve(carbonates.slice(0,3),control,{...davies,spectators:[...davies.spectators,S('Ca+2')]})
const pHof=r=>-r.a[r.particles.findIndex(s=>s.id==='H+(aq)')]
console.log('Reference comparison',pHof(before),after.phases.map(p=>[p.id,p.before,p.si,p.n]),pHof(after))
near(pHof(before),8.254825795,.001)
near(after.phases[1].before,.500510106,.001)
near(after.phases[0].before,.388636582,.001)
near(pHof(after),7.794760673,.001)
near(after.phases[1].n,.0000552479059,2e-7)
near(after.phases[0].si,-.111873524,.001)
const hot=solve([reaction('phreeqc:212')],{},{T:323.15,curves})
near(pHof(hot),6.63,.02)
const saltIons={'Ag+(aq)':.001,'Cl-(aq)':.001}
const sit=solve([chlor],saltIons,{model:'sit'})
const g=-.509*Math.sqrt(sit.I)/(1+1.5*Math.sqrt(sit.I))+.031*sit.I
near(2*(Math.log10(value(sit,'Ag+(aq)'))+g),-9.75)
assert.throws(()=>solve([brom],{'Br-(aq)':.001,'Ag+(aq)':.001},{model:'sit'}),/параметр/)
assert.throws(()=>solve([chlor],saltIons,{model:'extended'}),/размер/)
assert.throws(()=>solve([chlor],saltIons,{T:308.15,curves}),/зависимости/)
const ext=solve(carbonates,control,{...davies,model:'extended'})
assert.ok(ext.used.length>=6&&ext.error<1e-11)
assert.throws(()=>solve(carbonates,control,{...davies,model:'limit'}),/ограничена/)
const pure=solve([water],{},{model:'limit'})
near(pHof(pure),7)
const van=run('adjustConstant')(reaction('minteq.v4:3416'),313.15,curves)
near(van.k,-9.244+52000*(1/298.15-1/313.15)/8.314462618/Math.LN10)
console.log('Nonideality and temperature OK')

load('virtual')
const lab=run('VirtualLab'),stockBank=new Map(rows.map(r=>[r.id,r]))
function beaker(v){
 const {reactions,feed,options}=lab.input(v,stockBank)
 return lab.resolve(v,solve(reactions,feed,options))
}
const step=(state,a)=>lab.change(state,a).map(beaker)
const dose=(f,ml=5,c=.01,at=0)=>({op:'add',f,ml,c,at})
const initial=lab.start().map(beaker)
const nitrate=step(initial,dose('AgNO3'))
const mixed=step(nitrate,dose('NaCl'))
near(mixed[0].total['Ag+'],.05)
near(mixed[0].ml,30)
assert.ok(mixed[0].solid>.049&&mixed[0].solid<.05)
near(mixed[0].result.phases[0].si,0)
const poured=step(mixed,{op:'pour',at:0,ml:10})
near(poured[0].solid,mixed[0].solid)
near(poured[1].total['Ag+'],(.05-mixed[0].solid)/3,1e-11)
const filtered=step(poured,{op:'filter',at:0})
for(const f of ['Ag+','Cl-'])near(filtered.reduce((sum,v)=>sum+v.total[f]+v.filter,0),.05,1e-12)
near(filtered[0].solid,0)
const ammoniaLab=step(mixed,dose('NH3',50,.1))
near(ammoniaLab[0].solid,0)
assert.ok(ammoniaLab[0].ph>10)
const acidLab=step(ammoniaLab,dose('HNO3',51,.1))
assert.ok(acidLab[0].solid>.04&&acidLab[0].ph<4)
assert.throws(()=>step(mixed,{op:'pour',at:0,ml:30}))
assert.throws(()=>step(mixed,dose('NaCl',180)))
assert.throws(()=>step(mixed,dose('NaCl',1,NaN)))
assert.throws(()=>step(initial,{op:'filter',at:0}))
console.log('Virtual lab OK',mixed[0].solid,ammoniaLab[0].ph,acidLab[0].solid)

for(const f of Object.keys(lab.stocks))step(initial,dose(f,5,f==='H2O'?0:.01))
const custom=step(initial,dose('MgCl2 = Mg^2+ + Cl-'))
near(custom[0].total['Cl-'],.1)
assert.throws(()=>step(initial,dose('MgCl2 = Na+ + Cl-')))
const neutral=step(step(initial,dose('HCl')),dose('NaOH'))
near(neutral[0].ph,13.997/2,1e-6)
for(const [a,b,name] of [['BaCl2','Na2SO4','BaSO4'],['CaCl2','NaF','CaF2'],['CaCl2','Na2CO3','CaCO3'],['AgNO3','KI','AgI'],['AgNO3','KBr','AgBr'],['Pb(NO3)2','KI','PbI2']]){
 const s=step(step(initial,dose(a,10,.05)),dose(b,10,.05))
 assert.ok(s[0].solids[name]>0,name)
 const f=step(s,{op:'filter',at:0})
 near(f[0].filters[name],s[0].solids[name])
 near(f[0].solid,0)
}
console.log('Free solution bench OK')

load('binding')
const groups=run('bindingSeries')
const ammines=solve(ag,{[salt]:.001,'NH3(aq)':.01})
const ammineGroup=groups(ammines).find(g=>g.ligand==='NH3')
near(ammineGroup.steps[0].step,3.31)
near(ammineGroup.steps[1].beta,7.22)
near(ammineGroup.steps[1].step,3.91)
near(ammineGroup.total,.001)
near(ammineGroup.average,(value(ammines,'AgNH3+(aq)')+2*value(ammines,'Ag(NH3)2+(aq)'))/.001)
const reversed=solve(ag.map(R.reverse),{[salt]:.001,'NH3(aq)':.01})
near(groups(reversed).find(g=>g.ligand==='NH3').average,ammineGroup.average)
load('coordination-series')
load('local-shapes')
load('fit')
load('complex-structures')
const structures=run('ComplexStructures')
const inspectGeometry=run('geometryFit.inspect')
assert.equal(structures.resolve({metal:'Ag+',ligand:'NH3'},{form:'Ag(NH3)2+2',n:2}),undefined)
assert.equal(structures.resolve({metal:'Ag+',ligand:'NH3'},{form:'AgN2H6+',n:2}),undefined)
assert.equal(structures.resolve({metal:'Ag+',ligand:'NH3'},{form:'AgNH3+',n:1}),undefined)
for(const [metal,ligand,n,form,shape] of [['Ag+','NH3',2,'[Ag(NH3)2]+','line'],['Cu+2','Cl-',4,'CuCl4-2','tetra'],['Cu+2','NH3',4,'Cu(NH3)4+2','octa']]){
 const record=structures.resolve({metal,ligand},{form,n})
 const model=structures.scene(record)
 assert.equal(inspectGeometry(model,0).fits[0].id,shape)
 assert.equal(model.donors.length,n)
}

load('system-ui')
const registry=run('CoordinationSeries')
for(const [key,expected] of [['nickel',8.31],['chelate',17.67]]){
 const sample=run('examples31.'+key)
 const rs=registry.nickel(sample.series).map(R.parse)
 const input=Object.fromEntries(Object.entries(sample.feed).map(([f,n])=>[S(f).id,n]))
 const result=solve(rs,input,{spectators:[S('NO3-')]})
 const g=groups(result)[0],ligand=value(result,S(sample.series).id)
 near(g.steps.at(-1).beta,expected)
 near(g.free.fraction+g.fraction,1)
 near(g.other,0)
 near(ligand+g.total*g.average,sample.feed[sample.series],1e-10)
 // Independent binding polynomial at the solved free ligand molality.
 const weights=[1]
 for(const r of rs)weights.push(weights.at(-1)*ligand*10**r.k)
 const sum=weights.reduce((a,b)=>a+b)
 // Independent scalar mass balance (no Newton solution as input).
 let left=0,right=sample.feed[sample.series]
 for(let j=0;j<90;j++){
  const x=(left+right)/2
  let weight=1,den=1,bound=0
  rs.forEach((r,i)=>{weight*=x*10**r.k;den+=weight;bound+=(i+1)*weight})
  if(x+sample.feed['Ni+2']*bound/den>sample.feed[sample.series])right=x
  else left=x
 }
 near(ligand,(left+right)/2,1e-11)
 for(const s of [g.free,...g.steps]){
  near(s.fraction,weights[s.n]/sum,1e-8)
  const record=structures.resolve(g,s),model=structures.scene(record)
  assert.equal(model.donors.length,s.n*(key==='nickel'?1:2))
  assert.equal(model.solvent.length+model.donors.length,6)
  assert.equal(model.bridges.length,key==='nickel'?0:2*s.n)
  const measured=inspectGeometry(model,0)
  assert.equal(measured.fits[0].id,'octa')
  near(measured.fits[0].rms,0,1e-5)
  if(key==='chelate')for(let i=0;i<s.n;i++)near(measured.observed[2*i][2*i+1],90)
 }
 console.log(key,g.steps.map(s=>s.form),g.average)
}
const competition=run('examples31.competition')
const competing=solve(competition.lines.map(i=>reaction('minteq.v4:'+i)),
 Object.fromEntries(Object.entries(competition.feed).map(([f,n])=>[S(f).id,n])),{spectators:[S('NO3-')]})
assert.ok(competing.phases[0].n>0)
for(const g of groups(competing)){
 near(g.fraction+g.free.fraction+g.other,1)
 if(g.metal==='Ag+')assert.ok(g.other>=competing.phases[0].n/g.total)
}
assert.equal(groups(competing).filter(g=>g.ligand==='NH3'||g.ligand==='Cl-').length,4)
console.log('Competition',groups(competing).map(g=>[g.metal,g.ligand,g.average]))

load('bank')
run("const number=(s,min,max)=>{const v=Number(s);if(!(v>=min&&v<=max))throw Error('number');return v}")
const chain=run('seriesRows')
const chainInput={metal:'Ag+',ligand:'NH3',kind:'lg Kᵢ',temp:'298.15',steps:'AgNH3+ 3.31\nAg(NH3)2+ 3.91',source:'control',conditions:'ideal'}
function chainResult(v){
 const eq=chain(v).map(raw=>R.parse(run('customReaction')(raw)))
 const result=solve(eq,{'Ag+(aq)':.001,'NH3(aq)':.01,'NO3-(aq)':.001},{spectators:[S('NO3-')]})
 return groups(result)[0]
}
const stepwise=chainResult(chainInput)
const cumulative=chainResult({...chainInput,kind:'lg βᵢ',steps:'AgNH3+ 3.31\nAg(NH3)2+ 7.22'})
near(stepwise.average,cumulative.average,1e-10)
near(stepwise.steps[1].beta,7.22)
assert.throws(()=>chain({...chainInput,steps:'Ag(NH3)2+ 7.22'}))
console.log('Stepwise and cumulative coordination OK')

// Cross-check the general solution with a scalar free ligand balance.
let lo=0,hi=.01
for(let j=0;j<80;j++){
 const l=(lo+hi)/2,b1=10**3.31*l,b2=10**7.22*l*l
 if(l+.001*(b1+2*b2)/(1+b1+b2)>.01)hi=l
 else lo=l
}
near(stepwise.average,(.01-lo)/.001,1e-8)
const longChain=chainResult({...chainInput,steps:'AgNH3+ 3\nAg(NH3)2+ 2\nAg(NH3)3+ 1\nAg(NH3)4+ 0'})
near(longChain.steps[3].beta,6)
const phaseCells=Object.assign({},...[7,10,14,15].map(n=>JSON.parse(read('cod/cells'+n+'.json'))))
const symbols=JSON.parse(read('elements.json')).map(row=>row[1])
for(const [name,[,id,formula,other]] of Object.entries(run('Species').solids)){
 const phase=S(formula,'s',name)
 assert.equal(phase.cod,id)
 assert.ok(phaseCells[other]?.[1].length)
 const count={}
 for(const [z] of phaseCells[id][1])count[symbols[z-1]]=(count[symbols[z-1]]||0)+1
 assert.equal(Object.keys(count).length,Object.keys(phase.atoms).length)
 const ratios=Object.entries(phase.atoms).map(([symbol,n])=>count[symbol]/n)
 assert.ok(ratios.every(x=>Number.isInteger(x)&&x===ratios[0]),name)
}
assert.equal(S('AgBr','s','Cerargyrite').cod,undefined)
console.log('Independent ligand balance and COD cell stoichiometry OK')
