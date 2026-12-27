let element=6,order=1,past=[],future=[]
const empty=()=>({dim:3,atoms:[],bonds:[]}), targetAtom=()=>picked.at(-1)
function formula(){
let count={};for(let [n] of draft.atoms){let s=sym(n);count[s]=(count[s]||0)+1}
let keys=Object.keys(count).sort()
if(count.C)keys=['C',...(count.H?['H']:[]),...keys.filter(x=>!['H','C'].includes(x))]
return keys.map(x=>x+(count[x]>1?sub(count[x]):'')).join('')||'Новая структура'}
function choose(z){element=z;$('elem').value=z;for(let b of document.querySelectorAll('[data-z]'))b.classList.toggle('on',b.textContent===sym(z));editorPanel.material()}
function syncEditor(){
let k=targetAtom(),v=draft.atoms[k],two=picked.length===2
$('undo').disabled=!past.length;$('redo').disabled=!future.length
$('remove').disabled=$('replace').disabled=!v
$('connect').disabled=$('disconnect').disabled=!two
$('coords').replaceChildren()
if(v)for(let i=1;i<=4;i++){let wrap=el('label',['','X, Å','Y, Å','Z, Å','Заряд'][i]),input=el('input')
input.type='number';input.value=+v[i].toFixed(4);input.step=i===4?1:.1
input.onchange=()=>{let x=input.valueAsNumber;if(!Number.isFinite(x)||Math.abs(x)>(i===4?9:999)||i===4&&!Number.isInteger(x)){input.value=v[i];return}change(()=>draft.atoms[k][i]=x)}
wrap.append(input);$('coords').append(wrap)}
editorPanel.sync()}
function remember(){
 try{localStorage.setItem('orbita.draft1',JSON.stringify(draft));$('saveState').textContent='Сохранено в браузере'}
 catch{$('saveState').textContent='Ошибка сохранения';$('notice').textContent='Не удалось сохранить черновик в браузере. Скачай MOL.'}
}
function change(fn){let before=structuredClone(draft);$('notice').textContent=''
try{if(fn()===false)return;if(draft.atoms.length>500||draft.bonds.length>999)throw Error('Лимит редактора — 500 атомов и 999 связей.')}
catch(e){draft=before;picked=[];$('notice').textContent=e.message;display(draft,true);return}
past.push(before);if(past.length>40)past.shift();future=[];remember();if(mode==='build')display(draft,true)}
function historyMove(from,to){if(!from.length)return;to.push(draft);draft=from.pop();remember();display(draft);$('notice').textContent=''}
function bondIndex(){return draft.bonds.findIndex(([a,b])=>picked.includes(a)&&picked.includes(b))}
function neighbors(i){return draft.bonds.filter(b=>b[2]<=3&&(b[0]===i||b[1]===i))}
const valence={1:1,6:4,7:3,8:2,9:1,14:4,17:1,35:1,53:1}
function free(i){let [z,,,,q]=draft.atoms[i];return q||!valence[z]?null:valence[z]-neighbors(i).reduce((s,b)=>s+b[2],0)}
function check(i){if(free(i)<0)$('notice').textContent='Проверь валентность и формальный заряд выбранных атомов.'}
function append(k,z,num){
let A=draft.atoms,at=A[k],index=A.length
if(!at){A.push([z,A.length?Math.max(...A.map(a=>a[1]))+2:0,0,0,0]);return index}
return insertAtom(k,z,num,neighborPoint(k,z,num))}
// Cordero et al., Dalton Trans. 2008, DOI 10.1039/B801115J. Radii in Å.
const radii={1:.31,5:.84,6:.76,7:.71,8:.66,9:.57,14:1.11,15:1.07,16:1.05,17:1.02,35:1.2,53:1.39}
function neighborPoint(k,z,num){
const A=draft.atoms,at=A[k]
let L=((radii[at[0]]||1.12)+(radii[z]||1.12))*[0,1,.88,.78][num]
let sides=neighbors(k),maxOrder=Math.max(num,...sides.map(b=>b[2]))
let ideal=maxOrder===3||num===2&&sides.some(b=>b[2]===2)?-1:maxOrder===2?-.5:at[0]===8?-.25:at[0]===7?-.29:-1/3
let dirs=sides.map(([a,b])=>{let d=A[a===k?b:a].slice(1,4).map((v,i)=>v-at[i+1]);return d.map(x=>x/(Math.hypot(...d)||1))})
let best,score=Infinity
for(let j=0;j<600;j++){
let h=1-2*(j+.5)/600,w=Math.sqrt(1-h*h),u=j===0?[1,0,0]:[w*Math.cos(j*2.399963),w*Math.sin(j*2.399963),h]
let p=u.map((x,i)=>at[i+1]+L*x)
let loss=dirs.reduce((s,d)=>s+(d.reduce((r,x,i)=>r+u[i]*x,0)-ideal)**2,0)
for(let a of A)if(a!==at){
 const distance=Math.hypot(a[1]-p[0],a[2]-p[1],a[3]-p[2])
 const clearance=Math.max(1.2,(radii[a[0]]||1.12)+(radii[z]||1.12))
 loss+=Math.max(0,clearance-distance)**2*8
}
if(loss<score){best=p;score=loss;if(loss===0)break}}
return best}
function insertAtom(k,z,num,point){
 const index=draft.atoms.push([z,...point,0])-1
 if(k!=null){
  draft.bonds.push([k,index,num])
  if(!radii[draft.atoms[k][0]]||!radii[z])$('notice').textContent='Приближённое положение · использован условный радиус 1,12 Å.'
  check(k)
  check(index)
 }
 return index
}
function saveMol(p){
if(!p.atoms.length)return
let pad=n=>String(n).padStart(3),lines=['Orbita','  Orbita            '+p.dim+'D','',pad(p.atoms.length)+pad(p.bonds.filter(b=>b[2]<=3).length)+'  0  0  0  0            999 V2000'],charges=[]
p.atoms.forEach(([z,x,y,h,q],i)=>{lines.push([x,y,h].map(v=>v.toFixed(4).padStart(10)).join('')+' '+sym(z).padEnd(3)+' 0  0  0  0  0  0  0  0  0  0  0  0');if(q)charges.push('M  CHG  1 '+pad(i+1)+' '+pad(q))})
for(let [a,b,v] of p.bonds)if(v<=3)lines.push(pad(a+1)+pad(b+1)+pad(v)+'  0  0  0  0')
lines.push(...charges,'M  END','')
let a=el('a');a.href=URL.createObjectURL(new Blob([lines.join('\n')],{type:'chemical/x-mdl-molfile'}));a.download='orbita-'+(p.CID||'model')+'.mol';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)}
function parseMol(s){
let l=s.split(/\r?\n/),n=+l[3]?.slice(0,3),m=+l[3]?.slice(3,6),p=empty()
p.from2D=l[1]?.trimEnd().endsWith("2D")
function ok(v){if(!v)throw Error('Нужна корректная MOL-запись V2000 с явными связями порядка 1–3.')}
ok(l[3]?.includes('V2000')&&n>=1&&n<=500&&m>=0&&m<=999)
for(let i=4;i<4+n;i++){let r=l[i].trim().split(/\s+/),z=elements.findIndex(a=>a[1]===r[3])+1,xyz=r.slice(0,3).map(Number)
ok(z&&xyz.every(x=>Number.isFinite(x)&&Math.abs(x)<1000));p.atoms.push([z,...xyz,({1:3,2:2,3:1,5:-1,6:-2,7:-3})[r[5]]||0])}
for(let i=4+n;i<4+n+m;i++){let a=+l[i].slice(0,3)-1,b=+l[i].slice(3,6)-1,v=+l[i].slice(6,9);ok(p.atoms[a]&&p.atoms[b]&&a!==b&&[1,2,3].includes(v));p.bonds.push([a,b,v])}
for(let r of l.slice(4+n+m)){if(r.startsWith('M  END'))break;if(r.startsWith('M  CHG')){let a=r.trim().split(/\s+/).slice(3).map(Number);for(let i=0;i<a.length;i+=2){ok(p.atoms[a[i]-1]&&Number.isInteger(a[i+1]));p.atoms[a[i]-1][4]=a[i+1]}}}return p}
function editor(){
try{draft=JSON.parse(localStorage.getItem('orbita.draft1'))}catch{}
if(draft?.atoms)$('saveState').textContent='Локальный черновик'
if(!draft?.atoms)draft={dim:3,atoms:[[6,0,0,0,0]],bonds:[]}
function chip(z,container){let b=el('button',sym(z));b.dataset.z=z;b.title=names[z-1];b.style.setProperty('--element',palette(z));b.onclick=()=>choose(z);$(container).append(b)}
for(let z of [1,6,7,8,9,15,16,17])chip(z,'quick')
elements.forEach((_,i)=>chip(i+1,'atomGrid'))
$('findAtom').oninput=()=>{
 const q=$('findAtom').value.trim().toLowerCase()
 for(const b of $('atomGrid').children)b.hidden=!(b.title.toLowerCase().includes(q)||b.textContent.toLowerCase().startsWith(q)||b.dataset.z===q)
 $('noAtom').hidden=!!$('atomGrid').querySelector('button:not([hidden])')
}
$('relax').onclick=()=>change(relaxGeometry)
$('elem').onchange=()=>choose(+$('elem').value);choose(6)
let orders=Array.from($('orders').children);orders.forEach((b,i)=>b.onclick=()=>{order=i+1;$('connect').textContent='Связать с порядком '+order;orders.forEach(o=>o.setAttribute('aria-pressed',o.classList.toggle('on',b===o)))});orders[0].click()
$('undo').onclick=()=>historyMove(past,future);$('redo').onclick=()=>historyMove(future,past)
$('blank').onclick=()=>change(()=>{draft=empty();picked=[];reset()})
$('attach').onclick=()=>change(()=>{picked=[append(targetAtom(),element,order)]})
$('replace').onclick=()=>change(()=>{let k=targetAtom();draft.atoms[k][0]=element;check(k)})
$('connect').onclick=()=>change(()=>{let i=bondIndex();if(i>=0)draft.bonds[i][2]=order;else draft.bonds.push([...picked,order]);picked.forEach(check)})
$('disconnect').onclick=()=>change(()=>{let i=bondIndex();if(i>=0)draft.bonds.splice(i,1)})
$('remove').onclick=()=>change(()=>{
 const ids=new Map()
 draft.atoms=draft.atoms.filter((a,i)=>{
  if(picked.includes(i))return false
  ids.set(i,ids.size);return true
 })
 draft.bonds=draft.bonds.filter(([a,b])=>ids.has(a)&&ids.has(b)).map(([a,b,v])=>[ids.get(a),ids.get(b),v])
 picked=[];anchor=null
})
$('saturate').onclick=()=>change(()=>{let n=draft.atoms.length;for(let i=0;i<n;i++){if(draft.atoms[i][0]===1)continue;let k=free(i);for(let j=0;j<k;j++){if(draft.atoms.length>=500)throw Error('Слишком много атомов');append(i,1,1)}}})
$('write').onclick=()=>saveMol(draft);$('download').onclick=()=>saveMol(selected)
$('edit').onclick=()=>{
if(selected.atoms.length>500||selected.bonds.length>999){$('status').textContent='В редакторе доступны структуры до 500 атомов и 999 связей.';return}
const center=+$('fitCenter').value||0
change(()=>{draft=structuredClone({dim:3,from2D:selected.dim===2,atoms:selected.atoms,bonds:selected.bonds.filter(b=>b[2]<=3)})})
editorPanel.setCenter(draft,center)
if(selected.dim===2)$('notice').textContent='Импортирована 2D-схема с Z = 0. Пространственные координаты можно задать вручную.'
location.hash='build'}
$('read').onclick=()=>$('file').click();$('file').onchange=async()=>{
let f=$('file').files[0];if(!f)return
try{if(f.size>4000000)throw Error('Файл больше 4 МБ');let p=parseMol(await f.text());change(()=>{draft=p;picked=[0];reset()})}catch(e){$('notice').textContent=e.message}finally{$('file').value=''}}}

