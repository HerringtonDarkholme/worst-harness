export const NOISE = /* glsl */ `
float hash(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y);
}
float fbm(vec2 p){
  float v = 0., a = .5;
  for (int i = 0; i < 5; i++) { v += a*noise(p); p = mat2(1.6,1.2,-1.2,1.6)*p; a *= .5; }
  return v;
}`;

export const UV_VERT = /* glsl */ `
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`;

// Night sky with a cratered moon and drifting cloud.
export const SKY_FRAG = /* glsl */ `
varying vec2 vUv; uniform float uTime, uRage; ${NOISE}
void main(){
  vec2 p = (vUv-.5)*vec2(2.4,1.);
  vec3 col = mix(vec3(.012,.045,.055), vec3(.002,.006,.014), smoothstep(-.2,.5,p.y));
  vec2 cell = floor(vUv*vec2(420.,175.)), f = fract(vUv*vec2(420.,175.))-.5;
  float h = hash(cell);
  col += step(.991,h)*smoothstep(.22,0.,length(f))*(.5+.5*sin(uTime*1.7+h*900.))*vec3(.8,.95,1.);
  vec2 m = (p-vec2(.1,.13))/.2;
  float r = length(m), disc = smoothstep(1.,.985,r);
  float craters = fbm(m*2.3+7.)*.75+fbm(m*7.)*.3;
  vec3 moon = mix(vec3(.62,.86,.8), vec3(1.,.42,.2), uRage)*(.28+.85*craters)*(1.-.35*r*r);
  col = mix(col, moon, disc);
  col += mix(vec3(.13,.4,.36), vec3(.6,.16,.05), uRage)*exp(-max(r-1.,0.)*2.4)*(1.-disc)*.55;
  float cloud = fbm(p*vec2(2.2,6.)+vec2(uTime*.018,0.));
  cloud = smoothstep(.42,.85,cloud);
  col = mix(col, vec3(.02,.07,.075)+vec3(.09,.2,.19)*exp(-r*.8), cloud*.72);
  gl_FragColor = vec4(col,1.);
}`;

// Summoning circle: rings, a band of generated glyphs, and a seven-pointed star.
export const RUNE_FRAG = /* glsl */ `
varying vec2 vUv; uniform float uTime, uPower, uSeed; uniform vec3 uColor; ${NOISE}
float ring(float r, float at, float w){ return smoothstep(w,0.,abs(r-at)); }
float seg(vec2 p, vec2 a, vec2 b){ vec2 pa=p-a, ba=b-a; return length(pa-ba*clamp(dot(pa,ba)/dot(ba,ba),0.,1.)); }
float glyphs(float a, float r, float n, float r0, float r1, float seed){
  float x = (a/6.28318+.5)*n, id = floor(x);
  vec2 g = vec2(fract(x)*1.5-.25, (r-r0)/(r1-r0));
  if (g.x<0.||g.x>1.||g.y<0.||g.y>1.) return 0.;
  float d = 1.;
  for (int i=0;i<4;i++){
    float k = id*7.+float(i)+seed;
    vec2 a1 = floor(vec2(hash(vec2(k,1.)),hash(vec2(k,2.)))*3.)/2., b1 = floor(vec2(hash(vec2(k,3.)),hash(vec2(k,4.)))*3.)/2.;
    d = min(d, seg(g, a1*.8+.1, b1*.8+.1));
  }
  return smoothstep(.1,.03,d);
}
void main(){
  vec2 p = (vUv-.5)*2.; float r = length(p);
  if (r>1.) discard;
  float a = atan(p.y,p.x), v = 0.;
  v += ring(r,.97,.012)+ring(r,.94,.006)*.7+ring(r,.76,.01)+ring(r,.5,.008)+ring(r,.17,.012);
  float a1 = mod(a+uTime*.35+3.14159,6.28318)-3.14159, a2 = mod(a-uTime*.6+3.14159,6.28318)-3.14159;
  v += glyphs(a1,r,26.,.79,.92,uSeed)+glyphs(a2,r,14.,.54,.7,uSeed+40.)*.8;
  float star = 1.;
  for (int i=0;i<7;i++){
    float t0 = float(i)*.897598-uTime*.18, t1 = t0+.897598*3.;
    star = min(star, seg(p, .76*vec2(cos(t0),sin(t0)), .76*vec2(cos(t1),sin(t1))));
  }
  v += smoothstep(.012,.0,star)*.8;
  float sweep = smoothstep(0.,.12, uPower*1.15-(a/6.28318+.5));
  float haze = (.10+.16*fbm(p*4.+uTime*.6))*smoothstep(1.,.1,r);
  float pulse = .8+.2*sin(uTime*5.-r*9.);
  gl_FragColor = vec4(uColor*(v*2.1*pulse+haze)*sweep*uPower, 1.);
}`;

