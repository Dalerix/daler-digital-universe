attribute vec4 meta, title, chip, brain;
attribute float chipCode, neuroCode;
uniform float lag;
varying vec3 light;
varying float glyph, kind;
void main(){
  float tail=lag*float(gl_VertexID%2);
  float u=t-tail;
  float r=position.x;
  float d=meta.x, e=meta.y, f=meta.z;
  float delay=.75*d+.25*f;
  float gather=ramp(6.+2.*delay,12.9+delay,u);
  float spin=ramp(5.8+delay,11.8+delay,u);
  if(t>60.){spin=0.;gather=0.;}
  float turbulence=sin(gather*3.14159);
  float a=position.y+winding(r)+spin*(3.+3.*e)+.093*sin(2.9*r+position.y);
  vec3 p=vec3(rot(a)*vec2(r,0.),position.z);
  p.z+=.095*sin(a*3.+r+.4*localTime())*r*.14;
  p=incline(p*diskScale()*(1.-.78*spin));
  vec3 galaxy=p;
  vec3 scatter=vec3(sin(f*94.+u*.95),sin(d*51.+u*.77),cos(e*45.+u*1.2));
  vec3 letter=titlePose(title.xyz);
  p=mix(p,letter,gather)+turbulence*scatter*(.21+e*.98);
  // Gather the spiral arms into a group of traveling waves. The envelope
  // and its derivative vanish at both endpoints of each transfer.
  float ribbon=position.y+.87*p.x-.97*u;
  p.yz+=turbulence*turbulence*vec2(sin(ribbon),cos(ribbon))*(1.1+.14*r);
  p.y+=turbulence*.67*sin(.7*p.x+u);

  float arm=.5+.5*cos(position.y*5.);
  vec3 blue=mix(vec3(.16,.26,1.),vec3(.26,.79,1.),d);
  vec3 milky=mix(vec3(.45,.16,1.),blue,arm);
  milky=mix(milky,vec3(1.,.58,.23),1.-ramp(.32,2.3,r));
  if(e>.918) milky=mix(milky,vec3(1.,.77,.47),.85);
  if(f>.91) milky=mix(milky,vec3(.82,.91,1.),.8);
  float twinkle=.76+.24*sin(phase()*(20.+floor(e*40.))+d*211.);
  float edge=1.-ramp(6.+e*1.8,9.,r);
  float power=(.33+f*f*1.17)*edge*twinkle;
  float isText=step(.865,d);
  float size=mix(.014+.043*e*e,.115+.05*f,isText);
  kind=isText;
  glyph=meta.w;
  vec3 col=milky*power*mix(1.,.71,isText);

  float layer=title.w;
  float face=1.-step(1.5,layer);
  float outline=step(1.5,layer)*(1.-step(2.5,layer));
  float side=step(3.5,layer)*(1.-step(4.5,layer));
  float text=face+side+outline;
  float sweep=exp(-pow(abs(title.x-2.5*(u-17.)),2.)*.62);
  vec3 ink=mix(vec3(.15,.19,.95),vec3(.12,.76,1.),.5+.5*sin(.53*title.x+.78*title.y+.4));
  ink=mix(ink,vec3(.56,.97,1.),.49*face+.7*outline);
  if(e>.971) ink=vec3(1.,.63,.21);
  float brightness=.12+.21*d+.24*step(layer,3.)+.43*face+.37*outline;
  if(layer==5.) brightness*=.44;
  if(layer==6.) brightness*=1.9;
  col=mix(col,ink*brightness*(.7+.5*f+.6*sweep),gather);
  kind=mix(kind,text,gather);
  size=mix(size,mix(.017+.023*d,.105-.02*outline,text)*max(.438,fitWide()*(1.+1.92*portrait()*(1.-ramp(12.75,16.3,t)))),gather);
  float trail=turbulence;
  if(t>21.){
    float build=ramp(21.+delay*1.25,27.1+delay*1.2,u);
    float melt=sin(build*3.14159);
    float k=mod(chip.w,10.);
    vec3 board=chipPose(chip.xyz,k);
    vec3 plume=scatter*(.47+2.1*d);
    plume.xy=rot(1.8*build)*plume.xy;
    p=mix(p,board,build)+melt*plume;
    float fold=p.x*.66+chip.x*.13+u*1.06;
    p.yz=rot(melt*(fold-26.))*p.yz;
    p.yz+=melt*vec2(sin(fold),cos(fold))*1.48;
    float etched=(1.-step(9.,chip.w))*step(.24,d);
    float signal=pow(.5+.5*cos(4.*length(chip.xy)-5.*u),14.);
    vec3 green=chipTint(k,chip.xyz);
    float energy=(chip.w>9.?.21:.62)*(.46+f*.73+signal*.8);
    if(k==1.)energy*=.58;
    energy*=1.-.32*portrait();
    col=mix(col,green*energy,build);
    size=mix(size,mix(.032+.023*f,.107,etched)*max(.46,chipScale()),build);
    kind=mix(kind,etched,build);
    glyph=mix(glyph,chipCode,step(.5,build));
    trail+=melt;
  }
  if(t>42.){
    float grow=ramp(42.+delay*1.36,48.1+delay*1.14,u);
    float melt=sin(grow*3.14159);
    vec3 node=brainPose(brain.xyz);
    float pulse=wave(brain.xyz);
    float front=ramp(-3.5,3.5,node.z);
    float shell=step(0.,brain.w);
    float symbol=step(.33,d)*shell;
    float neuron=1.-step(3600.,float(gl_VertexID)/(lag>0.?2.:1.));
    symbol*=1.-neuron;
    vec3 nerve=mix(vec3(.35,.075,.94),vec3(.045,.61,1.),front);
    nerve=mix(nerve,vec3(.31,.93,1.),pulse*.35);
    float fire=pulse*neuron;
    nerve=mix(nerve,vec3(1.,.43,.08),sqrt(fire));
    float intensity=mix(.16,.13+.61*brain.w,shell)*(.24+.81*front)*(.5+.56*f+.44*pulse);
    // Recessed folds remain darker than the crowns even under a pulse.
    intensity*=mix(.57,.95,front)*mix(1.,.19+.91*ramp(.18,.95,brain.w),shell);
    intensity+=neuron*(.36+1.48*pulse);
    intensity*=1.-.25*portrait();
    col=mix(col,nerve*intensity,grow);
    p=mix(p,node,grow)+scatter*melt*(.28+1.76*f);
    float path=chip.x*.5+chip.y*.55;
    vec3 arc=vec3(3.7*sin(path),2.7*cos(path*2.+u*.6),2.1*cos(path));
    arc.xy=rot((u-45.)*.75)*arc.xy;
    p=mix(p,arc+scatter*(.27+.66*f),.78*pow(melt*melt,2.));
    size=mix(size,(mix(.028+.025*f,.112,symbol)+neuron*(.049+.053*pulse))*max(.59,brainScale()),grow);
    kind=mix(kind,symbol,grow);
    glyph=mix(glyph,neuroCode,step(.52,grow));
    trail+=melt;
  }
  if(t>59.){
    float collapse=ramp(59.+delay*1.24,63.4+delay,u);
    float explosion=blast(u);
    float reform=back(u);
    float crush=1.-ramp(65.77,67.39,u);
    float polar=d*2.-1., angle=fract(e+d*34.78)*tau+.67*(u-64.);
    vec3 dir=vec3(rot(angle)*vec2(sqrt(max(0.,1.-polar*polar)),0.),polar);
    dir.yz=rot(.49)*dir.yz;
    float radius=(2.68+.044*sin(18.*d+u*2.)+.057*sin(9.*angle+7.*polar))*(f<.18?.35+f*3.5:1.);
    radius*=mix(.055,1.,crush)*min(1.,aspect*1.46);
    radius+=explosion*(3.+f*f*11.+1.8*sin(e*56.));
    vec3 sun=dir*radius;
    sun.xy=rot(.28*explosion*(u-67.))*sun.xy;
    float squeeze=sin(collapse*3.14159);
    p=mix(p,sun,collapse)+.41*scatter*squeeze;
    p.xy=rot(squeeze*(2.+p.z*.53))*p.xy;
    p=mix(p,galaxy,reform);
    vec3 hot=mix(vec3(.14,.37,1.),vec3(.13,.88,1.),e);
    if(f>.84)hot=vec3(1.,.57,.18);
    hot=mix(hot,vec3(1.,.78,.5),(1.-crush)*(1.-explosion));
    float rim=1.-smoothstep(.0,.44,abs(dir.z));
    float text=step(.905,e);
    col=mix(col,hot*(.12+.36*f+.29*rim)*(.77+.23*sin(u*3.+d*97.)),collapse);
    col=mix(col,milky*power*mix(1.,.71,isText),reform);
    size=mix(size,mix(.021+.02*f,.11,text)*(1.-.32*explosion),collapse);
    size=mix(size,mix(.014+.043*e*e,.115+.05*f,isText),reform);
    kind=mix(mix(kind,text,collapse),isText,reform);
    glyph=mix(glyph,meta.w,step(.44,collapse));
    trail+=sin(collapse*3.14159)+3.2*explosion*(1.-ramp(68.,70.,u))+.46*sin(reform*3.14159);
  }
  float emerge=ramp(-5.5+3.55*delay,-4.7+3.55*delay,u);
  light=col*emerge*density;
  float intro=1.-ramp(-4.9,-1.4,t);
  light*=1.-.64*intro;

  vec4 eye=modelViewMatrix*vec4(p,1.);
  gl_Position=projectionMatrix*eye;
  float pixels=size*unit*14./max(.3,-eye.z);
  gl_PointSize=clamp(pixels,1.2,72.);
  light*=min(1.,pixels*.83+.25);
  if(lag>0.) {
    light*=trail*(.42-.32*tail/lag);
    kind=0.;
    gl_PointSize=min(gl_PointSize,2.2);
  }
}
