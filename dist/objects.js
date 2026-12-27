// Stable source identities. A phase, a coordination environment and a molecule
// need distinct records even if a formula search would return multiple matches.
const chemistry=(()=>{
 const rows=[
  [9008678,'ClNa','Halite','F m -3 m',225,1963,14],
  [9011352,'Cl2H12MgO6','Bischofite','C 1 2/m 1',12,1985,17],
  [9008789,'ClCs','','P m -3 m',221,1963,14],
  [9008620,'ClCs','','F m -3 m',225,1963,14],
  [9000095,'CCaO3','Calcite','R -3 c :H',167,1961,7],
  [9000226,'CCaO3','Aragonite','P m c n',62,1971,7]
 ]
 const titles=['Галит · NaCl','Бишофит · MgCl₂·6H₂O','CsCl · кубическое окружение','CsCl · октаэдрическое окружение','Кальцит · CaCO₃','Арагонит · CaCO₃']
 const lessons={
  salt:{cod:9008678,label:'Решётка NaCl в 3D',name:'Растворение NaCl',param:'ions',key:'hide',
   note:'Сравни шесть соседей Cl⁻ в решётке с его окружением в воде.'},
  complex:{cod:9011352,label:'Окружение Mg²⁺ в бишофите',name:'Аквакомплекс магния',param:'n',key:'count',
   note:'В кристалле MgCl₂·6H₂O найди шесть атомов O вокруг Mg²⁺. В опыте показана идеализированная гидратная оболочка в растворе.'},
  h2:{cid:783,label:'Водород · схема H₂',name:'Химическая связь в H₂',param:'anti',key:'anti'}
 }
 const row=id=>rows.find(r=>r[0]===Number(id))
 const title=r=>titles[rows.indexOf(row(r[0]))]||r[2]||r[1]
 const lesson=(field,id)=>Object.keys(lessons).find(k=>lessons[k][field]===Number(id))
 function read(k,s){
  const o=lessons[k],v=Number(s.get(o.param))
  const value=o.key==='count'?(Number.isInteger(v)&&v>=1&&v<=6?v:6):v===1
  const t=Math.max(0,Math.min(3000,Number(s.get('t'))||0))
  return {t,value,query:'t='+t+'&'+o.param+'='+Number(value)}
 }
 function back(a,k){
  a.hidden=!k
  if(!k)return
  const s=new URLSearchParams(location.hash.split('?')[1]),o=lessons[k]
  const same=o.cod?Number(s.get('q'))===o.cod:Number(s.get('cid'))===o.cid
  a.href='#'+k+(same&&s.has('t')?'?'+read(k,s).query:'')
  a.textContent='← К опыту «'+o.name+'»'
 }
 // Each relation is curated. COD 1000041 is a different NaCl record.
 const groups=[
  {elements:[1],cid:783,topics:['h2'],cells:[]},
  {elements:[11,17],cid:5234,other:[1000041],topics:['salt'],cells:[9008678]},
  {elements:[1,8,12,17],topics:['complex'],cells:[9011352]},
  {elements:[17,55],cells:[9008789,9008620]},
  {elements:[6,8,20],cid:10112,cells:[9000095,9000226]}
 ]
 function links(container,type,id){
  container.replaceChildren()
  function add(text,href){
   const a=el('a',text);a.href=href;container.append(a)
  }
  for(const g of groups){
   if(type==='element'?g.cid===10112||!g.elements.includes(id):type==='cid'?g.cid!==id:
      !g.cells.includes(id)&&!g.other?.includes(id))continue
   if(type!=='cid'&&g.cid)add(ru[g.cid]+' · CID '+g.cid,'#db?cid='+g.cid)
   for(const n of g.cells)if(type!=='cod'||id!==n)add(title(row(n))+' · COD '+n,'#cod?q='+n)
   if(type==='element'||g.other?.includes(id)||type==='cid'&&g.cells.length)
    for(const k of g.topics||[])add('Опыт · '+lessons[k].name,'#'+k)
   if(g.cells.length===2)add('Сравнить структуры '+(g.cid?'CaCO₃':'CsCl'),comparison.from(g.cells[0]))
  }
  container.hidden=!container.childElementCount
 }
 return {rows,lessons,row,title,lesson,read,back,links}
})()
