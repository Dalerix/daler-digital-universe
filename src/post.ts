import * as T from 'three'

export const screenVertex = `
varying vec2 vUv;
void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`

// Keep linear intensity in the scene buffer. The pyramid blurs bright points
// over five radii before a single exposure pass on the output canvas.
export function bloom(renderer:T.WebGLRenderer) {
  const targets=Array.from({length:6},()=>new T.WebGLRenderTarget(1,1,{
    type:renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType,
    depthBuffer:false
  }))
  const scene=new T.Scene(), camera=new T.Camera()
  const input={value:targets[0].texture}, texel={value:new T.Vector2()}
  const reduce=new T.ShaderMaterial({
    uniforms:{inputTex:input,texel},vertexShader:screenVertex,
    fragmentShader:`
    varying vec2 vUv;
    uniform vec2 texel;
    uniform sampler2D inputTex;
    void main(){
      vec2 d=texel*.81;
      vec2 e=vec2(d.x,-d.y);
      vec3 c=texture2D(inputTex,vUv).rgb*4.;
      c+=texture2D(inputTex,vUv+d).rgb+texture2D(inputTex,vUv-d).rgb;
      c+=texture2D(inputTex,vUv+e).rgb+texture2D(inputTex,vUv-e).rgb;
      gl_FragColor=vec4(c*.125,1.);
    }`
  })
  const expose=new T.ShaderMaterial({
    uniforms:{pyramid:{value:targets.map(target=>target.texture)}},vertexShader:screenVertex,
    fragmentShader:`
    uniform sampler2D pyramid[6];
    varying vec2 vUv;
    void main(){
      vec3 c=texture2D(pyramid[0],vUv).rgb;
      c+=.39*texture2D(pyramid[1],vUv).rgb;
      c+=.28*texture2D(pyramid[2],vUv).rgb;
      c+=.24*texture2D(pyramid[3],vUv).rgb;
      c+=.28*texture2D(pyramid[4],vUv).rgb;
      c+=.36*texture2D(pyramid[5],vUv).rgb;
      c*=1.-smoothstep(.32,.85,length(vUv-.5))*.74;
      c=1.-exp(-c*1.23);
      gl_FragColor=vec4(pow(c,vec3(.84)),1.);
    }`
  })
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),reduce)
  quad.frustumCulled=false
  scene.add(quad)
  return {
    resize(w:number,h:number) {
      targets.forEach((target,i)=>target.setSize(Math.max(1,w>>i),Math.max(1,h>>i)))
    },
    render(world:T.Scene,view:T.Camera) {
      renderer.setRenderTarget(targets[0])
      renderer.render(world,view)
      quad.material=reduce
      for(let i=1;i<targets.length;i++){
        const prev=targets[i-1]
        input.value=prev.texture
        texel.value.set(1/prev.width,1/prev.height)
        renderer.setRenderTarget(targets[i])
        renderer.render(scene,camera)
      }
      quad.material=expose
      renderer.setRenderTarget(null)
      renderer.render(scene,camera)
    }
  }
}
