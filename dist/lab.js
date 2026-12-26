const $=id=>document.getElementById(id),el=(tag,s)=>{let e=document.createElement(tag);if(s!=null)e.textContent=s;return e}
let elements,pack,selected,model,draft,mode,requestID=0,queryID=0,chosen=6
const names='Водород Гелий Литий Бериллий Бор Углерод Азот Кислород Фтор Неон Натрий Магний Алюминий Кремний Фосфор Сера Хлор Аргон Калий Кальций Скандий Титан Ванадий Хром Марганец Железо Кобальт Никель Медь Цинк Галлий Германий Мышьяк Селен Бром Криптон Рубидий Стронций Иттрий Цирконий Ниобий Молибден Технеций Рутений Родий Палладий Серебро Кадмий Индий Олово Сурьма Теллур Иод Ксенон Цезий Барий Лантан Церий Празеодим Неодим Прометий Самарий Европий Гадолиний Тербий Диспрозий Гольмий Эрбий Тулий Иттербий Лютеций Гафний Тантал Вольфрам Рений Осмий Иридий Платина Золото Ртуть Таллий Свинец Висмут Полоний Астат Радон Франций Радий Актиний Торий Протактиний Уран Нептуний Плутоний Америций Кюрий Берклий Калифорний Эйнштейний Фермий Менделевий Нобелий Лоуренсий Резерфордий Дубний Сиборгий Борий Хассий Мейтнерий Дармштадтий Рентгений Коперниций Нихоний Флеровий Московий Ливерморий Теннессин Оганесон'.split(' ')
const ru={783:'Водород',175:'Ацетат',176:'Уксусная кислота',177:'Ацетальдегид',180:'Ацетон',241:'Бензол',243:'Бензойная кислота',280:'Углекислый газ',281:'Угарный газ',297:'Метан',311:'Лимонная кислота',313:'Соляная кислота',338:'Салициловая кислота',612:'Молочная кислота',681:'Дофамин',702:'Этанол',712:'Формальдегид',750:'Глицин',753:'Глицерин',784:'Пероксид водорода',887:'Метанол',931:'Нафталин',944:'Азотная кислота',947:'Азот',962:'Вода',977:'Кислород',996:'Фенол',1004:'Фосфорная кислота',1049:'Пиридин',1118:'Серная кислота',1140:'Толуол',1176:'Мочевина',1183:'Ванилин',1983:'Парацетамол',2244:'Аспирин',2519:'Кофеин',3672:'Ибупрофен',5234:'Хлорид натрия',5793:'Глюкоза',5957:'АТФ',5988:'Сахароза',6115:'Анилин',6325:'Этилен',8254:'Диметиловый эфир',10112:'Карбонат кальция',24462:'Сульфат меди(II)',24823:'Озон',54670067:'Аскорбиновая кислота'}
const subs='₀₁₂₃₄₅₆₇₈₉',sub=s=>String(s||'').replace(/\d/g,x=>subs[x]),normal=s=>s.replace(/[₀-₉]/g,x=>subs.indexOf(x)).trim()
const props={3:'Атомная масса, а.е.м.',6:'Электроотрицательность',7:'Атомный радиус, пм',8:'Энергия ионизации, эВ',9:'Сродство к электрону, эВ',12:'Плавление, К',13:'Кипение, К',14:'Плотность, г/см³'}
const groups={'Alkali metal':'Щелочные металлы','Alkaline earth metal':'Щёлочноземельные','Transition metal':'Переходные металлы','Post-transition metal':'Постпереходные металлы',Nonmetal:'Неметаллы',Metalloid:'Металлоиды',Halogen:'Галогены','Noble gas':'Благородные газы',Lanthanide:'Лантаноиды',Actinide:'Актиноиды'}
const colors=['#ff957e','#ffcc75','#84befc','#77ded4','#b9e88a','#bba5fc','#ff99d6','#97eaff','#f7ac63','#db8aff']
const state={Solid:'Твёрдое',Gas:'Газ',Liquid:'Жидкость','Expected to be a Solid':'Твёрдое (прогноз)','Expected to be a Gas':'Газ (прогноз)'}
const E=z=>elements[z-1],sym=z=>E(z)?.[1]||'?',charge=n=>n?(Math.abs(n)>1?Math.abs(n):'')+(n<0?'−':'+'):''
function facts(dest,arr){$(dest).replaceChildren(...arr.map(([k,v])=>{let d=el('div');d.append(el('em',k),String(v||'—'));return d}))}
function cellPos(n){
let p=[2,10,18,36,54,86,118].findIndex(x=>n<=x)+1,i=n-[0,2,10,18,36,54,86][p-1]
return [p,i===1?1:p===1?32:i===2?2:p<4?i+24:p<6?i+14:i]}
function inspect(n,scroll=false){
chemistry.links($('elementLinks'),'element',n)
chosen=n;let a=E(n),[p,c]=cellPos(n),b=$('grid').children[n-1]
$('grid').querySelector('.on')?.classList.remove('on');b.classList.add('on')
if(scroll)$('strip').scrollLeft=b.offsetLeft-$('strip').offsetLeft-$('strip').clientWidth/2
let send=el('button','В конструктор');send.id='send';send.onclick=()=>{choose(n);location.hash='build'}
let mark=el('b',a[1]);mark.style.color=b.style.getPropertyValue('--h')
$('tile').replaceChildren(el('small','№ '+n+' · период '+p),mark,el('span',names[n-1]),el('p',a[2]),send,Object.assign(el('button','Орбитали в 3D'),{id:'studioTable'}))
facts('params',[['Категория',groups[a[15]]],['Группа',c<=2?c:c>=18?c-14:'f-серия'],['Протоны / электроны',n+' / '+n],['Конфигурация',a[5].replace('(predicted)','(прогноз)').replace(/([spdf])(\d+)/g,(_,l,k)=>l+k.replace(/\d/g,i=>'⁰¹²³⁴⁵⁶⁷⁸⁹'[i]))],['Степени окисления',a[10]],['Состояние',state[a[11]]],...Object.entries(props).map(([i,k])=>[k,a[i]]),['Открытие',a[16]==='Ancient'?'Древность':a[16]]])}
function colorize(){
let k=+$('color').value,vals=elements.map(a=>a[k]).filter(Boolean).map(Number).filter(Number.isFinite).sort((a,b)=>a-b)
$('scale').replaceChildren()
function key(s,col){let d=el('span'),i=el('i');i.style.background=col;d.append(i,s);$('scale').append(d)}
const hue=t=>'hsl('+(215-205*t)+' 85% 73%)'
if(k===15)Object.values(groups).forEach((s,i)=>key(s,colors[i]))
else{for(let f of [0,.25,.5,.75,1])key(String(vals[Math.floor(f*(vals.length-1))]),hue(f));key('Нет данных','#8993a2');$('scale').append('По рангу значения')}
elements.forEach((a,i)=>{let v=vals.indexOf(+a[k]);$('grid').children[i].style.setProperty('--h',k===15?colors[Object.keys(groups).indexOf(a[k])]:!a[k]||v<0?'#8993a2':hue(v/(vals.length-1)))})
inspect(chosen)}
function table(){
$('color').add(new Option('Семейства',15));for(let [k,v] of Object.entries(props))$('color').add(new Option(v,k))
elements.forEach(a=>{let n=+a[0],b=el('button'),[r,c]=cellPos(n);b.append(el('em',n),a[1]);b.style.gridArea=r+' / '+c;b.title=names[n-1];b.onclick=()=>inspect(n);$('grid').append(b);$('elem').add(new Option(a[1]+' · '+names[n-1],n))})
$('color').onchange=colorize;colorize()
$('find').oninput=()=>{let q=$('find').value.trim().toLowerCase().replace('йод','иод');if(!q)return
let a=elements.find(a=>a[1].toLowerCase()===q||a[0]===q)||elements.find(a=>names[+a[0]-1].toLowerCase().startsWith(q)||a[2].toLowerCase().startsWith(q));if(a)inspect(+a[0],true)}}
const label=p=>ru[p.CID]||p.Title||p.IUPACName||'CID '+p.CID
const saved=new Map()
let next=0
async function api(path){
let slot=Math.max(Date.now(),next);next=slot+290
await new Promise(r=>setTimeout(r,slot-Date.now()))
let res=await fetch(path.startsWith('https:')?path:base+path,{signal:AbortSignal.timeout(13000)})
if(res.status===404)return {}
if(!res.ok)throw Error('network')
return res.json()}
async function russian(q){
let url='https://www.wikidata.org/w/api.php?format=json&origin=*&action='
let data=await api(url+'wbsearchentities&language=ru&limit=5&search='+encodeURIComponent(q))
let hits=data.search||[],exact=hits.filter(x=>[x.label,x.match?.text].some(s=>s?.toLowerCase()===q.toLowerCase()));let ids=(exact.length?exact:hits).map(x=>x.id)
if(!ids.length)return []
let ans=await api(url+'wbgetentities&props=claims&ids='+ids.join('%7C'))
return ids.flatMap(i=>ans.entities?.[i]?.claims?.P662?.map(c=>Number(c.mainsnak?.datavalue?.value))||[]).filter(Number.isSafeInteger)}
function list(arr,msg){
$('status').textContent=msg;$('list').replaceChildren()
let offset=0
function more(){
for(let p of arr.slice(offset,offset+80)){
let b=el('button',label(p).slice(0,75));b.dataset.id=p.CID
b.append(el('em',sub(p.MolecularFormula)+'   ·   '+(p.source?'':'CID ')+p.CID+(p.dim?'   ·   '+p.dim+'D':'')))
b.onclick=()=>openMol(p);$('list').append(b)}
offset+=80
if(offset<arr.length){
 const next=el('button','Показать ещё')
 next.onclick=()=>{next.remove();more();highlight()}
 $('list').append(next)
}}
more();$('list').scrollTop=0;highlight()}
function highlight(){for(let b of $('list').children)b.classList.toggle('on',b.dataset.id===String(selected?.CID))}
async function openMol(p){
let key=++requestID
try{
if(!p.dim){
$('status').textContent='Загружаю координаты CID '+p.CID+'…'
for(let d of [3,2]){
let raw=(await api('cid/'+p.CID+'/JSON?record_type='+d+'d')).PC_Compounds?.[0]
if(key!==requestID)return
if(raw){let data=compact(raw);if(data){Object.assign(p,data);saved.set(p.CID,p);break}}}
if(!p.dim){$('status').textContent='В записи нет координат. Выбери другую структуру.';return}
$('status').textContent='PubChem · загружена структура CID '+p.CID}
if(!library.some(x=>x.CID===p.CID))library.push(p);selected=p;highlight();let item=$('list').querySelector('[data-id="'+p.CID+'"] em');if(item&&!item.textContent.endsWith('D'))item.textContent+='   ·   '+p.dim+'D'
if(mode==='db'){display(p);if(innerWidth<=780)$('viewport').parentNode.scrollIntoView({block:'start'})}
}catch(e){if(key===requestID)$('status').textContent='Не удалось получить координаты. Доступны структуры из подборки.'}}
function all(){queryID++;requestID++;$('query').value='';$('type').value='auto';list(library.length?library:pack,'Структур в подборке · '+(library.length||pack.length))}
async function search(e){
e.preventDefault();let q=normal($('query').value);if(!q)return all()
let ticket=++queryID;requestID++
let type=$('type').value
if(type==='cod'||/^cod\s*\d{7}$/i.test(q)){location.hash='cod?q='+encodeURIComponent(q);return}
if(type!=='rcsb'){await extendLibrary();if(ticket!==queryID)return}
if(type==='rcsb'){
let id=q.toUpperCase()
if(!/^[A-Z0-9]{1,5}$/.test(id))return list([],'Введи код компонента, например ATP.')
try{
let p=library.find(x=>x.CID==='PDB '+id)
if(!p){list([],'Запрашиваю координаты RCSB PDB…');let r=await fetch('https://files.rcsb.org/ligands/download/'+id+'_ideal.sdf',{signal:AbortSignal.timeout(13000)});if(!r.ok)throw Error();p=ligand(id,await r.text());library.push(p)}
if(ticket===queryID){list([p],'RCSB PDB');openMol(p)}
}catch{if(ticket===queryID)list([],'Нет доступной SDF-структуры для этого кода.')};return}
if(type==='auto')type=/^(CID\s*)?\d+$/i.test(q)?'cid':/^(?:[A-Z][a-z]?\d*)+$/.test(q)?'fastformula':'name'
let key=q.toLowerCase(),cid=+q.replace(/^cid\s*/i,'')
let local=pack.filter(p=>type==='cid'?cid===p.CID:type==='fastformula'?p.MolecularFormula===q:[p.Title,p.IUPACName,ru[p.CID]].some(x=>x?.toLowerCase()===key))
if(local.length&&type!=='fastformula'){list(local,'Найдено в подборке PubChem');openMol(local[0]);return}
if(type==='cid'&&(!Number.isSafeInteger(cid)||cid<=0)){list([],'Введи номер CID.');return}
let fallback=local.length?local:pack.filter(p=>[p.Title,ru[p.CID]].some(x=>x?.toLowerCase().includes(key)))
list(fallback,'Поиск в базе…')
try{
let ids=type==='cid'?[cid]:type==='name'&&/[а-яё]/i.test(q)?await russian(q):(await api(type+'/'+encodeURIComponent(q)+'/cids/JSON'+(type==='fastformula'?'?MaxRecords=24':''))).IdentifierList?.CID||[]
if(ticket!==queryID)return
ids=[...new Set(ids)].slice(0,24)
let missing=ids.filter(i=>!saved.has(i))
if(missing.length){let props=(await api('cid/'+missing.join(',')+'/property/'+fields+'/JSON')).PropertyTable?.Properties||[]
for(let p of props)saved.set(p.CID,p)}
if(ticket!==queryID)return
let arr=ids.map(i=>saved.get(i)).filter(Boolean)
if(!arr.length){list(fallback,fallback.length?'Близкие варианты из подборки':'Нет совпадений. Попробуй английское название или CID.');return}
list(arr,'PubChem · показано '+arr.length+(arr.length===24?' (первые результаты)':''))
if(arr.length===1||type==='fastformula')openMol(arr[0])
}catch(err){if(ticket===queryID)list(fallback,'Нет ответа от базы. Поиск в подборке · '+fallback.length)}}
async function start(){
;[elements,pack]=await Promise.all(['elements.json','pack.json'].map(p=>fetch(p).then(r=>r.json())))
let order=[2519,2244,241,702,5793,5234,54670067,962,5957,750,1118,24462]
pack.sort((a,b)=>(order.indexOf(b.CID)<0?0:100-order.indexOf(b.CID))-(order.indexOf(a.CID)<0?0:100-order.indexOf(a.CID)))
pack.forEach(p=>saved.set(p.CID,p));selected=pack[0]
table();editor();await prepareAtlas();all();route();window.addEventListener('hashchange',route)
$('all').onclick=all;$('db').querySelector('form').onsubmit=search}
window.addEventListener('DOMContentLoaded',start)
