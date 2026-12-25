let webgl=null
async function initGPU(){
let surface=el('canvas');surface.id='gl';surface.setAttribute('aria-hidden','true')
try{
const T=await import('./three.js?v=3e690ac7d180')
const render=new T.WebGLRenderer({canvas:surface,alpha:true,antialias:true,powerPreference:'low-power'})
const world=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,1,10000)
camera.position.z=5000
const key=new T.DirectionalLight(0xfff5ed,2.35),rim=new T.DirectionalLight(0x9abaff,3.3)
key.position.set(-4,6,5);rim.position.set(4,2,-4)
world.add(key,rim,new T.HemisphereLight(0xe3efff,0x839bbd,1.27))
const group=new T.Group(),orb=new T.SphereGeometry(1,36,24),stick=new T.CylinderGeometry(1,1,1,14)
world.add(group)
const materials=new Map(),axis=new T.Vector3(0,1,0)
function mat(color){if(!materials.has(color))materials.set(color,new T.MeshPhongMaterial({color,specular:0x8a98ab,shininess:48}));return materials.get(color)}
let cursor=0,w,h
function mesh(geo,c){
let m=group.children[cursor++];if(!m){m=new T.Mesh(geo,mat(c));group.add(m)}
m.visible=true;m.geometry=geo;m.material=mat(c);return m}
function rod(a,b,width,color){
let d=b.clone().sub(a),L=d.length();if(!L)return
let m=mesh(stick,color);m.position.copy(a).lerp(b,.5);m.scale.set(width,L,width);m.quaternion.setFromUnitVectors(axis,d.normalize())}
webgl=(W,H,S,pos,bars)=>{
if(w!==W||h!==H){w=W;h=H;render.setPixelRatio(Math.min(2,devicePixelRatio));render.setSize(w,h,false);Object.assign(camera,{left:0,right:w,top:h,bottom:0});camera.updateProjectionMatrix()}
cursor=0
let vs=pos.map(p=>new T.Vector3(p.x,h-p.y,p.z*S))
for(let a of pos){let m=mesh(orb,palette(a.n));m.position.copy(vs[a.i]);m.scale.setScalar(a.r)}
for(let {i,j,x,y,width,hot} of bars){
let delta=new T.Vector3(x,-y,0),a=vs[i].clone().add(delta),b=vs[j].clone().add(delta)
rod(a,b,width*.55,hot?'#ff7a38':model.cell?'#657998':'#a5b5cd')}
for(let i=cursor;i<group.children.length;i++)group.children[i].visible=false
render.render(world,camera)}
surface.addEventListener('webglcontextlost',()=>{webgl=null;surface.remove();invalidate()})
canvas.before(surface);invalidate()
}catch{surface.remove();webgl=null;invalidate()}}
initGPU()
