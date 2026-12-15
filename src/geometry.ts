import * as T from 'three'

export const count = 50000
let seed = 1709
export function rand() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return seed / 4294967296
}
export const tau = 2 * Math.PI
export const normal = () => Math.sqrt(-2 * Math.log(1-rand())) * Math.cos(tau * rand())

// The same alphabet is used by every shape. Each attribute stores one cell index.
export const alphabet = Array.from("01ABCDEFGHIJKLMNOPQRSTUVWXYZ23456789+−*/=<>[]{}:;∑∆λπΣ∇∞⋅→%&#@?|")
const stream = "01 GPU::CUDA 1010 ∑AI NET→TCP/IPv6 RDMA ∆x=λ∇ 0110 ML 01 LLM NVLINK 110 MATMUL [DNN] ∞ 001 FFT ; CORE<AI> 1010 FABRIC 0001 "
export function code(i:number) {
  return Math.max(0,alphabet.indexOf(stream[(i+stream.length*1000)%stream.length].toUpperCase()))
}
export function atlas() {
  const c = document.createElement("canvas")
  c.width = c.height = 512
  const ctx = c.getContext("2d")!
  ctx.font = 'bold 53px Consolas, monospace'
  ctx.fillStyle = "#fff"
  ctx.textAlign = "center"
  ctx.textBaseline = "middle"
  alphabet.forEach((ch,i)=>ctx.fillText(ch, (i%8+.5)*64, (Math.floor(i/8)+.53)*64, 49))
  const tex = new T.CanvasTexture(c)
  tex.flipY = false
  tex.minFilter = T.LinearMipmapLinearFilter
  return tex
}

type XY = [number,number]
const D:XY[][] = [
  [[0,0],[.61,0],[.77,.035],[.90,.118],[.977,.23],[1,.36],[1,.64],[.977,.77],[.90,.882],[.77,.965],[.61,1],[0,1]],
  [[.28,.21],[.58,.21],[.675,.245],[.72,.35],[.72,.65],[.675,.755],[.58,.79],[.28,.79]]
]
const A:XY[][] = [
  [[0,1],[.36,0],[.69,0],[1.05,1],[.76,1],[.697,.80],[.346,.80],[.284,1]],
  [[.407,.602],[.523,.235],[.64,.602]]
]
const L:XY[][] = [[[0,0],[.28,0],[.28,.78],[.85,.78],[.85,1],[0,1]]]
const E:XY[][] = [[[0,0],[.89,0],[.89,.21],[.28,.21],[.28,.39],[.79,.39],[.79,.59],[.28,.59],[.28,.79],[.90,.79],[.90,1],[0,1]]]
const R:XY[][] = [
  [[0,0],[.63,0],[.79,.023],[.91,.094],[.965,.20],[.965,.36],[.917,.47],[.807,.553],[.74,.576],[1.025,1],[.711,1],[.471,.613],[.28,.613],[.28,1],[0,1]],
  [[.28,.207],[.58,.207],[.659,.233],[.689,.296],[.678,.36],[.619,.404],[.28,.404]]
]

function inside(x:number,y:number,loops:XY[][]) {
  let hit = false
  for(const loop of loops) {
    let [a,b] = loop.at(-1)!
    for(const [c,d] of loop){
      if((b>y)!=(d>y) && x < a+(c-a)*(y-b)/(d-b)) hit=!hit
      a=c; b=d
    }
  }
  return hit
}

// Grid-aligned glyphs on the front and return faces. Secondary points sample
// the bevel, rear wall and interior independently so the silhouette survives yaw.
function lettering() {
  const rows:number[][] = []
  const offsets = [0,1.03,2.20,3.18,4.21]
  ;[D,A,L,E,R].forEach((loops,l)=>{
    const X=(x:number)=>(x+offsets[l]-2.61)*2.81
    const Y=(y:number)=>(.5-y)*3.82
    for(let j=0;j<40;j++){
      for(let i=0;i<51;i++){
        const x=(i+.5)/48, y=(j+.5)/40
        if(inside(x,y,loops)) rows.push([X(x),Y(y),.47,1,code(i+j*29+l*47)])
      }
    }
    for(const loop of loops){
      let [a,b] = loop.at(-1)!
      for(const [c,d] of loop) {
        const length = Math.hypot(X(c)-X(a),Y(d)-Y(b))
        for(let i=0;i<length/.048;i++){
          const f=i*.048/length
          const x=X(a+(c-a)*f), y=Y(b+(d-b)*f)
          for(let z=0;z<=10;z++){
            rows.push([x,y,.45-z*.09,z===0?2:z===10?3:4,code(i+z*19+l*2)])
          }
        }
        a=c; b=d
      }
    }
  })
  const base=rows.length
  while(rows.length<count){
    const [x,y,z,k]=rows[Math.floor(rand()*base)]
    rows.push([x+normal()*.024,y+normal()*.024,k===1?rand()*.9-.45:z+normal()*.02,k===2?6:5,code(rows.length)])
  }
  for(let i=rows.length-1;i>0;i--){
    const j=Math.floor(rand()*(i+1))
    ;[rows[i],rows[j]]=[rows[j],rows[i]]
  }
  return rows
}

export function particles(){
  const g=new T.BufferGeometry()
  const galaxy=[], name=[], data=[]
  const title=lettering()
  for(let i=0;i<count;i++){
    const [x,y,z,k,ch]=title[i]
    name.push(x,y,z,k)
    data.push(rand(),rand(),rand(),ch)
    const r=.03+8.9*Math.pow(rand(),1.29)
    const arm=Math.floor(rand()*5)*tau/5
    const scatter=rand()<.23?1.2:.12+.08*rand()
    const a=arm+normal()*scatter + normal()*.18/(r+.14)
    galaxy.push(r,a,normal()*(.055+Math.exp(-r*1.25)*.4+rand()**6*.42+.012*r))
  }
  g.setAttribute("position",new T.Float32BufferAttribute(galaxy,3))
  g.setAttribute("title",new T.Float32BufferAttribute(name,4))
  g.setAttribute("meta",new T.Float32BufferAttribute(data,4))
  return g
}
