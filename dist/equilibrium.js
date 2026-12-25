'use strict'
// Molality basis, mol per kg of water. Acid ladders ordered by decreasing protonation.
const systems=[
 ['carbon',0,['CO₂*','HCO₃⁻','CO₃²⁻'],[K.carbon1,K.carbon2]],
 ['phosphate',0,['H₃PO₄','H₂PO₄⁻','HPO₄²⁻','PO₄³⁻'],[K.phos1,K.phos2,K.phos3]],
 ['acetate',0,['CH₃COOH','CH₃COO⁻'],[K.acetate]],
 ['nitrogen',1,['NH₄⁺','NH₃'],[K.ammonium]]
]
const models=['Идеал','Дэвис','Дебай — Хюккель']
function gamma(z,I,model){
 if(model===models[0])return 1
 const r=Math.sqrt(I)
 if(model===models[1])return 10**(-.509*z*z*(r/(1+r)-.3*I))
 if(model===models[2])return 10**(-.509*z*z*r)
 throw Error('Неизвестная модель активностей.')
}
function assertRange(x,min,max){
 if(!Number.isFinite(x)||x<min||x>max)throw Error('Проверь ввод. Диапазон от '+min+' до '+max+'.')
 return x
}
function calculate(input,ph,I){
 const model=input.model||'Идеал',g=z=>gamma(z,I,model),H=10**-ph
 let charge=0,total=0,strength=0,residual=0,ions=[]
 function add(name,z,m){
  if(!(m>=0&&Number.isFinite(m)))throw Error('Ошибка состава.')
  ions.push({name,z,m,a:m*g(z)})
  charge+=m*z;total+=m*Math.abs(z);strength+=m*z*z/2
 }
 add('H⁺',1,H/g(1));add('OH⁻',-1,K.water/H/g(-1))
 for(const [key,name,z] of [['na','Na⁺',1],['cl','Cl⁻',-1],['ca','Ca²⁺',2]])add(name,z,input[key]??0)
 for(const [key,z,names,ka] of systems){
  const w=[1]
  for(let i=0;i<ka.length;i++)w.push(w[i]*ka[i]*g(z-i)/(H*g(z-i-1)))
  const sum=w.reduce((x,y)=>x+y)
  const open=key==='carbon'&&input.gas!=null
  const m0=open?input.gas*K.gas:(input[key]??0)/sum
  let balance=0
  names.forEach((name,i)=>{const m=m0*w[i];balance+=m;add(name,z-i,m)})
  if(!open&&input[key])residual=Math.max(residual,Math.abs(balance/input[key]-1))
 }
 const adjustment=input.ph!=null?-charge:0
 if(adjustment)add(adjustment>0?'Na⁺ (рег.)':'Cl⁻ (рег.)',Math.sign(adjustment),Math.abs(adjustment))
 const ion=name=>ions.find(x=>x.name===name)
 const product=ion('Ca²⁺').a*ion('CO₃²⁻').a
 const si=key=>product>0?Math.log10(product/K[key]):null
 return {ph,ions,charge,total,strength,adjustment,residual,calcite:si('calcite'),aragonite:si('aragonite')}
}
function solve(input){
 for(const k of ['na','cl','carbon','ca','phosphate','nitrogen','acetate','gas'])if(input[k]!=null)assertRange(input[k],0,1)
 if(input.gas!=null&&input.carbon)throw Error('Для открытой системы задаётся давление вместо общего углерода.')
 if(input.ph!=null)assertRange(input.ph,0,14)
 let I=0
 for(let iteration=1;iteration<=100;iteration++){
  let lo=-2,hi=16,s
  for(let j=0;j<64;j++){
   s=calculate(input,input.ph??((lo+hi)/2),I)
   if(Math.abs(s.charge)<=1e-13*s.total)break
   if(s.charge>0)lo=s.ph
   else hi=s.ph
  }
  if(!input.model||input.model===models[0]||Math.abs(s.strength-I)<=1e-11*Math.max(I,1e-7)){
   if(Math.abs(s.charge)>1e-8*s.total||s.residual>1e-8)break
   if(input.model===models[2]&&s.strength>.001)throw Error('Для предельного закона выбери I ≤ 0,001 моль/кг.')
   if(input.model===models[1]&&s.strength>.1)throw Error('В лаборатории уравнение Дэвиса ограничено I ≤ 0,1 моль/кг.')
   return {...s,iteration}
  }
  I=iteration<12?s.strength:(I+s.strength)/2
 }
 throw Error('Нет сходимости. Проверь концентрации и условия.')
}

// Extent x > 0 means precipitation per kg of water. Negative x dissolves inventory.
function mineral(input){
 const {phase,solid=0}=input
 if(!['calcite','aragonite'].includes(phase))throw Error('Выбери фазу.')
 assertRange(solid,0,.1)
 const at=x=>solve({...input,ca:input.ca-x,carbon:input.gas==null?input.carbon-x:0})
 const initial=at(0),upper=input.gas==null?Math.min(input.ca,input.carbon):input.ca
 let lo=-solid,hi=upper
 const low=at(lo)
 if((low[phase]??-Infinity)<=0)return {initial,final:low,x:lo,remaining:0}
 for(let i=0;i<60;i++){
  const x=(lo+hi)/2,final=at(x)
  if(final[phase]!==null&&Math.abs(final[phase])<1e-9)return {initial,final,x,remaining:solid+x}
  if((final[phase]??-Infinity)>0)lo=x
  else hi=x
 }
 throw Error('Баланс осадка не сошёлся.')
}
