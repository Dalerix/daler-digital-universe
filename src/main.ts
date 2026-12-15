import * as T from 'three'
import { atlas, count, particles, rand } from './geometry'
import { capture } from './capture'
import { bloom, screenVertex } from './post'
import { accelerator } from './accelerator'
import { neural } from './neural'
import networkVert from './network.vert?raw'
import networkFrag from './network.frag?raw'
import common from './common.glsl?raw'
import pointsVert from './points.vert?raw'
import pointsFrag from './points.frag?raw'
import dustFrag from './dust.frag?raw'
import skyFrag from './sky.frag?raw'

const canvas=document.querySelector('canvas')!
const info=document.querySelector('output')!
const context=canvas.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance'})
if(!context){
  info.value='WebGL 2 is required. Enable hardware acceleration or use a WebGL 2 browser.'
  throw new Error(info.value)
}
const renderer=new T.WebGLRenderer({canvas,context})
const scene=new T.Scene()
const camera=new T.PerspectiveCamera(42,1,.1,90)
camera.position.z=14
const post=bloom(renderer)
const uniforms={
  t:{value:-6},aspect:{value:1},unit:{value:1},density:{value:1},atlas:{value:atlas()}
}
function material(vert:string,frag:string,lag=0){
  return new T.ShaderMaterial({
    vertexShader:common+vert,fragmentShader:common+frag,
    uniforms:{...uniforms,lag:{value:lag}},transparent:true,
    depthWrite:false,depthTest:false,blending:T.AdditiveBlending
  })
}
const sky=new T.Mesh(new T.PlaneGeometry(2,2),material(screenVertex,skyFrag))
sky.frustumCulled=false
scene.add(sky)

const disk=new T.Mesh(new T.PlaneGeometry(21,21),material(`
varying vec2 vUv;
void main(){
  vUv=uv;
  vec3 p=incline(position*diskScale());
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`,dustFrag))
disk.material.side=T.DoubleSide
disk.material.forceSinglePass=true
scene.add(disk)

const stars=new T.BufferGeometry()
stars.setAttribute("position",new T.Float32BufferAttribute(Array.from({length:2600*3},()=>rand()),3))
const field=new T.Points(stars,material(`
varying vec3 l;
varying float big;
void main(){
  vec3 p=position;
  vec2 v=(p.xy-.5)*2.45;
  v=rot(.085*sin(phase()))*v+.053*p.z*vec2(cos(phase()*2.),sin(phase()));
  gl_Position=vec4(v,0.,1.);
  big=step(.979,p.z);
  float size=1.+pow(p.z,6.)*3.2+big*19.;
  gl_PointSize=max(1.,size*unit*.014);
  float pulse=.76+.24*sin(p.x*166.+phase()*floor(14.*p.z));
  l=mix(vec3(.28,.51,1.),vec3(1.,.76,.52),step(.79,p.x*p.z));
  l*=born()*pulse*(.15+.53*p.y+big);
}`,`
varying vec3 l;
varying float big;
void main(){
  vec2 p=abs(gl_PointCoord-.5);
  float r=length(p);
  float burst=exp(-r*22.)*2.+exp(-min(p.x,p.y)*98.-r*9.);
  gl_FragColor=vec4(l*mix(exp(-r*r*18.),burst,big),1.);
}`))
field.frustumCulled=false
scene.add(field)

// A sparse foreground shell keeps the depth cue alive while the main
// particles settle onto a surface. Use periodic orbits across the loop seam.
const drift=new T.BufferGeometry()
drift.setAttribute('position',new T.Float32BufferAttribute(Array.from({length:1560},()=>rand()),3))
const motes=new T.Points(drift,material(`
varying vec3 light;
varying float glyph,kind;
void main(){
  float a=position.x*tau+phase()*(1.+floor(position.z*2.));
  float y=sin(position.y*tau+sin(phase())*.23);
  vec3 p=vec3(cos(a)*8.,y*5.4,5.7*sin(a)+1.);
  p.xy=rot(.23*sin(phase()*3.))*p.xy;
  float nearSide=ramp(-5.,7.,p.z);
  glyph=floor(position.z*63.);
  kind=step(.64,position.z);
  gl_PointSize=unit*(.53+nearSide*.95)*mix(.052,.159,kind);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  light=mix(vec3(.25,.54,1.),vec3(1.,.66,.22),step(.9,position.z));
  light*=born()*(.065+.19*position.x)*(.33+.67*nearSide)*(.67+.33*sin(a*2.));
}`,pointsFrag))
motes.frustumCulled=false
scene.add(motes)

const geometry=particles()
function network(g:T.BufferGeometry,circuit:number) {
  const mat=material(networkVert,networkFrag)
  mat.uniforms.circuit={value:circuit}
  const mesh=new T.LineSegments(g,mat)
  mesh.frustumCulled=false
  scene.add(mesh)
  return mesh
}
const tracks=network(accelerator(geometry),1)
const synapses=network(neural(geometry),0)
const swarm=new T.Points(geometry,material(pointsVert,pointsFrag))
swarm.frustumCulled=false
scene.add(swarm)

