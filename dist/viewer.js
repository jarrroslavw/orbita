const canvas=document.querySelector('#viewport canvas'),ctx=canvas.getContext('2d')
let angle=.32,tilt=-.23,zoom=1,spin=false,labels=false,picked=[],drag,positions=[],queued=false
const palette=z=>({1:'#e1e8fe',6:'#778399',7:'#447aff',8:'#f84a40',16:'#ebbc3a',17:'#4ac46a'})[z]||'#'+(E(z)?.[4]||'88aacc')
let instrument,environment,focusPanel
const cameraByRecord=new WeakMap()
function rememberView(){
 if(model&&['build','db'].includes(mode))cameraByRecord.set(model,{angle,tilt,zoom,labels,picked:picked.slice(),anchor})
}
function display(p,keep=false){
window.leaveStudio?.()
$('work').classList.remove('waitingCID')
chemistry.back($('compoundBack'),mode==='db'&&!p.source&&chemistry.lesson('cid',p.CID))
chemistry.links($('recordLinks'),p.source==='COD'?'cod':'cid',mode==='build'?0:Number(String(p.CID).replace(/^COD /,'')))
model=p;let edit=mode==='build',a=p.atoms
if(!keep){
 hoverBond=null;picked=edit&&a.length?[editorPanel.initialCenter(p)]:[];reset()
 const state=cameraByRecord.get(p)
 if(state){
  angle=state.angle;tilt=state.tilt;zoom=state.zoom;labels=state.labels
  picked=state.picked.filter(i=>a[i]);anchor=state.anchor
  $('labels').classList.toggle('on',labels)
  cameraByRecord.delete(p)
 }
}
$('edit').hidden=$('download').hidden=$('pub').hidden=edit
$('spin').disabled=p.dim!==3
$('source').textContent=edit?'Редактор · '+a.length+' атомов':(p.source?'':'PubChem · CID ')+p.CID+' · '+(p.cell?'ячейка':p.dim===3?'3D-конформер':'2D-схема')
$('title').textContent=edit?formula():label(p).slice(0,90)
$('legend').replaceChildren()
for(let z of new Set(a.map(v=>v[0]))){let d=el('span'),i=el('i');i.style.background=palette(z);d.append(i,sym(z));$('legend').append(d)}
let mass=a.reduce((s,[z])=>s+parseFloat(E(z)?.[3]||0),0)
facts('facts',[['Формула',edit?formula():sub(p.MolecularFormula)],['Масса, г/моль',edit?mass.toFixed(3):p.MolecularWeight||(p.cell?'—':mass.toFixed(2))],['Заряд',p.cell?'—':String(a.reduce((n,x)=>n+x[4],0))],['Атомов',String(a.length)]])
$('details').textContent=edit?'Редактируется копия структуры.':(p.dim===2?'Только 2D. Координаты схемы не задают пространственную геометрию. ':'')+(p.IUPACName||p.Title||'')+(p.bonds.some(b=>b[2]>3)?' · Специальные связи опущены.':'')
$('properties')?.remove()
if(!edit&&!p.source){
 const props=el('details');props.id='properties'
 props.append(el('summary','Свойства и идентификаторы PubChem'))
 for(const [name,key] of [['Точная масса, Да','ExactMass'],['Полярная поверхность, Å²','TPSA'],['XLogP','XLogP'],['Доноры H-связи','HBondDonorCount'],['Акцепторы H-связи','HBondAcceptorCount'],['Вращаемые связи','RotatableBondCount'],['InChIKey','InChIKey'],['SMILES без стереохимии','ConnectivitySMILES']]){
  const row=el('div');row.append(el('em',name),el('span',p[key]??'—'));props.append(row)
 }
 $('details').after(props)
}
if(!edit){$('pub').href=p.url||'https://pubchem.ncbi.nlm.nih.gov/compound/'+p.CID;$('pub').textContent='Запись '+(p.source||'PubChem');$('edit').hidden=$('download').hidden=!!p.cell}
if(!edit){
 if(p.MolecularFormula&&!p.cell){
  const formula=encodeURIComponent(p.MolecularFormula)
  const links=[['Состав вещества','engine.html#formula?f='+formula],['Равновесия по формуле','engine.html#bank?q='+formula]]
  if(p.source==='RCSB')links.push(['3D · Комплексные соединения','#complex'])
  else if(p.dim===3&&p.atoms.some(a=>a[0]===6))links.push(['3D · Гибридизация','#hybrid'])
  for(const [name,href] of links){
   const a=el('a',name);a.href=href;$('recordLinks').append(a)
  }
  $('recordLinks').hidden=false
 }
 const key=({5234:'NaCl',783:'H2',10112:'CaCO3',962:'H2O',176:'CH3COOH',24462:'CuSO4','COD 9008678':'NaCl','COD 9000095':'CaCO3','COD 9000226':'CaCO3','COD 9011352':'MgCl2·6H2O'})[p.CID]
 if(key){
  const a=el('a','Паспорт и реакции →')
  a.href='engine.html#passport?f='+encodeURIComponent(key)
  $('recordLinks').append(a);$('recordLinks').hidden=false
 }
}
const focus=$('moleculeFocus')
focus.hidden=edit||!!p.cell||!a.length
focusPanel=focus.hidden?null:moleculeFocus(focus,p)
if(focusPanel&&focus.open)focusPanel.center(0)
$('ruler').hidden=edit||p.dim!==3
$('coord').hidden=!p.raw
environment=p.raw?coordination($('coord'),p.raw):null
instrument=$('ruler').hidden?null:ruler($('ruler'),p,s=>{
 if(s.ids[0]!=null&&environment)environment.center(p.siteIndex[s.ids[0]])
 picked=s.ids.filter(i=>i!==null)
 selection()
})
selection();invalidate()}
function selection(){
$('studioModel').hidden=!!model.cell||!model.atoms.length
let [i,j]=picked,[a,b]=picked.map(k=>model.atoms[k]),pair=a&&b,edit=mode==='build'
let name=picked.map(k=>sym(model.atoms[k][0])+(k+1)).join(' · ')
$('measure').textContent=pair?name+(model.dim===3?'  •  '+Math.hypot(...[1,2,3].map(d=>a[d]-b[d])).toFixed(3)+' Å':''):a?name+' · '+names[a[0]-1]+(model.cell?'':' · заряд '+a[4]):'Выбери два атома для измерения расстояния.'
if(!edit&&model.dim===3)$('measure').textContent=name
if(model.dim===2&&!picked.length)$('measure').textContent='Плоская схема · нажми на атом, чтобы узнать его заряд.'
if(edit&&picked.length>2)$('measure').textContent='Выбрано атомов · '+picked.length
if(edit)syncEditor()
fitLayer.sync()
invalidate()}
function reset(){anchor=null;angle=model.dim===3?.36:0;tilt=model.dim===3?-.31:0;zoom=1;spin=false;$('spin').classList.remove('on');invalidate()}
function invalidate(){if(!queued){queued=true;requestAnimationFrame(draw)}}
function draw(){
queued=false;if(!['build','db'].includes(mode)||!model)return
if(spin){angle+=.009;invalidate()}
const result=paintStructure(canvas,model,{angle,tilt,zoom,labels,picked},true)
positions=result.positions;bars=result.bars;viewScale=result.scale
if(mode==='build')assembly.paint()
}
// Canvas projection for independent panels. Only the main viewport owns WebGL.
function paintStructure(canvas,model,{angle,tilt,zoom,labels,picked,scale},main=false){
const ctx=canvas.getContext('2d')
let W=canvas.clientWidth,H=canvas.clientHeight,d=Math.min(2,devicePixelRatio)
let positions=[],bars=[]
if(!W||!H)return {positions,bars,scale:1}
if(canvas.width!==Math.round(W*d)||canvas.height!==Math.round(H*d)){canvas.width=W*d;canvas.height=H*d}
ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,W,H)
let atoms=model.atoms
if(main&&mode==='build'&&!atoms.length){
 if($('gl'))$('gl').hidden=true
 const base=Math.min(W*.45,(H-(W<560?162:145))*.5)/1.85
 anchor={n:0,C:[0,0,0],S:base,W,H}
 return {positions,bars,scale:base*zoom}
}
if(main&&$('gl'))$('gl').hidden=!atoms.length||model.dim===2;if(!atoms.length){positions=[];ctx.fillStyle='#b3c0d0';ctx.font='16px Arial';ctx.textAlign='center';ctx.fillText('Добавь первый атом',W/2,H/2);return {positions,bars,scale:1}}
let C=[1,2,3].map(k=>atoms.reduce((n,a)=>n+a[k],0)/atoms.length)
let R=Math.max(1.4,...atoms.map(a=>Math.hypot(...C.map((v,k)=>a[k+1]-v))))
let S=(scale||Math.min(W*.45,(H-(main?82:18))*.49)/(R+.55))*zoom,ca=Math.cos(angle),sa=Math.sin(angle),ct=Math.cos(tilt),st=Math.sin(tilt)
if(main&&mode==="build"){if(anchor&&anchor.n===atoms.length&&anchor.W===W&&anchor.H===H){
 C=anchor.C;S=anchor.S*zoom
}else{
 // Leave room for the layer selector and the bottom camera controls.
 S=Math.min(W*.45,(H-(W<560?162:145))*.5)/(R+.45)*zoom
 anchor={n:atoms.length,C,S:S/zoom,W,H}
}}
positions=atoms.map(([n,X,Y,Z,q],i)=>{
let x=X-C[0],y=Y-C[1],z=Z-C[2],v=z*ca-x*sa
return {i,n,q,x:W/2+(x*ca+z*sa)*S,y:H/2+(main&&mode==="build"?(W<560?13:0):-10)-(y*ct-v*st)*S,z:v*ct+y*st,r:Math.max(3,S*(n===1?.23:n===6?.36:.39))}})
if(model.frame){
 const projectCell=([X,Y,Z])=>{
  const x=X-C[0],y=Y-C[1],z=Z-C[2],v=z*ca-x*sa
  return [W/2+(x*ca+z*sa)*S,H/2-10-(y*ct-v*st)*S]
 }
 ctx.save();ctx.strokeStyle='#87c9ff99';ctx.lineWidth=1.2
 for(const [a,b] of model.frame){ctx.beginPath();ctx.moveTo(...projectCell(a));ctx.lineTo(...projectCell(b));ctx.stroke()}
 ctx.restore()
}
let jobs=[],gpu=main&&webgl&&model.dim===3
for(let [i,j,b] of model.edges||model.bonds){
if(b>3)continue
let a=positions[i],c=positions[j],L=Math.hypot(a.x-c.x,a.y-c.y)||1
let width=Math.max(1.5,Math.min(15,S*.14/(b**.65)))
for(let k=0;k<b;k++){
let shift=(k-(b-1)/2)*width*1.65,dx=(a.y-c.y)/L*shift,dy=(c.x-a.x)/L*shift
let hot=mode==='build'&&hoverBond===i+'-'+j;bars.push({i,j,x:dx,y:dy,width,hot});if(gpu)continue;let gradient=ctx.createLinearGradient(a.x+dx,a.y+dy,c.x+dx,c.y+dy)
gradient.addColorStop(0,palette(a.n));gradient.addColorStop(.5,'#bcc9df');gradient.addColorStop(1,palette(c.n))
jobs.push([Math.min(a.z,c.z)-.001,()=>{ctx.strokeStyle=hot?'#ff895b':gradient;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(a.x+dx,a.y+dy);ctx.lineTo(c.x+dx,c.y+dy);ctx.stroke()}])}}
if(gpu)webgl(W,H,S,positions,bars);for(let {x,y,z,r,n,q,i} of positions)jobs.push([z,()=>{
if(!gpu){let color=palette(n),grad=ctx.createRadialGradient(x-.33*r,y-.42*r,0,x,y,r)
grad.addColorStop(0,'white');grad.addColorStop(.23,color);grad.addColorStop(.93,'#111926');grad.addColorStop(1,color)
ctx.fillStyle=grad;ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fill()}
if(picked.includes(i)){ctx.strokeStyle='#ff9365';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,r+3,0,7);ctx.stroke()}
if(labels||q&&!model.cell||model.dim===2||picked.includes(i)){
ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold '+Math.min(18,Math.max(12,r*.7))+'px Arial';ctx.fillStyle='white';ctx.lineWidth=2;ctx.strokeStyle='#151522bd';let s=sym(n)+charge(q);ctx.strokeText(s,x,y);ctx.fillText(s,x,y)}}])
jobs.sort((a,b)=>a[0]-b[0]).forEach(x=>x[1]())
if(main)fitLayer.paint(ctx,positions,S,ca,sa,ct,st)
return {positions,bars,scale:S}
}
let bars=[],viewScale=1,anchor=null,hoverBond=null
const atomAt=(x,y)=>positions.filter(p=>Math.hypot(x-p.x,y-p.y)<=p.r+2).sort((a,b)=>b.z-a.z)[0]
function bondAt(x,y){
let hit=null,best=Infinity
for(let b of bars){
let p=positions[b.i],q=positions[b.j],dx=q.x-p.x,dy=q.y-p.y
let t=((x-p.x-b.x)*dx+(y-p.y-b.y)*dy)/(dx*dx+dy*dy)
if(t<0||t>1)continue
let d=Math.hypot(x-p.x-b.x-t*dx,y-p.y-b.y-t*dy)
if(d<best&&d<Math.max(9,b.width)){hit=b;best=d}}
return hit}
const marquee=el('div')
marquee.id='marquee';marquee.hidden=true;$('viewport').append(marquee)
canvas.oncontextmenu=e=>{if(mode==='build')e.preventDefault()}
canvas.onpointerleave=()=>{hoverBond=null;invalidate()}
canvas.onpointerdown=e=>{hoverBond=null;invalidate();
if(!e.isPrimary)return
if(drag||!model)return
if(e.button!==0){
 if(mode!=='build'||e.button!==2||atomAt(e.offsetX,e.offsetY))return
 const hit=bondAt(e.offsetX,e.offsetY)
 if(!hit)return
 const k=draft.bonds.findIndex(([i,j])=>i===hit.i&&j===hit.j)
 if(k>=0)change(()=>{
  picked=[hit.i,hit.j]
  if(--draft.bonds[k][2]===0)draft.bonds.splice(k,1)
 })
 return
}
canvas.setPointerCapture(e.pointerId);spin=false;$('spin').classList.remove('on')
let a=atomAt(e.offsetX,e.offsetY)
drag={id:e.pointerId,x:e.clientX,y:e.clientY,i:a?.i,original:a?model.atoms[a.i].slice():null,scale:viewScale,angle,tilt,bar:!a?bondAt(e.offsetX,e.offsetY):null,moved:false}
if(mode==='build'){
 if(a){
  const ids=picked.includes(a.i)?picked:[a.i]
  drag.group=ids.map(i=>[i,draft.atoms[i].slice()])
 }else if(!drag.bar){
  const d=drag
  function begin(){
   if(d!==drag||d.moved||mode!=='build')return
   d.box=true;canvas.style.cursor='crosshair'
   $('sceneTip').textContent='Растяни рамку вокруг атомов'
  }
  if(e.shiftKey)begin();else d.timer=setTimeout(begin,300)
 }
}}
canvas.onpointermove=e=>{
if(!drag){if(mode==='build'){let atom=atomAt(e.offsetX,e.offsetY),bar=!atom&&bondAt(e.offsetX,e.offsetY)
let value=bar?bar.i+'-'+bar.j:null;if(hoverBond!==value){hoverBond=value;invalidate()}
canvas.style.cursor=atom?'move':bar?'pointer':'grab'}return}
if(drag.id!==e.pointerId||model.dim!==3)return
let dx=e.clientX-drag.x,dy=e.clientY-drag.y
if(!drag.moved&&Math.hypot(dx,dy)<4)return
drag.moved=true
if(drag.box){
 marquee.hidden=false
 Object.assign(marquee.style,{left:Math.min(drag.x,e.clientX)+'px',top:Math.min(drag.y,e.clientY)+'px',width:Math.abs(dx)+'px',height:Math.abs(dy)+'px'})
 return
}
if(mode==='build'&&drag.original){
let a=draft.atoms[drag.i],ca=Math.cos(angle),sa=Math.sin(angle),ct=Math.cos(tilt),st=Math.sin(tilt)
const depth=editorPanel.depthActive(),along=depth||e.shiftKey
let x=depth?0:dx/drag.scale,y=along?0:-dy/drag.scale,z=along?-dy/drag.scale:0,v=z*ct-y*st
let d=[x*ca-v*sa,y*ct+z*st,x*sa+v*ca]
for(const [i,start] of drag.group)for(let j=1;j<=3;j++)draft.atoms[i][j]=start[j]+d[j-1]
fitLayer.move();picked=drag.group.map(([i])=>i);editorPanel.moving(drag.i);$('measure').textContent=sym(a[0])+' · '+a.slice(1,4).map(v=>v.toFixed(2)).join('   ')+' Å'
}else{angle=drag.angle+dx*.009;tilt=drag.tilt+dy*.009}
invalidate()}
canvas.onpointerup=e=>{
if(!drag||drag.id!==e.pointerId)return
let d=drag;drag=null;clearTimeout(d.timer)
if(d.box){
 const box=marquee.getBoundingClientRect(),r=canvas.getBoundingClientRect()
 marquee.hidden=true;canvas.style.cursor=''
 editorPanel.select(positions.filter(({x,y})=>x+r.left>=box.left&&x+r.left<=box.right&&y+r.top>=box.top&&y+r.top<=box.bottom).map(p=>p.i))
 return
}
if(d.moved){
if(mode==='build'&&d.group){
 const moved=d.group.map(([i,start])=>{const v=draft.atoms[i];draft.atoms[i]=start;return [i,v]})
 change(()=>{for(const [i,v] of moved)draft.atoms[i]=v})
}
return}
if(mode==='build'&&d.bar){
let {i,j}=d.bar,b=draft.bonds.find(([a,c])=>a===i&&c===j)
if(b){change(()=>{b[2]=b[2]%3+1;picked=[i,j];$('notice').textContent='Кратность связи · '+b[2];check(i);check(j)});return}}
focusPanel?.center(d.i)
if(instrument)return instrument.pick(d.i)
if(d.i==null)picked=[];else if(picked.includes(d.i))picked=picked.filter(i=>i!==d.i);else picked=[...picked.slice(-1),d.i]
if(mode==='build')editorPanel.select(picked);else selection()}
canvas.onpointercancel=()=>{
 if(!drag)return
 if(drag.group&&mode==='build')for(const [i,start] of drag.group)draft.atoms[i]=start
 clearTimeout(drag.timer);marquee.hidden=true;canvas.style.cursor='';drag=null;selection();invalidate()
}
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&drag)canvas.onpointercancel()})

function resize(k){zoom=Math.max(.42,Math.min(5,zoom*k));invalidate()}
canvas.onwheel=e=>{if(e.ctrlKey)return;e.preventDefault();resize(e.deltaY<0?1.1:1/1.1)}
$('less').onclick=()=>resize(.8);$('more').onclick=()=>resize(1.25);$('home').onclick=reset
$('spin').onclick=()=>{spin=!spin;$('spin').classList.toggle('on',spin);invalidate()}
$('labels').onclick=()=>{labels=!labels;$('labels').classList.toggle('on',labels);invalidate()}
onresize=()=>{invalidate();environment?.draw();focusPanel?.draw()}