window.addEventListener('keydown',e=>{
if(mode!=='build'||$('work').classList.contains('studying')||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return
if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();$(e.shiftKey?'redo':'undo').click()}
if(e.key==='Delete'&&picked.length)$('remove').click()})

// Sketch cleanup by distance projection. No force field or energy estimate.
function relaxGeometry(){
 const {atoms,bonds}=draft,n=atoms.length
 const before=atoms.map(a=>a.slice(1,4))
 const flat=draft.from2D&&atoms.every(v=>v[3]===0)
 const ring=ringGeometry.constrain(draft,flat)
 const graph=atoms.map(()=>[]),connected=new Set(),rules=[]
 const radius=i=>radii[atoms[i][0]]||1.12
 for(const [i,j,order] of bonds){
  const length=ring.length(i,j)??(radius(i)+radius(j))*[0,1,.88,.78][order]
  graph[i].push({id:j,length,order});graph[j].push({id:i,length,order})
  connected.add(Math.min(i,j)*n+Math.max(i,j))
  rules.push([i,j,length,.65])
 }
 // Law of cosines converts a local angle into a neighbor distance.
 graph.forEach((links,i)=>{
  const [z,,,,charge]=atoms[i],k=links.length
  if(k<2||k>4||charge||![5,6,7,8,14].includes(z))return
  const multiple=links.reduce((s,b)=>s+b.order-1,0)
  const degrees=k===2&&multiple>=2?180:multiple||z===5?120:z===8?104.5:z===7?106.7:109.47
  for(let a=0;a<k;a++)for(const u of links.slice(a+1)){
   const v=links[a],x=u.length,y=v.length
   rules.push([u.id,v.id,Math.sqrt(x*x+y*y-2*x*y*Math.cos(degrees*Math.PI/180)),.22])
  }
 })
 function project(i,j,target,w,repel=false){
  const holdA=ring.fixed.has(i),holdB=ring.fixed.has(j)
  if(holdA&&holdB)return 0
  const a=atoms[i],b=atoms[j]
  let x=a[1]-b[1],y=a[2]-b[2],z=a[3]-b[3],r=Math.sqrt(x*x+y*y+z*z)
  if(repel&&r>=target)return 0
  if(r<1e-9){r=1e-9;x=r;y=z=0}
  const move=(target-r)*w/(holdA||holdB?1:2),q=move/r
  if(!holdA){a[1]+=x*q;a[2]+=y*q;a[3]+=z*q}
  if(!holdB){b[1]-=x*q;b[2]-=y*q;b[3]-=z*q}
  return Math.abs(move)
 }
 // Break exact planar symmetry in an editable 3D sketch only.
 if(!flat){
  const seed=graph.map((adj,i)=>!ring.fixed.has(i)&&atoms[i][0]===6&&adj.length>=2&&
   adj.every(b=>b.order===1&&Math.abs(atoms[b.id][3]-atoms[i][3])<1e-10))
  seed.forEach((yes,i)=>{if(yes)atoms[i][3]+=.005*Math.sin(7*i+1)})
 }
 const sizes=atoms.map((_,i)=>radius(i))
 for(let step=0;step<80;step++){
  let maxMove=0
  for(const [i,j,d,w] of rules)maxMove=Math.max(maxMove,project(i,j,d,w))
  for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){
   const limit=1.12*(sizes[i]+sizes[j])
   if(Math.abs(atoms[i][1]-atoms[j][1])<limit&&!connected.has(i*n+j))
    maxMove=Math.max(maxMove,project(i,j,limit,.35,true))
  }
  if(maxMove<.0001)break
 }
 if(atoms.some(a=>a.slice(1,4).some(x=>!Number.isFinite(x)||Math.abs(x)>999)))throw Error('Координаты за пределами редактора.')
 if(atoms.every((a,i)=>before[i].every((x,k)=>Math.abs(a[k+1]-x)<1e-8))){
  atoms.forEach((a,i)=>a.splice(1,3,...before[i]))
  $('notice').textContent='Геометрия уже выровнена.'
  return false
 }
 anchor=null
 $('notice').textContent=(ring.fixed.size?'Бензольное кольцо выровнено по учебному шаблону. ':flat?'Выровнена плоская схема. ':'Получена приближённая геометрия. ')+(atoms.some(a=>!radii[a[0]])?'Для части атомов принят радиус 1,12 Å. ':'')+'Проверь результат. Можно отменить.'
}
