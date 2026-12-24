// A thin hand on WebGPU for the crossings: textures with their smaller sizes, buffers, passes. Everything it makes is given back in one go.
export const COMMON = /* wgsl */ `
struct U { size: vec2f, aspect: f32, t: f32, a: f32, r: f32, dt: f32, seed: f32, k: array<vec4f, 14> }
@group(0) @binding(0) var<uniform> u: U;
const PI = 3.14159265;
fn sq(x: f32) -> f32 { return x * x; }
fn hash1(n: u32) -> f32 { var x = n * 747796405u + 2891336453u; x = ((x >> ((x >> 28u) + 4u)) ^ x) * 277803737u; x = (x >> 22u) ^ x; return f32(x) / 4294967295.; }
fn hash3(n: u32) -> vec3f { return vec3f(hash1(n * 3u), hash1(n * 3u + 1u), hash1(n * 3u + 2u)); }
fn cell(p: vec3i) -> f32 { return hash1((u32(p.x) * 73856093u) ^ (u32(p.y) * 19349663u) ^ (u32(p.z) * 83492791u)); }
fn noise(p: vec3f) -> f32 { let i = vec3i(floor(p)); let f = fract(p); let w = f * f * f * (f * (f * 6. - 15.) + 10.);
  return mix(mix(mix(cell(i), cell(i + vec3i(1, 0, 0)), w.x), mix(cell(i + vec3i(0, 1, 0)), cell(i + vec3i(1, 1, 0)), w.x), w.y), mix(mix(cell(i + vec3i(0, 0, 1)), cell(i + vec3i(1, 0, 1)), w.x), mix(cell(i + vec3i(0, 1, 1)), cell(i + vec3i(1, 1, 1)), w.x), w.y), w.z); }
fn fbm(p: vec3f) -> f32 { return noise(p) * .53 + noise(p * 2.03 + 7.1) * .27 + noise(p * 4.1 + 3.7) * .13 + noise(p * 8.3 + 1.3) * .07; }
fn flow(p: vec3f) -> vec2f { let e = .08; let a = noise(p + vec3f(0, e, 0)) - noise(p - vec3f(0, e, 0)); let b = noise(p + vec3f(e, 0, 0)) - noise(p - vec3f(e, 0, 0)); return vec2f(a, -b) / (2. * e); } // turns, never gathers
fn encode(c: vec3f) -> vec3f { let x = clamp(c, vec3f(0), vec3f(1)); return select(1.055 * pow(x, vec3f(1. / 2.4)) - .055, x * 12.92, x < vec3f(.0031308)); }
fn dither(p: vec2f) -> f32 { return (fract(52.9829189 * fract(dot(p, vec2f(.06711056, .00583715)))) - .5) / 255.; }
fn blurred(t: texture_2d<f32>, s: sampler, uv: vec2f, lod: f32) -> vec3f { if (lod < .05) { return textureSampleLevel(t, s, uv, 0.).rgb; } let e = .75 * exp2(lod) / vec2f(textureDimensions(t)) * min(1., lod); return .25 * (textureSampleLevel(t, s, uv + vec2f(e.x, e.y * .4), lod).rgb + textureSampleLevel(t, s, uv + vec2f(-e.x * .4, e.y), lod).rgb + textureSampleLevel(t, s, uv - vec2f(e.x, e.y * .4), lod).rgb + textureSampleLevel(t, s, uv - vec2f(-e.x * .4, e.y), lod).rgb); }
fn soft(c: vec3f) -> vec3f { let k = max(c - .72, vec3f(0)); return select(c, .72 + .28 * (1. - exp(-k / .28)), c > vec3f(.72)); } // bright light bends over instead of breaking off
`;
export const FULL = /* wgsl */ `
struct Full { @builtin(position) at: vec4f, @location(0) uv: vec2f }
@vertex fn full(@builtin(vertex_index) i: u32) -> Full { let p = vec2f(f32((i << 1u) & 2u), f32(i & 2u)); return Full(vec4f(p * 2. - 1., 0, 1), vec2f(p.x, 1. - p.y)); }
`;
export const OVER = { color: { srcFactor: "one", dstFactor: "one-minus-src-alpha" }, alpha: { srcFactor: "one", dstFactor: "one-minus-src-alpha" } };

