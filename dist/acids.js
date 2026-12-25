function experiment(title,fields,compute,note=''){
 $('#surface').innerHTML='<section><h2>'+title+'</h2><form>'+fields+'<button>Рассчитать</button></form><p>'+note+'</p></section><article aria-live="polite"></article>'
 const form=$('form')
 function update(){
  activeWorker?.terminate()
  lastExperiment=null
  try{compute(Object.fromEntries(new FormData(form)), $('article'))}
  catch(e){$('article').textContent=e.message}
 }
 form.onsubmit=e=>{e.preventDefault();update()}
 form.onchange=update
 update()
}
pages.acids=['Кислоты и буферы',()=>experiment('Равновесный pH',
 field('f','Растворённое вещество','CH3COOH',Object.keys(reagents))+field('a','C(m), моль/кг','0.01')+
 field('second','Второй компонент','CH3COONa',Object.keys(reagents))+field('b','C(m), моль/кг','0.01')+modelField(),v=>{
 const a=number(v.a),b=number(v.b)
 const {input}=composition([{f:v.f,n:a,w:1},{f:v.second,n:b,w:0}])
 runBatch([{...input,model:v.model}],([r],out)=>{
  let approx
  if(v.f==='CH3COOH'&&a)approx=b&&v.second==='CH3COONa'?['pKₐ + lg(b/a)',Math.log10(b/a/K.acetate)]:!b?['½(pKₐ − lg a)',-.5*Math.log10(K.acetate*a)]:null
  if(v.f==='NaH2PO4'&&!b&&a)approx=['½(pKₐ₁ + pKₐ₂)',-.5*Math.log10(K.phos1*K.phos2)]
  if(v.f==='NH3'&&b&&a&&v.second==='NH4Cl')approx=['pKₐ(NH₄⁺) + lg(a/b)',Math.log10(a/b/K.ammonium)]
  if(!b&&a&&['HCl','NaOH'].includes(v.f))approx=v.f==='HCl'?['−lg a',-Math.log10(a)]:['14 + lg a',14+Math.log10(a)]
  out.innerHTML=(approx?'<p>Оценка pH = '+approx[0]+' ≈ '+num(approx[1])+'. Отклонение от численного решения '+num(Math.abs(r.ph-approx[1]))+'. В оценке a и b — введённые моляльности относительно 1 моль/кг. Опущены поправки на активности и вклад автопротолиза. Для слабой кислоты предполагается малая диссоциация.</p>':'')+report(r)
 })
},'Обе моляльности относятся к готовой смеси. Для одного компонента укажи 0 во втором поле.')]
