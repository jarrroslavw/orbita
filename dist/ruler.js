// Shared by the main viewer and each comparison panel.
function ruler(root,p,changed,initial={}){
 const q=s=>root.querySelector(s)
 root.classList.add('ruler')
 root.innerHTML=`<div class="instrument"><select aria-label="Измерение"></select><button type="button">Очистить</button></div>
 <div class="points"></div><output aria-live="polite"></output><div class="hint"></div>
 <details><summary>Координаты и экспорт</summary><button type="button" class="saveData">Скачать CSV</button><div class="xyz"></div></details>`
 const select=q('select'),points=q('.points')
 for(const [key,[name]] of Object.entries(spatial.modes))select.add(new Option(name,key))
 if(Object.hasOwn(spatial.modes,initial.kind))select.value=initial.kind
 const size=()=>spatial.modes[select.value][1]
 const label=i=>sym(p.atoms[i][0])+(i+1)
 const name=i=>label(i)+' · '+p.atoms[i].slice(1,4).map(n=>n.toFixed(3)).join('  ')
 let result='',ids=Array(size()).fill(null)
 if(initial.ids?.length===size())ids=initial.ids.map(i=>Number.isInteger(i)&&i>=0&&i<p.atoms.length?i:null)
 function render(){
  const [title,count,units,hint]=spatial.modes[select.value]
  q('.hint').textContent=hint+' Расчёт по выбранным позициям в кадре.'
  if(points.children.length!==count){
   points.replaceChildren()
   for(let j=0;j<count;j++){
    const field=el('select'),letter='ABCD'[j]
    field.setAttribute('aria-label','Атом '+letter)
    field.add(new Option(letter+' · атом',''))
    p.atoms.forEach((a,i)=>field.add(new Option(letter+' · '+label(i),i)))
    field.onchange=()=>{ids[j]=field.value===''?null:Number(field.value);render()}
    points.append(field)
   }
  }
  ids.forEach((id,j)=>points.children[j].value=id??'')
  const complete=ids.every(i=>i!==null)
  const value=complete?spatial.measure(select.value,ids.map(i=>p.atoms[i].slice(1,4))):null
  result=complete?(value===null?'Не определено для этих точек':value.toFixed(units==='Å'?4:2)+' '+units):'Выбрано '+ids.filter(i=>i!==null).length+' из '+count
  q('output').textContent=result
  changed({kind:select.value,ids:[...ids],result,title})
 }
 function clear(){ids=Array(size()).fill(null);render()}
 select.onchange=clear
 q('button').onclick=clear
 q('details').ontoggle=()=>{
  if(!q('details').open||q('.xyz').children.length)return
  q('.xyz').append(el('div','Атом · X, Y, Z (Å)'))
  p.atoms.forEach((a,i)=>q('.xyz').append(el('div',name(i))))
 }
 q('.saveData').onclick=()=>{
  const header=['Источник,'+p.CID,spatial.modes[select.value][0]+','+result,'Точки,'+ids.map(i=>i===null?'':label(i)).join(','),'Атом,X (Å),Y (Å),Z (Å)']
  const rows=p.atoms.map((a,i)=>[label(i),...a.slice(1,4)].join(','))
  const a=el('a')
  a.href=URL.createObjectURL(new Blob(['\ufeff'+header.concat(rows).join('\r\n')],{type:'text/csv;charset=utf-8'}))
  a.download='orbita-geometry.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
 }
 render()
 return {pick(i){
  if(i==null)return clear()
  const at=ids.indexOf(i),free=ids.indexOf(null)
  if(at>=0)ids[at]=null
  else if(free>=0)ids[free]=i
  else ids=[...ids.slice(1),i]
  render()
 }}
}
