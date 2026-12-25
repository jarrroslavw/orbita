'use strict'
const Chem=(()=>{
 const isotope={'13C':13.00335483507,'2H':2.01410177812,'18O':17.99915961286,'15N':15.00010889888}
 let weights
 const setElements=rows=>weights=new Map(rows.map(r=>[r[1],Number(r[3])]))
 const fail=msg=>{throw Error(msg)}
 const indices='₀₁₂₃₄₅₆₇₈₉',high='⁰¹²³⁴⁵⁶⁷⁸⁹'
 const superNum=n=>String(n).replace(/\d/g,x=>high[x])
 function formula(input){
  let s=input.trim().replace(/[₀-₉]/g,x=>indices.indexOf(x)).replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]*[⁺⁻]$/,m=>'^'+Array.from(m.slice(0,-1),x=>high.indexOf(x)).join('')+(m.endsWith('⁺')?'+':'-')).replaceAll('−','-')
  if(!s||s.length>180||/\s/.test(s))fail('Введи формулу без пробелов, до 180 знаков.')
  const charge=s.match(/\^(\d*)?([+-])$/)||s.match(/(?<=\])(\d+)([+-])$/)||s.match(/()([+-])$/)
  let z=0
  if(charge){
   s=s.slice(0,-charge[0].length)
   if(!charge[1]&&/^[A-Z][a-z]?\d+$/.test(s)&&!charge[0].includes('^'))fail('Уточни заряд и индекс. Примеры Fe^3+, O2^−.')
   z=Number(charge[1]||1)*(charge[2]==='+'?1:-1)
   if(!z||Math.abs(z)>99)fail('Проверь заряд.')
  }
  let pos=0,display='',inside=''
  function count(){
   const m=s.slice(pos).match(/^\d+/)
   if(!m)return 1
   if(m[0][0]==='0'||+m[0]>9999)fail('Недопустимый индекс.')
   pos+=m[0].length
   return +m[0]
  }
  function add(target,part,k){
   for(const [atom,n] of Object.entries(part)){
    target[atom]=(target[atom]||0)+k*n
    if(target[atom]>1e8)fail('Слишком много атомов.')
   }
  }
  function group(end='',level=0){
   if(level>12)fail('Слишком глубокая вложенность.')
   const atoms={}
   while(pos<s.length&&s[pos]!==end&&!['·','⋅'].includes(s[pos])){
    const char=s[pos]
    let part
    if(char==='('||char==='['){
     const close=char==='('?')':']',start=pos++
     display+=char;part=group(close,level+1)
     if(s[pos++]!==close)fail('Проверь скобки.')
     if(char==='['&&!level)inside=s.slice(start,pos)
     display+=close
    }else{
     const m=s.slice(pos).match(/^([⁰¹²³⁴⁵⁶⁷⁸⁹]*)([A-Z][a-z]?)/)
     if(!m||!weights.has(m[2]))fail('Неизвестный элемент или символ на позиции '+(pos+1)+'.')
     const key=Array.from(m[1],x=>high.indexOf(x)).join('')+m[2]
     if(m[1]&&!isotope[key])fail('Изотоп отсутствует в подборке.')
     part={[key]:1};pos+=m[0].length;display+=m[0]
    }
    const n=count();add(atoms,part,n)
    if(n>1)display+=String(n).replace(/\d/g,x=>indices[x])
   }
   if(!Object.keys(atoms).length)fail('Пустая группа или часть формулы.')
   return atoms
  }
  const atoms=group()
  while(pos<s.length){
   pos++;const k=count();display+='·'+(k>1?k:'');add(atoms,group(),k)
  }
  if(z)display+=(Math.abs(z)>1?superNum(Math.abs(z)):'')+(z>0?'⁺':'⁻')
  const parts=Object.entries(atoms).map(([key,n])=>({key,n,m:n*(isotope[key]??weights.get(key))}))
  return {atoms,parts,z,display,inside,mass:parts.reduce((s,p)=>s+p.m,0)}
 }
 return {formula,setElements,fail}
})()
