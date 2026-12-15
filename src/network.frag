uniform float circuit;
varying vec3 color;
varying vec3 source;
varying vec3 flow;
void main(){
  float head=fract((flow.x-t*flow.z)/5.6+flow.y);
  float flash=exp(-head*45.);
  vec3 c=color*(.66+flash*5.);
  if(circuit<.5){
    float pulse=wave(source);
    c+=color*pulse*1.9+vec3(1.,.63,.25)*color.b*flash*5.5;
  }
  gl_FragColor=vec4(c,1.);
}
