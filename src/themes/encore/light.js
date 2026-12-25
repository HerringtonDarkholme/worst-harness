// The one light of the club. Everything that stands in front is lit by the same sources as the band behind it; no thing has a lamp of its own.
//   sweep     when the goal is reached the lamp swings once over the whole front
//   Places are points of the window: x to the right, y down, z towards the viewer. z = 0 is the front of the big set. A surface says which way it looks: N, in the same directions.
//   lamp      the white one behind the band, high up at the right. What stands before it is dark towards us and has bright edges; its shadow falls towards us, away from the lamp
//   beams     the two coloured lamps under the ceiling (air.js): they change with the music, and the edges in front change with them
//   rainbow   the colours of the prism (models/prism.js) are a wide light: an edge takes the colour that passes beside it
//   stage     the warm row along the edge of the stage, low, from behind
//   neon      the pink tube round the big set
//   picture   the writing on the big set lies as a warm shine on the desk before it
//   side      the picture and the tube of the big set shine sideways on what stands right of it: bright near the set, a third of it at the edge of the window
//   sets      a small set with a picture throws a little blue on what is close to it
//   hall      what comes back from the hall behind us: weak, warm, from the upper left, and it does not reach everywhere
import * as THREE from "three";
import { FAN } from "./models/prism.js";
const V3 = (x, y, z) => new THREE.Vector3(x, y, z), V4 = () => new THREE.Vector4();
/** Numbers of the picture are not light: half as bright on the glass is a quarter of the light. All reckoning is done with light. */
const LIGHT = `
  float roomSwing=1.; float roomShare=1.; float roomSpeck=1.; /* how worn an edge is */ // how much of the edge light a thing takes
  vec3 roomRim; uniform vec4 roomAt[3],roomTube; uniform vec3 roomOn[3],roomNeon,roomPicture,roomStage,roomHall; uniform vec4 roomSet[7]; uniform vec3 roomPix; uniform float roomFloor,roomOwn; uniform vec2 roomSweep; // roomOwn: how much of the tube falls on the wood that carries it (its own shader does the rest)
  // Does this place see the lamp? The big set stands between the lamp and the desk: only the right end of the desk gets its light. The lamp is no point, so the edge of the shadow is soft, softer further away.
  float roomSees(vec2 P,float z,vec3 at){ if(z<=1.) return 1.; float t=z/(z-at.z); vec2 h=mix(P,at.xy,t); float w=12.+z*.42; return smoothstep(-w,w,h.x-roomTube.z-34.); }
  float roomGrain(vec2 v,float l){ return (fract(sin(dot(floor(v*1.5),vec2(12.9898,78.233)))*43758.5453)-.5)*.030*(.25+1.5*l); } // the same grain lies on the club and on what stands before it
  float roomWear(vec2 v){ vec2 i=floor(v),f=fract(v); f=f*f*(3.-2.*f); vec4 h=fract(sin(vec4(dot(i,vec2(127.1,311.7)),dot(i+vec2(1.,0.),vec2(127.1,311.7)),dot(i+vec2(0.,1.),vec2(127.1,311.7)),dot(i+1.,vec2(127.1,311.7))))*43758.5453); return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y); }
  // The light on a surface, S: what it throws back like a mirror. gloss: 0 cloth, .5 lacquer, 1 metal
  vec3 room(vec2 P,float z,vec3 N,float gloss,out vec3 S){
    vec3 E=vec3(0.); S=roomRim=vec3(0.); float edge=dot(N.xy,N.xy); // edge: how far it looks away from us
    for(int i=0;i<3;i++){ vec3 d=roomAt[i].xyz-vec3(P,z); float far=length(d); d/=far; float see=roomSees(P,z,roomAt[i].xyz),k=see*roomAt[i].w/(.35+far*far/810000.)*mix(1.,1.25,smoothstep(1.,40.,z)),a=max(dot(N,d)+.05,0.); E+=roomOn[i]*k*a*edge; vec3 h=normalize(d+vec3(0.,-.20,1.)); S+=roomOn[i]*k*pow(max(dot(N,h),0.),mix(4.,24.,gloss))*edge; roomRim+=roomOn[i]*k*pow(max(dot(N.xy,normalize(d.xy+vec2(0.,-.12))),0.),1.5); }
    if(edge>.10&&z<1.){ vec2 o=N.xy; vec3 f=fanWide(P+o*14.)*.45+fanWide(P+o*46.)*.33+fanWide(P+o*96.)*.22; f*=f; f=mix(f,vec3(dot(f,vec3(.4,.42,.18))),.30); E+=f*edge*7.5; roomRim+=f*edge*15.; } // what passes beside it
    { float x=smoothstep(roomTube.z-60.,roomTube.z+60.,P.x),near=exp(-abs(P.y-roomFloor)/260.); vec3 d=normalize(vec3(roomTube.z+190.-P.x,(roomFloor-P.y)*1.6+40.,-210.)); float a=max(dot(N,d)+.12,0.); E+=roomStage*a*near*x*step(z,60.); S+=roomStage*a*a*near*x*edge*step(z,60.); }
    { vec2 c=(roomTube.xy+roomTube.zw)*.5,h=(roomTube.zw-roomTube.xy)*.5-27.,v=P-c,q=abs(v)-h; float s=length(max(q,0.))+min(max(q.x,q.y),0.)-27.; vec2 g=q.x>0.&&q.y>0.?normalize(q)*sign(v):q.x>q.y?vec2(sign(v.x),0.):vec2(0.,sign(v.y)); vec3 d=vec3(-g*s,8.-z); float r=length(d); d/=max(r,.5); float k=26./(26.+r); k*=roomOwn; E+=roomNeon*max(dot(N,d)+.10,0.)*k*k*2.4; vec3 b=normalize(d+vec3(0.,-.20,1.)); S+=roomNeon*k*k*pow(max(dot(N,b),0.),mix(6.,30.,gloss))*1.6; } // the nearest place of the tube
    if(z>1.){ vec2 n=clamp(P,roomTube.xy+vec2(40.),roomTube.zw-vec2(60.,120.)); vec3 d=vec3(n-P,-z); float r=length(d); d/=r; float w=130./(130.+r); E+=roomPicture*max(dot(N,d)+.15,0.)*smoothstep(0.,60.,z)*w*2.1; S+=roomPicture*exp(-r/46.)*.9; }
    { float x=P.x-roomTube.z; if(x>-20.){ float s=.82*exp(-max(x-250.,0.)/110.)*exp(-pow(max(P.y-roomFloor+20.,0.)/260.,2.))*smoothstep(-105.,-10.,z)*step(z,60.)*smoothstep(24.,70.,x); E+=(roomPicture*.42+roomNeon*.24)*s*(1.05*max(N.z,0.)+1.1*max(-N.x,0.)); roomRim+=(roomNeon*5.5+roomPicture*.8)*s*max(-N.x,0.); } }
    { E+=roomHall*.13*mix(1.,.60,smoothstep(260.,470.,P.x-roomTube.z))*(.42+.58*max(dot(N,vec3(-.34,-.42,.84)),0.)); }
    if(roomSweep.y>.001){ float x=(P.x-roomSweep.x-P.y*.35)/170.,s=exp(-x*x)*roomSweep.y*roomSwing; E+=vec3(1.,.82,.62)*s*(.20+1.1*max(dot(N.xy,vec2(-.45,-.89)),0.)); roomRim+=vec3(1.,.82,.62)*s*max(dot(N.xy,vec2(-.6,-.8)),0.)*1.3; }
    return E; }
  // The same for a colour of the picture: c is what the camera would see in even light, already times its cover a.
  vec3 roomLit(vec3 c,float a,vec2 P,float z,vec3 N,float gloss){ vec3 S,E=room(P,z,N,gloss,S),k=c/max(a,.02); k*=k; float g=dot(k,vec3(.3,.59,.11)),e=1.-N.z; e*=e; float worn=e>.80&&roomSpeck>0.?smoothstep(.30,.62,roomWear(P*vec2(.21,.27))*.6+roomWear(P*.83)*.4):0.; vec3 l=sqrt(max(k*E+S*(.020+.55*gloss*g)+roomRim*roomShare*(.16+.9*sqrt(g))*4.2*e*e*e*mix(.75,.25+1.05*worn,smoothstep(.80,.94,e)*roomSpeck),0.)); float m=max(l.r,max(l.g,l.b)); if(m>.74) l*=(.74+.20*(1.-exp(-(m-.74)/.20)))/m; return max(l+roomGrain(P*roomPix.x,l.g),0.)*a; } // at a grazing angle even cloth and black lacquer throw the light back: that is the bright edge
  // For a thing that a model has drawn already: the factor by which the light here differs from even light.
  vec3 roomOver(vec2 P,float z,vec3 N){ vec3 S; return sqrt(room(P,z,N,.2,S)); }
  // The same for what has to be read: it takes the colour of the light here, but only a share of its darkness. much: how large that share is
  vec3 roomKeep(vec2 P,float z,vec3 N,float much){ vec3 k=roomOver(P,z,N); float l=max(dot(k,vec3(.3,.59,.11)),.01); return mix(vec3(1.),k/l,.15+.40*much)*mix(1.,min(l,1.15),much); }
  // What the small sets shine on: P may be a label below one of them or the box beside it.
  vec3 roomBlue(vec2 P){ float s=0.; for(int i=0;i<7;i++){ vec4 b=roomSet[i]; if(b.w<.01) continue; vec2 d=max(abs(P-b.xy)-b.z,0.); s+=b.w*exp(-length(d)/8.); } return vec3(.13,.34,1.)*min(s,1.2)*.62; }
  float roomDesk(float y){ return max(0.,(y-roomTube.w-6.)*1.7); } // how far before the big set a place of the desk lies
  // The air between a thing and us: what stands near the stage is seen through a little of the haze that hangs there.
  vec3 roomAir(vec3 c,float a,vec2 P,float thick){ vec3 f=fanWide(P); return c*(1.-.30*thick)+(vec3(.075,.044,.040)+f*.13)*thick*a; }`;
