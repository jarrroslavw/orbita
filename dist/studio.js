;(()=>{
 const {levels,harmonics,directions,geometries,environment}=localShapes
 const dialog=el('div'),head=el('div'),title=el('b'),close=el('button','← Назад')
 const grid=el('div'),scene=el('div'),canvas=el('canvas'),panel=el('div')
 const hint=el('div','Вращение мышью, пальцем или стрелками')
 dialog.id='studio';dialog.setAttribute('aria-labelledby','studioTitle');title.id='studioTitle'
 head.className='studioHead';grid.className='studioGrid';panel.className='studioPanel'
 scene.className='studioScene';hint.className='studioHint';canvas.tabIndex=0
 canvas.setAttribute('aria-label','Объёмная модель. Вращайте стрелками.')
 head.append(title,close);scene.append(canvas,hint);grid.append(scene,panel)
 dialog.append(head,grid);dialog.hidden=true;document.body.append(dialog)
 let trigger
 function leave(restore=true){
  if(dialog.hidden)return
  dialog.hidden=true
  document.body.classList.remove('inStudio')
  $('work').classList.remove('studying')
  document.body.append(dialog)
  invalidate()
  if(restore)trigger?.focus()
 }
 window.leaveStudio=()=>leave(false)
 close.onclick=()=>leave()
 window.addEventListener('hashchange',()=>leave(false))
 window.addEventListener('keydown',e=>{if(e.key==='Escape'&&!dialog.hidden)leave()})
 dialog.onkeydown=e=>{if(e.key==='Escape')leave();e.stopPropagation()}
 dialog.onwheel=e=>e.stopPropagation()
 const ctx=canvas.getContext('2d')
 let yaw=.48,pitch=-.34,drag,points=[],sites=[],center='',source,k,z,view
 let shape='4-0',hybrid=4,poly='6',level,orbital
 const times=(v,r)=>v.map(x=>x*r)
 const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0)
 const label=i=>sym(source.atoms[i][0])+(i+1)
 function project([x,y,z]){
  const v=z*Math.cos(yaw)-x*Math.sin(yaw)
  return [x*Math.cos(yaw)+z*Math.sin(yaw),v*Math.sin(pitch)-y*Math.cos(pitch),v*Math.cos(pitch)+y*Math.sin(pitch)]
 }
 function draw(){
  if(dialog.hidden)return
  const w=canvas.clientWidth,h=canvas.clientHeight,d=Math.min(devicePixelRatio,2)
  canvas.width=w*d;canvas.height=h*d
  ctx.setTransform(d,0,0,d,w*d/2,h*d*.47)
  const r=Math.min(w,h)*.36
  ctx.strokeStyle='#6689b92a';ctx.beginPath();ctx.arc(0,0,r,0,2*Math.PI);ctx.stroke()
  const atoms=[...sites,{v:[0,0,0],name:center,color:'#ff9c68'}].map(a=>({...a,p:project(a.v)}))
  for(const {p:[x,y],pair} of atoms){
   ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(r*x,r*y)
   ctx.lineWidth=pair?1:4;ctx.strokeStyle=pair?'#bba7ff':'#9ab4d288';ctx.stroke()
  }
  function clouds(front){
   for(const {v,color} of points){
    const [x,y,z]=project(v)
    if((z>0)!==front)continue
    ctx.fillStyle=color;ctx.fillRect(x*r,y*r,1.6,1.6)
   }
  }
  clouds(false)
  for(const {p:[x,y,depth],color,name,pair} of atoms.sort((a,b)=>a.p[2]-b.p[2])){
   const a=x*r,b=y*r,size=Math.max(11,r*(pair?.105:.145))*(1+.13*depth)
   const g=ctx.createRadialGradient(a-size*.32,b-size*.5,0,a,b,size)
   g.addColorStop(0,'#fff');g.addColorStop(.36,color);g.addColorStop(1,'#253044')
   ctx.fillStyle=g;ctx.beginPath();ctx.arc(a,b,size,0,2*Math.PI);ctx.fill()
   ctx.font='bold 13px system-ui';ctx.textAlign='center';ctx.fillStyle='#fff'
   ctx.lineWidth=3;ctx.strokeStyle='#08121f';ctx.strokeText(name,a,b+4);ctx.fillText(name,a,b+4)
  }
  clouds(true)
 }
 new ResizeObserver(draw).observe(scene)
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=e}
 canvas.onpointermove=e=>{
  if(!drag)return
  yaw+=(e.clientX-drag.clientX)*.012;pitch+=(e.clientY-drag.clientY)*.012;drag=e;draw()
 }
 canvas.onlostpointercapture=()=>drag=null
 canvas.onkeydown=e=>{
  if(!e.key.startsWith('Arrow'))return
  e.preventDefault();yaw+=.14*((e.key==='ArrowRight')-(e.key==='ArrowLeft'))
  pitch+=.14*((e.key==='ArrowDown')-(e.key==='ArrowUp'));draw()
 }
 // Fibonacci sampling of the angular surface. Colour encodes sign, not charge.
 function cloud(fn,scale=1){
  const samples=[]
  let max=0
  for(let i=0;i<9500;i++){
   const z=1-2*(i+.5)/9500,r=Math.sqrt(1-z*z),t=i*2.399963229728653
   const v=[r*Math.cos(t),r*Math.sin(t),z],value=fn(...v)
   max=Math.max(max,Math.abs(value));samples.push([v,value])
  }
  for(const [v,a] of samples)if(Math.abs(a)>.09*max)
   points.push({v:times(v,scale*Math.abs(a)/max),color:a>0?'#6edbff93':'#c5a2ff9c'})
 }
 function field(id,text,options,value,set){
  const wrap=el('label',text),select=el('select');select.id=id
  for(const [key,name] of options)select.add(new Option(name,key))
  select.value=value
  select.onchange=()=>{set(select.value);render();$(id)?.focus({preventScroll:true})}
  wrap.append(select);panel.append(wrap)
 }
 function explain(name,data,desc){
  const line=el('p',data);line.className='studioData'
  panel.append(el('strong',name),line,el('p',desc))
 }
 function atom(){
  field('studioElement','Нейтральный атом',elements.map(([n,s])=>[n,n+' · '+s+' · '+names[n-1]]),z,v=>{z=+v;level=null})
  const all=levels(elements,z)
  level??=all.length-1
  field('studioLevel','Занятые подуровни',all.map(({n,l,count},i)=>[i,n+l+' · '+count+' e⁻']),level,v=>level=+v)
  const {n,l,count}=all[level],basis=harmonics[l]
  if(!Object.hasOwn(basis,orbital))orbital=Object.keys(basis)[0]
  field('studioOrbital','Угловая функция',Object.keys(basis).map(s=>[s,s]),orbital,v=>orbital=v)
  cloud(basis[orbital]);center=sym(z)
  const config=E(z)[5]
  explain(names[z-1]+' · '+n+l,config.replace(/\s*\(.*\)/,'')+' · '+count+' из '+2*Object.keys(basis).length+' e⁻ на '+n+l,
   (/predicted|calculated/i.test(config)?'Конфигурация расчётная. ':'')+'Показана угловая часть одной орбитали. Голубой и сиреневый обозначают разные знаки функции. Радиальные узлы и размер атома не показаны.')
  const a=el('a','Конфигурация · PubChem ↗');a.href='https://pubchem.ncbi.nlm.nih.gov/element/'+z;a.target='_blank';a.rel='noopener';panel.append(a)
 }
 const ax=(n,e)=>'AX'+sub(n-e)+(e?'E'+(e>1?sub(e):''):'')
 const choices=Object.entries(geometries).flatMap(([n,rows])=>rows.map((name,e)=>[n+'-'+e,ax(+n,e)+' · '+name]))
 function actual(env){
  if(localShapes.context(source,k).type!=='lewis')env.e=null
  const origin=source.atoms[k].slice(1,4)
  const vec=env.links.map(({i})=>source.atoms[i].slice(1,4).map((x,j)=>x-origin[j]))
  const lengths=vec.map(v=>Math.hypot(...v)),angles=[]
  const flat=source.dim===2||source.from2D&&source.atoms.every(a=>a[3]===0)
  const ok=!flat&&vec.length&&lengths.every(x=>Number.isFinite(x)&&x>1e-8)
  if(ok){
   const max=Math.max(...lengths)
   sites=vec.map((v,i)=>({v:times(v,1/max),name:label(env.links[i].i),color:'#74c9ff'}))
   for(let i=1;i<vec.length;i++)for(let j=0;j<i;j++)
    angles.push(Math.acos(Math.max(-1,Math.min(1,dot(vec[i],vec[j])/lengths[i]/lengths[j])))*180/Math.PI)
  }
  const range=values=>[...new Set([Math.min(...values),Math.max(...values)].map(x=>x.toFixed(2)))].join(' – ')
  explain(center+' · соседей '+env.x,ok?range(lengths)+' Å'+(angles.length?' · '+range(angles)+'°':''):
   flat?'Плоская запись · пространственных измерений нет':'Для измерения нужны соседи с разными координатами',
   (mode==='build'?'Координаты черновика. ':'Координаты текущей записи. ')+(env.e===null?'По этим связям форма автоматически не назначена.':
    'Гипотеза Льюиса · '+ax(env.x+env.e,env.e)+' при полном наборе связей и указанном заряде. Резонанс и радикалы не учитываются.'))
  if(env.e!==null){
   const b=el('button','Сравнить с идеальной формой '+ax(env.x+env.e,env.e))
   b.onclick=()=>{shape=(env.x+env.e)+'-'+env.e;view='shape';render();$('studioView').focus()}
   panel.append(b)
   if(env.x+env.e<=4){
    const n=env.x+env.e
    const basis=el('button','Показать базис '+['','','sp','sp²','sp³'][n])
    basis.onclick=()=>{hybrid=n;view='hybrid';render();$('studioView').focus()}
    panel.append(basis)
   }
  }
 }
 function render(){
  points=[];sites=[];panel.replaceChildren()
  center=source?label(k):'A'
  if(source&&view!=='atom')field('studioCenter','Центр в структуре',source.atoms.map((a,i)=>[i,label(i)+' · '+names[a[0]-1]]),k,v=>{k=+v;z=source.atoms[k][0];level=null;view='actual'})
  const options=[['atom','Атомные орбитали'],['hybrid','Гибридизация'],['shape','Формы по Гиллеспи'],['poly','Координация']]
  if(source)options.unshift(['actual','Окружение по связям'])
  field('studioView','Режим',options,view,v=>{view=v;if(view==='atom'&&source){z=source.atoms[k][0];level=null}})
  if(view==='atom')atom()
  if(view==='actual')actual(environment(source,k))
  if(view==='shape'){
   field('studioShape','Электронные области',choices,shape,v=>shape=v)
   const [n,e]=shape.split('-').map(Number)
   sites=directions[n].map((v,i)=>i<n-e?{v,name:'X',color:'#60cdf8'}:{v:times(v,.68),name:'••',color:'#b597ff',pair:true})
   explain(geometries[n][e],ax(n,e)+' · соседей '+(n-e)+' · неподелённых пар '+e,'Идеальные направления электронных областей. Влияние неподелённых пар на углы схематично. Кратная связь занимает одну область.')
  }
  if(view==='hybrid'){
   field('studioHybrid','Локальный базис',[[2,'sp · 180°'],[3,'sp² · 120°'],[4,'sp³ · 109,47°']],hybrid,v=>hybrid=+v)
   for(const v of directions[hybrid])cloud((...u)=>1+Math.sqrt(3*(hybrid-1))*dot(v,u))
   explain(['','','Линия','Плоскость','Тетраэдр'][hybrid],'Гибридных орбиталей '+hybrid+' · оставшихся p-орбиталей '+(4-hybrid),'Учебная комбинация s и p. Размеры условны, цвет передаёт знак функции. Выбор базиса вручную не определяет электронное состояние.')
  }
  if(view==='poly'){
   const variants=[['2','Линия'],['3','Треугольник'],['4','Тетраэдр'],['sq','Квадрат'],['5','Тригональная бипирамида'],['pyr','Квадратная пирамида'],['6','Октаэдр']]
   field('studioPoly','Расположение доноров',variants,poly,v=>poly=v)
   const dirs=poly==='sq'?directions[6].slice(0,4):poly==='pyr'?directions[6].slice(0,5):directions[poly]
   sites=dirs.map((v,i)=>({v,name:'D'+(i+1),color:'#61dbc0'}))
   explain(variants.find(row=>row[0]===poly)[1],'Координационное число '+dirs.length,'D — условный донорный атом. Сравните квадрат и тетраэдр при КЧ 4. Геометрия задана вручную. Устойчивость и состав комплекса не рассчитываются.')
  }
  if(view!=='actual'&&view!=='atom')panel.append(el('p','Идеальная модель · исходные координаты сохраняются.'))
  canvas.setAttribute('aria-description',panel.querySelector('strong').textContent)
  draw()
 }
 function open(initial,record,index,number){
  source=record;k=index;z=number||source?.atoms[k][0]||6;view=initial;level=null
  title.textContent=source?'Структура · '+(mode==='build'?'черновик':source.MolecularFormula||'запись'):'Орбитали и геометрия'
  yaw=.48;pitch=-.34;trigger=document.activeElement
  if(source){
   $('viewport').after(dialog)
   $('work').classList.add('studying')
  }else document.body.classList.add('inStudio')
  dialog.hidden=false;render();close.focus({preventScroll:true})
  dialog.scrollIntoView({block:'nearest'})
 }
 $('studioLesson').onclick=()=>open(({atom:'atom',hybrid:'hybrid',complex:'poly'})[$('lesson').dataset.scene],null,null,1)
 $('studioModel').onclick=()=>open('actual',model,+$('fitCenter').value||0)
 $('tile').addEventListener('click',e=>{if(e.target.id==='studioTable')open('atom',null,null,chosen)})
})()
