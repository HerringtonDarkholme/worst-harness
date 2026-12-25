# The plan of the table: lanes, water and the 24 plots of the town. Only numbers, so that land.py (what grows where), houses.py (what stands there) and the browser can read the same plan.
# Six quarters with four plots each, counted from left to right: quarter q, plot p of src/themes/town/houses.js is PLOTS[q*4+p]. The first 16 (up to the mark of the ruler, 63 percent) stand in the still,
# the rest is the free green land. built=0 gives the empty table, built=24 the full town: everything else on the table is then exactly the same.
import sys
def door(h,gate):  # the door stands in one of the columns of windows; the path and the gate stand in front of it
    n=max(2,round(h["w"]/.28)); return min((-h["w"]/2+h["w"]/n*(i+.5) for i in range(n)),key=lambda x:abs(x-gate))
BUILT=int(next((x[6:] for x in sys.argv if x.startswith("built=")),16))
#      points                                                                                                                                                      half width
LANES=[([(-7.0,2.4),(-6.6,1.0),(-6.0,-.35),(-4.9,-.66),(-3.4,-.68),(-1.6,-.58),(0,-.55),(2.0,-.60),(3.3,-.62),(4.4,-.72),(5.2,-.45),(5.75,.5),(5.9,2.4)],.125),   # the street
 ([(-2.75,-.62),(-2.95,-1.1),(-3.1,-1.75)],.10),                                                                                                                  # to the platform
 ([(-5.75,-.5),(-6.05,-1.25),(-6.75,-2.35),(-7.35,-3.0),(-8.0,-3.95),(-8.75,-4.62),(-9.55,-4.35),(-10.5,-3.92),(-12.5,-3.95),(-14.5,-3.4),(-18,-3.6),(-23,-3.0)],.095),   # over the line, to the farms
 ([(-6.3,-1.65),(-7.2,-1.05),(-8.0,-.35),(-8.85,.55),(-9.1,1.6)],.075),                                                                                           # between the lines
 ([(-10.6,3.5),(-11.15,3.35),(-11.85,2.95),(-12.35,2.35),(-12.55,1.75),(-13.5,1.55),(-16,1.3),(-20,.9),(-23,.8)],.075),                                                                             # church and workshop
 ([(11.3,2.0),(12.0,2.35),(12.55,1.45),(12.75,.2),(12.55,-1.1),(13.0,-2.6),(13.6,-3.75)],.06),                                                                                               # up to the water tower
 ([(5.0,-.55),(5.75,-1.3),(6.05,-2.2),(6.4,-3.4),(7.0,-4.25),(8.6,-4.5),(11,-4.25),(14,-3.7),(18,-3.9),(23,-3.2)],.09)]                                            # into the free land
