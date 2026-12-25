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

// Integer row elimination; a unique positive primitive kernel vector is required.
Chem.balance=function(input){
 const sides=input.trim().split(/\s*(?:->|→|=)\s*/)
 if(sides.length!==2)Chem.fail('Раздели части стрелкой →.')
 const [left,right]=sides.map(x=>x.split(/\s+\+\s+/))
 const species=[...left,...right].map(x=>x==='e-'?{atoms:{},z:-1,display:'e⁻'}:Chem.formula(x))
 const n=species.length
 if(n>16)Chem.fail('Поддерживается до 16 веществ.')
 const keys=[...new Set(species.flatMap(s=>Object.keys(s.atoms))),'charge']
 const rows=keys.map(k=>species.map((s,i)=>BigInt((i<left.length?1:-1)*(k==='charge'?s.z:(s.atoms[k]||0)))))
 const gcd=(a,b)=>{while(b)[a,b]=[b,a%b];return a<0n?-a:a}
 const reduce=row=>{const g=row.reduce(gcd,0n)||1n;return row.map(v=>v/g)}
 const pivots=[]
 for(let j=0;j<n;j++){
  const i=pivots.length,k=rows.findIndex((r,h)=>h>=i&&r[j]!==0n)
  if(k<0)continue
  ;[rows[i],rows[k]]=[rows[k],rows[i]]
  rows.forEach((r,h)=>{if(h!==i&&r[j])rows[h]=reduce(r.map((v,m)=>v*rows[i][j]-rows[i][m]*r[j]))})
  pivots.push(j)
 }
 if(pivots.length!==n-1)Chem.fail(pivots.length===n?'Нет ненулевого баланса. Проверь состав и заряд.':'Баланс неоднозначен. Уточни набор веществ.')
 const free=species.findIndex((s,i)=>!pivots.includes(i)),scale=pivots.reduce((a,j,i)=>a*rows[i][j],1n)
 const v=Array(n).fill(scale)
 pivots.forEach((j,i)=>v[j]=-scale*rows[i][free]/rows[i][j])
 const coeff=reduce(v).map(x=>Number(scale<0n?-x:x))
 if(coeff.some(x=>x<=0||!Number.isSafeInteger(x)))Chem.fail('Положительный баланс не найден или коэффициенты слишком велики.')
 const names=species.map((s,i)=>(coeff[i]>1?coeff[i]:'')+s.display)
 return {coeff,species,split:left.length,text:names.slice(0,left.length).join(' + ')+' → '+names.slice(left.length).join(' + ')}
}

Chem.units={
 'г':['m',1],'кг':['m',1000],'мг':['m',.001],'моль':['n',1],'ммоль':['n',.001],'мкмоль':['n',1e-6],
 'л':['V',1],'мл':['V',.001],'мкл':['V',1e-6],'моль/л':['C',1],'М':['C',1],'ммоль/л':['C',.001],
 'моль/кг':['b',1],'ммоль/кг':['b',.001],'%':['fraction',.01],'доля':['fraction',1],
 'г/мл':['density',1],'кг/м³':['density',.001],'г/моль':['M',1],'кг/моль':['M',1000],
 'K':['T',1],'°C':['T',1,273.15],'Па':['P',1],'кПа':['P',1000],'атм':['P',101325],'бар':['P',1e5],
 'Дж':['E',1],'кДж':['E',1e3],'эВ':['E',1.602176634e-19],'В':['U',1],'мВ':['U',.001],'Å':['L',1],'пм':['L',.01],'нм':['L',10]
}
Chem.convert=(str,to)=>{
 const m=str.trim().match(/^([+-]?(?:\d+[.,]?\d*|[.,]\d+)(?:[eE][+-]?\d+)?)\s*(\S+)$/)
 if(!m||!Object.hasOwn(Chem.units,m[2])||!Object.hasOwn(Chem.units,to))Chem.fail('Проверь значение и обозначение единицы.')
 const [kind,f,o=0]=Chem.units[m[2]],[target,g,t=0]=Chem.units[to]
 if(kind!==target)Chem.fail('Размерности различны. Для перехода между величинами нужны дополнительные данные.')
 const base=Number(m[1].replace(',','.'))*f+o
 if(!Number.isFinite(base)||(!['U','E'].includes(kind)&&base<0)||(kind==='fraction'&&base>1))Chem.fail('Значение вне физического диапазона.')
 return (base-t)/g
}
