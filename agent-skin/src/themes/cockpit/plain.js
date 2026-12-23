// The road as the screen in the dash draws it: flat and plain, our lanes, their lines, the light of the cars on it. No city, no rain. It bends as the real one does, so everybody stands where they stand outside.
import * as THREE from "three";
import { surface } from "./world/light.js";

export const PLAIN = 5; // the layer
export function createPlain({ scene, rig }) {
  const shape = new THREE.PlaneGeometry(46, 1, 1, 64).rotateX(-Math.PI / 2).translate(1.8, 0, -0.5);
  const road = new THREE.Mesh(shape, surface(rig, {
    vert: `void main(){ float t=-position.z; place(vec3(position.x,0.,16.-190.*t*(.35+.65*t)),vec3(0.,1.,0.)); }`,
    frag: `float line(float x,float at,float wide){ float e=fwidth(x)*.8+.01; return smoothstep(wide+e,wide-e,abs(x-at))*min(1.,wide*2.2/e); }
      void main(){ float x=vP.x, z=vP.z-uScroll, far=length(vP.xz-vec2(1.8,4.)), e=fwidth(z)/12.+.004, k=fract(z/12.), dash=mix(smoothstep(0.,e,k)*smoothstep(.36+e,.36,k),.36,smoothstep(.08,.3,e));
        float ours=smoothstep(-5.7,-5.2,x)*smoothstep(9.3,8.8,x), other=smoothstep(-7.4,-8.2,x)*smoothstep(-23.6,-23.,x); vec3 c=vec3(.0085,.0088,.0098)+vec3(.0165,.0168,.018)*ours+vec3(.005)*other;
        float mark=(line(x,-1.8,.075)+line(x,1.8,.075)+line(x,5.4,.075))*dash*.42+(line(x,-5.2,.10)+line(x,8.8,.10))*.62+(line(x,-8.3,.09)+line(x,-23.,.09)+(line(x,-12.,.07)+line(x,-15.6,.07)+line(x,-19.2,.07))*dash)*.13; c+=vec3(.92,.95,1.)*mark*.62;
        for(int i=0;i<8;i++){ vec4 h=uHulls[i]; vec2 q=max(abs(vP.xz-h.xy)-h.zw*vec2(.8,.86),0.); c*=1.-.8*exp(-dot(q,q)*5.); }
        c+=tailLight(vP,vec3(0.,1.,0.))*.045; c*=smoothstep(125.,28.,far)*smoothstep(15.5,9.,vP.z); gl_FragColor=vec4(c,1.); }` }));
  road.layers.set(PLAIN); road.frustumCulled = false; road.renderOrder = -5; scene.add(road); return road;
}
