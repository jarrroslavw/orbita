const scene=document.querySelector('#scene'),g=scene.getContext('2d')
const {sin,cos,sqrt,abs,max,min,PI,exp,log,hypot}=Math
const clamp=x=>min(1,max(0,x)),mix=(a,b,t)=>a+(b-a)*t,smooth=x=>clamp(x)**2*(3-2*clamp(x))
let seed=820,rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)+1)/4294967297
const dust=Array.from({length:1150},()=>[rand(),rand(),rand()])
function sample(n){
let out=[]
while(out.length<30000){
let z=2*rand()-1,theta=rand()*PI*2,x=sqrt(1-z*z)*cos(theta),y=sqrt(1-z*z)*sin(theta)
if(n===2&&rand()>x*x||n===3&&rand()>4*x*x*y*y)continue
let r=0;for(let j=0;j<2*n+1;j++)r-=log(rand())*n/2
out.push([r*x,r*y,r*z,r,rand()])}
return out}
const clouds=[null,sample(1),sample(2),sample(3)]
let yaw=-.3,pitch=.22,unit,cx,cy,ca,sa,cb,sb,objects=[],width,height
function project(x,y,z=0){
let q=z*ca-x*sa
return [cx+(x*ca+z*sa)*unit,cy+(y*cb-q*sb)*unit,(q*cb+y*sb)*unit]}
function path(points,color,line=1,dash=[]){
g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.lineWidth=line;g.strokeStyle=color;g.setLineDash(dash);g.stroke();g.setLineDash([])}
function circle(x,y,r,fill,stroke){g.beginPath();g.arc(x,y,r,0,2*PI);if(fill){g.fillStyle=fill;g.fill()}if(stroke){g.strokeStyle=stroke;g.lineWidth=1;g.stroke()}}
function halo(x,y,r,col,f=1){
let grad=g.createRadialGradient(x,y,0,x,y,r)
grad.addColorStop(0,col+'f0');grad.addColorStop(.25,col+'67');grad.addColorStop(.58,col+'22');grad.addColorStop(1,col+'00')
g.save();g.globalAlpha*=f;circle(x,y,r,grad);g.restore()}
function txt(str,x,y,size=15,color='#e1eaff'){
g.save();g.font='500 '+size+'px Arial';g.textAlign='center';g.textBaseline='middle';g.shadowColor='#020819';g.shadowBlur=5;g.fillStyle=color;g.fillText(str,x,y);g.restore()}
function sphere([x,y,z],r,col,s=''){
r*=unit*(1+.045*z/unit)
let grad=g.createRadialGradient(x-r*.33,y-r*.46,0,x,y,r)
;['#ffffff',col[0],col[1],col[2],col[3]||col[0]].forEach((c,i)=>grad.addColorStop([0,.22,.56,.92,1][i],c))
circle(x,y,r,grad);if(s)txt(s,x,y,max(12,min(r*.72,23)))}
const cyan=['#a8edff','#378ce9','#0c244e'],red=['#ffab89','#e94930','#530e21'],light=['#ffffff','#e1eaff','#606a82'],green=['#a4ffbf','#30ac73','#15472f'],purple=['#d2b1ff','#8c65e5','#321465'],gold=['#fff3b0','#ed8e35','#753010']
const plus=(v,u)=>v.map((x,i)=>x+u[i]),scale=(v,k)=>v.map(x=>x*k)
function ball(v,r,col,s){let p=project(...v);objects.push([p[2],()=>sphere(p,r,col,s)])}
function link(p,q,col='#a7c2e1',w=.037){path([project(...p),project(...q)],col,unit*w)}
function cloud(n,x0,sc,phase=0){
let points=clouds[n],f=width<540?1.1:1.38,R=distance()/52.9177,sgn=x0<0?1:-1
let a=ca*sc*unit,b=sa*sc*unit,c=cb*sc*unit,d=sb*sc*unit,X=cx+x0*ca*unit,Y=cy+x0*sa*sb*unit
g.globalCompositeOperation='lighter'
let color=''
for(let i=0;i<points.length;i++){
let [x,y,z,r,k]=points[i],positive=n===1||n===2&&x>0||n===3&&x*y>0,alpha=.48
if(phase){
let other=sqrt(r*r+R*R-2*sgn*x*R),ratio=exp(-abs(other-r))
alpha=.35*(1+phase*2*ratio/(1+ratio*ratio))/(1+phase*exp(-R)*(1+R+R*R/3))
positive=phase>0||x+x0/sc<0
}
let px=X+a*x+b*z,py=Y+c*y-d*(z*ca-x*sa)
let col=positive?(k>.86?'#a3eaff':'#418eff'):'#ff9147'
if(col!==color)g.fillStyle=color=col
g.globalAlpha=clamp(alpha*(.25+.85*k))*clamp((4-abs(px-cx)/unit)*2)
let sz=f*(.35+k*k);g.fillRect(px,py,sz,sz)
}
g.globalAlpha=1;g.globalCompositeOperation='source-over'}
function hydrogen(){
let R=distance(),sc=.94,D=R/52.9177*sc/2,P=project(-D,0),Q=project(D,0),phase=params.anti?-1:1
for(let [x,y] of [P,Q]){halo(x,y,unit*2.04,'#206eff',.65);circle(x,y,unit*.94,null,'#99dfff32')}
cloud(1,-D,sc,phase);cloud(1,D,sc,phase)
for(let [x,y] of [P,Q]){
halo(x,y,.48*unit,'#ff7338');halo(x,y,.26*unit,'#ffbf79')
circle(x,y,.108*unit,'#fff6d9');circle(x,y,.169*unit,null,'#ffcca595')}
let Y=cy+unit*1.86
if(abs(P[0]-Q[0])>15){
for(let [x,y] of [P,Q]){path([[x,y+unit*.27],[x,Y]],'#c4d7f266',1,[3,5]);path([[x,Y-5],[x,Y+5]],'#eef5ff')}
path([[P[0],Y],[Q[0],Y]],'#d6e9ffab')}
txt(fmt(R,1)+' пм',cx,Y+18,15)
txt(params.anti?'σ*₁ₛ':R<115?'σ₁ₛ':'1s  +  1s',cx,cy-unit*2.12,18,'#c9dcff')}
function lobe(v,col){
let [x,y]=project(...v),dx=x-cx,dy=y-cy,L=hypot(dx,dy)
g.save();g.translate(cx,cy);g.rotate(Math.atan2(dy,dx));g.translate(L*.55,0);g.scale(max(.67*unit,L*.55),.62*unit)
let grad=g.createRadialGradient(-.2,-.4,0,0,0,1)
grad.addColorStop(0,'#e5f8ffac');grad.addColorStop(.45,col+'a0');grad.addColorStop(.94,col+'40');grad.addColorStop(1,col+'db');circle(0,0,1,grad);g.restore()}
const axes=[[1,0,0],[0,1,0],[0,0,1]]
function hybrid(){
let vs=[[],[[1,0,0],[-1,0,0]],Array.from({length:3},(_,i)=>[cos(i*2*PI/3),sin(i*2*PI/3),0]),[[1,1,1],[-1,1,-1],[-1,-1,1],[1,-1,-1]].map(v=>scale(v,1/sqrt(3)))][stage]
if(!stage||params.extra)for(let v of axes.slice(stage))for(let k of [-1,1])lobe(scale(v,k*2),k>0?'#ffa05e':'#9173ff')
if(!stage)halo(cx,cy,unit*1.1,'#56ccff')
for(let v of vs)lobe(scale(v,2.6),'#449bff')
ball([0,0,0],.21,light);txt(['2s  +  3 × 2p','180°','120°','109,47°'][stage],cx,cy+unit*2.31)}
function water(v,dir,sz=1){
let u=abs(dir[0])>.8?[0,1,0]:[1,0,0]
ball(v,.23*sz,red)
for(let i of [-1,1]){
let q=plus(v,scale(plus(scale(dir,.612),scale(u,.791*i)),sz*.39))
link(v,q);ball(q,.148*sz,light)}}
function complex(){
let vs=axes.flatMap(v=>[v,scale(v,-1)]),count=labMode?params.count:6
let r=labMode?1.49:2.35-.86*smooth(t/2)
if((t>2||labMode)&&count===6)for(let v of vs)for(let u of vs)if(hypot(...plus(v,u))>1&&hypot(...plus(v,u))<2)link(scale(v,r),scale(u,r),'#80c5ff66',.012)
ball([0,0,0],.54,cyan,'Mg²⁺')
vs.slice(0,count).forEach((v,i)=>{let q=scale(v,r);if(t>1||labMode)link([0,0,0],q,'#99d0ff88');if(labMode||t>.1+i*.12)water(q,v,.98)})}
function salt(){
let k=smooth((t-1)/1.65)
for(let i=0;i<4;i++)for(let j=0;j<2;j++)for(let z=0;z<2;z++){
let na=(i+j+z)%2===0,v=[(i-1.5)*.87,j*.87+.35,(z-.5)*.87]
if(j===0&&z===1&&(i===1||i===2)){
let dir=i===1?-1:1;v=plus(v,[dir*k*1.06,-1.45*k,.24*k])
if(t>.1)for(let a of [-1,0,1]){
let n=[sin(a*1.24),-cos(a*1.24),0]
let p=plus(v,scale(n,.87+.8*(1-smooth(t))))
if(!params.hide)water(p,scale(n,na?1:-1),.78)}
}
ball(v,na?.33:.47,na?purple:green,na?'Na⁺':'Cl⁻')}}
function cell(){
g.save();g.translate(cx,cy);g.scale(unit,unit)
path([[-2,-.7],[-2,-1.86],[2,-1.86],[2,-.7]],'#98a9bf',.044)
for(let i of [-1,1]){
let x=i*2
g.fillStyle=i<0?'#669ccd44':'#148df277';g.fillRect(x-1.26,-.29,2.52,2.15)
path([[x-1.26,-.83],[x-1.26,1.86],[x+1.26,1.86],[x+1.26,-.83]],'#b3cee8',.035)
let grad=g.createLinearGradient(x-.26,0,x+.26,0);grad.addColorStop(0,i<0?'#8a9bb1':'#b5502b');grad.addColorStop(.54,i<0?'#e0eaff':'#ffc493');grad.addColorStop(1,i<0?'#617388':'#943512')
g.fillStyle=grad;g.fillRect(x-.26,-1.28,.52,2.62)
txt(i<0?'Zn  −':'Cu  +',x,2.22,.27)
for(let j=0;j<4;j++){let xx=x+(.63+j%2*.2)*(j%2?1:-1),yy=.32+j*.38
if(j===0){if(i<0&&t<.5||i>0&&t>2.5)continue;xx=x+i*(i<0?mix(.23,.8,smooth(t)):mix(.8,.23,smooth(t-2)))}
circle(xx,yy,.18,i<0?'#7488a6':'#137fe1');txt(i<0?'Zn²⁺':'Cu²⁺',xx,yy,.15)}
}
let pts=[[-1.18,.28],[-1.18,-.91],[1.18,-.91],[1.18,.28]]
path(pts,'#c7dcec99',.28);path(pts,'#223854',.21)
for(let i of [-1,1]){let f=smooth(t-1);txt(i<0?'−':'+',i*min(1.18,.32+f*1.9),-.91+max(0,1.9*f-.86),.24)}
if(t>=.6&&t<2.5)for(let i of [0,1]){let x=-2+4*smooth((t-.65-i*.22)/1.57);circle(x,-1.86,.085,'#ffac64');txt('e⁻',x,-2.13,.22,'#ffb577')}
if(t>2.5)circle(2.23,.32,.19,'#e98139')
g.restore()}
function draw(){
width=scene.clientWidth;height=scene.clientHeight
let d=min(devicePixelRatio,2)
if(scene.width!==Math.round(width*d)||scene.height!==Math.round(height*d)){scene.width=Math.round(width*d);scene.height=Math.round(height*d)}
g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,width,height)
cx=width/2;cy=height*.46;unit=min(width/7.65,height/6.55)
ca=cos(yaw);sa=sin(yaw);cb=cos(pitch);sb=sin(pitch);objects=[]
for(let [x,y,k] of dust){g.fillStyle='rgba(170,205,255,'+k*.34+')';g.fillRect(x*width,y*height,k*1.5,k*1.5)}
for(let i=0;i<120;i++){
let theta=i*PI/60,r=2.78*unit,l=i%10?3:9
path([[cx+r*cos(theta),cy+r*sin(theta)],[cx+(r+l)*cos(theta),cy+(r+l)*sin(theta)]],i%10?'#9cb4d538':'#a3cfff77')}
circle(cx,cy,2.72*unit,null,'#94baff21')
if(id==='h2')hydrogen()
if(id==='atom'){
if(stage)cloud(stage,0,[0,.82,.285,.136][stage]*params.zoom)
halo(cx,cy,unit*.56,'#ff7c39');circle(cx,cy,unit*.105,'#ffddbb')
if(!stage)txt('p⁺',cx,cy+.6*unit,19)}
if(id==='hybrid')hybrid()
if(id==='complex')complex()
if(id==='salt')salt()
if(id==='cell')cell()
if(id==='rate'){
let L=2.2-1.76*smooth(t/3)
let p=[-L,0,0],q=[L,0,0]
if(t>=1.55)link(p,q,'#eabf94',.12*smooth((t-1.55)/1.45))
ball(p,.48,cyan,'A');ball(q,.43,gold,'B')
if(t>1.5&&t<2.5)halo(cx,cy,unit*1.5,'#ff7641',1-2*abs(t-2))
txt(['A  +  B','A  ···  B','[A ··· B]‡','AB'][stage],cx,cy+unit*1.6,20)}
objects.sort((a,b)=>a[0]-b[0]).forEach(o=>o[1]())}
