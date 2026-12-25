// CIF 1.1 subset for ordered fractional sites with explicit symmetry operators.
// Unsupported records keep their COD link and are never rendered as P1.
function readCODCell(source){
 const fail=()=>{throw Error('Для этой записи нужен полный CIF-просмотрщик. Открой файл или запись COD.')}
 if(!source||source.length>3000000)fail()
 const nums=x=>Number(String(x).replace(/\(\d+\)$/,''))
 const tags={},loops=[]
 const tokens=source.replace(/^;[^]*?^;.*$/gm,"'text'").match(/#[^\n]*|'[^\n]*?'(?=\s|$)|"[^\n]*?"(?=\s|$)|\S+/g)?.filter(x=>!x.startsWith('#'))||[]
 const val=x=>/^['"]/.test(x)?x.slice(1,-1):x
 for(let i=0;i<tokens.length;){
  const k=tokens[i++].toLowerCase()
  if(k==='loop_'){
   const names=[]
   while(tokens[i]?.startsWith('_'))names.push(tokens[i++].toLowerCase())
   if(!names.length)fail()
   const rows=[]
   while(i<tokens.length&&!/^(?:_|loop_|stop_|data_|save_)/i.test(tokens[i])){
    const row=tokens.slice(i,i+names.length).map(val)
    if(row.length!==names.length)fail()
    rows.push(row);i+=names.length
   }
   loops.push({names,rows})
  }else if(k.startsWith('_')&&i<tokens.length)tags[k]=val(tokens[i++])
 }
 const cell=['length_a','length_b','length_c','angle_alpha','angle_beta','angle_gamma'].map(x=>nums(tags['_cell_'+x]))
 const sites=loops.find(l=>l.names.includes('_atom_site_fract_x'))
 const opTags=['_symmetry_equiv_pos_as_xyz','_space_group_symop_operation_xyz']
 const ops=loops.find(l=>l.names.some(k=>opTags.includes(k)))
 if(!sites||!ops||!ops.rows.length||ops.rows.length>384||sites.rows.length>500)fail()
 const transforms=ops.rows.map(row=>{
  const axes=row[ops.names.findIndex(k=>opTags.includes(k))].toLowerCase().replace(/\s/g,'').split(',')
  if(axes.length!==3)fail()
  return axes.map(s=>{
   const terms=s.match(/[+-]?(?:[xyz]|\d+(?:[./]\d+)?)/g)
   if(!terms||terms.join('')!==s)fail()
   return pos=>terms.reduce((sum,t)=>{
    const sign=t[0]==='-'?-1:1,term=t.replace(/^[-+]/,'')
    const j='xyz'.indexOf(term),[a,b=1]=term.split('/')
    return sum+sign*(j<0?a/b:pos[j])
   },0)
  })
 })
 const points=[]
 for(const row of sites.rows){
  const get=k=>row[sites.names.indexOf('_atom_site_'+k)]
  const occ=get('occupancy')
  if(occ!==undefined&&nums(occ)!==1)fail()
  const sym=(get('type_symbol')||get('label')||'').match(/^[A-Z][a-z]?/)?.[0]
  const z=elements.findIndex(e=>e[1]===sym)+1
  const pos=['x','y','z'].map(k=>nums(get('fract_'+k)))
  if(!z||!pos.every(Number.isFinite))fail()
  for(const op of transforms){
   const p=op.map(f=>((f(pos)%1)+1)%1)
   const same=points.find(a=>p.every((x,k)=>Math.abs(x-a[k+1]-Math.round(x-a[k+1]))<.0001))
   if(same&&same[0]!==z)fail()
   if(!same)points.push([z,...p])
   if(points.length>350)fail()
  }
 }
 return [cell,points,tags._journal_paper_doi||'']
}

function cellTransform([cell,sites]){
 const [a,b,c,al,be,ga]=cell
 const rad=Math.PI/180
 const ca=Math.cos(al*rad),cb=Math.cos(be*rad),cg=Math.cos(ga*rad),sg=Math.sin(ga*rad)
 const cy=(ca-cb*cg)/sg,cz=Math.sqrt(1-cb*cb-cy*cy)
 if(!sites.length||!cell.every(x=>Number.isFinite(x)&&x>0)||!Number.isFinite(cz)||cz<=0||sg<=0)throw Error('Некорректная ячейка')
 const cart=(x,y,z)=>[a*x+b*cg*y+c*cb*z,b*sg*y+c*cy*z,c*cz*z]
 return {cart,volume:a*b*c*sg*cz}
}
function cellGeometry(raw,repeat){
 const {cart,volume}=cellTransform(raw),sites=raw[1]
 const atoms=[],edges=[],frame=[],siteIndex=[]
 for(const [index,[n,...p]] of sites.entries()){
  const axes=p.map(x=>{
   if(!Number.isFinite(x))throw Error('Неизвестная координата')
   const t=x<.00001||x>.99999?0:x
   return Array.from({length:repeat+(t===0?1:0)},(_,k)=>k+t)
  })
  for(const x of axes[0])for(const y of axes[1])for(const z of axes[2]){atoms.push([n,...cart(x,y,z),0]);siteIndex.push(index)}
 }
 if(atoms.length>900)throw Error('Для повтора слишком много узлов. Выбери одну ячейку.')
 const near=atoms.map(()=>Infinity),pairs=[]
 for(let i=0;i<atoms.length;i++)for(let j=0;j<i;j++){
  const d=Math.hypot(...[1,2,3].map(k=>atoms[i][k]-atoms[j][k]))
  if(d<.45||d>4.2)continue
  near[i]=Math.min(near[i],d);near[j]=Math.min(near[j],d);pairs.push([i,j,d])
 }
 for(const [i,j,d] of pairs)if(d<1.14*Math.max(near[i],near[j]))edges.push([i,j,1])
 for(let i=0;i<8;i++)for(let j of [1,2,4])if(!(i&j)){
  const vertex=k=>cart(...[1,2,4].map(bit=>k&bit?repeat:0))
  frame.push([vertex(i),vertex(i|j)])
 }
 return {atoms,edges,frame,volume,siteIndex}
}
