// Canvas projection for independent panels. Only the main viewport owns WebGL.
function paintStructure(canvas,model,{angle,tilt,zoom,labels,picked,scale},main=false,style){
const colorOf=style?.color||palette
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
if(style?.underlay)style.underlay(ctx,positions,W,H,S)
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
let hot=main&&mode==='build'&&hoverBond===i+'-'+j;bars.push({i,j,x:dx,y:dy,width,hot});if(gpu)continue;let gradient=ctx.createLinearGradient(a.x+dx,a.y+dy,c.x+dx,c.y+dy)
gradient.addColorStop(0,colorOf(a.n));gradient.addColorStop(.5,'#bcc9df');gradient.addColorStop(1,colorOf(c.n))
jobs.push([Math.min(a.z,c.z)-.001,()=>{ctx.strokeStyle=hot?'#ff895b':gradient;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(a.x+dx,a.y+dy);ctx.lineTo(c.x+dx,c.y+dy);ctx.stroke()}])}}
if(gpu)webgl(W,H,S,positions,bars);for(let {x,y,z,r,n,q,i} of positions)jobs.push([z,()=>{
if(!gpu){let color=colorOf(n),grad=ctx.createRadialGradient(x-.33*r,y-.42*r,0,x,y,r)
grad.addColorStop(0,'white');grad.addColorStop(.23,color);grad.addColorStop(.93,'#111926');grad.addColorStop(1,color)
ctx.fillStyle=grad;ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fill()}
if(picked.includes(i)){ctx.strokeStyle='#ff9365';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,r+3,0,7);ctx.stroke()}
if(labels||q&&!model.cell||model.dim===2||picked.includes(i)){
ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold '+Math.min(18,Math.max(12,r*.7))+'px Arial';ctx.fillStyle='white';ctx.lineWidth=2;ctx.strokeStyle='#151522bd';let s=style?style.label(n,i):sym(n)+charge(q);ctx.strokeText(s,x,y);ctx.fillText(s,x,y)}}])
jobs.sort((a,b)=>a[0]-b[0]).forEach(x=>x[1]())
if(main&&!window.refinementPreview)fitLayer.paint(ctx,positions,S,ca,sa,ct,st)
return {positions,bars,scale:S}
}
function rotatePanel(canvas,view,draw,select=()=>{}){
 let drag
 canvas.onpointerdown=e=>{
  canvas.setPointerCapture(e.pointerId)
  drag=[e.clientX,e.clientY,view.angle,view.tilt]
 }
 canvas.onpointermove=e=>{
  if(!drag)return
  const dx=e.clientX-drag[0],dy=e.clientY-drag[1]
  if(Math.hypot(dx,dy)<4&&!drag.moved)return
  drag.moved=true
  view.angle=drag[2]+dx*.01;view.tilt=drag[3]+dy*.01;draw()
 }
 canvas.onpointerup=e=>{if(drag&&!drag.moved)select(e.offsetX,e.offsetY);drag=null}
 canvas.onpointercancel=()=>{drag=null}
 canvas.onkeydown=e=>{
  const delta={ArrowLeft:[-.12,0],ArrowRight:[.12,0],ArrowDown:[0,.12],ArrowUp:[0,-.12]}[e.key]
  if(!delta)return
  e.preventDefault();view.angle+=delta[0];view.tilt+=delta[1];draw()
 }
}
