import * as T from 'three'
import { rand, count, code, tau } from './geometry'

type Point = [number,number,number]
type Path = [number,number][]

// The last component is the component family. Its height during disassembly
// is shared by the particles, circuit lines, register outlines and via columns.
export function accelerator(g:T.BufferGeometry) {
  const points:number[][]=[], line:number[]=[], attributes:number[]=[]
  function put(x:number,y:number,z:number,k:number,i=points.length){
    points.push([x,y,z,k,code(i)])
  }
  function segment(a:Point,b:Point,k:number,dist:number,seed:number,power:number){
    const len=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2])
    line.push(...a,...b)
    attributes.push(k,dist,seed,power,k,dist+len,seed,power)
    return len
  }
  function trace(path:Path,z:number,k:number,power=.4,spacing=.12) {
    let dist=0
    const seed=rand()
    for(let i=1;i<path.length;i++){
      const [x,y]=path[i-1], [u,v]=path[i]
      const len=segment([x,y,z],[u,v,z],k,dist,seed,power)
      for(let j=0;j<len/spacing;j++) {
        const f=j*spacing/len
        put(x+(u-x)*f,y+(v-y)*f,z,k,Math.round(dist/spacing)+j)
      }
      dist+=len
    }
  }
  function outline(x:number,y:number,w:number,h:number,z:number,k:number,power=.47,bevel=.045){
    const l=x-w/2,r=x+w/2,b=y-h/2,t=y+h/2,d=bevel
    trace([[l+d,b],[r-d,b],[r,b+d],[r,t-d],[r-d,t],[l+d,t],[l,t-d],[l,b+d],[l+d,b]],z,k,power)
  }
  function box(x:number,y:number,w:number,h:number,z:number,d:number,k:number,power=.5){
    outline(x,y,w,h,z,k,power)
    outline(x,y,w,h,z-d,k,power*.61)
    for(const a of [-1,1])for(const b of [-1,1]){
      const u=x+a*(w/2-.02),v=y+b*(h/2-.02)
      segment([u,v,z-d],[u,v,z],k,0,rand(),power)
    }
  }
  // Multilayer substrate, fine-pitch ball grid and clipped corners
  for(let i=0;i<4;i++)outline(0,0,11.4,7.65,-.09*i,0,.61,.24)
  for(let i=-39;i<=39;i++)for(let j=-26;j<=26;j++){
    if(Math.abs(i)<33 && Math.abs(j)<21 && (i+j)%3!==0)continue
    put(.14*i,.14*j,-.36,1)
  }
  for(const a of [-1,1])for(const b of [-1,1]){
    const cx=a*5.21,cy=b*3.34
    for(const radius of [.16,.235,.285]){
      const circle:Path=Array.from({length:33},(_,i)=>[cx+radius*Math.cos(tau*i/32),cy+radius*Math.sin(tau*i/32)])
      trace(circle,.04,1,.56)
    }
    // Angled buses fan out from the logic tile to the perimeter.
    for(let i=0;i<24;i++){
      const y=.11+i*.092, x=1.8+i*.114
      const end=2.82+(i%4)*.145
      trace([[1.41*a,y*b],[x*a,y*b],[(x+.42)*a,(y+.42)*b],[(x+.42)*a,end*b]],.045,2,.22,.14)
      put((x+.42)*a,end*b,.065,1)
    }
    for(let i=0;i<18;i++){
      const y=b*(.06+i*.117),x=4.48+.049*i
      trace([[a*3.32,y],[a*(x-.23),y],[a*x,y+b*.23],[a*5.5,y+b*.23]],.033,2,.38)
      put(a*5.5,y+b*.23,.05,1)
    }
    for(let i=0;i<11;i++){
      const x=a*(.08+.137*i)
      trace([[x,1.91*b],[x,2.6*b],[x+a*.31,2.91*b],[x+a*.31,3.63*b]],.04,2,.37)
    }
    for(let i=0;i<8;i++){
      const x=a*(2.04+.37*i)
      box(x,b*3.47,.23,.4,.145,.1,3,.27)
      for(const dy of [-.12,.12])trace([[x-.11,b*3.47+dy],[x+.11,b*3.47+dy]],.16,1,.6)
    }
    for(let i=0;i<7;i++){
      const y=b*(.21+.36*i)
      box(a*4.86,y,.42,.24,.18,.13,3,.4)
      trace([[a*4.71,y-.11],[a*4.71,y+.11]],.2,1,.45)
    }
  }
  // Interposer, HBM stacks and their etched rows
  box(0,0,8.73,5.37,.24,.14,4)
  for(const a of [-1,1]){
    for(let j=0;j<4;j++){
      const x=3.24*a,y=(j-1.5)*1.22
      box(x,y,1.56,1.04,.62,.31,5,.54)
      for(let n=1;n<=3;n++)outline(x,y,1.55,1.04,.32+.073*n,5,.22)
      for(let i=0;i<18;i++){
        const u=x+(i-8.5)*.074
        trace([[u,y-.4],[u,y+.4]],.63,5,i%5===0?.41:.13,.086)
      }
    }
  }
  // Twin silicon dies, grouped compute blocks, cache strips and clock spine
  box(0,0,4.52,4.89,.49,.19,6,.54)
  outline(0,0,4.39,4.76,.51,6,.65)
  for(const a of [-1,1]){
    box(a*1.05,0,2.01,4.36,.75,.22,7,.78)
    for(let i=0;i<4;i++)for(let j=0;j<8;j++){
      const x=a*(.34+.467*i),y=(j-3.5)*.516
      outline(x,y,.392,.443,.77,8,.47,.014)
      for(let l=0;l<5;l++)for(let m=0;m<6;m++)
        put(x+.062*(m-2.5),y+.072*(l-2),.785,8,i*6+m+l*17+j*11)
    }
    for(let j=0;j<46;j++){
      const y=(j-22.5)*.104
      trace([[a*2.08,y],[a*2.23,y]],.54,6,.47,.056)
    }
  }
  for(let i=0;i<3;i++)trace([[-.025+i*.025,-2.16],[-.025+i*.025,2.16]],.8,6,.84)
  const base=points.length
  while(points.length<count){
    const [x,y,z,k,ch]=points[Math.floor(rand()*base)]
    points.push([x+(rand()-.5)*.028,y+(rand()-.5)*.028,z-rand()*.042,k+10,ch])
  }
  for(let i=points.length-1;i>0;i--){
    const j=Math.floor(rand()*(i+1))
    ;[points[i],points[j]]=[points[j],points[i]]
  }
  const target=[], chars=[]
  for(let i=0;i<count;i++){
    const [x,y,z,k,ch]=points[i]
    target.push(x,y,z,k)
    chars.push(ch)
  }
  g.setAttribute("chip",new T.Float32BufferAttribute(target,4))
  g.setAttribute("chipCode",new T.Float32BufferAttribute(chars,1))
  const tracks=new T.BufferGeometry()
  tracks.setAttribute("position",new T.Float32BufferAttribute(line,3))
  tracks.setAttribute("trace",new T.Float32BufferAttribute(attributes,4))
  return tracks
}
