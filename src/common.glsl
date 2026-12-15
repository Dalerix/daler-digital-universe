uniform float t, aspect, unit, density;
const float tau = 6.2831853;
float sat(float x){return clamp(x,0.,1.);}
float ramp(float a,float b,float x){return smoothstep(a,b,x);}
mat2 rot(float a){
  float s=sin(a), c=cos(a);
  return mat2(c,s,-s,c);
}
float phase(){return t*tau/78.;}
float localTime(){return t>60.? t-78.:t;}
float portrait(){return 1.-ramp(.65,1.48,aspect);}
float born(){return ramp(-5.35,-.4,t);}
float disk(){
  return born()*(1.-ramp(6.4,12.3,t)+ramp(71.,78.,t));
}
float winding(float r){
  return 3.9*log(.64+r)+localTime()*(.088+.32/(r+1.));
}
vec3 incline(vec3 p){
  float s=localTime();
  p.yz=rot(-1.065+.013*s+.27*portrait())*p.yz;
  p.xy=rot(.285+.018*s+.66*portrait())*p.xy;
  return p;
}
float fitWide(){return min(1.,aspect/1.63);}
float splitChip(){
  return ramp(31.,35.7,t)*(1.-ramp(37.,41.,t));
}
float chipScale(){
  float vertical=portrait();
  return min(1.,aspect/1.54)*(.904+.041*cos(.54*(t-31.))-.09*splitChip()+vertical*(.23+.105*splitChip()));
}
vec3 chipPose(vec3 p,float k){
  float s=splitChip();
  float h=k<3.5?-2.16:k<4.5?-.72:k<5.5?.75:k<6.5?.28:2.12;
  p.z+=h*s-.25;
  p.xy=rot(mix(-.19+.57*sin((t-31.)*.205),1.34+.22*sin((t-31.)*.205),portrait()))*p.xy;
  p.yz=rot(-.69-.32*s+.09*sin((t-29.)*.57))*p.yz;
  p.xy=rot(.075+.08*portrait())*p.xy;
  p.y+=.65;
  return p*chipScale();
}
vec3 chipTint(float k,vec3 p) {
  if(k==1.||k==6.)return vec3(1.,.58,.14);
  if(k==5.)return vec3(.065,.64,.76);
  if(k==7.)return vec3(.4,1.,.92);
  if(k==8.)return mix(vec3(.055,.52,.27),vec3(.22,1.,.73),step(.5,fract(p.y*.966)));
  if(k==4.)return vec3(.14,.73,.46);
  return vec3(.06,.92,.4);
}
float brainScale(){return min(1.,aspect/1.136)*(.968+.05*cos(.59*(t-53.)));}
vec3 brainPose(vec3 p){
  p.yz=rot(-.3+.19*cos((t-51.)*.48))*p.yz;
  p.xz=rot(.96*sin((t-53.)*.253))*p.xz;
  p.xy=rot(.067*sin((t-49.)*.56))*p.xy;
  return p*brainScale()*(1.+.014*sin(t*3.2+p.y*.69));
}
float wave(vec3 p){
  float a=length(p-vec3(-1.6,.72,1.6))-t*2.7;
  return pow(.5+.5*cos(1.53*a),23.);
}
float blast(float u){return 1.-exp(-max(0.,u-67.35)*1.65);}
float back(float u){return ramp(70.,78.,u);}

float diskScale(){
  return mix(1.,.70,portrait())*(1.-.013*localTime())*mix(.22,1.,born());
}
vec3 titlePose(vec3 p){
  float a=t-17.;
  p.xz=rot(.42*sin(.26*a))*p.xz;
  p.yz=rot(.095*cos(.43*a))*p.yz;
  p.xy=rot(.032*sin(.42*a))*p.xy;
  p.x-=1.56*sin(.26*a)*fitWide();
  float closeUp=portrait()*(1.-ramp(12.75,16.3,t));
  float zoom=mix(1.,2.92,closeUp);
  p.x+=2.72*closeUp;
  return p*fitWide()*zoom*(.994+.042*sin(.55*a));
}

