import * as T from 'three'
import { count, rand, code, tau } from './geometry'

const {sin,cos,abs,exp,pow}=Math
const bell=(x:number)=>exp(-x*x)
type Node=[number,number,number,number,number]

// A superellipsoid per hemisphere. The medial wall is flatter than the
// lateral surface. Warp the sulci in object space so neighboring rows agree.
function cortex(u:number,v:number,side:number,i:number):Node {
  const ax=sin(u),ay=cos(u)*cos(v),az=cos(u)*sin(v)
  const x=4.66*Math.sign(ax)*pow(abs(ax),.91)
  const base=3.14*Math.sign(ay)*pow(abs(ay),.90)
  const y=base+.72-.23*ax-.53*ax*ax+
    Math.max(0,-ay)*(1.43*bell((x+2.67)/1.13)+1.05*bell((x-2.39)/1.63))
  const z=az>=0?3.09*pow(az,.8):.66*az
  const a=x+.26*sin(3*y+1.3*z)+.16*cos(2.72*z-1.3*x)
  const b=y+.28*sin(x*2.53+.75*z)+.12*sin(3.4*z+x)
  const c=z+.18*sin(2.85*x-2.15*y)
  const field=sin(3.15*a+.55*b)*cos(2.8*b+1.2*c)+sin(2.56*c-1.6*b)*.54+.37*cos(3.94*a-1.4*c)
  const groove=bell(field*3.6)
  const lateral=bell((y+.1-.23*x+.21*sin(x*1.8))/.17)*bell((x+.7)/2.7)
  const central=bell((x-.33*y+.22*sin(y*3))/.19)*bell((y-2.52)/1.53)
  const depth=.29*groove+.31*lateral+.33*central+.052*sin(5*a+4*b)
  return [x-depth*ax,y-depth*ay,side*(.8+z-depth*az),Math.max(.1,1-depth*2.1),code(i)]
}

export function neural(g:T.BufferGeometry){
  const samples:Node[]=[]
  for(const side of [-1,1]){
    for(let j=0;j<123;j++){
      const u=Math.PI*((j+.5)/123-.5)
      const n=Math.max(9,Math.round(225*cos(u)))
      for(let i=0;i<n;i++){
        const v=tau*i/n
        samples.push(cortex(u+.018*sin(v*5+u*4),v,side,i+31*j))
      }
    }
    // Fine cerebellar folia below the occipital lobe.
    for(let j=0;j<32;j++){
      const u=Math.PI*((j+.5)/32-.5)
      const n=Math.ceil(104*cos(u))
      for(let i=0;i<n;i++){
        const v=tau*i/n
        const x=1.64*cos(v)*cos(u)
        samples.push([2.04+x,-2.04+.97*sin(u)+.23*x+.035*sin(9*v),
          side*(.96+.94*sin(v)*cos(u)),.54+.18*cos(1.9*j),code(i+j*17)])
      }
    }
  }
  // Tapered brainstem, curved down and posteriorly.
  for(let j=0;j<42;j++){
    const q=j/41,r=.3+.34*(1-q)+.19*bell((q-.35)*8)
    for(let i=0;i<40;i++){
      const a=tau*i/40
      samples.push([.08+1.06*q*q+r*cos(a),-1.4-2.73*q+.09*sin(a),r*sin(a),.62,code(j+i*23)])
    }
  }
  const surface=samples.length
  while(samples.length<count){
    const [x,y,z]=samples[Math.floor(rand()*surface)], f=.23+.75*rand()
    samples.push([x*f,y*f,z*f,-1,code(samples.length)])
  }
  for(let i=samples.length-1;i>0;i--){
    const j=Math.floor(rand()*(i+1))
    ;[samples[i],samples[j]]=[samples[j],samples[i]]
  }

  const coords=[], indices=[], chars=[], nodeCount=3600
  for(let i=0;i<count;i++){
    const [x,y,z,w,ch]=samples[i]
    coords.push(x,y,z,w)
    chars.push(ch)
    if(i<nodeCount)indices.push(x,y,z)
  }
  g.setAttribute("brain",new T.Float32BufferAttribute(coords,4))
  g.setAttribute("neuroCode",new T.Float32BufferAttribute(chars,1))

  // Spatial hash for local synapses, plus a sparse set of long axons.
  const bins=new Map<number,number[]>(),paths:number[]=[],signals:number[]=[]
  const key=(x:number,y:number,z:number)=>Math.floor(x*1.52)+32*Math.floor(y*1.52)+1024*Math.floor(z*1.52)
  for(let i=0;i<nodeCount;i++){
    const [x,y,z]=samples[i], id=key(x,y,z)
    const candidates:number[]=[]
    for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(let c=-1;c<=1;c++){
      const group=bins.get(id+a+b*32+c*1024)
      if(group)candidates.push(...group)
    }
    const dist=(j:number)=>(x-samples[j][0])**2+(y-samples[j][1])**2+(z-samples[j][2])**2
    candidates.sort((a,b)=>dist(a)-dist(b))
    const neighbors=candidates.slice(0,5)
    if(i>0 && rand()<.15)neighbors.push(Math.floor(i*rand()))
    for(const j of neighbors){
      const d=Math.sqrt(dist(j))
      if(d>.97 && j!==neighbors.at(-1))continue
      const r=rand()
      paths.push(x,y,z,...indices.slice(j*3,j*3+3))
      signals.push(0,d,r,1,d,d,r,1)
    }
    if(!bins.has(id))bins.set(id,[])
    bins.get(id)!.push(i)
  }
  const links=new T.BufferGeometry()
  links.setAttribute("position",new T.Float32BufferAttribute(paths,3))
  links.setAttribute("trace",new T.Float32BufferAttribute(signals,4))
  return links
}
