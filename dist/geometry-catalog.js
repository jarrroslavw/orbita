// Additional records use the original renderer's textures, camera and timeline.
// Keep the authored lessons separate from quantities measured on a conformer.
const catalogue=(()=>{
 const api=parent.orbitaStructures
 if(!api)return
 const browse=$('#browse'),search=$('#browse input'),select=$('#browse select')
 const anglesMenu=$('#anglePick')
 const center=$('#sitePick'),link=$('#recordLink'),params=new URLSearchParams(location.search)
 const textures=new Map([[8,tex[0]],[7,tex[1]],[6,tex[2]],[1,tex[3]]])
 let limit=100,rows=[],entry,analysis,site,local,centroid,radius,localRadius,stage
 let hits=[],start,zoomFactor=1
 const limits=x=>min(3,max(.55,x))
 function magnify(f){zoomFactor=limits(zoomFactor*f);last=''}
 $('#closer').onclick=()=>magnify(1.22)
 $('#farther').onclick=()=>magnify(1/1.22)
 // Choose a readable initial projection without changing the coordinates.
 function pose(){
  if(!analysis?.fits)return
  const points=Array.from(local,i=>entry.p.atoms[i].slice(1,4))
  let best=-1
  for(let yaw=.07;yaw<PI;yaw+=PI/16)for(let tilt=-1.4;tilt<=1.5;tilt+=.2){
   const screen=points.map(([x,y,z])=>[x*cos(yaw)+z*sin(yaw),(z*cos(yaw)-x*sin(yaw))*sin(tilt)-y*cos(tilt)])
   let gap=Infinity
   screen.forEach(([x,y],i)=>{
    for(let j=0;j<i;j++)gap=min(gap,Math.hypot(x-screen[j][0],y-screen[j][1]))
   })
   // Avoid a square-looking projection of a tetrahedron. Prefer a view
   // where both short and long projected bonds remain visible.
   if(analysis.fits[0].id==='tetra'){
    const lengths=screen.slice(1).map(([x,y])=>Math.hypot(x-screen[0][0],y-screen[0][1]))
    gap*=1+1.05*(1-min(...lengths)/max(...lengths))
   }
   if(gap>best){a=yaw;b=tilt;best=gap}
  }
 }
 reset.addEventListener('click',()=>{magnify(1/zoomFactor);if(m===3)pose()})
 c.addEventListener('pointerdown',e=>{
  if(m===3&&e.isPrimary)start=[e.clientX,e.clientY]
 })
 c.addEventListener('pointermove',e=>{
  if(start&&Math.hypot(e.clientX-start[0],e.clientY-start[1])>5)start=null
 })
 c.addEventListener('pointercancel',()=>start=null)
 c.addEventListener('pointerup',e=>{
  if(m!==3||!start)return
  start=null
  const pt=hits.find(({x,y,r})=>Math.hypot(e.offsetX-x,e.offsetY-y)<=r+3)
  if(pt){
   center.value=pt.i;focus();go(100)
  }
 })
 c.addEventListener('keydown',e=>{
  if(m!==3)return
  const delta={ArrowLeft:[-.13,0],ArrowRight:[.13,0],ArrowUp:[0,.13],ArrowDown:[0,-.13]}[e.key]
  if(!delta)return
  e.preventDefault();e.stopPropagation()
  if(auto)spin.click()
  a+=delta[0];b+=delta[1]
 })
 function controls(active){
  $('#closer').hidden=$('#farther').hidden=!active
  c.setAttribute('aria-label',active?'Выбери атом касанием или в списке. Вращение стрелками или перетаскиванием':'Вращайте молекулу перетаскиванием')
 }
 const num=x=>x.toLocaleString('ru-RU',{maximumFractionDigits:2})+'°'
 const atom=i=>api.sym(entry.p.atoms[i][0])+(i+1)
 function textureFor(z){
  if(!textures.has(z)){
   const rgb=api.palette(z).slice(1).match(/../g).map(x=>parseInt(x,16))
   textures.set(z,texture(rgb))
  }
  return textures.get(z)
 }
 function list(keep){
  const q=api.normal(search.value).toLowerCase()
  const hits=rows.filter(row=>row.key.includes(q))
  if(q)hits.sort((a,b)=>rank(b)-rank(a))
  function rank(row){
   return row.id===q?3:api.normal(row.formula).toLowerCase()===q?2:row.name.toLowerCase()===q?1:0
  }
  const subset=hits.slice(0,limit)
  if(keep&&!subset.includes(keep))subset.unshift(keep)
  const hint=hits.length?'Молекулы · '+hits.length:'Нет совпадений'
  select.replaceChildren(new Option(hint,''),...subset.map(row=>new Option(row.formula+' · '+row.name+' · '+row.id,row.id)))
  ;['H₂O','NH₃','CH₄'].forEach((f,i)=>{
   if(api.normal(f+' '+data[i][0]).toLowerCase().includes(q))select.add(new Option(f+' · '+data[i][0]+' · урок VSEPR','lesson'+i))
  })
  if(hits.length>limit)select.add(new Option('Ещё '+Math.min(hits.length-limit,100)+' записей…','more'))
  if(keep)select.value=keep.id
 }
 function focus(){
  site=+center.value;hits=[];zoomFactor=1
  const p=entry.p,origin=p.atoms[site]
  analysis=api.inspect(p,site)
  const pairs=analysis.fits?.[0].pairs||[]
  anglesMenu.replaceChildren(...pairs.map(({i,j,actual},k)=>new Option(
   [atom(analysis.links[i].i),atom(site),atom(analysis.links[j].i)].join('–')+' · '+num(actual),k)))
  anglesMenu.hidden=pairs.length<2
  local=new Set([site])
  for(const [i,j] of p.bonds){
   if(i===site)local.add(j)
   if(j===site)local.add(i)
  }
  localRadius=max(.5,...Array.from(local,i=>Math.hypot(...[1,2,3].map(k=>p.atoms[i][k]-origin[k]))))
  stage=-1;last=''
 }
 function choose(row,index){
  if(!row)return
  entry=row;m=3;go(0);t=0;reset.click()
  controls(true);document.body.classList.add('catalogue')

  const {atoms,bonds}=row.p
  const n=atoms.map(()=>0)
  for(const [i,j] of bonds){n[i]++;n[j]++}
  const active=n.findIndex(x=>x>=2&&x<=8)
  centroid=[1,2,3].map(k=>atoms.reduce((s,v)=>s+v[k],0)/atoms.length)
  radius=max(.6,...atoms.map(v=>Math.hypot(...centroid.map((x,k)=>v[k+1]-x))))
  center.replaceChildren(...atoms.map((_,i)=>new Option(atom(i)+' · связей '+n[i],i)))
  center.value=Number.isInteger(index)&&atoms[index]?index:max(0,active)
  link.hidden=center.hidden=false
  const draft=row.id==='draft'
  link.href=draft?'./#build':row.id.startsWith('PDB ')?'./#db?ligand='+encodeURIComponent(row.id.slice(4)):'./#db?cid='+row.id
  link.textContent=draft?'Вернуться в конструктор →':'Открыть запись и редактор →'
  timeline(['Модель','Центр','Форма','Углы','Идеал'])
  focus();pose()
 }
 function describe(j){
  if(stage===j)return
  stage=j
  const {p,id,name,formula}=entry,fit=analysis.fits?.[0],neighbors=local.size-1
  $('small').textContent=id==='draft'?'Черновик · 3D':(p.source?'RCSB · ':'PubChem · CID ')+id
  $('h1').textContent=name.length>30?'Структура '+id:name
  $('article').textContent=formula.length<28?formula:''
  $('h2').textContent=['Пространственная модель','Окружение '+atom(site),fit?'Ближайшая форма · '+fit.name:'Форма окружения','Углы при '+atom(site),fit?'Эталон · '+fit.name:'Сравнение'][j]
  const source=id==='draft'?'Координаты редактора':p.source?'Идеализированные координаты RCSB':'Конформер PubChem'
  let text=source+'. Атомов '+p.atoms.length+'. Коснись атома для разбора. Перетаскивай модель для вращения.'
  if(j===1)text=analysis.error&&!analysis.lengths?analysis.error:'Прямых соседей '+neighbors+'. '+(neighbors?Array.from(local).slice(1,9).map((id,i)=>atom(id)+(analysis.lengths?' · '+analysis.lengths[i].toFixed(3).replace('.',',')+' Å':'')).join(', ')+'. ':'')+'По связям записи.'
  if(j===2&&fit){
   const count=analysis.faces.length
   text=neighbors===2?'Два направления задают угол '+num(fit.pairs[0].actual)+'. Многогранника здесь нет.':
    !count?'Направления вырождены. Оболочка не построена.':
    (count===1?'Один плоский контур. ':'Граней '+count+'. ')+
    'Вершины на одной сфере. Рёбра показывают форму, а не связи.'
  }
  if(j>=3&&fit){
   const {i,j:other,actual,reference}=fit.pairs[+anglesMenu.value]
   const delta=actual-reference
   const selected=[atom(analysis.links[i].i),atom(site),atom(analysis.links[other].i)].join('–')
   const length=k=>analysis.lengths[k].toFixed(3).replace('.',',')+' Å'
   text=j===3?selected+' = '+num(actual)+'. Длины связей по порядку '+length(i)+' и '+length(other)+'.':
    'Бирюзовый пунктир — ближайший шаблон. Для пары '+num(actual)+' вместо '+num(reference)+
    ' (Δ '+(delta>=.005?'+':'')+num(Math.abs(delta)<.005?0:delta)+'). Среднеквадратичное отклонение '+num(fit.rms)+'.'
  }
  $('p').textContent=j>=2&&!fit?analysis.error:text
 }
 function draw(j){
  describe(j)
  const {atoms,bonds}=entry.p,mobile=W<=680,zoom=min(1,t/100)
  const origin=atoms[site].slice(1,4)
  const offset=centroid.map((x,i)=>x+(origin[i]-x)*zoom)
  const size=mobile?min(W*.39,(H-450)*.39):min(W*.235,(H-245)*.4)
  const scale=zoomFactor*(1+.1*zoom)*size/((1-zoom)*radius+zoom*localRadius+.43)
  const ca=cos(a),sa=sin(a),cb=cos(b),sb=sin(b)
  function project(v){
   const [x,y,z]=v.map((d,i)=>(d-offset[i])*scale),q=z*ca-x*sa
   return [(x*ca+z*sa),q*sb-y*cb,q*cb+y*sb]
  }
  const pts=atoms.map((v,i)=>[...project(v.slice(1,4)),i])
  const cx=W*(mobile?.5:.68),cy=mobile?(H-265)/2:H*.46
  hits=[]
  g.clearRect(0,0,W,H);g.save()
  g.beginPath()
  if(mobile)g.rect(0,104,W,H-446)
  else g.rect(W*.39,94,W*.61,H-222)
  g.clip();g.translate(cx,cy)
  g.strokeStyle='#9db2d72a';g.lineWidth=1
  g.beginPath();g.arc(0,0,size*1.08,0,PI*2);g.stroke()
  const fit=analysis.fits?.[0],highlight=new Set()
  const [ox,oy]=pts[site]
  const labels=[]
  const fade=max(0,1-abs(t-300)/100)
  const shell=max(0,1-abs(t-200)/100)
  if(shell&&fit&&analysis.faces.length){
   const vertices=analysis.units.map(u=>project(origin.map((v,k)=>v+u[k]*localRadius)))
   const depth=face=>face.reduce((sum,i)=>sum+vertices[i][2],0)/face.length
   const faces=analysis.faces.slice().sort((a,b)=>depth(a)-depth(b))
   const glow=g.createLinearGradient(-size,-size,size,size)
   glow.addColorStop(0,'#8cf7ff');glow.addColorStop(.52,'#4789ff');glow.addColorStop(1,'#c2a2ff')
   for(const face of faces){
    g.beginPath()
    face.forEach((i,k)=>{
     const [x,y]=vertices[i]
     if(k)g.lineTo(x,y);else g.moveTo(x,y)
    })
    g.closePath()
    g.globalAlpha=shell*(depth(face)>0?.28:.13);g.fillStyle=glow;g.fill()
    g.globalAlpha=shell*.8;g.strokeStyle='#92cfff';g.lineWidth=1.6;g.stroke()
   }
   vertices.forEach(([x,y])=>dot(x,y,4,'#baf5ff'))
   g.globalAlpha=1
  }
  if(fade&&fit){
   const pair=fit.pairs[+anglesMenu.value]
   for(const id of [pair.i,pair.j])highlight.add(analysis.links[id].i)
  }
  for(const [i,k] of bonds){
   const near=i===site||k===site
   if(!near&&t>=200)continue
   g.globalAlpha=near?1:max(1-zoom,.13*(2-t/100))
   const [x,y]=pts[i],[X,Y]=pts[k]
   const width=min(22,max(2,scale*.13))
   line(x,y,X,Y,'#7589a9',width)
   if(near&&(highlight.has(i)||highlight.has(k))){
    g.globalAlpha=fade;line(x,y,X,Y,'#ff956e',width);g.globalAlpha=1
   }
   line(x,y,X,Y,'#e1edff7a',width*.38)
  }
  for(const [x,y,z,i] of pts.slice().sort((u,v)=>u[2]-v[2])){
   if(!local.has(i)&&t>=200)continue
   g.globalAlpha=local.has(i)?1:max(1-zoom,.12*(2-t/100))
   const R=max(3,min(size*.34,scale*(atoms[i][0]===1?.23:.37)))*max(.8,min(1.2,1+.08*z/size))
   if(local.has(i)||zoom<.7)hits.unshift({x:x+cx,y:y+cy,r:R,i})
   if(i===site){
    g.beginPath();g.arc(x,y,R+4,0,2*PI);g.strokeStyle='#ff946c';g.lineWidth=1.8;g.stroke()
   }
   g.drawImage(textureFor(atoms[i][0]),x-R,y-R,R*2,R*2)
   if(i===site||zoom>.85&&local.has(i))labels.push([atom(i),x,y,min(17,max(11,R*.65))])
  }
  g.globalAlpha=1
  if((fade||shell&&analysis.links?.length===2)&&fit){
   // Project the actual bond plane. A straight angle admits any perpendicular.
   const pair=fit.pairs[+anglesMenu.value],theta=pair.actual*PI/180
   const unit=i=>origin.map((x,k)=>(atoms[analysis.links[i].i][k+1]-x)/analysis.lengths[i])
   const u=unit(pair.i),v=unit(pair.j)
   let tangent=v.map((x,k)=>x-u[k]*cos(theta))
   if(Math.hypot(...tangent)<1e-7)tangent=abs(u[0])<.9?[0,u[2],-u[1]]:[u[1],-u[0],0]
   const length=Math.hypot(...tangent),r=.59*min(analysis.lengths[pair.i],analysis.lengths[pair.j])
   const arc=x=>project(origin.map((d,k)=>d+r*(u[k]*cos(x)+tangent[k]*sin(x)/length)))
   g.globalAlpha=max(fade,shell);g.beginPath()
   for(let i=0;i<=48;i++){
    const [x,y]=arc(theta*i/48)
    if(i)g.lineTo(x,y);else g.moveTo(x,y)
   }
   g.lineWidth=2.5;g.strokeStyle='#ff956e';g.stroke()
   const [x,y]=arc(theta/2)
   const text=num(pair.actual),font=mobile?14:18
   g.font=font+'px Arial'
   const w=g.measureText(text).width/2+9
   let px=min(size-w,max(-size+w,x*1.4)),py=min(size-14,max(-size+14,y*1.4))
   for(const shift of [0,-30,30,-56,56,-82,82]){
    if(abs(py+shift)>size-10||hits.some(h=>abs(h.x-cx-px)<w+h.r&&abs(h.y-cy-py-shift)<h.r+13))continue
    py+=shift;break
   }
   line(x,y,px,py,'#ff956e',1)
   g.fillStyle='#2f1e1af5';g.beginPath();g.roundRect(px-w,py-13,2*w,26,12);g.fill()
   g.strokeStyle='#ff956e';g.lineWidth=1;g.stroke()
   label(text,px,py,font)
  }
  if(t>300&&fit){
   g.globalAlpha=(t-300)/100
   fit.aligned.forEach((v,i)=>{
    const [x,y]=project(origin.map((n,k)=>n+v[k]*analysis.lengths[i]))
    const start=min(1,(hits.find(h=>h.i===site).r+5)/max(.01,Math.hypot(x-ox,y-oy)))
    g.setLineDash([6,4]);line(ox+(x-ox)*start,oy+(y-oy)*start,x,y,'#68f4d6',2);g.setLineDash([])
    const [dx,dy]=pts[analysis.links[i].i]
    line(x,y,dx,dy,'#ff9971',2)
    const r=hits.find(h=>h.i===analysis.links[i].i)?.r||5
    g.beginPath();g.arc(x,y,r+3,0,2*PI);g.strokeStyle='#68f4d6';g.lineWidth=2;g.stroke()
   })
  }
  for(const args of labels)label(...args)
  g.restore()
 }
 browse.hidden=false
 anglesMenu.onchange=()=>{stage=-1;last='';go(target===400?400:300)}
 center.onchange=()=>{focus();if(target<100)go(100)}
 search.oninput=()=>{limit=100;list()}
 search.onkeydown=e=>{if(e.key==='Enter'&&select.options.length>1){select.selectedIndex=1;select.onchange()}}
 select.onchange=()=>{
  if(select.value.startsWith('lesson')){
   const id=select.value
   catalogue.reset();select.value=id;lesson(+id.slice(-1));return
  }
  if(select.value==='more'){limit+=100;list();return}
  choose(rows.find(row=>row.id===select.value))
 }
 const draft=api.current()
 if(params.has('draft')&&draft)choose(draft,+params.get('atom'))
 api.records().then(records=>{
  rows=records
  if(draft?.p.bonds.length)rows.unshift(draft)
  for(const row of rows)row.key=api.normal([row.name,row.formula,row.id,row.p.IUPACName].join(' ')).toLowerCase()
  const initial=rows.find(row=>row.id===params.get('cid'))
  list(initial||entry)
  if(initial)choose(initial,params.has('atom')?+params.get('atom'):null)
  else if(params.has('cid'))select.options[0].text='Запись недоступна · выбери другую'
 }).catch(()=>select.replaceChildren(new Option('Каталог недоступен','')))
 return {draw,reset(){
  timeline(['Модель','Угол','Пары','Диполь'])
  controls(false);document.body.classList.remove('catalogue');anglesMenu.hidden=link.hidden=center.hidden=true
  select.value='';last=''
 }}
})()
