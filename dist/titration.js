function titrationInput(f,c,V,t,v,model){
 const values=composition([{f,n:c*V/1000,w:V/1000},{f:f==='NH3'?'HCl':'NaOH',n:t*v/1000,w:v/1000}])
 return {...values.input,model}
}
function derivative(rows){
 return rows.map((r,i)=>{
  const l=rows[Math.max(0,i-1)],h=rows[Math.min(rows.length-1,i+1)]
  return [r[0],(h[1]-l[1])/(h[0]-l[0])]
 })
}
if(typeof pages!=='undefined')pages.titrate=['Титрование',()=>experiment('Кривая титрования',
 field('f','Аналит','CH3COOH',['HCl','CH3COOH','NH3','H3PO4'])+
 field('c','Концентрация, моль/л','0.01')+field('V','Проба, мл','25')+
 field('t','Титрант, моль/л','0.01')+field('step','Порция, мл','0.25')+
 field('end','Индикатор','Фенолфталеин',['Фенолфталеин','Метиловый оранжевый','Бромтимоловый синий'])+
 field('eq','Измеренный объём первой эквивалентности, мл (необязательно)','')+modelField(),v=>{
 const c=number(v.c,1e-6,.5),V=number(v.V,.01,1000),t=number(v.t,1e-6,.5),step=number(v.step,.001,1000)
 const base=v.f==='NH3',ve=c*V/t,n=v.f==='H3PO4'?3:1
 const count=Math.ceil(ve*(n+.6)/step)
 if(count>600||count<10)throw Error('Для 10–600 точек выбери порцию около '+num(ve/50)+' мл.')
 const inputs=Array.from({length:count+1},(_,i)=>titrationInput(v.f,c,V,t,i*step,v.model))
 const unknown=v.eq.trim()?number(v.eq,.00001,1e6)*t/V:null
 runBatch(inputs,(results,out)=>{
  const rows=results.map((r,i)=>[step*i,r.ph]),d=derivative(rows),d2=derivative(d)
  const [a,b]=({'Фенолфталеин':[8.2,10],'Метиловый оранжевый':[3.1,4.4],'Бромтимоловый синий':[6,7.6]})[v.end]
  const target=(a+b)/2,j=rows.findIndex(r=>base?r[1]<=target:r[1]>=target)
  const end=j>0?(j-1+(target-rows[j-1][1])/(rows[j][1]-rows[j-1][1]))*step:null
  out.innerHTML='<small>Титрант · '+(base?'HCl':'NaOH')+'</small><h2>Vэкв = '+Array.from({length:n},(_,i)=>num(ve*(i+1))).join(' · ')+' мл</h2><p>Стехиометрические точки, не все скачки разрешимы. '+v.end+' · pH '+a+'–'+b+'. '+(end===null?'Середина перехода не пересечена.':'Середина интервала около '+num(end)+' мл. Отклонение от первой точки '+num((end/ve-1)*100)+' %. Интерполяция зависит от порции.')+'</p>'+
   (unknown?'<p>По измеренному V₁ получено C = Cт · V₁ / Vпр = '+num(unknown)+' моль/л.</p>':'')+
   '<select aria-label="График"><option>pH</option><option>dpH/dV, мл⁻¹</option><option>d²pH/dV², мл⁻²</option></select><div id="trace"></div>'
  const control=out.querySelector('select')
  function render(){
   const target=$('#trace');target.replaceChildren()
   graph(target,'Объём, мл',[control.value],[rows,d,d2][control.selectedIndex],(i,point)=>{
    point.innerHTML='<button type="button">Добавить порцию</button><p>'+num(rows[i][0])+' мл · '+(rows[i][1]<a?'Ниже перехода':rows[i][1]>b?'Выше перехода':'В области перехода')+'</p>'+report(results[i])
    const btn=point.querySelector('button')
    btn.disabled=i===count
    btn.onclick=()=>{const r=target.querySelector('[type=range]');r.value=i+1;r.dispatchEvent(new Event('input',{bubbles:true}))}
   })
  }
  control.onchange=render;render()
 })
},'Автоматическая серия и ручной шаг по ползунку. Для аммиака титрант HCl, для кислот NaOH. Разбавленные растворы, объёмы аддитивны, 1 л ≈ 1 кг воды. Производные — конечные разности. Интервалы индикаторов ориентировочные.')]
