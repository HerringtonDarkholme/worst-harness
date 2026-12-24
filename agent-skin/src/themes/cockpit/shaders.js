export const NOISE = /* glsl */ `
float hash(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float v=0.,a=.5; for(int i=0;i<5;i++){ v+=a*noise(p); p=mat2(1.6,1.2,-1.2,1.6)*p; a*=.5; } return v; }`;

// Windscreen. Each drop is a small lens that shows the scene upside down. The wipers clear it on their arc.
export const GLASS = {
  vert: `varying vec2 vUv; varying vec4 vC; varying vec3 vN,vV; void main(){ vUv=uv; vec4 mv=modelViewMatrix*vec4(position,1.); vV=normalize(-mv.xyz); vN=normalize(normalMatrix*normal); vC=projectionMatrix*mv; gl_Position=vec4(vC.xy,vC.w*.999999,vC.w); /* behind all that is solid, also the pillar and the mirror that stand a little outside of it */ }`,
  frag: `varying vec2 vUv; varying vec4 vC; varying vec3 vN,vV; uniform sampler2D tOut; uniform float uTime,uWet,uSplash,uWipe,uPeriod,uAspect,uFlow; ${NOISE}
  float since(vec2 p){ float best=9.; for(int i=0;i<2;i++){ vec2 d=p-(i==0?vec2(.42,-.06):vec2(1.42,-.06)); float r=length(d), a=1.-atan(d.y,d.x)/3.14159; if(r<.98&&r>.12&&a>0.&&a<1.){ float f=clamp((a-.03)/.86,0.,1.), t=uWipe*uPeriod; float s=min(mod(t-f*.42,uPeriod),mod(t-(.95-f*.42),uPeriod)); best=min(best,s); } } return best; }
  vec3 drops(vec2 p,float n,float amt,float sd){ vec2 g=p*n, id=floor(g); vec3 o=vec3(0.); for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 c=id+vec2(x,y); float h=hash(c+sd); if(h>amt) continue; vec2 q=c+.5+(vec2(hash(c+sd+1.),hash(c+sd+2.))-.5)*.8, d=(g-q)*vec2(1.,.84+.2*h); float most=.12+.30*hash(c+sd+5.), far=length(d)-.072; if(far>most) continue; float life=fract(uTime*(.06+.1*hash(c+sd+3.))+h*31.), R=most*smoothstep(0.,.08,life)*smoothstep(1.,.75,life); if(far>max(R,.001)) continue; /* the noise moves it by less than .072 */ d+=.05*vec2(noise(g*3.),noise(g*3.+9.)); float r=length(d)/max(R,.001); if(r<1.){ float m=smoothstep(1.,.82,r); o=vec3(d/max(R,.001)*(.35+.65*r),m); } } return o; }
  vec3 runs(vec2 p,float n){ vec2 g=vec2(p.x*n,p.y*n*.22); float col=floor(g.x), h=hash(vec2(col,7.)); g.y-=uTime*(.10+.22*h)*uFlow+h*13.; float id=floor(g.y); if(hash(vec2(col,id))>.34) return vec3(0.); vec2 f=vec2(fract(g.x)-.5+.18*sin(p.y*26.+h*40.),fract(g.y)); vec2 d=vec2(f.x*3.6,(f.y-.82)*4.2/.22*.24); float r=length(d); float tail=smoothstep(.10,.0,abs(f.x))*smoothstep(.0,.8,f.y)*step(f.y,.82)*.55; float head=smoothstep(1.,.75,r/.62); return vec3(d*head*1.2+vec2(f.x*5.*tail,0.),max(head,tail)); }
  void main(){ vec2 s=vC.xy/vC.w*.5+.5, p=vec2(vUv.x*uAspect,vUv.y); float age=since(p), wet=uWet*smoothstep(.02,2.6,age)+uSplash;
    vec3 a=drops(p,40.,wet*.30,0.), b=drops(p,95.,wet*.5,40.), c=runs(p,34.)*step(.35,age)*uWet; vec3 d=a.z>.01?a:(c.z>.05?c:b);
    vec2 off=-d.xy*d.z*vec2(.055,.085); if(uSplash>.001) off+=(vec2(fbm(p*5.+uTime*2.),fbm(p*5.+7.-uTime*2.))-.5)*uSplash*.16; float mist=wet*(1.-d.z)*.8+uSplash*3.;
    vec3 col=textureLod(tOut,s+off,max(mist+d.z*.7-.5,0.)).rgb; col*=1.-.42*d.z*smoothstep(.45,1.,length(d.xy)); col+=vec3(1.,.9,.8)*d.z*smoothstep(.25,.0,length(d.xy-vec2(-.35,.42)))*.10;
    float f=pow(1.-abs(dot(vN,vV)),3.); col+=vec3(.030,.020,.014)*f; col*=mix(1.,.5,smoothstep(.93,1.02,vUv.y)); float frit=smoothstep(.035,.015,min(min(vUv.x,1.-vUv.x)*uAspect,min(vUv.y,1.-vUv.y))); col*=1.-frit*.96; gl_FragColor=vec4(col,1.); }`,
};

export const FINISH = {
  uniforms: { uTime: { value: 0 }, uHit: { value: 0 }, uFade: { value: 1 } },
  finish: { head: `uniform float uTime,uHit,uFade; ${NOISE}`, body: `vec2 d=uv-.5; float e=dot(d,d); vec2 o=d*(e*.0045+uHit*.012); c=vec3(raw(uv+o).r,raw(uv).g,raw(uv-o).b)+halo; c*=1.-smoothstep(.18,.62,e)*.62; c=mix(c,c*vec3(1.05,.99,.92)+vec3(.0,.001,.003),.8); float l=dot(c,vec3(.3,.6,.1)); c+=(hash(uv*917.+fract(uTime)*7.)-.5)*(.006+.02*sqrt(max(l,0.))); c=max(c,0.)*uFade;` },
};
