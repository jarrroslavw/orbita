// Read-only layer in the editor camera. The centre stays pinned while a neighbour moves.
const fitLayer=(()=>{
 const root=$('fitLayer'),center=$('fitCenter'),choice=$('fitTemplate'),style=$('fitStyle')
 const info=$('fitInfo'),table=$('fitAngles'),summary=$('fitSummary')
 const fmt=x=>x.toLocaleString('ru-RU',{minimumFractionDigits:2,maximumFractionDigits:2})+'°'
 const name=i=>sym(model.atoms[i][0])+(i+1)
 let result,fit,cloud=[],owner,signature
 const hybrids={sp:['line'],sp2:['bend','triangle'],sp3:['bent','pyramid','tetra']}
 function sync(){

  root.hidden=!!model.cell||!model.atoms.length
  if(root.hidden){fit=null;return}
  const prev=+center.value,selected=picked.at(-1)
  const degrees=model.atoms.map(()=>0)
  for(const [a,b] of model.bonds){degrees[a]++;degrees[b]++}
  if(owner!==model||center.options.length!==model.atoms.length){
   const fallback=degrees.findIndex(n=>n>=2&&n<=8)
   const next=owner===model&&model.atoms[prev]?prev:degrees[selected]>=2?selected:Math.max(0,fallback)
   center.replaceChildren(...model.atoms.map((_,i)=>new Option(name(i)+' · '+degrees[i]+' св.',i)))
   center.value=next;owner=model
  }else for(let i=0;i<center.length;i++){
   const n=degrees[i]
   const text=name(i)+' · '+n+' св.'
   if(center.options[i].text!==text)center.options[i].text=text
  }
  $('fitUse').disabled=selected==null
  update()
 }
 function update(){
  const k=+center.value,off=style.value==='off'
  const chem=localShapes.context(model,k)
  const hint=$('fitChem')
  hint.textContent=({
   metal:'Явных соседей '+chem.x+'. Возможные доноры по составу и связям — '+(chem.donors?.map(name).join(', ')||'не определены')+'.',
   bound:'Есть связь с металлом. Для координационного окружения выбери металл.',
   conjugated:'Возможно сопряжение. Одна структура Льюиса не определяет локализацию электронной пары.',
   delocalized:'Проверь делокализацию и порядок связей перед выбором базиса.',
   lewis:'При полном наборе связей · AX'+sub(chem.x)+(chem.e?'E'+(chem.e>1?sub(chem.e):''):'')+(chem.basis?' · учебный базис '+chem.basis:''),
   unknown:''
  })[chem.type]
  hint.hidden=!hint.textContent
  const geo=$('geoLink')
  geo.hidden=model.dim!==3||model.from2D&&model.atoms.every(a=>a[3]===0)||model.atoms.length<2
  geo.href='#geometry?'+(mode==='build'?'draft=1':'cid='+encodeURIComponent(model.CID))+'&atom='+k
  $('fitHint').hidden=off
  choice.parentElement.hidden=off||!!hybrids[style.value]
  result=geometryFit.inspect(model,k)
  const rows=result.fits||[]
  const key=rows.map(x=>x.id).sort().join()
  if(key!==signature){
   signature=key
   choice.replaceChildren(new Option('Автоподбор','auto'),...rows.map(x=>new Option(x.name,x.id)))
  }
  choice.disabled=!rows.length||!!hybrids[style.value]
  const frame=hybrids[style.value]?.[result.links?.length-2]
  fit=rows.find(x=>x.id===(frame||choice.value))||rows[0]
  cloud=[]
  table.replaceChildren()
  if(!fit){
   $('fitHint').hidden=true
   info.textContent=result.error
   summary.hidden=true
   invalidate();return
  }
  summary.hidden=false
  if(off){
   info.textContent=name(k)+' · ближайшая форма — '+rows[0].name.toLowerCase()+' · '+fmt(rows[0].rms)
   fit=null
  }
  const basis=style.value
  if(hybrids[basis]){
   const count={sp:2,sp2:3,sp3:4}[basis]
   if(!frame){
    info.textContent='Для этого базиса допустимо не более '+count+' соседей.'
    summary.hidden=true;fit=null;invalidate();return
   }
   // Same signed s/p angular combination as the studio, rotated into the fitted frame.
   const weight=Math.sqrt(3*(count-1))
   const axes=geometryFit.completeFrame(fit.aligned,count)
   for(let j=0;j<2600;j++){
    const z=1-2*(j+.5)/2600,r=Math.sqrt(1-z*z),a=j*2.399963229728653
    const u=[r*Math.cos(a),r*Math.sin(a),z]
    for(const v of axes){
     const f=(1+weight*(v[0]*u[0]+v[1]*u[1]+v[2]*u[2]))/(1+weight)
     if(Math.abs(f)>.12)cloud.push([u.map(x=>x*Math.abs(f)),f>0])
    }
   }
  }
  const match=fit||rows[0]
  if(fit)info.textContent=fit.name+' · отклонение '+fmt(fit.rms)
  summary.querySelector('summary').textContent='Углы и сравнение форм · '+match.pairs.length
  const ranking=el('p',rows.map(f=>f.name+' '+fmt(f.rms)).join('  ·  '))
  const data=el('table'),head=data.createTHead().insertRow()
  for(const title of ['Атомы','Угол','Шаблон','Разница'])head.append(el('th',title))
  const body=data.createTBody()
  for(const {i,j,actual,reference} of match.pairs){
   const row=body.insertRow()
   const labels=[result.links[j].i,result.k,result.links[i].i].map(name).join('–')
   for(const value of [labels,fmt(actual),fmt(reference),fmt(Math.abs(actual-reference)<.005?0:actual-reference)])row.insertCell().textContent=value
  }
  table.append(ranking,data,el('p','Сравниваем все углы между явными связями. Отклонение — среднеквадратичная разница углов. Чем меньше значение, тем ближе форма. Заряд и неподелённые пары в подбор не входят.'))
  invalidate()
 }
 function paint(ctx,positions,S,ca,sa,ct,st){
  if(!fit||root.hidden)return
  const origin=positions[result.k]
  if(!origin)return
  function project([x,y,z],length){
   const v=z*ca-x*sa
   return [origin.x+(x*ca+z*sa)*S*length,origin.y-(y*ct-v*st)*S*length]
  }
  ctx.save()
  const size=result.lengths.reduce((s,x)=>s+x,0)/result.lengths.length
  for(const [v,pos] of cloud){
   const [x,y]=project(v,size*.99)
   ctx.fillStyle=pos?'#60dcff9e':'#d1a1ffa8';ctx.fillRect(x,y,1.65,1.65)
  }
  ctx.lineWidth=2
  ctx.strokeStyle='#6ff1da';ctx.shadowColor='#05333f';ctx.shadowBlur=3
  ctx.beginPath();ctx.arc(origin.x,origin.y,origin.r+6,0,2*Math.PI);ctx.stroke()
  fit.aligned.forEach((v,i)=>{
   const [x,y]=project(v,result.lengths[i]),p=positions[result.links[i].i]
   ctx.strokeStyle='#6ff1da';ctx.setLineDash([6,4])
   ctx.beginPath();ctx.moveTo(origin.x,origin.y);ctx.lineTo(x,y);ctx.stroke()
   ctx.setLineDash([]);ctx.beginPath();ctx.arc(x,y,6,0,Math.PI*2);ctx.stroke()
   if(Math.hypot(p.x-x,p.y-y)>6){
    ctx.strokeStyle='#ffb57f';ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(p.x,p.y);ctx.stroke()
   }
  })
  ctx.restore()
 }

 center.onchange=choice.onchange=style.onchange=update
 $('fitUse').onclick=()=>{if(picked.length){center.value=picked.at(-1);update()}}
 function goal(){
  const match=fit||result?.fits?.[0]
  if(!match||root.hidden)return null
  const {k,links,lengths}=result
  return {k,name:match.name,rms:match.rms,
   pairs:match.pairs.map(({i,j,reference})=>[links[i].i,links[j].i,reference]),
   sites:match.aligned.map((v,i)=>[links[i].i,...v.map((x,h)=>model.atoms[k][h+1]+x*lengths[i])])}
 }
 return {sync,paint,goal,move(){if(!root.hidden)update()}}
})()
