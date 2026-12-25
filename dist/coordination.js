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
