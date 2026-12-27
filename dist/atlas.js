let ligandPage=false
let exploreMolecules=false,library=[],facet=0,count=24,sv=0,restoreAtlas=false
const options=['Все','3D','2D','Кристаллы COD','Лиганды RCSB','PubChem']
function recordCount(n){
 const last=n%10
 const word=n%100>=11&&n%100<=14?'записей':last===1?'запись':last>=2&&last<=4?'записи':'записей'
 return n.toLocaleString('ru-RU',{minimumIntegerDigits:1,useGrouping:'always'})+' '+word
}
function ligand(id,s){
let m=parseMol(s),counts={}
for(let [n] of m.atoms)counts[sym(n)]=(counts[sym(n)]||0)+1
return {...m,CID:'PDB '+id,source:'RCSB',Title:id+' · '+({ATP:'Аденозинтрифосфат',ADP:'Аденозиндифосфат',HEM:'Гем',GLC:'Глюкоза',FAD:'Флавинадениндинуклеотид',NAD:'Никотинамидадениндинуклеотид',GLY:'Глицин',TRP:'Триптофан',ALA:'Аланин',PHE:'Фенилаланин',CYS:'Цистеин'}[id]||'Лиганд PDB'),MolecularFormula:Object.keys(counts).sort().map(k=>k+(counts[k]===1?'':counts[k])).join(''),IUPACName:'Идеализированные координаты компонента из словаря RCSB PDB.',url:'https://www.rcsb.org/ligand/'+id}}
async function prepareAtlas(){
cod.init()
let [crys,bag]=await Promise.all(['crystals.json','ligands.json'].map(x=>fetch(x).then(r=>r.json())))
let lig=[];for(let [id,s] of Object.entries(bag)){try{lig.push(ligand(id,s))}catch{}}
$('ligCount').textContent=recordCount(lig.length)
$('pubCount').textContent=pack.length.toLocaleString('ru-RU')+' в стартовой подборке'
library=[pack[0],crys[0],lig[0],crys[6],...pack.slice(1,9),...crys.filter((x,i)=>i!==0&&i!==6),...lig.slice(1),...pack.slice(9)].filter(Boolean)
options.forEach((name,i)=>{
 const b=el('button',name)
 b.onclick=()=>{facet=i;count=24;cards()}
 $('facets').append(b)
})
$('needle').oninput=()=>{count=24;cards()};$('nextCards').onclick=()=>{count+=24;cards()}
$('discover').onsubmit=e=>{e.preventDefault();let q=$('needle').value.trim();if(!q)return
if(ligandPage&&$('cards').childElementCount){
 if($('cards').childElementCount===1)$('cards').firstElementChild.click()
 else $('cards').firstElementChild.focus()
 return
}
$('query').value=q;$('type').value=facet===4?'rcsb':'auto';location.hash='db';$('db').querySelector('form').requestSubmit()}
$('type').add(new Option('Код RCSB PDB','rcsb'))
$('db').querySelector('h1').insertAdjacentHTML('afterend','<a class="returnLink" href="#atlas">Открыть атлас</a>')
$('db').querySelector('small').textContent='PubChem · RCSB · COD'
$('all').onclick=all
}
function thumb(p){
let canvas=el('canvas');canvas.width=400;canvas.height=220;let g=canvas.getContext('2d')
let a=p.atoms.map(([n,x,y,z])=>[n,x*.87+.49*z,y*.94-.34*z,z-.43*x+.27*y]),xs=a.map(p=>p[1]),ys=a.map(p=>p[2])
let mx=(Math.max(...xs)+Math.min(...xs))/2,my=(Math.max(...ys)+Math.min(...ys))/2,S=Math.min(320/(1+Math.max(...xs)-Math.min(...xs)),188/(1+Math.max(...ys)-Math.min(...ys)),65)
for(let v of a){v[1]=200+S*(v[1]-mx);v[2]=110-S*(v[2]-my)}
g.lineWidth=3;g.strokeStyle='#868fa8'
for(let [i,j,b] of p.edges||p.bonds){if(b>3)continue;g.beginPath();g.moveTo(a[i][1],a[i][2]);g.lineTo(a[j][1],a[j][2]);g.stroke()}
for(let [n,x,y] of a.sort((a,b)=>a[3]-b[3])){let r=Math.max(3,S*(n===1?.22:.4)),grad=g.createRadialGradient(x-r*.34,y-r*.42,0,x,y,r);grad.addColorStop(0,'#fff');grad.addColorStop(.27,palette(n));grad.addColorStop(1,'#192230');g.fillStyle=grad;g.beginPath();g.arc(x,y,r,0,7);g.fill()}
return canvas}
function cards(){
let include=matchesFilters(),q=normal($('needle').value).toLowerCase(),arr=library.filter(p=>include(p)&&(!facet||[true,p.dim===3,p.dim===2,p.source==='COD',p.source==='RCSB',!p.source][facet])&&[p.Title,p.IUPACName,p.InChIKey,p.MolecularFormula,p.CID,ru[p.CID]].join(' ').toLowerCase().includes(q))
if(/^\d+$/.test(q))arr=arr.filter(p=>String(p.CID)===q)
Array.from($('facets').children).forEach((b,i)=>b.setAttribute('aria-pressed',b.classList.toggle('on',i===facet)))
$('hits').textContent=arr.length?'Структур в подборке · '+arr.length:'В подборке нет совпадений. Нажми «Искать» для поиска в базе.'
$('cards').replaceChildren();$('nextCards').hidden=count>=arr.length
for(let p of arr.slice(0,count)){let b=el('button');b.append(thumb(p),el('span',label(p)),el('em',sub(p.MolecularFormula)+' · '+p.dim+'D · '+(p.source||'PubChem')));b.onclick=()=>{
if(exploreMolecules&&!p.cell)$('moleculeFocus').open=true
sv=scrollY;restoreAtlas=true;queryID++;requestID++;selected=p;$('query').value='';list([p],'Выбрано из атласа');location.hash=ligandPage?'db?ligand='+encodeURIComponent(p.CID.slice(4)):'db'};$('cards').append(b)}}
function route(){
rememberView()
$('db').querySelector('.returnLink').href='#atlas'
$('db').querySelector('.returnLink').textContent='Открыть атлас'
let h=location.hash.slice(1)||'start',k=h.replace(/^lab\//,'').split('?')[0]
const wasLigand=ligandPage
ligandPage=h==='rcsb'||h==='atlas?source=rcsb'
if(ligandPage||h==='atlas'||h==='atlas?explore=1'){
 $('atlasTitle').textContent=ligandPage?'Лиганды RCSB':'Атлас химии'
 $('ligBack').hidden=!ligandPage
 for(const node of document.querySelectorAll('.atlasPaths,#facets,#collection'))node.hidden=ligandPage
 $('needle').placeholder=ligandPage?'Код PDB, формула или название':'Название, формула, CID или код лиганда'
 if(!ligandPage&&(wasLigand||facet===4&&!restoreAtlas))$('clearFilters').click()
}
if(ligandPage){
 exploreMolecules=false;h='atlas'
 if(!restoreAtlas)$('clearFilters').click()
 facet=4
}else if(h==='atlas?explore=1'){
 exploreMolecules=true;h='atlas';facet=1;count=24
}else if(h==='atlas')exploreMolecules=false
const geometryParams=h.startsWith('geometry?')?h.slice(8):''
if(geometryParams)h='geometry'
const crystal=h==='cod'||h.startsWith('cod?')
const cid=h.startsWith('db?')?Number(new URLSearchParams(h.split('?')[1]).get('cid')):0
const pdb=h.startsWith('db?')?new URLSearchParams(h.split('?')[1]).get('ligand'):null
const ligandRow=pdb&&library.find(row=>row.source==='RCSB'&&row.CID==='PDB '+pdb)
const comparing=h==='compare'||h.startsWith('compare?')
if(comparing)h='compare'
else if(crystal||cid||ligandRow)h='db'
else if(!['start','atlas','build','db','table','geometry'].includes(h)&&!Object.hasOwn(topics,k))h='start'
$('work').classList.remove('waitingCID')
$('compoundBack').hidden=true
comparison.enter(comparing)
if(h==='start'){
cod.enter(false)
mode='start'
$('lesson').hidden=$('tools').hidden=$('geometry').hidden=true
document.title='Orbita · Интерактивная химия'
window.orbitaHome(true)
return
}
window.orbitaHome(false)
if(!crystal&&!cid&&['db','atlas'].includes(h))extendLibrary()
mode=['compare','table','db','build','atlas','geometry'].includes(h)?h:'lesson'
let lesson=mode==='lesson',catalog=mode==='atlas',geometry=mode==='geometry'
$('lesson').hidden=!lesson;$('tools').hidden=lesson||geometry;$('geometry').hidden=!geometry
$('work').hidden=!['db','build'].includes(mode);$('work').classList.toggle('editing',mode==='build')
editorPanel.mount(mode==='build')
for(let id of ['db','build','table'])$(id).hidden=mode!==id
$('gallery').hidden=!catalog
if(crystal||comparing){$('db').hidden=true;requestID++;queryID++}
cod.enter(crystal)
let tab=crystal||comparing?'crystalTab':lesson?'learn':({db:'database',build:'constructorTab',table:'elementsTab'})[mode]||'atlas'
for(let a of document.querySelectorAll('#top nav a'))a.classList.toggle('current',a.id===tab||a.id==='atlas'&&['database','crystalTab'].includes(tab))
if(lesson)window.lessonRoute(Object.hasOwn(topics,k)?k:'h2',new URLSearchParams(h.split('?')[1]))
else if(geometry){
 const frame=$('geometry'),src='geometry.html?v=c4869dba55df'+(geometryParams?'&'+geometryParams.slice(1):'')
 if(frame.getAttribute('src')!==src||geometryParams||draft?.bonds.length)frame.src=src
}
else if(catalog)cards()
else if(mode==='table')inspect(chosen,true)
else if(ligandRow){
 $('db').querySelector('.returnLink').href='#rcsb';$('db').querySelector('.returnLink').textContent='← Лиганды RCSB'
 selected=ligandRow;list([selected],'Лиганд RCSB');display(selected)
}
else if(cid)openCID(cid)
else if(!crystal&&!comparing)display(mode==='db'?selected:draft)
document.title='Orbita · '+(ligandPage?'Лиганды RCSB':geometry?'Геометрия молекул':comparing?'Сравнение кристаллов':$(tab).textContent)
scrollTo(0,catalog&&restoreAtlas?sv:0);if(catalog)restoreAtlas=false
let panel=comparing?$('compare'):lesson?$('lesson'):geometry?$('geometry'):catalog?$('gallery'):mode==='table'?$('table'):$('work')
if(!matchMedia('(prefers-reduced-motion: reduce)').matches)panel.animate([{opacity:.38,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:240,easing:'ease-out'})}

async function openCID(cid){
 const token=++requestID
 queryID++
 $('work').classList.add('waitingCID')
 chemistry.back($('compoundBack'),chemistry.lesson('cid',cid))
 $('title').textContent='Загрузка CID '+cid+'…'
 if(!saved.get(cid)?.dim)await extendLibrary()
 if(token!==requestID||mode!=='db'||!location.hash.startsWith('#db?'))return
 const p=saved.get(cid)
 if(!p?.dim){
  $('title').textContent='Запись CID '+cid+' недоступна в подборке.'
  return
 }
 selected=p
 $('query').value=''
 list([p],'Запись PubChem')
 display(p)
 $('compoundBack').focus({preventScroll:true})
}
let expanding
function extendLibrary(){
 if(expanding)return expanding
 $('loading').textContent='Загружаем расширенный каталог…'
 expanding=fetch('extended.json').then(r=>r.json()).then(rows=>{
  for(const p of rows){pack.push(p);library.push(p);saved.set(p.CID,p)}
  $('pubCount').textContent=recordCount(pack.length)
  $('loading').textContent=''
  if(mode==='atlas')cards()
  if(mode==='db'&&location.hash==='#db'&&!$('query').value&&$('list').children.length>1)all()
 }).catch(()=>{expanding=null;$('loading').textContent='Доступна стартовая подборка. Открой атлас снова для повтора.'})
 return expanding
}
const filterIds=['composition','minMass','maxMass','net']
for(const id of filterIds)$(id).oninput=()=>{count=24;cards()}
$('clearFilters').onclick=()=>{
 for(const id of [...filterIds,'needle'])$(id).value=''
 facet=ligandPage?4:0;count=24;cards()
}
function matchesFilters(){
 const keys=$('composition').value.trim().split(/[,\s]+/).filter(Boolean).map(x=>x[0].toUpperCase()+x.slice(1).toLowerCase())
 const lo=$('minMass').value,hi=$('maxMass').value,net=$('net').value
 return p=>{
  if((lo||hi)&&(!p.MolecularWeight||+p.MolecularWeight<+lo||hi&&+p.MolecularWeight>+hi))return false
  if(net&&(p.cell||Math.sign(p.Charge??p.atoms.reduce((s,a)=>s+(a[4]||0),0))!==+net))return false
  if(!keys.length)return true
  const symbols=p.MolecularFormula?.match(/[A-Z][a-z]?/g)||[]
  return keys.every(x=>symbols.includes(x))
 }
}

// The geometry frame shares the catalogue and parsed editor draft with this page.
window.orbitaStructures={
 async records(){
  await extendLibrary()
  const rows=library.filter(p=>p.dim===3&&!p.cell&&p.bonds?.length)
  return rows.map(p=>({p,name:label(p),id:String(p.CID),formula:sub(p.MolecularFormula)}))
 },
 current(){
  if(!draft?.atoms?.length||draft.from2D&&draft.atoms.every(v=>v[3]===0))return null
  return {p:structuredClone(draft),id:'draft',name:'Мой черновик',formula:formula()}
 },
 inspect: (p,i)=>geometryFit.inspect(p,i),
 sym,normal,palette
}
