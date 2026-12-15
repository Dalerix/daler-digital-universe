varying vec2 vUv;
void main(){
  vec2 uv=(vUv-.5)*vec2(aspect,1.);
  float r=length(uv);
  float opening=ramp(-5.85,-5.1,t);
  float seed=opening*(1.-ramp(-4.8,-2.,t));
  float core=disk();
  vec3 c=vec3(.051,.084,.25)*exp(-r*5.)*born();
  c+=vec3(.34,.18,.65)*exp(-r*6.)*core;
  c+=vec3(1.,.59,.23)*core*(exp(-r*32.)*1.3+exp(-r*95.)*4.);
  c+=vec3(.42,.86,1.)*seed*(exp(-r*51.)*.5+exp(-r*360.)*12.);
  c+=vec3(.53,.78,1.)*(core+.44*seed)*exp(-abs(uv.y)*920.-abs(uv.x)*12.)*.53;
  float charge=ramp(60.,65.,t)*(1.-ramp(67.35,69.8,t));
  float flash=exp(-abs(t-67.39)*3.9);
  float ring=exp(-abs(r-blast(t)*.81)*126.);
  c+=vec3(.08,.35,1.)*charge*exp(-r*7.);
  c+=vec3(1.,.67,.33)*flash*(2.8*exp(-r*6.)+.4*ring+1.4*exp(-abs(uv.y)*107.));
  gl_FragColor=vec4(c,1.);
}
