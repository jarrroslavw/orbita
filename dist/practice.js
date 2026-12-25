import * as T from './three.js?v=3e690ac7d180'

// World units and camera angles match the 2D annotations in app.js.
export function createPractice(scene,samples,redraw){
 const canvas=document.createElement('canvas')
 canvas.id='practiceGL'
 canvas.setAttribute('aria-hidden','true')
 const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true})
 const world=new T.Scene(),camera=new T.OrthographicCamera(-4,4,4,-4,.1,80)
 camera.position.z=20
 const group=new T.Group(),flip=new T.Group()
 flip.scale.y=-1;flip.add(group)
 const key=new T.DirectionalLight(0xfff3df,2.4),rim=new T.DirectionalLight(0x99ccff,3.8)
 key.position.set(-4,5,4);rim.position.set(4,2,-4)
 world.add(flip,key,rim,new T.HemisphereLight(0xdce9ff,0x899ac1,1.42))
 const sphere=new T.SphereGeometry(1,36,24),rod=new T.CylinderGeometry(1,1,1,20)
 const glass=new T.CylinderGeometry(1,1,1,48,1,true),box=new T.BoxGeometry()
 const vec=v=>new T.Vector3(...v),axis=vec([0,1,0])
 const pool=[],materials=new Map(),particles=new Map()
 let used=0
 function mesh(geo,p,size,color,opacity=1){
  const k=color+'/'+opacity
  if(!materials.has(k))materials.set(k,new T.MeshStandardMaterial({
   color,opacity,transparent:opacity<1,depthWrite:opacity===1,roughness:.31,metalness:.09,
   side:opacity<1?T.DoubleSide:T.FrontSide
  }))
  let m=pool[used]
  if(!m){m=new T.Mesh(geo,materials.get(k));pool.push(m);group.add(m)}
  used++;m.visible=true;m.geometry=geo;m.material=materials.get(k)
  m.quaternion.identity();m.position.set(...p);m.scale.set(...size);return m
 }
 function ball(p,r,c){mesh(sphere,p,[r,r,r],c)}
 function line(a,b,c,r=.04,opacity=1){
  const v=vec(b).sub(vec(a))
  if(v.length()<.0001)return
  mesh(rod,vec(a).lerp(vec(b),.5).toArray(),[r,v.length(),r],c,opacity).quaternion.setFromUnitVectors(axis,v.normalize())
 }
 function cloud(n,x,scale,phase){
  const k=n+':'+Math.sign(x)
  let points=particles.get(k)
  if(!points){
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(samples[n].flatMap(a=>a.slice(0,3)),3))
   geo.setAttribute('weight',new T.Float32BufferAttribute(samples[n].map(a=>a[4]),1))
   points=new T.Points(geo,new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    uniforms:{offset:{value:0},phase:{value:0},pixel:{value:1},level:{value:n}},
    vertexShader:`
    uniform float offset, phase, pixel, level;
    attribute float weight;
    varying vec4 tint;
    void main(){
     float d=2.*abs(offset);
     float ratio=exp(-abs(length(position+vec3(2.*offset,0.,0.))-length(position)));
     float intensity=(1.+phase*2.*ratio/(1.+ratio*ratio))/(1.+phase*exp(-d)*(1.+d+d*d/3.));
     bool positive=level==1.? (phase>=0. || position.x+offset<0.) :
         (level==2.?position.x>0.:position.x*position.y>0.);
     tint=vec4(positive?mix(vec3(.1,.38,1.),vec3(.5,.91,1.),weight):vec3(1.,.34,.08),.29*intensity*(.2+weight));
     gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
     gl_PointSize=pixel*(.85+1.15*weight);
    }`,
    fragmentShader:`varying vec4 tint;
    void main(){gl_FragColor=vec4(tint.rgb,tint.a*(1.-smoothstep(.1,.5,length(gl_PointCoord-.5))));}`
   }))
   particles.set(k,points);group.add(points)
  }
  points.visible=true;points.position.x=x;points.scale.setScalar(scale)
  const u=points.material.uniforms
  u.offset.value=x/scale;u.phase.value=phase;u.pixel.value=renderer.getPixelRatio()
 }
 function cell(t,z,c){
  const ramp=x=>Math.min(1,Math.max(0,x))
  for(const s of [-1,1]){
   const x=s*2,col=s<0?'#b8cee4':'#e88954'
   mesh(glass,[x,.52,0],[1.24,2.42,1.24],'#b4e3ff',.12)
   mesh(rod,[x,.77,0],[1.21,1.91,1.21],s<0?'#6da3bb':'#178dff',.13+.05*(3+Math.log10(s<0?z:c)))
   mesh(box,[x,0,0],[.54,2.65,.23],col)
   line([x,-1.3,0],[x,-2,0],'#9fb5cb')
   line([s*1.14,.36,0],[s*1.14,-1,0],'#b2d8fa',.14,.44)
   for(let j=0;j<4;j++){
    const a=1.6*j+.55
    ball([x+.78*Math.cos(a),.18+j*.37,.78*Math.sin(a)],.135,s<0?'#96aed0':'#218df9')
   }
   const f=ramp(t-1)
   ball([s*Math.min(1.14,.18+1.8*f),-1+Math.max(0,2.8*f-1.5),0],.1,s<0?'#ff8b67':'#84d7ff')
  }
  line([-1.14,-1,0],[1.14,-1,0],'#b2d8fa',.14,.44)
  line([-2,-2,0],[2,-2,0],'#b6cade')
  for(let i=0;i<2;i++)if(t>.55&&t<2.6)ball([-2+4*ramp((t-.65-i*.24)/1.56),-2,0],.105,'#ffb04a')
  ball([-2-.75*ramp(t),.4,.15],.16,'#a3b8cf')
  ball([2+.75*ramp(3-t),.4,.15],.16,t>2.9?'#ff8a45':'#2785ff')
 }
 scene.before(canvas)
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();canvas.hidden=true;redraw()})
 canvas.addEventListener('webglcontextrestored',()=>{canvas.hidden=false;redraw()})
 return {
  begin(w,h,unit,yaw,pitch){
   if(canvas.hidden||!w||!h)return false
   used=0;for(const m of pool)m.visible=false
   for(const p of particles.values())p.visible=false
   const d=Math.min(devicePixelRatio,2)
   if(renderer.getPixelRatio()!==d)renderer.setPixelRatio(d)
   if(canvas.width!==Math.floor(w*d)||canvas.height!==Math.floor(h*d))renderer.setSize(w,h,false)
   camera.left=-w/2/unit;camera.right=-camera.left;camera.top=.46*h/unit;camera.bottom=-.54*h/unit
   camera.updateProjectionMatrix();group.rotation.set(pitch,yaw,0,'XYZ')
   return true
  },
  ball,line,cloud,cell,
  lobe(v,c){
   const a=vec(v)
   mesh(sphere,a.clone().multiplyScalar(.52).toArray(),[.59,a.length()*.54,.59],c,.41).quaternion.setFromUnitVectors(axis,a.normalize())
  },
  draw(){renderer.render(world,camera)}
 }
}
