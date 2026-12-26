(()=>{
window.orbitaArt=art
const atlasLink=document.getElementById('atlas'),menu=document.getElementById('atlasMenu')
if(menu&&atlasLink){
 const group=atlasLink.parentElement
 function toggle(open){
  menu.hidden=!open
  atlasLink.setAttribute('aria-expanded',String(open))
 }
 atlasLink.onclick=e=>{
  if(e.ctrlKey||e.metaKey||e.shiftKey)return
  e.preventDefault();toggle(menu.hidden)
 }
 atlasLink.onkeydown=e=>{
  if(e.key==='ArrowDown'||e.key===' '){
   e.preventDefault();toggle(true);menu.firstElementChild.focus()
  }
 }
 group.addEventListener('keydown',e=>{
  if(e.key==='Escape'){toggle(false);atlasLink.focus()}
 })
 menu.onclick=()=>toggle(false)
 document.addEventListener('pointerdown',e=>{if(!group.contains(e.target))toggle(false)})
 document.addEventListener('focusin',e=>{if(!group.contains(e.target))toggle(false)})
 window.addEventListener('hashchange',()=>toggle(false))
}
if(!document.getElementById('startScreen'))return
const root=document.documentElement,brand=document.getElementById('brand'),tiles=[...document.querySelectorAll('.portal')]
const reduce=matchMedia('(prefers-reduced-motion: reduce)')
let painted=false,animations=[]
function stop(){
 for(const animation of animations)animation.cancel()
 animations=[];root.classList.remove('opening','revealing')
}
function animate(el,frames,options){let a=el.animate(frames,options);animations.push(a);return a}
function enter(intro){
 stop()
 if(!painted){tiles.forEach((tile,i)=>art(tile.querySelector('canvas'),i));painted=true}
 if(reduce.matches)return
 if(intro){
 root.classList.add('revealing')
 const r=brand.getBoundingClientRect(),dy=innerHeight/2-r.top-r.height/2
 const scale=Math.min(4.5,innerWidth*.7/r.width,innerHeight*.36/r.height)
 const pose=s=>'translateY('+dy+'px) scale('+s+')'
 animate(brand,[
 {transform:pose(scale*.8),opacity:0,filter:'blur(4px)',offset:0,easing:'cubic-bezier(.16,.7,.2,1)'},
 {transform:pose(scale),opacity:1,filter:'blur(0px)',offset:.35},
 {transform:pose(scale),opacity:1,offset:.52,easing:'cubic-bezier(.68,0,.17,1)'},
 {transform:'translateY(0) scale(1)',opacity:1,offset:1}],{duration:1580,fill:'backwards'}).onfinish=()=>root.classList.remove('revealing')
 animate(brand.querySelector('svg'),[{transform:'rotate(-40deg)'},{transform:'rotate(0deg)'}],{duration:820,easing:'cubic-bezier(.2,.7,.18,1)'})
 }
 tiles.forEach((tile,i)=>{
 const dx=(i%(innerWidth<=760?2:3))*45+Math.floor(i/(innerWidth<=760?2:3))*93
 animate(tile,[{opacity:0,transform:'translateY(26px) scale(.975)'},{opacity:1,transform:'none'}],{duration:intro?475:260,delay:intro?1150+dx:dx*.29,easing:'cubic-bezier(.2,.75,.2,1)',fill:'backwards'})
 })
}
window.orbitaHome=active=>{
 if(active===root.classList.contains('atHome'))return
 stop();root.classList.toggle('atHome',active)
 if(active){window.scrollTo(0,0);enter(false)}
}
if(root.classList.contains('atHome')){
 try{enter(true)}finally{root.classList.remove('opening')}
}
window.addEventListener('keydown',e=>{if(e.key==='Escape'||e.key==='Tab')stop()})
window.addEventListener('pointerdown',stop,{once:true})
reduce.addEventListener('change',stop)

function art(canvas,type){
 const g=canvas.getContext('2d'),{cos,sin,PI,sqrt}=Math
 g.scale(2,2);g.translate(210,100);g.lineJoin='round';g.lineCap='round'
 let seed=27+type,rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 function gradient(x,y,X,Y,colors){let f=g.createLinearGradient(x,y,X,Y);colors.forEach((v,i)=>f.addColorStop(i/(colors.length-1),v));return f}
 function ellipse(x,y,rx,ry,c,outline,w=1,rot=0){
 g.beginPath();g.ellipse(x,y,rx,ry,rot,0,Math.PI*2)
 if(c){g.fillStyle=c;g.fill()}if(outline){g.lineWidth=w;g.strokeStyle=outline;g.stroke()}}
 const dot=(x,y,r,c)=>ellipse(x,y,r,r,c)
 function glow(x,y,r,c){
 let f=g.createRadialGradient(x,y,0,x,y,r)
 f.addColorStop(0,c+'aa');f.addColorStop(.32,c+'4b');f.addColorStop(1,c+'00')
 dot(x,y,r,f)}
 function path(ps,c,w=1,fill){
 g.beginPath();ps.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y))
 if(fill){g.fillStyle=fill;g.fill()}
 if(c){g.lineWidth=w;g.strokeStyle=c;g.stroke()}}
 function line(a,b,c,w=1){path([a,b],c,w)}
 const colors=['#7fb7ff','#ff985c','#6cffe3','#ff8778','#b69bff','#ffc55c','#6cffe3','#ff8778']
 let tone=colors[type]||colors[type-8]
 for(let i=0;i<175;i++){let x=rand()*330-165,y=rand()*168-84;dot(x,y,rand()*.79,tone+(rand()<.18?'77':'33'))}
 function ball(x,y,r,col){
 let f=g.createRadialGradient(x-r*.39,y-r*.53,.03*r,x,y,r)
 ;['#ffffff',col[0],col[1],col[2],col[3]||col[0]].forEach((v,i)=>f.addColorStop([0,.14,.46,.9,1][i],v))
 dot(x,y,r,f);ellipse(x-.35*r,y-.54*r,r*.21,r*.095,'#ffffff69',null,0,-.33)
 }
 function rod(a,b,w,c=['#44546c','#edf5ff','#8b9caf','#253042']){
 let [x,y]=a,[u,v]=b,z=Math.hypot(u-x,v-y),h=w*(y-v)/z/2,k=w*(u-x)/z/2
 line(a,b,gradient(x-h,y-k,x+h,y+k,c),w)}
 const silver=['#fff','#d9e5f2','#506584'],red=['#ffb9ac','#ef4735','#6e1120'],blue=['#bcdfff','#3379ee','#0b2755'],purple=['#e6d7ff','#9b70f7','#391b75'],carbon=['#acbfdc','#52647f','#111827']
 if(type>=8){
  const ink=['#81c3ff','#ff9c6a','#ff798c','#b69bff','#ffca69','#5ff3d8'][type-8]
  glow(0,0,100,ink)
  const glass=gradient(-40,0,40,0,['#abeaff66','#eaffff09','#85ceff31','#faffff66'])
  const gold=['#fff5b4','#ffaa43','#8d330a'],mint=['#cefff4','#27dbc2','#04586a']
  function tube(x,y,a,c,h){
   g.save();g.translate(x,y);g.rotate(a)
   const shell=[[-20,-64],[-20,44],[-18,53],[-13,59],[-6,63],[6,63],[13,59],[18,53],[20,44],[20,-64]]
   path([[-19,h],...shell.slice(1,-1),[19,h]],null,0,gradient(0,h,0,64,[c+'99',c+'ed','#182749']))
   ellipse(0,h,19,5,c,'#ffffffaa')
   path(shell,'#cdf1ffbc',1.6,glass)
   ellipse(0,-64,23,6,'#739bca55','#d8f6ff',2)
   line([-14,-53],[-14,42],'#fff9',2.4)
   for(let j=0;j<5;j++)line([10,-41+j*16],[18,-41+j*16],'#fff9',1.4)
   for(let j=0;j<12;j++)dot(rand()*23-11,h+6+rand()*(47-h),rand()*2.2,'#fff9')
   g.restore()
  }
  if(type===8){
   // A photon and a pair of atoms
   for(const s of [-1,1])for(let i=0;i<1300;i++){
    const a=rand()*6.28,r=rand()**.7
    dot(48*s+62*r*cos(a),61*r*sin(a),rand()*1.25,ink+'91')
   }
   rod([-48,0],[48,0],10);ball(-48,0,23,silver);ball(48,0,23,silver)
   path(Array.from({length:220},(_,j)=>[j-110,13*sin(j*.16)-j*.41+42]),'#ffcd78',2.5)
  }else if(type===9){
   tube(-65,8,-.25,'#4abde9',-10);tube(65,7,.25,'#ef5d80',-26);tube(0,8,0,'#ff912a',1)
  }else if(type===10){
   for(const s of [-1,1]){
    const p=[-84*s,-12*s],q=[84*s,-12*s]
    line(p,q,'#ffb3af',3);path([[q[0]-14*s,q[1]-11*s],q],'#ffb3af',3)
    ball(-66*s,-49*s,17,s===1?red:blue);ball(-97*s,-49*s,12,silver)
    ball(55*s,-49*s,17,s===1?blue:red);ball(88*s,-49*s,12,silver)
   }
  }else if(type===11){
   const pts=[[-78,-25],[43,-46],[0,-75],[0,75],[-43,46],[78,25]]
   for(const a of pts)for(const b of pts)if(a[0]!==-b[0]||a[1]!==-b[1])line(a,b,'#d7c6ff40')
   pts.forEach(a=>rod([0,0],a,7))
   ball(0,0,28,purple);pts.forEach(a=>ball(...a,14,mint))
  }else if(type===12){
   rod([0,64],[0,-62],9);rod([-48,65],[48,65],10);rod([-91,-34],[91,-58],5)
   for(const s of [-1,1]){
    const x=86*s,y=-46-11*s
    for(const d of [-33,33])line([x,y],[x+d,y+79],'#fff4c9',1.4)
    ellipse(x,y+79,35,9,'#b5762b','#ffdf9a',2)
    if(s===1)ball(x,y+57,21,gold)
    else for(const [a,b] of [[-12,65],[12,65],[0,45]])ball(x+a,y+b,12,silver)
   }
   ball(0,-46,10,gold)
  }else{
   for(const s of [-1,1]){
    const x=85*s
    path([[x,-28],[x,-60],[0,-60]],'#b1d6e8',3)
    path([[x-41,-19],[x-41,56],[x+41,56],[x+41,-19]],'#d2f8ff',2,glass)
    path([[x-40,1],[x-40,55],[x+40,55],[x+40,1]],null,0,s===1?'#1e99e68c':'#48e2be69')
    path([[x,-32],[x,37]],s===1?'#ff9654':'#c3d6ef',15)
   }
   path([[-62,30],[-62,-32],[62,-32],[62,30]],'#a7f9ffbb',10)
   ball(0,-60,18,mint)
   path([[3,-72],[-6,-58],[4,-58],[-2,-48]],'#fff',3)
  }
  return
 }
 if(type===6){
  const curve=Array.from({length:241},(_,j)=>{
   const x=j-120
   return [x,16+43/(1+Math.exp(-x/12))-90*Math.exp(-((x/39)**2))]
  })
  g.setLineDash([4,5])
  for(const [x,y,u] of [[-120,16,92],[0,-55,92],[0,59,120]])line([x,y],[u,y],'#9ed5ef77')
  g.setLineDash([])
  path([...curve,[120,80],[-120,80]],null,0,gradient(0,-65,0,80,['#42d9d560','#42d9d500']))
  g.shadowColor=tone;g.shadowBlur=15;path(curve,tone,3);g.shadowBlur=0
  for(const [x,y] of [curve[0],curve[110],curve[240]])ball(x,y,7,silver)
  line([82,-55],[82,16],'#d3f9ff',2)
  path([[77,-48],[82,-55],[87,-48]],'#d3f9ff',2)
 }
 if(type===7){
  for(const sign of [-1,1]){
   const y=sign*10
   line([-sign*48,-y],[sign*48,-y],'#ffbfb4',3)
   path([[sign*36,-y-10*sign],[sign*48,-y],[sign*36,-y+10*sign]],'#ffbfb4',3)
  }
  for(const x of [-104,104])glow(x,0,70,tone)
  rod([-116,-17],[-93,17],11);ball(-116,-17,24,red);ball(-93,17,24,red)
  ball(97,-40,24,red);ball(111,40,24,red)
 }
 if(type===0){
 // A pair of sampled lobes, with a common nodal plane.
 g.rotate(-.34)
 for(let i of [-1,1]){
 let hue=i<0?'#398bff':'#629eff'
 glow(i*54,0,77,hue)
 for(let n=0;n<5300;n++){
 let u=rand(),v=rand(),z=sqrt(-2*Math.log(u+.00001)),d=Math.abs(z*cos(v*PI*2))*25+rand()*39+8
 let x=i*d,y=z*sin(v*PI*2)*Math.min(24,d*.39)
 g.fillStyle=n%4?'#509bff99':'#c2ecffd9';g.fillRect(x,y,.35+rand(),.45+rand())}
 }
 ellipse(0,0,125,46,null,'#82b9ff5c',.7,.16)
 ellipse(0,0,119,42,null,'#90cbff80',.85,-.14)
 dot(-111,26,2,'#b8efff');dot(120,5,2.4,'#acd9ff')
 glow(0,0,27,'#ff9358');ball(0,0,8,['#fff2d3','#ffa66c','#ad4737'])
 }
 if(type===1){
 // Optical glass and a luminous meniscus.
 let glass=new Path2D('M-23 -77 L-23 -32 Q-23 -25 -28 -18 L-77 56 Q-87 78 -56 82 Q0 90 56 82 Q87 78 77 56 L28 -18 Q23 -25 23 -32 L23 -77 Z')
 g.fillStyle=gradient(-78,0,78,0,['#a4d2ff8a','#a1bdec10','#effaff2f','#7893b016','#fff7dd70']);g.fill(glass)
 g.save();g.clip(glass)
 g.fillStyle=gradient(0,11,0,85,['#ffb443','#ff7125','#c6360d','#ff9951']);g.fillRect(-85,11,170,78)
 glow(0,48,80,'#ffae36')
 ellipse(0,11,48,8,'#ffbf55','#ffe5a2',1.3)
 for(let j=0;j<115;j++){let x=rand()*134-67,y=rand()*66+10,r=.4+rand()**4*3.5;ellipse(x,y,r,r,'#eb6d1829','#fff8b366',.55);dot(x-.32*r,y-.38*r,r*.26,'#fff6bc')}
 path([[-18,-77],[-18,-25],[-68,58]],'#ffffff59',6)
 path([[-12,-76],[-12,-30]],'#e3edff4f',2)
 path([[19,-76],[19,-29],[72,61]],'#fff5e276',2)
 g.restore()
 g.lineWidth=1.6;g.strokeStyle='#e7f2ffbe';g.stroke(glass)
 ellipse(0,-77,27,5,'#253044','#fff4e8',1.7)
 ellipse(0,-76,22,3,'#131c29','#939fac')
 for(let n=0;n<4;n++){let y=-5+n*15,x=34+n*10;line([x-12,y],[x-3,y],'#fff6d7cd',1.5)}
 for(let [x,y,r] of [[-9,-5,4],[8,-24,3],[-3,-47,2],[7,-1,1.6],[-7,-32,1.5]])ellipse(x,y,r,r,'#ff9b5d31','#ffc37b',.8)
 }
 if(type===2){
 const iso=(x,y,z)=>[57*(x-y),21*(x+y)-43*z]
 for(let z of [0,1,2]){
 const pos=(x,y)=>iso(x-1,y-1,z-1)
 const corners=[pos(0,0),pos(2,0),pos(2,2),pos(0,2),pos(0,0)]
 path(corners,'#92ffeaaf',1.2,gradient(-85,0,85,20,['#4dfee64f','#1458699a','#4dffe354']))
 for(let i=1;i<4;i++){line(pos(0,i/2),pos(2,i/2),'#a4ffee66',.65);line(pos(i/2,0),pos(i/2,2),'#a4ffee66',.65)}
 for(let i=0;i<3;i++)for(let j=0;j<3;j++){
 let [x,y]=pos(i,j)
 if(z>0)line([x,y],[x,y+43],'#80ffea40',.9)
 ball(x,y,4.3,['#ddfff8','#47e2c7','#0d645c'])}
 }
 }
 if(type===3){
 const O=[0,-31],L=[-83,34],R=[80,30]
 ellipse(0,0,132,77,null,'#ff9d8b33',.75,-.17)
 g.setLineDash([2,5]);ellipse(0,0,139,84,null,'#ff9d8b44',.65,-.17);g.setLineDash([])
 rod(L,O,15);rod(R,O,17)
 ball(...L,27,silver);ball(...O,45,red);ball(...R,30,silver)
 }
 if(type===4){
 const pts=[[-95,35],[3,-75],[98,33],[-2,78]],mid=[-2,6]
 g.setLineDash([4,5])
 for(let i=0;i<4;i++)for(let j=i+1;j<4;j++)line(pts[i],pts[j],'#c9afff82',1)
 g.setLineDash([])
 for(let i=0;i<3;i++){rod(mid,pts[i],8);ball(...pts[i],16,silver)}
 rod(mid,pts[3],9)
 ball(...mid,29,purple)
 let [x,y]=pts[3]
 ellipse(x,y,18,18,'#312356','#cbaeff',1.2)
 line([x-7,y],[x+7,y],'#efeaff',2);line([x,y-7],[x,y+7],'#efeaff',2)
 let [u,v]=pts[2];ellipse(u,v,24,24,null,'#ceb5ff',1.5)
 for(let a=0;a<6.2;a+=PI/2)dot(u+24*cos(a),v+24*sin(a),2.2,'#faf0ff')
 }
 if(type===5){
 function tile(x,y,a,id,sym,mass,front){
 g.save();g.translate(x,y);g.rotate(a)
 g.beginPath();g.roundRect(-44,-57,88,114,11)
 g.fillStyle=gradient(-42,-54,40,60,front?['#ffd793','#efac4c','#c57933']:['#664e33','#352a25','#121722'])
 g.shadowColor='#03061188';g.shadowBlur=22;g.fill();g.shadowBlur=0;g.strokeStyle=front?'#ffe2a9':'#d9a666ae';g.lineWidth=1.3;g.stroke()
 g.fillStyle=front?'#39200e':'#ffcf8e'
 g.textBaseline='middle';g.textAlign='left';g.font='14px Arial';g.fillText(id,-34,-40)
 g.textAlign='center';g.font='bold 39px Arial';g.fillText(sym,0,1)
 g.font='13px Arial';g.fillText(mass,0,39);g.restore()}
 tile(-77,7,-.19,'26','Fe','55.845',false);tile(77,7,.19,'28','Ni','58.693',false)
 tile(0,-6,0,'27','Co','58.933',true)
 }
}
})()