export const COLUMN_FRAG = /* glsl */ `
varying vec2 vUv; uniform float uTime, uPower; uniform vec3 uColor; ${NOISE}
void main(){
  float streak = pow(fbm(vec2(vUv.x*22., vUv.y*1.6-uTime*2.6)), 2.2);
  float fade = pow(max(0.,1.-vUv.y),1.7)*smoothstep(0.,.03,vUv.y);
  gl_FragColor = vec4(uColor*(streak*3.4+.12)*fade*uPower,1.);
}`;

export const MIST_FRAG = /* glsl */ `
varying vec2 vUv; uniform float uTime, uRage; ${NOISE}
void main(){
  vec2 p = vUv*vec2(7.,5.);
  float n = fbm(p+vec2(uTime*.1,fbm(p*1.3-uTime*.05)*1.6));
  float edge = smoothstep(.5,.12,length(vUv-.5));
  gl_FragColor = vec4(mix(vec3(.10,.30,.29),vec3(.42,.13,.05),uRage),smoothstep(.36,.86,n)*edge*.5);
}`;

// Glowing cracks laid over the boss's shell.
export const CRACK_VERT = /* glsl */ `
varying vec3 vP, vN, vV;
void main(){ vP = position; vN = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position,1.); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`;
export const CRACK_FRAG = /* glsl */ `
varying vec3 vP, vN, vV; uniform float uTime, uHeat, uFlash; ${NOISE}
vec2 cellHash(vec2 p){ return vec2(hash(p),hash(p+17.3)); }
void main(){
  vec2 p = vec2(atan(vP.x,vP.y)*2.4, vP.z*2.6);
  vec2 i = floor(p), f = fract(p); float d1 = 9., d2 = 9.;
  for (int y=-1;y<=1;y++) for (int x=-1;x<=1;x++){
    vec2 g = vec2(x,y); float d = length(g+cellHash(i+g)-f);
    if (d<d1){ d2=d1; d1=d; } else if (d<d2) d2=d;
  }
  float crack = smoothstep(.09,.0,d2-d1);
  float pulse = .55+.45*sin(uTime*2.2+vP.z*2.);
  float rim = pow(1.-max(dot(vN,vV),0.),3.);
  vec3 ember = mix(vec3(1.,.22,.04), vec3(1.,.72,.25), uHeat);
  gl_FragColor = vec4(ember*crack*pulse*(.7+uHeat*3.)+ember*rim*(.25+uHeat*.6)+vec3(1.,.85,.7)*uFlash*(.35+rim), 1.);
}`;

