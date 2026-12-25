// The carriageway we drive on, the ground either side of it, the sky, the tunnel and the rain.
import { CASTS } from "../casts.js";
import { HULLS, LIGHT, RIG } from "./light.js";

export const SKY = {
  vert: `varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  frag: `varying vec3 vD; ${LIGHT} void main(){ vec3 d=normalize(vD); float h=max(d.y,0.); vec2 q=d.xz/(h+.10); float drift=uTime*.008, cl=fbm(q*.9+drift), wisp=fbm(q*2.3+cl*1.6-drift*1.7);
    vec3 c=mix(vec3(.070,.044,.038)*(1.-.35*uClear),vec3(.0125,.0115,.0135),smoothstep(0.,.46,h)); c+=vec3(.075,.043,.030)*smoothstep(.30,.80,cl*.65+wisp*.4)*exp(-h*2.4); c*=.82+.36*wisp; c+=vec3(.05,.026,.016)*exp(-h*13.)*(.6+.8*noise(vec2(atan(d.x,-d.z)*3.,2.))); gl_FragColor=vec4(c,1.); }`,
};

// Asphalt, worn paint, wheel tracks and a blurred true reflection where water stands.
export const ROAD = {
  name: "Road",
  uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, uMirror: { value: 0 } },
  vertexShader: `${RIG} uniform mat4 textureMatrix; varying vec4 vT; varying vec3 vP,vB; void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; w.x+=uBend*w.z*w.z; vB=w.xyz; vT=textureMatrix*(inverse(modelMatrix)*w); gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uMirror; varying vec4 vT; varying vec3 vP,vB; ${LIGHT}${CASTS}
  float band(float x,float at,float w){ float e=fwidth(x)*1.1; return smoothstep(w+e,w-e,abs(x-at))*min(1.,w/e+.25); }
  // Stones in columns with unrelated phases, so no grid shows when they smear.
  float col(float i,float y){ return noise(vec2(y+hash(vec2(i,1.))*57.,i*7.31)); } float stones(vec2 q){ float i=floor(q.x), f=q.x-i; return mix(col(i,q.y),col(i+1.,q.y),f*f*(3.-2.*f)); }
  void main(){
    vec2 p=vec2(vP.x,vP.z-uScroll); vec3 dv=cameraPosition-vB; float dist=length(dv), far=smoothstep(8.,60.,dist), t=tube(vP.z); vec3 v=dv/dist;
    // aggregate, smeared along the direction of travel the way an open shutter would
    float smear=1./(1.+abs(uSpeed)*.10), grain=mix(stones(p*vec2(46.,46.*smear))*.6+stones(p*vec2(115.,115.*smear))*.4,.5,far), patchy=fbm(p*vec2(.45,.07)), old=noise(vec2(p.x*.9,p.y*.017));
    float lane=abs(fract((vP.x+1.8)/3.6)-.5)*3.6, track=exp(-sq((lane-.82)/.30)), oil=exp(-sq(lane/.38));
    float film=clamp(smoothstep(.36,.66,fbm(p*vec2(.42,.055)+3.)*.8+track*.30-.06),0.,1.)*(1.-t*.9), stand=smoothstep(.60,.72,fbm(p*vec2(.30,.06)+11.)*.9+track*.10)*(1.-t);
    vec3 alb=vec3(.034,.033,.034)*(.5+grain)*(.7+.6*patchy); alb*=1.-.22*track-.30*oil*(.5+old); alb=mix(alb,alb*.62,film);
    float slab=p.y/20.+.13*hash(vec2(floor((vP.x+5.4)/3.6),2.)), joint=1.-smoothstep(.004,.004+fwidth(slab),abs(fract(slab)-.5)); alb*=1.-.45*joint*(1.-far); float tar=smoothstep(.035,.012,abs(vP.x-1.5-.5*(noise(vec2(p.y*.16,1.))-.5)-.08*noise(vec2(p.y*1.3,4.))))*step(.45,noise(vec2(p.y*.03,8.))); alb*=1.-.6*tar;
    float dash=smoothstep(0.,.012,fract(p.y/12.))*smoothstep(.36,.348,fract(p.y/12.)), paint=(band(vP.x,-1.8,.065)+band(vP.x,1.8,.065)+band(vP.x,5.4,.065))*dash+band(vP.x,-5.2,.085)+band(vP.x,8.8,.085)*mix(1.,step(.5,fract(p.y/4.)),gore(9.,vP.z)); float worn=smoothstep(.22,.55,fbm(p*vec2(9.,3.))*.7+noise(p*31.)*.35); paint=clamp(paint,0.,1.)*mix(.35,1.,worn)*(1.-.45*oil); alb=mix(alb,vec3(.40,.385,.35)*(.75+.35*grain),paint);
    // studs between the dashes throw our own light back
    vec2 st=vec2(vP.x-floor((vP.x+1.8)/3.6+.5)*3.6+1.8,(fract(p.y/12.)-.68)*12.); float stud=smoothstep(4.,14.,dist)*smoothstep(.055+dist*.0010,.03,length(st*vec2(1.,.8)))*step(-5.,vP.x)*step(vP.x,8.);
    vec3 n=vec3(0.,1.,0.); float shadow=1.; for(int i=0;i<${HULLS};i++){ vec4 h=uHulls[i]; if(h.y>900.) break; vec2 q=abs(vP.xz-h.xy)-h.zw+.35; float s=length(max(q,0.))+min(max(q.x,q.y),0.)-.35; shadow*=mix(.10,1.,smoothstep(-.45,.75,s)); }
    vec3 lamp=lampLight(vP,n)*(1.-t)*mix(.35,1.,shadow); float ahead=-vP.z; vec3 head=vec3(1.,.95,.86)*uLights*2.1*smoothstep(2.,8.,ahead)*exp(-ahead*.050)*(exp(-sq((vP.x-uCar+.72-ahead*.022)/(.9+ahead*.10)))+exp(-sq((vP.x-uCar-.72-ahead*.040)/(.9+ahead*.10))))*(.86+.14*noise(vP.xz*vec2(1.6,.25)));
    vec3 col=alb*(lamp+head*mix(.25,1.,shadow)*(1.-.45*film)+ambient(n,t)*1.25*shadow+tailLight(vP+vec3(0.,.05,0.),n)*1.3+blastLight(vP,n)); col+=vec3(1.,.93,.80)*stud*head*.55;
    // light our own lamps draw on the asphalt: it catches on the stones and the paint, and swims where the road is wet
    if(uMirror<.5&&ahead>4.){ vec2 swim=(vec2(noise(p*vec2(7.,2.2)+uTime),noise(p*vec2(7.,2.2)+9.-uTime))-.5)*film*vec2(.10,.9); vec3 lit=casts(vec2(vP.x,ahead)+swim,fwidth(vec2(vP.x,ahead))); col+=lit*(.17+alb*14.+paint*.10)*(.35+1.3*grain)*(1.-.22*film)*mix(.45,1.,shadow); }
    // reflection: long vertical smears over rough stone, tighter where water stands, rings where rain lands
    float f=.028+.972*pow(1.-max(v.y,0.),5.), ring; vec2 cell=p*3.4, id=floor(cell); float life=fract(uTime*1.7+hash(id)); { vec2 c=fract(cell)-.5-(vec2(hash(id+3.),hash(id+7.))-.5)*.5; float r=length(c); ring=sin((r-life*.42)*70.)*exp(-sq((r-life*.42)*16.))*(1.-life)*step(hash(id+9.),.55)*(1.-smoothstep(6.,20.,dist))*uWet; }
    float rough=mix(1.,.20,stand)*mix(1.,.62,film); vec2 r=(vec2(noise(p*vec2(9.,5.)),noise(p*vec2(9.,5.)+31.))-.5)*vec2(.018,.050)*rough+(vec2(noise(p*24.+uTime*2.),noise(p*24.-uTime*2.))-.5)*.008*uWet+ring*.010; vec3 ref=vec3(0.); float j=hash(gl_FragCoord.xy+fract(uTime)*61.), tot=0.; vec2 uv=vT.xy/vT.w; float reach=mix(.030,.26,rough);
    if(uMirror>.5){ ref=night(vP,reflect(-v,normalize(vec3(r.x*4.,1.,r.y*2.))),.3)*1.6; tot=1.; } else for(int i=0;i<8;i++){ float k=(float(i)+j)/8.-.5, w=exp(-k*k*7.); vec2 o=vec2(r.x+k*reach*.05*(fract(float(i)*.618)-.5),r.y+k*reach); ref+=min(textureLod(tDiffuse,uv+o,1.+2.6*rough).rgb,vec3(6.))*w; tot+=w; }
    col+=ref/tot*f*mix(.75,1.8,max(film*.75,stand))*(.72+.5*grain)*(1.-t*.55)*(1.-.35*paint);
    gl_FragColor=vec4(air(col,dist),1.);
  }`,
};

// Street level beside our carriageway: the far lanes on the left, verge and frontage road on the right.
export const GROUND = {
  vert: `void main(){ place(position,vec3(0.,0.,1.)); }`,
  frag: `void main(){ vec3 d=cameraPosition-vB; float dist=length(d); vec3 v=d/dist,n=vec3(0.,1.,0.); vec2 p=vec2(vP.x,vP.z-uScroll); float x=vP.x, left=step(x,-7.)*step(-24.6,x), right=step(17.,x)*step(x,25.), tar=max(max(left,right),gore(x,vP.z)*step(10.,x)*step(x,17.)), dirt=fbm(p*vec2(.8,.5)); vec3 alb=mix(vec3(.026,.025,.016)*(.4+1.2*dirt),vec3(.030)*(.6+.6*noise(p*vec2(2.,.3))),tar);
    float e=fwidth(x)+.07, dash=step(fract(p.y/12.),.33); alb=mix(alb,vec3(.34),left*(smoothstep(e,.03,abs(x+8.3))+smoothstep(e,.03,abs(x+23.))+dash*(smoothstep(e,.03,abs(x+12.))+smoothstep(e,.03,abs(x+15.6))+smoothstep(e,.03,abs(x+19.2))))*.8);
    vec3 c=alb*(lampLight(vP,n)+SODIUM*.7*left*(1.-tube(vP.z))+ambient(n,0.)+vec3(.55,.40,.26)*right*(.4+.6*noise(vec2(p.y*.09,3.)))); float wet=tar*(.5+.5*smoothstep(.35,.6,dirt)); vec3 r=reflect(-v,normalize(n+vec3(noise(p*3.)-.5,0.,noise(p*3.+9.)-.5)*.10)); float f=.03+.97*pow(1.-max(v.y,0.),5.); c+=night(vP,vec3(r.x,abs(r.y),r.z),.30)*f*wet*.7; gl_FragColor=vec4(air(c,dist),1.); }`,
};

export const TUNNEL = {
  vert: `void main(){ place(position,vec3(0.,1.,0.)); }`,
  frag: `void main(){ vec3 d=cameraPosition-vB; float dist=length(d); vec3 v=d/dist; float a=atan(vP.y,vP.x-1.8), z=vP.z-uScroll, h=vP.y, up=abs(a-1.5708); vec3 n=normalize(vec3(1.8-vP.x,-vP.y,0.));
    // two strips of fittings; sum their light along the tube
    float cell=fract(z/6.)-.5, e=0.; for(int s=0;s<2;s++){ float sa=1.5708+(s==0?-.42:.42); vec2 L=vec2(1.8+cos(sa)*8.5-vP.x,sin(sa)*8.5-vP.y); for(int k=-1;k<=1;k++){ vec3 l=vec3(L,(float(k)-cell)*6.); float q=dot(l,l); e+=(max(dot(n,l/sqrt(q)),0.)+.06)/(q+.6); } } float strip=smoothstep(.030,.022,abs(up-.42))*smoothstep(.36,.35,abs(cell)), housing=smoothstep(.045,.040,abs(up-.42))*smoothstep(.40,.39,abs(cell));
    // enamel panels below, sooty concrete above
    float low=smoothstep(3.32,3.28,h); vec2 g=vec2(z/1.8,h/1.1), f=fract(g), fw=fwidth(g)+.004; float joint=smoothstep(.0,fw.x+.012,min(f.x,1.-f.x))*smoothstep(0.,fw.y+.02,min(f.y,1.-f.y)); joint=mix(joint,.9,smoothstep(.15,.5,max(fw.x,fw.y))); float run=noise(vec2(z*3.,h*.35))*noise(vec2(z*.7,2.)); vec3 alb=mix(vec3(.17,.16,.145)*(.55+.7*fbm(vec2(z*.6,a*6.))),vec3(.50,.48,.42)*(.88+.12*hash(floor(g)))*mix(.35,1.,joint),low); alb*=1.-.45*run; alb*=mix(1.,.35,smoothstep(1.1,.2,h)); float ring=smoothstep(.05,.03,abs(fract(z/12.)-.5)*12.); alb*=1.-.5*ring*(1.-low); alb=mix(alb,vec3(.05),smoothstep(.10,.08,abs(h-3.55))); alb*=mix(1.,.30,housing);
    float hush=mix(.34,.66,smoothstep(-5.,6.,vP.x)); vec3 lampc=vec3(1.,.74,.43)*hush, c=alb*(e*lampc*13.+.10*hush); float gloss=low*(.04+.5*pow(1.-max(dot(n,v),0.),4.)); vec3 r=reflect(-v,n); c+=gloss*lampc*.8*smoothstep(.15,.9,r.y); c+=strip*lampc*6.5;
    vec2 ex=vec2(mod(z,48.)-24.,h-2.3); float sg=step(abs(ex.x),.55)*step(abs(ex.y),.28); c=mix(c,vec3(.03,.85,.32)*(.35+1.3*step(.45,noise(ex*vec2(5.,7.)+3.))),sg); c+=alb*(tailLight(vP,n)+blastLight(vP,n))*1.2; gl_FragColor=vec4(mix(SMOKE,c,exp(-dist*.0062)),1.); }`,
};

export const RAIN = {
  vert: `${RIG} attribute float aEnd; varying float vA; varying vec3 vC; float sq(float x){return x*x;} void main(){ vec3 p=position; float s=fract(p.x*7.),t=uTime*(9.+3.*s); p.y=mod(p.y-t,9.)-.5; p.z=mod(p.z+uScroll,44.)-42.; p.x+=uCar; float z=mod(p.z-uScroll+15.,30.)-15., l=0.; for(int i=0;i<2;i++) l+=1./(2.+sq(p.x-(i==0?-4.5:8.1))+sq(p.y-8.8)*.6+z*z); float beam=exp(-sq((p.y-.6)/.7))*smoothstep(-2.,-6.,p.z)*exp(p.z*.06)*exp(-sq((p.x-uCar)/(1.4-p.z*.2)));
    vC=vec3(.030,.026,.026)+SODIUM*l*2.6+(vec3(1.,.95,.87)*uLights+uSpill*2.2)*beam*.30; p.y+=aEnd*(.16+.10*s); p.x+=aEnd*.015; p.z-=aEnd*(.03+uSpeed*.011); vA=smoothstep(-42.,-24.,p.z)*smoothstep(1.,-3.,p.z)*(1.-aEnd*.9)*(1.-tube(p.z))*(1.-.72*uClear*step(.28,fract(p.x*13.))); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
  frag: `varying float vA; varying vec3 vC; uniform float uWet; void main(){ gl_FragColor=vec4(vC*vA*uWet,1.); }`,
};
