export const PARTICLE_VERT = /* glsl */ `
uniform float uTime, uScale;
attribute vec3 aStart, aVel, aColor; attribute vec4 aTarget, aMeta; attribute float aDrag;
varying vec3 vColor; varying float vT;
void main(){
  float age = uTime-aMeta.x, t = age/aMeta.y; vT = t; vColor = aColor;
  if (t<0.||t>=1.) { gl_Position = vec4(2.,2.,2.,1.); gl_PointSize = 0.; return; }
  vec3 p = aStart+aVel*(1.-exp(-aDrag*age))/aDrag;
  p.y -= .5*aMeta.w*age*age;
  float k = aMeta.x*31.;
  p += .12*t*vec3(sin(age*3.+k), sin(age*2.3+k*1.7), cos(age*2.7+k*.6));
  p = mix(p, aTarget.xyz, aTarget.w*smoothstep(.1,1.,t*t));
  if (aMeta.w>0.) p.y = max(p.y,.03);
  vec4 mv = modelViewMatrix*vec4(p,1.);
  gl_Position = projectionMatrix*mv;
  gl_PointSize = aMeta.z*uScale*(1.-t*.65)*smoothstep(0.,.06,t)/-mv.z;
}`;
export const PARTICLE_FRAG = /* glsl */ `
varying vec3 vColor; varying float vT; uniform float uCore;
void main(){
  float d = length(gl_PointCoord-.5)*2.;
  float a = exp(-d*d*4.5)*smoothstep(1.,.7,d);
  gl_FragColor = vec4((vColor+vec3(.5)*uCore*smoothstep(.35,.0,d))*a*(1.-vT)*1.5,1.);
}`;

