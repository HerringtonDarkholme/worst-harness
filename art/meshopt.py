#!/usr/bin/env python3
"""Packs the numbers of a .glb without changing one of them: python3 art/meshopt.py in.glb out.glb ...   (pairs)
Every value comes out bit for bit as it was, and every vertex and triangle keeps its place; only the three corners of a triangle may begin with another one of
the three, which draws the same. The reader needs GLTFLoader.setMeshoptDecoder(MeshoptDecoder). Views that were packed in the older way (EXT_meshopt_compression) are packed again in the newer one.
The encoder (meshoptimizer, MIT) is the one that comes with Blender: BLENDER names another place."""
import ctypes, json, os, struct, sys
LIB = ctypes.CDLL(os.path.join(os.environ.get("BLENDER", "/Applications/Blender.app/Contents/Resources"), "lib/libmeshoptimizer.dylib"))
def fn(name, back, *args): f = getattr(LIB, "meshopt_" + name); f.restype, f.argtypes = back, args; return f
S, P, I = ctypes.c_size_t, ctypes.c_void_p, ctypes.c_int
fn("encodeVertexVersion", None, I)(1); fn("encodeIndexVersion", None, I)(1); NAME = "KHR_meshopt_compression"
vbound, vertex = fn("encodeVertexBufferBound", S, S, S), fn("encodeVertexBufferLevel", S, P, S, P, S, S, I, I)
ibound, index = fn("encodeIndexBufferBound", S, S, S), fn("encodeIndexBuffer", S, P, S, P, S)
unpack = fn("decodeVertexBuffer", I, P, S, S, P, S)
WIDE = {5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4}; MANY = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4, "MAT4": 16}

def pack(src, to):
    raw = open(src, "rb").read(); n = struct.unpack_from("<I", raw, 12)[0]; j = json.loads(raw[20:20 + n]); data = raw[28 + n:]; users = {}
    for i, a in enumerate(j["accessors"]): users.setdefault(a.get("bufferView"), []).append(i)
    corners = {p["indices"] for m in j["meshes"] for p in m["primitives"] if "indices" in p and p.get("mode", 4) == 4}; out, free = bytearray(), 0
    def add(b):
        while len(out) % 4: out.append(0)
        at = len(out); out.extend(b); return at
    for v, view in enumerate(j["bufferViews"]):
        if view.get("extensions"):
            e = next(iter(view["extensions"].values())); body = data[e.get("byteOffset", 0):][:e["byteLength"]]
            if e["mode"] == "ATTRIBUTES": # the numbers behind the filter, if there is one: they stay the same too
                whole, room = (ctypes.c_ubyte * (e["count"] * e["byteStride"]))(), vbound(e["count"], e["byteStride"]); buf = (ctypes.c_ubyte * room)(); assert unpack(whole, e["count"], e["byteStride"], body, len(body)) == 0
                again = bytes(buf[:vertex(buf, room, whole, e["count"], e["byteStride"], 3, 1)]); body = again if len(again) < len(body) else body
            e["byteOffset"], e["byteLength"] = add(body), len(body); view["extensions"] = {NAME: e}; view["byteOffset"], view["buffer"] = free, 1; free += (view["byteLength"] + 3) // 4 * 4; continue
        at, size, mine = view.get("byteOffset", 0), view["byteLength"], [j["accessors"][i] for i in users.get(v, [])]; body = data[at:at + size]; packed = None
        if len(mine) == 1 and users[v][0] in corners and mine[0]["count"] % 3 == 0 and mine[0]["componentType"] in (5123, 5125) and not mine[0].get("byteOffset"):
            wide, count = WIDE[mine[0]["componentType"]], mine[0]["count"]; body = body[:wide * count]; ids = struct.unpack(f"<{count}{'H' if wide == 2 else 'I'}", body); room = ibound(count, max(ids) + 1); buf = (ctypes.c_ubyte * room)()
            packed, stride, mode = bytes(buf[:index(buf, room, (ctypes.c_uint32 * count)(*ids), count)]), wide, "TRIANGLES"
        elif mine:
            stride = view.get("byteStride") or MANY[mine[0]["type"]] * WIDE[mine[0]["componentType"]]
            if stride % 4 == 0 and stride <= 256:
                count = max(a["count"] for a in mine); body = body.ljust(stride * count, b"\0")[:stride * count]; room = vbound(count, stride); buf = (ctypes.c_ubyte * room)(); packed, mode = bytes(buf[:vertex(buf, room, body, count, stride, 3, 1)]), "ATTRIBUTES"
        if not packed or len(packed) >= len(body): view["byteOffset"] = add(body); view["buffer"] = 0; continue
        view["extensions"] = {NAME: {"buffer": 0, "byteOffset": add(packed), "byteLength": len(packed), "byteStride": stride, "count": count, "mode": mode}}
        view["buffer"], view["byteOffset"], view["byteLength"] = 1, free, len(body); free += (len(body) + 3) // 4 * 4
        if mode == "ATTRIBUTES": view["byteStride"] = stride
    while len(out) % 4: out.append(0)
    j["buffers"] = [{"byteLength": len(out)}] + ([{"byteLength": free, "extensions": {NAME: {"fallback": True}}}] if free else j["buffers"][1:])
    if free:
        for k in ("extensionsUsed", "extensionsRequired"): j[k] = sorted({*j.get(k, []), NAME} - {"EXT_meshopt_compression"})
    text = json.dumps(j, separators=(",", ":"), ensure_ascii=False).encode(); text += b" " * (-len(text) % 4)
    whole = b"".join([struct.pack("<4sII", b"glTF", 2, 28 + len(text) + len(out)), struct.pack("<II", len(text), 0x4E4F534A), text, struct.pack("<II", len(out), 0x004E4942), out])
    open(to, "wb").write(whole); print(f"{os.path.basename(src)}: {len(raw)} -> {len(whole)}")
for a, b in zip(sys.argv[1::2], sys.argv[2::2]): pack(a, b)
