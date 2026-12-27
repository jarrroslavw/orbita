// Run the same bundled WASM as the browser, without fetching a CDN.
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import vm from 'node:vm'
const read=name=>readFileSync(new URL('../dist/'+name+'.js',import.meta.url),'utf8')
const temp=mkdtempSync(join(tmpdir(),'orbita-test-'))
try{
 writeFileSync(join(temp,'rdkit-v020.mjs'),read('rdkit-v020'))
 const file=join(temp,'worker.mjs')
 writeFileSync(file,read('force-worker').replace('rdkit-v020.js','rdkit-v020.mjs')+'\nexport {forceSearch}')
 const {forceSearch}=await import(pathToFileURL(file))
 const editor=read('editor')
 const elements=JSON.parse(readFileSync(new URL('../dist/elements.json',import.meta.url),'utf8'))
 const {molBlock,parseMol,conformers}=vm.runInNewContext([
  read('local-shapes'),read('fit'),read('spatial'),read('conformers'),
  editor.slice(editor.indexOf('function molBlock'),editor.indexOf('function editor()')),
  '({molBlock,parseMol,conformers})'
 ].join(';'),{elements,sym:z=>elements[z-1][1],empty:()=>({dim:3,atoms:[],bonds:[]})})
 const butane={dim:3,atoms:[[6,0,0,0,0],[6,1.52,0,0,0],[6,2,1.4,0,0],[6,3.5,1.4,0,0]],bonds:[[0,1,1],[1,2,1],[2,3,1]]}
 // Reference: Python RDKit 2026.09.3, ETKDGv3, seed 42, 24 conformers.
 for(const [field,anti,gauche,phi] of [['MMFF94',-5.07597,-4.29376,65.3],['UFF',1.76494,2.91094,70.4]]){
  const search=await forceSearch({field,count:24,block:molBlock(butane)})
  assert.equal(search.field,field)
  const {items,added}=conformers.prepare(search,butane,parseMol)
  assert.equal(items.length,3)
  assert.equal(added,10)
  for(const [i,item] of items.entries()){
   assert.ok(Math.abs(item.energy-(i?gauche:anti))<.001)
   const axes=conformers.torsions(item.record)
   assert.ok(Math.abs(Math.abs(axes[0].phi)-(i?phi:180))<.1)
   const total=axes.reduce((s,a)=>s+conformers.contribution(a,field),0)
   if(field==='MMFF94')assert.ok(Math.abs(total-(i?-8.2074:-8.2318))<.003)
   else assert.ok(total>=0&&total<.5)
   assert.ok(axes.every(a=>Math.abs(conformers.contribution(a,field,360)-conformers.contribution(a,field))<1e-8))
  }
 }
 const boron={dim:3,atoms:[[5,0,0,0,0],[8,1,0,0,0],[8,-1,1,0,0],[8,-1,-1,0,0]],bonds:[[0,1,1],[0,2,1],[0,3,1]]}
 await assert.rejects(forceSearch({field:'MMFF94',count:1,block:molBlock(boron)}),/параметров MMFF94/)
 assert.throws(()=>conformers.validate({...butane,bonds:[]},'MMFF94',1),/связный/)
 console.log('RDKit UFF, MMFF94, conformer search, torsions and fallback guard OK')
}finally{rmSync(temp,{recursive:true,force:true})}
