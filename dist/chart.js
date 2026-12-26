'use strict'
function saveFile(filename,data,type){
 const a=document.createElement('a')
 a.download=filename
 a.href=URL.createObjectURL(data instanceof Blob?data:new Blob([data],{type}))
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
function graph(out,xName,names,rows,inspect=()=>{},start=0){
 $('article').chartData={xName,names,rows}
 const box=document.createElement('div')
 out.append(box)
 const colors=['#ff9165','#8fc7ff','#69e0b0','#de9afa','#f6d06a']
 box.innerHTML='<div class="line curves">'+names.map((n,i)=>'<label style="color:'+colors[i]+'"><input type="checkbox" checked>'+esc(n)+'</label>').join('')+'</div><label class="log"><input type="checkbox"> lg Y (только положительные)</label><div class="plot"></div><label>Точка на графике<input type="range" min="0" max="'+(rows.length-1)+'" value="'+start+'"></label><output></output><div class="line"><button>SVG</button><button>PNG</button><button>CSV</button></div><div class="point"></div>'
 const q=s=>box.querySelector(s),range=q('input[type=range]'),checks=[...box.querySelectorAll('.curves input')]
 function draw(){
  const index=+range.value,row=rows[index],log=q('.log input').checked
  const yval=v=>v==null?null:log?(v>0?Math.log10(v):null):v
  const values=rows.flatMap(r=>r.slice(1).map((v,i)=>checks[i].checked?yval(v):null)).filter(Number.isFinite)
  const min=values.length?Math.min(0,...values):0,max=values.length?Math.max(...values):1
  const X=j=>80+560*j/(rows.length-1),Y=y=>260-210*(y-min)/(max-min||1)
  let svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 680 385" width="680" height="385" role="img" aria-label="'+esc(xName+' · '+names.join(', '))+'" font-family="Arial" font-size="17" fill="#c6d6ee"><rect width="100%" height="100%" fill="#0b121e"/>'
  for(let k=0;k<=4;k++){
   const j=Math.round(k*(rows.length-1)/4)
   svg+='<path d="M80 '+(260-k*52.5)+'H640" stroke="#29384e"/><text x="74" text-anchor="end" y="'+(265-k*52.5)+'">'+num(min+(max-min)*k/4,3)+'</text><text x="'+X(j)+'" y="286" text-anchor="middle">'+num(rows[j][0],4)+'</text>'
  }
  svg+='<text x="360" text-anchor="middle" y="316">'+esc(xName)+'</text><text x="12" y="24">'+(log?'lg Y':'Y')+'</text>'
  names.forEach((name,i)=>{
   if(!checks[i].checked)return
   let line='',move=true
   rows.forEach((r,j)=>{
    const y=yval(r[i+1])
    if(!Number.isFinite(y)){move=true;return}
    line+=(move?'M':'L')+X(j)+' '+Y(y);move=false
   })
   svg+='<path d="'+line+'" stroke="'+colors[i]+'" stroke-width="3" fill="none"/><text x="'+(18+330*(i%2))+'" y="'+(344+26*Math.floor(i/2))+'" fill="'+colors[i]+'">'+esc(name)+'</text>'
  })
  q('.plot').innerHTML=svg+'<path d="M'+X(index)+' 35V261" stroke="#ffffff99" stroke-dasharray="4 4"/></svg>'
  q('output').innerHTML=table([xName,'Значение Y'],names.map((n,i)=>[n,num(row[i+1],7)]).concat([[xName,num(row[0])]]))
  inspect(index,q('.point'))
 }
 box.oninput=draw
 q('.plot').onclick=e=>{
  const r=q('svg').getBoundingClientRect()
  range.value=Math.round(((e.clientX-r.left)*680/r.width-80)*(rows.length-1)/560);draw()
 }
 box.querySelectorAll('button').forEach(button=>button.onclick=()=>{
  const svg=q('svg').outerHTML
  if(button.textContent==='CSV')return saveFile('orbita.csv',[[xName,...names],...rows].map(r=>r.join(';')).join('\n'),'text/csv')
  if(button.textContent==='SVG')return saveFile('orbita.svg',svg,'image/svg+xml')
  const im=new Image()
  im.onload=()=>{
   const c=document.createElement('canvas');c.width=1360;c.height=770
   c.getContext('2d').drawImage(im,0,0,c.width,c.height)
   c.toBlob(b=>saveFile('orbita.png',b))
  }
  im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)
 })
 draw()
}
const span=(a,b,n=80)=>{
 if(!(b>a))throw Error('Верхняя граница должна быть больше нижней.')
 return Array.from({length:n+1},(_,i)=>a+(b-a)*i/n)
}
pages.graph=['Диаграммы',()=>experiment('Доли форм',field('system','Система','Фосфат',['Карбонат','Фосфат','Ацетат','Аммоний'])+field('lo','pH от','0')+field('hi','pH до','14'),v=>{
 const [key,,names]=systems[['Карбонат','Фосфат','Ацетат','Аммоний'].indexOf(v.system)]
 const cases=span(number(v.lo,0,14),number(v.hi,0,14),140).map(ph=>({[key]:.001,ph}))
 runBatch(cases,(results,out)=>{
  const rows=results.map(r=>[r.ph,...names.map(n=>r.ions.find(i=>i.name===n).m/.001)])
  out.innerHTML='<h2>Доля α от 0 до 1</h2>'
  graph(out,'pH',names,rows,(i,point)=>{
   const fractions=rows[i].slice(1),max=Math.max(...fractions)
   point.textContent='Преобладает '+names[fractions.indexOf(max)]+' · Σα = '+num(fractions.reduce((a,b)=>a+b))
  },70)
  out.insertAdjacentHTML('beforeend','<p>Пересечения соседних форм при pH = pKₐ: '+systems.find(s=>s[0]===key)[3].map(k=>num(-Math.log10(k))).join(' · ')+'</p>')
 })
},'Идеальная модель, 25 °C. Доля αᵢ = Cᵢ / CΣ. Диапазон задаёт масштаб. Нажми на график или двигай ползунок.')]
