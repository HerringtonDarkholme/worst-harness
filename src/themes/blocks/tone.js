// From light to the picture: the soft shine round what is bright, the darker corners, and the curve that keeps bright colours from turning white. One place, because the room, the sheets and the glass all end here.
export const TONE = /* glsl */ `
float grainOf(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
vec3 tone(vec3 x, vec2 v) { vec2 z = v - .5; x *= 1. - .35 * dot(z, z); float m = min(x.r, min(x.g, x.b)); float o = m < .08 ? m - 6.25 * m * m : .04; x -= o; float p = max(x.r, max(x.g, x.b)); const float s = .76; if (p > s) { float e = 1. - s, n = 1. - e * e / (p + e - s); x *= n / p; x = mix(vec3(n), x, 1. / (.15 * (p - n) + 1.)); }
  x = mix(x * 12.92, 1.055 * pow(max(x, 0.), vec3(1. / 2.4)) - .055, step(.0031308, x)); return x + (grainOf(gl_FragCoord.xy) - .5) / 255. * 1.5; }`;
