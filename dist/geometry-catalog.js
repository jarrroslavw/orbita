// Additional records use the original renderer's textures, camera and timeline.
// Keep the authored lessons separate from quantities measured on a conformer.
const catalogue=(()=>{
 const api=parent.orbitaStructures
 if(!api)return
 const browse=$('#browse'),search=$('#browse input'),select=$('#browse select')
 const center=$('#sitePick'),link=$('#recordLink'),params=new URLSearchParams(location.search)
 const textures=new Map([[8,tex[0]],[7,tex[1]],[6,tex[2]],[1,tex[3]]])
 let limit=100,rows=[],entry,analysis,site,local,centroid,radius,localRadius,stage
 const num=x=>x.toLocaleString('ru-RU',{maximumFractionDigits:2})+'°'
 const atom=i=>api.sym(entry.p.atoms[i][0])+(i+1)
 function textureFor(z){
  if(!textures.has(z)){
   const rgb=api.palette(z).slice(1).match(/../g).map(x=>parseInt(x,16))
   textures.set(z,texture(rgb))
  }
  return textures.get(z)
 }
 function timeline(names){
  steps.forEach((el,i)=>el.lastChild.textContent=names[i])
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
  if(hits.length>limit)select.add(new Option('Ещё '+Math.min(hits.length-limit,100)+' записей…','more'))
  if(keep)select.value=keep.id
 }
 function focus(){
  site=+center.value
  const p=entry.p,origin=p.atoms[site]
  analysis=api.inspect(p,site)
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
  document.body.classList.add('catalogue')
  nav.forEach(el=>el.classList.remove('on'))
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
  timeline(['Модель','Центр','Углы','Форма'])
  focus()
 }
 function describe(j){
  if(stage===j)return
  stage=j
  const {p,id,name,formula}=entry,fit=analysis.fits?.[0],neighbors=local.size-1
  $('small').textContent=id==='draft'?'Черновик · 3D':(p.source?'RCSB · ':'PubChem · CID ')+id
  $('h1').textContent=name.length>30?'Структура '+id:name
  $('article').textContent=formula.length<28?formula:''
  $('h2').textContent=['Пространственная модель','Окружение '+atom(site),'Углы при '+atom(site),fit?.name||'Геометрия'][j]
  const source=id==='draft'?'Координаты редактора':p.source?'Идеализированные координаты RCSB':'Конформер PubChem'
  let text=source+'. Атомов '+p.atoms.length+'. Выбери центр и перейди к следующему этапу.'
  if(j===1)text='Прямых соседей '+neighbors+'. '+(neighbors?Array.from(local).slice(1,9).map(atom).join(', ')+'. ':'')+'Показаны явные связи в записи.'
  if(j===2&&fit){
   const {i,j:other,actual}=fit.pairs[0]
   const angles=fit.pairs.map(pair=>pair.actual)
   text=[atom(analysis.links[other].i),atom(site),atom(analysis.links[i].i)].join('–')+' = '+num(actual)+'. '+(angles.length>1?'Диапазон для всех пар от '+num(min(...angles))+' до '+num(max(...angles))+'.':'Угол измерен по координатам.')
  }
  if(j===3&&fit)text='Ближайший шаблон отмечен бирюзовым. Среднеквадратичное отклонение углов '+num(fit.rms)+'. Сравнение учитывает только направления связей.'
  $('p').textContent=j>=2&&!fit?analysis.error:text
 }
 function draw(j){
  describe(j)
  const {atoms,bonds}=entry.p,mobile=W<=680,zoom=min(1,t/100)
  const origin=atoms[site].slice(1,4)
  const offset=centroid.map((x,i)=>x+(origin[i]-x)*zoom)
  const size=mobile?min(W*.39,(H-450)*.39):min(W*.235,(H-245)*.4)
  const scale=size/((1-zoom)*radius+zoom*localRadius+.43)
  const ca=cos(a),sa=sin(a),cb=cos(b),sb=sin(b)
  function project(v){
   const [x,y,z]=v.map((d,i)=>(d-offset[i])*scale),q=z*ca-x*sa
   return [(x*ca+z*sa),q*sb-y*cb,q*cb+y*sb]
  }
  const pts=atoms.map((v,i)=>[...project(v.slice(1,4)),i])
  g.clearRect(0,0,W,H);g.save();g.translate(W*(mobile?.5:.68),mobile?(H-230)/2:H*.46)
  g.strokeStyle='#9db2d72a';g.lineWidth=1
  g.beginPath();g.arc(0,0,size*1.08,0,PI*2);g.stroke()
  const fit=analysis.fits?.[0],highlight=new Set()
  const [ox,oy]=pts[site]
  if(j===2&&fit){
   const pair=fit.pairs[0]
   for(const id of [pair.i,pair.j])highlight.add(analysis.links[id].i)
  }
  for(const [i,k] of bonds){
   const near=i===site||k===site
   if(!near&&zoom===1)continue
   g.globalAlpha=near?1:1-zoom
   const [x,y]=pts[i],[X,Y]=pts[k]
   const width=min(22,max(2,scale*.13))
   line(x,y,X,Y,near&&(highlight.has(i)||highlight.has(k))?'#ff956e':'#7589a9',width)
   line(x,y,X,Y,'#e1edff7a',width*.38)
  }
  for(const [x,y,z,i] of pts.slice().sort((u,v)=>u[2]-v[2])){
   if(!local.has(i)&&zoom===1)continue
   g.globalAlpha=local.has(i)?1:1-zoom
   const R=max(3,min(size*.34,scale*(atoms[i][0]===1?.23:.37)))*(1+.08*z/size)
   g.drawImage(textureFor(atoms[i][0]),x-R,y-R,R*2,R*2)
   if(i===site||zoom>.85&&local.has(i))label(atom(i),x,y,min(17,max(11,R*.65)))
  }
  g.globalAlpha=1
  if(j===2&&fit)label(num(fit.pairs[0].actual),0,-size*1.02,18)
  if(t>200&&fit){
   g.globalAlpha=(t-200)/100
   fit.aligned.forEach((v,i)=>{
    const [x,y]=project(origin.map((n,k)=>n+v[k]*analysis.lengths[i]))
    g.setLineDash([6,4]);line(ox,oy,x,y,'#68f4d6',2);g.setLineDash([])
    dot(x,y,5,'#68f4d6')
   })
  }
  g.restore()
 }
 browse.hidden=false
 center.onchange=focus
 search.oninput=()=>{limit=100;list()}
 search.onkeydown=e=>{if(e.key==='Enter'&&select.options.length>1){select.selectedIndex=1;select.onchange()}}
 select.onchange=()=>{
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
  document.body.classList.remove('catalogue');link.hidden=center.hidden=true
  select.value='';last=''
 }}
})()
