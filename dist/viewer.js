const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d')
let angle=.32,tilt=-.23,zoom=1,spin=false,labels=false,picked=[],drag,positions=[],queued=false
const palette=z=>({1:'#e1e8fe',6:'#778399',7:'#447aff',8:'#f84a40',16:'#ebbc3a',17:'#4ac46a'})[z]||'#'+(E(z)?.[4]||'88aacc')
function display(p,keep=false){
model=p;let edit=mode==='build',a=p.atoms
if(!keep){picked=edit&&a.length?[0]:[];reset()}
$('edit').hidden=$('download').hidden=$('pub').hidden=edit
$('spin').disabled=p.dim!==3
$('source').textContent=edit?'Редактор · '+a.length+' атомов':'PubChem · CID '+p.CID+' · '+(p.dim===3?'3D-конформер':'2D-схема')
$('title').textContent=edit?formula():label(p).slice(0,90)
$('legend').replaceChildren()
for(let z of new Set(a.map(v=>v[0]))){let d=el('span'),i=el('i');i.style.background=palette(z);d.append(i,sym(z));$('legend').append(d)}
let mass=a.reduce((s,[z])=>s+parseFloat(E(z)?.[3]||0),0)
facts('facts',[['Формула',edit?formula():sub(p.MolecularFormula)],['Масса, г/моль',edit?mass.toFixed(3):p.MolecularWeight],['Заряд',String(a.reduce((n,x)=>n+x[4],0))],['Атомов',String(a.length)]])
$('details').textContent=edit?'Редактируется копия структуры.':(p.dim===2?'Только 2D. Координаты схемы не задают пространственную геометрию. ':'')+(p.IUPACName||p.Title||'')+(p.bonds.some(b=>b[2]>3)?' · Специальные связи опущены.':'')
if(!edit){$('pub').href='https://pubchem.ncbi.nlm.nih.gov/compound/'+p.CID;$('pub').textContent='Запись PubChem'}
selection();invalidate()}
function selection(){
let [i,j]=picked,[a,b]=picked.map(k=>model.atoms[k]),pair=a&&b,edit=mode==='build'
let name=picked.map(k=>sym(model.atoms[k][0])+(k+1)).join(' · ')
$('measure').textContent=pair?name+(model.dim===3?'  •  '+Math.hypot(...[1,2,3].map(d=>a[d]-b[d])).toFixed(3)+' Å':''):a?name+' · '+names[a[0]-1]+' · заряд '+a[4]:'Выбери два атома для измерения расстояния.'
if(model.dim===2&&!picked.length)$('measure').textContent='Плоская схема · нажми на атом, чтобы узнать его заряд.'
if(edit)syncEditor()
invalidate()}
function reset(){angle=model.dim===3?.36:0;tilt=model.dim===3?-.31:0;zoom=1;spin=false;$('spin').classList.remove('on');invalidate()}
function invalidate(){if(!queued){queued=true;requestAnimationFrame(draw)}}
function draw(){
queued=false;if(mode==='table'||!model)return
let W=canvas.clientWidth,H=canvas.clientHeight,d=Math.min(2,devicePixelRatio)
if(!W||!H)return
if(canvas.width!==Math.round(W*d)||canvas.height!==Math.round(H*d)){canvas.width=W*d;canvas.height=H*d}
ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,W,H)
let atoms=model.atoms
if(!atoms.length){positions=[];ctx.fillStyle='#b3c0d0';ctx.font='16px Arial';ctx.textAlign='center';ctx.fillText('Добавь первый атом',W/2,H/2);return}
if(spin){angle+=.009;invalidate()}
let C=[1,2,3].map(k=>atoms.reduce((n,a)=>n+a[k],0)/atoms.length)
let R=Math.max(1.4,...atoms.map(a=>Math.hypot(...C.map((v,k)=>a[k+1]-v))))
let S=Math.min(W*.45,(H-82)*.49)/(R+.55)*zoom,ca=Math.cos(angle),sa=Math.sin(angle),ct=Math.cos(tilt),st=Math.sin(tilt)
positions=atoms.map(([n,X,Y,Z,q],i)=>{
let x=X-C[0],y=Y-C[1],z=Z-C[2],v=z*ca-x*sa
return {i,n,q,x:W/2+(x*ca+z*sa)*S,y:H/2-10-(y*ct-v*st)*S,z:v*ct+y*st,r:Math.max(3,S*(n===1?.23:n===6?.36:.39))}})
let jobs=[]
for(let [i,j,b] of model.bonds){
if(b>3)continue
let a=positions[i],c=positions[j],L=Math.hypot(a.x-c.x,a.y-c.y)||1
let width=Math.max(1.5,Math.min(15,S*.14/(b**.65)))
for(let k=0;k<b;k++){
let shift=(k-(b-1)/2)*width*1.65,dx=(a.y-c.y)/L*shift,dy=(c.x-a.x)/L*shift
let gradient=ctx.createLinearGradient(a.x+dx,a.y+dy,c.x+dx,c.y+dy)
gradient.addColorStop(0,palette(a.n));gradient.addColorStop(.5,'#bcc9df');gradient.addColorStop(1,palette(c.n))
jobs.push([Math.min(a.z,c.z)-.001,()=>{ctx.strokeStyle=gradient;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(a.x+dx,a.y+dy);ctx.lineTo(c.x+dx,c.y+dy);ctx.stroke()}])}}
for(let {x,y,z,r,n,q,i} of positions)jobs.push([z,()=>{
let color=palette(n),grad=ctx.createRadialGradient(x-.33*r,y-.42*r,0,x,y,r)
grad.addColorStop(0,'white');grad.addColorStop(.23,color);grad.addColorStop(.93,'#111926');grad.addColorStop(1,color)
ctx.fillStyle=grad;ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fill()
if(picked.includes(i)){ctx.strokeStyle='#ff9365';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,r+3,0,7);ctx.stroke()}
if(labels||q||model.dim===2||picked.includes(i)){
ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold '+Math.min(18,Math.max(12,r*.7))+'px Arial';ctx.fillStyle='white';ctx.lineWidth=2;ctx.strokeStyle='#151522bd';let s=sym(n)+charge(q);ctx.strokeText(s,x,y);ctx.fillText(s,x,y)}}])
jobs.sort((a,b)=>a[0]-b[0]).forEach(x=>x[1]())}
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,angle,tilt];spin=false;$('spin').classList.remove('on')}
canvas.onpointermove=e=>{if(!drag||model.dim!==3)return;angle=drag[2]+(e.clientX-drag[0])*.009;tilt=drag[3]+(e.clientY-drag[1])*.009;invalidate()}
canvas.onpointerup=e=>{if(!drag)return;let delta=Math.hypot(e.clientX-drag[0],e.clientY-drag[1]);drag=null;if(delta>5)return
let a=positions.filter(p=>Math.hypot(e.offsetX-p.x,e.offsetY-p.y)<p.r+5).sort((a,b)=>b.z-a.z)[0]
if(!a)picked=[];else if(picked.includes(a.i))picked=picked.filter(i=>i!==a.i);else picked=[...picked.slice(-1),a.i]
selection()}
canvas.onpointercancel=()=>drag=null
function resize(k){zoom=Math.max(.42,Math.min(5,zoom*k));invalidate()}
canvas.onwheel=e=>{if(e.ctrlKey)return;e.preventDefault();resize(e.deltaY<0?1.1:1/1.1)}
$('less').onclick=()=>resize(.8);$('more').onclick=()=>resize(1.25);$('home').onclick=reset
$('spin').onclick=()=>{spin=!spin;$('spin').classList.toggle('on',spin);invalidate()}
$('labels').onclick=()=>{labels=!labels;$('labels').classList.toggle('on',labels);invalidate()}
onresize=invalidate
