// Depth for a painted place: near things move more than far ones when the head moves, and cover what is behind them.
//
// Beside each place lies a picture of how far away everything in it is (art/season/depth.mjs): 0 the sky, 1 the nearest leaf. A point of the painting at depth d stands on the screen beside its place by
// head * share(d). The shader goes the other way: for a point of the screen it asks from near to far which point of the painting stands there, and takes the first one that is near enough.
// Where a near thing gives way to something that was never painted, the far side goes on: sky and town come from a second small picture of what lies behind, everything else goes on as in a mirror.
// The near thing is never stretched over it.
// The same sums stand here once more in plain words, for the things that are not in the painting (the button on the lamp, Claude, the petals) and for the test.

/** The sky moves a very little too, else it looks like a hole. */ export const SKY = 0.05;
/** How far the nearest things go to each side, as a share of the painting: across, and up and down. */ export const REACH = [0.0185, 0.0105];
/** How much of the painting is shown: the rest is room for the head to move in. */ export const ROOM = 0.96;
/** Claude stands in front of the furniture and behind the nearest leaves. */ export const HER = 0.84;
/** What is clickable in the painting: its outline (left, top, right, bottom, as shares of the painting) and its depth, the same as in the picture of depths. */
export const THINGS = { shop: { at: [0.7977, 0.2647, 0.9052, 0.3705], depth: 0.655 }, street: { at: [0.7805, 0.112, 0.8325, 0.2185], depth: 0.80 } };
export const share = (d) => SKY + (1 - SKY) * d;

const STEPS = 14, HALVES = 4, /* nearer than this stands in front of the picture of what lies behind (art/season/depth.mjs) */ OUTSIDE = 0.25;
/** vec4 seen(sampler2D depths, vec2 p, vec2 head): which point of the painting is seen at p, its depth, and how far behind the edge of a near thing it lies (0: it was painted, -1: it is in the picture of what lies behind). A painting without a picture of depths is flat. */
export const SEEN = `
  vec2 beside(vec2 p, vec2 head, float d){ return p+head*(${SKY}+${1 - SKY}*d); }
  vec4 seen(sampler2D z, vec2 p, vec2 head){
    float len=length(head); if(len<.00004) return vec4(p,texture2D(z,p).r,0.);
    float hi=1., lo=0.; for(int i=1;i<=${STEPS};i++){ float d=1.-float(i)/${STEPS}.; if(texture2D(z,beside(p,head,d)).r>=d){ lo=d; break; } hi=d; }
    for(int i=0;i<${HALVES};i++){ float d=.5*(lo+hi); if(texture2D(z,beside(p,head,d)).r>=d) lo=d; else hi=d; }
    // the side of a near thing: one way lies something much nearer than this point, the other way it is far. There the far side goes on
    vec2 q=beside(p,head,lo), e=head/len*.0011; float near=texture2D(z,q-e).r, far=texture2D(z,q+e).r;
    if(near-lo>.02&&near-far>.035&&lo-far>.012){ vec2 b=q+e*1.6, c=beside(p,head,far), over=b-c; float deep=length(over), there=texture2D(z,c).r; if(abs(there-far)<.05) return vec4(c,there,0.); if(far<${OUTSIDE}&&there>=${OUTSIDE}) return vec4(c,far,-1.);
      for(int i=0;i<4;i++){ vec2 m=b+over; if(abs(texture2D(z,m).r-far)<.05) return vec4(m,far,deep); over*=.5; } return vec4(b,far,deep); }
    return vec4(q,lo,0.); }
  /* one of the five times of day in the picture of what lies behind: 0 morning, at the top .. 4 night */ vec3 behind(sampler2D s, vec2 p, float hour){ return texture2D(s,vec2(p.x,(4.-hour+clamp(p.y,.002,.998))*.2)).rgb; }
  // what was never painted: from that picture, or the mirror image of the far side, softer the further it lies behind the edge, and nothing near in it
  #define SHOWN(NAME,Z,COLOUR,BEHIND) vec3 NAME(vec4 s){ if(s.w==0.) return COLOUR(s.xy); if(s.w<0.) return BEHIND(s.xy); vec4 sum=vec4(COLOUR(s.xy),1.)*.2; for(int i=0;i<12;i++){ float r=sqrt((float(i)+.5)/12.), a=float(i)*2.39996; vec2 m=s.xy+vec2(cos(a),sin(a)*1.77)*r*s.w*.8; if(abs(texture2D(Z,m).r-s.z)<.04) sum+=vec4(COLOUR(m),1.); } return sum.rgb/sum.a; }`;

/** The same for one point, with depths(x, y) as the picture. Without the mirror: null where nothing was painted. */
export function seen(depths, p, head) {
  const beside = (d) => [p[0] + head[0] * share(d), p[1] + head[1] * share(d)]; let hi = 1, lo = 0;
  for (let i = 1; i <= STEPS; i++) { const d = 1 - i / STEPS; if (depths(...beside(d)) >= d) { lo = d; break; } hi = d; } for (let i = 0; i < HALVES; i++) { const d = (lo + hi) / 2; if (depths(...beside(d)) >= d) lo = d; else hi = d; }
  return [...beside(lo), lo];
}

/** The window onto the painting. fit: the share of it that is seen, across and up. head: where the head is, in shares of the painting. All places count from the left and from the TOP here. */
export const onScreen = ([a, b], d, { fit, head, w, h }) => [((a - 0.5 - head[0] * share(d)) / fit[0] + 0.5) * w, ((b - 0.5 + head[1] * share(d)) / fit[1] + 0.5) * h];
/** How far something at depth d is moved, in window pixels, to the right and down. */
export const moved = (d, { fit, head, w, h }) => [(-head[0] * share(d) * w) / fit[0], (head[1] * share(d) * h) / fit[1]];

const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), POINTER = 0.76;
/** The head. It follows the pointer softly, without a start that is felt, and wanders by itself: one sway takes 13 to 23 seconds and none is like the last. While the hand is on something of the painting it stands still. */
export function createHead({ still = false } = {}) {
  const aim = { x: 0, y: 0 }, head = { x: 0, y: 0 }; let t = 0, go = 1;
  return {
    /** -1..1 */ get x() { return head.x; }, get y() { return head.y; },
    update(dt, { x, y, hold = false }) {
      if (still) return head; go = damp(go, hold ? 0 : 1, hold ? 20 : 3, dt); if (hold && go < 0.02) go = 0; const s = dt * go; t += s;
      aim.x = damp(aim.x, x, 3.4, s); aim.y = damp(aim.y, y, 3.4, s); const k = 1 - POINTER, turn = 2 * Math.PI, rest = [k * (0.62 * Math.sin((t * turn) / 17.3) + 0.38 * Math.sin((t * turn) / 12.7 + 1.9)), k * (0.6 * Math.sin((t * turn) / 22.9 + 0.7) + 0.4 * Math.sin((t * turn) / 14.3 + 4))];
      head.x = damp(head.x, aim.x * POINTER + rest[0], 3.4, s); head.y = damp(head.y, aim.y * POINTER + rest[1], 3.4, s); return head;
    },
  };
}
