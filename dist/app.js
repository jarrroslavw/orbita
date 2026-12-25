const $=s=>document.getElementById(s),query=s=>document.querySelector(s),fmt=(n,k=2)=>n.toLocaleString('ru-RU',{maximumFractionDigits:k,minimumFractionDigits:k})
let id,topic,t=0,target=0,stage=0,params,labMode=false,auto=false,playing=false,pointer,dirty=true,previous=0,prevStage=-1,sliders=[]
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
function resetView(){yaw={h2:-.17,atom:.08,complex:.59,salt:-.26,hybrid:.46,rate:-.22}[id]||0;pitch={h2:.32,atom:.04,complex:.42,salt:-.35,hybrid:.35}[id]||0;auto=false;$('spin').classList.remove('active');dirty=true}
function defaults(){params={anti:false,zoom:1,extra:false,count:6,hide:false,z:1,c:1,T:298,ea:45}}
function init(){
id=Object.hasOwn(topics,location.hash.slice(1))?location.hash.slice(1):'h2'
document.body.dataset.scene=id;topic=topics[id];document.title='Orbita · '+topic.title
$('topic').textContent=topic.name+'  /  '+topic.symbol;query('h1').textContent=topic.title
query('h1').style.fontSize=topic.title.length>11?'clamp(30px,3.4vw,64px)':''
$('bar').replaceChildren()
topic.steps.forEach((s,i)=>{let el=document.createElement('button');el.innerHTML='<i></i>'+s;el.style.left=i*100/3+'%';el.onclick=()=>go(i);$('bar').append(el)})
$('scene').setAttribute('aria-label',topic.title);$('scene').style.cursor=id==='cell'?'default':'grab'
$('spin').hidden=$('reset').hidden=id==='cell';query('aside').style.display=id==='cell'?'none':'flex'
go(0,true);resetView();defaults();mode(labMode);window.scrollTo(0,0)}
function range(key,title,low,high,step,show,read=()=>params[key],write=x=>params[key]=x){
let el=document.createElement('label');el.innerHTML='<div class="row">'+title+'<output></output></div><input aria-label="'+title+'" type="range" min="'+low+'" max="'+high+'" step="'+step+'">'
let input=el.querySelector('input');input.oninput=()=>{write(+input.value);dirty=true}
sliders.push(()=>{input.value=read();el.querySelector('output').textContent=show(read())});$('controls').append(el)}
function toggle(key,no,yes){[no,yes].forEach((s,i)=>{let el=document.createElement('button');el.textContent=s;el.classList.toggle('active',params[key]===!!i);el.onclick=()=>{params[key]=!!i;prevStage=-1;controls();dirty=true};$('controls').append(el)})}
function controls(){
$('controls').replaceChildren();sliders=[]
if(!labMode)return
if(id==='h2'){
range('R','Межъядерное расстояние',35,240,.01,x=>fmt(x,2)+' пм',distance,x=>{setDistance(x)})
toggle('anti','Связывающая σ','Разрыхляющая σ*')}
if(id==='atom')range('zoom','Масштаб облака',.6,1.5,.05,x=>fmt(x,2)+' ×')
if(id==='hybrid')toggle('extra','Только гибриды','Все орбитали')
if(id==='complex')range('count','Число лигандов',1,6,1,x=>x)
if(id==='salt')toggle('hide','С водой','Только ионы')
if(id==='cell'){
range('z','Активность Zn²⁺',-3,0,.01,x=>fmt(10**x,3),()=>Math.log10(params.z),x=>params.z=10**x)
range('c','Активность Cu²⁺',-3,0,.01,x=>fmt(10**x,3),()=>Math.log10(params.c),x=>params.c=10**x)}
if(id==='rate'){
range('T','Температура',250,500,1,x=>x+' К')
range('ea','Энергия активации',15,80,1,x=>x+' кДж/моль')}}
function mode(v){
labMode=v;$('learn').classList.toggle('active',!v);$('lab').classList.toggle('active',v)
if(!v)defaults()
if(v&&id==='complex')go(3,true)
if(v&&['atom','hybrid'].includes(id)&&t<.5)go(1,true)
controls();prevStage=-1;dirty=true}
function graph(){
let canvas=$('graph'),ctx=canvas.getContext('2d'),W=canvas.clientWidth,H=canvas.clientHeight
canvas.width=W*2;canvas.height=H*2;ctx.scale(2,2)
let xs,xe,ys,ye,f,d,label,name,value
if(id==='h2'){xs=35;xe=240;ys=-5;ye=1.6;f=energy;d=distance();label=['35','74','240 пм'];name='Энергия H₂';value=fmt(f(d))+' эВ'}
if(id==='cell'){xs=-3;xe=3;ys=1;ye=1.2;f=x=>voltage(10**x,1);d=Math.log10(params.z/params.c);label=['−3','0','3   lg Q'];name='ЭДС при 298 К';value=fmt(f(d),3)+' В'}
if(id==='rate'){xs=0;xe=3;ys=-25;ye=params.ea+7;f=profile;d=t;label=['A + B','‡','AB'];name=labMode?'k(T) / k(298 К)':'Энергия';value=labMode?ratio(params.T).toPrecision(3).replace('.',','):fmt(f(d),1)+' кДж/моль'}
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
if(id==='h2'&&stage===2)desc='Минимум энергии соответствует расстоянию 74,14 пм. Два электрона с противоположными спинами занимают связывающую орбиталь.';if(labMode){
let extra={h2:params.anti?['Узел между ядрами','В σ* функции 1s вычитаются. Поверни модель, чтобы рассмотреть узловую плоскость. Кривая ниже относится к основному состоянию H₂.']:['Найди минимум','Подбери расстояние, при котором энергия минимальна. Сравни форму облаков σ и σ* при том же расстоянии.'],
cell:['Уравнение Нернста','Q = a(Zn²⁺) / a(Cu²⁺). Меняй активности и следи за ЭДС. При Q = 1 она равна стандартной.'],
rate:['Уравнение Аррениуса','Сравни k при выбранной температуре и 298 К. График показывает энергетический профиль в кДж/моль. Нагрев сам по себе не меняет барьер.'],
complex:['Координационная сфера','Добавляй молекулы воды и вращай модель. При заполнении всех шести мест появятся рёбра октаэдра.'],
salt:['Сравни ориентацию','Перейди к гидратам. Скрой воду, найди пару отделившихся ионов и верни воду. Как ориентированы молекулы у каждого иона?']}
if(extra[id])[title,desc]=extra[id]}
query('h2').textContent=title;$('desc').textContent=desc
Array.from($('bar').children).forEach((el,i)=>el.classList.toggle('on',i===stage))
$('plot').hidden=!['h2','rate','cell'].includes(id)}
$('progress').value=t*1000;$('bar').style.setProperty('--f',t/3*100+'%')
$('caption').textContent=id==='cell'?'Zn  |  Zn²⁺  ‖  Cu²⁺  |  Cu':id==='h2'?'Потяни, чтобы вращать':id==='atom'?['Протон','1s','2pₓ','3dₓᵧ'][stage]:'Вращение мышью или пальцем'
if(id==='h2')$('caption').textContent=labMode?'Меняй расстояние на графике':'Потяни, чтобы вращать';sliders.forEach(f=>f());if(!$('plot').hidden)graph();draw()}
const modal=query('dialog'),content=$('content')
function show(title,body=''){content.innerHTML=body;$('title').textContent=title;modal.showModal()}
$('close').onclick=()=>modal.close()
modal.onclick=e=>{if(e.target===modal)modal.close()}
$('atlas').onclick=()=>{
show('Атлас химии')
for(let [k,v] of Object.entries({...topics,geometry:{name:'Геометрия молекул',symbol:'H₂O · NH₃ · CH₄'}})){
let el=document.createElement('a');el.href=k==='geometry'?'geometry.html':'#'+k;el.className=k===id?'chosen':'';el.innerHTML=v.name+'<em>'+v.symbol+'</em>';el.onclick=()=>modal.close();content.append(el)}}
$('info').onclick=()=>show('О модели','<h2>'+topic.title+'</h2><p>'+topic.info.replaceAll('\n','</p><p>')+'</p>'+(topic.url?'<a target="_blank" rel="noopener" href="'+topic.url+'">'+topic.ref+'</a>':''))
$('mobileQuiz').onclick=$('quiz').onclick=()=>{
let [q,...options]=topic.quiz,why=options.pop(),answer=options.pop()
show('Проверка знаний','<h2>'+q+'</h2>');let result=document.createElement('p')
options.forEach((opt,i)=>{let el=document.createElement('button');el.textContent=opt;el.onclick=()=>{
el.className=i===answer?'good':'bad';result.textContent=i===answer?'Верно. '+why:'Попробуй ещё раз.';if(i===answer)for(let btn of content.querySelectorAll('button'))btn.disabled=true};content.append(el)});content.append(result)}
$('learn').onclick=()=>mode(false);$('lab').onclick=()=>mode(true)
$('spin').onclick=()=>{auto=!auto;$('spin').classList.toggle('active',auto)}
$('reset').onclick=resetView
$('play').onclick=()=>{if(t>=2.999)go(0,true);run(!playing)}
$('progress').oninput=e=>go(e.target.value/1000,true)
scene.onpointerdown=e=>{if(id==='cell')return;pointer=e;scene.setPointerCapture(e.pointerId);if(auto)$('spin').click()}
scene.onpointermove=e=>{if(pointer){yaw+=(e.clientX-pointer.clientX)*.009;pitch-=(e.clientY-pointer.clientY)*.009;pointer=e;dirty=true}}
scene.onlostpointercapture=()=>pointer=null
window.addEventListener('wheel',e=>{if(modal.open||e.ctrlKey||innerWidth<=760||document.body.scrollHeight>innerHeight+2&&!scene.matches(':hover'))return
e.preventDefault();go(target+Math.sign(e.deltaY)*min(.26,abs(e.deltaY)*(e.deltaMode?.06:.0022)))},{passive:false})
onkeydown=e=>{if(modal.open||e.target.tagName==='INPUT')return;if(e.key.startsWith('Arrow')){e.preventDefault();go(Math.round(target)+(['ArrowDown','ArrowRight'].includes(e.key)?1:-1))}}
onresize=()=>dirty=true;onhashchange=init
function tick(now){
requestAnimationFrame(tick)
let dt=min(now-previous,60);previous=now
if(modal.open)return
if(auto){yaw+=dt*.00042;dirty=true}
if(playing){t=target=min(3,t+dt*.00015);dirty=true;if(t===3)run(false)}
if(t!==target){t+=(1-Math.exp(-dt/110))*(target-t);if(abs(t-target)<.001)t=target;dirty=true}
if(dirty){dirty=false;update()}}
init();requestAnimationFrame(tick)
