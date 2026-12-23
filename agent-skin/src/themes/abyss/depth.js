// How deep the boat is: as deep as the context window is full. The surface is an empty window, the seabed a full one.
//   depth.on(event, state)   usage, rest.start, rest.end, rewind, reset, interrupt, connection
//   depth.target             0..1, where the boat belongs. It only grows, until a compaction, a rewind that freed something, another size of the
//                            window, or a new session. A drop of BIG that is still there at the next reading was freed by the agent itself, and counts too
//   depth.used               the share the metres and "Context left" both show, null before a reading
//   depth.known              there has been a reading: before that a gauge may not show a number
//   depth.jump()             true once when the boat should simply be there: a session that is opened again starts at its own depth
export const FLOOR = 4000, WARN = 0.85; // metres at a full window, the same for every size of it; and where an automatic compaction is near
const IDLE = 0.02, REWIND = 25, SAME = 0.004, BIG = 0.05; // just under the surface; seconds in which a lower reading belongs to a rewind; no real difference; a real one

export function createDepth() {
  let deep = null, fresh = true, jump = false, rewound = 0, rest = null, stale = null, size = null, drop = null; // rest: the compaction that runs {was, read}; stale: the full reading from before it, which may still come once more
  return {
    get target() { return Math.max(IDLE, deep ?? 0); }, get known() { return deep !== null; }, get used() { return deep; }, jump() { const j = jump; jump = false; return j; },
    update(dt) { rewound = Math.max(0, rewound - dt); },
    on(e, s) {
      if (e.type === "reset") { deep = rest = stale = size = drop = null; fresh = true; jump = false; rewound = 0; }
      else if (e.type === "usage" && e.health !== undefined) {
        const used = 1 - s.health, other = size !== null && s.window !== null && s.window !== size; size = s.window ?? size; if (rest) { if (rest.was === null || used < rest.was - SAME) rest.read = used; return; } // in the middle of it: a lower reading waits for the end
        if (stale !== null) { const old = Math.abs(used - stale) < SAME; stale = null; if (old && deep === null) return; }
        const freed = deep !== null && used < deep - BIG && drop !== null; drop = deep !== null && used < deep - BIG ? used : null;
        if (other || freed || (rewound && used < deep)) { rewound = 0; drop = null; deep = used; } else deep = Math.max(deep ?? 0, used);
        if (fresh) jump = used > 0.25; fresh = false;
      }
      else if (e.type === "rest.start") rest = { was: deep, read: null };
      else if (e.type === "rest.end") {
        const r = rest; rest = drop = null; if (e.ok !== true) return; const was = r ? r.was : deep, of = s.window ?? (e.before && was ? e.before / was : null);
        deep = e.after && of ? Math.min(1, e.after / of) : r?.read ?? null; stale = deep === null ? was : null;
      }
      else if (e.type === "interrupt" || (e.type === "connection" && (e.state === "lost" || e.state === "ended"))) rest = null;
      else if (e.type === "rewind" && !e.replay) rewound = REWIND;
    },
  };
}