export const ROOM = FAN + LIGHT;
const UP = "vec3(0.,-.95,.31)";
/** Lays the light of the room over a picture that a model has already drawn in even light. n: which way it looks, z: how deep it stands, much: how much of the darkness it takes, for what has to be read; low: no darker than this; more: GLSL that may still change c */
const over = (code, { n = UP, z = "roomDesk(P.y)", much = 0.5, low = 0.45, more = "" } = {}) => `${code.includes("vec3 fanWide(") ? "" : FAN}${code.replace(/void main\(\s*\)\s*\{/, () => `${LIGHT} void drawn(){`)}\n  void main(){ drawn(); if(gl_FragColor.a>.002||gl_FragColor.g>.002){ vec2 P=vec2(gl_FragCoord.x,roomPix.y-gl_FragCoord.y)/roomPix.x; vec3 c=gl_FragColor.rgb; vec3 N=${n}; float a=gl_FragColor.a; c*=max(roomKeep(P,${z},N,${much.toFixed(2)}),vec3(${low.toFixed(2)})); ${more} gl_FragColor.rgb=c; } }`;

export function createRoom({ air, prism }) {
  const u = { ...prism.light, roomAt: { value: [V4(), V4(), V4()] }, roomTube: { value: V4() }, roomOn: { value: [V3(0, 0, 0), V3(0, 0, 0), V3(0, 0, 0)] }, roomNeon: { value: V3(0, 0, 0) }, roomPicture: { value: V3(0, 0, 0) }, roomStage: { value: V3(0, 0, 0) }, roomHall: { value: V3(0, 0, 0) }, roomSet: { value: Array.from({ length: 7 }, V4) }, roomPix: { value: V3(1, 1, 0) }, roomSweep: { value: new THREE.Vector2(0, 0) }, roomFloor: { value: 0 }, roomOwn: { value: 1 } };
  const LAMP = V3(1, 0.80, 0.60), NEON = V3(1, 0.13, 0.40), PICTURE = V3(1, 0.76, 0.46), STAGE = V3(1, 0.42, 0.15), HALL = V3(1, 0.74, 0.52);
  return {
    u,
    /** tube: the neon as [left, top, right, bottom] in points; floor: the height of the edge of the stage */
    lay({ tube, floor, W, H, u: k, ratio }) { u.roomPix.value.set(k * ratio, H * k * ratio, 0); u.roomTube.value.set(...tube); u.roomFloor.value = floor; },
    /** A model that is drawn already gets the light of the room over it. quad: what kit.shader gave back */
    over(quad, how) { const m = quad.m.material; m.fragmentShader = over(m.fragmentShader, how); Object.assign(m.uniforms, u); m.needsUpdate = true; return quad; },
    /** A label of paper: it lies on what is under it, so it takes the light of that place, and the blue of the set above it. The writing stays dark on it. */
    paper(m) { m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.fragmentShader = `${FAN}${LIGHT}${s.fragmentShader}`.replace("#include <dithering_fragment>", `{ vec2 P=vec2(gl_FragCoord.x,roomPix.y-gl_FragCoord.y)/roomPix.x; bool desk=P.y>roomTube.w+8.&&P.x<roomTube.z+110.; gl_FragColor.rgb*=clamp(roomKeep(P,desk?roomDesk(P.y):P.x>roomTube.z?-60.:-5.,desk?${UP}:vec3(0.,0.,1.),.30),vec3(.96),vec3(1.12)); gl_FragColor.rgb*=vec3(1.)+roomBlue(P)*vec3(-.42,.10,.95); }`); }; m.customProgramCacheKey = () => "room"; m.needsUpdate = true; },
    /** The small sets that show a picture: [x, y, half width, how bright], in points */
    sets(list) { u.roomSet.value.forEach((v, i) => (list[i] ? v.set(...list[i]) : v.set(0, 0, 0, 0))); },
    /** The same light as a list for the glass of the picture tube, which mirrors it: places in points of the window, colours as they are shown */
    sources() { const s = (c) => c.clone().set(Math.sqrt(c.x), Math.sqrt(c.y), Math.sqrt(c.z)), t = u.roomTube.value, at = u.roomAt.value, on = u.roomOn.value; return [...at.map((v, i) => ({ at: [v.x, v.y], size: i ? 9 : 20, color: s(on[i]), strength: i ? 0.5 : 1 })), { at: [t.z + 190, u.roomFloor.value], size: 180, color: s(u.roomStage.value), strength: 0.4 }, { at: [(t.x + t.z) / 2, t.w], size: (t.z - t.x) / 2, color: s(u.roomNeon.value), strength: 0.6 }]; },
    /** up: how much light the house has, picture: how much is written on the big set (0 to 1) */
    update({ up = 1, picture = 1, goal = -1, W = 1728 } = {}) { u.roomSweep.value.set(W + 250 - goal * 720, goal >= 0 && goal < 3.4 ? 0.9 * Math.sin(Math.min(1, goal / 0.5) * 1.5708) * Math.min(1, (3.4 - goal) / 0.8) : 0);
      const at = air.u.lampAt.value, on = air.u.lampOn.value; [[-620, 2.9], [-420, 0.55], [-420, 0.55]].forEach(([z, w], i) => u.roomAt.value[i].set(at[i].x, at[i].y, z, w));
      u.roomOn.value[0].copy(LAMP).multiplyScalar(on[0].x * on[0].x); for (const i of [1, 2]) { const c = on[i]; u.roomOn.value[i].set(c.x * c.x, c.y * c.y, c.z * c.z); }
      const l = up * up; u.roomNeon.value.copy(NEON).multiplyScalar(0.9 * l); u.roomPicture.value.copy(PICTURE).multiplyScalar(1.15 * picture * l); u.roomStage.value.copy(STAGE).multiplyScalar(0.8 * l); u.roomHall.value.copy(HALL).multiplyScalar(1.0 * l);
    },
  };
}
