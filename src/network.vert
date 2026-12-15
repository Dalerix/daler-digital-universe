attribute vec4 trace;
uniform float circuit;
varying vec3 color;
varying vec3 source;
varying vec3 flow;
void main(){
  source=position;
  vec3 p;
  if(circuit>0.){
    p=chipPose(position,trace.x);
    float on=ramp(26.3,28.8,t)*(1.-ramp(41.9,44.,t));
    color=chipTint(trace.x,position)*on*trace.w*(1.-.42*portrait());
    flow=vec3(trace.y,trace.z,4.);
  }else{
    p=brainPose(position);
    float on=ramp(47.,50.,t)*(1.-ramp(59.,61.8,t));
    float depth=ramp(-3.,3.5,p.z);
    float local=1.-ramp(.42,1.15,trace.y);
    color=mix(vec3(.25,.14,.88),vec3(.07,.54,1.),depth)*on*(.037+.12*local)*(.46+.66*depth);
    flow=vec3(trace.x,trace.z,2.2);
  }
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}