export function createHand(device) {
  const kept = new Set(), keep = (x) => (kept.add(x), x), modules = new Map(), T = GPUTextureUsage, B = GPUBufferUsage;
  const module = (code) => { if (!modules.has(code)) modules.set(code, device.createShaderModule({ code })); return modules.get(code); };
  const hand = {
    device, keep,
    linear: device.createSampler({ magFilter: "linear", minFilter: "linear", mipmapFilter: "linear", addressModeU: "mirror-repeat", addressModeV: "mirror-repeat", maxAnisotropy: 1 }),
    clamp: device.createSampler({ magFilter: "linear", minFilter: "linear", mipmapFilter: "linear" }),
    texture: (w, h, format = "rgba16float", more = 0, extra = {}) => keep(device.createTexture({ size: [Math.max(1, Math.round(w)), Math.max(1, Math.round(h))], format, usage: T.TEXTURE_BINDING | T.RENDER_ATTACHMENT | more, ...extra })),
    buffer: (bytes, usage = 0) => keep(device.createBuffer({ size: Math.ceil(bytes / 16) * 16, usage: B.STORAGE | B.COPY_DST | usage })),
    uniform(floats) { const b = keep(device.createBuffer({ size: floats * 4, usage: B.UNIFORM | B.COPY_DST })); return b; },
    compute: (code, entry, constants) => device.createComputePipelineAsync({ layout: "auto", compute: { module: module(code), entryPoint: entry, constants } }),
    draw: (code, { vertex = "full", fragment, format, blend, targets, depth, samples = 1, cull = "none", buffers } = {}) => device.createRenderPipelineAsync({ layout: "auto", vertex: { module: module(code), entryPoint: vertex, buffers }, fragment: { module: module(code), entryPoint: fragment, targets: targets ?? [{ format, blend }] }, primitive: { cullMode: cull }, multisample: { count: samples }, ...(depth && { depthStencil: { format: "depth24plus", depthWriteEnabled: depth === true, depthCompare: depth === "read" ? "always" : "less" } }) }),
    bind: (pipeline, list, group = 0) => device.createBindGroup({ layout: pipeline.getBindGroupLayout(group), entries: Object.entries(list).map(([binding, r]) => ({ binding: +binding, resource: r instanceof GPUBuffer ? { buffer: r } : r instanceof GPUTexture ? r.createView() : r })) }),
    pass(enc, view, pipeline, group, { load = false, count = 3, instances = 1 } = {}) { const p = enc.beginRenderPass({ colorAttachments: [{ view, loadOp: load ? "load" : "clear", storeOp: "store", clearValue: [0, 0, 0, 0] }] }); p.setPipeline(pipeline); p.setBindGroup(0, group); p.draw(count, instances); p.end(); },
    /** Gives a function that draws every smaller size of a texture from the one above it. */
    async shrink(tex) {
      const { format } = tex; if (!halves.has(format)) halves.set(format, hand.draw(`${FULL} @group(0) @binding(0) var t: texture_2d<f32>; @group(0) @binding(1) var s: sampler; @fragment fn down(v: Full) -> @location(0) vec4f { return textureSampleLevel(t, s, v.uv, 0.); }`, { fragment: "down", format }));
      const p = await halves.get(format), steps = []; for (let i = 1; i < tex.mipLevelCount; i++) steps.push([tex.createView({ baseMipLevel: i, mipLevelCount: 1 }), hand.bind(p, { 0: tex.createView({ baseMipLevel: i - 1, mipLevelCount: 1 }), 1: hand.clamp })]); return (enc) => { for (const [view, group] of steps) hand.pass(enc, view, p, group); };
    },
    /** A picture on the chip, with all its smaller sizes, so that it can be seen soft or from far away. */
    async picture(bitmap) {
      const w = bitmap.width, h = bitmap.height, levels = Math.floor(Math.log2(Math.max(w, h))) + 1, tex = hand.texture(w, h, "rgba8unorm-srgb", T.COPY_DST, { mipLevelCount: levels }); await hand.again(tex, bitmap); return tex;
    },
    /** Another picture of the same size on the same texture. */
    async again(tex, bitmap) {
      const { width: w, height: h } = tex; let down = shrunk.get(tex); if (!down) shrunk.set(tex, (down = await hand.shrink(tex)));
      device.queue.copyExternalImageToTexture({ source: bitmap }, { texture: tex, colorSpace: "srgb", premultipliedAlpha: false }, [w, h]); bitmap.close();
      const enc = device.createCommandEncoder(); down(enc); device.queue.submit([enc.finish()]);
    },
    dispose() { for (const x of kept) x.destroy(); kept.clear(); modules.clear(); halves.clear(); shrunk.clear(); },
  };
  const halves = new Map(), shrunk = new Map(); return hand;
}