POND=(7.80,-1.08,.98,.52,.60); BROOK=[(9.15,1.9),(8.92,1.1),(8.94,.5),(8.82,.0),(8.52,-.45)]; CRANE=(4.72,-.22)
#      x      y     turn  what stands there                                                                                                                         its garden: width, depth, gate, fence, what is in it
PLOTS=[
 # q0: the farms on the near meadow
 (-10.94,-2.48,  8, dict(w=.70,d=.56,fl=1,wall="plaster",rf=8,kind="timber",chim=1),                                (.76,.42, .10,"rail","orchard")),
 (-10.12,-2.98, -5, dict(w=.74,d=.60,fl=1,wall="stone",rf=4,gable=True,ivy=1),                                       (.92,.36,-.05,"wall","flowers")),
 (-10.10,-4.54,  5, dict(w=.86,d=.50,fl=1,wall="barnred",rf=2,kind="barn",chim=0),                                   (1.00,.10, .0,None,"hay")),
 ( -8.80,-3.94, -9, dict(w=.84,d=.52,fl=1,wall="white",rf=6,kind="plain",dormer=1,porch=1),                          (1.02,.34, .16,"picket","kitchen")),
 # q1: the cottages between the lines
 ( -9.42, .02, 16, dict(w=.70,d=.50,fl=1,wall="ochre",rf=3,kind="plain"),                                            (.80,.22, .0,"picket","flowers")),
 ( -8.55,-.70, 22, dict(w=.70,d=.46,fl=1,wall="white",rf=4,kind="timber",ivy=1),                                     (.76,.14,-.1,"picket","flowers")),
 ( -8.24, .42, 10, dict(w=.62,d=.48,fl=1,wall="blue",rf=2,kind="plain",gable=True),                                  (.68,.18, .1,"hedge","flowers")),
 ( -7.22,-1.60, 20, dict(w=.60,d=.42,fl=1,wall="stone2",rf=5,kind="plain",porch=1),                                  (.66,.12, .0,"hedge","wash")),
 # q2: the old village
 ( -5.52, .22,  4, dict(w=.74,d=.55,fl=1,wall="stone",rf=7,kind="plain",dormer=1),                                   (.84,.30, .05,"wall","flowers")),
 ( -4.72,-1.18,  6, dict(w=.78,d=.55,fl=1,wall="plaster",rf=5,kind="timber",gable=True,wing=1),                      (1.00,.28,-.12,"picket","kitchen")),
 ( -4.58, .10,  0, dict(w=.70,d=.55,fl=1,wall="rose",rf=1,kind="plain",gable=True),                                  (.80,.24, .0,"picket","flowers")),
 ( -3.74,-1.36, -3, dict(w=.74,d=.55,fl=1,wall="stone",rf=6,kind="plain",dormer=1,porch=1,ivy=1),                    (.94,.24, .18,"wall","flowers")),
 # q3: the street behind the station
 ( -3.68, .10,  0, dict(w=.74,d=.55,fl=1,wall="brick",rf=2,kind="quoin"),                                            (.80,.24, .0,"wall","flowers")),
 ( -2.72, .06,  2, dict(w=.76,d=.55,fl=1,wall="butter",rf=0,kind="shop",shop="#4f7d74"),                             (.80,.10, .0,None,"shop")),
 (  2.78, .04, -2, dict(w=.78,d=.55,fl=1,wall="cream",rf=8,kind="shop",shop="#a8483a"),                              (.80,.10, .0,None,"shop")),
 (  3.72,-1.32, -4, dict(w=.84,d=.58,fl=2,wall="stone",rf=1,kind="plain",site=1),                                    (1.20,.30,.0,None,"site")),
 # q4: the next street (still green)
 (  3.68, .12,  0, dict(w=.72,d=.55,fl=1,wall="sage",rf=7,kind="plain",dormer=1),                                    (.80,.24, .0,"picket","flowers")),
 (  4.98, .32,  0, dict(w=.70,d=.50,fl=1,wall="plaster",rf=4,kind="timber"),                                         (.80,.22, .0,"hedge","flowers")),
 (  6.55, .30, -8, dict(w=.70,d=.50,fl=1,wall="stone",rf=3,kind="plain",gable=True),                                 (.80,.22, .0,"wall","flowers")),
 (  6.02,-.52,-14, dict(w=.56,d=.46,fl=1,wall="white",rf=6,kind="plain",porch=1),                                    (.62,.14, .0,"picket","wash")),
 # q5: the far meadow (still green)
 (  8.12, .02,-10, dict(w=.70,d=.50,fl=1,wall="ochre",rf=1,kind="plain"),                                            (.80,.22, .0,"picket","flowers")),
 (  9.42, .00,-18, dict(w=.62,d=.48,fl=1,wall="rose",rf=2,kind="plain",gable=True),                                  (.70,.20, .0,"hedge","flowers")),
 (  8.10,-3.88,  6, dict(w=.78,d=.54,fl=1,wall="stone",rf=4,kind="plain",wing=1),                                    (.98,.30, .0,"wall","kitchen")),
 (  9.75,-3.36,  9, dict(w=.78,d=.54,fl=1,wall="plaster",rf=5,kind="timber",gable=True,porch=1),                     (.96,.32, .0,"picket","orchard")),
]
if "site=0" in sys.argv: PLOTS=[(x,y,a,{**h,"site":0},(*g[:3],"wall","flowers") if h.get("site") else g) for x,y,a,h,g in PLOTS]   # for the plate "full town": the house under scaffolding is finished
PLOTS=[(x,y,a,h,(g[0],g[1],door(h,g[2]),g[3],g[4])) for x,y,a,h,g in PLOTS]
