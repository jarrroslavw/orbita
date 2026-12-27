'use strict'
// Idealized directions only. No metric coordinates or experimental bond lengths.
function diamminesilver(){
 const atoms=[[47,0,0,0,1]],bonds=[]
 for(const sign of [-1,1]){
  const n=atoms.length
  atoms.push([7,sign*1.8,0,0,0])
  bonds.push([0,n,1])
  for(let j=0;j<3;j++){
   const angle=2*Math.PI*j/3+(sign===1?Math.PI/3:0)
   bonds.push([n,atoms.length,1])
   atoms.push([1,sign*(1.8+1/3),Math.sqrt(8/9)*Math.cos(angle),Math.sqrt(8/9)*Math.sin(angle),0])
  }
 }
 return {dim:3,atoms,bonds}
}
function ligandModel(s){
 if(!['Ag(NH3)2+','[Ag(NH3)2]+'].includes(s.form))return ''
 return '<details class="ligandView"><summary>Рассмотреть [Ag(NH₃)₂]⁺ в 3D</summary>'+
 '<small>Учебная модель · идеализированная</small>'+
 '<canvas tabindex="0" aria-label="Вращай модель стрелками или перетаскиванием"></canvas>'+
 '<div class="line"><button type="button">Центр · Ag⁺</button><button type="button">Доноры · 2 N</button><button type="button">Сброс</button></div>'+
 '<p>КЧ 2 · линейная координация · N–Ag–N 180°</p>'+
 '<p>'+num(1000*s.molal,7)+' ммоль/кг · '+num(100*s.fraction,6)+' % всего серебра · lg β₂ = '+num(s.beta,7)+'</p>'+
 '<p>Координаты построены в Orbita из идеальных направлений связей. Длины условны. Равновесие определяет количество формы, геометрия задана отдельно.</p>'+
 '<a href="https://chem.libretexts.org/Courses/University_of_California_Davis/Chem_124A%3A_Fundamentals_of_Inorganic_Chemistry/08%3A_Coordination_Chemistry/8.02%3A_Structure_and_Nomenclature_of_Coordination_Compounds/8.2.02%3A_Coordination_Numbers_and_Geometry/8.2.2.02%3A_Molecular_Examples" target="_blank" rel="noopener">Геометрия · UC Davis / LibreTexts ↗</a></details>'
}
document.addEventListener('toggle',event=>{
 const panel=event.target
 if(!panel.matches('.ligandView')||!panel.open)return
 if(panel.redraw){panel.redraw();return}
 const canvas=panel.querySelector('canvas'),buttons=panel.querySelectorAll('button')
 const scene=diamminesilver()
 const initial={angle:.32,tilt:-.4,zoom:1,labels:true,picked:[0]}
 const view={...initial}
 const style={color:n=>({1:'#e1e8fe',7:'#447aff',47:'#9eabbf'})[n],label:n=>({1:'H',7:'N',47:'Ag⁺'})[n]}
 const draw=panel.redraw=()=>paintStructure(canvas,scene,view,false,style)
 rotatePanel(canvas,view,draw)
 buttons[0].onclick=()=>{view.picked=[0];draw()}
 buttons[1].onclick=()=>{view.picked=[1,5];draw()}
 buttons[2].onclick=()=>{Object.assign(view,initial);draw()}
 new ResizeObserver(draw).observe(canvas)
 draw()
},true)
