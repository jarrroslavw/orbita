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
 return {rows,lessons,row,title,lesson,read,back}
})()
