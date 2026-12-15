varying vec2 vUv;
float hash(vec2 p){
  vec3 a=fract(p.xyx*vec3(.1031,.1030,.0973));
  a+=dot(a,a.yzx+33.33);
  return fract((a.x+a.y)*a.z);
}
float noise(vec2 p) {
  vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
float cloud(vec2 p) {
  float n=0., w=.51;
  for(int i=0;i<6;i++){
    n+=w*noise(p);
    p=mat2(1.73,1.17,-1.17,1.73)*p+3.2;
    w*=.51;
  }
  return n;
}
void main(){
  vec2 p=(vUv-.5)*21.;
  float r=length(p);
  vec2 q=rot(-winding(r))*p;
  float n=cloud(q*1.78);
  float grain=cloud(q*5.2+5.*n);
  float theta=atan(q.y,q.x);
  float arm=pow(.5+.5*cos(5.*theta+3.*n-1.5),2.);
  float dust=pow(n*.61+grain*.52,3.)*(.19+arm);
  vec3 c=mix(vec3(.17,.048,.54),vec3(.085,.34,.86),arm*n*1.36);
  c=mix(c,vec3(1.,.52,.14),1.-ramp(.25,2.14,r));
  c*=dust*(1.-ramp(3.,9.6,r))*1.65;
  c+=vec3(1.,.58,.25)*exp(-r*2.7)*1.2;
  gl_FragColor=vec4(c*disk(),1.);
}
