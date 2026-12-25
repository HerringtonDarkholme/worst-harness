# The places in picture points (3456 wide, 1944 for the heart, which begins at 148). `python3 places.py` writes them to src/themes/town/places.js; the scene uses the same numbers.
import math,os
PW,TOP,HEART=3456,148,1944
LEAN,CY,PPD,FAR,BASE=5,-86,137,32,.75; FPX=PPD*FAR; PANEL=1852
BOARD=(414,156,3042,1381); WORDS=(488,240,2968); LINES,PITCH,LETTER,PROSE=13,74,52,2220; TOOL=(504,1240,2952,1342); CELLS=56
SIGNS=dict(folder=(474,167,420,48),branch=(912,167,330,48),cost=(1260,167,220,48),menu=(2762,167,220,48))
TASKS=(3066,170,3436,736); TROWS,TPITCH,TX=8,65,(3094,193,3410)
PAPER=(1090,1912,2510,2080); RULER=(120,1858,3336,1896)
SPOT=dict(clock=((207,300),100,(82,428,250,48)),week=((3250,960),90,(3125,1112,250,48)),globes=((207,690),165,(107,806,200,46)),stop=((196,1962),60,(136,2037,120,42)),knob=((470,1962),68,(345,2037,250,42)),fast=((715,1962),44,(655,2037,120,42)),mode=((948,1962),50,(841,2037,214,42)),deny=((2652,1962),44,(2586,2037,132,42)),allow=((2800,1962),44,(2734,2037,132,42)),model=((3110,1984),210,(2900,1930,420,108)))
WIDE=(-648,-72,4752,2382)   # what the big plate covers, in the same points
GLOBES=((128,690),(286,690)); USED=.63
if __name__=="__main__":
    n=lambda x:("%.4f"%x).rstrip("0").rstrip("."); U=lambda x:n(x/PW); V=lambda y:n((y-TOP)/HEART); R=lambda a,b,c,d:f"[{U(a)}, {V(b)}, {U(c)}, {V(d)}]"; B=lambda q:R(q[0],q[1],q[0]+q[2],q[1]+q[3]); P=lambda q:f"[{U(q[0])}, {V(q[1])}]"
    ctx=RULER[0]+(RULER[2]-RULER[0])*USED; k=(PANEL-CY)/FPX; t=math.radians(LEAN); kb=(BOARD[3]-CY)/FPX; ez=BASE+FAR*(math.sin(t)+kb*math.cos(t)); near=ez/(math.sin(t)+k*math.cos(t))
    SP=",\n    ".join(f"{m}: {{ at: {P(a)}, r: {U(r)}, label: {B(l)}"+(f", each: [{P(GLOBES[0])}, {P(GLOBES[1])}]" if m=="globes" else "")+" }" for m,(a,r,l) in SPOT.items())
    s=f'''// The one map of Tiny Town, shared by the picture (art/town) and by everything with words or a hand on it. Written by art/town/places.py: change the numbers there.
// u goes 0..1 from left to right and v 0..1 from top to bottom of the 16:9 heart of the picture. All of the heart is visible in every window from 1.45 to 2.44 wide:
// wider windows show more of the table left and right, higher ones more room above and more table front below.
//   layout(W, H) gives everything in window pixels; `unit` there is what one pixel of a 1920 x 1080 window has become
// World: 1 is a decimetre of the table; x right, y up, -z away from you; the board stands at z = 0. The eye looks down by LEAN and is then only shifted. The board and the front panel
// lean by the same angle, so both are exact rectangles in the picture and words on them are never bent.
export const LEAN = ({LEAN} * Math.PI) / 180, FAR = {FAR}, NEAR = {n(near)}; // depth of the board, depth of the front panel
const F = {round(FPX/PW,6)}, C = {round((CY-TOP)/HEART,6)}, s = Math.sin(LEAN), c = Math.cos(LEAN), K = 16 / 9; // length of the lens in widths of the heart; height of its axis
const down = ({V(BOARD[3])} - C) / K / F, BASE = {BASE}; // the lower edge of the board is BASE above the table
export const EYE = [0, BASE + FAR * (s + c * down), FAR * (c - s * down)];
/** The point of the world that is seen at u, v, `depth` in front of the eye (measured along its axis). */
export const world = (u, v, depth) => {{ const x = ((u - 0.5) / F) * depth, y = ((C - v) / K / F) * depth; return [x, EYE[1] - s * depth + c * y, EYE[2] - c * depth - s * y]; }};
/** Where a point of the world is seen: [u, v, depth]. */
export const flat = (x, y, z) => {{ const Y = y - EYE[1], Z = z - EYE[2], d = -s * Y - c * Z; return [0.5 + (F * x) / d, C - ((c * Y - s * Z) * F * K) / d, d]; }};
export const PLATE = {{ u0: {n(WIDE[0]/PW)}, u1: {n((WIDE[0]+WIDE[2])/PW)}, v0: {n((WIDE[1]-TOP)/HEART)}, v1: {n((WIDE[1]+WIDE[3]-TOP)/HEART)} }}; // what the painted picture covers

// Rectangles are [left, top, right, bottom]; points are [u, v]; `r` is a part of the width: what a pointer may hit.
export const PLACES = {{
  // every line of text is one flap: `lines` of them, `pitch` high; the joints lie between them. `letter` is the size of the type, a part of the height of the heart. A line of prose is at most `prose` wide (about 90 letters); code and tables may use all of `words`.
  board: {{ frame: {R(*BOARD)}, words: {R(WORDS[0],WORDS[1],WORDS[2],WORDS[1]+LINES*PITCH)}, lines: {LINES}, pitch: {round(PITCH/HEART,5)}, letter: {round(LETTER/HEART,5)}, prose: {n(PROSE/PW)} }},
  tool: {{ row: {R(*TOOL)}, cells: {CELLS} }}, // the tool call: single letters, the row under the rail
  // small signs on the frame of the board: dark enamel, light letters
  signs: {{ folder: {B(SIGNS["folder"])}, branch: {B(SIGNS["branch"])}, cost: {B(SIGNS["cost"])}, menu: {B(SIGNS["menu"])} }},
  tasks: {{ frame: {R(*TASKS)}, words: {R(TX[0],TX[1],TX[2],TX[1]+TROWS*TPITCH)}, lines: {TROWS}, pitch: {round(TPITCH/HEART,5)}, letter: {round(31/HEART,5)} }}, // the timetable: a title and {TROWS-1} lines; cut long tasks with fitted()
  prompt: {{ paper: {R(*PAPER)}, words: {R(PAPER[0]+44,PAPER[1]+28,PAPER[2]-40,PAPER[3]-12)} }}, // the train order form
  ruler: {{ bar: {R(*RULER)}, sign: {R(ctx-116,RULER[1]-3,ctx+116,RULER[3]+3)} }}, // 0% is its left end, 100% its right end. The sign stands at the part that is used: it moves; here at {round(USED*100)}%
  // `at` is the middle of the thing, `label` the plate for its words. clock: 5 hours. week: the water tower, 7 days. globes: earlier sessions
  spots: {{
    {SP},
  }},
}};

export function layout(W, H) {{
  const a = W / H, high = a > 2.444 ? W / 2.444 : a < 1.4545 ? H / 1.2225 : a > K ? H : W / K, wide = high * K, x0 = (W - wide) / 2, spare = H - high, y0 = spare > 0 ? spare / 2 : spare; // spare height: half above, half below
  const at = (u, v) => [x0 + u * wide, y0 + v * high], rect = ([p, q, r, t]) => [...at(p, q), ...at(r, t)], unit = high / 1080, P = PLACES;
  const spots = Object.fromEntries(Object.entries(P.spots).map(([n, o]) => {{ const [x, y] = at(...o.at); return [n, {{ x, y, r: o.r * wide, label: rect(o.label), ...(o.each && {{ each: o.each.map((e) => at(...e)) }}) }}]; }}));
  const rows = (q, n, pitch) => Array.from({{ length: n }}, (_, i) => rect([q[0], q[1] + i * pitch, q[2], q[1] + (i + 1) * pitch]));
  return {{ W, H, high, wide, x0, y0, unit, at, rect, uv: (x, y) => [(x - x0) / wide, (y - y0) / high], frame: rect(P.board.frame), board: rect(P.board.words), lines: rows(P.board.words, P.board.lines, P.board.pitch), letter: P.board.letter * high, prose: P.board.prose * wide,
    tool: rect(P.tool.row), cell: ((P.tool.row[2] - P.tool.row[0]) * wide) / P.tool.cells, signs: Object.fromEntries(Object.entries(P.signs).map(([n, q]) => [n, rect(q)])), tasks: rect(P.tasks.words), taskLines: rows(P.tasks.words, P.tasks.lines, P.tasks.pitch),
    paper: rect(P.prompt.paper), pad: rect(P.prompt.words), ruler: rect(P.ruler.bar), context: rect(P.ruler.sign), spots }};
}}
'''
    open(os.path.join(os.path.dirname(os.path.abspath(__file__)),"../../src/themes/town/places.js"),"w").write(s); print("eye z %.3f y %.3f near %.3f"%(ez,-FAR*(math.cos(t)-kb*math.sin(t)),near))
