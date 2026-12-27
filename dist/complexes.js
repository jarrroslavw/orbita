// Conditional concentration balances: free ligand pool = L + protonated ligand.
function binding(M,L,n,beta,fraction,limit=Infinity){
 let a=0,b=L,r
 for(let i=0;i<100;i++){
  const pool=(a+b)/2,free=pool*fraction,ratio=beta*free**n
  const metal=Math.min(limit,M/(1+ratio)),bound=metal*ratio
  const residual=pool+n*bound-L
  r={free,metal,bound,protonated:pool-free,solid:metal===limit?Math.max(0,M-metal-bound):0,average:n*bound/M}
  if(Math.abs(residual)<=Math.max(1e-18,L*1e-12))return r
  if(residual>0)b=pool
  else a=pool
 }
 throw Error('Баланс лиганда не сошёлся.')
}
if(typeof pages!=='undefined')pages.complexes=['Комплексы',()=>experiment('Связывание лиганда',
 field('system','Модель','Cu²⁺ + NH₃',['Cu²⁺ + NH₃','Fe³⁺ + SCN⁻','Ca²⁺ + ЭДТА','Mg²⁺ + ЭДТА'])+
 field('M','Металл, ммоль/л','1')+field('L','Лиганд, ммоль/л','50')+field('ph','pH буфера для Cu','9')+
 field('alpha','Свободная доля Y⁴⁻ в несвязанной ЭДТА','1'),(v,out)=>{
 const cu=v.system.startsWith('Cu'),fe=v.system.startsWith('Fe'),mg=v.system.startsWith('Mg')
 $('[name=ph]').parentNode.hidden=!cu
 $('[name=alpha]').parentNode.hidden=cu||fe
 const M=number(v.M,1e-6,50)/1000,L=number(v.L,0,500)/1000,ph=cu?number(v.ph,0,14):7
 const n=cu?4:1,beta=cu?K.cu:fe?K.fe:10**(mg?8.79:10.69)
 const fraction=cu?1/(1+10**-ph/K.ammonium):fe?1:number(v.alpha)
 const limit=cu?K.cuoh/(K.water*10**ph)**2:Infinity
 const calc=l=>binding(M,l,n,beta,fraction,limit)
 const r=calc(L)
 out.innerHTML='<small>В комплексе · % всего металла</small><h2>'+num(100*r.bound/M)+' %</h2>'+
 table(['Форма','ммоль/л'],[['Свободный металл',num(1000*r.metal)],['Комплекс',num(1000*r.bound)],['Свободный активный лиганд',num(1000*r.free)],['Другие несвязанные формы лиганда',num(1000*r.protonated)],['В осадке',num(1000*r.solid)]])+
 '<a href="#system?example=competition">Ступенчатые равновесия и конкуренция →</a><p>Среднее число лигандов на атом металла во всей системе '+num(r.average)+'. β = '+num(beta)+'.</p><p>'+
 (cu?'Фиксированный pH, идеальный раствор. Только Cu²⁺, тетрааммин, NH₃/NH₄⁺ и Cu(OH)₂. Промежуточные комплексы и гидролиз исключены.':fe?'Учебная модель FeSCN²⁺ в кислой среде при подавленном гидролизе. Другие комплексы и протонирование не включены.':'20 °C, I = 0,1 М. Условная константа K′ = K · α. Доля Y⁴⁻ задаётся пользователем, 1 означает предельный случай. <a href="https://chem.libretexts.org/Bookshelves/Analytical_Chemistry/Analytical_Chemistry_2.1_by_David_Harvey/Analytical_Chemistry_2.1_%28Harvey%29/16%3A_Appendix/16.12%3A_Formation_Constants">Harvey · таблица K</a>')+
 '</p><a href="#constants">Источники</a>'+(mg?' · <a href="./#complex">Для сравнения — гидратация Mg²⁺ без ЭДТА</a>':'')
 graph(out,'Общий лиганд, ммоль/л',['В комплексе, %','В осадке, %','Свободно, %'],span(0,L||M*2).map(x=>{
  const y=calc(x);return [1000*x,100*y.bound/M,100*y.solid/M,100*y.metal/M]
 }),undefined,80)
},'Один растворимый комплекс MLₙ. Балансы решаются при заданной среде. Противоионы и буфер не моделируются, вывод относится к долям форм металла.')]
