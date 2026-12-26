function coordination(root,raw,changed=()=>{},initial={}){
 root.classList.add('coord')
 root.innerHTML=`<small>Окружение с учётом соседних ячеек</small>
 <div class="rowTools"><label>Центр <select aria-label="Центр окружения"></select></label>
 <label>Радиус, Å <input type="number" placeholder="Авто" step="any" min="0.01" max="8" aria-label="Радиус окружения в ангстремах"></label>
 <button type="button">Авто</button></div>
 <div class="sphere"><canvas tabindex="0" aria-label="Окружение атома. Вращение стрелками"></canvas>
 <div><strong aria-live="polite"></strong><p></p><div class="hint"></div></div></div>
 <details><summary>Соседи и метод расчёта</summary>
 Радиус по умолчанию равен 1,14 минимального расстояния до соседа. Можно задать свой радиус до 8 Å. Учитываются все элементы и периодические копии. Число позиций в сфере — геометрическая оценка КЧ, зависящая от порога. Форму определяем по направлениям к соседям. Линии показывают окружение, а не химические связи.
 <div class="xyz"></div></details>`
 const q=s=>root.querySelector(s),field=q('select'),input=q('input'),canvas=q('canvas')
 const label=i=>sym(raw[1][i][0])+' · узел '+(i+1)
 raw[1].forEach((a,i)=>field.add(new Option(label(i),i)))
 if(Number.isInteger(initial.center)&&raw[1][initial.center])field.value=initial.center
 if(initial.cutoff>0&&initial.cutoff<=8)input.value=initial.cutoff
 const view={angle:.42,tilt:-.36,zoom:1,labels:true,picked:[0]}
 let scene
 const draw=()=>{if(scene)paintStructure(canvas,scene,view)}
 rotatePanel(canvas,view,draw)
 function update(){
  const center=+field.value,cutoff=+input.value
  q('.xyz').replaceChildren()
  q('p').textContent=q('.hint').textContent=''
  canvas.hidden=true;scene=null
  try{
   if(!input.validity.valid)throw Error('Радиус от 0,01 до 8 Å.')
   const {neighbors:h,r,geometry}=spatial.shell(raw,center,cutoff)
   const counts=new Map()
   for(const hit of h)counts.set(hit.z,(counts.get(hit.z)||0)+1)
   q('strong').textContent='КЧ ≈ '+h.length+(geometry?' · '+geometry:'')
   const group=Array.from(counts,([z,n])=>n+' × '+sym(z)).join(', ')
   const range=h.length?h[0].d.toFixed(4)+(h.at(-1).d-h[0].d>0.00005?'–'+h.at(-1).d.toFixed(4):'')+' Å':'Нет соседей'
   q('p').textContent=group?group+' · '+range:range
   q('.hint').textContent=(cutoff?'Вручную':'Авто')+' · R = '+r.toFixed(4)+' Å'+(h.length>80?' · Слишком много соседей для рисунка':'')
   q('.xyz').textContent='Узел · сдвиг по a, b, c · расстояние\n'+h.map(a=>label(a.index)+'  ['+a.shift.join(', ')+']  '+a.d.toFixed(4)+' Å').join('\n')
   if(h.length&&h.length<=80){
    scene={dim:3,cell:true,atoms:[[raw[1][center][0],0,0,0,0],...h.map(a=>[a.z,...a.xyz,0])],edges:h.map((a,i)=>[0,i+1,1])}
    if(geometry){
     // The shortest angular separations give the edges of a regular cube or octahedron.
     scene.frame=[]
     for(let i=0;i<h.length;i++)for(let j=0;j<i;j++){
      const a=h[i],b=h[j]
      const cosine=a.xyz.reduce((s,v,k)=>s+v*b.xyz[k],0)/(a.d*b.d)
      if(cosine>(h.length===6?-.5:0))scene.frame.push([a.xyz,b.xyz])
     }
    }
    canvas.hidden=false;draw()
   }
   changed({center,cutoff,count:h.length,geometry,range,group,r})
  }catch(error){
   q('strong').textContent=error.message
   changed({center,cutoff:null})
  }
 }
 field.onchange=input.oninput=update
 q('button').onclick=()=>{input.value='';update()}
 update()
 return {draw,center(i){if(i!==+field.value){field.value=i;update()}}}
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

// A local view uses recorded bonds only. Scheme coordinates never enter spatial measurements.
function moleculeFocus(root,p){
 const is3=p.dim===3
 root.className='coord'
 root.innerHTML=`<summary>Разобрать молекулу · ${is3?'3D':'2D'}</summary>
 <div class="rowTools"><label>Атом <select aria-label="Центральный атом"></select></label>
 <label>Показать <select aria-label="Глубина окружения"><option value="1">Прямые связи</option><option value="2">Два шага</option><option value="0">Всю структуру</option></select></label></div>
 <div class="sphere"><canvas tabindex="0"></canvas><div><strong></strong><p></p><div class="rowTools"></div></div></div>
 <div class="angles"></div><div class="hint"></div>`
 const q=s=>root.querySelector(s),field=q('select'),depth=root.querySelectorAll('select')[1],panel=q('canvas')
 const label=i=>sym(p.atoms[i][0])+(i+1)
 const links=p.atoms.map(()=>[])
 p.atoms.forEach((a,i)=>field.add(new Option(label(i),i)))
 for(const [a,b,k] of p.bonds)if(links[a]&&links[b]){
  links[a].push([b,k]);links[b].push([a,k])
 }
 field.value=links.reduce((best,l,i)=>l.length>links[best].length?i:best,0)
 const view={angle:is3?.35:0,tilt:is3?-.3:0,zoom:1,labels:true,picked:[0]}
 let scene,ids,points=[]
 function draw(){
  if(root.open&&scene)points=paintStructure(panel,scene,view).positions
 }
 function center(i){
  if(i==null||!p.atoms[i])return
  field.value=i
  if(root.open)update()
 }
 function hit(x,y){
  const pt=points.filter(t=>Math.hypot(x-t.x,y-t.y)<t.r+4).sort((a,b)=>b.z-a.z)[0]
  if(pt)center(ids[pt.i])
 }
 if(is3)rotatePanel(panel,view,draw,hit)
 else panel.onclick=e=>hit(e.offsetX,e.offsetY)
 panel.setAttribute('aria-label',is3?'Окружение атома. Вращение стрелками':'Плоская схема связей')
 function update(){
  const i=+field.value,near=links[i],xyz=j=>p.atoms[j].slice(1,4)
  const included=new Set([i])
  if(+depth.value===0)p.atoms.forEach((a,j)=>included.add(j))
  else for(let n=0;n<+depth.value;n++)for(const j of [...included])for(const [v] of links[j])included.add(v)
  ids=[...included]
  const map=new Map(ids.map((j,k)=>[j,k]))
  scene={dim:p.dim,atoms:ids.map(j=>p.atoms[j]),bonds:p.bonds.filter(([a,b])=>map.has(a)&&map.has(b)).map(([a,b,k])=>[map.get(a),map.get(b),k])}
  q('strong').textContent=label(i)+' · '+names[p.atoms[i][0]-1]
  q('p').textContent='Заряд по записи '+(p.atoms[i][4]??'—')+' · соседей '+near.length
  const list=q('.sphere .rowTools')
  list.replaceChildren()
  const angles=[]
  for(const [j,k] of near){
   const b=el('button',(['','— ','= ','≡ '][k]||'особая · ')+label(j)+(is3?' · '+spatial.measure('distance',[xyz(i),xyz(j)]).toFixed(3)+' Å':''))
   b.onclick=()=>center(j);list.append(b)
   if(is3)for(const [t] of near)if(t<j){
    const value=spatial.measure('angle',[xyz(t),xyz(i),xyz(j)])
    if(value!=null)angles.push(label(t)+'–'+label(i)+'–'+label(j)+'  '+value.toFixed(1)+'°')
   }
  }
  q('.angles').textContent=angles.join('   ·   ')
  q('.hint').textContent=(is3?'Измерения по координатам этой записи. ':'Только схема связей без пространственных измерений. ')+(near.length?'Выбери соседа, чтобы перейти к нему.':'Для атома нет записанных связей.')
  draw()
 }
 field.onchange=depth.onchange=update
 root.ontoggle=()=>{if(root.open)update()}
 return {center,draw}
}
