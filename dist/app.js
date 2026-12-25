(()=>{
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
function ball(v,r,col,s){let p=project(...v)
if(gl){gl.ball(v,r,col[1]);if(s)objects.push([p[2],()=>txt(s,p[0],p[1],max(11,min(unit*r*.72,19)))]);return}
objects.push([p[2],()=>sphere(p,r,col,s)])}
function link(p,q,col='#a7c2e1',w=.037){if(gl)return gl.line(p,q,col.slice(0,7),w*.68,col.length>7?.48:1);path([project(...p),project(...q)],col,unit*w)}
function cloud(n,x0,sc,phase=0){
if(gl)return gl.cloud(n,x0,sc,phase)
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
if(gl)for(let x of [-D,D])gl.ball([x,0,0],.115,"#ffaf58")
else for(let [x,y] of [P,Q]){halo(x,y,unit*2.04,'#206eff',.65);circle(x,y,unit*.94,null,'#99dfff32')}
cloud(1,-D,sc,phase);cloud(1,D,sc,phase)
if(!gl)for(let [x,y] of [P,Q]){
halo(x,y,.48*unit,'#ff7338');halo(x,y,.26*unit,'#ffbf79')
circle(x,y,.108*unit,'#fff6d9');circle(x,y,.169*unit,null,'#ffcca595')}
let Y=cy+unit*1.86
if(abs(P[0]-Q[0])>15){
for(let [x,y] of [P,Q]){path([[x,y+unit*.27],[x,Y]],'#c4d7f266',1,[3,5]);path([[x,Y-5],[x,Y+5]],'#eef5ff')}
path([[P[0],Y],[Q[0],Y]],'#d6e9ffab')}
txt(fmt(R,1)+' пм',cx,Y+18,15)
txt(params.anti?'σ*₁ₛ':R<115?'σ₁ₛ':'1s  +  1s',cx,cy-unit*2.12,18,'#c9dcff')}
function lobe(v,col){
if(gl)return gl.lobe(v,col)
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
let vs=axes.flatMap(v=>[v,scale(v,-1)]),count=params.count
let r=2.35-.86*smooth(t/2)
if((t>2)&&count===6)for(let v of vs)for(let u of vs)if(hypot(...plus(v,u))>1&&hypot(...plus(v,u))<2)link(scale(v,r),scale(u,r),'#80c5ff66',.012)
ball([0,0,0],.54,cyan,'Mg²⁺')
vs.slice(0,count).forEach((v,i)=>{let q=scale(v,r);if(t>1)link([0,0,0],q,'#99d0ff88');if(t>.1+i*.12)water(q,v,.98)})}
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
let gpu,gl,requested=false
function draw(){
if(!requested){
 requested=true
 import('./practice.js?v=23e9cbb97797').then(m=>{gpu=m.createPractice(scene,clouds,()=>dirty=true);dirty=true}).catch(()=>{scene.dataset.renderer='canvas'})
}
width=scene.clientWidth;height=scene.clientHeight
let d=min(devicePixelRatio,2)
if(scene.width!==Math.round(width*d)||scene.height!==Math.round(height*d)){scene.width=Math.round(width*d);scene.height=Math.round(height*d)}
g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,width,height)
cx=width/2;cy=height*.46;unit=min(width/7.65,height/6.55)
gl=gpu?.begin(width,height,unit,yaw,pitch)?gpu:null
scene.dataset.renderer=gl?'webgl':'canvas'
ca=cos(yaw);sa=sin(yaw);cb=cos(pitch);sb=sin(pitch);objects=[]
for(let [x,y,k] of dust){g.fillStyle='rgba(170,205,255,'+k*.34+')';g.fillRect(x*width,y*height,k*1.5,k*1.5)}
for(let i=0;i<120;i++){
let theta=i*PI/60,r=2.78*unit,l=i%10?3:9
path([[cx+r*cos(theta),cy+r*sin(theta)],[cx+(r+l)*cos(theta),cy+(r+l)*sin(theta)]],i%10?'#9cb4d538':'#a3cfff77')}
circle(cx,cy,2.72*unit,null,'#94baff21')
if(id==='h2')hydrogen()
if(id==='atom'){
if(stage)cloud(stage,0,[0,.82,.285,.136][stage]*params.zoom)
if(gl)gl.ball([0,0,0],.108,'#ffb566');else halo(cx,cy,unit*.56,'#ff7c39');if(!gl)circle(cx,cy,unit*.105,'#ffddbb')
if(!stage)txt('p⁺',cx,cy+.6*unit,19)}
if(id==='hybrid')hybrid()
if(id==='complex')complex()
if(id==='salt')salt()
if(id==='cell'){
 if(!gl)cell()
 else{
 gl.cell(t,params.z,params.c)
 for(let s of [-1,1]){
 let [x,y]=project(s*2,2.14,0)
 txt(s<0?'Zn  −':'Cu  +',x,y,16)
 }
 txt(fmt(voltage(params.z,params.c),3)+' В',cx,cy-2.55*unit,18)
 }
}
if(id==='rate'){
let L=2.2-1.76*smooth(t/3)
let p=[-L,0,0],q=[L,0,0]
if(t>=1.55)link(p,q,'#eabf94',.12*smooth((t-1.55)/1.45))
ball(p,.48,cyan,'A');ball(q,.43,gold,'B')
if(t>1.5&&t<2.5)halo(cx,cy,unit*1.5,'#ff7641',1-2*abs(t-2))
txt(['A  +  B','A  ···  B','[A ··· B]‡','AB'][stage],cx,cy+unit*1.6,20)}
if(gl)gl.draw()
objects.sort((a,b)=>a[0]-b[0]).forEach(o=>o[1]())}


const $=s=>document.getElementById(s),query=s=>document.getElementById("lesson").querySelector(s),fmt=(n,k=2)=>n.toLocaleString('ru-RU',{maximumFractionDigits:k,minimumFractionDigits:k})
let id,topic,t=0,target=0,stage=0,params,auto=false,playing=false,pointer,dirty=true,previous=0,prevStage=-1,sliders=[]
const re=74.14,rs=[240,136,re,35],distance=()=>mix(rs[min(2,Math.floor(t))],rs[min(3,Math.floor(t)+1)],t-min(2,Math.floor(t)))
function setDistance(x){let i=x>=136?0:x>=re?1:2;go(i+(rs[i]-x)/(rs[i]-rs[i+1]),true)}
function scrub(e){
if(id!=='h2')return
let box=$('graph').getBoundingClientRect(),r=35+205*clamp((e.clientX-box.left-9)/(box.width-28))
setDistance(abs(r-re)<1.8?re:r)}
$('graph').onpointerdown=e=>{if(id==='h2'){$('graph').setPointerCapture(e.pointerId);scrub(e)}}
$('graph').onpointermove=e=>{if($('graph').hasPointerCapture(e.pointerId))scrub(e)}
function energy(x){return 4.75*((1-exp(-.0194*(x-re)))**2-1)}
function voltage(z,c){return 1.1-8.31446*298.15/(2*96485.33)*log(z/c)}
function ratio(T){return exp(params.ea*1000/8.31446*(1/298-1/T))}
function profile(x){return x<=2?params.ea*smooth(x/2):mix(params.ea,-20,smooth(x-2))}
function run(v){playing=v;$('play').innerHTML='<svg viewBox="0 0 24 24"><path d="'+(v?'M7 5h3v14H7zM14 5h3v14h-3z':'M8 5l11 7-11 7z')+'"/></svg>';$('play').setAttribute('aria-label',v?'Пауза':'Воспроизвести')}
function go(x,instant=false){run(false);target=max(0,min(x,3));if(instant)t=target;dirty=true}
function resetView(){yaw={h2:-.17,atom:.08,complex:.59,salt:-.26,cell:-.19,hybrid:.46,rate:-.22}[id]||0;pitch={h2:.32,atom:.04,complex:.42,salt:-.35,cell:-.21,hybrid:.35}[id]||0;auto=false;$('lessonSpin').classList.remove('active');dirty=true}
function defaults(){params={anti:false,zoom:1,extra:false,count:6,hide:false,z:1,c:1,T:298,ea:45}}
function init(which){
id=which
const link=chemistry.lessons[id]
$('saltCell').hidden=!link
if(link)$('saltCell').textContent=link.label+' · '+(link.cod?'COD '+link.cod:'CID '+link.cid)+' →'
$('lesson').dataset.scene=id;topic=topics[id];document.title='Orbita · '+topic.title
$('topic').textContent=topic.name+'  /  '+topic.symbol;query('h1').textContent=topic.title
query('h1').style.fontSize=topic.title.length>11?'clamp(30px,3.4vw,64px)':''
$('bar').replaceChildren()
topic.steps.forEach((s,i)=>{let el=document.createElement('button');el.innerHTML='<i></i>'+s;el.style.left=i*100/3+'%';el.onclick=()=>go(i);$('bar').append(el)})
$('scene').setAttribute('aria-label',topic.title);$('scene').style.cursor='grab'
$('lessonSpin').hidden=$('reset').hidden=false;query('aside').style.display='flex'
go(0,true);resetView();defaults();resetControls();window.scrollTo(0,0)}
function range(key,title,low,high,step,show,read=()=>params[key],write=x=>params[key]=x){
let el=document.createElement('label');el.innerHTML='<div class="row">'+title+'<output></output></div><input aria-label="'+title+'" type="range" min="'+low+'" max="'+high+'" step="'+step+'">'
let input=el.querySelector('input');input.oninput=()=>{write(+input.value);dirty=true}
sliders.push(()=>{input.value=read();el.querySelector('output').textContent=show(read())});$('controls').append(el)}
function toggle(key,no,yes){[no,yes].forEach((s,i)=>{let el=document.createElement('button');el.textContent=s;el.classList.toggle('active',params[key]===!!i);el.onclick=()=>{params[key]=!!i;prevStage=-1;controls();dirty=true};$('controls').append(el)})}
function controls(){
$('controls').replaceChildren();sliders=[]
if(id==='h2'){
range('R','Межъядерное расстояние',35,240,.01,x=>fmt(x,2)+' пм',distance,x=>{setDistance(x)})
toggle('anti','Связывающая σ','Разрыхляющая σ*')}
if(id==='atom')range('zoom','Масштаб облака',.6,1.5,.05,x=>fmt(x,2)+' ×')
if(id==='hybrid')toggle('extra','Только гибриды','Все орбитали')
if(id==='complex')range('count','Число лигандов',1,6,1,x=>x,()=>params.count,x=>{params.count=x;go(3,true);prevStage=-1})
if(id==='salt')toggle('hide','С водой','Только ионы')
if(id==='cell'){
range('z','Активность Zn²⁺',-3,0,.01,x=>fmt(10**x,3),()=>Math.log10(params.z),x=>params.z=10**x)
range('c','Активность Cu²⁺',-3,0,.01,x=>fmt(10**x,3),()=>Math.log10(params.c),x=>params.c=10**x)}
if(id==='rate'){
range('T','Температура',250,500,1,x=>x+' К')
range('ea','Энергия активации',15,80,1,x=>x+' кДж/моль')}}
function resetControls(){
controls();prevStage=-1;dirty=true}
function graph(){
let canvas=$('graph'),ctx=canvas.getContext('2d'),W=canvas.clientWidth,H=canvas.clientHeight
canvas.width=W*2;canvas.height=H*2;ctx.scale(2,2)
let xs,xe,ys,ye,f,d,label,name,value
if(id==='h2'){xs=35;xe=240;ys=-5;ye=1.6;f=energy;d=distance();label=['35','74','240 пм'];name=params.anti?'Основное состояние H₂':'Энергия H₂';value=fmt(f(d))+' эВ'}
if(id==='cell'){xs=-3;xe=3;ys=1;ye=1.2;f=x=>voltage(10**x,1);d=Math.log10(params.z/params.c);label=['−3','0','3   lg Q'];name='ЭДС при 298 К';value=fmt(f(d),3)+' В'}
if(id==='rate'){xs=0;xe=3;ys=-25;ye=params.ea+7;f=profile;d=t;label=['A + B','‡','AB'];name='k(T) / k(298 К)';value=ratio(params.T).toPrecision(3).replace('.',',')}
$('metric').textContent=name;query('b').textContent=value
const X=x=>9+(W-28)*(x-xs)/(xe-xs),Y=y=>7+(H-36)*(ye-y)/(ye-ys)
let mark=id==='h2'?re:id==='rate'?2:0
ctx.strokeStyle='#ffffff24';ctx.setLineDash([3,4]);ctx.beginPath();ctx.moveTo(X(mark),3);ctx.lineTo(X(mark),H-24);ctx.moveTo(0,Y(id==='cell'?1.1:0));ctx.lineTo(W,Y(id==='cell'?1.1:0));ctx.stroke();ctx.setLineDash([])
ctx.beginPath()
for(let i=0;i<=256;i++){let x=mix(xs,xe,i/256);ctx.lineTo(X(x),Y(f(x)))}
ctx.strokeStyle='#ff875e';ctx.lineWidth=2;ctx.stroke();ctx.lineTo(X(xe),H-24);ctx.lineTo(X(xs),H-24)
let fill=ctx.createLinearGradient(0,0,0,H);fill.addColorStop(0,'#ff734244');fill.addColorStop(1,'#ff734200');ctx.fillStyle=fill;ctx.fill()
ctx.beginPath();ctx.arc(X(d),Y(f(d)),5,0,PI*2);ctx.fillStyle='white';ctx.fill();ctx.stroke()
ctx.font='12px Arial';ctx.fillStyle='#b2bdd0'
if(id==='rate'){ctx.fillText(params.ea+' кДж/моль',11,Y(params.ea)+4);ctx.fillText('0',10,Y(0)-6)}
if(id==='h2'){ctx.fillText('0',29,Y(0)-5);ctx.fillText('−4,75',X(re)-14,Y(-4.75)-23)}
if(id==='cell')ctx.fillText('1,10 В',11,Y(1.1)+16)
ctx.font='13px Arial';ctx.fillStyle='#bac4d6';label.forEach((s,i)=>{ctx.textAlign=['left','center','right'][i];ctx.fillText(s,[2,X(mark),W-2][i],H-6)})}
function update(){
stage=Math.round(t)
if(stage!==prevStage){
prevStage=stage
let [title,desc]=topic.text[stage]
if(id==='h2'&&stage===2)desc='Минимум энергии соответствует расстоянию 74,14 пм. Два электрона с противоположными спинами занимают связывающую орбиталь.';{
let extra={h2:params.anti?['Узел между ядрами','В σ* функции 1s вычитаются. Поверни модель, чтобы рассмотреть узловую плоскость. Кривая ниже относится к основному состоянию H₂.']:['Найди минимум','Подбери расстояние, при котором энергия минимальна. Сравни форму облаков σ и σ* при том же расстоянии.'],
cell:['Уравнение Нернста','Q = a(Zn²⁺) / a(Cu²⁺). Меняй активности и следи за ЭДС. При Q = 1 она равна стандартной.'],
rate:['Уравнение Аррениуса','Сравни k при выбранной температуре и 298 К. График показывает энергетический профиль в кДж/моль. Нагрев сам по себе не меняет барьер.'],
complex:['Координационная сфера','Добавляй молекулы воды и вращай модель. При заполнении всех шести мест появятся рёбра октаэдра.'],
salt:['Сравни ориентацию','Перейди к гидратам. Скрой воду, найди пару отделившихся ионов и верни воду. Как ориентированы молекулы у каждого иона?']}
$('task').textContent=extra[id]?.[1]||(id==='atom'?'Поверни облако и найди узловые плоскости.':'Сравни направления гибридов и оставшихся p-орбиталей.')
if(id==='h2'&&params.anti){title='Узел между ядрами';desc='Цветом показан знак волновой функции. В узловой плоскости электронная плотность этой орбитали равна нулю.'}
if(id==='complex'&&params.count<6&&stage===3){title='Неполная сфера';desc='Показана часть октаэдра. Это учебная схема заполнения мест, а не расчёт устойчивой геометрии.'}
}
query('h2').textContent=title;$('desc').textContent=desc
Array.from($('bar').children).forEach((el,i)=>el.classList.toggle('on',i===stage))
$('plot').hidden=!['h2','rate','cell'].includes(id)}
const link=chemistry.lessons[id]
if(link){
 const dest=link.cod?'#cod?q='+link.cod:'#db?cid='+link.cid
 const href=dest+'&t='+(id==='h2'?+(t*1000).toFixed(6):Math.round(t*1000))+'&'+link.param+'='+Number(params[link.key])
 if($('saltCell').hash!==href)$('saltCell').href=href
}
$('progress').value=t*1000;$('bar').style.setProperty('--f',t/3*100+'%')
$('caption').textContent=id==='cell'?'Zn  |  Zn²⁺  ‖  Cu²⁺  |  Cu':id==='h2'?'Потяни, чтобы вращать':id==='atom'?['Протон','1s','2pₓ','3dₓᵧ'][stage]:'Вращение мышью или пальцем'
if(id==='h2')$('caption').textContent='Меняй расстояние на графике';sliders.forEach(f=>f());if(!$('plot').hidden)graph();draw()}
const modal=query('dialog'),content=$('content')
function show(title,body=''){content.innerHTML=body;$('modalTitle').textContent=title;modal.showModal()}
$('close').onclick=()=>modal.close()
modal.onclick=e=>{if(e.target===modal)modal.close()}
$('info').onclick=()=>show('О модели','<h2>'+topic.title+'</h2><p>'+topic.info.replaceAll('\n','</p><p>')+'</p>'+(topic.url?'<a target="_blank" rel="noopener" href="'+topic.url+'">'+topic.ref+'</a>':''))
$('mobileQuiz').onclick=$('quiz').onclick=()=>{
let [q,...options]=topic.quiz,why=options.pop(),answer=options.pop()
show('Проверка знаний','<h2>'+q+'</h2>');let result=document.createElement('p')
options.forEach((opt,i)=>{let el=document.createElement('button');el.textContent=opt;el.onclick=()=>{
el.className=i===answer?'good':'bad';result.textContent=i===answer?'Верно. '+why:'Попробуй ещё раз.';if(i===answer)for(let btn of content.querySelectorAll('button'))btn.disabled=true};content.append(el)});content.append(result)}

$('lessonSpin').onclick=()=>{auto=!auto;$('lessonSpin').classList.toggle('active',auto)}
$('reset').onclick=resetView
$('play').onclick=()=>{if(t>=2.999)go(0,true);run(!playing)}
$('progress').oninput=e=>go(e.target.value/1000,true)
scene.onpointerdown=e=>{pointer=e;scene.setPointerCapture(e.pointerId);if(auto)$('lessonSpin').click()}
scene.onpointermove=e=>{if(pointer){yaw+=(e.clientX-pointer.clientX)*.009;pitch-=(e.clientY-pointer.clientY)*.009;pointer=e;dirty=true}}
scene.onlostpointercapture=()=>pointer=null
window.addEventListener('wheel',e=>{if($('lesson').hidden||modal.open||e.ctrlKey||innerWidth<=760||document.body.scrollHeight>innerHeight+2&&!scene.matches(':hover'))return
e.preventDefault();go(target+Math.sign(e.deltaY)*min(.26,abs(e.deltaY)*(e.deltaMode?.06:.0022)))},{passive:false})
onkeydown=e=>{if($('lesson').hidden||modal.open||['INPUT','SELECT'].includes(e.target.tagName))return;if(e.key.startsWith('Arrow')){e.preventDefault();go(Math.round(target)+(['ArrowDown','ArrowRight'].includes(e.key)?1:-1))}}
window.addEventListener('resize',()=>dirty=true)
function tick(now){
requestAnimationFrame(tick)
let dt=min(now-previous,60);previous=now
if(!topic||$('lesson').hidden||modal.open)return
if(auto){yaw+=dt*.00042;dirty=true}
if(playing){t=target=min(3,t+dt*.00015);dirty=true;if(t===3)run(false)}
if(t!==target){t+=(1-Math.exp(-dt/110))*(target-t);if(abs(t-target)<.001)t=target;dirty=true}
if(dirty){dirty=false;update()}}


let logbook={}
try{logbook=JSON.parse(localStorage.getItem('orbita.log')||'{}')||{}}catch{}
for(let k of Object.keys(topics))$('lessonTopic').add(new Option(topics[k].name,k))
$('saltCell').onclick=e=>{
 if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return
 const state=$('saltCell').hash.split('&').slice(1).join('&')
 history.replaceState(history.state,'','#'+id+'?'+state)
}
$('lessonTopic').onchange=()=>location.hash=$('lessonTopic').value
function readings(){
try{localStorage.setItem('orbita.log',JSON.stringify(logbook))}catch{}
$('clearLog').hidden=$('bookTitle').hidden=!logbook[id]?.length
$('readings').replaceChildren(...(logbook[id]||[]).map(x=>{let p=document.createElement('p');p.textContent=x;return p}))}
$('clearLog').onclick=()=>{logbook[id]=[];readings()}
$('record').onclick=()=>{
let line={h2:fmt(distance(),2)+' пм · '+fmt(energy(distance()))+' эВ (осн. состояние) · '+(params.anti?'σ*':'σ'),cell:'a(Zn²⁺) '+fmt(params.z,3)+' · a(Cu²⁺) '+fmt(params.c,3)+' · '+fmt(voltage(params.z,params.c),3)+' В',rate:params.T+' К · '+params.ea+' кДж/моль · k/k₂₉₈ = '+ratio(params.T).toPrecision(3),complex:'Молекул воды в кадре · '+axes.flatMap(v=>[v,v]).slice(0,params.count).filter((_,i)=>t>.1+i*.12).length,atom:topic.steps[stage]+' · масштаб '+fmt(params.zoom)+'×',hybrid:topic.steps[stage]+(params.extra?' · все орбитали':' · гибриды'),salt:topic.steps[stage]+(params.hide?' · только ионы':' · с водой')}[id]
logbook[id]=[line,...(logbook[id]||[])].slice(0,4);readings();dirty=true}
$('restore').onclick=()=>{defaults();resetView();go(0,true);resetControls();readings()}
window.lessonRoute=(k,state)=>{
run(false);if(k!==id)init(k)
if(chemistry.lessons[k]&&state.has('t')){
 const restored=chemistry.read(k,state)
 go(restored.t/1000,true)
 params[chemistry.lessons[k].key]=restored.value
 resetControls()
 $('saltCell').focus({preventScroll:true})
}
$('lesson').classList.add('practice');$('lessonTopic').value=k
$('learn').href='#'+k
readings();dirty=true;prevStage=-1}
requestAnimationFrame(tick)

})()