// Two evaluations of the same trajectory give a short velocity streak.
// Only the fastest transitions need this pass.
const streaks=new T.BufferGeometry()
for(const [key,attr] of Object.entries(geometry.attributes)){
  const data=new Float32Array(24000*attr.itemSize)
  for(let i=0;i<24000;i++){
    const j=(i>>1)*attr.itemSize
    data.set(attr.array.subarray(j,j+attr.itemSize),i*attr.itemSize)
  }
  streaks.setAttribute(key,new T.BufferAttribute(data,attr.itemSize))
}
const trails=new T.LineSegments(streaks,material(pointsVert,
  'varying vec3 light;void main(){gl_FragColor=vec4(light,1.);}',.096))
trails.frustumCulled=false
scene.add(trails)

const params=new URLSearchParams(location.search)
const start=Number(params.get('t'))
let time=params.has('t')&&Number.isFinite(start)?Math.max(-6,start%78):-6
let paused=params.has("still"), debug=params.has("debug")
let quality=navigator.hardwareConcurrency<=4?.76:1
let format=params.has('portrait')?1:params.has('wide')?2:0
let message="",until=0,redraw=true
function notify(text:string){
  message=text
  until=performance.now()+2200
}
const recording=capture(canvas,notify)
let exportingLoop=false
function resize(){
  const ratio=recording.active?canvas.width/canvas.height:format===1?9/16:format===2?16/9:innerWidth/innerHeight
  const w=Math.min(innerWidth,innerHeight*ratio),h=w/ratio
  const scale=Math.min(devicePixelRatio,Math.sqrt(2800000/(w*h)))*Math.sqrt(quality)
  canvas.style.width=w+'px'
  canvas.style.height=h+'px'
  if(recording.active)return
  // Fixed capture presets use a full HD buffer even in a small preview window.
  const rw=format===1?1080:format===2?1920:Math.max(2,2*Math.round(w*scale/2))
  const rh=format===1?1920:format===2?1080:Math.max(2,2*Math.round(h*scale/2))
  renderer.setSize(rw,rh,false)
  redraw=true
  post.resize(canvas.width,canvas.height)
  uniforms.unit.value=canvas.height/(28*Math.tan(21*Math.PI/180))
  uniforms.aspect.value=camera.aspect=w/h
  camera.updateProjectionMatrix()
  geometry.setDrawRange(0,Math.round(count*quality))
  streaks.setDrawRange(0,Math.round(12000*quality)*2)
  uniforms.density.value=Math.pow(quality,-.56)
}
resize()
window.addEventListener("resize",resize)
window.addEventListener("keydown",e=>{
  if(e.repeat || e.ctrlKey || e.altKey || e.metaKey)return
  // Physical codes also work when the user has a Cyrillic keyboard layout.
  const k=e.code.startsWith('Key')?e.code.slice(3).toLowerCase():e.key.toLowerCase()
  redraw=true
  if(k==="v"&&!recording.active){format=(format+1)%3;resize()}
  if(k==="c"){
    if(e.shiftKey&&!recording.active){
      time=0
      last=performance.now()
      paused=false
      exportingLoop=true
    }else exportingLoop=false
    recording.toggle()
  }
  if(exportingLoop && recording.active && (k===" " || k==="r" || /^[1-5]$/.test(k)))return
  if(k===" "){e.preventDefault();paused=!paused}
  if(k==="r"){time=-6;paused=false}
  if(k==="h")debug=!debug
  if(k==="f"){
    const action=document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.()
    action?.catch(()=>notify("Fullscreen unavailable"))
  }
  if(/^[1-5]$/.test(k))time=[1,17,30,52,65][+k-1]
})
let last=performance.now(), stamp=last, frames=0, fps=0, slow=0, fast=0
let wasRecording=false
document.addEventListener('visibilitychange',()=>{
  last=stamp=performance.now()
  frames=0
})
function adapt(){
  // Require sustained load. Hysteresis prevents rapid changes on a 30 Hz display.
  if(recording.active || paused || document.hidden)return
  slow=fps<28?slow+1:0
  fast=fps>54?fast+1:0
  if(slow>=2 && quality>.44){
    quality=Math.max(.44,quality-.14)
    slow=0
    resize()
  }else if(fast>=9 && quality<1){
    quality=Math.min(1,quality+.07)
    fast=0
    resize()
  }
}
function frame(now:number){
  const dt=Math.max(0,Math.min(.15,(now-last)*.001))
  last=now
  if(!paused)time+=dt
  if(time>=78){
    time-=78
    if(exportingLoop&&recording.active)recording.toggle()
    exportingLoop=false
  }
  if(wasRecording&&!recording.active)resize()
  wasRecording=recording.active
  uniforms.t.value=time
  disk.visible=time<12.3||time>71
  tracks.visible=time>26.3&&time<44
  synapses.visible=time>47&&time<61.8
  trails.visible=(time>6&&time<14)||(time>21&&time<28.5)||(time>42&&time<49.5)||time>59
  if(!paused || redraw || recording.active){
    post.render(scene,camera)
    redraw=false
    frames++
  }
  if(now-stamp>1000){
    fps=frames*1000/(now-stamp)
    frames=0;stamp=now
    adapt()
  }
  const status=debug?`${time.toFixed(1)} s  ${fps.toFixed()} fps  ${geometry.drawRange.count}  ${canvas.width} × ${canvas.height}${paused?'  paused':''}`:""
  const label=now<until?message:status+(debug&&recording.active?"  REC":"")
  if(info.value!==label)info.value=label
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