// Final screen effects: shockwave ripple, colour split, hurt vignette, rest glow, grain.
export const SCREEN = {
  uniforms: {
    tDiffuse: { value: null }, uTime: { value: 0 }, uHurt: { value: 0 }, uRest: { value: 0 }, uSplit: { value: 0 },
    uAspect: { value: 1 }, uShock: { value: [0, 0, 0, 0] },
  },
  vertexShader: UV_VERT,
  fragmentShader: /* glsl */ `
  varying vec2 vUv; uniform sampler2D tDiffuse; uniform float uTime, uHurt, uRest, uSplit, uAspect; uniform vec4 uShock; ${NOISE}
  void main(){
    vec2 d = (vUv-uShock.xy)*vec2(uAspect,1.); float r = length(d);
    float wave = exp(-pow((r-uShock.z)*16.,2.))*uShock.w;
    vec2 uv = vUv-(r>0.?d/r:vec2(0.))*wave*.045;
    vec2 off = (vUv-.5)*(.0012+uSplit*.014+wave*.012);
    vec3 c = vec3(texture2D(tDiffuse,uv+off).r, texture2D(tDiffuse,uv).g, texture2D(tDiffuse,uv-off).b);
    float edge = smoothstep(.25,.85,length(vUv-.5));
    c *= 1.-edge*.6;
    c += vec3(.85,.03,.02)*edge*uHurt;
    c = mix(c, c*vec3(1.12,1.02,.72)+vec3(.05,.035,.0)*(1.-edge), uRest);
    c += (hash(vUv*913.+fract(uTime))-.5)*.014;
    gl_FragColor = vec4(c,1.);
  }`,
};

// Liquid-filled orb with a metal rim, drawn in screen space for the HUD.
export const ORB_FRAG = /* glsl */ `
varying vec2 vUv; uniform float uTime, uLevel, uHit, uLow; uniform vec3 uDeep, uBright; ${NOISE}
void main(){
  vec2 p = (vUv-.5)*2.7; float r = length(p), a = atan(p.y,p.x);
  vec3 col = vec3(0.); float alpha = 0.;
  float glow = exp(-max(r-1.,0.)*7.)*(.28+.5*uHit+uLow*.35*(.5+.5*sin(uTime*6.)));
  col += uBright*glow; alpha = glow;
  if (r<.87){
    float z = sqrt(1.-r*r/.7569);
    vec2 q = p/(.6+.6*z);
    float slosh = .03+.05*uHit;
    float top = mix(-.9,.9,uLevel)+slosh*sin(p.x*5.+uTime*2.6)+slosh*.6*sin(p.x*9.-uTime*3.7);
    float n = fbm(q*2.3+vec2(uTime*.12,-uTime*.32)+fbm(q*3.-uTime*.18)*1.3);
    float fil = pow(1.-abs(2.*fbm(q*3.2+vec2(-uTime*.1,uTime*.2))-1.),7.);
    vec3 liquid = mix(uDeep,uBright,n*n*1.35)+uBright*fil*.55;
    vec2 bp = vec2(q.x*7., q.y*7.-uTime*1.3); vec2 id = floor(bp);
    float bub = step(.86,hash(id))*smoothstep(.2,.1,abs(length(fract(bp)-.5)-.16));
    liquid += uBright*bub*.5;
    vec3 empty = vec3(.015,.025,.03)+uDeep*.12;
    float in_ = smoothstep(.012,-.012,p.y-top);
    col = mix(empty,liquid,in_)+uBright*exp(-abs(p.y-top)*34.)*1.1*step(.01,uLevel);
    col *= .35+.8*z;
    col += vec3(.9,.97,1.)*pow(max(0.,1.-length(p-vec2(-.3,.42))*1.9),3.)*.5;
    col += vec3(1.)*uHit*.3; alpha = 1.;
  } else if (r<1.03){
    float bev = 1.-abs(r-.95)/.085;
    float notch = smoothstep(.75,.95,abs(sin(a*8.)));
    float light = .35+.65*pow(.5+.5*sin(a-.9),2.);
    col = mix(vec3(.13,.09,.04),vec3(.86,.68,.38),bev*light)*(1.-.45*notch); alpha = 1.;
  }
  gl_FragColor = vec4(col,clamp(alpha,0.,1.));
}`;
