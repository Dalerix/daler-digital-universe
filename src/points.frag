uniform sampler2D atlas;
varying vec3 light;
varying float glyph,kind;
void main(){
  vec2 uv=gl_PointCoord;
  float d=length(uv-.5);
  float dotLight=exp(-d*d*17.)*(1.-smoothstep(.38,.5,d));
  vec2 cell=vec2(mod(glyph,8.),floor(glyph/8.));
  float letter=texture2D(atlas,(cell+uv)*.125).a;
  gl_FragColor=vec4(light*mix(dotLight,letter,kind),1.);
}
